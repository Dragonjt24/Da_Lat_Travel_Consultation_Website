from datetime import date
from decimal import Decimal
from uuid import uuid4

import pytest
from app.schemas.account import AccountCreate, AccountResponse
from app.schemas.location import LocationCreate, LocationImageCreate
from app.schemas.plan import PlanCreate
from app.schemas.preference import PreferenceCreate
from app.schemas.review import ReviewCreate
from pydantic import ValidationError


def test_account_email_password_and_no_secret_response():
    value = AccountCreate(email="user@example.com", password="strong-pass")
    assert value.email == "user@example.com"
    assert "password" not in AccountResponse.model_fields
    assert "password_hash" not in AccountResponse.model_fields


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "invalid", "password": "strong-pass"},
        {"email": "user@example.com", "password": "short"},
    ],
)
def test_account_rejects_invalid_input(payload):
    with pytest.raises(ValidationError):
        AccountCreate(**payload)


def test_location_validates_coordinates_price_and_optional_supplier():
    value = LocationCreate(
        name="Datanla",
        address="Da Lat",
        latitude=11.9,
        longitude=108.4,
        price_min=10,
        price_max=20,
    )
    assert value.supplier_id is None
    with pytest.raises(ValidationError):
        LocationCreate(name="Bad", address="Da Lat", latitude=91)
    with pytest.raises(ValidationError):
        LocationCreate(name="Bad", address="Da Lat", price_min=20, price_max=10)


def test_review_rating_and_image_order():
    ReviewCreate(tourist_id=uuid4(), location_id=uuid4(), rating=5)
    LocationImageCreate(
        location_id=uuid4(), image_url="https://example.test/a.jpg", display_order=0
    )
    with pytest.raises(ValidationError):
        ReviewCreate(tourist_id=uuid4(), location_id=uuid4(), rating=6)
    with pytest.raises(ValidationError):
        LocationImageCreate(location_id=uuid4(), image_url="x", display_order=-1)


def test_plan_dates_and_jsonb_lists():
    PreferenceCreate(
        tourist_id=uuid4(),
        preferred_activities=["hiking"],
        preferred_categories=["nature"],
        duration_days=2,
        budget=Decimal(100),
    )
    PlanCreate(
        tourist_id=uuid4(),
        name="Trip",
        start_date=date(2026, 1, 1),
        end_date=date(2026, 1, 2),
    )
    with pytest.raises(ValidationError):
        PlanCreate(
            tourist_id=uuid4(),
            name="Trip",
            start_date=date(2026, 1, 3),
            end_date=date(2026, 1, 2),
        )
