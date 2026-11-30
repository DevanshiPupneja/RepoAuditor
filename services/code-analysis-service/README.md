# Code Analysis Service

Runs the Groq-powered review (quality, bugs, security, test generation).

- Port: `7001`
- Env: `PORT`, `GROQ_API_KEY`, `GROQ_MODEL`
- Endpoints: `GET /health`, `POST /api/analyze`

```
server.js
src/agents/  unifiedAgent.js, groqClient.js, contextBuilder.js, parseJson.js
```

Run: `npm install && npm start` - Docker: `docker build -t code-analysis-service .`
