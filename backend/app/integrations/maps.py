from dataclasses import dataclass
from typing import Protocol
from app.integrations.exceptions import ProviderNotConfigured
import json, urllib.request

@dataclass(frozen=True)
class RouteResult:
    distance_meters: float
    duration_seconds: float
    geometry: dict | None = None

class MapsAdapter(Protocol):
    def route(self, coordinates: list[tuple[float, float]]) -> RouteResult: ...

class HttpMapsAdapter:
    def __init__(self, api_key: str, base_url: str, timeout: float = 10):
        if not base_url: raise ProviderNotConfigured("Maps endpoint is not configured")
        self.api_key, self.base_url, self.timeout = api_key, base_url.rstrip('/'), timeout
    def route(self, coordinates):
        if len(coordinates) < 2: raise ValueError("At least two coordinates required")
        path = ";".join(f"{lon},{lat}" for lat, lon in coordinates)
        req = urllib.request.Request(f"{self.base_url}/{path}?overview=false", headers={"Accept":"application/json"})
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as response:
                data=json.load(response); route=data["routes"][0]
                return RouteResult(float(route["distance"]), float(route["duration"]), route.get("geometry"))
        except Exception as exc:
            raise RuntimeError("Maps provider unavailable") from exc

def maps_factory(api_key: str = "", base_url: str = "") -> MapsAdapter:
    return HttpMapsAdapter(api_key, base_url)
