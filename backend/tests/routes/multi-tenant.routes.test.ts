import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import app from "../../src/app";
import { SESSION_COOKIE_NAME } from "../../src/config/auth";
import { authService } from "../../src/config/dependencies";
import { prisma } from "../../src/database/prisma";
import { createSessionCookie } from "../helpers/auth-session";

// Multi-cliente: o usuário de um cliente só enxerga os dados do próprio
// cliente, peça o que pedir na URL. Dados próprios deste arquivo.
const CLIENT_PREFIX = "Multi Cliente";
const AGENT_A = "5c1d2e3f-4444-4a5b-8c9d-000000000001";
const AGENT_B = "5c1d2e3f-4444-4a5b-8c9d-000000000002";
const AGENT_C = "5c1d2e3f-4444-4a5b-8c9d-000000000003";
const CLIENT_USER = {
  email: "banca.multicliente@infraobserver.local",
  name: "Banca",
  password: "senha-da-banca-123",
};

let adminCookie: string;
let clientCookie: string;
let clientA: number;
let clientB: number;
let endpointA: number;
let endpointB: number;
let endpointC: number;

const asClient = {
  get: (path: string) => request(app).get(path).set("Cookie", clientCookie),
  post: (path: string, body: object = {}) =>
    request(app).post(path).set("Cookie", clientCookie).send(body),
  put: (path: string, body: object) =>
    request(app).put(path).set("Cookie", clientCookie).send(body),
};
const asAdmin = {
  get: (path: string) => request(app).get(path).set("Cookie", adminCookie),
  post: (path: string, body: object = {}) =>
    request(app).post(path).set("Cookie", adminCookie).send(body),
  delete: (path: string) => request(app).delete(path).set("Cookie", adminCookie),
};

async function cleanup() {
  await prisma.user.deleteMany({ where: { email: { endsWith: "multicliente@infraobserver.local" } } });
  await prisma.endpoint.deleteMany({ where: { agentId: { in: [AGENT_A, AGENT_B, AGENT_C] } } });
  await prisma.client.deleteMany({ where: { name: { startsWith: CLIENT_PREFIX } } });
}

const ids = (items: Array<{ id?: number; endpointId?: number }>) =>
  items.map((item) => item.endpointId ?? item.id);
const ours = (list: Array<number | undefined>) =>
  list.filter((id) => [endpointA, endpointB, endpointC].includes(id as number));

beforeAll(async () => {
  adminCookie = await createSessionCookie();
  await cleanup();

  clientA = (await prisma.client.create({ data: { name: `${CLIENT_PREFIX} A` } })).id;
  clientB = (await prisma.client.create({ data: { name: `${CLIENT_PREFIX} B` } })).id;

  const createEndpoint = (agentId: string, hostname: string, clientId?: number) =>
    prisma.endpoint.create({
      data: { agentId, hostname, ipAddress: "10.0.0.1", status: "ONLINE", lastSeenAt: new Date(), clientId },
    });

  endpointA = (await createEndpoint(AGENT_A, "MULTI-A", clientA)).id;
  endpointB = (await createEndpoint(AGENT_B, "MULTI-B", clientB)).id;
  endpointC = (await createEndpoint(AGENT_C, "MULTI-C")).id;

  const now = new Date();

  for (const endpointId of [endpointA, endpointB, endpointC]) {
    await prisma.metric.create({
      data: { endpointId, cpuPercent: 90, memoryUsed: 1, memoryTotal: 2, diskUsed: 1, diskTotal: 2, collectedAt: now },
    });
    await prisma.fileEvent.create({
      data: {
        endpointId,
        username: "multi.cliente",
        eventType: "CREATE",
        filePath: `C:\\Multi\\${endpointId}.txt`,
        occurredAt: now,
        receivedAt: now,
      },
    });
    await prisma.alert.create({
      data: { endpointId, metricType: "CPU", thresholdValue: 80, severity: "HIGH", triggeredAt: now },
    });
  }

  const user = await authService.createClientUser(clientA, CLIENT_USER);
  clientCookie = `${SESSION_COOKIE_NAME}=${authService.signToken({ id: user.id, role: "CLIENT" })}`;
});

afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

