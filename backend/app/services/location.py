"""Location business rules, independent of FastAPI and SQLAlchemy."""

from decimal import Decimal
from uuid import UUID

from app.models import Location
from app.repositories.location import LocationQuery, LocationRepository, LocationSort
from app.services.exceptions import (
    InvalidLocationFilterError,
    LocationNotFoundError,
    OwnershipError,
)


class LocationService:
    def __init__(self, repository: LocationRepository) -> None:
        self._repository = repository

    def list_public(
        self,
        *,
        search: str | None = None,
        supplier_id: UUID | None = None,
        type_id: UUID | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        limit: int | None = None,
        offset: int = 0,
        sort: LocationSort = "name",
    ) -> list[Location]:
        if min_price is not None and max_price is not None and min_price > max_price:
            raise InvalidLocationFilterError("min_price must not exceed max_price")
        return self._repository.list(
            LocationQuery(
                search=search,
                status="ACTIVE",
                include_related=True,
                supplier_id=supplier_id,
                type_id=type_id,
                min_price=min_price,
                max_price=max_price,
                limit=limit,
                offset=offset,
                sort=sort,
            )
        )

    def get_public(self, location_id: UUID) -> Location:
        location = self._repository.get(location_id, status="ACTIVE")
        if location is None:
            raise LocationNotFoundError(location_id)
        return location

    def create_for_supplier(self, location: Location, supplier_id: UUID) -> Location:
        if location.supplier_id != supplier_id:
            raise OwnershipError("location")
        # New supplier content enters moderation; administrators may change it later.
        location.status = "PENDING"
        return self._repository.create(location)

    def update_for_supplier(self, location_id: UUID, supplier_id: UUID, changes):
        location = self._repository.get(location_id)
        if location is None:
            raise LocationNotFoundError(location_id)
        if location.supplier_id != supplier_id:
            raise OwnershipError("location")
        changes = dict(changes)
        changes.pop("status", None)
        changes.pop("supplier_id", None)
        return self._repository.update(location_id, changes)

    def delete_for_supplier(self, location_id: UUID, supplier_id: UUID) -> None:
        location = self._repository.get(location_id)
        if location is None:
            raise LocationNotFoundError(location_id)
        if location.supplier_id != supplier_id:
            raise OwnershipError("location")
        self._repository.delete(location_id)
