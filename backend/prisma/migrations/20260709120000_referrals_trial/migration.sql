-- AlterTable
ALTER TABLE "users" ADD COLUMN     "bonusDays" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "referralCode" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
ADD COLUMN     "referredById" TEXT,
ADD COLUMN     "shareBonusClaimedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "users_referralCode_key" ON "users"("referralCode");

-- CreateIndex
CREATE INDEX "users_referredById_idx" ON "users"("referredById");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_referredById_fkey" FOREIGN KEY ("referredById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
