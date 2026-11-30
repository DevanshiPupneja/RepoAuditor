# GitHub Service

Downloads source files from a public GitHub repository.

- Port: `7003`
- Env: `PORT`
- Endpoints: `GET /health`, `POST /api/import` `{ "url": "https://github.com/owner/repo" }`

Run: `npm install && npm start` - Docker: `docker build -t github-service .`
