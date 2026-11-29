import { Router } from "express";

import {
  agentEnrollmentController,
  authenticateAgent,
  endpointController,
  monitoredDirectoriesController,
  requireAuth,
  requireEndpointAccess,
} from "../config/dependencies";
import { requireSameOrigin } from "../middlewares/same-origin.middleware";

const endpointRouter = Router();

endpointRouter.get("/", requireAuth, (req, res) => {
  void endpointController.findAll(req, res);
});

endpointRouter.post("/register", authenticateAgent, (req, res) => {
  void endpointController.register(req, res);
});

const ownEndpoint = requireEndpointAccess("params", "id");

endpointRouter.post("/:id/revoke", requireSameOrigin, requireAuth, ownEndpoint, (req, res) => {
  void agentEnrollmentController.revokeEndpoint(req, res);
});

// RF10: pastas monitoradas do PC, definidas pelo dashboard.
endpointRouter.get("/:id/monitored-directories", requireAuth, ownEndpoint, (req, res) => {
  void monitoredDirectoriesController.get(req, res);
});

endpointRouter.put(
  "/:id/monitored-directories",
  requireSameOrigin,
  requireAuth,
  ownEndpoint,
  (req, res) => {
    void monitoredDirectoriesController.configure(req, res);
  },
);

export default endpointRouter;
