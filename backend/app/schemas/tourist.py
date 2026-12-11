from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class TouristCreate(BaseModel):
    account_id: UUID
    full_name: str = Field(min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = None
    language: str = Field(default="vi", min_length=2, max_length=10)
    avatar_url: str | None = None


class TouristUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = None
    language: str | None = Field(default=None, min_length=2, max_length=10)
    avatar_url: str | None = None


class TouristResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    account_id: UUID
    full_name: str
    phone: str | None
    address: str | None
    language: str
    avatar_url: str | None
    created_at: datetime
