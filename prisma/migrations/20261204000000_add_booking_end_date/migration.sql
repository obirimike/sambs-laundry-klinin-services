-- Add optional end date to Booking for multi-day service durations.
-- Nullable so existing single-day bookings continue to work seamlessly.
ALTER TABLE "Booking" ADD COLUMN IF NOT EXISTS "preferredEndDate" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "Booking_preferredEndDate_idx" ON "Booking"("preferredEndDate");
