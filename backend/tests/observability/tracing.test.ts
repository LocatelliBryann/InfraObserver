import { trace } from "@opentelemetry/api";
import { InMemorySpanExporter } from "@opentelemetry/sdk-trace";
import { describe, expect, it } from "vitest";

import {
  createInstrumentations,
  DEFAULT_SERVICE_NAME,
  getTracingConfig,
  isIgnoredRequest,
  startTracing,
} from "../../src/observability/tracing";

describe("getTracingConfig", () => {
  it("fica desligado sem o endereço do coletor e nos testes", () => {
    expect(getTracingConfig({}).enabled).toBe(false);
    expect(
      getTracingConfig({ OTEL_EXPORTER_OTLP_ENDPOINT: "http://tempo:4318", NODE_ENV: "test" }).enabled,
    ).toBe(false);
    expect(
      getTracingConfig({ OTEL_EXPORTER_OTLP_ENDPOINT: "http://tempo:4318", OTEL_SDK_DISABLED: "TRUE" }).enabled,
    ).toBe(false);
  });

  it("liga com o endereço do coletor", () => {
    expect(getTracingConfig({ OTEL_EXPORTER_OTLP_ENDPOINT: " http://tempo:4318/ " })).toEqual({
      enabled: true,
      endpoint: "http://tempo:4318",
      serviceName: DEFAULT_SERVICE_NAME,
    });
    expect(
      getTracingConfig({ OTEL_EXPORTER_OTLP_ENDPOINT: "http://tempo:4318", OTEL_SERVICE_NAME: "api" })
        .serviceName,
    ).toBe("api");
  });
});

describe("isIgnoredRequest", () => {
  it("ignora o health check, o /metrics e o preflight do CORS", () => {
    expect(isIgnoredRequest({ method: "GET", url: "/health" })).toBe(true);
    expect(isIgnoredRequest({ method: "GET", url: "/metrics?x=1" })).toBe(true);
    expect(isIgnoredRequest({ method: "OPTIONS", url: "/api/v1/metrics" })).toBe(true);
  });

  it("rastreia as rotas da API", () => {
    expect(isIgnoredRequest({ method: "POST", url: "/api/v1/metrics" })).toBe(false);
    expect(isIgnoredRequest({ method: "GET", url: undefined })).toBe(false);
  });
});

describe("startTracing", () => {
  it("não inicia nada quando está desligado", () => {
    expect(startTracing({ enabled: false, endpoint: "", serviceName: "x" })).toBeNull();
  });

  it("instrumenta HTTP, Express, pg e pino", () => {
    expect(createInstrumentations().map((item) => item.instrumentationName)).toEqual([
      "@opentelemetry/instrumentation-http",
      "@opentelemetry/instrumentation-express",
      "@opentelemetry/instrumentation-pg",
      "@opentelemetry/instrumentation-pino",
    ]);
  });

  it("exporta os spans com o nome do serviço", async () => {
    // O InMemorySpanExporter apaga os spans no shutdown: aqui eles ficam.
    class KeepSpansExporter extends InMemorySpanExporter {
      override shutdown(): Promise<void> {
        return Promise.resolve();
      }
    }
    const exporter = new KeepSpansExporter();
    const telemetry = startTracing(
      { enabled: false, endpoint: "", serviceName: "infraobserver-teste" },
      exporter,
      // Sem instrumentar o http e o Express deste processo (outros testes usam).
      [],
    );

    expect(telemetry).not.toBeNull();

    trace.getTracer("teste").startActiveSpan("retention.purge", (span) => span.end());
    await telemetry?.shutdown();

    const [span] = exporter.getFinishedSpans();

    expect(span.name).toBe("retention.purge");
    expect(span.resource.attributes["service.name"]).toBe("infraobserver-teste");
    trace.disable();
  });
});
