"""Repository/API tests; all writes are restricted to an isolated temporary cluster."""

import os
from datetime import UTC, datetime, time
from decimal import Decimal
from pathlib import Path
from unittest.mock import Mock
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from app.main import app
from app.models import (
    Account,
    Location,
    LocationImage,
    LocationType,
    LocationTypeMapping,
    Plan,
    PlanningDetail,
    Tourist,
)
from app.repositories.location import LocationQuery
from app.repositories.sqlalchemy_location import SQLAlchemyLocationRepository
from app.routers.locations import get_location_repository
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session


@pytest.fixture(scope="module")
def repository_engine():
    raw = os.getenv("MIGRATION_TEST_ADMIN_URL")
    if not raw:
        pytest.skip("Requires isolated temporary PostgreSQL cluster")
    url = make_url(raw).update_query_dict({"client_encoding": "utf8"})
    assert str(url.query.get("host", "")).startswith("/tmp/dalattravel-pg-")
    name = "dalattravel_repository_test_" + uuid4().hex
    admin = create_engine(url, isolation_level="AUTOCOMMIT")
    with admin.connect() as connection:
        connection.execute(
            text(f"CREATE DATABASE \"{name}\" ENCODING 'UTF8' TEMPLATE template0")
        )
    admin.dispose()
    target = url.set(database=name)
    from unittest.mock import patch

    with patch.dict(
        os.environ,
        {
            "DATABASE_URL": target.render_as_string(hide_password=False),
            "ALEMBIC_ALLOW_WRITE": "1",
        },
    ):
        command.upgrade(
            Config(str(Path(__file__).resolve().parents[1] / "alembic.ini")), "head"
        )
    engine = create_engine(target)
    yield engine
    engine.dispose()


@pytest.fixture
def session(repository_engine):
    with repository_engine.connect() as connection:
        transaction = connection.begin()
        with Session(
            bind=connection, join_transaction_mode="create_savepoint"
        ) as session:
            yield session
        transaction.rollback()


@pytest.fixture
def records(session):
    locations = [
        Location(
            name=name,
            address="Da Lat",
            status=status,
            price_min=Decimal(price),
            opening_time=time(8),
            closing_time=time(17),
        )
        for name, status, price in [
            ("Alpha", "ACTIVE", "10"),
            ("Beta", "ACTIVE", "20"),
            ("Hidden", "HIDDEN", "30"),
            ("100% cafe", "ACTIVE", "40"),
        ]
    ]
    session.add_all(locations)
    kind = LocationType(name="Cafe")
    session.add(kind)
    session.flush()
    session.add(LocationTypeMapping(location_id=locations[0].id, type_id=kind.id))
    session.add_all(
        [
            LocationImage(
                location_id=loc.id, image_url="https://example.test/image.jpg"
            )
            for loc in locations
        ]
    )
    session.flush()
    return locations, kind.id


@pytest.mark.parametrize(
    "kwargs",
    [
        {"limit": 0},
        {"limit": 101},
        {"offset": -1},
        {"sort": "id; DROP TABLE location"},
        {"status": "APPROVED"},
        {"min_price": Decimal("NaN")},
        {"min_price": Decimal(5), "max_price": Decimal(1)},
    ],
)
def test_invalid_query(kwargs):
    with pytest.raises(ValueError):
        LocationQuery(**kwargs)


def test_repository_never_owns_transaction():
    session = Mock(spec=Session)
    repo = SQLAlchemyLocationRepository(session)
    location = Location(name="A", address="B")
    assert repo.create(location) is location
    session.add.assert_called_once_with(location)
    session.flush.assert_called_once()
    session.commit.assert_not_called()
    session.rollback.assert_not_called()


def test_crud_and_missing(session):
    repo = SQLAlchemyLocationRepository(session)
    missing = uuid4()
    assert repo.get(missing) is None
    assert repo.update(missing, {"name": "missing"}) is None
    assert repo.delete(missing) is False
    location = repo.create(Location(name="New", address="Da Lat"))
    identifier = location.id
    assert repo.get(identifier).name == "New"
    assert (
        repo.update(identifier, {"name": "Updated", "description": None}).name
        == "Updated"
    )
    with pytest.raises(ValueError):
        repo.update(identifier, {"id": uuid4()})
    assert repo.delete(identifier) is True
    assert repo.get(identifier) is None


