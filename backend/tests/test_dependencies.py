from unittest.mock import Mock

from app.database import get_db
from app.dependencies import get_location_repository, get_location_service
from app.services.location import LocationService


def test_database_dependency_closes_session():
    session = Mock()

    def fake_session_factory():
        return session

    original = __import__("app.database", fromlist=["SessionLocal"]).SessionLocal
    module = __import__("app.database", fromlist=["SessionLocal"])
    module.SessionLocal = fake_session_factory
    try:
        generator = get_db()
        assert next(generator) is session
        generator.close()
        session.close.assert_called_once()
    finally:
        module.SessionLocal = original


def test_repository_and_service_providers_compose_without_global_state():
    session = Mock()
    repository = get_location_repository(session)
    service = get_location_service(repository)
    assert service is not None
    assert isinstance(service, LocationService)
    assert service._repository is repository
