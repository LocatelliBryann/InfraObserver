import { DatabaseZap } from "lucide-react";

import { removedTotal, type RetentionStatus } from "../services/retentionService";

const count = (value: number | undefined) => (value ?? 0).toLocaleString("pt-BR");

function describeRun(status: RetentionStatus): string {
  if (!status.enabled) {
    return "Limpeza desligada (DATA_RETENTION_DAYS=0): os dados não são apagados.";
  }

  const lastRun = status.lastRun;

  if (!lastRun) {
    return `Roda a cada ${status.intervalHours} h. Ainda não há limpeza registrada.`;
  }

  const total = removedTotal(lastRun);
  const when = new Date(lastRun.ranAt).toLocaleString("pt-BR");

  return total === null
    ? `Última limpeza em ${when}.`
    : `Última limpeza em ${when}: ${total.toLocaleString("pt-BR")} registros removidos.`;
}

// Housekeeping do banco: deixa visível que os dados antigos são apagados.
export function RetentionStatusCard({ status }: { status: RetentionStatus | null }) {
  if (!status) {
    return null;
  }

  const lastRun = status.lastRun;
  const total = removedTotal(lastRun);

  return (
    <section
      aria-label="Retenção dos dados"
      className="flex min-w-0 items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4"
    >
      <DatabaseZap size={20} className="mt-0.5 shrink-0 text-cyan-400" aria-hidden="true" />

      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-100">
          {status.enabled
            ? `Retenção de ${status.days} dias`
            : "Retenção desligada"}
        </p>
        <p className="mt-0.5 text-xs text-slate-400">{describeRun(status)}</p>
        {lastRun && total !== null && (
          <p className="mt-0.5 text-xs text-slate-500">
            {count(lastRun.metrics)} métricas, {count(lastRun.fileEvents)} eventos de arquivo e{" "}
            {count(lastRun.alerts)} alertas
            resolvidos anteriores a {new Date(lastRun.cutoff).toLocaleDateString("pt-BR")}.
          </p>
        )}
      </div>
    </section>
  );
}
