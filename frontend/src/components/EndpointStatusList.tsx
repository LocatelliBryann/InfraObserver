import type { EndpointHealth } from "../services/endpointHealthService";
import { statusToken } from "../design-system";

interface EndpointStatusListProps {
  health: EndpointHealth[];
  activeEndpointId: number | null;
  onSelect: (endpointId: number) => void;
  // Nome do cliente de cada endpoint, mostrado embaixo do hostname quando o
  // dashboard mostra todos os clientes juntos.
  clientNames?: ReadonlyMap<number, string>;
}

// Ponto do status: os PCs em alerta pulsam para chamar atenção. Os online
// ficam parados: com dezenas de PCs, um pulso em cada um pesava na GPU.
const LIVE_DOT: Partial<Record<string, string>> = {
  ONLINE: "io-live io-live--still",
  ALERT: "io-live",
};

function statusDot(status: string): string {
  const token = statusToken(status);
  const live = LIVE_DOT[status];
  return live ? `${live} ${token.text}` : token.dot;
}

// RF06: lista de endpoints com indicador de status (online, alerta, offline).
export function EndpointStatusList({
  health,
  activeEndpointId,
  onSelect,
  clientNames,
}: EndpointStatusListProps) {
  if (health.length === 0) {
    return null;
  }

  return (
    <ul
      aria-label="Status dos endpoints"
      className="mb-4 grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3"
    >
      {health.map((item) => {
        const style = { ...statusToken(item.status), dot: statusDot(item.status) };
        const isActive = item.endpointId === activeEndpointId;

        return (
          <li key={item.endpointId} className="min-w-0">
            <button
              type="button"
              onClick={() => onSelect(item.endpointId)}
              aria-pressed={isActive}
              className={`flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                isActive
                  ? "border-cyan-500/60 bg-cyan-500/10 shadow-[0_0_24px_-8px_var(--color-cyan-500)]"
                  : "border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-800/60"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`}
                />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-slate-100">
                    {item.hostname}
                  </span>

                  {clientNames?.has(item.endpointId) && (
                    <span className="block truncate text-xs text-slate-500">
                      {clientNames.get(item.endpointId)}
                    </span>
                  )}
                </span>
              </span>

              <span
                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
              >
                {style.label}
                {item.status === "ALERT" && item.activeAlerts > 0
                  ? ` · ${item.activeAlerts}`
                  : ""}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
