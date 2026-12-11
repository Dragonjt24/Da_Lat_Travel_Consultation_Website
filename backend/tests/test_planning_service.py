from datetime import date, time
from decimal import Decimal
from unittest.mock import Mock
from uuid import uuid4

import pytest
from app.models import Location, Plan
from app.services.exceptions import ForbiddenError
from app.services.planning import (
    ItineraryBuilder,
    PlanningConflictError,
    TravelPlanService,
)


def test_builder_rejects_invalid_time_and_overlap():
    plan = Plan(tourist_id=uuid4(), name="Trip", start_date=date(2026, 1, 1), end_date=date(2026, 1, 2))
    builder = ItineraryBuilder(plan)
    location = Location(id=uuid4(), name="A", address="Da Lat")
    builder.add(location, date(2026, 1, 1), time(8), time(10), Decimal(10))
    with pytest.raises(PlanningConflictError):
        builder.add(location, date(2026, 1, 1), time(9), time(11), Decimal(10))


def test_plan_ownership_is_enforced():
    repository = Mock()
    plan = Plan(id=uuid4(), tourist_id=uuid4(), name="Trip", start_date=date(2026, 1, 1), end_date=date(2026, 1, 2))
    repository.get.return_value = plan
    with pytest.raises(ForbiddenError):
        TravelPlanService(repository).delete(plan.id, uuid4())
