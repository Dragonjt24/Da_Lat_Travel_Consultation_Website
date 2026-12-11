from datetime import date, datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class PlanCreate(BaseModel):
    tourist_id: UUID
    name: str = Field(min_length=1, max_length=200)
    start_date: date
    end_date: date
    total_cost: Decimal = Field(default=Decimal(0), ge=0)
    budget: Decimal | None = Field(default=None, ge=0)

    @model_validator(mode="after")
    def valid_dates(self):
        if self.end_date < self.start_date:
            raise ValueError("end_date must be on or after start_date")
        return self


class PlanUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    start_date: date | None = None
    end_date: date | None = None
    total_cost: Decimal | None = Field(default=None, ge=0)
    budget: Decimal | None = Field(default=None, ge=0)
    status: str | None = Field(
        default=None, pattern="^(DRAFT|ACTIVE|COMPLETED|CANCELLED)$"
    )

    @model_validator(mode="after")
    def valid_dates(self):
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date must be on or after start_date")
        return self


class PlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    tourist_id: UUID
    name: str
    start_date: date
    end_date: date
    total_cost: Decimal
    budget: Decimal | None
    status: str
    created_at: datetime
    updated_at: datetime
