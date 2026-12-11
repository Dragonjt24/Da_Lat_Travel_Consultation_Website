from unittest.mock import Mock
from uuid import uuid4

import pytest
from app.models import Location
from app.services.exceptions import LocationNotFoundError, OwnershipError
from app.services.location import LocationService


def test_supplier_can_create_only_owned_location():
    repository = Mock()
    supplier_id = uuid4()
    location = Location(supplier_id=supplier_id, name="Cafe", address="Da Lat")
    LocationService(repository).create_for_supplier(location, supplier_id)
    assert location.status == "PENDING"
    repository.create.assert_called_once_with(location)


def test_supplier_cannot_update_or_delete_foreign_location():
    repository = Mock()
    owner = uuid4()
    location = Location(id=uuid4(), supplier_id=owner, name="Cafe", address="Da Lat")
    repository.get.return_value = location
    service = LocationService(repository)
    with pytest.raises(OwnershipError):
        service.update_for_supplier(location.id, uuid4(), {"name": "Changed"})
    with pytest.raises(OwnershipError):
        service.delete_for_supplier(location.id, uuid4())
    repository.update.assert_not_called()
    repository.delete.assert_not_called()


def test_missing_owned_location_is_not_silently_created():
    repository = Mock()
    repository.get.return_value = None
    with pytest.raises(LocationNotFoundError):
        LocationService(repository).update_for_supplier(uuid4(), uuid4(), {})
