from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class AccountCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class AccountUpdate(BaseModel):
    email: EmailStr | None = None
    status: str | None = Field(
        default=None, pattern="^(PENDING|ACTIVE|LOCKED|DELETED)$"
    )


class AccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    email: EmailStr
    status: str
    created_at: datetime
    updated_at: datetime


class AccountPublic(AccountResponse):
    pass
