-- The homepage hero's setting (owner, 2026-12-03: "showcase the campaign image
-- in hero section and also that option should be enable from admin portal";
-- chose a switch in Admin → Settings and "Campaign spotlight").
--
-- One row in `settings`, like the organisation rows 0023 added. Off by
-- default, so applying this changes nothing a visitor sees until someone
-- turns it on in Admin → Settings → Homepage.
--
-- PUBLIC (`is_public`): the home page reads it through `GET /settings/public`.
-- It says only whether the hero spotlights a campaign; which campaign is not
-- stored — it is the first featured campaign taking donations
-- (`packages/validation/src/domain/homepage-hero.ts`).
--
-- Needed before the API that knows this key is deployed: Admin → Settings
-- refuses to open while a known setting has no row ("These settings are not
-- present in the database"). ON CONFLICT DO NOTHING, so the seed may have
-- inserted it first. `settings` already has row level security.
--
-- Not applied to production.

INSERT INTO "settings" ("key", "value", "category", "description", "is_public")
VALUES (
  'homepage_hero',
  '{"showCampaign": false}'::jsonb,
  'homepage',
  'Whether the homepage hero spotlights the first featured campaign taking donations (its photo, title and summary), instead of the foundation''s own photo and headline.',
  true
)
ON CONFLICT ("key") DO NOTHING;
