from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class AIConsultationCreate(BaseModel):
    tourist_id: UUID
    preference_id: UUID | None = None
    question: str = Field(min_length=1)


class AIConsultationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    tourist_id: UUID
    preference_id: UUID | None
    question: str
    response: str | None
    model_name: str | None
    created_at: datetime


class AIProposalCreate(BaseModel):
    consultation_id: UUID
    location_id: UUID
    reason: str | None = None
    score: Decimal | None = Field(default=None, ge=0, le=100)
    rank: int = Field(gt=0)


class AIProposalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    consultation_id: UUID
    location_id: UUID
    reason: str | None
    score: Decimal | None
    rank: int
    is_accepted: bool
    created_at: datetime
