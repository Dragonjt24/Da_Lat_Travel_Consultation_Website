from uuid import UUID

from fastapi import APIRouter, status
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.dependencies import DatabaseSession
from app.dependencies_auth import AdminAccount
from app.models import (
    AIConsultation,
    Account,
    AuditLog,
    Location,
    LocationType,
    LocationTypeMapping,
    Plan,
    Review,
    Supplier,
    Tourist,
)
from app.repositories.auth import AuthRepository
from app.schemas.auth import AccountResponse, AdminCreateAccountRequest
from app.schemas.domain import (
    AdminAccountStatusUpdate,
    AdminAiConsultationSummary,
    AdminCategoryCreate,
    AdminCategorySummary,
    AdminChartPoint,
    AdminOverviewResponse,
    AdminPlanSummary,
    AdminStatsResponse,
    AdminStatusUpdate,
    AuditLogResponse,
    CategoryResponse,
    LocationResponse,
    ReviewResponse,
    SupplierResponse,
)
from app.services.auth import AuthService
from app.services.exceptions import ConflictError, NotFoundError
from app.services.location_service import LocationService

router = APIRouter(tags=["Admin"])


def _compute_stats(db: DatabaseSession) -> AdminStatsResponse:
    return AdminStatsResponse(
        total_accounts=int(db.scalar(select(func.count()).select_from(Account)) or 0),
        total_tourists=int(db.scalar(select(func.count()).select_from(Tourist)) or 0),
        total_suppliers=int(db.scalar(select(func.count()).select_from(Supplier)) or 0),
        pending_suppliers=int(db.scalar(select(func.count()).select_from(Supplier).where(Supplier.status == "PENDING")) or 0),
        total_locations=int(db.scalar(select(func.count()).select_from(Location)) or 0),
        active_locations=int(db.scalar(select(func.count()).select_from(Location).where(Location.status == "ACTIVE")) or 0),
        pending_locations=int(db.scalar(select(func.count()).select_from(Location).where(Location.status == "PENDING")) or 0),
        total_reviews=int(db.scalar(select(func.count()).select_from(Review)) or 0),
        reported_reviews=int(db.scalar(select(func.count()).select_from(Review).where(Review.status == "REPORTED")) or 0),
        total_plans=int(db.scalar(select(func.count()).select_from(Plan)) or 0),
        total_ai_consultations=int(db.scalar(select(func.count()).select_from(AIConsultation)) or 0),
    )


@router.get("/stats", response_model=AdminStatsResponse)
def get_stats(admin: AdminAccount, db: DatabaseSession) -> AdminStatsResponse:
    _ = admin
    return _compute_stats(db)


@router.get("/overview", response_model=AdminOverviewResponse)
def get_overview(admin: AdminAccount, db: DatabaseSession) -> AdminOverviewResponse:
    _ = admin
    stats = _compute_stats(db)

    cat_rows = db.execute(
        select(
            LocationType.id,
            LocationType.name,
            LocationType.description,
            func.count(LocationTypeMapping.location_id),
        )
        .outerjoin(LocationTypeMapping, LocationType.id == LocationTypeMapping.type_id)
        .group_by(LocationType.id, LocationType.name, LocationType.description)
        .order_by(LocationType.name.asc())
    ).all()
    categories = [
        AdminCategorySummary(id=r[0], name=r[1], description=r[2], location_count=int(r[3] or 0))
        for r in cat_rows
    ]
    by_category = [AdminChartPoint(label=c.name, count=c.location_count) for c in categories]

    dist_rows = db.execute(
        select(Location.district, func.count(Location.id))
        .where(Location.district.is_not(None))
        .group_by(Location.district)
        .order_by(func.count(Location.id).desc())
        .limit(10)
    ).all()
    by_district = [AdminChartPoint(label=str(r[0]), count=int(r[1] or 0)) for r in dist_rows]

    plan_rows = db.scalars(
        select(Plan)
        .options(selectinload(Plan.tourist).selectinload(Tourist.account), selectinload(Plan.details))
        .order_by(Plan.created_at.desc())
        .limit(20)
    ).all()
    recent_plans = [
        AdminPlanSummary(
            id=p.id,
            name=p.name,
            tourist_name=p.tourist.full_name if p.tourist else "Du khách",
            tourist_email=p.tourist.account.email if p.tourist and p.tourist.account else "",
            start_date=p.start_date,
            end_date=p.end_date,
            total_cost=p.total_cost,
            status=p.status,
            stop_count=len(p.details),
            created_at=p.created_at,
        )
        for p in plan_rows
    ]

    ai_rows = db.scalars(
        select(AIConsultation)
        .options(selectinload(AIConsultation.proposals))
        .order_by(AIConsultation.created_at.desc())
        .limit(20)
    ).all()
    recent_consultations = [
        AdminAiConsultationSummary(
            id=c.id,
            question=c.question,
            response=c.response,
            model_name=c.model_name,
            proposal_count=len(c.proposals),
            created_at=c.created_at,
        )
        for c in ai_rows
    ]

    return AdminOverviewResponse(
        stats=stats,
        by_category=by_category,
        by_district=by_district,
        categories=categories,
        recent_plans=recent_plans,
        recent_consultations=recent_consultations,
    )


