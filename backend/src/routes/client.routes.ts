import { Router } from "express";

import {
  clientController,
  clientUsersController,
  monitoredDirectoriesController,
  requireAuth,
} from "../config/dependencies";
import { requireAdmin, requireClientAccess } from "../middlewares/access.middleware";
import { requireSameOrigin } from "../middlewares/same-origin.middleware";

// Clientes, tokens de instalação e pastas. O administrador vê todos e cria
// clientes e usuários; o usuário de cliente só acessa o próprio cliente.
const clientRouter = Router();

clientRouter.use(requireAuth);
clientRouter.use("/:clientId", requireClientAccess);

clientRouter.get("/", (req, res) => {
  void clientController.findAll(req, res);
});

clientRouter.post("/", requireSameOrigin, requireAdmin, (req, res) => {
  void clientController.create(req, res);
});

// Usuários do cliente (login do cliente no dashboard).
clientRouter.get("/:clientId/users", requireAdmin, (req, res) => {
  void clientUsersController.list(req, res);
});

clientRouter.post("/:clientId/users", requireSameOrigin, requireAdmin, (req, res) => {
  void clientUsersController.create(req, res);
});

clientRouter.delete(
  "/:clientId/users/:userId",
  requireSameOrigin,
  requireAdmin,
  (req, res) => {
    void clientUsersController.remove(req, res);
  },
);

clientRouter.get("/:clientId/enrollment-tokens", (req, res) => {
  void clientController.findEnrollmentTokens(req, res);
});

clientRouter.post("/:clientId/enrollment-tokens", requireSameOrigin, (req, res) => {
  void clientController.createEnrollmentToken(req, res);
});

clientRouter.post(
  "/:clientId/enrollment-tokens/:tokenId/reveal",
  requireSameOrigin,
  (req, res) => {
    void clientController.revealEnrollmentToken(req, res);
  },
);

clientRouter.post(
  "/:clientId/enrollment-tokens/:tokenId/revoke",
  requireSameOrigin,
  (req, res) => {
    void clientController.revokeEnrollmentToken(req, res);
  },
);

// RF10: pastas monitoradas de todos os PCs do cliente sem lista própria.
clientRouter.get("/:clientId/monitored-directories", (req, res) => {
  void monitoredDirectoriesController.getClient(req, res);
});

clientRouter.put(
  "/:clientId/monitored-directories",
  requireSameOrigin,
  (req, res) => {
    void monitoredDirectoriesController.configureClient(req, res);
  },
);

export default clientRouter;
