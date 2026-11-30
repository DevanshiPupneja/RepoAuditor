# Docker setup

## Images

| Image | Build context | Dockerfile |
|-------|---------------|------------|
| gateway | repository root | `gateway/Dockerfile` (+ `gateway/Dockerfile.dockerignore`) |
| code-analysis-service | `services/code-analysis-service` | its own `Dockerfile` |
| security-service | `services/security-service` | its own `Dockerfile` |
| github-service | `services/github-service` | its own `Dockerfile` |

The gateway needs `backend/`, `libs/` and `frontend/`, so its build context is the repo root.

All images: `node:20-alpine`, `npm ci --omit=dev`, run as the non-root `node` user, with a
`HEALTHCHECK` on `/health`. `docker-compose.yml` starts the gateway only after the three services are healthy.

## Environment

Each container reads its own `.env` via `env_file`. Compose then overrides `PORT` and the
`*_SERVICE_URL` values so the gateway reaches the others by container name.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Gateway exits with "MongoDB connection error" | Check `ATLAS_URL`; in Atlas > Network Access allow your IP |
| `service_healthy` never reached | `docker compose logs <service>`; check its `.env` |
| `env file ... not found` | Create the `.env` files: `cp .env.example .env` in each folder |
| Changed code but nothing changes | `docker compose up --build` |
| Uploaded files disappear | They live in the `uploads` volume; `docker compose down -v` deletes it |
