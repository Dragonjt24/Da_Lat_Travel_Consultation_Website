from uuid import UUID

from fastapi import APIRouter, status
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.dependencies import DatabaseSession
from app.dependencies_auth import SupplierAccount
from app.models import AuditLog, Bookmark, Location, ProviderService, Review
from app.schemas.domain import (
    LocationResponse,
    ProviderServiceCreate,
    ProviderServiceResponse,
    ProviderServiceUpdate,
    ReviewResponse,
    SupplierOverviewResponse,
    SupplierProfileUpdate,
    SupplierResponse,
)
from app.services.exceptions import NotFoundError, OwnershipError
from app.services.location_service import LocationService

router = APIRouter(tags=["Providers"])


@router.get("/me", response_model=SupplierResponse)
def get_my_supplier_profile(account: SupplierAccount) -> SupplierResponse:
    if account.supplier is None:
        raise NotFoundError("Tài khoản chưa có hồ sơ nhà cung cấp")
    return SupplierResponse.model_validate(account.supplier)


@router.patch("/me", response_model=SupplierResponse)
def update_my_supplier_profile(
    payload: SupplierProfileUpdate,
    account: SupplierAccount,
    db: DatabaseSession,
) -> SupplierResponse:
    if account.supplier is None:
        raise NotFoundError("Tài khoản chưa có hồ sơ nhà cung cấp")
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(account.supplier, field, val)
    db.flush()
    return SupplierResponse.model_validate(account.supplier)


@router.get("/locations", response_model=list[LocationResponse])
def list_my_locations(account: SupplierAccount, db: DatabaseSession) -> list[LocationResponse]:
    if account.supplier is None:
        return []
    service = LocationService(db)
    rows = db.scalars(
        select(Location)
        .where(Location.supplier_id == account.supplier.id)
        .options(
            selectinload(Location.location_images),
            selectinload(Location.categories),
            selectinload(Location.reviews),
        )
        .order_by(Location.updated_at.desc())
    ).all()
    return [service._to_location_response(loc) for loc in rows]


@router.get("/services", response_model=list[ProviderServiceResponse])
def list_my_services(account: SupplierAccount, db: DatabaseSession) -> list[ProviderServiceResponse]:
    if account.supplier is None:
        return []
    rows = db.scalars(
        select(ProviderService)
        .where(ProviderService.supplier_id == account.supplier.id)
        .order_by(ProviderService.created_at.desc())
    ).all()
    return [ProviderServiceResponse.model_validate(s) for s in rows]


@router.post("/services", response_model=ProviderServiceResponse, status_code=status.HTTP_201_CREATED)
def create_service(
    payload: ProviderServiceCreate,
    account: SupplierAccount,
    db: DatabaseSession,
) -> ProviderServiceResponse:
    if account.supplier is None:
        raise OwnershipError("nhà cung cấp")
    if payload.location_id is not None:
        loc = db.get(Location, payload.location_id)
        if loc is None or loc.supplier_id != account.supplier.id:
            raise OwnershipError("địa điểm")

    service = ProviderService(
        supplier_id=account.supplier.id,
        location_id=payload.location_id,
        name=payload.name.strip(),
        description=payload.description,
        price=payload.price,
        unit=payload.unit,
        is_active=payload.is_active,
    )
    db.add(service)
    db.flush()
    return ProviderServiceResponse.model_validate(service)


@router.patch("/services/{service_id}", response_model=ProviderServiceResponse)
def update_service(
    service_id: UUID,
    payload: ProviderServiceUpdate,
    account: SupplierAccount,
    db: DatabaseSession,
) -> ProviderServiceResponse:
    service = db.get(ProviderService, service_id)
    if service is None:
        raise NotFoundError("Không tìm thấy dịch vụ")
    if account.supplier is None or service.supplier_id != account.supplier.id:
        raise OwnershipError("dịch vụ")
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(service, field, val)
    db.flush()
    return ProviderServiceResponse.model_validate(service)


@router.delete("/services/{service_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_service(
    service_id: UUID,
    account: SupplierAccount,
    db: DatabaseSession,
) -> None:
    service = db.get(ProviderService, service_id)
    if service is None:
        raise NotFoundError("Không tìm thấy dịch vụ")
    if account.supplier is None or service.supplier_id != account.supplier.id:
        raise OwnershipError("dịch vụ")
    db.delete(service)
    db.flush()


