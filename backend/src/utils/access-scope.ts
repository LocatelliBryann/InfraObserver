import { USER_ROLES, type SessionUser } from "../services/auth.service";
import type { ClientFilter } from "./validation/query.schema";

// Multi-cliente: o usuário de um cliente (papel CLIENT) só enxerga os dados
// do próprio cliente. O cliente vem sempre da sessão, nunca da URL.

export function isClientUser(user: SessionUser | undefined): boolean {
  return user?.role === USER_ROLES.client;
}

export function isAdmin(user: SessionUser | undefined): boolean {
  return user?.role === USER_ROLES.admin;
}

// Filtro por cliente que vale para a consulta: o admin escolhe; o usuário de
// cliente fica sempre preso ao próprio cliente, seja qual for o pedido.
export function scopeClientFilter(
  user: SessionUser | undefined,
  requested: ClientFilter | undefined,
): ClientFilter | undefined {
  if (!isClientUser(user)) {
    return requested;
  }

  // Sessão de cliente sem cliente não deveria existir (verifySession barra);
  // por garantia, um id que não existe devolve lista vazia.
  return user?.clientId ?? -1;
}

export function canAccessClient(
  user: SessionUser | undefined,
  clientId: number,
): boolean {
  return !isClientUser(user) || user?.clientId === clientId;
}
