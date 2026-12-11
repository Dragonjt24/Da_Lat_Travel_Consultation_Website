from __future__ import annotations

import uuid
from datetime import date, datetime, time
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    Time,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class Role(Base):
    __tablename__ = "role"
    __table_args__ = (UniqueConstraint("name", name="role_name_key"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    path: Mapped[str | None] = mapped_column(Text, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)


class Account(Base):
    __tablename__ = "account"
    __table_args__ = (
        UniqueConstraint("email", name="uq_account_email"),
        CheckConstraint("status IN ('PENDING', 'ACTIVE', 'LOCKED', 'DELETED')", name="chk_account_status"),
        Index("idx_account_status", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default=text("'ACTIVE'"))
    failed_login_count: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    token_version: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("1"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    account_roles: Mapped[list[AccountRole]] = relationship(back_populates="account", cascade="all, delete-orphan")
    roles: Mapped[list[Role]] = relationship(secondary="account_role", viewonly=True)
    tourist: Mapped[Tourist | None] = relationship(back_populates="account", uselist=False, cascade="all, delete-orphan")
    supplier: Mapped[Supplier | None] = relationship(back_populates="account", uselist=False)
    administrator: Mapped[Administrator | None] = relationship(back_populates="account", uselist=False, cascade="all, delete-orphan")
    refresh_sessions: Mapped[list[RefreshTokenSession]] = relationship(back_populates="account", cascade="all, delete-orphan")


class AccountRole(Base):
    __tablename__ = "account_role"
    __table_args__ = (Index("idx_account_role_role", "role_id"),)

    account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("account.id", name="fk_account_role_account", ondelete="CASCADE"), primary_key=True)
    role_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("role.id", name="fk_account_role_role", ondelete="CASCADE"), primary_key=True)
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())

    account: Mapped[Account] = relationship(back_populates="account_roles")
    role: Mapped[Role] = relationship()


class RefreshTokenSession(Base):
    __tablename__ = "refresh_token_session"
    __table_args__ = (
        Index("idx_refresh_session_account", "account_id"),
        Index("idx_refresh_session_hash", "token_hash"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("account.id", name="fk_refresh_session_account", ondelete="CASCADE"), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    replaced_by: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())

    account: Mapped[Account] = relationship(back_populates="refresh_sessions")


class Administrator(Base):
    __tablename__ = "administrator"
    __table_args__ = (UniqueConstraint("account_id", name="administrator_account_id_key"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("account.id", name="fk_administrator_account", ondelete="CASCADE"), nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())

    account: Mapped[Account] = relationship(back_populates="administrator")


class BusinessType(Base):
    __tablename__ = "business_type"
    __table_args__ = (UniqueConstraint("name", name="business_type_name_key"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)


class Supplier(Base):
    __tablename__ = "supplier"
    __table_args__ = (
        UniqueConstraint("account_id", name="supplier_account_id_key"),
        CheckConstraint("status IN ('PENDING', 'ACTIVE', 'SUSPENDED', 'INACTIVE')", name="chk_supplier_status"),
        Index("idx_supplier_status", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("account.id", name="fk_supplier_account", ondelete="RESTRICT"), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    certificate_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    website_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    business_type_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("business_type.id", name="fk_supplier_business_type", ondelete="SET NULL"), nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default=text("'PENDING'"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    account: Mapped[Account] = relationship(back_populates="supplier")
    business_type: Mapped[BusinessType | None] = relationship()
    locations: Mapped[list[Location]] = relationship(back_populates="supplier")
    services: Mapped[list[ProviderService]] = relationship(back_populates="supplier", cascade="all, delete-orphan")


class Tourist(Base):
    __tablename__ = "tourist"
    __table_args__ = (UniqueConstraint("account_id", name="tourist_account_id_key"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    account_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("account.id", name="fk_tourist_account", ondelete="CASCADE"), nullable=False)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    language: Mapped[str] = mapped_column(String(10), nullable=False, server_default=text("'vi'"))
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())

    account: Mapped[Account] = relationship(back_populates="tourist")
    plans: Mapped[list[Plan]] = relationship(back_populates="tourist", cascade="all, delete-orphan")
    preferences: Mapped[list[Preference]] = relationship(back_populates="tourist", cascade="all, delete-orphan")
    reviews: Mapped[list[Review]] = relationship(back_populates="tourist", cascade="all, delete-orphan")
    bookmarks: Mapped[list[Bookmark]] = relationship(back_populates="tourist", cascade="all, delete-orphan")
    ai_consultations: Mapped[list[AIConsultation]] = relationship(back_populates="tourist", cascade="all, delete-orphan")


class LocationType(Base):
    __tablename__ = "location_type"
    __table_args__ = (UniqueConstraint("name", name="location_type_name_key"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)


class LocationTypeMapping(Base):
    __tablename__ = "location_type_mapping"

    location_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("location.id", name="fk_location_type_location", ondelete="CASCADE"), primary_key=True)
    type_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("location_type.id", name="fk_location_type_type", ondelete="CASCADE"), primary_key=True)


class Location(Base):
    __tablename__ = "location"
    __table_args__ = (
        CheckConstraint("latitude IS NULL OR (latitude >= -90 AND latitude <= 90)", name="chk_location_latitude"),
        CheckConstraint("longitude IS NULL OR (longitude >= -180 AND longitude <= 180)", name="chk_location_longitude"),
        CheckConstraint("status IN ('ACTIVE', 'INACTIVE', 'PENDING', 'HIDDEN')", name="chk_location_status"),
        CheckConstraint("(price_min IS NULL OR price_min >= 0) AND (price_max IS NULL OR price_max >= 0) AND (price_min IS NULL OR price_max IS NULL OR price_max >= price_min)", name="chk_location_price"),
        Index("idx_location_coordinates", "latitude", "longitude"),
        Index("idx_location_name", "name"),
        Index("idx_location_status", "status"),
        Index("idx_location_supplier", "supplier_id"),
        Index("idx_location_district", "district"),
        Index("idx_location_featured", "is_featured"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    supplier_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("supplier.id", name="fk_location_supplier", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    short_description: Mapped[str | None] = mapped_column(String(400), nullable=True)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    district: Mapped[str | None] = mapped_column(String(120), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    price_min: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    price_max: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7), nullable=True)
    opening_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    closing_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    website_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default=text("'ACTIVE'"))
    is_featured: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    is_sample: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    supplier: Mapped[Supplier | None] = relationship(back_populates="locations")
    location_images: Mapped[list[LocationImage]] = relationship(back_populates="location", cascade="all, delete-orphan", order_by="LocationImage.display_order")
    categories: Mapped[list[LocationType]] = relationship(secondary="location_type_mapping")
    reviews: Mapped[list[Review]] = relationship(back_populates="location")
    services: Mapped[list[ProviderService]] = relationship(back_populates="location")


class LocationImage(Base):
    __tablename__ = "location_image"
    __table_args__ = (
        CheckConstraint("display_order >= 0", name="chk_location_image_order"),
        Index("idx_location_image_location", "location_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    location_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("location.id", name="fk_location_image_location", ondelete="CASCADE"), nullable=False)
    image_url: Mapped[str] = mapped_column(Text, nullable=False)
    alt_text: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_primary: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    is_ai_generated: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())

    location: Mapped[Location] = relationship(back_populates="location_images")


class Plan(Base):
    __tablename__ = "plans"
    __table_args__ = (
        CheckConstraint("status IN ('DRAFT', 'ACTIVE', 'COMPLETED', 'CANCELLED')", name="chk_plan_status"),
        CheckConstraint("end_date >= start_date", name="chk_plan_dates"),
        CheckConstraint("total_cost >= 0", name="chk_plan_total_cost"),
        Index("idx_plans_dates", "start_date", "end_date"),
        Index("idx_plans_tourist", "tourist_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    tourist_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("tourist.id", name="fk_plans_tourist", ondelete="CASCADE"), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    total_cost: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False, server_default=text("0"))
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default=text("'DRAFT'"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    tourist: Mapped[Tourist] = relationship(back_populates="plans")
    details: Mapped[list[PlanningDetail]] = relationship(back_populates="plan", cascade="all, delete-orphan", order_by="[PlanningDetail.visit_date, PlanningDetail.order_index]")


class PlanningDetail(Base):
    __tablename__ = "planning_details"
    __table_args__ = (
        CheckConstraint("start_time IS NULL OR end_time IS NULL OR end_time > start_time", name="chk_planning_detail_time"),
        CheckConstraint("cost >= 0", name="chk_planning_detail_cost"),
        CheckConstraint("order_index >= 0", name="chk_planning_detail_order"),
        Index("idx_planning_details_plan_date", "plan_id", "visit_date", "order_index"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    plan_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("plans.id", name="fk_planning_details_plan", ondelete="CASCADE"), nullable=False)
    location_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("location.id", name="fk_planning_details_location", ondelete="RESTRICT"), nullable=False)
    visit_date: Mapped[date] = mapped_column(Date, nullable=False)
    start_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    end_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default=text("0"))
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))

    plan: Mapped[Plan] = relationship(back_populates="details")
    location: Mapped[Location] = relationship()


class Preference(Base):
    __tablename__ = "preference"
    __table_args__ = (
        CheckConstraint("jsonb_typeof(preferred_activities) = 'array'", name="chk_preference_activities_array"),
        CheckConstraint("jsonb_typeof(preferred_categories) = 'array'", name="chk_preference_categories_array"),
        CheckConstraint("budget IS NULL OR budget >= 0", name="chk_preference_budget"),
        CheckConstraint("duration_days IS NULL OR duration_days > 0", name="chk_preference_duration"),
        CheckConstraint("number_of_people IS NULL OR number_of_people > 0", name="chk_preference_people"),
        Index("idx_preference_tourist", "tourist_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    tourist_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("tourist.id", name="fk_preference_tourist", ondelete="CASCADE"), nullable=False)
    preferred_cuisine: Mapped[str | None] = mapped_column(String(120), nullable=True)
    budget: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    duration_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    number_of_people: Mapped[int | None] = mapped_column(Integer, nullable=True)
    travel_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    preferred_activities: Mapped[list[str]] = mapped_column(JSONB, nullable=False, server_default=text("'[]'::jsonb"))
    preferred_categories: Mapped[list[str]] = mapped_column(JSONB, nullable=False, server_default=text("'[]'::jsonb"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    tourist: Mapped[Tourist] = relationship(back_populates="preferences")


class AIConsultation(Base):
    __tablename__ = "ai_consultation"
    __table_args__ = (Index("idx_ai_consultation_tourist", "tourist_id"),)

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    tourist_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("tourist.id", name="fk_ai_consultation_tourist", ondelete="CASCADE"), nullable=False)
    preference_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("preference.id", name="fk_ai_consultation_preference", ondelete="SET NULL"), nullable=True)
    question: Mapped[str] = mapped_column(Text, nullable=False)
    response: Mapped[str | None] = mapped_column(Text, nullable=True)
    model_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    preferences_snapshot: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())

    tourist: Mapped[Tourist] = relationship(back_populates="ai_consultations")
    proposals: Mapped[list[AIProposal]] = relationship(back_populates="consultation", cascade="all, delete-orphan", order_by="AIProposal.rank")


class AIProposal(Base):
    __tablename__ = "ai_proposal"
    __table_args__ = (
        CheckConstraint("score IS NULL OR (score >= 0 AND score <= 100)", name="chk_ai_proposal_score"),
        CheckConstraint("rank > 0", name="chk_ai_proposal_rank"),
        CheckConstraint("day_number >= 1", name="chk_ai_proposal_day"),
        CheckConstraint("estimated_cost >= 0", name="chk_ai_proposal_cost"),
        UniqueConstraint("consultation_id", "location_id", name="uq_ai_proposal_consultation_location"),
        Index("idx_ai_proposal_consultation", "consultation_id"),
        Index("idx_ai_proposal_location", "location_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    consultation_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("ai_consultation.id", name="fk_ai_proposal_consultation", ondelete="CASCADE"), nullable=False)
    location_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("location.id", name="fk_ai_proposal_location", ondelete="RESTRICT"), nullable=False)
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    rank: Mapped[int] = mapped_column(Integer, nullable=False)
    day_number: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("1"))
    estimated_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default=text("0"))
    start_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    end_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    session_period: Mapped[str | None] = mapped_column(String(20), nullable=True)
    is_accepted: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())

    consultation: Mapped[AIConsultation] = relationship(back_populates="proposals")
    location: Mapped[Location] = relationship()


class Review(Base):
    __tablename__ = "reviews"
    __table_args__ = (
        CheckConstraint("status IN ('VISIBLE', 'HIDDEN', 'REPORTED')", name="chk_review_status"),
        CheckConstraint("rating >= 1 AND rating <= 5", name="chk_review_rating"),
        UniqueConstraint("tourist_id", "location_id", name="uq_review_tourist_location"),
        Index("idx_reviews_location", "location_id"),
        Index("idx_reviews_status", "status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    tourist_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("tourist.id", name="fk_reviews_tourist", ondelete="CASCADE"), nullable=False)
    location_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("location.id", name="fk_reviews_location", ondelete="RESTRICT"), nullable=False)
    rating: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, server_default=text("'VISIBLE'"))
    is_sample: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    tourist: Mapped[Tourist] = relationship(back_populates="reviews")
    location: Mapped[Location] = relationship(back_populates="reviews")


class Bookmark(Base):
    __tablename__ = "bookmark"
    __table_args__ = (
        UniqueConstraint("tourist_id", "location_id", name="uq_bookmark_tourist_location"),
        Index("idx_bookmark_tourist", "tourist_id"),
        Index("idx_bookmark_location", "location_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    tourist_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("tourist.id", name="fk_bookmark_tourist", ondelete="CASCADE"), nullable=False)
    location_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("location.id", name="fk_bookmark_location", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())

    tourist: Mapped[Tourist] = relationship(back_populates="bookmarks")
    location: Mapped[Location] = relationship()


class ProviderService(Base):
    __tablename__ = "provider_service"
    __table_args__ = (
        CheckConstraint("price >= 0", name="chk_provider_service_price"),
        Index("idx_provider_service_supplier", "supplier_id"),
        Index("idx_provider_service_location", "location_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    supplier_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("supplier.id", name="fk_provider_service_supplier", ondelete="CASCADE"), nullable=False)
    location_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("location.id", name="fk_provider_service_location", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default=text("0"))
    unit: Mapped[str] = mapped_column(String(50), nullable=False, server_default=text("'lượt'"))
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("true"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

    supplier: Mapped[Supplier] = relationship(back_populates="services")
    location: Mapped[Location | None] = relationship(back_populates="services")


class MediaAsset(Base):
    __tablename__ = "media_asset"
    __table_args__ = (
        CheckConstraint("size_bytes > 0", name="chk_media_asset_size"),
        Index("idx_media_asset_location", "location_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    uploader_account_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("account.id", name="fk_media_asset_account", ondelete="SET NULL"), nullable=True)
    location_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("location.id", name="fk_media_asset_location", ondelete="CASCADE"), nullable=True)
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    storage_key: Mapped[str] = mapped_column(Text, nullable=False)
    public_url: Mapped[str] = mapped_column(Text, nullable=False)
    alt_text: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_ai_generated: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default=text("false"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())


class AuditLog(Base):
    __tablename__ = "audit_log"
    __table_args__ = (
        Index("idx_audit_log_created_at", "created_at"),
        Index("idx_audit_log_action", "action"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    actor_account_id: Mapped[uuid.UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("account.id", name="fk_audit_log_account", ondelete="SET NULL"), nullable=True)
    action: Mapped[str] = mapped_column(String(100), nullable=False)
    target_type: Mapped[str] = mapped_column(String(80), nullable=False)
    target_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    metadata_json: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.current_timestamp())
