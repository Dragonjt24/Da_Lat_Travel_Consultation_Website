from decimal import Decimal
from uuid import uuid4

from fastapi.testclient import TestClient

from app.core.jwt import create_access_token, decode_token
from app.core.security import hash_password, verify_password
from app.main import app
from app.schemas.domain import ConsultationRequest, LocationCreate, PlanCreate
from datetime import date


def test_password_hashing_and_jwt_roundtrip():
    raw = "DaLat@2026Secure!"
    hashed = hash_password(raw)
    assert hashed != raw
    assert verify_password(raw, hashed) is True
    assert verify_password("wrong", hashed) is False

    account_id = uuid4()
    token = create_access_token(account_id, ["TOURIST"], token_version=2)
    payload = decode_token(token, "access")
    assert payload["sub"] == str(account_id)
    assert payload["roles"] == ["TOURIST"]
    assert payload["ver"] == 2


def test_schema_validations():
    loc = LocationCreate(
        name="Đồi Thiên Phúc Đức",
        address="Phường 7, Đà Lạt",
        price_min=Decimal("0"),
        price_max=Decimal("50000"),
    )
    assert loc.name == "Đồi Thiên Phúc Đức"

    plan = PlanCreate(
        name="Chuyến đi Đà Lạt 2N1Đ",
        start_date=date(2026, 12, 20),
        end_date=date(2026, 12, 21),
    )
    assert plan.status == "DRAFT"

    req = ConsultationRequest(
        duration_days=2,
        budget=Decimal("2000000"),
        number_of_people=2,
        preferences=["thiên nhiên", "cà phê"],
    )
    assert req.duration_days == 2


def test_protected_routes_require_auth():
    client = TestClient(app)
    assert client.get("/auth/me").status_code == 401
    assert client.get("/api/v1/plans").status_code == 401
    assert client.get("/api/v1/bookmarks").status_code == 401
    assert client.get("/api/v1/admin/stats").status_code == 401
    assert client.get("/api/v1/providers/locations").status_code == 401
