import type { Request, Response } from "express";

import { logger } from "../config/logger";
import type { RetentionService } from "../services/retention.service";
import { isAdmin } from "../utils/access-scope";

export class SystemController {
  constructor(private readonly retentionService: Pick<RetentionService, "status">) {}

  // GET /api/v1/system/retention: período de retenção e a última limpeza.
  async retention(req: Request, res: Response): Promise<void> {
    try {
      const status = await this.retentionService.status();
      const lastRun = status.lastRun;

      res.status(200).json({
        ...status,
        // Os totais apagados somam todos os clientes: só o administrador vê.
        lastRun:
          lastRun && !isAdmin(req.user)
            ? { ranAt: lastRun.ranAt, cutoff: lastRun.cutoff }
            : lastRun,
      });
    } catch (error) {
      logger.error({ err: error }, "Failed to load retention status");

      res.status(500).json({ message: "Internal server error" });
    }
  }
}
