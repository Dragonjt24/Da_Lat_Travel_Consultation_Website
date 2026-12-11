import os

from pydantic import BaseModel


class Settings(BaseModel):
    PROJECT_NAME: str = "DaLat Travel API"
    API_V1_PREFIX: str = "/api/v1"
    CORS_ORIGINS: str = os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    )
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://dalattravel:dalattravel@db:5432/dalattravel",
    )
    APIFY_API_TOKEN: str = os.getenv("APIFY_API_TOKEN", "")
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    MAPS_API_KEY: str = os.getenv("MAPS_API_KEY", "")
    MAPS_BASE_URL: str = os.getenv("MAPS_BASE_URL", "")
    WEATHER_API_KEY: str = os.getenv("WEATHER_API_KEY", "")
    WEATHER_BASE_URL: str = os.getenv("WEATHER_BASE_URL", "")
    STORAGE_BUCKET: str = os.getenv("STORAGE_BUCKET", "")


settings = Settings()
