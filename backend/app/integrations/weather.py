from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Protocol
from app.integrations.exceptions import ProviderNotConfigured
import json, urllib.request

@dataclass(frozen=True)
class WeatherResult:
    latitude: float; longitude: float; temperature_c: float; condition: str; observed_at: datetime

class WeatherAdapter(Protocol):
    def current(self, latitude: float, longitude: float) -> WeatherResult: ...

class WeatherCache:
    def __init__(self, ttl_seconds: int = 600): self.ttl = timedelta(seconds=ttl_seconds); self._items = {}
    def get(self, key):
        item = self._items.get(key)
        if item and datetime.utcnow() - item[0] < self.ttl: return item[1]
        self._items.pop(key, None); return None
    def put(self, key, value): self._items[key] = (datetime.utcnow(), value)

class HttpWeatherAdapter:
    def __init__(self, api_key: str, base_url: str, cache: WeatherCache | None = None):
        self.api_key, self.base_url, self.cache = api_key, base_url.rstrip('/'), cache or WeatherCache()
    def current(self, latitude, longitude):
        cached = self.cache.get((round(latitude, 3), round(longitude, 3)))
        if cached: return cached
        url=f"{self.base_url or 'https://api.open-meteo.com/v1/forecast'}?latitude={latitude}&longitude={longitude}&current=temperature_2m,weather_code"
        try:
            with urllib.request.urlopen(url, timeout=10) as response: data=json.load(response)
            current=data["current"]; result=WeatherResult(latitude, longitude, float(current["temperature_2m"]), str(current["weather_code"]), datetime.utcnow())
            self.cache.put((round(latitude,3), round(longitude,3)), result); return result
        except Exception as exc: raise RuntimeError("Weather provider unavailable") from exc
