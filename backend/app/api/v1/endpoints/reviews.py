from uuid import UUID

from fastapi import APIRouter, Query, status

from app.dependencies import DatabaseSession
from app.dependencies_auth import TouristAccount
from app.schemas.domain import ReviewCreate, ReviewResponse, ReviewUpdate
from app.services.community_service import CommunityService

router = APIRouter(tags=["Reviews"])


@router.get("/recent", response_model=list[ReviewResponse])
def list_recent_reviews(
    db: DatabaseSession,
    limit: int = Query(default=6, ge=1, le=20),
) -> list[ReviewResponse]:
    return CommunityService(db).list_recent_public_reviews(limit)


@router.get("/location/{location_id}", response_model=list[ReviewResponse])
def list_location_reviews(location_id: UUID, db: DatabaseSession) -> list[ReviewResponse]:
    return CommunityService(db).list_reviews_for_location(location_id)


@router.post("", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def create_review(
    payload: ReviewCreate,
    account: TouristAccount,
    db: DatabaseSession,
) -> ReviewResponse:
    return CommunityService(db).create_review(payload, account)


@router.patch("/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: UUID,
    payload: ReviewUpdate,
    account: TouristAccount,
    db: DatabaseSession,
) -> ReviewResponse:
    return CommunityService(db).update_review(review_id, payload, account)


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: UUID,
    account: TouristAccount,
    db: DatabaseSession,
) -> None:
    CommunityService(db).delete_review(review_id, account)
