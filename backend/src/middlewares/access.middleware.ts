import type { NextFunction, Request, Response } from "express";

import { logger, type Logger } from "../config/logger";
import { canAccessClient, isAdmin, isClientUser } from "../utils/access-scope";

// Barra o que só o administrador faz (criar clientes e usuários).
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!isAdmin(req.user)) {
    res.status(403).json({ message: "Administrator access required" });
    return;
  }

  next();
}

function parseId(value: unknown): number | null {
  const id = Number(value);

  return Number.isInteger(id) && id > 0 ? id : null;
}

// Rotas /clients/:clientId/...: o usuário de cliente só acessa o próprio.
// Responde 404, e não 403, para não confirmar que o outro cliente existe.
export function requireClientAccess(req: Request, res: Response, next: NextFunction): void {
  const clientId = parseId(req.params.clientId);

  if (clientId !== null && !canAccessClient(req.user, clientId)) {
    res.status(404).json({ message: "Client not found" });
    return;
  }

  next();
}

export type EndpointClientLookup = (
  endpointId: number,
) => Promise<{ clientId: number | null } | null>;

// Rotas que recebem o id de um PC (na URL ou na query): o usuário de cliente
// só acessa PCs do próprio cliente. Sem id, segue (o controller valida).
export function createRequireEndpointAccess(
  findEndpoint: EndpointClientLookup,
  log: Logger = logger,
) {
  return (source: "params" | "query", key: string) =>
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      if (!isClientUser(req.user)) {
        next();
        return;
      }

      const endpointId = parseId(req[source]?.[key]);

      if (endpointId === null) {
        next();
        return;
      }

      try {
        const endpoint = await findEndpoint(endpointId);

        if (!endpoint || endpoint.clientId !== req.user?.clientId) {
          res.status(404).json({ message: "Endpoint not found" });
          return;
        }

        next();
      } catch (error) {
        log.error({ err: error }, "Failed to check endpoint access");
        res.status(500).json({ message: "Internal server error" });
      }
    };
}
