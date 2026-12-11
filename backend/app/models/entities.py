"""Typed mappings of the existing PostgreSQL schema; no DDL runs on import.

Association objects own writes; direct many-to-many collections are read-only.
Database ON DELETE rules are preserved without ORM delete cascades.
"""

from __future__ import annotations

from datetime import date, datetime, time
from decimal import Decimal
from typing import Any
from uuid import UUID as UUIDValue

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
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base


class Account(Base):
    __tablename__ = "account"
    __table_args__ = (
        UniqueConstraint("email", name="uq_account_email"),
        Index("idx_account_status", "status"),
        CheckConstraint("failed_login_count >= 0", name="chk_account_failed_login_count"),
        CheckConstraint(
            "((status)::text = ANY ((ARRAY['PENDING'::character varying, 'ACTIVE'::character varying, 'LOCKED'::character varying, 'DELETED'::character varying])::text[]))",
            name="chk_account_status",
        ),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'ACTIVE'::character varying")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    failed_login_count: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    locked_until: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    token_version: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    account_roles: Mapped[list[AccountRole]] = relationship(
        back_populates="account", passive_deletes="all"
    )
    administrator: Mapped[Administrator | None] = relationship(
        back_populates="account", passive_deletes="all"
    )
    supplier: Mapped[Supplier | None] = relationship(
        back_populates="account", passive_deletes="all"
    )
    tourist: Mapped[Tourist | None] = relationship(
        back_populates="account", passive_deletes="all"
    )
    roles: Mapped[list[Role]] = relationship(
        secondary="account_role", back_populates="accounts", viewonly=True
    )
    refresh_token_sessions: Mapped[list[RefreshTokenSession]] = relationship(back_populates="account", passive_deletes="all")


class AccountRole(Base):
    __tablename__ = "account_role"
    __table_args__ = (Index("idx_account_role_role", "role_id"),)

    account_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("account.id", name="fk_account_role_account", ondelete="CASCADE"),
        primary_key=True,
        nullable=False,
    )
    role_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("role.id", name="fk_account_role_role", ondelete="CASCADE"),
        primary_key=True,
        nullable=False,
    )
    assigned_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    account: Mapped[Account] = relationship(back_populates="account_roles")
    role: Mapped[Role] = relationship(back_populates="account_roles")


class RefreshTokenSession(Base):
    __tablename__ = "refresh_token_session"
    __table_args__ = (
        UniqueConstraint("token_hash", name="uq_refresh_token_hash"),
        Index("idx_refresh_token_account", "account_id"),
    )

    id: Mapped[UUIDValue] = mapped_column(UUID(as_uuid=True), primary_key=True, nullable=False, server_default=text("gen_random_uuid()"))
    account_id: Mapped[UUIDValue] = mapped_column(UUID(as_uuid=True), ForeignKey("account.id", name="fk_refresh_token_account", ondelete="CASCADE"), nullable=False)
    token_hash: Mapped[str] = mapped_column(Text, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    replaced_by: Mapped[UUIDValue | None] = mapped_column(UUID(as_uuid=True), ForeignKey("refresh_token_session.id", name="fk_refresh_token_replaced_by", ondelete="SET NULL"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("CURRENT_TIMESTAMP"))
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    account: Mapped[Account] = relationship(back_populates="refresh_token_sessions", foreign_keys=[account_id])


class Administrator(Base):
    __tablename__ = "administrator"
    __table_args__ = (
        UniqueConstraint("account_id", name="administrator_account_id_key"),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    account_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("account.id", name="fk_administrator_account", ondelete="CASCADE"),
        nullable=False,
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    account: Mapped[Account] = relationship(back_populates="administrator")


class AIConsultation(Base):
    __tablename__ = "ai_consultation"
    __table_args__ = (Index("idx_ai_consultation_tourist", "tourist_id"),)

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    tourist_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tourist.id", name="fk_ai_consultation_tourist", ondelete="CASCADE"),
        nullable=False,
    )
    preference_id: Mapped[UUIDValue | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "preference.id", name="fk_ai_consultation_preference", ondelete="SET NULL"
        ),
        nullable=True,
    )
    question: Mapped[str] = mapped_column(Text, nullable=False)
    response: Mapped[str | None] = mapped_column(Text, nullable=True)
    model_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    preference: Mapped[Preference | None] = relationship(
        back_populates="ai_consultations"
    )
    tourist: Mapped[Tourist] = relationship(back_populates="ai_consultations")
    ai_proposals: Mapped[list[AIProposal]] = relationship(
        back_populates="consultation", passive_deletes="all"
    )


class AIProposal(Base):
    __tablename__ = "ai_proposal"
    __table_args__ = (
        UniqueConstraint(
            "consultation_id",
            "location_id",
            name="uq_ai_proposal_consultation_location",
        ),
        Index("idx_ai_proposal_consultation", "consultation_id"),
        Index("idx_ai_proposal_location", "location_id"),
        CheckConstraint("(rank > 0)", name="chk_ai_proposal_rank"),
        CheckConstraint(
            "((score IS NULL) OR ((score >= (0)::numeric) AND (score <= (100)::numeric)))",
            name="chk_ai_proposal_score",
        ),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    consultation_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "ai_consultation.id", name="fk_ai_proposal_consultation", ondelete="CASCADE"
        ),
        nullable=False,
    )
    location_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("location.id", name="fk_ai_proposal_location", ondelete="RESTRICT"),
        nullable=False,
    )
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    rank: Mapped[int] = mapped_column(Integer, nullable=False)
    is_accepted: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    consultation: Mapped[AIConsultation] = relationship(back_populates="ai_proposals")
    location: Mapped[Location] = relationship(back_populates="ai_proposals")


