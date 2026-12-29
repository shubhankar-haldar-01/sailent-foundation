-- The photo banner at the top of the interior pages (owner, 2026-12-05: "i
-- want this type desigin my whole website hero section image", with two
-- references: photos that fade into a cream centre around the title). The
-- owner chose "Admin uploads per page": up to four library images for each of
-- /campaigns, /programs, /stories, /events, /about, /team, /blog and /contact.
-- The homepage keeps its campaign slides and is not a banner page.
--
-- A JOIN TABLE, like `campaign_gallery` (0005), not a setting holding urls:
-- `media_id` references the library row, so an image a banner shows can be
-- neither deleted nor made private (ON DELETE RESTRICT, and the media usage
-- scan names it), and the order is a column rather than an array position.
--
-- `page` is a fixed list (CHECK): a page is a route in the code, not
-- something an administrator creates. `display_order` 0..3 caps a page at
-- four photos in the database itself, and the unique pair on it lets the API
-- replace a page's list without leaving two photos in one place.
--
-- Row level security with no policies, like every other table: the API (the
-- owner) is the only reader and writer (AGENTS.md §5). Not applied to
-- production.

CREATE TABLE IF NOT EXISTS "page_banner_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page" varchar(32) NOT NULL,
	"media_id" uuid NOT NULL,
	"display_order" smallint NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "page_banner_images_page_known" CHECK ("page" IN ('campaigns', 'programs', 'stories', 'events', 'about', 'team', 'blog', 'contact')),
	CONSTRAINT "page_banner_images_order_range" CHECK ("display_order" BETWEEN 0 AND 3)
);
--> statement-breakpoint
ALTER TABLE "page_banner_images" ADD CONSTRAINT "page_banner_images_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "page_banner_images" ADD CONSTRAINT "page_banner_images_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "page_banner_images_page_order_unique" ON "page_banner_images" USING btree ("page", "display_order");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "page_banner_images_page_media_unique" ON "page_banner_images" USING btree ("page", "media_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "page_banner_images_media_idx" ON "page_banner_images" USING btree ("media_id");
--> statement-breakpoint
ALTER TABLE "page_banner_images" ENABLE ROW LEVEL SECURITY;
