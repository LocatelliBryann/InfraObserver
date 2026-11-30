import { prisma } from "../database/prisma";

export interface RetentionRunRecord {
  ranAt: Date;
  cutoff: Date;
  metrics: number;
  fileEvents: number;
  alerts: number;
}

export interface RetentionRunRepository {
  record(run: Omit<RetentionRunRecord, "ranAt">): Promise<RetentionRunRecord>;
  findLatest(): Promise<RetentionRunRecord | null>;
}

export class PrismaRetentionRunRepository implements RetentionRunRepository {
  record(run: Omit<RetentionRunRecord, "ranAt">): Promise<RetentionRunRecord> {
    return prisma.retentionRun.create({
      data: run,
      select: { ranAt: true, cutoff: true, metrics: true, fileEvents: true, alerts: true },
    });
  }

  findLatest(): Promise<RetentionRunRecord | null> {
    return prisma.retentionRun.findFirst({
      orderBy: { ranAt: "desc" },
      select: { ranAt: true, cutoff: true, metrics: true, fileEvents: true, alerts: true },
    });
  }
}
