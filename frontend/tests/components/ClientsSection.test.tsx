import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@testing-library/jest-dom/vitest";

import {
  ClientsSection,
  silentInstallCommand,
} from "../../src/components/ClientsSection";
import { ApiError } from "../../src/services/apiClient";
import {
  fetchLatestInstaller,
  InstallerUnavailableError,
  saveTextFile,
} from "../../src/services/agentInstaller";
import { clientsService } from "../../src/services/clientsService";
import { clientUsersService } from "../../src/services/clientUsersService";

vi.mock("../../src/services/monitoredDirectoriesService", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../../src/services/monitoredDirectoriesService")>();

  return {
    ...original,
    monitoredDirectoriesService: {
      getClient: vi.fn().mockResolvedValue({
        clientId: 1,
        mode: "installation",
        directories: [],
        configuredAt: null,
        customEndpointCount: 0,
      }),
      saveClient: vi.fn(),
    },
  };
});

vi.mock("../../src/services/clientUsersService", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../../src/services/clientUsersService")>();

  return {
    ...original,
    clientUsersService: {
      list: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      remove: vi.fn(),
    },
  };
});

vi.mock("../../src/services/agentInstaller", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../../src/services/agentInstaller")>();

  return {
    ...original,
    fetchLatestInstaller: vi.fn(),
    saveTextFile: vi.fn(),
  };
});

vi.mock("../../src/services/clientsService", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../../src/services/clientsService")>();

  return {
    ...original,
    clientsService: {
      getEnrollmentTokens: vi.fn(),
      createEnrollmentToken: vi.fn(),
      revokeEnrollmentToken: vi.fn(),
      revealEnrollmentToken: vi.fn(),
    },
  };
});

const clients = [
  {
    id: 1,
    name: "Contabilidade Silva",
    createdAt: "2026-11-01T12:00:00Z",
    endpointCount: 3,
    activeTokenCount: 1,
  },
  {
    id: 2,
    name: "Escritório Souza",
    createdAt: "2026-11-02T12:00:00Z",
    endpointCount: 1,
    activeTokenCount: 0,
  },
];

const activeToken = {
  id: 10,
  clientId: 1,
  prefix: "ioe_AbCdEfGh",
  createdAt: "2026-11-05T12:00:00Z",
  expiresAt: null,
  revokedAt: null,
  lastUsedAt: "2026-11-06T12:00:00Z",
  usageCount: 3,
  revealable: true,
};

const revokedToken = {
  ...activeToken,
  id: 9,
  prefix: "ioe_Antigo12",
  revokedAt: "2026-11-04T12:00:00Z",
  usageCount: 1,
  revealable: false,
};

function renderSection(overrides: Partial<Parameters<typeof ClientsSection>[0]> = {}) {
  const props = {
    clients,
    loading: false,
    error: null,
    onCreateClient: vi.fn().mockResolvedValue({ ...clients[1], id: 3, name: "Novo" }),
    onChanged: vi.fn(),
    ...overrides,
  };

  render(<ClientsSection {...props} />);

  return props;
}

