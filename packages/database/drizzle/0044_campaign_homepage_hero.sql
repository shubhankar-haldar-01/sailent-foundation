-- The homepage hero's campaign, chosen on the campaign itself (owner,
-- 2026-12-03: "instead of the chose the campaign for hero in setting page
-- should be in the individual campaign only in campaign page"; chose "One tick
-- on the campaign").
--
-- `campaigns.is_hero`: the campaign the home page hero spotlights — its photo,
-- title, "Donate to this campaign" — while it is taking donations. False for
-- every existing campaign, so applying this changes nothing a visitor sees.
--
-- AT MOST ONE: the partial unique index allows one live campaign with
-- `is_hero = true`. The API clears the flag from any other campaign in the
-- same transaction that sets it (`CampaignsService`), and the index stops two
-- simultaneous saves from both succeeding. A soft-deleted campaign is outside
-- the index; the public site never shows a deleted campaign.
--
-- The `homepage_hero` settings row that 0043 inserted is DELETED: the
-- switch it held lived in Admin → Settings, which no longer has one (the same
-- day). Nothing reads it now, and a settings row nothing reads is what the
-- closed key list in `settings.dto.ts` exists to prevent. 0043 is left as it
-- is (it was applied locally): applied in order, the two leave no row.
--
-- `campaigns` already has row level security. Not applied to production.

ALTER TABLE "campaigns" ADD COLUMN IF NOT EXISTS "is_hero" boolean NOT NULL DEFAULT false;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "campaigns_single_hero_idx" ON "campaigns" ("is_hero") WHERE "is_hero" = true AND "deleted_at" IS NULL;
--> statement-breakpoint
DELETE FROM "settings" WHERE "key" = 'homepage_hero';
