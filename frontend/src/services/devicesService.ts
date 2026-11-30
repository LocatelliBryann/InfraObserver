import { apiClient } from "./apiClient";
import { withClientFilter, type ClientFilter } from "./clientFilter";
import type { EndpointStatus } from "./endpointHealthService";
import type { Metric } from "./metricsService";

// Uma coleta dos últimos 5 minutos (os contadores de rede chegam como texto).
export interface RecentMetric {
  endpointId: number;
  cpuPercent: number | null;
  memoryUsed: number | null;
  memoryTotal: number | null;
  diskUsed: number | null;
  diskTotal: number | null;
  netBytesSent: string | null;
  netBytesRecv: string | null;
  collectedAt: string;
}

// Card da página Dispositivos.
export interface Device {
  endpointId: number;
  hostname: string;
  ipAddress: string;
  osName: string | null;
  osVersion: string | null;
  agentVersion: string | null;
  client: { id: number; name: string } | null;
  createdAt: string | null;
  lastSeenAt: string | null;
  status: EndpointStatus;
  activeAlerts: number;
  latestMetric: Metric | null;
  recentMetrics: RecentMetric[];
}

export async function getDevices(clientFilter?: ClientFilter): Promise<Device[]> {
  const response = await apiClient.get<{ data: Device[] }>(
    withClientFilter("/api/v1/devices", clientFilter),
  );

  return response.data;
}

export function toPercent(used: number | null, total: number | null): number | null {
  if (used === null || total === null || total <= 0) {
    return null;
  }

  return (used / total) * 100;
}

export interface NetworkRate {
  sentPerSecond: number;
  recvPerSecond: number;
}

// O agente manda os contadores acumulados da placa de rede: a taxa é a
// diferença entre as duas últimas coletas dividida pelo tempo entre elas.
// Sem duas coletas, ou com o contador zerado (PC reiniciou), não há taxa.
export function networkRate(metrics: RecentMetric[]): NetworkRate | null {
  if (metrics.length < 2) {
    return null;
  }

  const previous = metrics[metrics.length - 2];
  const latest = metrics[metrics.length - 1];
  const seconds =
    (new Date(latest.collectedAt).getTime() - new Date(previous.collectedAt).getTime()) / 1000;

  const delta = (a: string | null, b: string | null) =>
    a === null || b === null ? null : Number(b) - Number(a);

  const sent = delta(previous.netBytesSent, latest.netBytesSent);
  const recv = delta(previous.netBytesRecv, latest.netBytesRecv);

  if (!(seconds > 0) || sent === null || recv === null || sent < 0 || recv < 0) {
    return null;
  }

  return { sentPerSecond: sent / seconds, recvPerSecond: recv / seconds };
}
