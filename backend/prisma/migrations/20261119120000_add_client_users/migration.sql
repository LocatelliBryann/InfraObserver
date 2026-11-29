-- AlterTable
ALTER TABLE "user" ADD COLUMN     "clientId" INTEGER;

-- CreateIndex
CREATE INDEX "user_clientId_idx" ON "user"("clientId");

-- AddForeignKey
ALTER TABLE "user" ADD CONSTRAINT "user_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

