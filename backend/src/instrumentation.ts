// Precisa ser o primeiro import do server.ts (logo depois do dotenv): o
// OpenTelemetry instrumenta o Express, o pg e o pino quando eles são
// carregados. Por isso este arquivo não importa o logger.
import { getTracingConfig, startTracing } from "./observability/tracing";

export const tracingConfig = getTracingConfig();

export const telemetry = startTracing(tracingConfig);
