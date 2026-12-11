from uuid import UUID

from fastapi import APIRouter, status

from app.dependencies import DatabaseSession
from app.dependencies_auth import TouristAccount
from app.schemas.domain import (
    PlanCreate,
    PlanDetailCreate,
    PlanResponse,
    PlanUpdate,
)
from app.services.planning_service import PlanningService

router = APIRouter(tags=["Plans"])


@router.get("", response_model=list[PlanResponse])
def list_plans(account: TouristAccount, db: DatabaseSession) -> list[PlanResponse]:
    return PlanningService(db).list_my_plans(account)


@router.get("/{plan_id}", response_model=PlanResponse)
def get_plan(plan_id: UUID, account: TouristAccount, db: DatabaseSession) -> PlanResponse:
    return PlanningService(db).get_my_plan(plan_id, account)


@router.post("", response_model=PlanResponse, status_code=status.HTTP_201_CREATED)
def create_plan(
    payload: PlanCreate,
    account: TouristAccount,
    db: DatabaseSession,
) -> PlanResponse:
    return PlanningService(db).create_plan(payload, account)


@router.patch("/{plan_id}", response_model=PlanResponse)
def update_plan(
    plan_id: UUID,
    payload: PlanUpdate,
    account: TouristAccount,
    db: DatabaseSession,
) -> PlanResponse:
    return PlanningService(db).update_plan(plan_id, payload, account)


@router.delete("/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plan(
    plan_id: UUID,
    account: TouristAccount,
    db: DatabaseSession,
) -> None:
    PlanningService(db).delete_plan(plan_id, account)


@router.post("/{plan_id}/items", response_model=PlanResponse, status_code=status.HTTP_201_CREATED)
def add_plan_item(
    plan_id: UUID,
    payload: PlanDetailCreate,
    account: TouristAccount,
    db: DatabaseSession,
) -> PlanResponse:
    return PlanningService(db).add_plan_item(plan_id, payload, account)


@router.delete("/{plan_id}/items/{item_id}", response_model=PlanResponse)
def remove_plan_item(
    plan_id: UUID,
    item_id: UUID,
    account: TouristAccount,
    db: DatabaseSession,
) -> PlanResponse:
    return PlanningService(db).remove_plan_item(plan_id, item_id, account)
