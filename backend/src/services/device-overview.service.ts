import type { RecentMetric, DeviceOverviewRepository } from "../repositories/device-overview.repository";
import type { ClientFilter } from "../utils/validation/query.schema";
import type { EndpointHealth, EndpointHealthService } from "./endpoint-health.service";
import type { EndpointService } from "./endpoint.service";

// Página Dispositivos: as barras mostram os últimos 5 minutos (o agente
// coleta a cada 60 s, então são até 5 coletas por PC).
export const RECENT_WINDOW_MS = 5 * 60 * 1000;

export interface DeviceOverview {
  endpointId: number;
  hostname: string;
  ipAddress: string;
  osName: string | null;
  osVersion: string | null;
  agentVersion: string | null;
  client: { id: number; name: string } | null;
  createdAt: Date | null;
  lastSeenAt: Date | null;
  status: EndpointHealth["status"];
  activeAlerts: number;
  latestMetric: EndpointHealth["latestMetric"];
  recentMetrics: RecentMetric[];
}

export class DeviceOverviewService {
  constructor(
    private readonly endpointService: Pick<EndpointService, "findAll">,
    private readonly healthService: Pick<EndpointHealthService, "findAll">,
    private readonly repository: DeviceOverviewRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async findAll(clientId?: ClientFilter): Promise<DeviceOverview[]> {
    const [endpoints, health] = await Promise.all([
      this.endpointService.findAll(clientId),
      this.healthService.findAll(clientId),
    ]);

    const since = new Date(this.now().getTime() - RECENT_WINDOW_MS);
    const metrics = await this.repository.findMetricsSince(
      endpoints.map((endpoint) => endpoint.id),
      since,
    );

    const healthById = new Map(health.map((item) => [item.endpointId, item]));
    const metricsById = new Map<number, RecentMetric[]>();

    for (const metric of metrics) {
      const list = metricsById.get(metric.endpointId) ?? [];
      list.push(metric);
      metricsById.set(metric.endpointId, list);
    }

    return endpoints.map((endpoint) => {
      const endpointHealth = healthById.get(endpoint.id);

      return {
        endpointId: endpoint.id,
        hostname: endpoint.hostname,
        ipAddress: endpoint.ipAddress,
        osName: endpoint.osName ?? null,
        osVersion: endpoint.osVersion ?? null,
        agentVersion: endpoint.agentVersion ?? null,
        client: endpoint.client ?? null,
        createdAt: endpoint.createdAt ?? null,
        lastSeenAt: endpoint.lastSeenAt ?? null,
        status: endpointHealth?.status ?? "OFFLINE",
        activeAlerts: endpointHealth?.activeAlerts ?? 0,
        latestMetric: endpointHealth?.latestMetric ?? null,
        recentMetrics: metricsById.get(endpoint.id) ?? [],
      };
    });
  }
}