@router.get("/reviews", response_model=list[ReviewResponse])
def list_supplier_reviews(account: SupplierAccount, db: DatabaseSession) -> list[ReviewResponse]:
    if account.supplier is None:
        return []
    rows = db.scalars(
        select(Review)
        .join(Location, Review.location_id == Location.id)
        .where(Location.supplier_id == account.supplier.id)
        .options(selectinload(Review.tourist), selectinload(Review.location))
        .order_by(Review.created_at.desc())
    ).all()
    return [
        ReviewResponse(
            id=r.id,
            tourist_id=r.tourist_id,
            tourist_name=r.tourist.full_name if r.tourist else "Du khách",
            location_id=r.location_id,
            location_name=r.location.name if r.location else None,
            rating=r.rating,
            comment=r.comment,
            status=r.status,
            is_sample=r.is_sample,
            created_at=r.created_at,
        )
        for r in rows
    ]


@router.get("/overview", response_model=SupplierOverviewResponse)
def supplier_overview(account: SupplierAccount, db: DatabaseSession) -> SupplierOverviewResponse:
    if account.supplier is None:
        return SupplierOverviewResponse(
            total_locations=0,
            active_locations=0,
            pending_locations=0,
            hidden_locations=0,
            total_services=0,
            active_services=0,
            total_reviews=0,
            avg_rating=0.0,
            total_bookmarks=0,
            rating_breakdown={"5": 0, "4": 0, "3": 0, "2": 0, "1": 0},
        )
    sup_id = account.supplier.id
    locs = db.scalars(select(Location).where(Location.supplier_id == sup_id)).all()
    svcs = db.scalars(select(ProviderService).where(ProviderService.supplier_id == sup_id)).all()
    revs = db.scalars(
        select(Review)
        .join(Location, Review.location_id == Location.id)
        .where(Location.supplier_id == sup_id)
    ).all()
    total_bookmarks = (
        db.scalar(
            select(func.count())
            .select_from(Bookmark)
            .join(Location, Bookmark.location_id == Location.id)
            .where(Location.supplier_id == sup_id)
        )
        or 0
    )

    visible_revs = [r for r in revs if r.status != "HIDDEN"]
    avg_rating = round(sum(r.rating for r in visible_revs) / len(visible_revs), 1) if visible_revs else 0.0
    breakdown = {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0}
    for r in visible_revs:
        key = str(r.rating)
        if key in breakdown:
            breakdown[key] += 1

    return SupplierOverviewResponse(
        total_locations=len(locs),
        active_locations=sum(1 for l in locs if l.status == "ACTIVE"),
        pending_locations=sum(1 for l in locs if l.status == "PENDING"),
        hidden_locations=sum(1 for l in locs if l.status == "HIDDEN"),
        total_services=len(svcs),
        active_services=sum(1 for s in svcs if s.is_active),
        total_reviews=len(revs),
        avg_rating=avg_rating,
        total_bookmarks=total_bookmarks,
        rating_breakdown=breakdown,
    )


@router.post("/reviews/{review_id}/report", response_model=ReviewResponse)
def report_supplier_review(
    review_id: UUID,
    account: SupplierAccount,
    db: DatabaseSession,
) -> ReviewResponse:
    rev = db.scalar(
        select(Review)
        .where(Review.id == review_id)
        .options(selectinload(Review.location), selectinload(Review.tourist))
    )
    if rev is None:
        raise NotFoundError("Không tìm thấy đánh giá")
    if account.supplier is None or rev.location is None or rev.location.supplier_id != account.supplier.id:
        raise OwnershipError("đánh giá")
    rev.status = "REPORTED"
    db.add(
        AuditLog(
            actor_account_id=account.id,
            action="REVIEW_REPORTED_BY_SUPPLIER",
            target_type="review",
            target_id=str(rev.id),
            metadata_json={"location_id": str(rev.location_id)},
        )
    )
    db.flush()
    return ReviewResponse(
        id=rev.id,
        tourist_id=rev.tourist_id,
        tourist_name=rev.tourist.full_name if rev.tourist else "Du khách",
        location_id=rev.location_id,
        location_name=rev.location.name if rev.location else None,
        rating=rev.rating,
        comment=rev.comment,
        status=rev.status,
        is_sample=rev.is_sample,
        created_at=rev.created_at,
    )
