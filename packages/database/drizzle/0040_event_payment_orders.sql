-- Paid event orders (owner, 2026-11-27: "Book it, else flag for refund").
--
-- An event's Razorpay order is captured at once (payment_capture: 1), but the
-- booking used to be created only when the guest's browser reported success.
-- A guest whose browser closed after paying, or who paid while the event
-- filled or closed, was charged with no booking — and the webhook, which only
-- knew donations, logged "captured for unknown order" and stopped.
--
-- Each order is now recorded HERE with what the guest entered, so the server
-- can complete the booking from Razorpay's own confirmation (webhook or
-- reconciliation) through the same registration path, under the same event
-- lock and checks. When it cannot (full, closed, deadline passed), the order
-- is 'needs_review' with the reason and appears under Admin → Payment
-- exceptions for a person to refund. No money moves without a person.
--
-- status: created → registered | needs_review | abandoned (never paid, after
-- a day). email_verified_at: when a guest's email was verified by OTP for this
-- order, so a booking completed later is not refused for an expired code.
-- The email, name and phone are the same personal data the booking itself
-- holds, kept for the same purpose.

CREATE TABLE IF NOT EXISTS "event_payment_orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "provider_order_id" varchar(64) NOT NULL,
  "event_id" uuid NOT NULL,
  "donor_id" uuid,
  "email" varchar(255) NOT NULL,
  "full_name" varchar(200) NOT NULL,
  "phone" varchar(20),
  "attendee_count" integer NOT NULL,
  "attendees" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "function_name" varchar(120),
  "amount" integer NOT NULL,
  "currency" varchar(3) DEFAULT 'INR' NOT NULL,
  "email_verified_at" timestamp with time zone,
  "status" varchar(16) DEFAULT 'created' NOT NULL,
  "provider_payment_id" varchar(64),
  "registration_id" uuid,
  "review_reason" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "event_payment_orders_status_check"
    CHECK ("status" IN ('created', 'registered', 'needs_review', 'abandoned')),
  CONSTRAINT "event_payment_orders_attendee_count_check"
    CHECK ("attendee_count" BETWEEN 1 AND 4),
  CONSTRAINT "event_payment_orders_amount_positive" CHECK ("amount" > 0)
);
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'event_payment_orders_event_id_fk') THEN
    ALTER TABLE "event_payment_orders"
      ADD CONSTRAINT "event_payment_orders_event_id_fk"
      FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE RESTRICT;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'event_payment_orders_donor_id_fk') THEN
    ALTER TABLE "event_payment_orders"
      ADD CONSTRAINT "event_payment_orders_donor_id_fk"
      FOREIGN KEY ("donor_id") REFERENCES "donors"("id") ON DELETE SET NULL;
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'event_payment_orders_registration_id_fk') THEN
    ALTER TABLE "event_payment_orders"
      ADD CONSTRAINT "event_payment_orders_registration_id_fk"
      FOREIGN KEY ("registration_id") REFERENCES "event_registrations"("id") ON DELETE SET NULL;
  END IF;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "event_payment_orders_order_unique"
  ON "event_payment_orders" ("provider_order_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "event_payment_orders_payment_unique"
  ON "event_payment_orders" ("provider_payment_id")
  WHERE "provider_payment_id" IS NOT NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "event_payment_orders_status_created_idx"
  ON "event_payment_orders" ("status", "created_at");
