import { Router } from "express";

const router = Router();

router.get("/", (_request, response) => {
  response.json({ service: "RepoAuditor API", status: "ok" });
});

export default router;
