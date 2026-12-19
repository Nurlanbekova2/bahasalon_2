-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('CLIENT', 'OWNER', 'BRANCH_MANAGER', 'ADMIN', 'SALES_MANAGER', 'APPRAISER', 'CREDIT_SPECIALIST', 'LOGISTICIAN');

-- CreateEnum
CREATE TYPE "body_type" AS ENUM ('SEDAN', 'SUV', 'CROSSOVER', 'MINIVAN', 'PICKUP', 'COUPE');

-- CreateEnum
CREATE TYPE "engine_type" AS ENUM ('PETROL', 'HYBRID', 'ELECTRIC', 'DIESEL');

-- CreateEnum
CREATE TYPE "transmission" AS ENUM ('AUTOMATIC', 'ROBOT', 'CVT', 'MANUAL');

-- CreateEnum
CREATE TYPE "drive_type" AS ENUM ('FWD', 'RWD', 'AWD');

-- CreateEnum
CREATE TYPE "vehicle_status" AS ENUM ('IN_STOCK', 'IN_TRANSIT', 'LOCKED_FOR_PAYMENT', 'RESERVED', 'SOLD');

-- CreateEnum
CREATE TYPE "vehicle_media_type" AS ENUM ('PHOTO_EXTERIOR', 'PHOTO_INTERIOR', 'VIDEO_REVIEW', 'INSPECTION_REPORT');

-- CreateEnum
CREATE TYPE "logistics_stage" AS ENUM ('PURCHASED', 'SHIPPED', 'AT_BORDER', 'CUSTOMS_CLEARANCE', 'ARRIVED_AT_BRANCH');

-- CreateEnum
CREATE TYPE "transaction_type" AS ENUM ('INCOME', 'EXPENSE');

-- CreateEnum
CREATE TYPE "transaction_category" AS ENUM ('BOOKING_DEPOSIT', 'FULL_PAYMENT', 'BANK_CREDIT_TRANCHE', 'REFUND', 'LOGISTICS_EXPENSE', 'OPERATIONAL_EXPENSE');

-- CreateEnum
CREATE TYPE "payment_method" AS ENUM ('QR_ELQR', 'CARD_ONLINE', 'CASH_KGS', 'CASH_USD', 'BANK_TRANSFER');

-- CreateEnum
CREATE TYPE "transaction_status" AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "booking_status" AS ENUM ('PAYMENT_LOCK', 'ACTIVE', 'EXPIRED', 'CONVERTED_TO_SALE', 'CANCELLED');

-- CreateEnum
CREATE TYPE "lead_type" AS ENUM ('BUY_REQUEST', 'TEST_DRIVE', 'FIELD_INSPECTION', 'CREDIT_APPLY', 'TRADE_IN', 'AI_CONSULTATION');

-- CreateEnum
CREATE TYPE "lead_stage" AS ENUM ('NEW', 'IN_PROGRESS', 'MEETING_SCHEDULED', 'OFFER_SENT', 'WON', 'LOST');

-- CreateEnum
CREATE TYPE "test_drive_format" AS ENUM ('AT_BRANCH', 'FIELD_VISIT');

-- CreateEnum
CREATE TYPE "test_drive_status" AS ENUM ('SCHEDULED', 'COMPLETED', 'NO_SHOW', 'CANCELLED');

-- CreateEnum
CREATE TYPE "financing_type" AS ENUM ('CLASSIC_CREDIT', 'ISLAMIC_INSTALLMENT');

-- CreateEnum
CREATE TYPE "credit_bank_status" AS ENUM ('DRAFT', 'SENT_TO_BANK', 'APPROVED', 'REJECTED', 'ISSUED');

-- CreateEnum
CREATE TYPE "trade_in_status" AS ENUM ('AI_EVALUATED', 'INSPECTION_SCHEDULED', 'OFFER_MADE', 'BOUGHT_OUT', 'REJECTED');

-- CreateEnum
CREATE TYPE "language" AS ENUM ('RU', 'KY');

-- CreateEnum
CREATE TYPE "chat_sender" AS ENUM ('USER', 'AI_ASSISTANT');

-- CreateEnum
CREATE TYPE "publication_type" AS ENUM ('PROMOTION', 'NEWS');

