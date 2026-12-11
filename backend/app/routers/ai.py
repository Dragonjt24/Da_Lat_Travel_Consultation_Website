from datetime import date
from uuid import UUID

from fastapi import APIRouter, Body

from app.ai.service import AIConsultationService
from app.dependencies import DatabaseSession
from app.dependencies_auth import OptionalAccount, TouristAccount
from app.schemas.domain import (
    ConsultationHistoryItem,
    ConsultationRequest,
    PlanResponse,
    RecommendationOutput,
)
from app.services.planning_service import PlanningService

router = APIRouter(prefix="/ai", tags=["AI Consultation"])


@router.post("/consult", response_model=RecommendationOutput)
async def consult(
    request: ConsultationRequest,
    db: DatabaseSession,
    account: OptionalAccount,
) -> RecommendationOutput:
    return await AIConsultationService(db).consult(request, account)


@router.get("/history", response_model=list[ConsultationHistoryItem])
def history(account: TouristAccount, db: DatabaseSession) -> list[ConsultationHistoryItem]:
    return AIConsultationService(db).list_history(account)


@router.post("/consultations/{consultation_id}/save-plan", response_model=PlanResponse)
def save_consultation_as_plan(
    consultation_id: UUID,
    account: TouristAccount,
    db: DatabaseSession,
    name: str = Body(..., embed=True),
    start_date: date = Body(..., embed=True),
) -> PlanResponse:
    return PlanningService(db).create_plan_from_consultation(
        consultation_id=consultation_id,
        name=name,
        start_date=start_date,
        account=account,
    )
