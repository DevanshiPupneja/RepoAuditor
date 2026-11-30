# Backend (shared data layer)

Not a server. Exports one mongoose instance, `connectDB()` and all models
(`User, Project, Review, Rule, Comment, APIUsage, TestRun, Workspace`).

```js
const { connectDB, Review } = require("../backend");
```

Seed demo data: `npm install && npm run seed` (uses `backend/.env` -> `ATLAS_URL`).
