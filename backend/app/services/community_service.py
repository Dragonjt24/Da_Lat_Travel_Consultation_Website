from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Account, Bookmark, Location, Preference, Review
from app.schemas.domain import (
    BookmarkResponse,
    PreferenceUpdate,
    ReviewCreate,
    ReviewResponse,
    ReviewUpdate,
)
from app.services.exceptions import (
    ConflictError,
    LocationNotFoundError,
    NotFoundError,
    OwnershipError,
)
from app.services.location_service import LocationService


class CommunityService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.location_service = LocationService(db)

    def _require_tourist(self, account: Account):
        if account.tourist is None:
            raise OwnershipError("hồ sơ khách du lịch")
        return account.tourist

    # --- Bookmarks ---
    def list_bookmarks(self, account: Account) -> list[BookmarkResponse]:
        tourist = self._require_tourist(account)
        rows = self.db.scalars(
            select(Bookmark)
            .where(Bookmark.tourist_id == tourist.id)
            .options(
                selectinload(Bookmark.location).selectinload(Location.location_images),
                selectinload(Bookmark.location).selectinload(Location.categories),
                selectinload(Bookmark.location).selectinload(Location.reviews),
            )
            .order_by(Bookmark.created_at.desc())
        ).all()

        return [
            BookmarkResponse(
                id=bm.id,
                location_id=bm.location_id,
                created_at=bm.created_at,
                location=self.location_service._to_location_response(bm.location),
            )
            for bm in rows
            if bm.location is not None and bm.location.status == "ACTIVE"
        ]

    def add_bookmark(self, location_id: UUID, account: Account) -> BookmarkResponse:
        tourist = self._require_tourist(account)
        loc = self.db.scalar(
            select(Location)
            .where(Location.id == location_id, Location.status == "ACTIVE")
            .options(
                selectinload(Location.location_images),
                selectinload(Location.categories),
                selectinload(Location.reviews),
            )
        )
        if loc is None:
            raise LocationNotFoundError(location_id)

        existing = self.db.scalar(
            select(Bookmark).where(
                Bookmark.tourist_id == tourist.id, Bookmark.location_id == location_id
            )
        )
        if existing is None:
            existing = Bookmark(tourist_id=tourist.id, location_id=location_id)
            self.db.add(existing)
            self.db.flush()

        return BookmarkResponse(
            id=existing.id,
            location_id=loc.id,
            created_at=existing.created_at,
            location=self.location_service._to_location_response(loc),
        )

    def remove_bookmark(self, location_id: UUID, account: Account) -> None:
        tourist = self._require_tourist(account)
        bm = self.db.scalar(
            select(Bookmark).where(
                Bookmark.tourist_id == tourist.id, Bookmark.location_id == location_id
            )
        )
        if bm:
            self.db.delete(bm)
            self.db.flush()

    # --- Reviews ---
    def list_reviews_for_location(self, location_id: UUID) -> list[ReviewResponse]:
        rows = self.db.scalars(
            select(Review)
            .where(Review.location_id == location_id, Review.status == "VISIBLE")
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

    def list_recent_public_reviews(self, limit: int = 6) -> list[ReviewResponse]:
        rows = self.db.scalars(
            select(Review)
            .where(Review.status == "VISIBLE")
            .options(selectinload(Review.tourist), selectinload(Review.location))
            .order_by(Review.created_at.desc())
            .limit(limit)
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

    def create_review(self, payload: ReviewCreate, account: Account) -> ReviewResponse:
        tourist = self._require_tourist(account)
        loc = self.db.scalar(
            select(Location).where(Location.id == payload.location_id, Location.status == "ACTIVE")
        )
        if loc is None:
            raise LocationNotFoundError(payload.location_id)

        existing = self.db.scalar(
            select(Review).where(
                Review.tourist_id == tourist.id, Review.location_id == payload.location_id
            )
        )
        if existing:
            raise ConflictError("Bạn đã đánh giá địa điểm này rồi")

        review = Review(
            tourist_id=tourist.id,
            location_id=payload.location_id,
            rating=payload.rating,
            comment=payload.comment,
            status="VISIBLE",
            is_sample=False,
        )
        self.db.add(review)
        self.db.flush()
        return ReviewResponse(
            id=review.id,
            tourist_id=tourist.id,
            tourist_name=tourist.full_name,
            location_id=loc.id,
            location_name=loc.name,
            rating=review.rating,
            comment=review.comment,
            status=review.status,
            is_sample=False,
            created_at=review.created_at,
        )

    def update_review(self, review_id: UUID, payload: ReviewUpdate, account: Account) -> ReviewResponse:
        tourist = self._require_tourist(account)
        review = self.db.scalar(
            select(Review)
            .where(Review.id == review_id)
            .options(selectinload(Review.location), selectinload(Review.tourist))
        )
        if review is None:
            raise NotFoundError("Không tìm thấy đánh giá")
        if review.tourist_id != tourist.id:
            raise OwnershipError("đánh giá")

        if payload.rating is not None:
            review.rating = payload.rating
        if payload.comment is not None:
            review.comment = payload.comment
        self.db.flush()
        return ReviewResponse(
            id=review.id,
            tourist_id=review.tourist_id,
            tourist_name=tourist.full_name,
            location_id=review.location_id,
            location_name=review.location.name if review.location else None,
            rating=review.rating,
            comment=review.comment,
            status=review.status,
            is_sample=review.is_sample,
            created_at=review.created_at,
        )

    def delete_review(self, review_id: UUID, account: Account) -> None:
        review = self.db.get(Review, review_id)
        if review is None:
            raise NotFoundError("Không tìm thấy đánh giá")
        is_admin = any(r.name == "ADMIN" for r in account.roles)
        if not is_admin and (account.tourist is None or review.tourist_id != account.tourist.id):
            raise OwnershipError("đánh giá")
        self.db.delete(review)
        self.db.flush()

    # --- Preferences ---
    def get_preference(self, account: Account) -> Preference | None:
        tourist = self._require_tourist(account)
        return self.db.scalar(
            select(Preference)
            .where(Preference.tourist_id == tourist.id)
            .order_by(Preference.updated_at.desc())
        )

    def upsert_preference(self, payload: PreferenceUpdate, account: Account) -> Preference:
        tourist = self._require_tourist(account)
        pref = self.get_preference(account)
        if pref is None:
            pref = Preference(tourist_id=tourist.id)
            self.db.add(pref)
        pref.preferred_cuisine = payload.preferred_cuisine
        pref.budget = payload.budget
        pref.duration_days = payload.duration_days
        pref.number_of_people = payload.number_of_people
        pref.travel_type = payload.travel_type
        pref.preferred_activities = payload.preferred_activities
        pref.preferred_categories = payload.preferred_categories
        self.db.flush()
        return pref
