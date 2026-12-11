"""Migration integration tests require an explicitly isolated temporary cluster.

MIGRATION_TEST_ADMIN_URL must connect via a Unix socket beneath /tmp/dalattravel-pg-.
Each test creates a uniquely named database; none are dropped automatically.
"""

import io
import os
import unittest
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

from alembic import command
from alembic.config import Config
from app.database.migration_validation import validate_existing_schema
from app.models import Account
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import DBAPIError

ROOT = Path(__file__).resolve().parents[1]


def config(output=None):
    return Config(str(ROOT / "alembic.ini"), output_buffer=output)


class OfflineMigrationTests(unittest.TestCase):
    def test_frozen_baseline_sql(self):
        output = io.StringIO()
        with patch.dict(
            os.environ, {"DATABASE_URL": "postgresql+psycopg://localhost/unused"}
        ):
            command.upgrade(config(output), "head", sql=True)
        sql = output.getvalue()
        self.assertEqual(sql.count("CREATE TABLE "), 19)
        self.assertIn("JSONB", sql)
        self.assertNotIn("DROP TABLE", sql)
        self.assertNotIn(
            "app.models",
            (ROOT / "alembic/versions/20261210_01_baseline.py").read_text(),
        )

    def test_missing_url_is_rejected(self):
        with patch.dict(os.environ, {}, clear=True), self.assertRaisesRegex(RuntimeError, "Set DATABASE_URL"):
            command.current(config())


@unittest.skipUnless(
    os.getenv("MIGRATION_TEST_ADMIN_URL"),
    "Requires isolated temporary PostgreSQL cluster",
)
class MigrationIntegrationTests(unittest.TestCase):
    def setUp(self):
        url = make_url(os.environ["MIGRATION_TEST_ADMIN_URL"]).update_query_dict(
            {"client_encoding": "utf8"}
        )
        if not str(url.query.get("host", "")).startswith("/tmp/dalattravel-pg-"):
            self.fail("Tests may only use a dedicated /tmp/dalattravel-pg- Unix socket")
        name = "dalattravel_migration_test_" + uuid4().hex
        admin = create_engine(url, isolation_level="AUTOCOMMIT")
        with admin.connect() as connection:
            connection.execute(
                text(f"CREATE DATABASE \"{name}\" ENCODING 'UTF8' TEMPLATE template0")
            )
        admin.dispose()
        self.url = url.set(database=name).render_as_string(hide_password=False)
        self.engine = create_engine(self.url)
        self.env = patch.dict(
            os.environ, {"DATABASE_URL": self.url, "ALEMBIC_ALLOW_WRITE": "1"}
        )
        self.env.start()

    def tearDown(self):
        self.env.stop()
        self.engine.dispose()

    def test_upgrade_check_and_blocked_downgrade(self):
        with patch.dict(os.environ, {"ALEMBIC_ALLOW_WRITE": "0"}), self.assertRaises(DBAPIError) as denied:
            command.upgrade(config(), "head")
        self.assertEqual(denied.exception.orig.sqlstate, "25006")
        with self.engine.connect() as connection:
            self.assertEqual(inspect(connection).get_table_names(), [])
        command.upgrade(config(), "head")
        command.check(config())
        with self.engine.begin() as connection:
            validate_existing_schema(connection, Account.metadata)
            connection.execute(
                text("INSERT INTO role (name) VALUES ('migration_test_marker')")
            )
        command.upgrade(config(), "head")
        with self.assertRaisesRegex(RuntimeError, "downgrade is disabled|Baseline downgrade"):
            command.downgrade(config(), "base")
        with self.engine.connect() as connection:
            self.assertEqual(
                connection.scalar(text("SELECT version_num FROM alembic_version")),
                "20261211_02",
            )
            self.assertEqual(connection.scalar(text("SELECT count(*) FROM role")), 1)

    def test_adopt_matching_existing_schema_without_recreating_tables(self):
        output = io.StringIO()
        command.upgrade(config(output), "head", sql=True)
        # Simulate a legacy installation using the frozen baseline DDL, without a revision table.
        with self.engine.begin() as connection:
            for statement in output.getvalue().split(";"):
                if (
                    statement.strip()
                    and "alembic_version" not in statement
                    and statement.strip() not in {"BEGIN", "COMMIT"}
                ):
                    connection.execute(text(statement))
            connection.execute(text("INSERT INTO role (name) VALUES ('legacy_marker')"))
        with self.assertRaisesRegex(RuntimeError, "requires an empty database"):
            command.upgrade(config(), "head")
        command.stamp(config(), "head")
        command.check(config())
        with self.engine.connect() as connection:
            self.assertEqual(connection.scalar(text("SELECT count(*) FROM role")), 1)
            self.assertEqual(
                connection.scalar(text("SELECT version_num FROM alembic_version")),
                "20261211_02",
            )

    def test_stamp_rejects_incompatible_schema(self):
        with self.engine.begin() as connection:
            connection.execute(
                text("CREATE TABLE unexpected_table (id integer PRIMARY KEY)")
            )
        with self.assertRaisesRegex(RuntimeError, "Schema differs"):
            command.stamp(config(), "20261210_01")
        with self.engine.connect() as connection:
            self.assertEqual(
                inspect(connection).get_table_names(), ["unexpected_table"]
            )
