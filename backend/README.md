# RepoAuditor Backend

Minimal Express scaffold. Implemented functionality is limited to `GET /health`; auth, repository, analysis, and verification modules are placeholders.

## Run locally

```bash
npm install
npm run dev
```

By default the server listens on port `4100`. Set `PORT` to use another port.

## Source layout

- `src/auth/` — authentication and authorization
- `src/config/` — application configuration
- `src/controllers/` — HTTP request handlers
- `src/middleware/` — request middleware
- `src/repositories/` — persistence adapters
- `src/routes/` — HTTP route definitions
- `src/services/` — application logic

The frontend does not call this scaffold yet.
