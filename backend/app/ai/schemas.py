from datetime import date, time
from decimal import Decimal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict

class ConsultationRequest(BaseModel):
    tourist_id: UUID | None = None
    budget: Decimal = Field(ge=0)
    duration_days: int = Field(ge=1, le=30)
    preferences: list[str] = Field(default_factory=list, max_length=20)
    number_of_people: int = Field(ge=1, le=50)
    travel_type: str | None = Field(default=None, max_length=100)
    start_date: date | None = None
    time_of_day: str | None = Field(default=None, max_length=50)
    transport: str | None = Field(default=None, max_length=50)

class RecommendationItem(BaseModel):
    location_id: UUID
    day: int = Field(ge=1)
    reason: str = Field(min_length=1, max_length=1000)
    score: Decimal = Field(ge=0, le=100)
    estimated_cost: Decimal = Field(ge=0)
    start_time: time | None = None
    end_time: time | None = None

class RecommendationOutput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    summary: str = Field(default="", max_length=3000)
    proposals: list[RecommendationItem] = Field(min_length=1, max_length=100)
