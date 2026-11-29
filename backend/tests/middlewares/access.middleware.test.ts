import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";

import {
  createRequireEndpointAccess,
  requireAdmin,
  requireClientAccess,
} from "../../src/middlewares/access.middleware";
import type { SessionUser } from "../../src/services/auth.service";
import { scopeClientFilter } from "../../src/utils/access-scope";

const admin: SessionUser = { id: 1, email: "a@a.com", name: "Admin", role: "ADMIN", clientId: null };
const clientUser: SessionUser = { id: 2, email: "c@c.com", name: "Cliente", role: "CLIENT", clientId: 3 };

function run(
  middleware: (req: Request, res: Response, next: NextFunction) => unknown,
  req: Partial<Request>,
) {
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
  const next = vi.fn();

  return Promise.resolve(middleware(req as Request, res as unknown as Response, next)).then(() => ({
    res,
    next,
  }));
}

const silentLog = { error: vi.fn() } as never;

describe("access middleware", () => {
  it("lets only the administrator through requireAdmin", async () => {
    expect((await run(requireAdmin, { user: admin })).next).toHaveBeenCalled();

    const blocked = await run(requireAdmin, { user: clientUser });
    expect(blocked.next).not.toHaveBeenCalled();
    expect(blocked.res.status).toHaveBeenCalledWith(403);
  });

  it("keeps a client user inside the own client", async () => {
    expect((await run(requireClientAccess, { user: clientUser, params: { clientId: "3" } })).next).toHaveBeenCalled();
    expect((await run(requireClientAccess, { user: admin, params: { clientId: "9" } })).next).toHaveBeenCalled();

    const blocked = await run(requireClientAccess, { user: clientUser, params: { clientId: "9" } });
    expect(blocked.res.status).toHaveBeenCalledWith(404);
    expect(blocked.next).not.toHaveBeenCalled();
  });

  it("checks the endpoint of a client user and skips the administrator", async () => {
    const lookup = vi.fn(async (id: number) => (id === 5 ? { clientId: 3 } : { clientId: 4 }));
    const access = createRequireEndpointAccess(lookup, silentLog)("params", "id");

    expect((await run(access, { user: admin, params: { id: "6" } })).next).toHaveBeenCalled();
    expect(lookup).not.toHaveBeenCalled();

    expect((await run(access, { user: clientUser, params: { id: "5" } })).next).toHaveBeenCalled();

    const blocked = await run(access, { user: clientUser, params: { id: "6" } });
    expect(blocked.res.status).toHaveBeenCalledWith(404);
  });

  it("leaves a missing id to the controller and answers 500 when the lookup fails", async () => {
    const failing = createRequireEndpointAccess(vi.fn().mockRejectedValue(new Error("db")), silentLog)(
      "query",
      "endpointId",
    );

    expect((await run(failing, { user: clientUser, query: {} })).next).toHaveBeenCalled();

    const broken = await run(failing, { user: clientUser, query: { endpointId: "5" } });
    expect(broken.res.status).toHaveBeenCalledWith(500);
  });

  it("forces the client filter of a client user", () => {
    expect(scopeClientFilter(admin, 9)).toBe(9);
    expect(scopeClientFilter(admin, undefined)).toBeUndefined();
    expect(scopeClientFilter(clientUser, 9)).toBe(3);
    expect(scopeClientFilter(clientUser, "none")).toBe(3);
    expect(scopeClientFilter({ ...clientUser, clientId: null }, undefined)).toBe(-1);
  });
});