describe("ClientsSection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clientsService.getEnrollmentTokens).mockResolvedValue([
      activeToken,
      revokedToken,
    ]);
    vi.mocked(clientUsersService.list).mockResolvedValue([]);
  });

  it("baixa o instalador do cliente com o token embutido", async () => {
    const user = userEvent.setup();
    vi.mocked(clientsService.revealEnrollmentToken).mockResolvedValue("ioe_TokenDeNovo");
    vi.mocked(fetchLatestInstaller).mockResolvedValue({
      version: "1.12.0",
      url: "https://github.com/o/r/releases/download/v1.12.0/InfraObserverAgentSetup.exe",
      sha256: "ABC123",
    });
    renderSection();

    await user.click(
      await screen.findByRole("button", {
        name: "Baixar o instalador com o token ioe_AbCdEfGh",
      }),
    );

    expect(await screen.findByText("Baixado")).toBeInTheDocument();
    expect(clientsService.revealEnrollmentToken).toHaveBeenCalledWith(1, 10);

    const [fileName, content] = vi.mocked(saveTextFile).mock.calls[0];

    expect(fileName).toBe("Instalar-InfraObserver-Contabilidade-Silva.cmd");
    expect(content).toContain("-Verb RunAs");
    expect(content).toContain("-EncodedCommand ");
  });

  it("avisa quando não há instalador publicado", async () => {
    const user = userEvent.setup();
    vi.mocked(clientsService.revealEnrollmentToken).mockResolvedValue("ioe_TokenDeNovo");
    vi.mocked(fetchLatestInstaller).mockRejectedValue(new InstallerUnavailableError());
    renderSection();

    await user.click(
      await screen.findByRole("button", {
        name: "Baixar o instalador com o token ioe_AbCdEfGh",
      }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ainda não há instalador publicado",
    );
    expect(saveTextFile).not.toHaveBeenCalled();
  });

  it("usuário de cliente não cadastra clientes nem usuários", async () => {
    renderSection({ clients: [clients[0]], canManageClients: false });

    expect(await screen.findByRole("list", { name: "Tokens de instalação" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adicionar" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Usuários do cliente/)).not.toBeInTheDocument();
    expect(clientUsersService.list).not.toHaveBeenCalled();
  });

  it("administrador vê os usuários do cliente", async () => {
    vi.mocked(clientUsersService.list).mockResolvedValue([
      { id: 5, email: "banca@catolica.br", name: "Banca", lastLoginAt: null },
    ]);
    renderSection();

    expect(await screen.findByText("banca@catolica.br · Ainda não entrou")).toBeInTheDocument();
    expect(clientUsersService.list).toHaveBeenCalledWith(1);
  });

  it("lista os clientes e os tokens do primeiro", async () => {
    renderSection();

    expect(screen.getByText("3 PCs · 1 token ativo")).toBeInTheDocument();
    expect(screen.getByText("1 PC · 0 tokens ativos")).toBeInTheDocument();

    const tokens = await screen.findByRole("list", { name: "Tokens de instalação" });

    expect(within(tokens).getByText("ioe_AbCdEfGh…")).toBeInTheDocument();
    expect(within(tokens).getByText("Ativo")).toBeInTheDocument();
    expect(within(tokens).getByText("Revogado")).toBeInTheDocument();
    expect(within(tokens).getByText(/3 instalações · sem validade/)).toBeInTheDocument();
    expect(clientsService.getEnrollmentTokens).toHaveBeenCalledWith(1);
  });

  it("troca de cliente", async () => {
    const user = userEvent.setup();
    renderSection();

    await user.click(screen.getByRole("button", { name: /Escritório Souza/ }));

    await waitFor(() =>
      expect(clientsService.getEnrollmentTokens).toHaveBeenLastCalledWith(2),
    );
    expect(screen.getByRole("button", { name: /Escritório Souza/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("cadastra um cliente", async () => {
    const user = userEvent.setup();
    const props = renderSection();

    await user.type(screen.getByLabelText("Nome do cliente"), "  Novo  ");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(props.onCreateClient).toHaveBeenCalledWith("Novo");
    expect(screen.getByLabelText("Nome do cliente")).toHaveValue("");
  });

  it("valida o nome e mostra o erro da API", async () => {
    const user = userEvent.setup();
    const props = renderSection({
      onCreateClient: vi.fn().mockRejectedValue(new ApiError(409)),
    });

    await user.type(screen.getByLabelText("Nome do cliente"), "A");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(screen.getByRole("alert")).toHaveTextContent("entre 2 e 100");
    expect(props.onCreateClient).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Nome do cliente"), "BC");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Já existe um cliente com esse nome.",
    );
  });

  it("gera um token e mostra o valor completo", async () => {
    const user = userEvent.setup();
    const token = "ioe_TokenCompletoGeradoAgora";
    vi.mocked(clientsService.createEnrollmentToken).mockResolvedValue({
      token,
      enrollmentToken: { ...activeToken, id: 11 },
    });
    const props = renderSection();

    await screen.findByRole("list", { name: "Tokens de instalação" });
    await user.selectOptions(screen.getByLabelText("Validade"), "30 dias");
    await user.click(screen.getByRole("button", { name: "Gerar token" }));

    expect(clientsService.createEnrollmentToken).toHaveBeenCalledWith(1, 30);

    const notice = await screen.findByRole("status");

    expect(within(notice).getByText(token)).toBeInTheDocument();
    expect(within(notice).getByText(/\/VERYSILENT \/SERVER=.+ \/TOKEN=ioe_TokenCompleto/)).toBeInTheDocument();
    expect(notice).toHaveTextContent("pode ser copiado de novo pela lista");
    expect(props.onChanged).toHaveBeenCalled();
  });

  it("copia o token", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    vi.mocked(clientsService.createEnrollmentToken).mockResolvedValue({
      token: "ioe_ParaCopiar",
      enrollmentToken: activeToken,
    });
    renderSection();

    await user.click(await screen.findByRole("button", { name: "Gerar token" }));
    await user.click(
      await screen.findByRole("button", { name: "Copiar: Token de instalação" }),
    );

    expect(writeText).toHaveBeenCalledWith("ioe_ParaCopiar");
    expect(await screen.findByText("Copiado")).toBeInTheDocument();
  });

  it("revoga um token em dois passos", async () => {
    const user = userEvent.setup();
    vi.mocked(clientsService.revokeEnrollmentToken).mockResolvedValue({
      ...activeToken,
      revokedAt: "2026-11-10T12:00:00Z",
    });
    const props = renderSection();

    await user.click(
      await screen.findByRole("button", { name: "Revogar o token ioe_AbCdEfGh" }),
    );

    expect(clientsService.revokeEnrollmentToken).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Confirmar revogação" }));

    expect(clientsService.revokeEnrollmentToken).toHaveBeenCalledWith(1, 10);
    await waitFor(() => expect(props.onChanged).toHaveBeenCalled());
  });

  it("copia de novo o token e o comando de um token ativo", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    vi.mocked(clientsService.revealEnrollmentToken).mockResolvedValue("ioe_TokenDeNovo");
    renderSection();

    await user.click(
      await screen.findByRole("button", { name: "Copiar o token ioe_AbCdEfGh" }),
    );

    expect(clientsService.revealEnrollmentToken).toHaveBeenCalledWith(1, 10);
    expect(writeText).toHaveBeenLastCalledWith("ioe_TokenDeNovo");
    expect(await screen.findByText("Copiado")).toBeInTheDocument();
    // O valor é copiado, mas não aparece na tela.
    expect(screen.queryByText("ioe_TokenDeNovo")).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", {
        name: "Copiar o comando de instalação do token ioe_AbCdEfGh",
      }),
    );

    expect(writeText).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/VERYSILENT \/SERVER=.+ \/TOKEN=ioe_TokenDeNovo$/),
    );
  });

  it("avisa quando não consegue copiar", async () => {
    const user = userEvent.setup();
    vi.mocked(clientsService.revealEnrollmentToken).mockRejectedValue(new Error("409"));
    renderSection();

    await user.click(
      await screen.findByRole("button", { name: "Copiar o token ioe_AbCdEfGh" }),
    );

    expect(await screen.findByText("Falhou, tente de novo")).toBeInTheDocument();
  });

  it("explica quando um token antigo não pode ser copiado", async () => {
    vi.mocked(clientsService.getEnrollmentTokens).mockResolvedValue([
      { ...activeToken, revealable: false },
    ]);
    renderSection();

    expect(await screen.findByText("Não pode ser copiado")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Copiar o token ioe_AbCdEfGh" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revogar o token ioe_AbCdEfGh" })).toBeInTheDocument();
  });

  it("não oferece revogar um token já revogado", async () => {
    renderSection();

    await screen.findByRole("list", { name: "Tokens de instalação" });

    expect(
      screen.queryByRole("button", { name: "Revogar o token ioe_Antigo12" }),
    ).not.toBeInTheDocument();
  });

  it("mostra o estado vazio, o carregamento e o erro", () => {
    const { unmount } = render(
      <ClientsSection clients={[]} loading={false} error={null} onCreateClient={vi.fn()} onChanged={vi.fn()} />,
    );

    expect(screen.getByText("Nenhum cliente cadastrado")).toBeInTheDocument();
    unmount();

    render(
      <ClientsSection clients={[]} loading={false} error="Não foi possível carregar os clientes." onCreateClient={vi.fn()} onChanged={vi.fn()} />,
    );

    expect(screen.getByText("Não foi possível carregar os clientes.")).toBeInTheDocument();
  });

  it("mostra o erro ao carregar os tokens", async () => {
    vi.mocked(clientsService.getEnrollmentTokens).mockRejectedValue(new Error("falhou"));
    renderSection();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar os tokens.",
    );
  });
});

