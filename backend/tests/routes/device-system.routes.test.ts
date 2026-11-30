import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import app from "../../src/app";
import { SESSION_COOKIE_NAME } from "../../src/config/auth";
import { authService } from "../../src/config/dependencies";
import { prisma } from "../../src/database/prisma";
import { PrismaDeviceOverviewRepository } from "../../src/repositories/device-overview.repository";
import { PrismaRetentionRunRepository } from "../../src/repositories/retention-run.repository";
import { createSessionCookie } from "../helpers/auth-session";

// Página Dispositivos e status da retenção. Dados próprios deste arquivo.
const CLIENT_PREFIX = "Dispositivos Cliente";
const AGENT_A = "6d2e3f40-5555-4b6c-9d0e-000000000001";
const AGENT_B = "6d2e3f40-5555-4b6c-9d0e-000000000002";
const USER_EMAIL = "banca.dispositivos@infraobserver.local";
// Uma execução "no futuro" para ser sempre a mais recente durante o teste.
const RUN_AT = new Date("2099-01-01T03:00:00.000Z");

let adminCookie: string;
let clientCookie: string;
let clientA: number;
let endpointA: number;
let endpointB: number;

async function cleanup() {
  await prisma.retentionRun.deleteMany({ where: { ranAt: RUN_AT } });
  await prisma.user.deleteMany({ where: { email: USER_EMAIL } });
  await prisma.endpoint.deleteMany({ where: { agentId: { in: [AGENT_A, AGENT_B] } } });
  await prisma.client.deleteMany({ where: { name: { startsWith: CLIENT_PREFIX } } });
}

beforeAll(async () => {
  adminCookie = await createSessionCookie();
  await cleanup();

  clientA = (await prisma.client.create({ data: { name: `${CLIENT_PREFIX} A` } })).id;
  const clientB = (await prisma.client.create({ data: { name: `${CLIENT_PREFIX} B` } })).id;

  const createEndpoint = (agentId: string, hostname: string, clientId: number) =>
    prisma.endpoint.create({
      data: {
        agentId,
        hostname,
        ipAddress: "10.0.0.9",
        osName: "Windows",
        osVersion: "11",
        agentVersion: "1.12.0",
        status: "ONLINE",
        lastSeenAt: new Date(),
        clientId,
      },
    });

  endpointA = (await createEndpoint(AGENT_A, "DISP-A", clientA)).id;
  endpointB = (await createEndpoint(AGENT_B, "DISP-B", clientB)).id;

  const now = Date.now();

  // Três coletas: duas nos últimos 5 minutos e uma de 10 minutos atrás.
  for (const [minutesAgo, cpuPercent] of [[10, 5], [3, 20], [1, 40]]) {
    await prisma.metric.create({
      data: {
        endpointId: endpointA,
        cpuPercent,
        memoryUsed: 4,
        memoryTotal: 8,
        diskUsed: 100,
        diskTotal: 200,
        netBytesSent: BigInt(1000 * minutesAgo),
        netBytesRecv: BigInt(2000 * minutesAgo),
        collectedAt: new Date(now - minutesAgo * 60_000),
      },
    });
  }

  await prisma.metric.create({
    data: { endpointId: endpointB, cpuPercent: 99, collectedAt: new Date(now - 60_000) },
  });

  const user = await authService.createClientUser(clientA, {
    email: USER_EMAIL,
    name: "Banca",
    password: "senha-da-banca-123",
  });
  clientCookie = `${SESSION_COOKIE_NAME}=${authService.signToken({ id: user.id, role: "CLIENT" })}`;
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

const ours = (devices: Array<{ endpointId: number }>) =>
  devices.filter((device) => [endpointA, endpointB].includes(device.endpointId));

describe("GET /api/v1/devices", () => {
  it("exige login", async () => {
    expect((await request(app).get("/api/v1/devices")).status).toBe(401);
  });

  it("devolve um card por PC com as coletas dos últimos 5 minutos", async () => {
    const response = await request(app).get("/api/v1/devices").set("Cookie", adminCookie);

    expect(response.status).toBe(200);

    const devices = ours(response.body.data);
    const deviceA = devices.find((device) => device.endpointId === endpointA);

    expect(devices).toHaveLength(2);
    expect(deviceA).toMatchObject({
      hostname: "DISP-A",
      ipAddress: "10.0.0.9",
      osName: "Windows",
      agentVersion: "1.12.0",
      client: { id: clientA, name: `${CLIENT_PREFIX} A` },
      status: expect.any(String),
    });
    expect(deviceA.recentMetrics.map((metric: { cpuPercent: number }) => metric.cpuPercent)).toEqual([20, 40]);
    expect(deviceA.recentMetrics[0].netBytesSent).toBe("3000");
    expect(deviceA.latestMetric.cpuPercent).toBe(40);
  });

  it("filtra pelo cliente da URL para o administrador", async () => {
    const response = await request(app)
      .get(`/api/v1/devices?clientId=${clientA}`)
      .set("Cookie", adminCookie);

    expect(ours(response.body.data).map((device) => device.endpointId)).toEqual([endpointA]);
  });

  it("mostra só os PCs do próprio cliente para o usuário de cliente", async () => {
    const response = await request(app)
      .get("/api/v1/devices?clientId=none")
      .set("Cookie", clientCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.map((device: { endpointId: number }) => device.endpointId)).toEqual([endpointA]);
  });

  it("recusa um filtro inválido", async () => {
    const response = await request(app)
      .get("/api/v1/devices?clientId=abc")
      .set("Cookie", adminCookie);

    expect(response.status).toBe(400);
  });

  it("não consulta o banco sem PCs", async () => {
    await expect(
      new PrismaDeviceOverviewRepository().findMetricsSince([], new Date()),
    ).resolves.toEqual([]);
  });
});

describe("GET /api/v1/system/retention", () => {
  beforeAll(async () => {
    await new PrismaRetentionRunRepository().record({
      cutoff: new Date("2098-11-02T03:00:00.000Z"),
      metrics: 120,
      fileEvents: 30,
      alerts: 2,
    });
    await prisma.retentionRun.updateMany({
      where: { cutoff: new Date("2098-11-02T03:00:00.000Z") },
      data: { ranAt: RUN_AT },
    });
  });

  it("exige login", async () => {
    expect((await request(app).get("/api/v1/system/retention")).status).toBe(401);
  });

  it("mostra a política e a última limpeza com os totais para o administrador", async () => {
    const response = await request(app)
      .get("/api/v1/system/retention")
      .set("Cookie", adminCookie);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      enabled: true,
      days: 60,
      intervalHours: 24,
      lastRun: {
        ranAt: RUN_AT.toISOString(),
        metrics: 120,
        fileEvents: 30,
        alerts: 2,
      },
    });
  });

  it("esconde os totais (de todos os clientes) do usuário de cliente", async () => {
    const response = await request(app)
      .get("/api/v1/system/retention")
      .set("Cookie", clientCookie);

    expect(response.status).toBe(200);
    expect(response.body.lastRun).toEqual({
      ranAt: RUN_AT.toISOString(),
      cutoff: "2098-11-02T03:00:00.000Z",
    });
  });
});