-- CreateTable
CREATE TABLE "branches" (
    "id" UUID NOT NULL,
    "name_ru" VARCHAR(150) NOT NULL,
    "name_ky" VARCHAR(150) NOT NULL,
    "city" VARCHAR(50) NOT NULL,
    "address_ru" TEXT NOT NULL,
    "address_ky" TEXT NOT NULL,
    "coordinates" VARCHAR(50),
    "phone" VARCHAR(30) NOT NULL,
    "working_hours" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "role" "user_role" NOT NULL,
    "branch_id" UUID,
    "full_name" VARCHAR(150) NOT NULL,
    "phone" VARCHAR(20) NOT NULL,
    "email" VARCHAR(120),
    "password_hash" VARCHAR(255) NOT NULL,
    "telegram_chat_id" BIGINT,
    "is_on_shift" BOOLEAN NOT NULL DEFAULT false,
    "two_factor_enabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(50) NOT NULL,
    "entity_id" UUID NOT NULL,
    "old_value" JSONB,
    "new_value" JSONB,
    "ip_address" VARCHAR(45) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicles" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "vin" VARCHAR(17) NOT NULL,
    "brand" VARCHAR(50) NOT NULL,
    "model" VARCHAR(80) NOT NULL,
    "generation" VARCHAR(80),
    "year" INTEGER NOT NULL,
    "body_type" "body_type" NOT NULL,
    "engine_type" "engine_type" NOT NULL,
    "engine_volume" DECIMAL(4,1) NOT NULL,
    "transmission" "transmission" NOT NULL,
    "drive_type" "drive_type" NOT NULL,
    "mileage_km" INTEGER NOT NULL DEFAULT 0,
    "color_ru" VARCHAR(50) NOT NULL,
    "color_ky" VARCHAR(50) NOT NULL,
    "trim_name" VARCHAR(100) NOT NULL,
    "specs_json" JSONB NOT NULL,
    "price_usd" DECIMAL(12,2) NOT NULL,
    "discount_usd" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "deposit_amount_usd" DECIMAL(10,2) NOT NULL,
    "status" "vehicle_status" NOT NULL DEFAULT 'IN_STOCK',
    "is_hot_deal" BOOLEAN NOT NULL DEFAULT false,
    "has_3d_model" BOOLEAN NOT NULL DEFAULT false,
    "model_3d_url" VARCHAR(255),
    "seo_slug" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_media" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "type" "vehicle_media_type" NOT NULL,
    "url" VARCHAR(255) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "vehicle_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_logistics" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "logistician_id" UUID NOT NULL,
    "current_stage" "logistics_stage" NOT NULL,
    "origin_country" VARCHAR(80) NOT NULL,
    "current_location_note" VARCHAR(255),
    "estimated_arrival_date" DATE,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vehicle_logistics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_financials" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "purchase_price_usd" DECIMAL(12,2) NOT NULL,
    "logistics_cost_usd" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "customs_duty_usd" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "prep_cost_usd" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_cost_usd" DECIMAL(12,2) NOT NULL,
    "manager_bonus_usd" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "net_profit_usd" DECIMAL(12,2) NOT NULL DEFAULT 0,

    CONSTRAINT "vehicle_financials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "vehicle_id" UUID,
    "client_id" UUID,
    "type" "transaction_type" NOT NULL,
    "category" "transaction_category" NOT NULL,
    "amount_usd" DECIMAL(12,2) NOT NULL,
    "amount_kgs" DECIMAL(14,2) NOT NULL,
    "applied_exchange_rate" DECIMAL(8,4) NOT NULL,
    "payment_method" "payment_method" NOT NULL,
    "gateway_transaction_id" VARCHAR(150),
    "status" "transaction_status" NOT NULL DEFAULT 'PENDING',
    "receipt_pdf_url" VARCHAR(255),
    "comment" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exchange_rates" (
    "id" UUID NOT NULL,
    "nbkr_rate" DECIMAL(8,4) NOT NULL,
    "salon_rate" DECIMAL(8,4) NOT NULL,
    "updated_by" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exchange_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookings" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "transaction_id" UUID,
    "status" "booking_status" NOT NULL,
    "lock_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "booking_expires_at" TIMESTAMPTZ(3),
    "contract_pdf_url" VARCHAR(255),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_waitlists" (
    "id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "is_notified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vehicle_waitlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "vehicle_id" UUID,
    "assigned_staff_id" UUID,
    "lead_type" "lead_type" NOT NULL,
    "stage" "lead_stage" NOT NULL DEFAULT 'NEW',
    "telegram_message_ids" JSONB,
    "sla_escalated" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "taken_at" TIMESTAMPTZ(3),

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_drives" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "manager_id" UUID,
    "format" "test_drive_format" NOT NULL,
    "client_address" TEXT,
    "scheduled_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "test_drive_status" NOT NULL DEFAULT 'SCHEDULED',

    CONSTRAINT "test_drives_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_applications" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "vehicle_id" UUID NOT NULL,
    "credit_specialist_id" UUID,
    "bank_partner" VARCHAR(100) NOT NULL,
    "financing_type" "financing_type" NOT NULL,
    "down_payment_usd" DECIMAL(12,2) NOT NULL,
    "term_months" INTEGER NOT NULL,
    "monthly_payment_usd" DECIMAL(10,2) NOT NULL,
    "passport_scan_encrypted_url" VARCHAR(255),
    "bank_status" "credit_bank_status" NOT NULL DEFAULT 'DRAFT',

    CONSTRAINT "credit_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trade_in_requests" (
    "id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "client_id" UUID NOT NULL,
    "appraiser_id" UUID,
    "target_vehicle_id" UUID,
    "client_car_brand" VARCHAR(50) NOT NULL,
    "client_car_model" VARCHAR(80) NOT NULL,
    "client_car_year" INTEGER NOT NULL,
    "client_car_mileage" INTEGER NOT NULL,
    "client_car_vin" VARCHAR(17),
    "client_photos" JSONB NOT NULL,
    "ai_estimated_min_usd" DECIMAL(12,2),
    "ai_estimated_max_usd" DECIMAL(12,2),
    "ai_reasoning_ru" TEXT,
    "ai_reasoning_ky" TEXT,
    "inspection_checklist_json" JSONB,
    "final_buyout_price_usd" DECIMAL(12,2),
    "created_stock_vehicle_id" UUID,
    "status" "trade_in_status" NOT NULL,

    CONSTRAINT "trade_in_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_chat_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "session_token" VARCHAR(120) NOT NULL,
    "language" "language" NOT NULL DEFAULT 'RU',
    "extracted_preferences" JSONB,
    "recommended_vehicle_ids" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_chat_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_chat_messages" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "sender" "chat_sender" NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotions_news" (
    "id" UUID NOT NULL,
    "branch_id" UUID,
    "type" "publication_type" NOT NULL,
    "title_ru" VARCHAR(200) NOT NULL,
    "title_ky" VARCHAR(200) NOT NULL,
    "content_ru" TEXT NOT NULL,
    "content_ky" TEXT NOT NULL,
    "banner_url" VARCHAR(255) NOT NULL,
    "valid_until" TIMESTAMPTZ(3),
    "is_published" BOOLEAN NOT NULL DEFAULT false,
    "seo_slug" VARCHAR(200) NOT NULL,

    CONSTRAINT "promotions_news_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "users_telegram_chat_id_key" ON "users"("telegram_chat_id");

-- CreateIndex
CREATE INDEX "users_branch_id_role_is_on_shift_idx" ON "users"("branch_id", "role", "is_on_shift");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_created_at_idx" ON "audit_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_vin_key" ON "vehicles"("vin");

-- CreateIndex
CREATE UNIQUE INDEX "vehicles_seo_slug_key" ON "vehicles"("seo_slug");

-- CreateIndex
CREATE INDEX "vehicles_status_branch_id_idx" ON "vehicles"("status", "branch_id");

-- CreateIndex
CREATE INDEX "vehicles_status_created_at_idx" ON "vehicles"("status", "created_at");

-- CreateIndex
CREATE INDEX "vehicles_status_price_usd_idx" ON "vehicles"("status", "price_usd");

-- CreateIndex
CREATE INDEX "vehicles_brand_model_year_idx" ON "vehicles"("brand", "model", "year");

-- CreateIndex
CREATE INDEX "vehicles_branch_id_idx" ON "vehicles"("branch_id");

-- CreateIndex
CREATE INDEX "vehicle_media_vehicle_id_sort_order_idx" ON "vehicle_media"("vehicle_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_logistics_vehicle_id_key" ON "vehicle_logistics"("vehicle_id");

-- CreateIndex
CREATE INDEX "vehicle_logistics_logistician_id_current_stage_idx" ON "vehicle_logistics"("logistician_id", "current_stage");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_financials_vehicle_id_key" ON "vehicle_financials"("vehicle_id");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_gateway_transaction_id_key" ON "transactions"("gateway_transaction_id");

-- CreateIndex
CREATE INDEX "transactions_branch_id_created_at_idx" ON "transactions"("branch_id", "created_at");

-- CreateIndex
CREATE INDEX "transactions_vehicle_id_idx" ON "transactions"("vehicle_id");

-- CreateIndex
CREATE INDEX "transactions_client_id_idx" ON "transactions"("client_id");

-- CreateIndex
CREATE INDEX "transactions_status_created_at_idx" ON "transactions"("status", "created_at");

-- CreateIndex
CREATE INDEX "exchange_rates_created_at_idx" ON "exchange_rates"("created_at");

-- CreateIndex
CREATE INDEX "exchange_rates_updated_by_idx" ON "exchange_rates"("updated_by");

-- CreateIndex
CREATE UNIQUE INDEX "bookings_transaction_id_key" ON "bookings"("transaction_id");

-- CreateIndex
CREATE INDEX "bookings_vehicle_id_idx" ON "bookings"("vehicle_id");

-- CreateIndex
CREATE INDEX "bookings_client_id_created_at_idx" ON "bookings"("client_id", "created_at");

-- CreateIndex
CREATE INDEX "bookings_status_lock_expires_at_idx" ON "bookings"("status", "lock_expires_at");

-- CreateIndex
CREATE INDEX "bookings_status_booking_expires_at_idx" ON "bookings"("status", "booking_expires_at");

-- CreateIndex
CREATE INDEX "vehicle_waitlists_client_id_idx" ON "vehicle_waitlists"("client_id");

-- CreateIndex
CREATE UNIQUE INDEX "vehicle_waitlists_vehicle_id_client_id_key" ON "vehicle_waitlists"("vehicle_id", "client_id");

-- CreateIndex
CREATE INDEX "leads_branch_id_stage_created_at_idx" ON "leads"("branch_id", "stage", "created_at");

-- CreateIndex
CREATE INDEX "leads_assigned_staff_id_stage_idx" ON "leads"("assigned_staff_id", "stage");

-- CreateIndex
CREATE INDEX "leads_client_id_idx" ON "leads"("client_id");

-- CreateIndex
CREATE INDEX "leads_vehicle_id_idx" ON "leads"("vehicle_id");

-- CreateIndex
CREATE INDEX "leads_stage_sla_escalated_created_at_idx" ON "leads"("stage", "sla_escalated", "created_at");

-- CreateIndex
CREATE INDEX "test_drives_lead_id_idx" ON "test_drives"("lead_id");

-- CreateIndex
CREATE INDEX "test_drives_vehicle_id_scheduled_at_idx" ON "test_drives"("vehicle_id", "scheduled_at");

-- CreateIndex
CREATE INDEX "test_drives_manager_id_scheduled_at_idx" ON "test_drives"("manager_id", "scheduled_at");

-- CreateIndex
CREATE INDEX "credit_applications_lead_id_idx" ON "credit_applications"("lead_id");

-- CreateIndex
CREATE INDEX "credit_applications_client_id_idx" ON "credit_applications"("client_id");

-- CreateIndex
CREATE INDEX "credit_applications_vehicle_id_idx" ON "credit_applications"("vehicle_id");

-- CreateIndex
CREATE INDEX "credit_applications_credit_specialist_id_bank_status_idx" ON "credit_applications"("credit_specialist_id", "bank_status");

-- CreateIndex
CREATE UNIQUE INDEX "trade_in_requests_created_stock_vehicle_id_key" ON "trade_in_requests"("created_stock_vehicle_id");

-- CreateIndex
CREATE INDEX "trade_in_requests_lead_id_idx" ON "trade_in_requests"("lead_id");

-- CreateIndex
CREATE INDEX "trade_in_requests_client_id_idx" ON "trade_in_requests"("client_id");

-- CreateIndex
CREATE INDEX "trade_in_requests_appraiser_id_status_idx" ON "trade_in_requests"("appraiser_id", "status");

-- CreateIndex
CREATE INDEX "trade_in_requests_target_vehicle_id_idx" ON "trade_in_requests"("target_vehicle_id");

-- CreateIndex
CREATE UNIQUE INDEX "ai_chat_sessions_session_token_key" ON "ai_chat_sessions"("session_token");

-- CreateIndex
CREATE INDEX "ai_chat_sessions_user_id_created_at_idx" ON "ai_chat_sessions"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "ai_chat_messages_session_id_created_at_idx" ON "ai_chat_messages"("session_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "promotions_news_seo_slug_key" ON "promotions_news"("seo_slug");

-- CreateIndex
CREATE INDEX "promotions_news_is_published_type_idx" ON "promotions_news"("is_published", "type");

-- CreateIndex
CREATE INDEX "promotions_news_branch_id_idx" ON "promotions_news"("branch_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_media" ADD CONSTRAINT "vehicle_media_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_logistics" ADD CONSTRAINT "vehicle_logistics_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_logistics" ADD CONSTRAINT "vehicle_logistics_logistician_id_fkey" FOREIGN KEY ("logistician_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_financials" ADD CONSTRAINT "vehicle_financials_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exchange_rates" ADD CONSTRAINT "exchange_rates_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_waitlists" ADD CONSTRAINT "vehicle_waitlists_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vehicle_waitlists" ADD CONSTRAINT "vehicle_waitlists_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_assigned_staff_id_fkey" FOREIGN KEY ("assigned_staff_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_drives" ADD CONSTRAINT "test_drives_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_drives" ADD CONSTRAINT "test_drives_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_drives" ADD CONSTRAINT "test_drives_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_applications" ADD CONSTRAINT "credit_applications_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_applications" ADD CONSTRAINT "credit_applications_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_applications" ADD CONSTRAINT "credit_applications_vehicle_id_fkey" FOREIGN KEY ("vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_applications" ADD CONSTRAINT "credit_applications_credit_specialist_id_fkey" FOREIGN KEY ("credit_specialist_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trade_in_requests" ADD CONSTRAINT "trade_in_requests_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trade_in_requests" ADD CONSTRAINT "trade_in_requests_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trade_in_requests" ADD CONSTRAINT "trade_in_requests_appraiser_id_fkey" FOREIGN KEY ("appraiser_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trade_in_requests" ADD CONSTRAINT "trade_in_requests_target_vehicle_id_fkey" FOREIGN KEY ("target_vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trade_in_requests" ADD CONSTRAINT "trade_in_requests_created_stock_vehicle_id_fkey" FOREIGN KEY ("created_stock_vehicle_id") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_chat_sessions" ADD CONSTRAINT "ai_chat_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_chat_messages" ADD CONSTRAINT "ai_chat_messages_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "ai_chat_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions_news" ADD CONSTRAINT "promotions_news_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ═════════════════════════════════════════════════════════════
-- Ниже написано вручную: Prisma не описывает это в schema.prisma.
-- ═════════════════════════════════════════════════════════════

-- Защита от двойной брони: одна незавершённая бронь на авто
CREATE UNIQUE INDEX "bookings_one_open_per_vehicle" ON "bookings"("vehicle_id")
  WHERE "status" IN ('PAYMENT_LOCK', 'ACTIVE');

-- Один назначенный тест-драйв на слот для авто и для менеджера
CREATE UNIQUE INDEX "test_drives_vehicle_slot" ON "test_drives"("vehicle_id", "scheduled_at")
  WHERE "status" = 'SCHEDULED';
CREATE UNIQUE INDEX "test_drives_manager_slot" ON "test_drives"("manager_id", "scheduled_at")
  WHERE "status" = 'SCHEDULED';

-- Проверки значений
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_amounts_check"
  CHECK ("price_usd" >= 0 AND "discount_usd" BETWEEN 0 AND "price_usd" AND "deposit_amount_usd" >= 0 AND "mileage_km" >= 0);
ALTER TABLE "vehicle_financials" ADD CONSTRAINT "vehicle_financials_total_check"
  CHECK ("total_cost_usd" = "purchase_price_usd" + "logistics_cost_usd" + "customs_duty_usd" + "prep_cost_usd");
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_amounts_check"
  CHECK ("amount_usd" > 0 AND "amount_kgs" > 0 AND "applied_exchange_rate" > 0);
ALTER TABLE "exchange_rates" ADD CONSTRAINT "exchange_rates_positive_check"
  CHECK ("nbkr_rate" > 0 AND "salon_rate" > 0);
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_active_expiry_check"
  CHECK ("status" <> 'ACTIVE' OR "booking_expires_at" IS NOT NULL);
ALTER TABLE "test_drives" ADD CONSTRAINT "test_drives_field_address_check"
  CHECK ("format" <> 'FIELD_VISIT' OR "client_address" IS NOT NULL);
ALTER TABLE "credit_applications" ADD CONSTRAINT "credit_applications_terms_check"
  CHECK ("term_months" BETWEEN 6 AND 60 AND "down_payment_usd" >= 0 AND "monthly_payment_usd" >= 0);
ALTER TABLE "trade_in_requests" ADD CONSTRAINT "trade_in_requests_estimate_check"
  CHECK ("ai_estimated_min_usd" <= "ai_estimated_max_usd");

-- Неизменяемый журнал аудита
CREATE FUNCTION "audit_logs_immutable"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only (% is forbidden)', TG_OP;
END;
$$;
CREATE TRIGGER "audit_logs_no_change" BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION "audit_logs_immutable"();
CREATE TRIGGER "audit_logs_no_truncate" BEFORE TRUNCATE ON "audit_logs"
  FOR EACH STATEMENT EXECUTE FUNCTION "audit_logs_immutable"();
