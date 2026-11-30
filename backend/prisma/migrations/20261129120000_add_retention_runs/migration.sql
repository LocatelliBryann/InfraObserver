-- CreateTable
CREATE TABLE "retention_run" (
    "id" SERIAL NOT NULL,
    "ranAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cutoff" TIMESTAMP(3) NOT NULL,
    "metrics" INTEGER NOT NULL,
    "fileEvents" INTEGER NOT NULL,
    "alerts" INTEGER NOT NULL,

    CONSTRAINT "retention_run_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "retention_run_ranAt_idx" ON "retention_run"("ranAt");
