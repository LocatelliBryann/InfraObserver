import { apiClient } from "./apiClient";

// Limpeza automática do banco (housekeeping, RN06): quantos dias os dados
// ficam e a última execução. Os totais só vêm para o administrador.
export interface RetentionStatus {
  enabled: boolean;
  days: number;
  intervalHours: number;
  lastRun: {
    ranAt: string;
    cutoff: string;
    metrics?: number;
    fileEvents?: number;
    alerts?: number;
  } | null;
}

export function getRetentionStatus(): Promise<RetentionStatus> {
  return apiClient.get<RetentionStatus>("/api/v1/system/retention");
}

export function removedTotal(lastRun: RetentionStatus["lastRun"]): number | null {
  if (!lastRun || lastRun.metrics === undefined) {
    return null;
  }

  return lastRun.metrics + (lastRun.fileEvents ?? 0) + (lastRun.alerts ?? 0);
}
