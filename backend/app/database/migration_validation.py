"""Read-only baseline checks supplement Alembic's CHECK-constraint blind spot."""

import re

from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import CheckConstraint, MetaData, Table
from sqlalchemy.engine import Connection


def validate_existing_schema(connection: Connection, expected: MetaData) -> None:
    context = MigrationContext.configure(
        connection,
        opts={
            "compare_type": True,
            "compare_server_default": True,
        },
    )
    if compare_metadata(context, expected):
        raise RuntimeError(
            "Schema differs from ORM metadata; baseline adoption refused. Review schema diff first."
        )
    actual = MetaData()
    actual.reflect(connection)
    if set(actual.tables) - {"alembic_version"} != set(expected.tables):
        raise RuntimeError("Unexpected or missing tables; baseline adoption refused.")
    for name, table in expected.tables.items():
        other = actual.tables[name]
        if list(table.primary_key.columns.keys()) != list(
            other.primary_key.columns.keys()
        ):
            raise RuntimeError(
                f"Primary key differs for {name}; baseline adoption refused."
            )

        # PostgreSQL reflection removes redundant outer parentheses.
        def checks(value: Table) -> set[tuple[object, str]]:
            return {
                (
                    c.name,
                    re.sub(
                        r"[\s()]", "", re.sub(r"::text(?:\[\])?", "", str(c.sqltext))
                    ),
                )
                for c in value.constraints
                if isinstance(c, CheckConstraint)
            }

        if checks(table) != checks(other):
            raise RuntimeError(
                f"CHECK constraints differ for {name}; baseline adoption refused."
            )
