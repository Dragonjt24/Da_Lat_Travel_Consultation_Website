"""Location persistence contract, independent of HTTP and session lifecycle."""

from dataclasses import dataclass
from datetime import time
from decimal import Decimal
from typing import Literal, Protocol, TypedDict
from uuid import UUID

from app.models import Location

LocationStatus = Literal["ACTIVE", "INACTIVE", "PENDING", "HIDDEN"]
LocationSort = Literal[
    "name", "-name", "price_min", "-price_min", "created_at", "-created_at"
]


@dataclass(frozen=True)
class LocationQuery:
    search: str | None = None
    status: LocationStatus | None = None
    supplier_id: UUID | None = None
    type_id: UUID | None = None
    min_price: Decimal | None = None
    max_price: Decimal | None = None
    limit: int | None = 50
    offset: int = 0
    sort: LocationSort = "name"
    include_related: bool = False

    def __post_init__(self) -> None:
        if self.limit is not None and not 1 <= self.limit <= 100:
            raise ValueError("limit must be between 1 and 100")
        if self.offset < 0:
            raise ValueError("offset must be nonnegative")
        if self.sort not in (
            "name",
            "-name",
            "price_min",
            "-price_min",
            "created_at",
            "-created_at",
        ):
            raise ValueError("Unsupported location sort")
        if self.status is not None and self.status not in (
            "ACTIVE",
            "INACTIVE",
            "PENDING",
            "HIDDEN",
        ):
            raise ValueError("Unsupported location status")
        for price in (self.min_price, self.max_price):
            if price is not None and (not price.is_finite() or price < 0):
                raise ValueError("Prices must be finite and nonnegative")
        if (
            self.min_price is not None
            and self.max_price is not None
            and self.min_price > self.max_price
        ):
            raise ValueError("min_price must not exceed max_price")


class LocationChanges(TypedDict, total=False):
    supplier_id: UUID | None
    name: str
    address: str
    description: str | None
    price_min: Decimal | None
    price_max: Decimal | None
    latitude: Decimal | None
    longitude: Decimal | None
    opening_time: time | None
    closing_time: time | None
    phone: str | None
    website_url: str | None
    status: LocationStatus


class LocationRepository(Protocol):
    """Missing records return None/False; persistence errors propagate to caller.

    Writes flush but never commit or roll back. Caller owns the transaction.
    ORM entities stay inside the application; the HTTP boundary builds DTOs.
    """

    def list(self, query: LocationQuery) -> list[Location]: ...
    def get(
        self,
        location_id: UUID,
        *,
        status: LocationStatus | None = None,
        include_related: bool = False,
    ) -> Location | None: ...
    def create(self, location: Location) -> Location: ...
    def update(
        self, location_id: UUID, changes: LocationChanges
    ) -> Location | None: ...
    def delete(self, location_id: UUID) -> bool: ...
