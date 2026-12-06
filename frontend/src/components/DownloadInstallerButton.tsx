import { Download } from "lucide-react";
import { useState } from "react";

import {
  buildInstallerCmd,
  fetchLatestInstaller,
  installerFileName,
  InstallerUnavailableError,
  saveTextFile,
} from "../services/agentInstaller";
import { getServerUrl } from "../services/apiClient";

interface DownloadInstallerButtonProps {
  clientName: string;
  // Busca o token só no clique (ele não fica na tela).
  getToken: () => Promise<string>;
  ariaLabel?: string;
}

// Baixa o "Instalar-InfraObserver-<cliente>.cmd": dois cliques no PC e o
// agente instala já ligado a este cliente.
export function DownloadInstallerButton({
  clientName,
  getToken,
  ariaLabel,
}: DownloadInstallerButtonProps) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    try {
      setState("busy");
      setError(null);

      const [release, token] = await Promise.all([fetchLatestInstaller(), getToken()]);

      saveTextFile(
        installerFileName(clientName),
        buildInstallerCmd({ release, serverUrl: getServerUrl(), token, clientName }),
      );
      setState("done");
    } catch (downloadError) {
      setState("idle");
      setError(
        downloadError instanceof InstallerUnavailableError
          ? "Ainda não há instalador publicado numa release."
          : "Não foi possível montar o instalador. Tente de novo.",
      );
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        // O nome acessível começa pelo texto visível (WCAG 2.5.3, "rótulo no nome").
        aria-label={ariaLabel ?? `Baixar instalador de ${clientName}`}
        disabled={state === "busy"}
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/50 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-400 hover:text-cyan-200 disabled:opacity-50"
      >
        <Download size={14} aria-hidden="true" />
        {state === "busy" ? "Montando..." : state === "done" ? "Baixado" : "Baixar instalador"}
      </button>

      {error && (
        <span role="alert" className="text-xs text-rose-400">
          {error}
        </span>
      )}
    </span>
  );
}
