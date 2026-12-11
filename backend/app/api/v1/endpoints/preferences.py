from fastapi import APIRouter

from app.dependencies import DatabaseSession
from app.dependencies_auth import TouristAccount
from app.schemas.domain import PreferenceUpdate
from app.services.community_service import CommunityService

router = APIRouter(tags=["Preferences"])


@router.get("")
def get_preferences(account: TouristAccount, db: DatabaseSession) -> dict:
    pref = CommunityService(db).get_preference(account)
    if pref is None:
        return {
            "preferred_cuisine": None,
            "budget": None,
            "duration_days": None,
            "number_of_people": None,
            "travel_type": None,
            "preferred_activities": [],
            "preferred_categories": [],
        }
    return {
        "id": str(pref.id),
        "preferred_cuisine": pref.preferred_cuisine,
        "budget": float(pref.budget) if pref.budget is not None else None,
        "duration_days": pref.duration_days,
        "number_of_people": pref.number_of_people,
        "travel_type": pref.travel_type,
        "preferred_activities": pref.preferred_activities,
        "preferred_categories": pref.preferred_categories,
    }


@router.put("")
def update_preferences(
    payload: PreferenceUpdate,
    account: TouristAccount,
    db: DatabaseSession,
) -> dict:
    pref = CommunityService(db).upsert_preference(payload, account)
    return {
        "id": str(pref.id),
        "preferred_cuisine": pref.preferred_cuisine,
        "budget": float(pref.budget) if pref.budget is not None else None,
        "duration_days": pref.duration_days,
        "number_of_people": pref.number_of_people,
        "travel_type": pref.travel_type,
        "preferred_activities": pref.preferred_activities,
        "preferred_categories": pref.preferred_categories,
    }
