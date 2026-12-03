-- The homepage hero as slides (owner, 2026-12-03: "also admin csn select
-- multiple cmapign for the hero section and that will show in slides type";
-- chose the foundation's own slide first, then the campaigns, ordered by a
-- slide number on each campaign, auto-playing with controls).
--
-- MORE THAN ONE HERO CAMPAIGN: the partial unique index 0044 added, which
-- allowed one, is dropped. `is_hero` stays: each ticked campaign is a slide
-- while it is taking donations (the web shows at most five).
--
-- `hero_order`: the campaign's place among the slides, lower first; NULL
-- after the numbered ones. Like `featured_order`, set only while `is_hero`
-- (the admin form clears it when the tick is taken off). A plain partial
-- index serves the public list of hero campaigns.
--
-- `campaigns` already has row level security. Not applied to production.

DROP INDEX IF EXISTS "campaigns_single_hero_idx";
--> statement-breakpoint
ALTER TABLE "campaigns" ADD COLUMN IF NOT EXISTS "hero_order" integer;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "campaigns_hero_idx" ON "campaigns" ("hero_order") WHERE "is_hero" = true AND "deleted_at" IS NULL;
