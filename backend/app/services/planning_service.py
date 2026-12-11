from __future__ import annotations

from datetime import timedelta
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import AIConsultation, Account, Location, Plan, PlanningDetail
from app.schemas.domain import (
    PlanCreate,
    PlanDetailCreate,
    PlanDetailResponse,
    PlanResponse,
    PlanUpdate,
)
from app.services.exceptions import (
    InvalidLocationFilterError,
    LocationNotFoundError,
    NotFoundError,
    OwnershipError,
)


class PlanningService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def _require_tourist(self, account: Account):
        if account.tourist is None:
            raise OwnershipError("hồ sơ khách du lịch")
        return account.tourist

    def _to_plan_response(self, plan: Plan) -> PlanResponse:
        details = [
            PlanDetailResponse(
                id=d.id,
                plan_id=d.plan_id,
                location_id=d.location_id,
                location_name=d.location.name if d.location else "",
                location_address=d.location.address if d.location else "",
                visit_date=d.visit_date,
                start_time=d.start_time,
                end_time=d.end_time,
                note=d.note,
                cost=d.cost,
                description=d.description,
                order_index=d.order_index,
            )
            for d in sorted(plan.details, key=lambda x: (x.visit_date, x.order_index))
        ]
        return PlanResponse(
            id=plan.id,
            tourist_id=plan.tourist_id,
            name=plan.name,
            start_date=plan.start_date,
            end_date=plan.end_date,
            total_cost=plan.total_cost,
            status=plan.status,
            created_at=plan.created_at,
            updated_at=plan.updated_at,
            details=details,
        )

    def _recompute_total_cost(self, plan: Plan) -> None:
        plan.total_cost = sum((d.cost for d in plan.details), Decimal("0"))

    def list_my_plans(self, account: Account) -> list[PlanResponse]:
        tourist = self._require_tourist(account)
        rows = self.db.scalars(
            select(Plan)
            .where(Plan.tourist_id == tourist.id)
            .options(selectinload(Plan.details).selectinload(PlanningDetail.location))
            .order_by(Plan.created_at.desc())
        ).all()
        return [self._to_plan_response(p) for p in rows]

    def get_my_plan(self, plan_id: UUID, account: Account) -> PlanResponse:
        tourist = self._require_tourist(account)
        plan = self.db.scalar(
            select(Plan)
            .where(Plan.id == plan_id)
            .options(selectinload(Plan.details).selectinload(PlanningDetail.location))
        )
        if plan is None:
            raise NotFoundError("Không tìm thấy lịch trình")
        if plan.tourist_id != tourist.id:
            raise OwnershipError("lịch trình")
        return self._to_plan_response(plan)

    def create_plan(self, payload: PlanCreate, account: Account) -> PlanResponse:
        tourist = self._require_tourist(account)
        plan = Plan(
            tourist_id=tourist.id,
            name=payload.name.strip(),
            start_date=payload.start_date,
            end_date=payload.end_date,
            status=payload.status,
            total_cost=Decimal("0"),
        )
        self.db.add(plan)
        self.db.flush()

        for idx, item in enumerate(payload.items):
            loc = self.db.get(Location, item.location_id)
            if loc is None or loc.status != "ACTIVE":
                raise LocationNotFoundError(item.location_id)
            if item.visit_date < plan.start_date or item.visit_date > plan.end_date:
                raise InvalidLocationFilterError("Ngày tham quan phải nằm trong khoảng thời gian lịch trình")
            detail = PlanningDetail(
                plan_id=plan.id,
                location_id=item.location_id,
                visit_date=item.visit_date,
                start_time=item.start_time,
                end_time=item.end_time,
                note=item.note,
                cost=item.cost,
                description=item.description,
                order_index=item.order_index if item.order_index is not None else idx,
            )
            self.db.add(detail)
        self.db.flush()

        loaded = self.db.scalar(
            select(Plan)
            .where(Plan.id == plan.id)
            .options(selectinload(Plan.details).selectinload(PlanningDetail.location))
        )
        assert loaded is not None
        self._recompute_total_cost(loaded)
        self.db.flush()
        return self._to_plan_response(loaded)

    def update_plan(self, plan_id: UUID, payload: PlanUpdate, account: Account) -> PlanResponse:
        tourist = self._require_tourist(account)
        plan = self.db.scalar(
            select(Plan)
            .where(Plan.id == plan_id)
            .options(selectinload(Plan.details).selectinload(PlanningDetail.location))
        )
        if plan is None:
            raise NotFoundError("Không tìm thấy lịch trình")
        if plan.tourist_id != tourist.id:
            raise OwnershipError("lịch trình")

        if payload.name is not None:
            plan.name = payload.name.strip()
        if payload.start_date is not None:
            plan.start_date = payload.start_date
        if payload.end_date is not None:
            plan.end_date = payload.end_date
        if plan.end_date < plan.start_date:
            raise InvalidLocationFilterError("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu")
        if payload.status is not None:
            plan.status = payload.status
        self.db.flush()
        return self._to_plan_response(plan)

    def delete_plan(self, plan_id: UUID, account: Account) -> None:
        tourist = self._require_tourist(account)
        plan = self.db.get(Plan, plan_id)
        if plan is None:
            raise NotFoundError("Không tìm thấy lịch trình")
        if plan.tourist_id != tourist.id:
            raise OwnershipError("lịch trình")
        self.db.delete(plan)
        self.db.flush()

    def add_plan_item(self, plan_id: UUID, item: PlanDetailCreate, account: Account) -> PlanResponse:
        tourist = self._require_tourist(account)
        plan = self.db.scalar(
            select(Plan)
            .where(Plan.id == plan_id)
            .options(selectinload(Plan.details).selectinload(PlanningDetail.location))
        )
        if plan is None:
            raise NotFoundError("Không tìm thấy lịch trình")
        if plan.tourist_id != tourist.id:
            raise OwnershipError("lịch trình")

        loc = self.db.get(Location, item.location_id)
        if loc is None or loc.status != "ACTIVE":
            raise LocationNotFoundError(item.location_id)
        if item.visit_date < plan.start_date or item.visit_date > plan.end_date:
            raise InvalidLocationFilterError("Ngày tham quan phải nằm trong khoảng thời gian lịch trình")

        detail = PlanningDetail(
            plan_id=plan.id,
            location_id=item.location_id,
            visit_date=item.visit_date,
            start_time=item.start_time,
            end_time=item.end_time,
            note=item.note,
            cost=item.cost,
            description=item.description,
            order_index=item.order_index,
        )
        self.db.add(detail)
        self.db.flush()
        self.db.refresh(plan)
        self._recompute_total_cost(plan)
        self.db.flush()
        return self._to_plan_response(plan)

    def remove_plan_item(self, plan_id: UUID, item_id: UUID, account: Account) -> PlanResponse:
        tourist = self._require_tourist(account)
        plan = self.db.scalar(
            select(Plan)
            .where(Plan.id == plan_id)
            .options(selectinload(Plan.details).selectinload(PlanningDetail.location))
        )
        if plan is None:
            raise NotFoundError("Không tìm thấy lịch trình")
        if plan.tourist_id != tourist.id:
            raise OwnershipError("lịch trình")

        target = next((d for d in plan.details if d.id == item_id), None)
        if target is None:
            raise NotFoundError("Không tìm thấy điểm dừng trong lịch trình")
        self.db.delete(target)
        self.db.flush()
        self.db.refresh(plan)
        self._recompute_total_cost(plan)
        self.db.flush()
        return self._to_plan_response(plan)

    def create_plan_from_consultation(
        self,
        consultation_id: UUID,
        name: str,
        start_date,
        account: Account,
    ) -> PlanResponse:
        tourist = self._require_tourist(account)
        consultation = self.db.scalar(
            select(AIConsultation)
            .where(AIConsultation.id == consultation_id)
            .options(selectinload(AIConsultation.proposals))
        )
        if consultation is None:
            raise NotFoundError("Không tìm thấy lịch sử tư vấn AI")
        if consultation.tourist_id != tourist.id:
            raise OwnershipError("tư vấn AI")

        max_day = max((p.day_number for p in consultation.proposals), default=1)
        end_date = start_date + timedelta(days=max(0, max_day - 1))

        items: list[PlanDetailCreate] = []
        for idx, prop in enumerate(sorted(consultation.proposals, key=lambda x: (x.day_number, x.rank))):
            prop.is_accepted = True
            items.append(
                PlanDetailCreate(
                    location_id=prop.location_id,
                    visit_date=start_date + timedelta(days=prop.day_number - 1),
                    start_time=prop.start_time,
                    end_time=prop.end_time,
                    note=prop.session_period,
                    cost=prop.estimated_cost,
                    description=prop.reason,
                    order_index=idx,
                )
            )

        return self.create_plan(
            PlanCreate(
                name=name,
                start_date=start_date,
                end_date=end_date,
                status="ACTIVE",
                items=items,
            ),
            account,
        )