@router.get("/accounts", response_model=list[AccountResponse])
def list_accounts(admin: AdminAccount, db: DatabaseSession) -> list[AccountResponse]:
    _ = admin
    auth_service = AuthService(AuthRepository(db))
    rows = db.scalars(
        select(Account)
        .options(
            selectinload(Account.roles),
            selectinload(Account.tourist),
            selectinload(Account.supplier),
            selectinload(Account.administrator),
        )
        .order_by(Account.created_at.desc())
        .limit(100)
    ).all()
    return [auth_service.to_account_response(acc) for acc in rows]


@router.post("/accounts", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def create_account(
    payload: AdminCreateAccountRequest,
    admin: AdminAccount,
    db: DatabaseSession,
) -> AccountResponse:
    auth_service = AuthService(AuthRepository(db))
    acc = auth_service.admin_create_account(payload, admin.id)
    return auth_service.to_account_response(acc)


@router.patch("/accounts/{account_id}/status", response_model=AccountResponse)
def update_account_status(
    account_id: UUID,
    payload: AdminAccountStatusUpdate,
    admin: AdminAccount,
    db: DatabaseSession,
) -> AccountResponse:
    auth_repo = AuthRepository(db)
    acc = auth_repo.account(account_id)
    if acc is None:
        raise NotFoundError("Không tìm thấy tài khoản")
    acc.status = payload.status
    auth_repo.log_audit(admin.id, "ACCOUNT_STATUS_UPDATED", "account", str(account_id), {"status": payload.status})
    db.flush()
    return AuthService(auth_repo).to_account_response(acc)


@router.get("/suppliers", response_model=list[SupplierResponse])
def list_suppliers(admin: AdminAccount, db: DatabaseSession) -> list[SupplierResponse]:
    _ = admin
    rows = db.scalars(select(Supplier).order_by(Supplier.created_at.desc())).all()
    return [SupplierResponse.model_validate(s) for s in rows]


@router.patch("/suppliers/{supplier_id}/status", response_model=SupplierResponse)
def moderate_supplier(
    supplier_id: UUID,
    payload: AdminStatusUpdate,
    admin: AdminAccount,
    db: DatabaseSession,
) -> SupplierResponse:
    supplier = db.get(Supplier, supplier_id)
    if supplier is None:
        raise NotFoundError("Không tìm thấy nhà cung cấp")
    supplier.status = payload.status
    db.add(AuditLog(actor_account_id=admin.id, action="SUPPLIER_MODERATED", target_type="supplier", target_id=str(supplier_id), metadata_json={"status": payload.status}))
    db.flush()
    return SupplierResponse.model_validate(supplier)


@router.get("/locations", response_model=list[LocationResponse])
def list_all_locations(admin: AdminAccount, db: DatabaseSession) -> list[LocationResponse]:
    _ = admin
    svc = LocationService(db)
    rows = db.scalars(
        select(Location)
        .options(
            selectinload(Location.location_images),
            selectinload(Location.categories),
            selectinload(Location.reviews),
        )
        .order_by(Location.created_at.desc())
    ).all()
    return [svc._to_location_response(loc) for loc in rows]


@router.patch("/locations/{location_id}/status", response_model=LocationResponse)
def moderate_location(
    location_id: UUID,
    payload: AdminStatusUpdate,
    admin: AdminAccount,
    db: DatabaseSession,
) -> LocationResponse:
    loc = db.get(Location, location_id)
    if loc is None:
        raise NotFoundError("Không tìm thấy địa điểm")
    loc.status = payload.status
    if payload.is_featured is not None:
        loc.is_featured = payload.is_featured
    db.add(AuditLog(actor_account_id=admin.id, action="LOCATION_MODERATED", target_type="location", target_id=str(location_id), metadata_json={"status": payload.status}))
    db.flush()
    return LocationService(db)._get_loaded_response(loc.id)


@router.post("/categories", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: AdminCategoryCreate,
    admin: AdminAccount,
    db: DatabaseSession,
) -> CategoryResponse:
    existing = db.scalar(select(LocationType).where(LocationType.name == payload.name.strip()))
    if existing:
        raise ConflictError("Danh mục đã tồn tại")
    cat = LocationType(name=payload.name.strip(), description=payload.description)
    db.add(cat)
    db.add(AuditLog(actor_account_id=admin.id, action="CATEGORY_CREATED", target_type="location_type", metadata_json={"name": cat.name}))
    db.flush()
    return CategoryResponse.model_validate(cat)


@router.patch("/categories/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: UUID,
    payload: AdminCategoryCreate,
    admin: AdminAccount,
    db: DatabaseSession,
) -> CategoryResponse:
    cat = db.get(LocationType, category_id)
    if cat is None:
        raise NotFoundError("Không tìm thấy danh mục")
    cat.name = payload.name.strip()
    cat.description = payload.description
    db.add(AuditLog(actor_account_id=admin.id, action="CATEGORY_UPDATED", target_type="location_type", target_id=str(category_id), metadata_json={"name": cat.name}))
    db.flush()
    return CategoryResponse.model_validate(cat)


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: UUID,
    admin: AdminAccount,
    db: DatabaseSession,
) -> None:
    cat = db.get(LocationType, category_id)
    if cat is None:
        raise NotFoundError("Không tìm thấy danh mục")
    linked = db.scalar(select(func.count()).select_from(LocationTypeMapping).where(LocationTypeMapping.type_id == category_id)) or 0
    if linked > 0:
        raise ConflictError("Không thể xóa danh mục đang có địa điểm liên kết")
    db.add(AuditLog(actor_account_id=admin.id, action="CATEGORY_DELETED", target_type="location_type", target_id=str(category_id)))
    db.delete(cat)
    db.flush()


