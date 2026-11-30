import type { Request, Response } from "express";

import { logger } from "../config/logger";
import type { RecentMetric } from "../repositories/device-overview.repository";
import type { DeviceOverviewService } from "../services/device-overview.service";
import { scopeClientFilter } from "../utils/access-scope";
import { endpointListQuerySchema } from "../utils/validation/query.schema";

type WithCounters = Pick<RecentMetric, "netBytesSent" | "netBytesRecv">;

// BigInt não vai em JSON: os contadores de rede viram texto.
function serializeCounters<T extends WithCounters>(metric: T) {
  return {
    ...metric,
    netBytesSent: metric.netBytesSent?.toString() ?? null,
    netBytesRecv: metric.netBytesRecv?.toString() ?? null,
  };
}

export class DeviceController {
  constructor(private readonly service: Pick<DeviceOverviewService, "findAll">) {}

  // GET /api/v1/devices?clientId=3 (ou clientId=none)
  async findAll(req: Request, res: Response): Promise<void> {
    const query = endpointListQuerySchema.safeParse(req.query ?? {});

    if (!query.success) {
      res.status(400).json({
        message: "Invalid query parameters",
        errors: query.error.issues,
      });

      return;
    }

    try {
      const devices = await this.service.findAll(
        scopeClientFilter(req.user, query.data.clientId),
      );

      res.status(200).json({
        data: devices.map((device) => ({
          ...device,
          latestMetric: device.latestMetric ? serializeCounters(device.latestMetric) : null,
          recentMetrics: device.recentMetrics.map(serializeCounters),
        })),
      });
    } catch (error) {
      logger.error({ err: error }, "Failed to load devices overview");

      res.status(500).json({ message: "Internal server error" });
    }
  }
}
