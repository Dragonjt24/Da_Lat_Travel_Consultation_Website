"""SQLAlchemy implementation. No HTTP logic, global sessions, or commits."""

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import Select, select
from sqlalchemy.orm import Session, joinedload, raiseload, selectinload

from app.models import Location, LocationType
from app.repositories.location import LocationChanges, LocationQuery, LocationStatus


class SQLAlchemyLocationRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    @staticmethod
    def _select(include_related: bool) -> Select[Location]:
        statement = select(Location).options(raiseload("*"))
        if include_related:
            statement = statement.options(
                joinedload(Location.supplier),
                selectinload(Location.location_images),
                selectinload(Location.types),
            )
        return statement

    def list(self, query: LocationQuery) -> list[Location]:
        statement = self._select(query.include_related)
        if query.status is not None:
            statement = statement.where(Location.status == query.status)
        if query.supplier_id is not None:
            statement = statement.where(Location.supplier_id == query.supplier_id)
        if query.type_id is not None:
            statement = statement.where(
                Location.types.any(LocationType.id == query.type_id)
            )
        if query.search:
            statement = statement.where(
                Location.name.icontains(query.search, autoescape=True)
            )
        # Filter known starting prices, not interval overlap; NULL prices are excluded.
        if query.min_price is not None:
            statement = statement.where(Location.price_min >= query.min_price)
        if query.max_price is not None:
            statement = statement.where(Location.price_min <= query.max_price)
        column = {
            "name": Location.name,
            "price_min": Location.price_min,
            "created_at": Location.created_at,
        }[query.sort.lstrip("-")]
        ordering = column.desc() if query.sort.startswith("-") else column.asc()
        statement = statement.order_by(ordering.nulls_last(), Location.id.asc()).offset(
            query.offset
        )
        if query.limit is not None:
            statement = statement.limit(query.limit)
        return list(self._session.scalars(statement))

    def get(
        self,
        location_id: UUID,
        *,
        status: LocationStatus | None = None,
        include_related: bool = False,
    ) -> Location | None:
        statement = self._select(include_related).where(Location.id == location_id)
        if status is not None:
            statement = statement.where(Location.status == status)
        return self._session.scalar(statement)

    def create(self, location: Location) -> Location:
        self._session.add(location)
        self._session.flush()
        return location

    def update(self, location_id: UUID, changes: LocationChanges) -> Location | None:
        if set(changes) - LocationChanges.__annotations__.keys():
            raise ValueError("Unsupported location update field")
        location = self.get(location_id)
        if location is None:
            return None
        for field, value in changes.items():
            setattr(location, field, value)
        if changes:
            location.updated_at = datetime.now(UTC)
            self._session.flush()
        return location

    def delete(self, location_id: UUID) -> bool:
        location = self.get(location_id)
        if location is None:
            return False
        self._session.delete(location)
        self._session.flush()
        return True
