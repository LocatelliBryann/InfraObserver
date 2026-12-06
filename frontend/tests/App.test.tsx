
import { render, screen } from "@testing-library/react";

import { describe, expect, it, vi } from "vitest";

import "@testing-library/jest-dom/vitest";

import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import App from "../src/App";
import { axeViolations } from "./a11y";

const filters = vi.hoisted(() => ({ received: [] as unknown[] }));
const session = vi.hoisted(() => ({ user: null as null | { role: string; clientId?: number } }));

vi.mock("../src/auth/AuthContext", () => ({
  useAuth: () =>
    session.user
      ? { status: "authenticated", user: { id: 1, email: "a", name: "a", ...session.user } }
      : null,
}));

vi.mock("../src/hooks/useEndpoints", () => ({
  useEndpoints: (clientFilter?: unknown) => {
    filters.received.push(clientFilter);

    return {
    endpoints: [
      {
        id: 1,
        hostname: "DESKTOP-TEST",
        status: "ONLINE",
      },
      {
        id: 2,
        hostname: "SERVER-TEST",
        status: "OFFLINE",
      },
    ],
    loading: false,
    error: null,
    };
  },
}));

vi.mock("../src/hooks/useEndpointHealth", () => ({
  useEndpointHealth: () => ({
    health: [
      {
        endpointId: 1,
        latestMetric: null,
        isOnline: true,
        isStale: false,
      },
      {
        endpointId: 2,
        latestMetric: null,
        isOnline: false,
        isStale: true,
      },
    ],
    loading: false,
    error: null,
    onlineCount: 1,
    unavailableCount: 1,
    availability: 50,
  }),
}));

vi.mock("../src/hooks/useMetrics", () => ({
  useMetrics: () => ({
    metrics: [],
    loading: false,
    error: null,
  }),
}));

vi.mock("../src/hooks/useMonitoredDirectories", () => ({
  useMonitoredDirectories: () => ({
    directories: null,
    loading: false,
    error: null,
    save: vi.fn(),
  }),
}));

vi.mock("../src/hooks/useDevices", () => ({
  useDevices: (clientFilter?: unknown) => {
    filters.received.push(clientFilter);

    return { devices: [], loading: false, error: null, refresh: vi.fn() };
  },
}));

vi.mock("../src/hooks/useRetentionStatus", () => ({
  useRetentionStatus: () => ({ enabled: true, days: 60, intervalHours: 24, lastRun: null }),
}));

vi.mock("../src/hooks/useClients", () => ({
  describeClientError: () => "",
  useClients: () => ({
    clients: [{ id: 3, name: "Cliente Três", createdAt: "", endpointCount: 0, activeTokenCount: 0 }],
    loading: false,
    error: null,
    refresh: vi.fn(),
    createClient: vi.fn(),
  }),
}));

