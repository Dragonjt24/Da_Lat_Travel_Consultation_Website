from fastapi import APIRouter, Depends, HTTPException
from app.ai.providers import provider_factory
from app.ai.schemas import ConsultationRequest, RecommendationOutput
from app.dependencies import DatabaseSession, get_location_repository
from app.repositories.location import LocationRepository
from app.services.ai_consultation import AIConsultationService
from app.dependencies_auth import TouristAccount

router = APIRouter(prefix="/ai", tags=["AI Consultation"])

@router.post("/consult", response_model=RecommendationOutput)
def consult(request: ConsultationRequest, account_id: TouristAccount, db: DatabaseSession, locations: LocationRepository = Depends(get_location_repository)):
    service = AIConsultationService(locations)
    try:
        return service.consult(request, provider_factory())
    except Exception as exc:
        from app.ai.exceptions import AIProviderUnavailable, AIProviderTimeout, AIProviderRateLimited, AIInvalidResponse, InvalidRecommendation
        if isinstance(exc, AIProviderUnavailable): raise HTTPException(503, "AI provider unavailable")
        if isinstance(exc, AIProviderTimeout): raise HTTPException(504, "AI provider timeout")
        if isinstance(exc, AIProviderRateLimited): raise HTTPException(429, "AI provider rate limited")
        if isinstance(exc, (AIInvalidResponse, InvalidRecommendation)): raise HTTPException(422, str(exc))
        raise
