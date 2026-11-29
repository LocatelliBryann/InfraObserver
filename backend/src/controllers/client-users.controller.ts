import type { Request, Response } from "express";

import { logger, type Logger } from "../config/logger";
import type { ClientRepository } from "../repositories/client.repository";
import {
  EmailInUseError,
  UserNotFoundError,
  type AuthService,
} from "../services/auth.service";
import { createAdminSchema } from "../utils/validation/auth.schema";
import { idParamSchema } from "../utils/validation/client.schema";

// Usuários de cada cliente (multi-cliente). Só o administrador usa estas rotas.
export class ClientUsersController {
  constructor(
    private readonly auth: Pick<
      AuthService,
      "listClientUsers" | "createClientUser" | "deleteClientUser"
    >,
    private readonly clients: Pick<ClientRepository, "findById">,
    private readonly log: Logger = logger,
  ) {}

  // GET /api/v1/clients/:clientId/users
  async list(req: Request, res: Response): Promise<void> {
    const clientId = await this.existingClientId(req, res);

    if (clientId === null) {
      return;
    }

    try {
      res.status(200).json({ data: await this.auth.listClientUsers(clientId) });
    } catch (error) {
      this.fail(res, error);
    }
  }

  // POST /api/v1/clients/:clientId/users { email, name, password }
  async create(req: Request, res: Response): Promise<void> {
    const clientId = await this.existingClientId(req, res);

    if (clientId === null) {
      return;
    }

    const body = createAdminSchema.safeParse(req.body);

    if (!body.success) {
      res.status(400).json({ message: "Invalid request payload", errors: body.error.issues });
      return;
    }

    try {
      const user = await this.auth.createClientUser(clientId, body.data);

      this.log.info(
        { clientId, createdUserId: user.id, userId: req.user?.id },
        "Client user created",
      );
      res.status(201).json(user);
    } catch (error) {
      this.fail(res, error);
    }
  }

  // DELETE /api/v1/clients/:clientId/users/:userId
  async remove(req: Request, res: Response): Promise<void> {
    const clientId = await this.existingClientId(req, res);
    const userId = idParamSchema.safeParse(req.params.userId);

    if (clientId === null) {
      return;
    }

    if (!userId.success) {
      res.status(400).json({ message: "Invalid user id" });
      return;
    }

    try {
      await this.auth.deleteClientUser(clientId, userId.data);
      this.log.info(
        { clientId, deletedUserId: userId.data, userId: req.user?.id },
        "Client user deleted",
      );
      res.status(204).end();
    } catch (error) {
      this.fail(res, error);
    }
  }

  private async existingClientId(req: Request, res: Response): Promise<number | null> {
    const clientId = idParamSchema.safeParse(req.params.clientId);

    if (!clientId.success) {
      res.status(400).json({ message: "Invalid client id" });
      return null;
    }

    try {
      if (!(await this.clients.findById(clientId.data))) {
        res.status(404).json({ message: "Client not found" });
        return null;
      }
    } catch (error) {
      this.fail(res, error);
      return null;
    }

    return clientId.data;
  }

  private fail(res: Response, error: unknown): void {
    if (error instanceof EmailInUseError) {
      res.status(409).json({ message: "Email already in use" });
      return;
    }

    if (error instanceof UserNotFoundError) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    this.log.error({ err: error }, "Client users request failed");
    res.status(500).json({ message: "Internal server error" });
  }
}
