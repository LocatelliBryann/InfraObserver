import { Trash2, UserPlus } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { ApiError } from "../services/apiClient";
import type { Client } from "../services/clientsService";
import {
  clientUsersService,
  MIN_PASSWORD_LENGTH,
  type ClientUser,
} from "../services/clientUsersService";
import { EmptyState } from "./EmptyState";

interface ClientUsersPanelProps {
  client: Client;
}

function describeLastLogin(user: ClientUser): string {
  return user.lastLoginAt
    ? `Último acesso em ${new Date(user.lastLoginAt).toLocaleString("pt-BR")}`
    : "Ainda não entrou";
}

// Multi-cliente: logins de quem acompanha só este cliente no dashboard
// (por exemplo, a banca). Só o administrador vê este painel.
export function ClientUsersPanel({ client }: ClientUsersPanelProps) {
  const [users, setUsers] = useState<ClientUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setUsers(await clientUsersService.list(client.id));
      setError(null);
    } catch {
      setError("Não foi possível carregar os usuários.");
    } finally {
      setLoading(false);
    }
  }, [client.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !email.trim()) {
      setError("Informe o nome e o e-mail.");
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }

    try {
      setBusy(true);
      setError(null);
      await clientUsersService.create(client.id, { name: name.trim(), email: email.trim(), password });
      setName("");
      setEmail("");
      setPassword("");
      await load();
    } catch (createError) {
      setError(
        createError instanceof ApiError && createError.status === 409
          ? "Esse e-mail já tem acesso ao dashboard."
          : "Não foi possível criar o usuário. Confira o e-mail.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(userId: number) {
    try {
      setBusy(true);
      setError(null);
      await clientUsersService.remove(client.id, userId);
      setConfirmingId(null);
      await load();
    } catch {
      setError("Não foi possível remover o usuário.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-cyan-500";

  return (
    <div className="min-w-0 io-card rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <h4 className="min-w-0 truncate text-sm font-semibold text-slate-200">
        Usuários do cliente · {client.name}
      </h4>
      <p className="mt-1 text-xs text-slate-500">
        Quem entra com estes logins vê só os PCs e os dados de {client.name}, e não cria
        clientes nem usuários.
      </p>

      <form onSubmit={handleCreate} className="mt-4 grid gap-2 sm:grid-cols-3" noValidate>
        <label className="sr-only" htmlFor={`user-name-${client.id}`}>Nome</label>
        <input
          id={`user-name-${client.id}`}
          value={name}
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nome"
          className={inputClass}
        />
        <label className="sr-only" htmlFor={`user-email-${client.id}`}>E-mail</label>
        <input
          id={`user-email-${client.id}`}
          type="email"
          value={email}
          maxLength={254}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="E-mail"
          className={inputClass}
        />
        <label className="sr-only" htmlFor={`user-password-${client.id}`}>Senha</label>
        <input
          id={`user-password-${client.id}`}
          type="password"
          value={password}
          autoComplete="new-password"
          onChange={(event) => setPassword(event.target.value)}
          placeholder={`Senha (mín. ${MIN_PASSWORD_LENGTH})`}
          className={inputClass}
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-medium text-slate-950 hover:bg-cyan-400 disabled:opacity-50 sm:col-span-3 sm:w-fit"
        >
          <UserPlus size={16} aria-hidden="true" />
          Criar usuário
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-xs text-rose-400">
          {error}
        </p>
      )}

      <div className="mt-4">
        {loading && users.length === 0 ? (
          <p className="text-sm text-slate-400">Carregando usuários...</p>
        ) : users.length === 0 ? (
          <EmptyState
            title="Nenhum usuário"
            description="Crie um login para alguém acompanhar só este cliente."
          />
        ) : (
          <ul className="divide-y divide-slate-800" aria-label={`Usuários de ${client.name}`}>
            {users.map((user) => (
              <li key={user.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-100">{user.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {user.email} · {describeLastLogin(user)}
                  </p>
                </div>

                {confirmingId === user.id ? (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemove(user.id)}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-500 disabled:opacity-50"
                    >
                      Confirmar remoção
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingId(null)}
                      className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-slate-600"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Remover ${user.email}`}
                    onClick={() => setConfirmingId(user.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-rose-500/60 hover:text-rose-400"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    Remover
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
