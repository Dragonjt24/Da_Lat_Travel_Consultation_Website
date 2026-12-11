from app.main import app
from app.routers.locations import get_location_service
from app.services.exceptions import LocationNotFoundError
from fastapi.testclient import TestClient


def test_health_is_available_in_versioned_and_legacy_paths():
    client = TestClient(app)
    for path in ("/health", "/api/v1/health"):
        response = client.get(path)
        assert response.status_code == 200
        assert response.json()["status"] == "ok"


def test_openapi_documents_versioned_health_and_location():
    document = TestClient(app).get("/openapi.json").json()
    assert document["info"]["version"] == "1.0.0"
    assert "/api/v1/health" in document["paths"]
    assert "/api/v1/location" in document["paths"]


def test_validation_errors_have_stable_envelope():
    response = TestClient(app).get("/api/v1/location", params={"limit": 0})
    assert response.status_code == 422
    assert response.json()["error"] == "validation_error"
    assert response.json()["detail"]


def test_cors_uses_configured_development_origin():
    response = TestClient(app).options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_request_id_is_propagated_and_business_error_is_problem_detail():
    class MissingService:
        def get_public(self, location_id):
            raise LocationNotFoundError(location_id)

    app.dependency_overrides[get_location_service] = lambda: MissingService()
    try:
        response = TestClient(app).get(
            "/api/v1/location/00000000-0000-0000-0000-000000000001",
            headers={"X-Request-ID": "test-correlation-id"},
        )
        assert response.status_code == 404
        assert response.headers["X-Request-ID"] == "test-correlation-id"
        assert response.headers["content-type"].startswith("application/problem+json")
        assert response.json()["error"] == "business_error"
        assert response.json()["request_id"] == "test-correlation-id"
    finally:
        app.dependency_overrides.pop(get_location_service, None)


def test_internal_error_hides_exception_details():
    class BrokenService:
        def list_public(self, **kwargs):
            raise RuntimeError("password=super-secret database_url=hidden")

    app.dependency_overrides[get_location_service] = lambda: BrokenService()
    try:
        response = TestClient(app, raise_server_exceptions=False).get(
            "/api/v1/location"
        )
        assert response.status_code == 500
        body = response.json()
        assert body["error"] == "internal_server_error"
        assert "super-secret" not in response.text
        assert "database_url" not in response.text
    finally:
        app.dependency_overrides.pop(get_location_service, None)
