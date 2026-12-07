import type { EndpointStatus } from "../services/endpointHealthService";

// Cores de status do Design System (docs/design-system.md). Cada status tem
// cor e texto: a cor nunca é a única pista (WCAG 1.4.1).
export interface StatusToken {
  label: string;
  // Cor do texto e do ponto animado (io-live usa a cor do texto).
  text: string;
  // Ponto parado.
  dot: string;
  // Etiqueta com o nome do status.
  badge: string;
}

export const STATUS: Record<EndpointStatus, StatusToken> = {
  ONLINE: {
    label: "Online",
    text: "text-emerald-400",
    dot: "bg-emerald-400",
    badge: "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  },
  ALERT: {
    label: "Alerta",
    text: "text-amber-400",
    dot: "bg-amber-400",
    badge: "border border-amber-500/30 bg-amber-500/10 text-amber-400",
  },
  OFFLINE: {
    label: "Offline",
    text: "text-rose-400",
    dot: "bg-rose-400",
    badge: "border border-rose-500/30 bg-rose-500/10 text-rose-400",
  },
};

// Status desconhecido (agente antigo, dado incompleto) aparece como offline.
export function statusToken(status: string): StatusToken {
  return STATUS[status as EndpointStatus] ?? STATUS.OFFLINE;
}

export type UsageLevel = "ok" | "warning" | "critical";

// Preenchimento das barras de uso de CPU, memória e disco.
export const USAGE_LEVEL_FILL: Record<UsageLevel, string> = {
  ok: "bg-emerald-500",
  warning: "bg-amber-400",
  critical: "bg-rose-500",
};
