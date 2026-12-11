import pytest
from app.integrations.storage import validate_image
from app.integrations.weather import WeatherCache
from app.integrations.exceptions import ProviderNotConfigured

def test_image_validation():
    validate_image(b"x", "image/png")
    with pytest.raises(ValueError): validate_image(b"x", "application/pdf")

def test_weather_cache_ttl():
    c=WeatherCache(60); c.put("x", 1); assert c.get("x") == 1

def test_missing_provider_key():
    from app.integrations.maps import maps_factory
    with pytest.raises(ProviderNotConfigured): maps_factory()
