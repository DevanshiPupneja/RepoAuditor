# Architecture

## Request flow (new review)

1. User submits files / snippets / GitHub URL to the **gateway** (`POST /project`).
2. For a GitHub URL the gateway calls **github-service** `POST /api/import` and stores the files.
3. The gateway creates a `Review` document and starts `runReview()` in the background.
4. `runReview()` (gateway/src/agents/orchestrator.js) calls, in parallel:
   - **code-analysis-service** `POST /api/analyze` - one Groq call per chunk, returns scores + findings + generated tests
   - **security-service** `POST /api/scan` - secrets + vulnerable dependencies
5. The gateway merges both results, computes the overall score and saves everything to MongoDB.
6. The browser page `/review/:id` shows the progress/results.

## Design decisions

- **Only the gateway touches MongoDB.** The three services are stateless and only receive/return JSON.
- **`backend/` is a library**, not a server: it exports one mongoose instance, all models and `connectDB()`.
  The gateway is the only consumer, which avoids the "two mongoose copies" problem.
- **`libs/`** holds code with no dependencies that can be shared (HTTP client for service calls).
- **Config only through environment variables** (`PORT`, `*_SERVICE_URL`, ...). In Docker the URLs use
  the container names (`http://security-service:7002`), locally they use `localhost`.
- **Internal services are not published** to the host; only the gateway port 7000 is.

## Possible next steps

- Rate limiting + request IDs in the gateway
- Queue (e.g. BullMQ/Redis) instead of fire-and-forget `runReview()`
- Move the frontend to its own container (Nginx) and keep the gateway API-only
- CI pipeline that builds and pushes the images
