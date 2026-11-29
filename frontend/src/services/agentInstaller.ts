import { apiClient } from "./apiClient";

// Instalador do cliente: um arquivo .cmd que, com dois cliques, pede
// administrador, baixa o instalador oficial da última release, confere o
// SHA-256 e instala em silêncio já com o servidor e o token do cliente.
export interface AgentInstallerRelease {
  version: string;
  url: string;
  sha256: string;
}

export class InstallerUnavailableError extends Error {
  constructor() {
    super("No agent installer published");
  }
}

export async function fetchLatestInstaller(): Promise<AgentInstallerRelease> {
  const release = await apiClient.get<AgentInstallerRelease | undefined>(
    "/api/v1/agent/installer",
  );

  if (!release) {
    throw new InstallerUnavailableError();
  }

  return release;
}

interface InstallerOptions {
  release: AgentInstallerRelease;
  serverUrl: string;
  token: string;
  clientName: string;
}

// Texto entre aspas simples no PowerShell: aspas simples viram duas.
function quote(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export function buildInstallerScript({
  release,
  serverUrl,
  token,
  clientName,
}: InstallerOptions): string {
  return [
    "$ErrorActionPreference = 'Stop'",
    "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12",
    `$url = ${quote(release.url)}`,
    `$sha256 = ${quote(release.sha256.toLowerCase())}`,
    `$server = ${quote(serverUrl)}`,
    `$token = ${quote(token)}`,
    "$file = Join-Path $env:TEMP 'InfraObserverAgentSetup.exe'",
    "try {",
    `  Write-Host ${quote(`Baixando o InfraObserver ${release.version}...`)}`,
    "  Invoke-WebRequest -Uri $url -OutFile $file -UseBasicParsing",
    "  if ((Get-FileHash $file -Algorithm SHA256).Hash.ToLower() -ne $sha256) {",
    "    throw 'O arquivo baixado nao confere com a release oficial (SHA-256).'",
    "  }",
    "  Write-Host 'Instalando o agente...'",
    "  $setup = Start-Process -FilePath $file -Wait -PassThru -ArgumentList '/VERYSILENT', '/SUPPRESSMSGBOXES', \"/SERVER=$server\", \"/TOKEN=$token\"",
    "  if ($setup.ExitCode -ne 0) { throw \"O instalador terminou com erro ($($setup.ExitCode)).\" }",
    `  Write-Host ${quote(`Pronto: o agente foi instalado e ligado ao cliente ${clientName}.`)} -ForegroundColor Green`,
    "} catch {",
    "  Write-Host $_.Exception.Message -ForegroundColor Red",
    "  exit 1",
    "} finally {",
    "  Remove-Item $file -ErrorAction SilentlyContinue",
    "}",
  ].join("\n");
}

// PowerShell -EncodedCommand: o script em UTF-16LE e Base64, sem problema de
// aspas nem de acentos dentro do .cmd.
export function encodePowerShell(script: string): string {
  let binary = "";

  for (let i = 0; i < script.length; i++) {
    const code = script.charCodeAt(i);
    binary += String.fromCharCode(code & 0xff, code >> 8);
  }

  return btoa(binary);
}

export function buildInstallerCmd(options: InstallerOptions): string {
  const encoded = encodePowerShell(buildInstallerScript(options));

  // O .cmd fica só com ASCII: o cmd.exe lê na página de código do sistema.
  return [
    "@echo off",
    "rem Instalador do agente InfraObserver. Leva o token de instalacao do cliente:",
    "rem entregue so a quem vai instalar e revogue o token no dashboard se vazar.",
    "net session >nul 2>&1",
    "if %errorlevel% neq 0 (",
    "  echo Pedindo permissao de administrador...",
    "  powershell -NoProfile -Command \"Start-Process -FilePath '%~f0' -Verb RunAs\"",
    "  exit /b",
    ")",
    `powershell -NoProfile -ExecutionPolicy Bypass -EncodedCommand ${encoded}`,
    "echo.",
    "pause",
    "",
  ].join("\r\n");
}

export function installerFileName(clientName: string): string {
  const slug = clientName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  return `Instalar-InfraObserver-${slug || "cliente"}.cmd`;
}

// Baixa o arquivo no navegador.
export function saveTextFile(fileName: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: "application/octet-stream" }));
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
