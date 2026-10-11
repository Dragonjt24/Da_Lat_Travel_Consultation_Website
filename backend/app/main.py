from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from app.api.v1.endpoints import (
    admin,
    accounts,
    tourists,
    preferences,
    locations,
    plans,
    providers,
    reviews,
)

app = FastAPI(
    title="Da Lat Tourism API",
    description="API cho hệ thống tư vấn thông tin du lịch Đà Lạt",
    version="1.0.0",
)

# include router
app.include_router(accounts.router, prefix="/auth", tags=["Accounts"])
app.include_router(admin.router, prefix="/admin", tags=["Admin"])
app.include_router(preferences.router, prefix="/preferences", tags=["Preferences"])
app.include_router(tourists.router, prefix="/tourists", tags=["Tourists"])
app.include_router(providers.router, prefix="/providers", tags=["Providers"])
app.include_router(locations.router, prefix="/locations", tags=["Locations"])
app.include_router(plans.router, prefix="/plans", tags=["Plans"])
app.include_router(reviews.router, prefix="/reviews", tags=["Reviews"])

# Static files for covers image


@app.get("/")  # 127.0.0.1:8000
def read_root():
    """Endpoint kiểm tra trạng thái hoạt động của Server."""
    return {"message": "Da Lat Tourism API is running", "status": "running"}
