import { Router } from "express";

import {
  authenticateAgent,
  fileEventController,
  requireAuth,
  requireEndpointAccess,
} from "../config/dependencies";

const fileEventRouter = Router();

fileEventRouter.get("/", requireAuth, requireEndpointAccess("query", "endpointId"), (req, res) => {
  void fileEventController.findRecent(req, res);
});

fileEventRouter.post("/", authenticateAgent, (req, res) => {
  void fileEventController.create(req, res);
});

export default fileEventRouter;