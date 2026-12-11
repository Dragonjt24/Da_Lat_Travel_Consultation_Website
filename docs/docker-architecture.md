# Docker architecture

```mermaid
flowchart LR
  B[Browser] -->|localhost:3000| N[Nginx + React static assets]
  N -->|/api/*, Docker network| A[FastAPI :8000]
  A -->|db:5432, Docker network| P[(PostgreSQL 16)]
  P --> V[(postgres_data named volume)]
```

Compose creates the isolated `dalattravel_network` bridge (project-name configurable). Host ports bind to loopback: Nginx `3000:80`, FastAPI `8000:8000`, PostgreSQL optional `5433:5432`. Internal service DNS is `backend` and `db`. PostgreSQL data is stored in named volume `dalattravel_postgres_data`. Root `.env` is the standard Compose interpolation and service configuration file. Credentials remain server-side.

Production-like default builds Vite assets and serves them through Nginx. `/api/` is proxied to FastAPI; legacy API routes are proxied as well. The development override replaces the frontend service with Vite and mounts source for HMR.
