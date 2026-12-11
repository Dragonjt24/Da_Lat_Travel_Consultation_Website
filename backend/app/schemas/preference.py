from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class PreferenceBase(BaseModel):
    preferred_cuisine: str | None = Field(default=None, max_length=120)
    budget: Decimal | None = Field(default=None, ge=0)
    duration_days: int | None = Field(default=None, gt=0)
    number_of_people: int | None = Field(default=None, gt=0)
    travel_type: str | None = Field(default=None, max_length=50)
    preferred_activities: list[Any] = Field(default_factory=list)
    preferred_categories: list[Any] = Field(default_factory=list)


class PreferenceCreate(PreferenceBase):
    tourist_id: UUID


class PreferenceUpdate(PreferenceBase):
    pass


class PreferenceResponse(PreferenceBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    tourist_id: UUID
    created_at: datetime
    updated_at: datetime
