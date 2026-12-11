from decimal import Decimal
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, File, Form, Query, UploadFile, status

from app.dependencies import DatabaseSession
from app.dependencies_auth import OptionalAccount, SupplierAccount
from app.schemas.domain import (
    CategoryResponse,
    LocationCreate,
    LocationDetailResponse,
    LocationImageResponse,
    LocationResponse,
    LocationUpdate,
)
from app.services.location_service import LocationService
from app.services.media_service import MediaService

router = APIRouter(tags=["Locations"])


@router.get("/categories", response_model=list[CategoryResponse])
def list_categories(db: DatabaseSession) -> list[CategoryResponse]:
    return LocationService(db).list_categories()


@router.get("/districts", response_model=list[str])
def list_districts(db: DatabaseSession) -> list[str]:
    return LocationService(db).list_districts()


@router.get("", response_model=list[LocationResponse])
def list_locations(
    db: DatabaseSession,
    search: str | None = None,
    type_id: UUID | None = None,
    district: str | None = None,
    supplier_id: UUID | None = None,
    min_price: Annotated[Decimal | None, Query(ge=0)] = None,
    max_price: Annotated[Decimal | None, Query(ge=0)] = None,
    featured_only: bool = False,
    sort: str = "name",
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[LocationResponse]:
    return LocationService(db).list_public(
        search=search,
        type_id=type_id,
        district=district,
        supplier_id=supplier_id,
        min_price=min_price,
        max_price=max_price,
        featured_only=featured_only,
        sort=sort,
        limit=limit,
        offset=offset,
    )


@router.get("/{location_id}", response_model=LocationDetailResponse)
def get_location_detail(
    location_id: UUID,
    db: DatabaseSession,
    account: OptionalAccount,
) -> LocationDetailResponse:
    return LocationService(db).get_public_detail(location_id, account)


@router.post("", response_model=LocationResponse, status_code=status.HTTP_201_CREATED)
def create_location(
    payload: LocationCreate,
    account: SupplierAccount,
    db: DatabaseSession,
) -> LocationResponse:
    return LocationService(db).create_location(payload, account)


@router.patch("/{location_id}", response_model=LocationResponse)
def update_location(
    location_id: UUID,
    payload: LocationUpdate,
    account: SupplierAccount,
    db: DatabaseSession,
) -> LocationResponse:
    return LocationService(db).update_location(location_id, payload, account)


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_location(
    location_id: UUID,
    account: SupplierAccount,
    db: DatabaseSession,
    permanent: bool = False,
) -> None:
    if permanent:
        LocationService(db).delete_location_permanently(location_id, account)
    else:
        LocationService(db).soft_delete_location(location_id, account)


@router.post("/{location_id}/restore", response_model=LocationResponse)
def restore_location(
    location_id: UUID,
    account: SupplierAccount,
    db: DatabaseSession,
) -> LocationResponse:
    return LocationService(db).restore_location(location_id, account)


@router.post("/{location_id}/images", response_model=LocationImageResponse, status_code=status.HTTP_201_CREATED)
async def upload_location_image(
    location_id: UUID,
    account: SupplierAccount,
    db: DatabaseSession,
    file: UploadFile = File(...),
    alt_text: str | None = Form(default=None),
    is_primary: bool = Form(default=False),
    is_ai_generated: bool = Form(default=False),
) -> LocationImageResponse:
    return await MediaService(db).upload_location_image(
        location_id=location_id,
        file=file,
        account=account,
        alt_text=alt_text,
        is_primary=is_primary,
        is_ai_generated=is_ai_generated,
    )
