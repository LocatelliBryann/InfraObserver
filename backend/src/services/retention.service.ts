import type {
  RetentionRepository,
  RetentionResult,
} from "../repositories/retention.repository";
import type {
  RetentionRunRecord,
  RetentionRunRepository,
} from "../repositories/retention-run.repository";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface RetentionRun extends RetentionResult {
  cutoff: Date;
}

// O que o dashboard mostra sobre a limpeza ("housekeeping") do banco.
export interface RetentionStatus {
  enabled: boolean;
  days: number;
  intervalHours: number;
  lastRun: RetentionRunRecord | null;
}

export class RetentionService {
  constructor(
    private readonly repository: RetentionRepository,
    private readonly retentionDays: number,
    // Sem histórico (testes antigos), a limpeza funciona igual, só não fica registrada.
    private readonly history?: RetentionRunRepository,
    private readonly intervalMs: number = DAY_MS,
  ) {}

  get enabled(): boolean {
    return this.retentionDays > 0;
  }

  get days(): number {
    return this.retentionDays;
  }

  cutoffFor(now: Date): Date {
    return new Date(now.getTime() - this.retentionDays * DAY_MS);
  }

  /**
   * Apaga o que passou do período de retenção. Com retenção 0 (desligada),
   * não apaga nada e devolve null.
   */
  async purge(now: Date = new Date()): Promise<RetentionRun | null> {
    if (!this.enabled) {
      return null;
    }

    const cutoff = this.cutoffFor(now);
    const result = await this.repository.deleteOlderThan(cutoff);
    const run = { cutoff, ...result };

    await this.history?.record(run);

    return run;
  }

  async status(): Promise<RetentionStatus> {
    return {
      enabled: this.enabled,
      days: this.retentionDays,
      intervalHours: Math.round(this.intervalMs / (60 * 60 * 1000)),
      lastRun: (await this.history?.findLatest()) ?? null,
    };
  }
}
