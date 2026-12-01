-- A phone number on a contact message (owner, 2026-12-01: "add Phone Number *
-- instead of this", of the contact form's "What is this about?" menu).
--
-- The public form now asks for the sender's mobile number, so staff can ring
-- back as well as write. The API normalises it with the shared `phoneSchema`
-- (`packages/validation`): the bare ten digits of an Indian mobile, without
-- +91 or a leading 0. The CHECK holds the database to the same shape.
--
-- NULLABLE, and no backfill: every message received before this migration was
-- sent without a number, and stays as it is. The API requires the number for
-- new messages; the column cannot, without inventing numbers for old rows.
--
-- `subject` is unchanged. The form no longer offers a choice, so new messages
-- are filed as 'general'; older messages keep the subject they were sent with.
--
-- Personal data, like the name and email beside it: shown to staff holding
-- `contact.read` in Admin → Messages, and to nobody else. The table already
-- has row level security (0023).
--
-- Not applied to production.

ALTER TABLE "contact_messages" ADD COLUMN IF NOT EXISTS "phone" varchar(10);
--> statement-breakpoint
ALTER TABLE "contact_messages" ADD CONSTRAINT "contact_messages_phone_check" CHECK ("phone" IS NULL OR "phone" ~ '^[6-9][0-9]{9}$');
