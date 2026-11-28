-- A receipt freezes everything it prints (owner, 2026-11-23).
--
-- Until now only the registration number was frozen at issue; the
-- organisation's name, address, PAN, 80G and 12A were read from the live
-- settings every time a receipt was drawn, so editing Admin -> Settings changed
-- receipts already sent. These columns hold the rest as it stood at issue,
-- with what the Indian receipt standard adds: the 80G validity (inside the
-- organisation snapshot), the donor's address and PAN, and the mode of payment.
--
-- All nullable, and no backfill: a NULL organisation_snapshot marks a receipt
-- issued before this migration, which keeps being drawn from the live settings
-- exactly as before. Filling it from today's settings would be guessing what
-- that donor was actually sent.
--
-- registration_number widens from 64 to the 120 characters Admin -> Settings
-- accepts: a longer value made the insert fail inside the payment-capture
-- transaction.

ALTER TABLE "receipts" ALTER COLUMN "registration_number" TYPE varchar(120);
--> statement-breakpoint
ALTER TABLE "receipts" ADD COLUMN IF NOT EXISTS "organisation_snapshot" jsonb;
--> statement-breakpoint
ALTER TABLE "receipts" ADD COLUMN IF NOT EXISTS "donor_address" text;
--> statement-breakpoint
ALTER TABLE "receipts" ADD COLUMN IF NOT EXISTS "donor_phone_masked" varchar(24);
--> statement-breakpoint
ALTER TABLE "receipts" ADD COLUMN IF NOT EXISTS "donor_pan_masked" varchar(16);
--> statement-breakpoint
ALTER TABLE "receipts" ADD COLUMN IF NOT EXISTS "payment_mode" varchar(64);
--> statement-breakpoint
-- Only the MASKED PAN may be stored on a receipt (ABCDE••••F). A full PAN
-- always contains four digits, so "no digits" is a check that cannot be
-- satisfied by one — and, being ASCII, it cannot misfire on encoding and roll
-- back a capture.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'receipts_donor_pan_masked_no_digits') THEN
    ALTER TABLE "receipts" ADD CONSTRAINT "receipts_donor_pan_masked_no_digits"
      CHECK ("donor_pan_masked" IS NULL OR "donor_pan_masked" !~ '[0-9]');
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'receipts_organisation_snapshot_object') THEN
    ALTER TABLE "receipts" ADD CONSTRAINT "receipts_organisation_snapshot_object"
      CHECK ("organisation_snapshot" IS NULL OR jsonb_typeof("organisation_snapshot") = 'object');
  END IF;
END $$;
