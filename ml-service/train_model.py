# train_model.py
import pickle
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# ── 1. Загрузка данных ──────────────────────────────────────────────────────
df = pd.read_csv('eta_dataset.csv')
X = df.drop('eta_minutes', axis=1)
y = df['eta_minutes']

CATEGORICAL = ['district', 'order_type', 'weather']
NUMERICAL   = ['distance_km', 'hour_of_day', 'num_stops_before']

# ── 2. Препроцессинг ────────────────────────────────────────────────────────
preprocessor = ColumnTransformer(transformers=[
    ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), CATEGORICAL),
    ('num', 'passthrough', NUMERICAL)
])

# ── 3. Три модели: центральное предсказание + нижняя/верхняя граница CI ────
#   Quantile regression для доверительного интервала (10-й и 90-й перцентили)
pipeline_main = Pipeline([
    ('preprocessor', preprocessor),
    ('model', RandomForestRegressor(
        n_estimators=200, max_depth=12,
        min_samples_split=4, min_samples_leaf=2,
        random_state=42, n_jobs=-1
    ))
])

pipeline_low = Pipeline([           # нижняя граница p10
    ('preprocessor', preprocessor),
    ('model', GradientBoostingRegressor(
        n_estimators=150, max_depth=4, learning_rate=0.1,
        loss='quantile', alpha=0.1, random_state=42
    ))
])

pipeline_high = Pipeline([          # верхняя граница p90
    ('preprocessor', preprocessor),
    ('model', GradientBoostingRegressor(
        n_estimators=150, max_depth=4, learning_rate=0.1,
        loss='quantile', alpha=0.9, random_state=42
    ))
])

# ── 4. Обучение ─────────────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)
pipeline_main.fit(X_train, y_train)
pipeline_low.fit(X_train, y_train)
pipeline_high.fit(X_train, y_train)

# ── 5. Оценка ───────────────────────────────────────────────────────────────
y_pred      = pipeline_main.predict(X_test)
y_pred_low  = pipeline_low.predict(X_test)
y_pred_high = pipeline_high.predict(X_test)

mae  = mean_absolute_error(y_test, y_pred)
rmse = np.sqrt(mean_squared_error(y_test, y_pred))
r2   = r2_score(y_test, y_pred)
cv   = cross_val_score(pipeline_main, X, y, cv=5, scoring='neg_mean_absolute_error')
coverage = np.mean(
    (y_test.values >= y_pred_low) & (y_test.values <= y_pred_high)
)

print("=" * 50)
print(f"MAE:           {mae:.2f} min")
print(f"RMSE:          {rmse:.2f} min")
print(f"R²:            {r2:.4f}")
print(f"CV MAE:        {-cv.mean():.2f} ± {cv.std():.2f} min")
print(f"CI Coverage:   {coverage*100:.1f}%  (target 80%)")
print("=" * 50)

# Feature importance
feature_names = (
    pipeline_main.named_steps['preprocessor']
    .named_transformers_['cat']
    .get_feature_names_out(CATEGORICAL).tolist()
    + NUMERICAL
)
importances = pipeline_main.named_steps['model'].feature_importances_
feat_df = (
    pd.DataFrame({'feature': feature_names, 'importance': importances})
    .sort_values('importance', ascending=False)
)
print("\nTop 10 Feature Importances:")
print(feat_df.head(10).to_string(index=False))

# ── 6. Сохранение ───────────────────────────────────────────────────────────
with open('eta_model.pkl', 'wb') as f:
    pickle.dump({
        'main': pipeline_main,
        'low':  pipeline_low,
        'high': pipeline_high,
        'metadata': {
            'version':  '1.0.0',
            'mae':      round(mae, 2),
            'rmse':     round(rmse, 2),
            'r2':       round(r2, 4),
            'features': NUMERICAL + CATEGORICAL,
        }
    }, f)

print("\n✅ Model saved → eta_model.pkl")