describe("silentInstallCommand", () => {
  it("monta o comando do instalador", () => {
    expect(silentInstallCommand("https://infraobserver.com.br", "ioe_x")).toBe(
      "InfraObserverAgentSetup.exe /VERYSILENT /SERVER=https://infraobserver.com.br /TOKEN=ioe_x",
    );
  });
});

describe("ClientsSection PCs do cliente", () => {
  const endpoints = [
    {
      id: "7",
      hostname: "Dell-C4J46Q3",
      ipAddress: "192.168.0.209",
      agentVersion: "1.7.0",
      lastSeenAt: "2026-11-12T11:00:00Z",
      status: "ONLINE",
      client: { id: 1, name: "Contabilidade Silva" },
    },
    {
      id: "8",
      hostname: "PC-REVOGADO",
      status: "OFFLINE",
      client: { id: 1, name: "Contabilidade Silva" },
      credentialRevokedAt: "2026-11-10T12:00:00Z",
    },
    {
      id: "9",
      hostname: "PC-DE-OUTRO",
      status: "ONLINE",
      client: { id: 2, name: "Escritório Souza" },
    },
  ];

  const health = [
    { endpointId: 7, hostname: "Dell-C4J46Q3", status: "ALERT" as const, activeAlerts: 1, isOnline: true, isStale: false, latestMetric: null },
  ];

  beforeEach(() => {
    vi.mocked(clientsService.getEnrollmentTokens).mockResolvedValue([]);
  });

  function renderWithEndpoints(onRevokeEndpoint = vi.fn().mockResolvedValue(undefined)) {
    render(
      <MemoryRouter>
        <ClientsSection
          clients={clients}
          loading={false}
          error={null}
          onCreateClient={vi.fn()}
          onChanged={vi.fn()}
          endpoints={endpoints}
          health={health}
          onRevokeEndpoint={onRevokeEndpoint}
        />
      </MemoryRouter>,
    );

    return onRevokeEndpoint;
  }

  it("lista só os PCs do cliente selecionado, com status e versão", () => {
    renderWithEndpoints();

    const list = screen.getByRole("list", { name: "PCs do cliente Contabilidade Silva" });

    expect(within(list).getByText("Dell-C4J46Q3")).toBeInTheDocument();
    expect(within(list).getByText("Alerta")).toBeInTheDocument();
    expect(within(list).getByText(/192\.168\.0\.209 · Agente 1\.7\.0 · Visto em/)).toBeInTheDocument();
    expect(within(list).getByText(/Acesso revogado em 10\/11\/2026/)).toBeInTheDocument();
    expect(within(list).queryByText("PC-DE-OUTRO")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver no painel" })).toHaveAttribute(
      "href",
      "/?cliente=1",
    );
  });

  it("revoga o acesso de um PC pela página do cliente", async () => {
    const user = userEvent.setup();
    const onRevoke = renderWithEndpoints();

    await user.click(screen.getByRole("button", { name: "Revogar acesso" }));
    await user.click(screen.getByRole("button", { name: "Confirmar revogação" }));

    expect(onRevoke).toHaveBeenCalledWith(7);
  });

  it("troca a lista de PCs ao selecionar outro cliente", async () => {
    const user = userEvent.setup();
    renderWithEndpoints();

    await user.click(screen.getByRole("button", { name: /Escritório Souza/ }));

    expect(screen.getByText("PC-DE-OUTRO")).toBeInTheDocument();
    expect(screen.queryByText("Dell-C4J46Q3")).not.toBeInTheDocument();
  });

  it("mostra o estado vazio quando o cliente não tem PCs", () => {
    render(
      <MemoryRouter>
        <ClientsSection
          clients={clients}
          loading={false}
          error={null}
          onCreateClient={vi.fn()}
          onChanged={vi.fn()}
          endpoints={[]}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Nenhum PC instalado")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ver no painel" })).not.toBeInTheDocument();
  });
});
