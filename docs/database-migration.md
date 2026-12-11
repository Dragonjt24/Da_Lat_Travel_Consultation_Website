# Database initialization, backup, and migration

## Fresh machine

Compose initializes an empty PostgreSQL 16 database using `.env`. Initialize schema from Alembic revisions after reviewing them:

```sh
docker compose exec -e ALEMBIC_ALLOW_WRITE=1 backend alembic upgrade head
```

Do not use `create_all`; Alembic owns schema history. No real account data is seeded. Add a separate reviewed sample-data script only when sample data is needed.

## Back up and verify

`sh scripts/backup-db.sh` creates a custom-format dump under ignored `backups/` and checks the archive list. Keep an additional copy outside this machine. For PowerShell use `./scripts/backup-db.ps1`. Before moving the Fedora database, use `pg_dump -Fc` from an authorized PostgreSQL client against `127.0.0.1:5432`, verify with `pg_restore --list`, and preserve that source unchanged.

## Restore safety

The supplied restore script checks archive readability and refuses if the destination contains any user tables. It does not drop, clean, or create databases. Restore writes data, so confirm the destination is empty and backup is valid before running. Current Docker state could not be inspected from this workspace because access to `/var/run/docker.sock` was denied; therefore no destination emptiness or restore was assumed.

The Fedora source is a separate machine/database from the Compose target. Do not blindly copy its data into a potentially existing Docker volume. First obtain Docker daemon access, inspect Compose containers and volumes, query target user tables, take and verify a target backup if non-empty, and only then request explicit confirmation before importing source data.

## Existing installation migrations

`backend/alembic/env.py` defaults online runs to a read-only transaction. Read current revision and schema first. Validate that every revision is compatible with the live database; then make an external backup and deliberately set `ALEMBIC_ALLOW_WRITE=1` for the upgrade. Never reset `alembic_version` to force a migration.
