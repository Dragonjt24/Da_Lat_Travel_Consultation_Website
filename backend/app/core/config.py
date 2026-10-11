from pydantic import BaseModel, SettingsConfigDict
import os

class Settings(BaseModel):
    PROJECT_NAME: str = "DaLat Travel API"

    DATABASE_URL: str = (
        "postgresql://postgres:160405@localhost:5432/dalat_travel" 
    )

    APIFY_API_TOKEN = os.getenv("APIFY_API_TOKEN", "")

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    class Config:
        env_file = ".env"

settings = Settings()