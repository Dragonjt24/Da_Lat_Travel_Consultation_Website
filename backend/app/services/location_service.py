from __future__ import annotations

from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Account,
    AIProposal,
    AuditLog,
    Bookmark,
    Location,
    LocationImage,
    LocationType,
    LocationTypeMapping,
    MediaAsset,
    PlanningDetail,
    ProviderService,
    Review,
    Supplier,
)
from app.schemas.domain import (
    CategoryResponse,
    LocationCreate,
    LocationDetailResponse,
    LocationImageResponse,
    LocationResponse,
    LocationUpdate,
    ProviderServiceResponse,
    ReviewResponse,
)
from app.services.exceptions import (
    ConflictError,
    InvalidLocationFilterError,
    LocationNotFoundError,
    OwnershipError,
)


class LocationService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def _to_location_response(self, loc: Location) -> LocationResponse:
        images = sorted(loc.location_images or [], key=lambda img: (not img.is_primary, img.display_order))
        primary_img = images[0].image_url if images else None
        visible_reviews = [r for r in (loc.reviews or []) if r.status == "VISIBLE"]
        review_count = len(visible_reviews)
        avg_rating = round(sum(r.rating for r in visible_reviews) / review_count, 1) if review_count else 0.0

        return LocationResponse(
            id=loc.id,
            supplier_id=loc.supplier_id,
            name=loc.name,
            short_description=loc.short_description,
            address=loc.address,
            district=loc.district,
            description=loc.description,
            price_min=loc.price_min,
            price_max=loc.price_max,
            latitude=loc.latitude,
            longitude=loc.longitude,
            opening_time=loc.opening_time,
            closing_time=loc.closing_time,
            phone=loc.phone,
            website_url=loc.website_url,
            status=loc.status,
            is_featured=loc.is_featured,
            is_sample=loc.is_sample,
            image_url=primary_img,
            avg_rating=avg_rating,
            review_count=review_count,
            categories=[CategoryResponse.model_validate(c) for c in (loc.categories or [])],
            created_at=loc.created_at,
            updated_at=loc.updated_at,
        )

    def list_categories(self) -> list[CategoryResponse]:
        rows = self.db.scalars(select(LocationType).order_by(LocationType.name)).all()
        return [CategoryResponse.model_validate(r) for r in rows]

    def list_districts(self) -> list[str]:
        rows = self.db.scalars(
            select(Location.district)
            .where(Location.status == "ACTIVE", Location.district.is_not(None))
            .distinct()
            .order_by(Location.district)
        ).all()
        return [d for d in rows if d]

    def list_public(
        self,
        *,
        search: str | None = None,
        type_id: UUID | None = None,
        district: str | None = None,
        supplier_id: UUID | None = None,
        min_price: Decimal | None = None,
        max_price: Decimal | None = None,
        featured_only: bool = False,
        sort: str = "name",
        limit: int = 50,
        offset: int = 0,
    ) -> list[LocationResponse]:
        if min_price is not None and max_price is not None and min_price > max_price:
            raise InvalidLocationFilterError("min_price must not exceed max_price")

        stmt = (
            select(Location)
            .where(Location.status == "ACTIVE")
            .options(
                selectinload(Location.location_images),
                selectinload(Location.categories),
                selectinload(Location.reviews),
            )
        )

        if search and search.strip():
            pattern = f"%{search.strip()}%"
            stmt = stmt.where(
                or_(
                    Location.name.ilike(pattern),
                    Location.address.ilike(pattern),
                    Location.description.ilike(pattern),
                    Location.short_description.ilike(pattern),
                    Location.district.ilike(pattern),
                )
            )

        if type_id is not None:
            stmt = stmt.join(LocationTypeMapping, LocationTypeMapping.location_id == Location.id).where(
                LocationTypeMapping.type_id == type_id
            )

        if district and district.strip():
            stmt = stmt.where(Location.district == district.strip())

        if supplier_id is not None:
            stmt = stmt.where(Location.supplier_id == supplier_id)

        if min_price is not None:
            stmt = stmt.where(
                or_(Location.price_max.is_(None), Location.price_max >= min_price)
            )

        if max_price is not None:
            stmt = stmt.where(
                or_(Location.price_min.is_(None), Location.price_min <= max_price)
            )

        if featured_only:
            stmt = stmt.where(Location.is_featured.is_(True))

        sort_map = {
            "name": Location.name.asc(),
            "-name": Location.name.desc(),
            "price_min": Location.price_min.asc().nullslast(),
            "-price_min": Location.price_min.desc().nullslast(),
            "created_at": Location.created_at.asc(),
            "-created_at": Location.created_at.desc(),
        }
        if sort in sort_map:
            stmt = stmt.order_by(sort_map[sort])
        else:
            stmt = stmt.order_by(Location.is_featured.desc(), Location.name.asc())

        rows = self.db.scalars(stmt.offset(offset).limit(limit)).unique().all()
        items = [self._to_location_response(loc) for loc in rows]
        if sort == "rating":
            items.sort(key=lambda x: (-x.avg_rating, -x.review_count, x.name))
        return items

    def get_public_detail(
        self,
        location_id: UUID,
        current_account: Account | None = None,
    ) -> LocationDetailResponse:
        stmt = (
            select(Location)
            .where(Location.id == location_id)
            .options(
                selectinload(Location.location_images),
                selectinload(Location.categories),
                selectinload(Location.services),
                selectinload(Location.supplier),
                selectinload(Location.reviews).selectinload(Review.tourist),
            )
        )
        loc = self.db.scalar(stmt)
        if loc is None:
            raise LocationNotFoundError(location_id)

        # Allow public viewing only if ACTIVE, or if owner/admin
        is_owner = (
            current_account is not None
            and current_account.supplier is not None
            and loc.supplier_id == current_account.supplier.id
        )
        is_admin = current_account is not None and any(r.name == "ADMIN" for r in current_account.roles)
        if loc.status != "ACTIVE" and not (is_owner or is_admin):
            raise LocationNotFoundError(location_id)

        base = self._to_location_response(loc)
        visible_reviews = [r for r in loc.reviews if r.status == "VISIBLE"]
        review_dtos = [
            ReviewResponse(
                id=r.id,
                tourist_id=r.tourist_id,
                tourist_name=r.tourist.full_name if r.tourist else "Du khách",
                location_id=r.location_id,
                location_name=loc.name,
                rating=r.rating,
                comment=r.comment,
                status=r.status,
                is_sample=r.is_sample,
                created_at=r.created_at,
            )
            for r in sorted(visible_reviews, key=lambda x: x.created_at, reverse=True)
        ]

        is_bookmarked = False
        if current_account and current_account.tourist:
            existing_bm = self.db.scalar(
                select(Bookmark.id).where(
                    Bookmark.tourist_id == current_account.tourist.id,
                    Bookmark.location_id == loc.id,
                )
            )
            is_bookmarked = existing_bm is not None

        return LocationDetailResponse(
            **base.model_dump(),
            images=[LocationImageResponse.model_validate(img) for img in sorted(loc.location_images, key=lambda i: (not i.is_primary, i.display_order))],
            services=[ProviderServiceResponse.model_validate(s) for s in loc.services if s.is_active],
            reviews=review_dtos,
            is_bookmarked=is_bookmarked,
            supplier_name=loc.supplier.name if loc.supplier else None,
        )

    def create_location(self, payload: LocationCreate, account: Account) -> LocationResponse:
        is_admin = any(r.name == "ADMIN" for r in account.roles)
        supplier = account.supplier
        if supplier is None and not is_admin:
            raise OwnershipError("nhà cung cấp")

        loc = Location(
            supplier_id=supplier.id if supplier else None,
            name=payload.name.strip(),
            short_description=payload.short_description,
            address=payload.address.strip(),
            district=payload.district,
            description=payload.description,
            price_min=payload.price_min,
            price_max=payload.price_max,
            latitude=payload.latitude,
            longitude=payload.longitude,
            opening_time=payload.opening_time,
            closing_time=payload.closing_time,
            phone=payload.phone,
            website_url=payload.website_url,
            status="ACTIVE" if is_admin else "PENDING",
            is_sample=False,
        )
        self.db.add(loc)
        self.db.flush()

        for type_id in set(payload.category_ids):
            if self.db.get(LocationType, type_id):
                self.db.add(LocationTypeMapping(location_id=loc.id, type_id=type_id))

        self.db.add(
            AuditLog(
                actor_account_id=account.id,
                action="LOCATION_CREATED",
                target_type="location",
                target_id=str(loc.id),
                metadata_json={"status": loc.status, "name": loc.name},
            )
        )
        self.db.flush()
        return self._get_loaded_response(loc.id)

    def update_location(self, location_id: UUID, payload: LocationUpdate, account: Account) -> LocationResponse:
        loc = self.db.get(Location, location_id)
        if loc is None:
            raise LocationNotFoundError(location_id)

        is_admin = any(r.name == "ADMIN" for r in account.roles)
        if not is_admin:
            if account.supplier is None or loc.supplier_id != account.supplier.id:
                raise OwnershipError("địa điểm")

        data = payload.model_dump(exclude_unset=True)
        category_ids = data.pop("category_ids", None)
        for field, value in data.items():
            setattr(loc, field, value)

        if category_ids is not None:
            self.db.query(LocationTypeMapping).filter(LocationTypeMapping.location_id == loc.id).delete()
            for tid in set(category_ids):
                if self.db.get(LocationType, tid):
                    self.db.add(LocationTypeMapping(location_id=loc.id, type_id=tid))

        self.db.add(
            AuditLog(
                actor_account_id=account.id,
                action="LOCATION_UPDATED",
                target_type="location",
                target_id=str(loc.id),
                metadata_json={"name": loc.name},
            )
        )
        self.db.flush()
        return self._get_loaded_response(loc.id)

    def soft_delete_location(self, location_id: UUID, account: Account) -> None:
        loc = self.db.get(Location, location_id)
        if loc is None:
            raise LocationNotFoundError(location_id)
        is_admin = any(r.name == "ADMIN" for r in account.roles)
        if not is_admin and (account.supplier is None or loc.supplier_id != account.supplier.id):
            raise OwnershipError("địa điểm")
        loc.status = "HIDDEN"
        self.db.add(
            AuditLog(
                actor_account_id=account.id,
                action="LOCATION_HIDDEN",
                target_type="location",
                target_id=str(loc.id),
            )
        )
        self.db.flush()

    def restore_location(self, location_id: UUID, account: Account) -> LocationResponse:
        loc = self.db.get(Location, location_id)
        if loc is None:
            raise LocationNotFoundError(location_id)
        is_admin = any(r.name == "ADMIN" for r in account.roles)
        if not is_admin and (account.supplier is None or loc.supplier_id != account.supplier.id):
            raise OwnershipError("địa điểm")
        loc.status = "ACTIVE" if is_admin else "PENDING"
        self.db.add(
            AuditLog(
                actor_account_id=account.id,
                action="LOCATION_RESTORED",
                target_type="location",
                target_id=str(loc.id),
                metadata_json={"status": loc.status},
            )
        )
        self.db.flush()
        return self._get_loaded_response(loc.id)

    def delete_location_permanently(self, location_id: UUID, account: Account) -> None:
        loc = self.db.get(Location, location_id)
        if loc is None:
            raise LocationNotFoundError(location_id)
        is_admin = any(r.name == "ADMIN" for r in account.roles)
        if not is_admin and (account.supplier is None or loc.supplier_id != account.supplier.id):
            raise OwnershipError("địa điểm")
        in_plans = self.db.scalar(
            select(func.count()).select_from(PlanningDetail).where(PlanningDetail.location_id == loc.id)
        ) or 0
        in_proposals = self.db.scalar(
            select(func.count()).select_from(AIProposal).where(AIProposal.location_id == loc.id)
        ) or 0
        if in_plans > 0 or in_proposals > 0:
            raise ConflictError(
                "Địa điểm đang được sử dụng trong lịch trình hoặc gợi ý AI của du khách; vui lòng dùng tính năng Ẩn địa điểm"
            )
        self.db.query(Bookmark).filter(Bookmark.location_id == loc.id).delete()
        self.db.query(Review).filter(Review.location_id == loc.id).delete()
        self.db.query(ProviderService).filter(ProviderService.location_id == loc.id).delete()
        self.db.query(LocationTypeMapping).filter(LocationTypeMapping.location_id == loc.id).delete()
        self.db.query(LocationImage).filter(LocationImage.location_id == loc.id).delete()
        self.db.query(MediaAsset).filter(MediaAsset.location_id == loc.id).delete()
        self.db.add(
            AuditLog(
                actor_account_id=account.id,
                action="LOCATION_DELETED",
                target_type="location",
                target_id=str(loc.id),
                metadata_json={"name": loc.name},
            )
        )
        self.db.delete(loc)
        self.db.flush()

    def _get_loaded_response(self, location_id: UUID) -> LocationResponse:
        loc = self.db.scalar(
            select(Location)
            .where(Location.id == location_id)
            .options(
                selectinload(Location.location_images),
                selectinload(Location.categories),
                selectinload(Location.reviews),
            )
        )
        if loc is None:
            raise LocationNotFoundError(location_id)
        return self._to_location_response(loc)
