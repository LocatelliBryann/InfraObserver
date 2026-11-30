import { prisma } from "../database/prisma";

export interface RecentMetric {
  endpointId: number;
  cpuPercent: number | null;
  memoryUsed: number | null;
  memoryTotal: number | null;
  diskUsed: number | null;
  diskTotal: number | null;
  netBytesSent: bigint | null;
  netBytesRecv: bigint | null;
  collectedAt: Date;
}

export interface DeviceOverviewRepository {
  // Métricas dos PCs informados desde a data, da mais antiga para a mais nova.
  findMetricsSince(endpointIds: number[], since: Date): Promise<RecentMetric[]>;
}

export class PrismaDeviceOverviewRepository implements DeviceOverviewRepository {
  async findMetricsSince(endpointIds: number[], since: Date): Promise<RecentMetric[]> {
    if (endpointIds.length === 0) {
      return [];
    }

    // Uma consulta só para todos os PCs (usa os índices de endpointId e collectedAt).
    return prisma.metric.findMany({
      where: {
        endpointId: { in: endpointIds },
        collectedAt: { gte: since },
      },
      select: {
        endpointId: true,
        cpuPercent: true,
        memoryUsed: true,
        memoryTotal: true,
        diskUsed: true,
        diskTotal: true,
        netBytesSent: true,
        netBytesRecv: true,
        collectedAt: true,
      },
      orderBy: { collectedAt: "asc" },
    });
  }
}
