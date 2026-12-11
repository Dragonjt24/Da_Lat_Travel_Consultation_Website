from decimal import Decimal
from typing import Annotated
from uuid import UUID

from app.dependencies import LocationServiceDependency
from app.dependencies import get_location_repository as _get_location_repository
from app.dependencies import get_location_service as _get_location_service
from app.repositories.location import LocationSort
from app.schemas.public_location import PublicLocationResponse
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/api/v1/location", tags=["location"])


# Re-export providers for existing dependency overrides and integrations.
Service = LocationServiceDependency
get_location_repository = _get_location_repository
get_location_service = _get_location_service


@router.get("", response_model=list[PublicLocationResponse])
def list_locations(
    service: Service,
    search: str | None = None,
    supplier_id: UUID | None = None,
    type_id: UUID | None = None,
    min_price: Annotated[Decimal | None, Query(ge=0, allow_inf_nan=False)] = None,
    max_price: Annotated[Decimal | None, Query(ge=0, allow_inf_nan=False)] = None,
    limit: Annotated[int | None, Query(ge=1, le=100)] = None,
    offset: Annotated[int, Query(ge=0)] = 0,
    sort: LocationSort = "name",
) -> list[PublicLocationResponse]:
    locations = service.list_public(
        search=search,
        supplier_id=supplier_id,
        type_id=type_id,
        min_price=min_price,
        max_price=max_price,
        limit=limit,
        offset=offset,
        sort=sort,
    )
    return [PublicLocationResponse.model_validate(location) for location in locations]


@router.get("/{location_id}", response_model=PublicLocationResponse)
def get_location(location_id: str, service: Service) -> PublicLocationResponse:
    try:
        parsed_id = UUID(location_id)
    except ValueError:
        raise HTTPException(
            status_code=400, detail="Mã địa điểm không hợp lệ"
        ) from None
    location = service.get_public(parsed_id)
    return PublicLocationResponse.model_validate(location)
