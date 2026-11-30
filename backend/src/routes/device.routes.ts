import { Router } from "express";

import { deviceController, requireAuth } from "../config/dependencies";

const deviceRouter = Router();

deviceRouter.get("/", requireAuth, (req, res) => {
  void deviceController.findAll(req, res);
});

export default deviceRouter;