class BusinessType(Base):
    __tablename__ = "business_type"
    __table_args__ = (UniqueConstraint("name", name="business_type_name_key"),)

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    suppliers: Mapped[list[Supplier]] = relationship(
        back_populates="business_type", passive_deletes="all"
    )


class Location(Base):
    __tablename__ = "location"
    __table_args__ = (
        Index("idx_location_coordinates", "latitude", "longitude"),
        Index("idx_location_name", "name"),
        Index("idx_location_status", "status"),
        Index("idx_location_supplier", "supplier_id"),
        CheckConstraint(
            "((latitude IS NULL) OR ((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric)))",
            name="chk_location_latitude",
        ),
        CheckConstraint(
            "((longitude IS NULL) OR ((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric)))",
            name="chk_location_longitude",
        ),
        CheckConstraint(
            "(((price_min IS NULL) OR (price_min >= (0)::numeric)) AND ((price_max IS NULL) OR (price_max >= (0)::numeric)) AND ((price_min IS NULL) OR (price_max IS NULL) OR (price_max >= price_min)))",
            name="chk_location_price",
        ),
        CheckConstraint(
            "((status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'INACTIVE'::character varying, 'PENDING'::character varying, 'HIDDEN'::character varying])::text[]))",
            name="chk_location_status",
        ),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    supplier_id: Mapped[UUIDValue | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("supplier.id", name="fk_location_supplier", ondelete="SET NULL"),
        nullable=True,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    price_min: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    price_max: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(10, 7), nullable=True)
    opening_time: Mapped[time | None] = mapped_column(
        Time(timezone=False), nullable=True
    )
    closing_time: Mapped[time | None] = mapped_column(
        Time(timezone=False), nullable=True
    )
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    website_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'ACTIVE'::character varying")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    ai_proposals: Mapped[list[AIProposal]] = relationship(
        back_populates="location", passive_deletes="all"
    )
    location_images: Mapped[list[LocationImage]] = relationship(
        back_populates="location", passive_deletes="all"
    )
    supplier: Mapped[Supplier | None] = relationship(back_populates="locations")
    location_type_mappings: Mapped[list[LocationTypeMapping]] = relationship(
        back_populates="location", passive_deletes="all"
    )
    planning_details: Mapped[list[PlanningDetail]] = relationship(
        back_populates="location", passive_deletes="all"
    )
    reviews: Mapped[list[Review]] = relationship(
        back_populates="location", passive_deletes="all"
    )
    types: Mapped[list[LocationType]] = relationship(
        secondary="location_type_mapping", back_populates="locations", viewonly=True
    )


class LocationImage(Base):
    __tablename__ = "location_image"
    __table_args__ = (
        Index("idx_location_image_location", "location_id"),
        CheckConstraint("(display_order >= 0)", name="chk_location_image_order"),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    location_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "location.id", name="fk_location_image_location", ondelete="CASCADE"
        ),
        nullable=False,
    )
    image_url: Mapped[str] = mapped_column(Text, nullable=False)
    is_primary: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    display_order: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    location: Mapped[Location] = relationship(back_populates="location_images")


