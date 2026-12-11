"""Shared pytest fixtures and cleanup for independent test execution."""

import pytest
from app.main import app
from fastapi.testclient import TestClient


@pytest.fixture
def api_client():
    """A client whose lifespan and dependency overrides are isolated per test."""
    with TestClient(app) as client:
        yield client


@pytest.fixture(autouse=True)
def clear_dependency_overrides():
    """Prevent one API test's override from affecting another test."""
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()
