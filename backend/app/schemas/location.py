from datetime import datetime, timedelta
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class LocationBase(BaseModel):
    """Schema cơ bản cho địa điểm."""

    name: str = Field(..., min_length=1, max_length=255)
    address: str
    description: Optional[str] = None

    price: Optional[Decimal] = None

    open_time: Optional[timedelta] = Field(default=None, alias="openTime")
    close_time: Optional[timedelta] = Field(default=None, alias="closeTime")

    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None

    background_url: Optional[str] = Field(default=None, alias="backgroundUrl")
    review_count: int = Field(default=0, ge=0, alias="reviewCount")

    provider_id: int = Field(..., alias="providerId")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class LocationCreate(LocationBase):
    """Schema cho tạo mới địa điểm."""

    pass


class LocationUpdate(BaseModel):
    """Schema cho cập nhật địa điểm."""

    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    address: Optional[str] = None
    description: Optional[str] = None
    price: Optional[Decimal] = None

    open_time: Optional[timedelta] = Field(default=None, alias="openTime")
    close_time: Optional[timedelta] = Field(default=None, alias="closeTime")

    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None

    background_url: Optional[str] = Field(default=None, alias="backgroundUrl")
    review_count: Optional[int] = Field(default=None, ge=0, alias="reviewCount")
    provider_id: Optional[int] = Field(default=None, alias="providerId")

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class LocationResponse(LocationBase):
    """Schema trả về thông tin địa điểm."""

    id: int
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    update_at: Optional[datetime] = Field(default=None, alias="updateAt")


class Location(LocationResponse):
    """Schema trả về cho client."""

    pass
