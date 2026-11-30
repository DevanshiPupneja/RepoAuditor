# Security Service

Detects hardcoded secrets / keys and checks dependency vulnerabilities via OSV.dev.

- Port: `7002`
- Env: `PORT`
- Endpoints: `GET /health`, `POST /api/scan` `{ "files": [{ "filename", "content" }] }`

Run: `npm install && npm start` - Docker: `docker build -t security-service .`
