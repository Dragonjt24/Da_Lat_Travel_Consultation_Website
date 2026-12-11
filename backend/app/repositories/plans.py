from typing import Protocol
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Plan


class PlanRepository(Protocol):
    def get(self, plan_id: UUID) -> Plan | None: ...
    def add(self, entity) -> None: ...
    def flush(self) -> None: ...
    def delete(self, plan: Plan) -> None: ...


class SQLAlchemyPlanRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get(self, plan_id: UUID) -> Plan | None:
        return self.session.scalar(select(Plan).options(selectinload(Plan.planning_details)).where(Plan.id == plan_id))

    def add(self, entity) -> None:
        self.session.add(entity)

    def flush(self) -> None:
        self.session.flush()

    def delete(self, plan: Plan) -> None:
        self.session.delete(plan)
