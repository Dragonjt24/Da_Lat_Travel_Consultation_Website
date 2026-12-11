# Docker troubleshooting

- **Compose cannot reach daemon:** start Docker Desktop / Docker Engine and check `docker info`; on Linux verify membership/permissions for the Docker socket.
- **Host port already in use:** change `FRONTEND_HOST_PORT`, `BACKEND_HOST_PORT`, or `POSTGRES_HOST_PORT` in `.env`, then recreate with `docker compose up -d`.
- **Backend cannot connect to PostgreSQL:** check `docker compose ps` and `docker compose logs db backend`. The internal hostname is `db`, port `5432`; do not use localhost from a container.
- **Frontend API errors:** inspect Nginx and backend logs. Browser requests use relative `/api/...`; Vite development proxies through the `backend` service.
- **JWT startup/authentication errors:** set a random, non-placeholder `JWT_SECRET_KEY` in `.env`.
- **Unexpected schema or migration failure:** stop before retrying writes; inspect current Alembic revision and take a verified backup. Do not delete the named volume or run `down -v`.
- **Rebuild after source changes:** `docker compose up -d --build`; this preserves the DB volume.
- **Logs and health:** `docker compose ps`, `docker compose logs -f`, `docker inspect` the relevant container health status.

If services are stopped, `docker compose down` removes containers/network but keeps the named volume. Do not run volume prune or `docker compose down -v` when data must persist.
