-- Row level security on `event_payment_orders` (2026-11-27).
--
-- Migration 0040 created the table without it, against the rule in
-- AGENTS.md §5 ("ENABLE ROW LEVEL SECURITY for every new table"), and
-- `database.spec` › "has row level security on EVERY application table"
-- caught it. On Supabase the `public` schema is served through PostgREST with
-- the public `anon` key: without RLS, the guests' names, emails and phone
-- numbers held on paid orders would be readable by anyone with the project URL.
--
-- No policies, like every other table: the API (the table owner) is the only
-- reader and writer, and RLS with no policy denies everyone else.
--
-- A separate migration rather than an edit to 0040, because 0040 was already
-- applied to the local database and an applied migration is never edited
-- (AGENTS.md §5). Neither is applied to production.

ALTER TABLE "event_payment_orders" ENABLE ROW LEVEL SECURITY;
