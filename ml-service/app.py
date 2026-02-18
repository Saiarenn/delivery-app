# app.py
import pickle
import math
from datetime import datetime, timedelta
from typing import Optional, Literal

import pandas as pd
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator

# ── Загрузка модели при старте ──────────────────────────────────────────────
with open('eta_model.pkl', 'rb') as f:
    MODEL_BUNDLE = pickle.load(f)

model_main = MODEL_BUNDLE['main']
model_low  = MODEL_BUNDLE['low']
model_high = MODEL_BUNDLE['high']
metadata   = MODEL_BUNDLE['metadata']

app = FastAPI(
    title="ETA Prediction Service",
    description="ML-сервис прогноза времени прибытия курьера",
    version=metadata['version']
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Схемы данных ────────────────────────────────────────────────────────────
class ETARequest(BaseModel):
    distance_km: float = Field(..., gt=0, le=200, description="Расстояние в км")
    hour_of_day: int = Field(..., ge=0, le=23, description="Час суток (0-23)")
    district: Literal['center', 'north', 'south', 'east', 'west'] = Field(
        default='center'
    )
    order_type: Literal['standard', 'express', 'fragile', 'heavy'] = Field(
        default='standard'
    )
    weather: Literal['clear', 'rain', 'snow', 'fog'] = Field(
        default='clear'
    )
    num_stops_before: int = Field(default=0, ge=0, le=50)
    departure_time: Optional[str] = Field(
        default=None,
        description="ISO datetime: '2026-02-18T14:30:00'. Если задан — вычисляем hour_of_day"
    )

    @validator('departure_time', pre=True, always=True)
    def parse_departure_time(cls, v, values):
        # Если передан departure_time — перезаписываем hour_of_day
        if v:
            try:
                dt = datetime.fromisoformat(v)
                values['hour_of_day'] = dt.hour
            except ValueError:
                raise ValueError("departure_time must be ISO format: YYYY-MM-DDTHH:MM:SS")
        return v

class ETAResponse(BaseModel):
    eta_minutes: float              # центральное предсказание
    eta_minutes_low: float          # нижняя граница (p10)
    eta_minutes_high: float         # верхняя граница (p90)
    confidence_interval: float      # ±X минут (половина интервала)
    confidence_level: str           # "80%"
    estimated_arrival_time: Optional[str]  # если был departure_time
    model_version: str
    model_metrics: dict

class BatchETARequest(BaseModel):
    requests: list[ETARequest]

class HealthResponse(BaseModel):
    status: str
    model_version: str
    model_metrics: dict

# ── Вспомогательные функции ─────────────────────────────────────────────────
def build_dataframe(req: ETARequest) -> pd.DataFrame:
    """Конвертируем Pydantic-модель в DataFrame для predict()"""
    hour = req.hour_of_day
    if req.departure_time:
        hour = datetime.fromisoformat(req.departure_time).hour

    return pd.DataFrame([{
        'distance_km':      req.distance_km,
        'hour_of_day':      hour,
        'district':         req.district,
        'order_type':       req.order_type,
        'weather':          req.weather,
        'num_stops_before': req.num_stops_before,
    }])

def predict_eta(df: pd.DataFrame) -> tuple[float, float, float]:
    """Возвращает (eta, eta_low, eta_high) в минутах"""
    eta       = float(model_main.predict(df)[0])
    eta_low   = float(model_low.predict(df)[0])
    eta_high  = float(model_high.predict(df)[0])

    # Гарантируем разумный порядок
    eta_low  = min(eta_low,  eta)
    eta_high = max(eta_high, eta)

    return round(eta, 1), round(eta_low, 1), round(eta_high, 1)

# ── Эндпоинты ───────────────────────────────────────────────────────────────

@app.get('/health', response_model=HealthResponse)
def health():
    """Проверка работоспособности сервиса"""
    return {
        'status': 'ok',
        'model_version': metadata['version'],
        'model_metrics': {
            'mae_minutes':  metadata['mae'],
            'rmse_minutes': metadata['rmse'],
            'r2_score':     metadata['r2'],
        }
    }

@app.post('/predict', response_model=ETAResponse)
def predict(req: ETARequest):
    """
    Предсказание ETA для одного заказа.
    Возвращает центральное предсказание + доверительный интервал [p10, p90].
    """
    try:
        df = build_dataframe(req)
        eta, eta_low, eta_high = predict_eta(df)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

    ci = round((eta_high - eta_low) / 2, 1)

    # Если передано время отправления — вычисляем время прибытия
    arrival_time = None
    if req.departure_time:
        departure = datetime.fromisoformat(req.departure_time)
        arrival = departure + timedelta(minutes=eta)
        arrival_time = arrival.isoformat()

    return ETAResponse(
        eta_minutes=eta,
        eta_minutes_low=eta_low,
        eta_minutes_high=eta_high,
        confidence_interval=ci,
        confidence_level='80%',
        estimated_arrival_time=arrival_time,
        model_version=metadata['version'],
        model_metrics={
            'mae_minutes': metadata['mae'],
            'r2_score':    metadata['r2'],
        }
    )

@app.post('/predict/batch')
def predict_batch(req: BatchETARequest):
    """
    Batch-предсказание ETA для нескольких заказов сразу (например, для всего маршрута).
    """
    if len(req.requests) > 100:
        raise HTTPException(status_code=400, detail="Max 100 requests per batch")

    results = []
    total_eta = 0.0

    for i, r in enumerate(req.requests):
        try:
            df = build_dataframe(r)
            eta, eta_low, eta_high = predict_eta(df)
            ci = round((eta_high - eta_low) / 2, 1)
            total_eta += eta
            results.append({
                'index':              i,
                'eta_minutes':        eta,
                'eta_minutes_low':    eta_low,
                'eta_minutes_high':   eta_high,
                'confidence_interval': ci,
            })
        except Exception as e:
            results.append({'index': i, 'error': str(e)})

    return {
        'predictions':         results,
        'total_eta_minutes':   round(total_eta, 1),
        'total_eta_hours':     round(total_eta / 60, 2),
        'model_version':       metadata['version'],
    }

# ── Запуск ───────────────────────────────────────────────────────────────────
if __name__ == '__main__':
    uvicorn.run('app:app', host='0.0.0.0', port=8000, reload=True)
