import { Router } from "express";

import {
  agentUpdateController,
  authenticateAgent,
  requireAuth,
} from "../config/dependencies";

const agentUpdateRouter = Router();

agentUpdateRouter.get("/", authenticateAgent, (req, res) => {
  void agentUpdateController.available(req, res);
});

// Mesma versão para o dashboard montar o instalador do cliente (URL e SHA-256
// da release oficial). Só com login.
export const agentInstallerRouter = Router();

agentInstallerRouter.get("/", requireAuth, (req, res) => {
  void agentUpdateController.available(req, res);
});

export default agentUpdateRouter;
