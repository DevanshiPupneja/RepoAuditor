# Gateway

Browser-facing entry point: serves the EJS frontend, handles signup/login (Passport + Mongo sessions),
stores projects and reviews, and orchestrates the other services.

- Port: `7000`
- Env: `PORT`, `SECRET`, `ATLAS_URL`, `GROQ_MODEL`, `CODE_ANALYSIS_SERVICE_URL`, `SECURITY_SERVICE_URL`, `GITHUB_SERVICE_URL`
- Depends on `../backend` (models), `../libs` (HTTP client) and `../frontend` (views/assets)

```
gateway/
|-- server.js            Express app + routes
`-- src/
    |-- agents/orchestrator.js   runs a review (calls code-analysis + security services)
    `-- lib/                     diffAnalyzer, coverageEstimator, githubClient
```

Run locally: `npm install && npm start` (needs `backend` installed too).
Docker: built from the repo root, see `Dockerfile`.
