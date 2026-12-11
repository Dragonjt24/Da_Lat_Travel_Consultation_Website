from uuid import UUID

from fastapi import APIRouter, status

from app.dependencies import DatabaseSession
from app.dependencies_auth import TouristAccount
from app.schemas.domain import BookmarkResponse
from app.services.community_service import CommunityService

router = APIRouter(tags=["Bookmarks"])


@router.get("", response_model=list[BookmarkResponse])
def list_bookmarks(account: TouristAccount, db: DatabaseSession) -> list[BookmarkResponse]:
    return CommunityService(db).list_bookmarks(account)


@router.post("/{location_id}", response_model=BookmarkResponse, status_code=status.HTTP_201_CREATED)
def add_bookmark(
    location_id: UUID,
    account: TouristAccount,
    db: DatabaseSession,
) -> BookmarkResponse:
    return CommunityService(db).add_bookmark(location_id, account)


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_bookmark(
    location_id: UUID,
    account: TouristAccount,
    db: DatabaseSession,
) -> None:
    CommunityService(db).remove_bookmark(location_id, account)
