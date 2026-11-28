-- An 80G claim on a donation (owner, 2026-11-27).
--
-- A donor may now give the PAN and postal address Form 10BD reports, either
-- at checkout ("I want to claim 80G tax relief") or after paying, from the
-- donation's page. They are stored HERE, on the donation, and never on the
-- donor's account: checkout is unauthenticated and attaches to an existing
-- account without changing it (Phase 12), and a donation is the unit Form
-- 10BD reports. The donor profile's PAN stays the fallback.
--
-- tax_id_number is AES-256-GCM ciphertext written by the API
-- (FieldEncryptionService, associated data 'donations.tax_id_number'); the
-- database refuses anything else. The other columns are either all empty or
-- complete. No backfill: nothing has ever been written here.
--
-- tax_id_captured existed since 0000 "for the Form 10BD readiness view" and
-- was never written. It now means exactly "this donation carries its own PAN",
-- and a CHECK keeps it so.

ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_id_type" "tax_id_type";
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_id_number" text;
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_name" varchar(200);
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_address_line1" varchar(160);
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_address_line2" varchar(160);
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_city" varchar(80);
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_state" varchar(80);
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_postal_code" varchar(6);
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_details_source" varchar(16);
--> statement-breakpoint
ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "tax_details_at" timestamp with time zone;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'donations_tax_id_encrypted') THEN
    ALTER TABLE "donations" ADD CONSTRAINT "donations_tax_id_encrypted"
      CHECK ("tax_id_number" IS NULL OR "tax_id_number" LIKE 'enc:%');
  END IF;
END $$;
--> statement-breakpoint
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'donations_tax_details_complete') THEN
    ALTER TABLE "donations" ADD CONSTRAINT "donations_tax_details_complete"
      CHECK (
        (
          "tax_id_type" IS NULL AND "tax_id_number" IS NULL AND "tax_name" IS NULL
          AND "tax_address_line1" IS NULL AND "tax_address_line2" IS NULL
          AND "tax_city" IS NULL AND "tax_state" IS NULL AND "tax_postal_code" IS NULL
          AND "tax_details_source" IS NULL AND "tax_details_at" IS NULL
        )
        OR (
          "tax_id_type" = 'pan' AND "tax_id_number" IS NOT NULL AND "tax_name" IS NOT NULL
          AND "tax_address_line1" IS NOT NULL AND "tax_city" IS NOT NULL
          AND "tax_state" IS NOT NULL AND "tax_postal_code" ~ '^[1-9][0-9]{5}$'
          AND "tax_details_source" IN ('checkout', 'after_payment')
          AND "tax_details_at" IS NOT NULL
        )
      );
  END IF;
END $$;
--> statement-breakpoint
-- Data-dependent: nothing has ever set tax_id_captured, and the constraint
-- below would make any such row unexplainable. Stop rather than guess.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'donations_tax_id_captured_matches') THEN
    IF EXISTS (SELECT 1 FROM "donations" WHERE "tax_id_captured" AND "tax_id_number" IS NULL) THEN
      RAISE EXCEPTION 'donations.tax_id_captured is set on a donation with no PAN of its own; resolve it before applying 0039';
    END IF;
    ALTER TABLE "donations" ADD CONSTRAINT "donations_tax_id_captured_matches"
      CHECK ("tax_id_captured" = ("tax_id_number" IS NOT NULL));
  END IF;
END $$;
