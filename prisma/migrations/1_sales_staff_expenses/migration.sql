-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "transaction_category" ADD VALUE 'VEHICLE_PURCHASE';
ALTER TYPE "transaction_category" ADD VALUE 'CUSTOMS_EXPENSE';
ALTER TYPE "transaction_category" ADD VALUE 'PREP_EXPENSE';
ALTER TYPE "transaction_category" ADD VALUE 'RENT_EXPENSE';
ALTER TYPE "transaction_category" ADD VALUE 'SALARY_EXPENSE';
ALTER TYPE "transaction_category" ADD VALUE 'MARKETING_EXPENSE';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "sales" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "manager_id" UUID NOT NULL,
    "lead_id" UUID,
    "booking_id" UUID,
    "sale_price_usd" DECIMAL(12,2) NOT NULL,
    "applied_exchange_rate" DECIMAL(8,4) NOT NULL,
    "contract_pdf_url" VARCHAR(255),
    "sold_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sales_vehicle_id_key" ON "sales"("vehicle_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_booking_id_key" ON "sales"("booking_id");

-- CreateIndex
CREATE INDEX "sales_branch_id_sold_at_idx" ON "sales"("branch_id", "sold_at");

-- CreateIndex
CREATE INDEX "sales_manager_id_sold_at_idx" ON "sales"("manager_id", "sold_at");

-- CreateIndex
CREATE INDEX "sales_client_id_idx" ON "sales"("client_id");

-- CreateIndex
CREATE INDEX "sales_lead_id_idx" ON "sales"("lead_id");

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_booking_id_fkey" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Написано вручную: Prisma не описывает CHECK в schema.prisma
ALTER TABLE "sales" ADD CONSTRAINT "sales_amounts_check"
  CHECK ("sale_price_usd" > 0 AND "applied_exchange_rate" > 0);
