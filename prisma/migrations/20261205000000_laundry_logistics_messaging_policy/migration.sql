-- Migration: 20261205000000_laundry_logistics_messaging_policy
-- Adds:
--   1. Laundry-specific pickup/delivery stage tracking & garment/bag checklist on Booking.
--   2. BookingMessage table for auditable per-booking chat between Customer, Admin, and Supervisor.
--   3. BookingPolicy singleton table for admin-configured reschedule/cancellation cutoff controls.

DO $$ BEGIN
  CREATE TYPE "LaundryStage" AS ENUM (
    'AWAITING_PICKUP',
    'PICKED_UP',
    'WASHING_TREATING',
    'IRONING_PACKAGING',
    'OUT_FOR_DELIVERY',
    'DELIVERED'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Booking"
  ADD COLUMN IF NOT EXISTS "laundryStage" "LaundryStage",
  ADD COLUMN IF NOT EXISTS "laundryBagCount" INTEGER,
  ADD COLUMN IF NOT EXISTS "laundryTagCodes" TEXT,
  ADD COLUMN IF NOT EXISTS "laundryItems" JSONB,
  ADD COLUMN IF NOT EXISTS "laundryStageHistory" JSONB;

CREATE INDEX IF NOT EXISTS "Booking_laundryStage_idx" ON "Booking"("laundryStage");

CREATE TABLE IF NOT EXISTS "BookingMessage" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "senderRole" "UserRole" NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "BookingMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BookingMessage_bookingId_createdAt_idx" ON "BookingMessage"("bookingId", "createdAt");
CREATE INDEX IF NOT EXISTS "BookingMessage_senderId_idx" ON "BookingMessage"("senderId");

DO $$ BEGIN
  ALTER TABLE "BookingMessage"
    ADD CONSTRAINT "BookingMessage_bookingId_fkey"
    FOREIGN KEY ("bookingId") REFERENCES "Booking"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "BookingMessage"
    ADD CONSTRAINT "BookingMessage_senderId_fkey"
    FOREIGN KEY ("senderId") REFERENCES "User"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "BookingPolicy" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "allowCustomerReschedule" BOOLEAN NOT NULL DEFAULT true,
  "rescheduleCutoffHours" INTEGER NOT NULL DEFAULT 24,
  "allowCustomerCancel" BOOLEAN NOT NULL DEFAULT true,
  "cancellationCutoffHours" INTEGER NOT NULL DEFAULT 24,
  "updatedById" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "BookingPolicy_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "BookingPolicy"
    ADD CONSTRAINT "BookingPolicy_updatedById_fkey"
    FOREIGN KEY ("updatedById") REFERENCES "User"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "BookingPolicy_updatedAt_idx" ON "BookingPolicy"("updatedAt");

INSERT INTO "BookingPolicy" (
  "id",
  "allowCustomerReschedule",
  "rescheduleCutoffHours",
  "allowCustomerCancel",
  "cancellationCutoffHours",
  "updatedAt"
)
VALUES ('default', true, 24, true, 24, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
