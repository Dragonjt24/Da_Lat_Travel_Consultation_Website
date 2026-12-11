from app.schemas.health import HealthResponse
from fastapi import APIRouter, status

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, status_code=status.HTTP_200_OK)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="DaLatTravel API", version="v1")
