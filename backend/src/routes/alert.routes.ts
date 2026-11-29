import { Router } from "express";

import {
  alertController,
  requireAuth,
  requireEndpointAccess,
} from "../config/dependencies";

const alertRouter = Router();

alertRouter.get("/", requireAuth, requireEndpointAccess("query", "endpointId"), (req, res) => {
  void alertController.findAll(req, res);
});

export default alertRouter;