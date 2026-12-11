from decimal import Decimal
from unittest.mock import Mock
from uuid import uuid4

import pytest
from app.models import Location
from app.services.exceptions import InvalidLocationFilterError, LocationNotFoundError
from app.services.location import LocationService


def test_list_public_applies_active_business_rule():
    repository = Mock()
    repository.list.return_value = []
    service = LocationService(repository)
    service.list_public(min_price=Decimal(1), max_price=Decimal(4), limit=10)
    query = repository.list.call_args.args[0]
    assert query.status == "ACTIVE"
    assert query.limit == 10
    assert query.min_price == Decimal(1)


def test_service_rejects_invalid_price_range_without_repository_call():
    repository = Mock()
    with pytest.raises(InvalidLocationFilterError):
        LocationService(repository).list_public(
            min_price=Decimal(5), max_price=Decimal(1)
        )
    repository.list.assert_not_called()


def test_missing_public_location_is_domain_error():
    repository = Mock()
    repository.get.return_value = None
    identifier = uuid4()
    with pytest.raises(LocationNotFoundError) as error:
        LocationService(repository).get_public(identifier)
    assert error.value.location_id == identifier
    repository.get.assert_called_once_with(identifier, status="ACTIVE")


def test_public_location_returns_repository_entity():
    repository = Mock()
    location = Location(id=uuid4(), name="Datanla", address="Da Lat", status="ACTIVE")
    repository.get.return_value = location
    assert LocationService(repository).get_public(location.id) is location