class LocationType(Base):
    __tablename__ = "location_type"
    __table_args__ = (UniqueConstraint("name", name="location_type_name_key"),)

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    location_type_mappings: Mapped[list[LocationTypeMapping]] = relationship(
        back_populates="type", passive_deletes="all"
    )
    locations: Mapped[list[Location]] = relationship(
        secondary="location_type_mapping", back_populates="types", viewonly=True
    )


class LocationTypeMapping(Base):
    __tablename__ = "location_type_mapping"

    location_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("location.id", name="fk_location_type_location", ondelete="CASCADE"),
        primary_key=True,
        nullable=False,
    )
    type_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "location_type.id", name="fk_location_type_type", ondelete="CASCADE"
        ),
        primary_key=True,
        nullable=False,
    )

    location: Mapped[Location] = relationship(back_populates="location_type_mappings")
    type: Mapped[LocationType] = relationship(back_populates="location_type_mappings")


class PlanningDetail(Base):
    __tablename__ = "planning_details"
    __table_args__ = (
        Index("idx_planning_details_plan_date", "plan_id", "visit_date", "order_index"),
        CheckConstraint("(cost >= (0)::numeric)", name="chk_planning_detail_cost"),
        CheckConstraint("(order_index >= 0)", name="chk_planning_detail_order"),
        CheckConstraint(
            "((start_time IS NULL) OR (end_time IS NULL) OR (end_time > start_time))",
            name="chk_planning_detail_time",
        ),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    plan_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("plans.id", name="fk_planning_details_plan", ondelete="CASCADE"),
        nullable=False,
    )
    location_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "location.id", name="fk_planning_details_location", ondelete="RESTRICT"
        ),
        nullable=False,
    )
    visit_date: Mapped[date] = mapped_column(Date, nullable=False)
    start_time: Mapped[time | None] = mapped_column(Time(timezone=False), nullable=True)
    end_time: Mapped[time | None] = mapped_column(Time(timezone=False), nullable=True)
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    cost: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, server_default=text("0")
    )
    estimated_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, server_default=text("0"))
    actual_cost: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    order_index: Mapped[int] = mapped_column(
        Integer, nullable=False, server_default=text("0")
    )

    location: Mapped[Location] = relationship(back_populates="planning_details")
    plan: Mapped[Plan] = relationship(back_populates="planning_details")


class Plan(Base):
    __tablename__ = "plans"
    __table_args__ = (
        Index("idx_plans_dates", "start_date", "end_date"),
        Index("idx_plans_tourist", "tourist_id"),
        CheckConstraint("(end_date >= start_date)", name="chk_plan_dates"),
        CheckConstraint(
            "((status)::text = ANY ((ARRAY['DRAFT'::character varying, 'ACTIVE'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying])::text[]))",
            name="chk_plan_status",
        ),
        CheckConstraint("(total_cost >= (0)::numeric)", name="chk_plan_total_cost"),
        CheckConstraint("(budget IS NULL OR budget >= 0)", name="chk_plans_budget"),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    tourist_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tourist.id", name="fk_plans_tourist", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    total_cost: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False, server_default=text("0")
    )
    budget: Mapped[Decimal | None] = mapped_column(Numeric(14, 2), nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'DRAFT'::character varying")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    planning_details: Mapped[list[PlanningDetail]] = relationship(
        back_populates="plan", passive_deletes="all"
    )
    tourist: Mapped[Tourist] = relationship(back_populates="plans")


