from datetime import date, time
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class PlanningDetailCreate(BaseModel):
    plan_id: UUID
    location_id: UUID
    visit_date: date
    start_time: time | None = None
    end_time: time | None = None
    note: str | None = None
    cost: Decimal = Field(default=Decimal(0), ge=0)
    estimated_cost: Decimal = Field(default=Decimal(0), ge=0)
    actual_cost: Decimal | None = Field(default=None, ge=0)
    description: str | None = None
    order_index: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def valid_times(self):
        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class PlanningDetailResponse(PlanningDetailCreate):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
