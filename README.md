# AI Multi-Agent Code Reviewer (Microservices)

Upload code, paste snippets or import a GitHub repository - AI agents review quality, bugs and
security, and generate unit tests. The project is split into a **gateway** plus three
independent **microservices**, each running in its own Docker container.

## Architecture

```
                        Browser
                           |
                           v
                  +-----------------+        +----------------+
                  |    gateway      |------->|  MongoDB Atlas |
                  |  :7000 (public) |        +----------------+
                  | EJS UI, auth,   |
                  | orchestrator    |
                  +--+-----+-----+--+
                     |     |     |        (internal Docker network)
          +----------+     |     +-----------+
          v                v                 v
 +-------------------+ +------------------+ +----------------+
 | code-analysis-    | | security-service | | github-service |
 | service  :7001    | |      :7002       | |     :7003      |
 | Groq AI review    | | secrets + deps   | | repo import    |
 +-------------------+ +------------------+ +----------------+
```

| Component | Port | Responsibility |
|-----------|------|----------------|
| gateway | 7000 (published) | UI, login/sessions, projects/reviews, calls the services |
| code-analysis-service | 7001 (internal) | Groq-powered quality / bug / security / test generation |
| security-service | 7002 (internal) | Hardcoded-secret detection + dependency CVE lookup (OSV.dev) |
| github-service | 7003 (internal) | Downloads files from a public GitHub repo |

## Folder structure

```
ai-code-reviewer/
|-- backend/                 shared data layer (Mongoose models, DB connect, seed)
|-- docs/                    architecture, API and Docker notes
|-- frontend/                EJS views + static assets (served by the gateway)
|-- gateway/                 entry point + orchestrator
|-- libs/                    shared helpers (service-to-service HTTP client)
|-- services/
|   |-- code-analysis-service/
|   |-- security-service/
|   `-- github-service/
|-- uploads/                 runtime uploads (git-ignored)
|-- .env.example
|-- .gitignore
|-- docker-compose.yml
`-- README.md
```

Every service contains: `src/`, `server.js`, `.env`, `.env.example`, `.gitignore`,
`.dockerignore`, `Dockerfile`, `package.json`, `package-lock.json`, `README.md`, `node_modules`.

## Run with Docker (recommended)

```bash
# 1. create the .env files (skip if they already exist)
for d in gateway backend services/*; do cp -n "$d/.env.example" "$d/.env"; done
# 2. fill in gateway/.env (ATLAS_URL, SECRET) and services/code-analysis-service/.env (GROQ_API_KEY)

# 3. build + start everything
docker compose up --build

# open http://localhost:7000
```

Useful commands: `docker compose ps`, `docker compose logs -f gateway`, `docker compose down`.

## Run without Docker (4 terminals)

```bash
cd services/code-analysis-service && npm install && npm start    # :7001
cd services/security-service      && npm install && npm start    # :7002
cd services/github-service        && npm install && npm start    # :7003
cd backend && npm install && cd ../gateway && npm install && npm start   # :7000
```

Seed demo data (optional): `cd backend && npm run seed`.

## More

- [docs/architecture.md](docs/architecture.md) - request flow and design decisions
- [docs/api.md](docs/api.md) - service endpoints
- [docs/docker.md](docs/docker.md) - how the Docker setup works + troubleshooting
- [docs/changes.md](docs/changes.md) - what was fixed during the restructure
