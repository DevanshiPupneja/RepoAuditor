# RepoAuditor

RepoAuditor is a repository-auditing product prototype. The frontend demonstrates repository management, issue review, suggested fixes, and verification history with shared sample data. The Express backend scaffold lives in the workspace-level `backend/` folder and is not connected to the frontend.

## Run the frontend

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other useful commands:

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

## Demo functionality

- Browse the dashboard, repositories, findings, and simulated fix history.
- Add sample repositories and search/filter repository and issue lists.
- Run simulated repository scans and fix verification.
- Update profile and notification preferences.
- Changes are stored in browser `localStorage`.

All repository, issue, scan, and verification information is sample data. The app does not connect to GitHub, scan source code, execute suggested fixes, or call a backend service.

## Backend scaffold

The backend is a minimal Express server with a health route. From the workspace root, run:

```bash
cd backend
npm install
npm run dev
```

The server listens on port `4100` by default; set `PORT` to change it. It does not provide repository, analysis, or verification APIs yet, and the frontend currently makes no requests to it.
