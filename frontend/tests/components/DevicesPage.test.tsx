import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@testing-library/jest-dom/vitest";

import { describeLastSeen, DeviceCard } from "../../src/components/DeviceCard";
import { DevicesPage } from "../../src/components/DevicesPage";
import { RetentionStatusCard } from "../../src/components/RetentionStatusCard";
import { getDevices, type Device } from "../../src/services/devicesService";
import { getRetentionStatus } from "../../src/services/retentionService";
import { axeViolations } from "../a11y";

vi.mock("../../src/services/devicesService", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/services/devicesService")>()),
  getDevices: vi.fn(),
}));

vi.mock("../../src/services/retentionService", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../src/services/retentionService")>()),
  getRetentionStatus: vi.fn(),
}));

const now = Date.now();

function metric(minutesAgo: number, cpuPercent: number, sent: number) {
  return {
    endpointId: 1,
    cpuPercent,
    memoryUsed: 6,
    memoryTotal: 8,
    diskUsed: 95,
    diskTotal: 100,
    netBytesSent: String(sent),
    netBytesRecv: String(sent * 2),
    collectedAt: new Date(now - minutesAgo * 60_000).toISOString(),
  };
}

function device(overrides: Partial<Device>): Device {
  return {
    endpointId: 1,
    hostname: "DESKTOP-RECEPCAO",
    ipAddress: "192.168.0.10",
    osName: "Windows",
    osVersion: "11",
    agentVersion: "1.12.0",
    client: { id: 3, name: "Banca Católica" },
    createdAt: "2026-11-01T12:00:00Z",
    lastSeenAt: new Date(now - 20_000).toISOString(),
    status: "ONLINE",
    activeAlerts: 0,
    latestMetric: null,
    recentMetrics: [metric(2, 20, 1000), metric(1, 85, 61000)],
    ...overrides,
  };
}

const devices = [
  device({}),
  device({
    endpointId: 2,
    hostname: "SRV-ARQUIVOS",
    ipAddress: "192.168.0.2",
    status: "ALERT",
    activeAlerts: 2,
    client: null,
  }),
  device({
    endpointId: 3,
    hostname: "NOTE-FINANCEIRO",
    status: "OFFLINE",
    lastSeenAt: null,
    recentMetrics: [],
    osName: null,
    osVersion: null,
    agentVersion: null,
  }),
];

const retention = {
  enabled: true,
  days: 60,
  intervalHours: 24,
  lastRun: {
    ranAt: "2026-11-29T03:00:00Z",
    cutoff: "2026-09-30T03:00:00Z",
    metrics: 1200,
    fileEvents: 30,
    alerts: 4,
  },
};

const cardNames = () =>
  screen.getAllByRole("article").map((card) => card.getAttribute("aria-label"));