class Preference(Base):
    __tablename__ = "preference"
    __table_args__ = (
        Index("idx_preference_tourist", "tourist_id"),
        CheckConstraint(
            "(jsonb_typeof(preferred_activities) = 'array'::text)",
            name="chk_preference_activities_array",
        ),
        CheckConstraint(
            "((budget IS NULL) OR (budget >= (0)::numeric))",
            name="chk_preference_budget",
        ),
        CheckConstraint(
            "(jsonb_typeof(preferred_categories) = 'array'::text)",
            name="chk_preference_categories_array",
        ),
        CheckConstraint(
            "((duration_days IS NULL) OR (duration_days > 0))",
            name="chk_preference_duration",
        ),
        CheckConstraint(
            "((number_of_people IS NULL) OR (number_of_people > 0))",
            name="chk_preference_people",
        ),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    tourist_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tourist.id", name="fk_preference_tourist", ondelete="CASCADE"),
        nullable=False,
    )
    preferred_cuisine: Mapped[str | None] = mapped_column(String(120), nullable=True)
    budget: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    duration_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    number_of_people: Mapped[int | None] = mapped_column(Integer, nullable=True)
    travel_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    preferred_activities: Mapped[list[Any]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'::jsonb")
    )
    preferred_categories: Mapped[list[Any]] = mapped_column(
        JSONB, nullable=False, server_default=text("'[]'::jsonb")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    ai_consultations: Mapped[list[AIConsultation]] = relationship(
        back_populates="preference", passive_deletes="all"
    )
    tourist: Mapped[Tourist] = relationship(back_populates="preferences")


class Review(Base):
    __tablename__ = "reviews"
    __table_args__ = (
        UniqueConstraint(
            "tourist_id", "location_id", name="uq_review_tourist_location"
        ),
        Index("idx_reviews_location", "location_id"),
        Index("idx_reviews_status", "status"),
        CheckConstraint("((rating >= 1) AND (rating <= 5))", name="chk_review_rating"),
        CheckConstraint(
            "((status)::text = ANY ((ARRAY['VISIBLE'::character varying, 'HIDDEN'::character varying, 'REPORTED'::character varying])::text[]))",
            name="chk_review_status",
        ),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    tourist_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("tourist.id", name="fk_reviews_tourist", ondelete="CASCADE"),
        nullable=False,
    )
    location_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("location.id", name="fk_reviews_location", ondelete="RESTRICT"),
        nullable=False,
    )
    rating: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'VISIBLE'::character varying")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    location: Mapped[Location] = relationship(back_populates="reviews")
    tourist: Mapped[Tourist] = relationship(back_populates="reviews")


class Role(Base):
    __tablename__ = "role"
    __table_args__ = (UniqueConstraint("name", name="role_name_key"),)

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    path: Mapped[str | None] = mapped_column(Text, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    account_roles: Mapped[list[AccountRole]] = relationship(
        back_populates="role", passive_deletes="all"
    )
    accounts: Mapped[list[Account]] = relationship(
        secondary="account_role", back_populates="roles", viewonly=True
    )


class Supplier(Base):
    __tablename__ = "supplier"
    __table_args__ = (
        UniqueConstraint("account_id", name="supplier_account_id_key"),
        Index("idx_supplier_status", "status"),
        CheckConstraint(
            "((status)::text = ANY ((ARRAY['PENDING'::character varying, 'ACTIVE'::character varying, 'SUSPENDED'::character varying, 'INACTIVE'::character varying])::text[]))",
            name="chk_supplier_status",
        ),
    )

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    account_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("account.id", name="fk_supplier_account", ondelete="RESTRICT"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    certificate_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    website_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    business_type_id: Mapped[UUIDValue | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "business_type.id", name="fk_supplier_business_type", ondelete="SET NULL"
        ),
        nullable=True,
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'PENDING'::character varying")
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    locations: Mapped[list[Location]] = relationship(
        back_populates="supplier", passive_deletes="all"
    )
    account: Mapped[Account] = relationship(back_populates="supplier")
    business_type: Mapped[BusinessType | None] = relationship(
        back_populates="suppliers"
    )


class Tourist(Base):
    __tablename__ = "tourist"
    __table_args__ = (UniqueConstraint("account_id", name="tourist_account_id_key"),)

    id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        nullable=False,
        server_default=text("gen_random_uuid()"),
    )
    account_id: Mapped[UUIDValue] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("account.id", name="fk_tourist_account", ondelete="CASCADE"),
        nullable=False,
    )
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(30), nullable=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    language: Mapped[str] = mapped_column(
        String(10), nullable=False, server_default=text("'vi'::character varying")
    )
    avatar_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP"),
    )

    ai_consultations: Mapped[list[AIConsultation]] = relationship(
        back_populates="tourist", passive_deletes="all"
    )
    plans: Mapped[list[Plan]] = relationship(
        back_populates="tourist", passive_deletes="all"
    )
    preferences: Mapped[list[Preference]] = relationship(
        back_populates="tourist", passive_deletes="all"
    )
    reviews: Mapped[list[Review]] = relationship(
        back_populates="tourist", passive_deletes="all"
    )
    account: Mapped[Account] = relationship(back_populates="tourist")
