import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { ClientFilterSelect } from "./ClientFilterSelect";
import { DeviceCard } from "./DeviceCard";
import { EmptyState } from "./EmptyState";
import { RetentionStatusCard } from "./RetentionStatusCard";
import { useDevices } from "../hooks/useDevices";
import { useRetentionStatus } from "../hooks/useRetentionStatus";
import type { ClientFilter } from "../services/clientFilter";
import type { Client } from "../services/clientsService";
import type { Device } from "../services/devicesService";
import type { EndpointStatus } from "../services/endpointHealthService";

type StatusFilter = EndpointStatus | "ALL";

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "Todos" },
  { value: "ONLINE", label: "Online" },
  { value: "ALERT", label: "Em alerta" },
  { value: "OFFLINE", label: "Offline" },
];

// Problemas primeiro: quem está em alerta, depois offline, depois o resto.
const STATUS_ORDER: Record<EndpointStatus, number> = { ALERT: 0, OFFLINE: 1, ONLINE: 2 };

function matchesSearch(device: Device, search: string): boolean {
  if (!search) {
    return true;
  }

  return [
    device.hostname,
    device.ipAddress,
    device.client?.name,
    device.osName,
    device.osVersion,
    device.agentVersion,
  ].some((value) => value?.toLowerCase().includes(search));
}

interface DevicesPageProps {
  clientFilter?: ClientFilter;
  clients?: Client[];
  // Sem esta função (usuário de cliente), o seletor de cliente não aparece.
  onClientFilterChange?: (filter: ClientFilter | undefined) => void;
}

export function DevicesPage({ clientFilter, clients = [], onClientFilterChange }: DevicesPageProps) {
  const { devices, loading, error } = useDevices(clientFilter);
  const retention = useRetentionStatus();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");

  const counts = useMemo(() => {
    const result: Record<StatusFilter, number> = { ALL: devices.length, ONLINE: 0, ALERT: 0, OFFLINE: 0 };

    for (const device of devices) {
      result[device.status] += 1;
    }

    return result;
  }, [devices]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();

    return devices
      .filter((device) => (status === "ALL" || device.status === status) && matchesSearch(device, term))
      .sort(
        (a, b) =>
          STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.hostname.localeCompare(b.hostname),
      );
  }, [devices, search, status]);

  return (
    <section aria-label="Dispositivos" className="min-w-0 space-y-5">
      <RetentionStatusCard status={retention} />

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-0 flex-1 lg:max-w-md">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <label htmlFor="device-search" className="sr-only">
            Buscar dispositivo
          </label>
          <input
            id="device-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nome, IP, cliente ou sistema"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-slate-200 outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Filtrar por status" className="flex flex-wrap gap-1">
            {STATUS_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={status === option.value}
                onClick={() => setStatus(option.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  status === option.value
                    ? "bg-cyan-500/15 text-cyan-300"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                {option.label}{" "}
                <span
                  className={`tabular-nums ${status === option.value ? "text-cyan-200" : "text-slate-500"}`}
                >
                  {counts[option.value]}
                </span>
              </button>
            ))}
          </div>

          {onClientFilterChange && (
            <ClientFilterSelect clients={clients} value={clientFilter} onChange={onClientFilterChange} />
          )}
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-rose-400">
          {error}
        </p>
      ) : loading && devices.length === 0 ? (
        <p className="text-sm text-slate-400">Carregando dispositivos...</p>
      ) : devices.length === 0 ? (
        <EmptyState
          title="Nenhum dispositivo instalado"
          description="Instale o agente com o token de um cliente para o PC aparecer aqui."
        />
      ) : visible.length === 0 ? (
        <EmptyState title="Nenhum dispositivo encontrado" description="Troque a busca ou o filtro de status." />
      ) : (
        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {visible.map((device) => (
            <DeviceCard key={device.endpointId} device={device} />
          ))}
        </div>
      )}
    </section>
  );
}
