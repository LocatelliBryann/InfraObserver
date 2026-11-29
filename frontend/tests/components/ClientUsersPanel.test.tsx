import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@testing-library/jest-dom/vitest";

import { ClientUsersPanel } from "../../src/components/ClientUsersPanel";
import { ApiError } from "../../src/services/apiClient";
import { clientUsersService } from "../../src/services/clientUsersService";

vi.mock("../../src/services/clientUsersService", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("../../src/services/clientUsersService")>();

  return {
    ...original,
    clientUsersService: { list: vi.fn(), create: vi.fn(), remove: vi.fn() },
  };
});

const client = {
  id: 1,
  name: "Banca Católica",
  createdAt: "2026-11-01T12:00:00Z",
  endpointCount: 1,
  activeTokenCount: 1,
};

const banca = {
  id: 7,
  email: "banca@catolica.br",
  name: "Banca",
  lastLoginAt: "2026-11-20T12:00:00Z",
};

async function fillForm(password = "senha-forte-123") {
  const user = userEvent.setup();

  await user.type(screen.getByPlaceholderText("Nome"), "Banca");
  await user.type(screen.getByPlaceholderText("E-mail"), "banca@catolica.br");
  await user.type(screen.getByPlaceholderText(/Senha/), password);
  await user.click(screen.getByRole("button", { name: "Criar usuário" }));

  return user;
}

describe("ClientUsersPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clientUsersService.list).mockResolvedValue([]);
  });

  it("mostra o estado vazio", async () => {
    render(<ClientUsersPanel client={client} />);

    expect(await screen.findByText("Nenhum usuário")).toBeInTheDocument();
    expect(clientUsersService.list).toHaveBeenCalledWith(1);
  });

  it("cria um usuário e recarrega a lista", async () => {
    vi.mocked(clientUsersService.create).mockResolvedValue(banca);
    render(<ClientUsersPanel client={client} />);
    await screen.findByText("Nenhum usuário");
    vi.mocked(clientUsersService.list).mockResolvedValue([banca]);

    await fillForm();

    expect(clientUsersService.create).toHaveBeenCalledWith(1, {
      name: "Banca",
      email: "banca@catolica.br",
      password: "senha-forte-123",
    });
    expect(await screen.findByText(/banca@catolica\.br · Último acesso em/)).toBeInTheDocument();
  });

  it("valida a senha antes de enviar", async () => {
    render(<ClientUsersPanel client={client} />);
    await screen.findByText("Nenhum usuário");

    await fillForm("curta");

    expect(screen.getByRole("alert")).toHaveTextContent("pelo menos 12 caracteres");
    expect(clientUsersService.create).not.toHaveBeenCalled();
  });

  it("valida o nome e o e-mail", async () => {
    const user = userEvent.setup();
    render(<ClientUsersPanel client={client} />);
    await screen.findByText("Nenhum usuário");

    await user.click(screen.getByRole("button", { name: "Criar usuário" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Informe o nome e o e-mail");
  });

  it("avisa quando o e-mail já existe", async () => {
    vi.mocked(clientUsersService.create).mockRejectedValue(new ApiError(409));
    render(<ClientUsersPanel client={client} />);
    await screen.findByText("Nenhum usuário");

    await fillForm();

    expect(await screen.findByRole("alert")).toHaveTextContent("já tem acesso");
  });

  it("avisa outros erros ao criar", async () => {
    vi.mocked(clientUsersService.create).mockRejectedValue(new ApiError(400));
    render(<ClientUsersPanel client={client} />);
    await screen.findByText("Nenhum usuário");

    await fillForm();

    expect(await screen.findByRole("alert")).toHaveTextContent("Confira o e-mail");
  });

  it("remove um usuário em dois passos", async () => {
    const user = userEvent.setup();
    vi.mocked(clientUsersService.list).mockResolvedValue([{ ...banca, lastLoginAt: null }]);
    vi.mocked(clientUsersService.remove).mockResolvedValue();
    render(<ClientUsersPanel client={client} />);

    await user.click(await screen.findByRole("button", { name: "Remover banca@catolica.br" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await user.click(screen.getByRole("button", { name: "Remover banca@catolica.br" }));

    vi.mocked(clientUsersService.list).mockResolvedValue([]);
    await user.click(screen.getByRole("button", { name: "Confirmar remoção" }));

    expect(clientUsersService.remove).toHaveBeenCalledWith(1, 7);
    expect(await screen.findByText("Nenhum usuário")).toBeInTheDocument();
  });

  it("avisa quando não consegue remover nem carregar", async () => {
    const user = userEvent.setup();
    vi.mocked(clientUsersService.list).mockResolvedValue([banca]);
    vi.mocked(clientUsersService.remove).mockRejectedValue(new Error("falhou"));
    render(<ClientUsersPanel client={client} />);

    await user.click(await screen.findByRole("button", { name: "Remover banca@catolica.br" }));
    await user.click(screen.getByRole("button", { name: "Confirmar remoção" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível remover");
  });

  it("mostra o erro ao carregar", async () => {
    vi.mocked(clientUsersService.list).mockRejectedValue(new Error("falhou"));
    render(<ClientUsersPanel client={client} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("carregar os usuários");
  });
});
