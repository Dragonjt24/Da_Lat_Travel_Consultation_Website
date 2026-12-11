import logging
import time
from collections.abc import Mapping
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.v1.endpoints import (
    accounts,
    admin,
    bookmarks,
    health,
    locations,
    plans,
    preferences,
    providers,
    reviews,
)
from app.core.config import settings
from app.core.observability import (
    configure_logging,
    elapsed_ms,
    new_request_id,
    request_id_context,
)
from app.routers import ai as ai_router
from app.schemas.errors import ProblemDetail
from app.services.exceptions import (
    ConflictError,
    ForbiddenError,
    InvalidLocationFilterError,
    LocationNotFoundError,
    NotFoundError,
    OwnershipError,
    UnauthorizedError,
)

configure_logging()
logger = logging.getLogger("dalattravel.api")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="REST API cho hệ thống tư vấn thông tin du lịch Đà Lạt",
    version="2.0.0",
    openapi_url="/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

allowed_origins = [
    origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def request_context_middleware(request: Request, call_next):
    request_id = new_request_id(request.headers.get("X-Request-ID"))
    token = request_id_context.set(request_id)
    started = time.perf_counter()
    try:
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        logger.info(
            "request completed method=%s path=%s status=%s duration_ms=%s",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms(started),
        )
        return response
    finally:
        request_id_context.reset(token)


# Health endpoints
app.include_router(health.router, prefix="/api/v1")
app.include_router(health.router)

# Versioned /api/v1 routes
app.include_router(accounts.router, prefix="/api/v1/auth", tags=["Accounts"])
app.include_router(locations.router, prefix="/api/v1/location")
app.include_router(bookmarks.router, prefix="/api/v1/bookmarks")
app.include_router(reviews.router, prefix="/api/v1/reviews")
app.include_router(plans.router, prefix="/api/v1/plans")
app.include_router(preferences.router, prefix="/api/v1/preferences")
app.include_router(providers.router, prefix="/api/v1/providers")
app.include_router(admin.router, prefix="/api/v1/admin")
app.include_router(ai_router.router, prefix="/api/v1")

# Legacy compatibility prefixes matching frontend/nginx.conf
app.include_router(accounts.router, prefix="/auth", tags=["Accounts"])
app.include_router(admin.router, prefix="/admin")
app.include_router(preferences.router, prefix="/preferences")
app.include_router(providers.router, prefix="/providers")
app.include_router(locations.router, prefix="/locations")
app.include_router(plans.router, prefix="/plans")
app.include_router(reviews.router, prefix="/reviews")

# Uploaded local media directory
upload_path = Path(settings.UPLOAD_DIR)
upload_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(upload_path)), name="uploads")


@app.get("/")
def read_root():
    return {"message": "Da Lat Tourism API is running", "status": "running"}


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    return _problem(
        request,
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        error="validation_error",
        title="Request validation failed",
        detail=exc.errors(),
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    return _problem(
        request,
        status_code=exc.status_code,
        error="http_error",
        title="HTTP request failed",
        detail=exc.detail,
        headers=exc.headers,
    )


@app.exception_handler(InvalidLocationFilterError)
async def invalid_filter_handler(
    request: Request, exc: InvalidLocationFilterError
) -> JSONResponse:
    return _problem(request, status_code=422, error="business_error", title="Validation error", detail=str(exc))


@app.exception_handler(LocationNotFoundError)
async def not_found_location_handler(
    request: Request, exc: LocationNotFoundError
) -> JSONResponse:
    _ = exc
    return _problem(request, status_code=404, error="business_error", title="Location not found", detail="Không tìm thấy địa điểm")


@app.exception_handler(NotFoundError)
async def not_found_handler(request: Request, exc: NotFoundError) -> JSONResponse:
    return _problem(request, status_code=404, error="business_error", title="Not found", detail=str(exc))


@app.exception_handler(ConflictError)
async def conflict_handler(request: Request, exc: ConflictError) -> JSONResponse:
    return _problem(request, status_code=409, error="business_error", title="Conflict", detail=str(exc))


@app.exception_handler(UnauthorizedError)
async def unauthorized_handler(request: Request, exc: UnauthorizedError) -> JSONResponse:
    return _problem(request, status_code=401, error="business_error", title="Unauthorized", detail=str(exc))


@app.exception_handler(OwnershipError)
@app.exception_handler(ForbiddenError)
async def forbidden_handler(request: Request, exc: ForbiddenError) -> JSONResponse:
    return _problem(request, status_code=403, error="business_error", title="Forbidden", detail=str(exc))


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error("unhandled exception type=%s", type(exc).__name__)
    return _problem(request, status_code=500, error="internal_server_error", title="Internal server error", detail="Hệ thống tạm thời gặp sự cố")


def _problem(
    request: Request,
    *,
    status_code: int,
    error: str,
    title: str,
    detail: object,
    headers: Mapping[str, str] | None = None,
) -> JSONResponse:
    body = ProblemDetail(
        type=f"https://dalattravel.local/problems/{error}",
        title=title,
        status=status_code,
        detail=str(detail),
        instance=request.url.path,
        error=error,
        request_id=request_id_context.get(),
    )
    response = JSONResponse(
        status_code=status_code,
        content=body.model_dump(),
        headers=headers,
        media_type="application/problem+json",
    )
    response.headers["X-Request-ID"] = request_id_context.get()
    return response
