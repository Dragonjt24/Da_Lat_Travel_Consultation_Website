from datetime import datetime, time
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class LocationBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    address: str = Field(min_length=1)
    description: str | None = None
    price_min: Decimal | None = Field(default=None, ge=0)
    price_max: Decimal | None = Field(default=None, ge=0)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    opening_time: time | None = None
    closing_time: time | None = None
    phone: str | None = Field(default=None, max_length=30)
    website_url: str | None = None

    @model_validator(mode="after")
    def valid_prices(self):
        if (
            self.price_min is not None
            and self.price_max is not None
            and self.price_max < self.price_min
        ):
            raise ValueError("price_max must be at least price_min")
        return self


class LocationCreate(LocationBase):
    supplier_id: UUID | None = None


class LocationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    address: str | None = None
    description: str | None = None
    price_min: Decimal | None = Field(default=None, ge=0)
    price_max: Decimal | None = Field(default=None, ge=0)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    opening_time: time | None = None
    closing_time: time | None = None
    phone: str | None = Field(default=None, max_length=30)
    website_url: str | None = None
    supplier_id: UUID | None = None

    @model_validator(mode="after")
    def valid_prices(self):
        if (
            self.price_min is not None
            and self.price_max is not None
            and self.price_max < self.price_min
        ):
            raise ValueError("price_max must be at least price_min")
        return self


class LocationResponse(LocationBase):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    supplier_id: UUID | None
    status: str
    created_at: datetime
    update_at: datetime = Field(
        validation_alias="updated_at", serialization_alias="update_at"
    )
    image_url: str | None = None

    @model_validator(mode="before")
    @classmethod
    def expose_primary_image(cls, value):
        if isinstance(value, dict):
            return value
        images = getattr(value, "location_images", None) or []
        primary = next((image for image in images if image.is_primary), None)
        if primary is None and images:
            primary = min(images, key=lambda image: image.display_order)
        return {**{field: getattr(value, field, None) for field in cls.model_fields if field != "image_url"}, "image_url": primary.image_url if primary else None}


class Location(LocationResponse):
    pass


class LocationImageCreate(BaseModel):
    location_id: UUID
    image_url: str = Field(min_length=1)
    is_primary: bool = False
    display_order: int = Field(default=0, ge=0)


class LocationImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    location_id: UUID
    image_url: str
    is_primary: bool
    display_order: int
    created_at: datetime