describe("client user: only the own client's data", () => {
  it("shows the client in the session", async () => {
    const response = await asClient.get("/api/v1/auth/me");

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ role: "CLIENT", clientId: clientA });
  });

  it("lists only the own endpoints, even when asking for another client", async () => {
    for (const query of ["", `?clientId=${clientB}`, "?clientId=none"]) {
      const response = await asClient.get(`/api/v1/endpoints${query}`);

      expect(response.status).toBe(200);
      expect(ours(ids(response.body.data))).toEqual([endpointA]);
    }

    const health = await asClient.get(`/api/v1/endpoints/health?clientId=${clientB}`);
    expect(ours(ids(health.body.data))).toEqual([endpointA]);
  });

  it("lists only the own alerts and file events", async () => {
    const alerts = await asClient.get(`/api/v1/alerts?clientId=${clientB}`);
    expect(ours((alerts.body.data ?? alerts.body).map((a: { endpointId: number }) => a.endpointId))).toEqual([endpointA]);

    const events = await asClient.get("/api/v1/file-events?limit=100&search=Multi");
    expect(ours((events.body.data ?? events.body).map((e: { endpointId: number }) => e.endpointId))).toEqual([endpointA]);
  });

  it("reads the metrics and events of its own endpoint", async () => {
    expect((await asClient.get(`/api/v1/metrics?endpointId=${endpointA}`)).status).toBe(200);
    expect((await asClient.get(`/api/v1/file-events?endpointId=${endpointA}`)).status).toBe(200);
  });

  it("answers 404 for an endpoint of another client or without client", async () => {
    for (const endpointId of [endpointB, endpointC]) {
      expect((await asClient.get(`/api/v1/metrics?endpointId=${endpointId}`)).status).toBe(404);
      expect((await asClient.get(`/api/v1/file-events?endpointId=${endpointId}`)).status).toBe(404);
      expect((await asClient.get(`/api/v1/alerts?endpointId=${endpointId}`)).status).toBe(404);
      expect((await asClient.get(`/api/v1/endpoints/${endpointId}/monitored-directories`)).status).toBe(404);
      expect(
        (await asClient.put(`/api/v1/endpoints/${endpointId}/monitored-directories`, { mode: "inherit" })).status,
      ).toBe(404);
      expect((await asClient.post(`/api/v1/endpoints/${endpointId}/revoke`)).status).toBe(404);
    }

    const other = await prisma.endpoint.findUnique({ where: { id: endpointB } });
    expect(other?.credentialRevokedAt ?? null).toBeNull();
  });

  it("manages the own endpoint", async () => {
    const saved = await asClient.put(`/api/v1/endpoints/${endpointA}/monitored-directories`, {
      mode: "custom",
      directories: ["D:\\Dados"],
    });

    expect(saved.status).toBe(200);
  });

  it("sees and manages only the own client", async () => {
    const clients = await asClient.get("/api/v1/clients");
    expect(clients.body.data.map((c: { id: number }) => c.id)).toEqual([clientA]);

    expect((await asClient.get(`/api/v1/clients/${clientA}/enrollment-tokens`)).status).toBe(200);
    expect((await asClient.post(`/api/v1/clients/${clientA}/enrollment-tokens`, { label: "Banca" })).status).toBe(201);
    expect((await asClient.get(`/api/v1/clients/${clientA}/monitored-directories`)).status).toBe(200);

    expect((await asClient.get(`/api/v1/clients/${clientB}/enrollment-tokens`)).status).toBe(404);
    expect((await asClient.post(`/api/v1/clients/${clientB}/enrollment-tokens`, { label: "x" })).status).toBe(404);
    expect((await asClient.get(`/api/v1/clients/${clientB}/monitored-directories`)).status).toBe(404);
    expect(
      (await asClient.put(`/api/v1/clients/${clientB}/monitored-directories`, { mode: "installation" })).status,
    ).toBe(404);
  });

  it("cannot create clients or users", async () => {
    expect((await asClient.post("/api/v1/clients", { name: `${CLIENT_PREFIX} C` })).status).toBe(403);
    expect((await asClient.get(`/api/v1/clients/${clientA}/users`)).status).toBe(403);
    expect(
      (await asClient.post(`/api/v1/clients/${clientA}/users`, {
        email: "outro.multicliente@infraobserver.local",
        name: "Outro",
        password: "senha-da-banca-123",
      })).status,
    ).toBe(403);
  });
});

describe("administrator: client users", () => {
  const NEW_USER = {
    email: "professor.multicliente@infraobserver.local",
    name: "Professor",
    password: "senha-do-professor-1",
  };

  it("creates, lists and deletes the users of a client", async () => {
    const created = await asAdmin.post(`/api/v1/clients/${clientB}/users`, NEW_USER);

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ email: NEW_USER.email, name: "Professor" });
    expect(created.body).not.toHaveProperty("passwordHash");

    expect((await asAdmin.post(`/api/v1/clients/${clientB}/users`, NEW_USER)).status).toBe(409);
    expect((await asAdmin.post(`/api/v1/clients/${clientB}/users`, { ...NEW_USER, password: "curta" })).status).toBe(400);
    expect((await asAdmin.post("/api/v1/clients/999999999/users", NEW_USER)).status).toBe(404);

    const list = await asAdmin.get(`/api/v1/clients/${clientB}/users`);
    expect(list.body.data.map((u: { email: string }) => u.email)).toEqual([NEW_USER.email]);

    const login = await request(app).post("/api/v1/auth/login").send({
      email: NEW_USER.email,
      password: NEW_USER.password,
    });
    expect(login.status).toBe(200);
    expect(login.body.user).toMatchObject({ role: "CLIENT", clientId: clientB });

    // Usuário de outro cliente não sai por este cliente.
    const own = await prisma.user.findUnique({ where: { email: CLIENT_USER.email } });
    expect((await asAdmin.delete(`/api/v1/clients/${clientB}/users/${own?.id}`)).status).toBe(404);

    expect((await asAdmin.delete(`/api/v1/clients/${clientB}/users/${created.body.id}`)).status).toBe(204);

    const sessionCookie = login.headers["set-cookie"];
    expect((await request(app).get("/api/v1/auth/me").set("Cookie", sessionCookie)).status).toBe(401);
  });

  it("still sees every client", async () => {
    const clients = await asAdmin.get("/api/v1/clients");
    const seen = clients.body.data.map((c: { id: number }) => c.id);

    expect(seen).toEqual(expect.arrayContaining([clientA, clientB]));

    const endpoints = await asAdmin.get("/api/v1/endpoints");
    expect(ours(ids(endpoints.body.data)).sort()).toEqual([endpointA, endpointB, endpointC].sort());
  });
});
