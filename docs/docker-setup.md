# DaLatTravel: Docker setup

## Requirements

Install Docker Desktop with Compose v2 on Windows 10/11 (WSL2 backend) or macOS, or Docker Engine and the Compose plugin on Fedora/Ubuntu. The host does not need Python, Node.js, or PostgreSQL. These instructions have been statically checked on Linux; Windows and macOS have not been exercised here.

## Configure and start

Copy `.env.example` to `.env`, set a unique database password and JWT secret (at least 32 random bytes). Hex secrets avoid URL escaping issues in `DATABASE_URL`; generate them with `openssl rand -hex 32` (or a password manager). For a new machine, change `POSTGRES_DB` and `POSTGRES_USER` to app-specific values. Do not change DB credentials on an existing named volume without a planned credential/database migration: the Postgres image applies initialization variables only to an empty data directory. Then run:

```sh
docker compose up -d --build
```

The same command works in PowerShell. The frontend is at `http://localhost:3000`, API at `http://localhost:8000`, and Swagger at `http://localhost:8000/docs`. Use `FRONTEND_HOST_PORT` and `BACKEND_HOST_PORT` to change host ports. PostgreSQL is internal on `db:5432`; optional local database access is bound to `127.0.0.1:5433` by default. Compose uses root `.env` for interpolation and service settings.

The `postgres_data` named volume persists database files across container rebuilds and restarts. Never use `docker compose down -v` if you need the data.

## Operations

```sh
docker compose ps
docker compose logs -f
docker compose logs -f backend
docker compose restart
docker compose up -d --build
```

Backup: `sh scripts/backup-db.sh` (PowerShell equivalent is `./scripts/backup-db.ps1`). Restore: `sh scripts/restore-db.sh backups/file.dump`. Restore refuses a target with user tables. Review the backup first and only run against an intentionally empty target. For migration from the Fedora database, follow `database-migration.md` and obtain an explicit operator confirmation after verifying an independent backup and empty target.

Alembic status is read-only by default. To apply revisions, explicitly opt in:

```sh
docker compose exec -e ALEMBIC_ALLOW_WRITE=1 backend alembic upgrade head
```

Review the revisions and backup the destination first. Do not run this against the existing Fedora or Docker database before schema/version review.

## Development

```sh
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

FastAPI reloads changes under `backend/app`; Vite HMR serves on the configured frontend host port. Development uses the same named DB volume; use a distinct `COMPOSE_PROJECT_NAME` in `.env` when isolation is needed.

## Integrations and secrets

Compose reads `.env` automatically for interpolation and service settings. `APIFY_API_TOKEN`, map/weather keys and URLs, and storage settings are optional integrations. Keep secrets in ignored environment files or a secrets manager; never commit them or put them in frontend `VITE_*` variables.

To move to another machine: create a verified backup, transfer it securely, copy `.env.example` to `.env` and set fresh credentials, start the stack, confirm the target has no user tables, then restore the dump. Keep the source backup unchanged.
