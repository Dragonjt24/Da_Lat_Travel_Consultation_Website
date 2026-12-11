from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=30)


class SupplierRegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    business_name: str = Field(min_length=2, max_length=200)
    contact_email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)
    description: str | None = Field(default=None, max_length=2000)
    website_url: str | None = None
    business_type_id: UUID | None = None


class AdminBootstrapRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)
    full_name: str = Field(min_length=2, max_length=150)
    bootstrap_secret: str = Field(min_length=1)


class StarterAccountHint(BaseModel):
    role: str
    email: str
    exists: bool


class BootstrapStatusResponse(BaseModel):
    has_admin: bool
    requires_secret: bool
    accounts: list[StarterAccountHint]


class StarterBootstrapRequest(BaseModel):
    password: str = Field(min_length=8, max_length=128)
    admin_email: EmailStr = "admin@dalattravel.local"
    supplier_email: EmailStr = "supplier@dalattravel.local"
    tourist_email: EmailStr = "tourist@dalattravel.local"
    bootstrap_secret: str | None = None


class AdminCreateAccountRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=150)
    role: str = Field(pattern="^(TOURIST|SUPPLIER|ADMIN)$")
    phone: str | None = Field(default=None, max_length=30)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=1)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1)
    new_password: str = Field(min_length=8, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = None
    language: str | None = Field(default=None, max_length=10)
    avatar_url: str | None = None


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class AccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    status: str
    roles: list[str] = []
    full_name: str | None = None
    phone: str | None = None
    address: str | None = None
    language: str | None = None
    supplier_status: str | None = None
    created_at: datetime
