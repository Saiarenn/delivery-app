# generate_dataset.py
import pandas as pd
import numpy as np

np.random.seed(42)
n = 300

districts = ['center', 'north', 'south', 'east', 'west']
order_types = ['standard', 'express', 'fragile', 'heavy']
weather_conditions = ['clear', 'rain', 'snow', 'fog']

district_traffic  = {'center': 1.4, 'north': 1.1, 'south': 1.0, 'east': 1.2,  'west': 1.15}
order_type_factor = {'standard': 1.0, 'express': 0.85, 'fragile': 1.3, 'heavy': 1.2}
weather_factor    = {'clear': 1.0,  'rain': 1.25, 'snow': 1.6, 'fog': 1.35}

distance_km      = np.round(np.random.exponential(scale=6, size=n).clip(0.5, 30), 2)
hour_of_day      = np.random.randint(7, 22, size=n)
district         = np.random.choice(districts, size=n)
order_type       = np.random.choice(order_types, size=n, p=[0.5, 0.2, 0.15, 0.15])
weather          = np.random.choice(weather_conditions, size=n, p=[0.55, 0.25, 0.1, 0.1])
num_stops_before = np.random.randint(0, 8, size=n)

def rush_hour_factor(h: int) -> float:
    if 8 <= h <= 10 or 17 <= h <= 19: return 1.35
    elif 12 <= h <= 13:                return 1.15
    elif h >= 22 or h <= 6:            return 0.85
    return 1.0

rush_f    = np.array([rush_hour_factor(h)        for h in hour_of_day])
district_f= np.array([district_traffic[d]        for d in district])
order_f   = np.array([order_type_factor[o]       for o in order_type])
weather_f = np.array([weather_factor[w]          for w in weather])

base_speed_kmh = 28
eta_minutes = (
    (distance_km / base_speed_kmh) * 60
    * rush_f * district_f * order_f * weather_f
    + num_stops_before * 3.5
    + np.random.normal(0, 2.5, size=n)
).clip(2, 120).round(1)

df = pd.DataFrame({
    'distance_km':      distance_km,
    'hour_of_day':      hour_of_day,
    'district':         district,
    'order_type':       order_type,
    'weather':          weather,
    'num_stops_before': num_stops_before,
    'eta_minutes':      eta_minutes
})

df.to_csv('eta_dataset.csv', index=False)
print(f"✅ Dataset saved: {len(df)} rows → eta_dataset.csv")
print(df.describe())
