from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class SupplierCreate(BaseModel):
    account_id: UUID
    name: str = Field(min_length=1, max_length=200)
    contact_email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)
    description: str | None = None
    certificate_url: str | None = None
    website_url: str | None = None
    business_type_id: UUID | None = None


class SupplierUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    contact_email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)
    description: str | None = None
    certificate_url: str | None = None
    website_url: str | None = None
    business_type_id: UUID | None = None


class SupplierResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    account_id: UUID
    name: str
    contact_email: EmailStr | None
    phone: str | None
    description: str | None
    certificate_url: str | None
    website_url: str | None
    business_type_id: UUID | None
    status: str
    created_at: datetime
    updated_at: datetime