def test_caller_can_rollback_create(repository_engine):
    with Session(repository_engine) as session:
        repo = SQLAlchemyLocationRepository(session)
        identifier = repo.create(Location(name="Rollback", address="Da Lat")).id
        session.rollback()
    with Session(repository_engine) as session:
        assert SQLAlchemyLocationRepository(session).get(identifier) is None


def test_filters_pagination_sort_and_literal_search(session, records):
    locations, type_id = records
    repo = SQLAlchemyLocationRepository(session)
    assert [
        r.name
        for r in repo.list(
            LocationQuery(status="ACTIVE", sort="-price_min", limit=1, offset=1)
        )
    ] == ["Beta"]
    assert [r.name for r in repo.list(LocationQuery(type_id=type_id))] == ["Alpha"]
    assert [
        r.name
        for r in repo.list(LocationQuery(min_price=Decimal(15), max_price=Decimal(25)))
    ] == ["Beta"]
    assert [r.name for r in repo.list(LocationQuery(search="%"))] == ["100% cafe"]
    assert repo.list(LocationQuery(supplier_id=uuid4())) == []
    assert repo.get(locations[2].id, status="ACTIVE") is None
    assert repo.list(LocationQuery(offset=100)) == []


def test_eager_loading_has_bounded_queries(session, records):
    session.expunge_all()
    statements = []
    connection = session.connection()

    def record(*args):
        statements.append(args[2])

    event.listen(connection, "before_cursor_execute", record)
    try:
        rows = SQLAlchemyLocationRepository(session).list(
            LocationQuery(include_related=True, limit=100)
        )
        for row in rows:
            assert len(row.location_images) == 1
            list(row.types)
            assert row.supplier is None
        assert len(statements) == 3  # parent + images + types, independent of row count
    finally:
        event.remove(connection, "before_cursor_execute", record)


def test_fk_restrict_is_not_hidden(session, records):
    location = records[0][0]
    account = Account(email="test@example.test", password_hash="test-only")
    tourist = Tourist(account=account, full_name="Test")
    today = datetime.now(UTC).date()
    plan = Plan(tourist=tourist, name="Test", start_date=today, end_date=today)
    session.add(PlanningDetail(plan=plan, location_id=location.id, visit_date=today))
    session.flush()
    with pytest.raises(IntegrityError), session.begin_nested():
        SQLAlchemyLocationRepository(session).delete(location.id)
    assert (
        session.scalar(select(Location).where(Location.id == location.id)) is not None
    )


def test_api_real_repository_and_serialization(session, records):
    app.dependency_overrides[get_location_repository] = lambda: (
        SQLAlchemyLocationRepository(session)
    )
    try:
        with TestClient(app) as client:
            response = client.get("/api/v1/location")
            assert response.status_code == 200
            rows = response.json()
            assert len(rows) == 3
            assert all(row["status"] == "ACTIVE" for row in rows)
            assert rows[0]["supplier_id"] is None
            assert rows[0]["opening_time"] == "08:00:00"
            assert rows[0]["update_at"] is not None
            assert (
                client.get(
                    "/api/v1/location", params={"limit": 1, "sort": "-price_min"}
                ).json()[0]["name"]
                == "100% cafe"
            )
            identifier = records[0][0].id
            assert client.get(f"/api/v1/location/{identifier}").json()["id"] == str(
                identifier
            )
            assert client.get(f"/api/v1/location/{records[0][2].id}").status_code == 404
            assert client.get(f"/api/v1/location/{uuid4()}").status_code == 404
            assert client.get("/api/v1/location/not-a-uuid").status_code == 400
            for params in (
                {"limit": 0},
                {"limit": 101},
                {"offset": -1},
                {"sort": "invalid"},
                {"min_price": 20, "max_price": 10},
            ):
                assert client.get("/api/v1/location", params=params).status_code == 422
    finally:
        app.dependency_overrides.pop(get_location_repository, None)
