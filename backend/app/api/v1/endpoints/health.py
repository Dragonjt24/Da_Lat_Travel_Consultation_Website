from fastapi import APIRouter, status
from sqlalchemy import text

from app.dependencies import DatabaseSession
from app.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, status_code=status.HTTP_200_OK)
def health(db: DatabaseSession) -> HealthResponse:
    db_status = "ok"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "unavailable"
    return HealthResponse(status="ok", service="DaLatTravel API", version="v1", database=db_status)
