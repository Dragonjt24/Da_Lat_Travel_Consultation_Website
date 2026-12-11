"""Run: python -m unittest discover -s tests -v (from backend).

Set ORM_TEST_DATABASE_URL explicitly for read-only PostgreSQL integration tests.
No tables or fixtures are created and no application rows are written.
"""

import importlib
import os
import re
import unittest
from uuid import uuid4

from app.database.base import Base
from app.models import (
    Account,
    AccountRole,
    Location,
    LocationType,
    LocationTypeMapping,
    Role,
    Tourist,
)
from sqlalchemy import MetaData, create_engine, inspect, select, text
from sqlalchemy.orm import Session, configure_mappers, joinedload

EXPECTED = {
    "account",
    "refresh_token_session",
        "role",
        "account_role",
        "tourist",
        "administrator",
        "business_type",
        "supplier",
        "location_type",
        "location",
        "location_image",
        "location_type_mapping",
        "preference",
        "ai_consultation",
        "ai_proposal",
        "plans",
        "planning_details",
        "reviews",
    }


class MappingTests(unittest.TestCase):
    def test_registry_and_legacy_imports(self):
        configure_mappers()
        self.assertEqual(set(Base.metadata.tables), EXPECTED)
        for path in (
            "accounts.account",
            "locations.location",
            "location",
            "plans.plan",
            "tourists.tourist",
            "providers.provider",
            "reviews.review",
            "preferences.preference",
            "ai_chatbox.ai_consultation",
            "ai_chatbox.ai_recommendation",
            "locations.category",
        ):
            importlib.import_module("app.models." + path)
        from app.models.locations.location import Location as LegacyLocation

        self.assertIs(LegacyLocation, Location)

    def test_bidirectional_relationships_without_persistence(self):
        account = Account(id=uuid4())
        tourist = Tourist(account=account)
        self.assertIs(account.tourist, tourist)
        role = Role(id=uuid4())
        assignment = AccountRole(account=account, role=role)
        self.assertIn(assignment, account.account_roles)
        self.assertIn(assignment, role.account_roles)
        location = Location(id=uuid4())
        kind = LocationType(id=uuid4())
        mapping = LocationTypeMapping(location=location, type=kind)
        self.assertIn(mapping, location.location_type_mappings)
        self.assertIn(mapping, kind.location_type_mappings)
        for mapper in Base.registry.mappers:
            for relationship in mapper.relationships:
                self.assertTrue(relationship.back_populates)
                self.assertIn(
                    relationship.back_populates, relationship.mapper.relationships
                )


@unittest.skipUnless(
    os.getenv("ORM_TEST_DATABASE_URL"),
    "Set ORM_TEST_DATABASE_URL for read-only integration tests",
)
class PostgreSQLTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            os.environ["ORM_TEST_DATABASE_URL"], connect_args={"connect_timeout": 5}
        )
        self.connection = self.engine.connect()
        self.transaction = self.connection.begin()
        self.connection.execute(text("SET TRANSACTION READ ONLY"))
        self.connection.execute(text("SET LOCAL statement_timeout = '15s'"))

    def tearDown(self):
        self.transaction.rollback()
        self.connection.close()
        self.engine.dispose()

    def test_schema_matches_metadata(self):
        live = MetaData()
        live.reflect(self.connection)
        self.assertEqual(set(live.tables) - {"alembic_version"}, EXPECTED)

        def constraints(table, kind):
            return {
                (c.name, tuple(c.columns.keys()))
                for c in table.constraints
                if c.__class__.__name__ == kind
            }

        def foreign_keys(table):
            return {
                (fk.constraint.name, fk.parent.name, fk.target_fullname, fk.ondelete)
                for fk in table.foreign_keys
            }

        for name, model in Base.metadata.tables.items():
            actual = live.tables[name]
            with self.subTest(table=name):
                self.assertEqual(set(model.c.keys()), set(actual.c.keys()))
                self.assertEqual(
                    list(model.primary_key.columns.keys()),
                    list(actual.primary_key.columns.keys()),
                )
                for column in model.c:
                    other = actual.c[column.name]
                    self.assertEqual(
                        str(column.type.compile(self.engine.dialect)),
                        str(other.type.compile(self.engine.dialect)),
                    )
                    self.assertEqual(column.nullable, other.nullable)
                    self.assertEqual(
                        str(column.server_default.arg)
                        if column.server_default
                        else None,
                        str(other.server_default.arg) if other.server_default else None,
                    )
                self.assertEqual(foreign_keys(model), foreign_keys(actual))
                self.assertEqual(
                    constraints(model, "UniqueConstraint"),
                    constraints(actual, "UniqueConstraint"),
                )
                normalize = lambda value: re.sub(r"[\s()]", "", str(value))
                self.assertEqual(
                    {
                        (c.name, normalize(c.sqltext))
                        for c in model.constraints
                        if c.__class__.__name__ == "CheckConstraint"
                    },
                    {
                        (c.name, normalize(c.sqltext))
                        for c in actual.constraints
                        if c.__class__.__name__ == "CheckConstraint"
                    },
                )
                actual_indexes = {
                    (i["name"], tuple(i["column_names"]))
                    for i in inspect(self.connection).get_indexes(name)
                    if not i.get("duplicates_constraint")
                }
                self.assertEqual(
                    {(i.name, tuple(i.columns.keys())) for i in model.indexes},
                    actual_indexes,
                )

    def test_select_all_models_and_relationships(self):
        self.assertEqual(
            self.connection.scalar(text("SHOW transaction_read_only")), "on"
        )
        with Session(bind=self.connection, autoflush=False) as session:
            for mapper in Base.registry.mappers:
                cls = mapper.class_
                with self.subTest(model=cls.__name__):
                    session.scalars(select(cls).limit(2)).all()
                    for relationship in mapper.relationships:
                        statement = (
                            select(cls)
                            .options(joinedload(getattr(cls, relationship.key)))
                            .limit(2)
                        )
                        session.scalars(statement).unique().all()
                        # Compile and execute the relationship join even when the table is empty.
                        session.execute(
                            select(cls).join(getattr(cls, relationship.key)).limit(1)
                        ).all()


if __name__ == "__main__":
    unittest.main()
