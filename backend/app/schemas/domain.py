from __future__ import annotations

from datetime import date, datetime, time
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    name: str
    description: str | None = None


class LocationImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    location_id: UUID
    image_url: str
    alt_text: str | None = None
    is_primary: bool
    is_ai_generated: bool = False
    display_order: int
    created_at: datetime


class ProviderServiceCreate(BaseModel):
    location_id: UUID | None = None
    name: str = Field(min_length=2, max_length=200)
    description: str | None = None
    price: Decimal = Field(default=Decimal("0"), ge=0)
    unit: str = Field(default="lượt", max_length=50)
    is_active: bool = True


class ProviderServiceUpdate(BaseModel):
    location_id: UUID | None = None
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = None
    price: Decimal | None = Field(default=None, ge=0)
    unit: str | None = Field(default=None, max_length=50)
    is_active: bool | None = None


class ProviderServiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    supplier_id: UUID
    location_id: UUID | None = None
    name: str
    description: str | None = None
    price: Decimal
    unit: str
    is_active: bool
    created_at: datetime


class LocationBase(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    short_description: str | None = Field(default=None, max_length=400)
    address: str = Field(min_length=3)
    district: str | None = Field(default=None, max_length=120)
    description: str | None = None
    price_min: Decimal | None = Field(default=None, ge=0)
    price_max: Decimal | None = Field(default=None, ge=0)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    opening_time: time | None = None
    closing_time: time | None = None
    phone: str | None = Field(default=None, max_length=30)
    website_url: str | None = None

    @model_validator(mode="after")
    def validate_prices(self):
        if self.price_min is not None and self.price_max is not None and self.price_max < self.price_min:
            raise ValueError("price_max must be >= price_min")
        return self


class LocationCreate(LocationBase):
    category_ids: list[UUID] = Field(default_factory=list)


class LocationUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    short_description: str | None = Field(default=None, max_length=400)
    address: str | None = None
    district: str | None = Field(default=None, max_length=120)
    description: str | None = None
    price_min: Decimal | None = Field(default=None, ge=0)
    price_max: Decimal | None = Field(default=None, ge=0)
    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    opening_time: time | None = None
    closing_time: time | None = None
    phone: str | None = Field(default=None, max_length=30)
    website_url: str | None = None
    category_ids: list[UUID] | None = None


class LocationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    supplier_id: UUID | None = None
    name: str
    short_description: str | None = None
    address: str
    district: str | None = None
    description: str | None = None
    price_min: Decimal | None = None
    price_max: Decimal | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    opening_time: time | None = None
    closing_time: time | None = None
    phone: str | None = None
    website_url: str | None = None
    status: str
    is_featured: bool = False
    is_sample: bool = False
    image_url: str | None = None
    avg_rating: float = 0.0
    review_count: int = 0
    categories: list[CategoryResponse] = []
    created_at: datetime
    updated_at: datetime


class ReviewCreate(BaseModel):
    location_id: UUID
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(default=None, max_length=2000)


class ReviewUpdate(BaseModel):
    rating: int | None = Field(default=None, ge=1, le=5)
    comment: str | None = Field(default=None, max_length=2000)


class ReviewResponse(BaseModel):
    id: UUID
    tourist_id: UUID
    tourist_name: str
    location_id: UUID
    location_name: str | None = None
    rating: int
    comment: str | None = None
    status: str
    is_sample: bool = False
    created_at: datetime


class LocationDetailResponse(LocationResponse):
    images: list[LocationImageResponse] = []
    services: list[ProviderServiceResponse] = []
    reviews: list[ReviewResponse] = []
    is_bookmarked: bool = False
    supplier_name: str | None = None


class BookmarkResponse(BaseModel):
    id: UUID
    location_id: UUID
    created_at: datetime
    location: LocationResponse


class PlanDetailCreate(BaseModel):
    location_id: UUID
    visit_date: date
    start_time: time | None = None
    end_time: time | None = None
    note: str | None = None
    cost: Decimal = Field(default=Decimal("0"), ge=0)
    description: str | None = None
    order_index: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def validate_times(self):
        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class PlanDetailResponse(BaseModel):
    id: UUID
    plan_id: UUID
    location_id: UUID
    location_name: str
    location_address: str
    visit_date: date
    start_time: time | None = None
    end_time: time | None = None
    note: str | None = None
    cost: Decimal
    description: str | None = None
    order_index: int


class PlanCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    start_date: date
    end_date: date
    status: str = Field(default="DRAFT", pattern="^(DRAFT|ACTIVE|COMPLETED|CANCELLED)$")
    items: list[PlanDetailCreate] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date < self.start_date:
            raise ValueError("end_date must be >= start_date")
        return self


class PlanUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    start_date: date | None = None
    end_date: date | None = None
    status: str | None = Field(default=None, pattern="^(DRAFT|ACTIVE|COMPLETED|CANCELLED)$")


class PlanResponse(BaseModel):
    id: UUID
    tourist_id: UUID
    name: str
    start_date: date
    end_date: date
    total_cost: Decimal
    status: str
    created_at: datetime
    updated_at: datetime
    details: list[PlanDetailResponse] = []


class PreferenceUpdate(BaseModel):
    preferred_cuisine: str | None = Field(default=None, max_length=120)
    budget: Decimal | None = Field(default=None, ge=0)
    duration_days: int | None = Field(default=None, gt=0)
    number_of_people: int | None = Field(default=None, gt=0)
    travel_type: str | None = Field(default=None, max_length=50)
    preferred_activities: list[str] = Field(default_factory=list)
    preferred_categories: list[str] = Field(default_factory=list)


class SupplierProfileUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=200)
    contact_email: str | None = None
    phone: str | None = Field(default=None, max_length=30)
    description: str | None = None
    website_url: str | None = None


class SupplierResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    account_id: UUID
    name: str
    contact_email: str | None = None
    phone: str | None = None
    description: str | None = None
    website_url: str | None = None
    status: str
    created_at: datetime


class SupplierOverviewResponse(BaseModel):
    total_locations: int
    active_locations: int
    pending_locations: int
    hidden_locations: int
    total_services: int
    active_services: int
    total_reviews: int
    avg_rating: float
    total_bookmarks: int
    rating_breakdown: dict[str, int]


class AdminStatusUpdate(BaseModel):
    status: str = Field(min_length=2, max_length=20)
    is_featured: bool | None = None


class AdminCategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    description: str | None = None


class AdminAccountStatusUpdate(BaseModel):
    status: str = Field(pattern="^(ACTIVE|LOCKED|PENDING|DELETED)$")


class AdminStatsResponse(BaseModel):
    total_accounts: int
    total_tourists: int
    total_suppliers: int
    pending_suppliers: int
    total_locations: int
    active_locations: int
    pending_locations: int
    total_reviews: int
    reported_reviews: int
    total_plans: int
    total_ai_consultations: int


class AdminChartPoint(BaseModel):
    label: str
    count: int


class AdminCategorySummary(BaseModel):
    id: UUID
    name: str
    description: str | None = None
    location_count: int = 0


class AdminPlanSummary(BaseModel):
    id: UUID
    name: str
    tourist_name: str
    tourist_email: str
    start_date: date
    end_date: date
    total_cost: Decimal
    status: str
    stop_count: int
    created_at: datetime


class AdminAiConsultationSummary(BaseModel):
    id: UUID
    question: str
    response: str | None = None
    model_name: str | None = None
    proposal_count: int
    created_at: datetime


class AdminOverviewResponse(BaseModel):
    stats: AdminStatsResponse
    by_category: list[AdminChartPoint]
    by_district: list[AdminChartPoint]
    categories: list[AdminCategorySummary]
    recent_plans: list[AdminPlanSummary]
    recent_consultations: list[AdminAiConsultationSummary]


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    actor_account_id: UUID | None = None
    action: str
    target_type: str
    target_id: str | None = None
    metadata_json: dict[str, Any] | None = None
    created_at: datetime


class ConsultationRequest(BaseModel):
    start_date: date | None = None
    duration_days: int = Field(ge=1, le=30)
    budget: Decimal = Field(ge=0)
    preferences: list[str] = Field(default_factory=list, max_length=20)
    number_of_people: int = Field(ge=1, le=50)
    companion_type: str | None = Field(default=None, max_length=60)
    transport: str | None = Field(default=None, max_length=60)
    time_of_day: str | None = Field(default=None, max_length=60)
    priority_location_ids: list[UUID] = Field(default_factory=list, max_length=10)
    departure_point: str | None = Field(default=None, max_length=200)


class RecommendationItem(BaseModel):
    location_id: UUID
    location_name: str
    location_address: str
    day: int = Field(ge=1)
    session_period: str = "Sáng"
    start_time: time | None = None
    end_time: time | None = None
    estimated_cost: Decimal = Field(ge=0)
    transport_note: str | None = None
    reason: str = Field(min_length=1, max_length=1000)
    score: Decimal = Field(ge=0, le=100)


class RecommendationOutput(BaseModel):
    consultation_id: UUID | None = None
    provider_used: str
    summary: str
    proposals: list[RecommendationItem]


class ConsultationHistoryItem(BaseModel):
    id: UUID
    question: str
    response: str | None = None
    model_name: str | None = None
    created_at: datetime
    proposals: list[RecommendationItem] = []
