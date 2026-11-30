import "dotenv/config";
import { telemetry, tracingConfig } from "./instrumentation";

import app from "./app";
import { assertAuthConfiguration } from "./config/auth";
import { offlineDetectionJob, retentionJob } from "./config/dependencies";
import { logger } from "./config/logger";

const PORT = Number(process.env.PORT ?? 3000);

assertAuthConfiguration();

if (telemetry) {
  const { shutdown } = telemetry;

  logger.info(
    { endpoint: tracingConfig.endpoint, serviceName: tracingConfig.serviceName },
    "OpenTelemetry tracing enabled",
  );

  // No "docker compose stop", envia os traces que ainda estão no buffer.
  process.once("SIGTERM", () => {
    void shutdown().finally(() => process.exit(0));
  });
}

app.listen(PORT, () => {
  logger.info({ port: PORT }, "InfraObserver API started");

  // RF04: verificação periódica de endpoints inativos.
  offlineDetectionJob.start();

  // RF23: remove métricas, eventos e alertas mais antigos que a retenção.
  retentionJob.start();
});
