import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildInstallerCmd,
  buildInstallerScript,
  encodePowerShell,
  fetchLatestInstaller,
  installerFileName,
  InstallerUnavailableError,
  saveTextFile,
} from "../../src/services/agentInstaller";
import { apiClient } from "../../src/services/apiClient";
import { clientUsersService } from "../../src/services/clientUsersService";
import { isClientUser } from "../../src/services/authService";

vi.mock("../../src/services/apiClient", () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}));

const release = {
  version: "1.12.0",
  url: "https://github.com/o/r/releases/download/v1.12.0/InfraObserverAgentSetup.exe",
  sha256: "ABCDEF",
};

const options = {
  release,
  serverUrl: "https://infra.example.com",
  token: "ioe_Token123",
  clientName: "D'Ávila & Filhos",
};

function decode(encoded: string): string {
  const binary = atob(encoded);
  let text = "";

  for (let i = 0; i < binary.length; i += 2) {
    text += String.fromCharCode(binary.charCodeAt(i) | (binary.charCodeAt(i + 1) << 8));
  }

  return text;
}

describe("agentInstaller", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("busca a última release e avisa quando não há", async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce(release);
    expect(await fetchLatestInstaller()).toEqual(release);
    expect(apiClient.get).toHaveBeenCalledWith("/api/v1/agent/installer");

    vi.mocked(apiClient.get).mockResolvedValueOnce(undefined);
    await expect(fetchLatestInstaller()).rejects.toBeInstanceOf(InstallerUnavailableError);
  });

  it("monta o script que confere o SHA-256 e instala em silêncio", () => {
    const script = buildInstallerScript(options);

    expect(script).toContain(`$url = '${release.url}'`);
    expect(script).toContain("$sha256 = 'abcdef'");
    expect(script).toContain("$token = 'ioe_Token123'");
    expect(script).toContain("Get-FileHash $file -Algorithm SHA256");
    expect(script).toContain("'/VERYSILENT'");
    expect(script).toContain('"/SERVER=$server", "/TOKEN=$token"');
    // Aspas simples do nome não quebram o PowerShell.
    expect(script).toContain("cliente D''Ávila & Filhos.");
  });

  it("codifica o PowerShell em UTF-16LE", () => {
    expect(decode(encodePowerShell("Olá ção"))).toBe("Olá ção");
  });

  it("monta o .cmd só com ASCII, pedindo administrador", () => {
    const cmd = buildInstallerCmd(options);

    expect(cmd.startsWith("@echo off\r\n")).toBe(true);
    expect(cmd).toContain("net session >nul 2>&1");
    expect(cmd).toContain("-Verb RunAs");
    expect(/^[\x20-\x7e\r\n]*$/.test(cmd)).toBe(true);

    const encoded = /-EncodedCommand (\S+)/.exec(cmd)?.[1] ?? "";

    expect(decode(encoded)).toBe(buildInstallerScript(options));
  });

  it("gera o nome do arquivo sem acentos nem símbolos", () => {
    expect(installerFileName("Contabilidade São José!")).toBe(
      "Instalar-InfraObserver-Contabilidade-Sao-Jose.cmd",
    );
    expect(installerFileName("***")).toBe("Instalar-InfraObserver-cliente.cmd");
  });

  it("baixa o arquivo pelo navegador", () => {
    const createObjectURL = vi.fn().mockReturnValue("blob:x");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    saveTextFile("a.cmd", "conteudo");

    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:x");
    expect(document.querySelector("a[download]")).toBeNull();
    vi.unstubAllGlobals();
  });
});

describe("clientUsersService", () => {
  it("lista, cria e remove usuários do cliente", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: [{ id: 1 }] });

    expect(await clientUsersService.list(3)).toEqual([{ id: 1 }]);
    expect(apiClient.get).toHaveBeenCalledWith("/api/v1/clients/3/users");

    const user = { name: "Banca", email: "b@c.br", password: "x".repeat(12) };
    await clientUsersService.create(3, user);
    expect(apiClient.post).toHaveBeenCalledWith("/api/v1/clients/3/users", user);

    await clientUsersService.remove(3, 9);
    expect(apiClient.delete).toHaveBeenCalledWith("/api/v1/clients/3/users/9");
  });
});

describe("isClientUser", () => {
  it("reconhece o papel CLIENT", () => {
    expect(isClientUser({ id: 1, email: "a", name: "a", role: "CLIENT", clientId: 2 })).toBe(true);
    expect(isClientUser({ id: 1, email: "a", name: "a", role: "ADMIN" })).toBe(false);
    expect(isClientUser(null)).toBe(false);
  });
});
