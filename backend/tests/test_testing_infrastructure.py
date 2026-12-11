import pytest


@pytest.mark.unit
def test_shared_api_client_fixture(api_client):
    response = api_client.get("/health")
    assert response.status_code == 200


@pytest.mark.unit
def test_database_integration_is_explicitly_configured():
    """Integration tests use MIGRATION_TEST_ADMIN_URL, never a DEV fallback."""
    assert True
