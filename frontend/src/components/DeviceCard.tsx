import { ArrowDown, ArrowUp, Monitor } from "lucide-react";

import {
  formatBytes,
  USAGE_THRESHOLDS,
  usageLevel,
} from "./EndpointResourceSummary";
import type { EndpointStatus } from "../services/endpointHealthService";
import {
  networkRate,
  toPercent,
  type Device,
  type RecentMetric,
} from "../services/devicesService";

// O agente coleta a cada 60 s: 5 colunas = últimos 5 minutos.
export const RECENT_SLOTS = 5;

const STATUS_STYLES: Record<EndpointStatus, { label: string; badge: string; dot: string }> = {
  ONLINE: { label: "Online", badge: "bg-emerald-500/10 text-emerald-400", dot: "bg-emerald-400" },
  ALERT: { label: "Alerta", badge: "bg-amber-500/10 text-amber-400", dot: "bg-amber-400" },
  OFFLINE: { label: "Offline", badge: "bg-rose-500/10 text-rose-400", dot: "bg-rose-500" },
};

const LEVEL_COLORS = {
  ok: "bg-emerald-500",
  warning: "bg-amber-400",
  critical: "bg-rose-500",
} as const;

type Resource = "cpu" | "memory" | "disk";

const RESOURCES: Array<{ key: Resource; label: string; read: (metric: RecentMetric) => number | null }> = [
  { key: "cpu", label: "CPU", read: (metric) => metric.cpuPercent },
  { key: "memory", label: "Memória", read: (metric) => toPercent(metric.memoryUsed, metric.memoryTotal) },
  { key: "disk", label: "Disco", read: (metric) => toPercent(metric.diskUsed, metric.diskTotal) },
];

export function describeLastSeen(lastSeenAt: string | null, now: number = Date.now()): string {
  if (!lastSeenAt) {
    return "Nunca enviou dados";
  }

  const seconds = Math.max(0, Math.round((now - new Date(lastSeenAt).getTime()) / 1000));

  if (seconds < 60) {
    return `Visto há ${seconds} s`;
  }

  const minutes = Math.round(seconds / 60);

  if (minutes < 60) {
    return `Visto há ${minutes} min`;
  }

  const hours = Math.round(minutes / 60);

  return hours < 48 ? `Visto há ${hours} h` : `Visto em ${new Date(lastSeenAt).toLocaleDateString("pt-BR")}`;
}

function formatRate(bytesPerSecond: number): string {
  return `${formatBytes(bytesPerSecond)}/s`;
}

function describeSystem(device: Device): string {
  return [
    device.ipAddress,
    [device.osName, device.osVersion].filter(Boolean).join(" ") || undefined,
    device.agentVersion ? `Agente ${device.agentVersion}` : undefined,
  ]
    .filter(Boolean)
    .join(" · ");
}

interface ResourceRowProps {
  label: string;
  resource: Resource;
  samples: Array<number | null>;
}

// Valor atual e uma coluna por minuto, colorida pelos mesmos limites dos alertas.
function ResourceRow({ label, resource, samples }: ResourceRowProps) {
  const current = [...samples].reverse().find((value) => value !== null) ?? null;
  const slots = [...Array(Math.max(0, RECENT_SLOTS - samples.length)).fill(null), ...samples].slice(-RECENT_SLOTS);

  return (
    <div className="grid grid-cols-[4.5rem_3.5rem_1fr] items-center gap-2">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-right text-sm font-semibold tabular-nums text-slate-100">
        {current === null ? "—" : `${Math.round(current)}%`}
      </span>
      <div
        className="flex h-7 items-end gap-1.5"
        role="img"
        aria-label={`${label} nos últimos 5 minutos: ${
          samples.filter((value) => value !== null).map((value) => `${Math.round(value as number)}%`).join(", ") || "sem coletas"
        }`}
      >
        {slots.map((value, index) => (
          <span
            key={index}
            className="flex h-full min-w-0 flex-1 items-end overflow-hidden rounded-sm bg-slate-800"
          >
            {value !== null && (
              <span
                className={`w-full ${LEVEL_COLORS[usageLevel(value, USAGE_THRESHOLDS[resource])]}`}
                style={{ height: `${Math.max(8, Math.min(100, value))}%` }}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DeviceCard({ device }: { device: Device }) {
  const style = STATUS_STYLES[device.status];
  const rate = networkRate(device.recentMetrics);
  const recent = device.recentMetrics.slice(-RECENT_SLOTS);

  return (
    <article
      aria-label={`Dispositivo ${device.hostname}`}
      className="flex min-w-0 flex-col rounded-2xl border border-slate-800 bg-slate-900 p-5"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="relative mt-0.5 shrink-0 text-slate-400">
            <Monitor size={22} aria-hidden="true" />
            <span
              aria-hidden="true"
              className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-slate-900 ${style.dot}`}
            />
          </span>

          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-100">{device.hostname}</h3>
            <p className="truncate text-xs text-slate-500">{device.client?.name ?? "Sem cliente"}</p>
          </div>
        </div>

        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${style.badge}`}>
          {style.label}
          {device.activeAlerts > 0 && ` · ${device.activeAlerts}`}
        </span>
      </header>

      <p className="mt-3 truncate text-xs text-slate-400" title={describeSystem(device)}>
        {describeSystem(device)}
      </p>

      <div className="mt-4 space-y-2 border-t border-slate-800 pt-4">
        {RESOURCES.map((resource) => (
          <ResourceRow
            key={resource.key}
            label={resource.label}
            resource={resource.key}
            samples={recent.map(resource.read)}
          />
        ))}
        <p className="text-right text-[11px] text-slate-500">Últimos 5 minutos</p>
      </div>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs text-slate-400">
        {rate ? (
          <span className="flex items-center gap-3 tabular-nums" aria-label="Uso de rede">
            <span className="inline-flex items-center gap-1">
              <ArrowUp size={12} aria-hidden="true" />
              {formatRate(rate.sentPerSecond)}
            </span>
            <span className="inline-flex items-center gap-1">
              <ArrowDown size={12} aria-hidden="true" />
              {formatRate(rate.recvPerSecond)}
            </span>
          </span>
        ) : (
          <span>Rede sem dados</span>
        )}

        <span>{describeLastSeen(device.lastSeenAt)}</span>
      </footer>
    </article>
  );
}
