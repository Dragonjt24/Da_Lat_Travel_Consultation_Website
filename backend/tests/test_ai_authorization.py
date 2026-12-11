import pytest
from fastapi import HTTPException
from starlette.requests import Request

from app.dependencies_auth import require_roles, oauth2_scheme
from app.main import app
from types import SimpleNamespace
from uuid import uuid4

@pytest.mark.anyio
async def test_missing_bearer_rejected():
    request = Request({"type": "http", "headers": []})
    with pytest.raises(HTTPException) as error:
        await oauth2_scheme(request)
    assert error.value.status_code == 401

def test_wrong_role_rejected():
    service = SimpleNamespace(current_user=lambda account_id: SimpleNamespace(roles=[]))
    with pytest.raises(HTTPException) as error:
        require_roles("TOURIST", "ADMIN")(uuid4(), service)
    assert error.value.status_code == 403

def test_ai_openapi_requires_bearer():
    operation = app.openapi()["paths"]["/api/v1/ai/consult"]["post"]
    assert operation["security"]
