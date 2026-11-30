import type { IncomingMessage } from "node:http";

import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import {
  ExpressInstrumentation,
  ExpressLayerType,
} from "@opentelemetry/instrumentation-express";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { PinoInstrumentation } from "@opentelemetry/instrumentation-pino";
import { NodeSDK } from "@opentelemetry/sdk-node";
import type { SpanExporter } from "@opentelemetry/sdk-trace";

// Rastreamento distribuído (OpenTelemetry). Cada requisição vira um trace com
// a rota do Express e as consultas SQL que ela fez no Postgres, enviado por
// OTLP para o Grafana Tempo. Os logs da requisição ganham o trace_id, para ir
// do log ao trace no Grafana.
//
// OTEL_EXPORTER_OTLP_ENDPOINT  ex.: http://tempo:4318 (vazio = desligado)
// OTEL_SERVICE_NAME            padrão: infraobserver-backend
// OTEL_TRACES_SAMPLER_ARG      fração das requisições rastreadas (padrão: 1 = todas)

export const DEFAULT_SERVICE_NAME = "infraobserver-backend";

// Health check do Docker e coleta do Prometheus: muitas por minuto e sem
// interesse para o trace.
export const IGNORED_PATHS = ["/health", "/metrics"];

export interface TracingConfig {
  enabled: boolean;
  endpoint: string;
  serviceName: string;
}

export function getTracingConfig(env: NodeJS.ProcessEnv = process.env): TracingConfig {
  const endpoint = env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim() ?? "";
  const disabled = env.OTEL_SDK_DISABLED?.trim().toLowerCase() === "true";

  return {
    enabled: endpoint !== "" && !disabled && env.NODE_ENV !== "test",
    endpoint: endpoint.replace(/\/+$/, ""),
    serviceName: env.OTEL_SERVICE_NAME?.trim() || DEFAULT_SERVICE_NAME,
  };
}

export function isIgnoredRequest(request: Pick<IncomingMessage, "url" | "method">): boolean {
  if (request.method === "OPTIONS") {
    return true;
  }

  const path = (request.url ?? "").split("?")[0];

  return IGNORED_PATHS.includes(path);
}

export function createInstrumentations() {
  return [
    new HttpInstrumentation({ ignoreIncomingRequestHook: isIgnoredRequest }),
    // Só a rota e o handler: os middlewares globais (helmet, cors, json...)
    // rodam em toda requisição e só poluiriam o trace.
    new ExpressInstrumentation({ ignoreLayersType: [ExpressLayerType.MIDDLEWARE] }),
    // O Prisma 7 usa o driver pg (adapter): cada consulta SQL vira um span.
    // Sem os valores dos parâmetros (podem ter dados pessoais) e sem os
    // spans de conexão do pool.
    new PgInstrumentation({ enhancedDatabaseReporting: false, ignoreConnectSpans: true }),
    new PinoInstrumentation(),
  ];
}

export interface Telemetry {
  shutdown: () => Promise<void>;
}

export function startTracing(
  config: TracingConfig = getTracingConfig(),
  exporter?: SpanExporter,
  instrumentations: ReturnType<typeof createInstrumentations> = createInstrumentations(),
): Telemetry | null {
  if (!config.enabled && !exporter) {
    return null;
  }

  const sdk = new NodeSDK({
    serviceName: config.serviceName,
    traceExporter: exporter ?? new OTLPTraceExporter({ url: `${config.endpoint}/v1/traces` }),
    instrumentations,
    // Só traces: as métricas continuam no Prometheus e os logs no stdout.
    metricReaders: [],
    logRecordProcessors: [],
  });

  sdk.start();

  return { shutdown: () => sdk.shutdown() };
}
