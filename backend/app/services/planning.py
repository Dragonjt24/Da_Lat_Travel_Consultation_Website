from datetime import date, time
from decimal import Decimal
from uuid import UUID

from app.models import Location, Plan, PlanningDetail
from app.repositories.plans import PlanRepository
from app.services.exceptions import ForbiddenError, ServiceError


class PlanningConflictError(ServiceError):
    pass


class BudgetExceededError(ServiceError):
    pass


class ItineraryBuilder:
    """Builder for validated planning details; routing distance is intentionally absent."""
    def __init__(self, plan: Plan) -> None:
        self.plan = plan

    def add(self, location: Location, visit_date: date, start: time | None, end: time | None, cost: Decimal, note: str | None = None) -> PlanningDetail:
        if visit_date < self.plan.start_date or visit_date > self.plan.end_date:
            raise PlanningConflictError("visit_date is outside plan dates")
        if start and end and end <= start:
            raise PlanningConflictError("end_time must be after start_time")
        for item in self.plan.planning_details:
            if item.visit_date == visit_date and start and end and item.start_time and item.end_time and start < item.end_time and end > item.start_time:
                raise PlanningConflictError("visit time overlaps an existing detail")
        detail = PlanningDetail(location=location, visit_date=visit_date, start_time=start, end_time=end, cost=cost, estimated_cost=cost, note=note, order_index=len(self.plan.planning_details))
        self.plan.planning_details.append(detail)
        self.plan.total_cost = Decimal(sum((item.cost or Decimal(0)) for item in self.plan.planning_details))
        return detail


class TravelPlanService:
    def __init__(self, repository: PlanRepository) -> None:
        self.repository = repository

    def create(self, tourist_id: UUID, name: str, start_date: date, end_date: date, budget: Decimal = Decimal(0)) -> Plan:
        if end_date < start_date:
            raise PlanningConflictError("end_date must be on or after start_date")
        plan = Plan(tourist_id=tourist_id, name=name, start_date=start_date, end_date=end_date, total_cost=Decimal(0), budget=budget, status="DRAFT")
        self.repository.add(plan); self.repository.flush(); return plan

    def add_location(self, plan_id: UUID, tourist_id: UUID, location: Location, visit_date: date, start: time | None, end: time | None, cost: Decimal, note: str | None = None) -> PlanningDetail:
        plan = self.repository.get(plan_id)
        if plan is None: raise ServiceError("Plan not found")
        if plan.tourist_id != tourist_id: raise ForbiddenError("Plan ownership required")
        if cost < 0: raise PlanningConflictError("cost must be nonnegative")
        detail = ItineraryBuilder(plan).add(location, visit_date, start, end, cost, note)
        if plan.budget is not None and plan.total_cost > plan.budget:
            raise BudgetExceededError("estimated cost exceeds budget")
        self.repository.flush(); return detail

    def delete(self, plan_id: UUID, tourist_id: UUID) -> None:
        plan = self.repository.get(plan_id)
        if plan is None: raise ServiceError("Plan not found")
        if plan.tourist_id != tourist_id: raise ForbiddenError("Plan ownership required")
        self.repository.delete(plan); self.repository.flush()