describe("DevicesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getDevices).mockResolvedValue(devices);
    vi.mocked(getRetentionStatus).mockResolvedValue(retention);
  });

  it("não tem problemas de acessibilidade com os cards preenchidos", async () => {
    const { container } = render(<DevicesPage />);
    await screen.findByText("SRV-ARQUIVOS");
    await screen.findByText("Retenção de 60 dias");

    expect(await axeViolations(container)).toEqual([]);
  });

  it("mostra um card por PC, com os problemas primeiro", async () => {
    render(<DevicesPage />);

    expect(await screen.findByText("SRV-ARQUIVOS")).toBeInTheDocument();
    expect(cardNames()).toEqual([
      "Dispositivo SRV-ARQUIVOS",
      "Dispositivo NOTE-FINANCEIRO",
      "Dispositivo DESKTOP-RECEPCAO",
    ]);
    expect(screen.getByRole("button", { name: "Todos 3" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Em alerta 1" })).toBeInTheDocument();
    expect(await screen.findByText("Retenção de 60 dias")).toBeInTheDocument();
    expect(getDevices).toHaveBeenCalledWith(undefined);
  });

  it("filtra por status e pela busca", async () => {
    const user = userEvent.setup();
    render(<DevicesPage />);
    await screen.findByText("SRV-ARQUIVOS");

    await user.click(screen.getByRole("button", { name: "Offline 1" }));
    expect(cardNames()).toEqual(["Dispositivo NOTE-FINANCEIRO"]);

    await user.click(screen.getByRole("button", { name: "Todos 3" }));
    await user.type(screen.getByLabelText("Buscar dispositivo"), "banca");
    expect(cardNames()).toEqual(["Dispositivo NOTE-FINANCEIRO", "Dispositivo DESKTOP-RECEPCAO"]);

    await user.clear(screen.getByLabelText("Buscar dispositivo"));
    await user.type(screen.getByLabelText("Buscar dispositivo"), "nada-disso");
    expect(screen.getByText("Nenhum dispositivo encontrado")).toBeInTheDocument();
  });

  it("mostra o seletor de cliente só quando pode trocar", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(
      <DevicesPage
        clientFilter={3}
        clients={[{ id: 3, name: "Banca Católica", createdAt: "", endpointCount: 1, activeTokenCount: 0 }]}
        onClientFilterChange={onChange}
      />,
    );

    await screen.findByText("SRV-ARQUIVOS");
    expect(getDevices).toHaveBeenCalledWith(3);
    await user.selectOptions(screen.getByLabelText("Cliente"), "Todos os clientes");
    expect(onChange).toHaveBeenCalledWith(undefined);
    unmount();

    render(<DevicesPage />);
    await screen.findByText("SRV-ARQUIVOS");
    expect(screen.queryByLabelText("Cliente")).not.toBeInTheDocument();
  });

  it("mostra o estado vazio e o erro", async () => {
    vi.mocked(getDevices).mockResolvedValueOnce([]);
    const { unmount } = render(<DevicesPage />);

    expect(await screen.findByText("Nenhum dispositivo instalado")).toBeInTheDocument();
    unmount();

    vi.mocked(getDevices).mockRejectedValueOnce(new Error("falhou"));
    vi.mocked(getRetentionStatus).mockRejectedValueOnce(new Error("falhou"));
    render(<DevicesPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar os dispositivos.");
    expect(screen.queryByLabelText("Retenção dos dados")).not.toBeInTheDocument();
  });
});

describe("DeviceCard", () => {
  it("mostra os dados do PC, as barras dos últimos 5 minutos e a rede", () => {
    render(<DeviceCard device={devices[0]} />);
    const card = screen.getByRole("article", { name: "Dispositivo DESKTOP-RECEPCAO" });

    expect(within(card).getByText("Banca Católica")).toBeInTheDocument();
    expect(within(card).getByText("192.168.0.10 · Windows 11 · Agente 1.12.0")).toBeInTheDocument();
    expect(within(card).getByText("Online")).toBeInTheDocument();
    expect(within(card).getByRole("img", { name: "CPU nos últimos 5 minutos: 20%, 85%" })).toBeInTheDocument();
    expect(within(card).getByText("85%")).toBeInTheDocument();
    expect(within(card).getByText("95%")).toBeInTheDocument();
    // 60 000 bytes enviados em 60 s = 1000 B/s.
    expect(within(card).getByLabelText("Uso de rede")).toHaveTextContent("1000.0 B/s");
    expect(within(card).getByText(/^Visto há \d+ s$/)).toBeInTheDocument();
  });

  it("mostra o PC sem coletas e o número de alertas", () => {
    render(<DeviceCard device={{ ...devices[2], client: null, status: "ALERT", activeAlerts: 2 }} />);

    expect(screen.getByText("Sem cliente")).toBeInTheDocument();
    expect(screen.getByText("Alerta · 2")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "CPU nos últimos 5 minutos: sem coletas" })).toBeInTheDocument();
    expect(screen.getByText("Rede sem dados")).toBeInTheDocument();
    expect(screen.getByText("Nunca enviou dados")).toBeInTheDocument();
  });

  it("descreve quando o PC foi visto", () => {
    const base = Date.UTC(2026, 10, 29, 12);
    const ago = (ms: number) => new Date(base - ms).toISOString();

    expect(describeLastSeen(ago(5 * 60_000), base)).toBe("Visto há 5 min");
    expect(describeLastSeen(ago(3 * 3_600_000), base)).toBe("Visto há 3 h");
    expect(describeLastSeen(ago(5 * 86_400_000), base)).toMatch(/^Visto em /);
  });
});

describe("RetentionStatusCard", () => {
  it("mostra a última limpeza com os totais", () => {
    render(<RetentionStatusCard status={retention} />);

    expect(screen.getByText(/1\.234 registros removidos/)).toBeInTheDocument();
    expect(screen.getByText(/1\.200 métricas, 30 eventos de arquivo e 4 alertas/)).toBeInTheDocument();
  });

  it("mostra a limpeza sem os totais, sem execução e desligada", () => {
    const { rerender } = render(
      <RetentionStatusCard status={{ ...retention, lastRun: { ranAt: retention.lastRun.ranAt, cutoff: retention.lastRun.cutoff } }} />,
    );
    expect(screen.getByText(/^Última limpeza em .*\.$/)).toBeInTheDocument();

    rerender(<RetentionStatusCard status={{ ...retention, lastRun: null }} />);
    expect(screen.getByText("Roda a cada 24 h. Ainda não há limpeza registrada.")).toBeInTheDocument();

    rerender(<RetentionStatusCard status={{ ...retention, enabled: false, days: 0 }} />);
    expect(screen.getByText("Retenção desligada")).toBeInTheDocument();

    rerender(<RetentionStatusCard status={null} />);
    expect(screen.queryByLabelText("Retenção dos dados")).not.toBeInTheDocument();
  });
});
