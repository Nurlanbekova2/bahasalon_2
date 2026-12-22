-- CreateEnum
CREATE TYPE "listing_payment_kind" AS ENUM ('PLACEMENT', 'DEPOSIT');

-- CreateEnum
CREATE TYPE "listing_payment_status" AS ENUM ('PENDING', 'PAID', 'REFUND');

-- AlterTable
ALTER TABLE "private_listings" ADD COLUMN     "published_at" TIMESTAMPTZ(3),
ADD COLUMN     "seller_id" UUID;

-- CreateTable
CREATE TABLE "listing_payments" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "kind" "listing_payment_kind" NOT NULL,
    "status" "listing_payment_status" NOT NULL DEFAULT 'PENDING',
    "amount_kgs" INTEGER NOT NULL,
    "gateway_transaction_id" VARCHAR(150),
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listing_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "listing_payments_gateway_transaction_id_key" ON "listing_payments"("gateway_transaction_id");

-- CreateIndex
CREATE INDEX "listing_payments_listing_id_kind_status_idx" ON "listing_payments"("listing_id", "kind", "status");

-- CreateIndex
CREATE INDEX "listing_payments_user_id_created_at_idx" ON "listing_payments"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "private_listings_seller_id_created_at_idx" ON "private_listings"("seller_id", "created_at");

-- AddForeignKey
ALTER TABLE "private_listings" ADD CONSTRAINT "private_listings_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_payments" ADD CONSTRAINT "listing_payments_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "private_listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_payments" ADD CONSTRAINT "listing_payments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Написано вручную: объявления, одобренные до платного размещения, остаются в каталоге.
UPDATE "private_listings" SET "published_at" = COALESCE("moderated_at", "created_at") WHERE "status" = 'approved';

ALTER TABLE "listing_payments" ADD CONSTRAINT "listing_payments_amount_check" CHECK ("amount_kgs" > 0);
