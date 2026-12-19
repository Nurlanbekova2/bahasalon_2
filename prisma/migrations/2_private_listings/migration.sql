-- CreateEnum
CREATE TYPE "listing_status" AS ENUM ('pending', 'approved', 'rejected');

-- CreateTable
CREATE TABLE "private_listings" (
    "id" UUID NOT NULL,
    "status" "listing_status" NOT NULL DEFAULT 'pending',
    "brand" VARCHAR(50) NOT NULL,
    "model" VARCHAR(80) NOT NULL,
    "year" INTEGER NOT NULL,
    "mileage_km" INTEGER NOT NULL,
    "price_usd" DECIMAL(12,2) NOT NULL,
    "engine_type" "engine_type" NOT NULL,
    "transmission" "transmission",
    "drive_type" "drive_type",
    "city" VARCHAR(50) NOT NULL,
    "description" TEXT,
    "seller_name" VARCHAR(150) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "moderated_by" UUID,
    "moderated_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "private_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listing_photos" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "content_type" VARCHAR(20) NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "listing_photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "private_listings_status_created_at_idx" ON "private_listings"("status", "created_at");

-- CreateIndex
CREATE INDEX "private_listings_moderated_by_idx" ON "private_listings"("moderated_by");

-- CreateIndex
CREATE INDEX "listing_photos_listing_id_sort_order_idx" ON "listing_photos"("listing_id", "sort_order");

-- AddForeignKey
ALTER TABLE "private_listings" ADD CONSTRAINT "private_listings_moderated_by_fkey" FOREIGN KEY ("moderated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listing_photos" ADD CONSTRAINT "listing_photos_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "private_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Написано вручную: Prisma не описывает CHECK в schema.prisma
ALTER TABLE "private_listings" ADD CONSTRAINT "private_listings_values_check"
  CHECK ("price_usd" > 0 AND "mileage_km" >= 0 AND "year" >= 1950);
