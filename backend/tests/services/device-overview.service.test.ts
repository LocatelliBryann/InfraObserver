import { describe, expect, it, vi } from "vitest";

import {
  DeviceOverviewService,
  RECENT_WINDOW_MS,
} from "../../src/services/device-overview.service";

const now = new Date("2026-11-29T12:00:00.000Z");

const endpoint = (id: number, hostname: string) => ({
  id,
  agentId: `agent-${id}`,
  hostname,
  ipAddress: `10.0.0.${id}`,
  osName: "Windows",
  osVersion: "11",
  agentVersion: "1.12.0",
  status: "ONLINE",
  lastSeenAt: now,
  createdAt: new Date("2026-11-01T12:00:00.000Z"),
  clientId: 3,
  credentialIssuedAt: null,
  credentialRevokedAt: null,
  client: { id: 3, name: "Banca" },
});

const metric = (endpointId: number, minutesAgo: number, cpuPercent: number) => ({
  endpointId,
  cpuPercent,
  memoryUsed: 4,
  memoryTotal: 8,
  diskUsed: 100,
  diskTotal: 200,
  netBytesSent: BigInt(1000),
  netBytesRecv: BigInt(2000),
  collectedAt: new Date(now.getTime() - minutesAgo * 60_000),
});

describe("DeviceOverviewService", () => {
  it("junta os dados do PC, o status e as coletas dos últimos 5 minutos", async () => {
    const latest = metric(1, 0, 30);
    const endpointService = {
      findAll: vi.fn().mockResolvedValue([endpoint(1, "PC-A"), endpoint(2, "PC-B")]),
    };
    const healthService = {
      findAll: vi.fn().mockResolvedValue([
        { endpointId: 1, hostname: "PC-A", status: "ALERT", activeAlerts: 2, isOnline: true, isStale: false, latestMetric: latest },
      ]),
    };
    const repository = {
      findMetricsSince: vi.fn().mockResolvedValue([metric(1, 2, 20), latest]),
    };
    const service = new DeviceOverviewService(endpointService, healthService, repository, () => now);

    const devices = await service.findAll(3);

    expect(endpointService.findAll).toHaveBeenCalledWith(3);
    expect(healthService.findAll).toHaveBeenCalledWith(3);
    expect(repository.findMetricsSince).toHaveBeenCalledWith(
      [1, 2],
      new Date(now.getTime() - RECENT_WINDOW_MS),
    );
    expect(devices[0]).toMatchObject({
      endpointId: 1,
      hostname: "PC-A",
      ipAddress: "10.0.0.1",
      agentVersion: "1.12.0",
      client: { id: 3, name: "Banca" },
      status: "ALERT",
      activeAlerts: 2,
      latestMetric: latest,
    });
    expect(devices[0].recentMetrics.map((item) => item.cpuPercent)).toEqual([20, 30]);
    // PC sem status nem coletas recentes aparece como offline.
    expect(devices[1]).toMatchObject({
      endpointId: 2,
      status: "OFFLINE",
      activeAlerts: 0,
      latestMetric: null,
      recentMetrics: [],
    });
  });

  it("preenche nulos quando o PC não tem os dados", async () => {
    const bare = { ...endpoint(5, "PC-NOVO"), osName: undefined, createdAt: undefined, lastSeenAt: undefined, client: undefined };
    const service = new DeviceOverviewService(
      { findAll: vi.fn().mockResolvedValue([bare]) },
      { findAll: vi.fn().mockResolvedValue([]) },
      { findMetricsSince: vi.fn().mockResolvedValue([]) },
    );

    const [device] = await service.findAll();

    expect(device).toMatchObject({ osName: null, createdAt: null, lastSeenAt: null, client: null });
  });
});
