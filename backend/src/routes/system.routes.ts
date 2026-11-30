import { Router } from "express";

import { requireAuth, systemController } from "../config/dependencies";

const systemRouter = Router();

systemRouter.get("/retention", requireAuth, (req, res) => {
  void systemController.retention(req, res);
});

export default systemRouter;
