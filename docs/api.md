# Service APIs

All services answer `GET /health`.

## code-analysis-service (:7001)

`POST /api/analyze`

```json
{ "files": [{ "filename": "app.js", "content": "...", "language": "js" }], "model": "optional" }
```
Limits: 1-500 files, 8 MB total. Returns `{ success, result, usage, metadata }`.
Errors: 400 (bad body), 413 (too large), 502 (AI failed), 503 (`GROQ_API_KEY` missing).

## security-service (:7002)

`POST /api/scan`

```json
{ "files": [{ "filename": "app.js", "content": "..." }] }
```
Returns `{ success, results: { secrets, vulnerabilities }, summary }`.

## github-service (:7003)

`POST /api/import`

```json
{ "url": "https://github.com/owner/repo" }
```
Returns `{ success, files, metadata }`.

## gateway (:7000)

Browser-facing routes (EJS): `/`, `/signup`, `/login`, `/dashboard`, `/project/new`,
`/project/:id`, `/review/:id`, `/reviews`, `/samples`. Health: `GET /health`.