function renderApp(path = "/") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe("App", () => {
  it("não tem problemas de acessibilidade no dashboard, em dispositivos e em clientes", async () => {
    for (const path of ["/", "/dispositivos", "/clientes"]) {
      const { container, unmount } = renderApp(path);

      expect(await axeViolations(container)).toEqual([]);
      unmount();
    }
  });

  it("tem um link para pular o menu e ir ao conteúdo", () => {
    renderApp();

    expect(screen.getByRole("link", { name: "Pular para o conteúdo" })).toHaveAttribute(
      "href",
      "#conteudo",
    );
    expect(document.getElementById("conteudo")?.tagName).toBe("MAIN");
  });

  it("no celular, o botão Menu abre o menu e escolher uma página fecha", async () => {
    const user = userEvent.setup();
    renderApp();

    const menuButton = screen.getByRole("button", { name: "Menu" });
    const menu = document.getElementById("menu-principal");

    expect(menuButton).toHaveAttribute("aria-controls", "menu-principal");
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveClass("hidden");

    await user.click(menuButton);

    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    expect(menu).not.toHaveClass("hidden");

    await user.click(screen.getByRole("link", { name: "Clientes" }));

    expect(screen.getByRole("heading", { name: "Clientes" })).toBeInTheDocument();
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveClass("hidden");
  });

  it("no celular, Esc fecha o menu e devolve o foco ao botão", async () => {
    const user = userEvent.setup();
    renderApp();

    const menuButton = screen.getByRole("button", { name: "Menu" });
    await user.click(menuButton);
    await user.tab();
    expect(menuButton).not.toHaveFocus();

    await user.keyboard("{Escape}");

    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menuButton).toHaveFocus();
  });

  it("deve renderizar o dashboard", () => {
    renderApp();

    expect(
      screen.getByRole("heading", { name: "Visão geral" }),
    ).toBeInTheDocument();
  });

  it("deve exibir a quantidade de endpoints monitorados", () => {
    renderApp();

    expect(
      screen.getByText("Endpoints monitorados"),
    ).toBeInTheDocument();

    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("deve mostrar o filtro por cliente no dashboard", () => {
    renderApp();

    expect(screen.getByLabelText("Cliente")).toHaveValue("");
    expect(screen.queryByRole("button", { name: /Cliente Três/ })).not.toBeInTheDocument();
  });

  it("deve filtrar pelo cliente da URL e trocar o filtro pelo seletor", async () => {
    const user = userEvent.setup();
    renderApp("/?cliente=3");

    expect(screen.getByLabelText("Cliente")).toHaveValue("3");
    expect(filters.received[filters.received.length - 1]).toBe(3);

    await user.selectOptions(screen.getByLabelText("Cliente"), "Sem cliente");

    expect(filters.received[filters.received.length - 1]).toBe("none");

    await user.selectOptions(screen.getByLabelText("Cliente"), "Todos os clientes");

    expect(filters.received[filters.received.length - 1]).toBeUndefined();
  });

  it("deve abrir a página de clientes em /clientes", () => {
    renderApp("/clientes");

    expect(
      screen.getByRole("heading", { name: "Clientes" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Cliente Três/ })).toBeInTheDocument();
    expect(screen.queryByLabelText("Cliente")).not.toBeInTheDocument();
    expect(filters.received[filters.received.length - 1]).toBeUndefined();
  });

  it("usuário de cliente não vê o filtro por cliente nem o cadastro de clientes", () => {
    session.user = { role: "CLIENT", clientId: 3 };

    try {
      renderApp("/?cliente=9");

      expect(screen.queryByLabelText("Cliente")).not.toBeInTheDocument();
      expect(filters.received[filters.received.length - 1]).toBeUndefined();
    } finally {
      session.user = null;
    }
  });

  it("usuário de cliente abre a página do próprio cliente sem o botão de adicionar", () => {
    session.user = { role: "CLIENT", clientId: 3 };

    try {
      renderApp("/clientes");

      expect(screen.getByRole("button", { name: /Cliente Três/ })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Adicionar" })).not.toBeInTheDocument();
    } finally {
      session.user = null;
    }
  });

  it("deve abrir a página de dispositivos com o filtro da URL", () => {
    renderApp("/dispositivos?cliente=3");

    expect(screen.getByRole("heading", { name: "Dispositivos" })).toBeInTheDocument();
    expect(screen.getByText("Retenção de 60 dias")).toBeInTheDocument();
    expect(screen.getByLabelText("Cliente")).toHaveValue("3");
    expect(filters.received[filters.received.length - 1]).toBe(3);
  });

  it("usuário de cliente vê a página de dispositivos sem o seletor de cliente", () => {
    session.user = { role: "CLIENT", clientId: 3 };

    try {
      renderApp("/dispositivos?cliente=9");

      expect(screen.getByRole("heading", { name: "Dispositivos" })).toBeInTheDocument();
      expect(screen.queryByLabelText("Cliente")).not.toBeInTheDocument();
      expect(filters.received[filters.received.length - 1]).toBeUndefined();
    } finally {
      session.user = null;
    }
  });

  it("deve voltar ao dashboard numa rota desconhecida", () => {
    renderApp("/nao-existe");

    expect(
      screen.getByRole("heading", { name: "Visão geral" }),
    ).toBeInTheDocument();
  });
});