import type { Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";

import { DeviceController } from "../../src/controllers/device.controller";
import { SystemController } from "../../src/controllers/system.controller";

function createResponse() {
  const res = { status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  return res as unknown as Response & { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> };
}

const admin = { user: { id: 1, role: "ADMIN", clientId: null } } as unknown as Request;

describe("DeviceController e SystemController", () => {
  it("responde 500 quando a lista de dispositivos falha", async () => {
    const res = createResponse();
    const controller = new DeviceController({ findAll: vi.fn().mockRejectedValue(new Error("db")) });

    await controller.findAll({ ...admin, query: {} } as Request, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  it("responde 500 quando o status da retenção falha", async () => {
    const res = createResponse();
    const controller = new SystemController({ status: vi.fn().mockRejectedValue(new Error("db")) });

    await controller.retention(admin, res);

    expect(res.status).toHaveBeenCalledWith(500);
  });

  it("devolve a retenção sem execução registrada", async () => {
    const res = createResponse();
    const status = { enabled: false, days: 0, intervalHours: 24, lastRun: null };
    const controller = new SystemController({ status: vi.fn().mockResolvedValue(status) });

    await controller.retention({ user: { id: 2, role: "CLIENT", clientId: 3 } } as unknown as Request, res);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(status);
  });
});
