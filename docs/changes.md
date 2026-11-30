# What was fixed in the restructure

## Structure
- Moved to the WorkLens-style layout: `backend/ docs/ frontend/ gateway/ libs/ services/`.
- Removed empty root folders (`init/ models/ public/ views/`) and the root `package.json` / `node_modules`
  (each part now has its own).
- Removed duplicated code: old copies of `diffAnalyzer`, `coverageEstimator`, `orchestrator`,
  `exporter`, `githubFetcher`, `secretsDetector`, `dependencyScanner` inside `code-analysis-service`
  (the services only keep what they actually use).
- Removed `gateway-inspection.txt` and `migration-inspection.txt`.
- `server.js` is at the root of every service and its modules are in `src/` (same as WorkLens).

## Code
- Gateway uses `connectDB()` from `backend/` so models and the DB connection share one mongoose instance.
- Added `libs/serviceClient.js`; the orchestrator and GitHub client no longer duplicate fetch/timeout code.
- All services read `PORT` from the environment (github-service had it hardcoded; code-analysis used a custom name).
- Services no longer load `../../../.env` (path does not exist inside a container).
- Added `GET /health` to the gateway; health responses are consistent across services.
- Removed BOM characters and Windows line endings from source files; removed an empty leftover block in the gateway.

## Docker
- Dockerfile + `.dockerignore` for every deployable part, `docker-compose.yml` with an internal network,
  health checks, a volume for uploads and service-name URLs.

## Security
- The old root `.env` (real keys) is gone; every folder now has `.env` (git-ignored) and `.env.example`.
- **Rotate** the Groq key, Atlas password and session secret if the old zip was ever shared.