@router.get("/reviews", response_model=list[ReviewResponse])
def list_all_reviews(admin: AdminAccount, db: DatabaseSession) -> list[ReviewResponse]:
    _ = admin
    rows = db.scalars(
        select(Review)
        .options(selectinload(Review.tourist), selectinload(Review.location))
        .order_by(Review.created_at.desc())
        .limit(100)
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


@router.patch("/reviews/{review_id}/status", response_model=ReviewResponse)
def moderate_review(
    review_id: UUID,
    payload: AdminStatusUpdate,
    admin: AdminAccount,
    db: DatabaseSession,
) -> ReviewResponse:
    review = db.scalar(
        select(Review)
        .where(Review.id == review_id)
        .options(selectinload(Review.tourist), selectinload(Review.location))
    )
    if review is None:
        raise NotFoundError("Không tìm thấy đánh giá")
    review.status = payload.status
    db.add(AuditLog(actor_account_id=admin.id, action="REVIEW_MODERATED", target_type="review", target_id=str(review_id), metadata_json={"status": payload.status}))
    db.flush()
    return ReviewResponse(
        id=review.id,
        tourist_id=review.tourist_id,
        tourist_name=review.tourist.full_name if review.tourist else "Du khách",
        location_id=review.location_id,
        location_name=review.location.name if review.location else None,
        rating=review.rating,
        comment=review.comment,
        status=review.status,
        is_sample=review.is_sample,
        created_at=review.created_at,
    )


@router.get("/audit-logs", response_model=list[AuditLogResponse])
def list_audit_logs(admin: AdminAccount, db: DatabaseSession) -> list[AuditLogResponse]:
    _ = admin
    rows = db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(100)).all()
    return [AuditLogResponse.model_validate(log) for log in rows]
