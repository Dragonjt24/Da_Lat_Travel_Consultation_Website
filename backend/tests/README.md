# ORM verification — phase 4.4

Run from `backend` with SQLAlchemy and psycopg installed:

```bash
python -m unittest discover -s tests -v
```

Integration tests require `ORM_TEST_DATABASE_URL` to be set explicitly to the
intended PostgreSQL database. Keep credentials in your local environment, not Git.
Without this variable, the two integration tests are explicitly skipped.
Connections set `READ ONLY` before inspecting schema or querying application tables;
tests never create tables, insert fixtures, flush changes, or commit.

The current workspace virtualenv links Python 3.15 while packages reside under
`lib/python3.14/site-packages`. Until the environment is rebuilt with a compatible
Python version, the command used from the repository root was:

```bash
PYTHONPATH=backend:backend/.venv/lib/python3.14/site-packages \
PSYCOPG_IMPL=python python3 -m unittest discover -s backend/tests -v
```

## Findings

PostgreSQL contains exactly the 17 requested public tables. No project SQL file
was found; mappings were based on a read-only schema dump and checked against
live reflection. No migration baseline or DDL was applied. The environment's
production/development designation has not been independently established.

The schema uses UUID keys, timestamptz, native time/date, numeric, and JSONB.
Statuses are VARCHAR with CHECK constraints, not PostgreSQL enums.
`location.supplier_id` is nullable; `name` is varchar(200), `phone` varchar(30),
and the timestamp is named `updated_at`, not `update_at`.
Account profiles (tourist, administrator, supplier) each have a unique account FK.
Tourists can have multiple preferences; no uniqueness constraint restricts them.

Association objects AccountRole and LocationTypeMapping own association writes.
Convenience collections Account.roles/Role.accounts and Location.types/
LocationType.locations are view-only to avoid conflicting persistence paths.
Database ON DELETE actions are retained with passive parent deletion handling.
Models contain no business logic, no automatic updated_at behavior beyond the
existing database default, and no schema reflection at application startup.
Compatibility modules re-export canonical classes from entities.py; all mappings
share one DeclarativeBase and use forward relationship annotations.

## Known issues outside 4.4

- Public location router filters APPROVED, but schema permits ACTIVE, INACTIVE,
  PENDING, HIDDEN. Public DTO still assumes strings for UUID/time/datetime and a
  required supplier; it needs alignment in the schemas/API stages. ORM query tests
  do not assert API response serialization.
- PostgreSQL reported collation version 2.43 versus system 2.44. No repair was run.
- Tests execute SELECT and relationship joins even for empty tables. They verify
  transient bidirectional links without writing data, not insert/delete behavior.
- Application dependencies and virtualenv require a separate environment repair.
