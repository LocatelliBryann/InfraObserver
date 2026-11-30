import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "../../src/services/apiClient";
import {
  getDevices,
  networkRate,
  toPercent,
  type RecentMetric,
} from "../../src/services/devicesService";
import { getRetentionStatus, removedTotal } from "../../src/services/retentionService";

vi.mock("../../src/services/apiClient", () => ({
  apiClient: { get: vi.fn() },
}));

const sample = (seconds: number, sent: string | null, recv: string | null): RecentMetric => ({
  endpointId: 1,
  cpuPercent: 10,
  memoryUsed: 1,
  memoryTotal: 2,
  diskUsed: 1,
  diskTotal: 4,
  netBytesSent: sent,
  netBytesRecv: recv,
  collectedAt: new Date(Date.UTC(2026, 10, 29, 12, 0, seconds)).toISOString(),
});

describe("devicesService", () => {
  afterEach(() => vi.clearAllMocks());

  it("busca os dispositivos com o filtro de cliente", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [{ endpointId: 1 }] });

    expect(await getDevices()).toEqual([{ endpointId: 1 }]);
    expect(apiClient.get).toHaveBeenLastCalledWith("/api/v1/devices");

    await getDevices(3);
    expect(apiClient.get).toHaveBeenLastCalledWith("/api/v1/devices?clientId=3");
  });

  it("calcula o percentual de uso", () => {
    expect(toPercent(1, 4)).toBe(25);
    expect(toPercent(null, 4)).toBeNull();
    expect(toPercent(1, 0)).toBeNull();
  });

  it("calcula a taxa de rede pelas duas últimas coletas", () => {
    expect(networkRate([sample(0, "1000", "5000"), sample(10, "3000", "15000")])).toEqual({
      sentPerSecond: 200,
      recvPerSecond: 1000,
    });
  });

  it("não calcula a taxa sem duas coletas, sem contador ou com contador zerado", () => {
    expect(networkRate([sample(0, "1", "1")])).toBeNull();
    expect(networkRate([sample(0, null, "1"), sample(10, "2", "2")])).toBeNull();
    expect(networkRate([sample(0, "9000", "9000"), sample(10, "10", "10")])).toBeNull();
    expect(networkRate([sample(10, "1", "1"), sample(10, "2", "2")])).toBeNull();
  });
});

describe("retentionService", () => {
  it("busca o status da retenção e soma os registros removidos", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ enabled: true });

    expect(await getRetentionStatus()).toEqual({ enabled: true });
    expect(apiClient.get).toHaveBeenCalledWith("/api/v1/system/retention");
    expect(removedTotal({ ranAt: "", cutoff: "", metrics: 10, fileEvents: 3, alerts: 1 })).toBe(14);
    expect(removedTotal({ ranAt: "", cutoff: "" })).toBeNull();
    expect(removedTotal(null)).toBeNull();
  });
});
