import { sql, type SQL } from 'drizzle-orm';

import type { ApiErrorDetail } from '@sailent/types';

import { namesImage } from './media-locks.js';

/**
 * WHERE A LIBRARY IMAGE IS USED (2026-11-28, owner: "go ahead with all").
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A library image that anything still uses can be neither deleted nor made
 * private. `findMediaUsages` is the one list of uses both refusals read, and
 * the media page shows. It scans every place an image can be used, in ONE
 * statement:
 *
 *   campaigns.cover_image                     the cover of a campaign
 *   campaign_gallery.media_id                 a campaign's gallery (by id)
 *   campaigns.description                     an image inside a campaign's story
 *   programs.cover_image                      the cover of a programme
 *   products.image                            a catalogue product's image
 *   blog_posts.featured_media_id              a post's featured image (by id)
 *   blog_posts.content                        an image inside an article
 *   events.cover_image, events.gallery        an event's cover and gallery
 *   success_stories.cover_image, .gallery     a story's cover and gallery
 *   team_members.photo_url                    a team member's photo
 *   impact_updates.cover_image                an impact update's cover
 *   impact_updates.images, .videos, .documents   its other media (as text)
 *   page_banner_images.media_id               an interior page's banner (by id)
 *
 * Text and jsonb columns are matched with `namesImage` — the SAME rule the
 * saves use when they lock the images a value names (`media-locks.ts`), so the
 * two sides cannot disagree about what counts. Drafts and archived records
 * count: they can come back. A record with `deleted_at` set does not — no page
 * or admin screen can reach it, and nothing brings it back (an archived
 * programme sets `deleted_at` and cannot be restored). A soft-deleted
 * campaign's leftover gallery rows are removed by the delete itself.
 *
 * NOT SCANNED, because they cannot hold a library reference today: page
 * sections and their revisions (every prop is `heading` or `limit`), the
 * settings, donor avatars (their own `donor-avatars/` prefix, no media row),
 * documents, campaign videos and the retired volunteer photos.
 *
 * ADDING A PLACE: a new column that can hold a library image must be added
 * here AND its save must lock the images it names (`lockMedia` /
 * `lockMediaNamedIn`) inside its write transaction. Either half alone reopens
 * the race the other closes.
 * ══════════════════════════════════════════════════════════════════════════
 */

/** The least of a database or a transaction this needs. */
interface ExecutesSql {
  execute(query: SQL): Promise<{ rows?: unknown[] }>;
}

/** A readable label for each place; `references` on the media page counts by it. */
export type UsageKind =
  | 'campaign cover'
  | 'campaign gallery'
  | 'campaign story image'
  | 'programme cover'
  | 'product image'
  | 'blog featured image'
  | 'blog article image'
  | 'event cover'
  | 'event gallery'
  | 'story cover'
  | 'story gallery'
  | 'team photo'
  | 'impact cover'
  | 'impact media'
  | 'page banner';

/** The record a use belongs to, named as the audit log names it. */
export type UsageEntityType =
  | 'campaign'
  | 'program'
  | 'product'
  | 'blog'
  | 'event'
  | 'story'
  | 'team_member'
  | 'impact_update'
  /** `entityId` is the banner row's id; the title names the page ('About'). */
  | 'page_banner';

/** One use: one record, one place in it. */
export interface MediaUsage {
  kind: UsageKind;
  entityType: UsageEntityType;
  entityId: string;
  /** The record's title (a team member's name, a product's name). */
  title: string;
  /** The record's own status: a draft or archived record still counts. */
  status: string;
  /** False only for a staff-only (private) campaign gallery item. */
  public: boolean;
  /** A plain sentence for a person: 'The cover of campaign “X”'. */
  description: string;
  /**
   * For an impact update only, which has no admin page of its own: the
   * record it belongs to, so the media page can link there instead (campaign
   * first, then programme, then event). Absent on every other use, and never
   * in a refusal's `details`.
   */
  parentType?: UsageParentType;
  parentId?: string;
}

/** What an impact update can belong to (`impact_updates_has_parent`). */
export type UsageParentType = 'campaign' | 'program' | 'event';

/**
 * The refusals. GENERIC ON PURPOSE: the exception filter logs every 4xx
 * message, and titles and team members' names must never be logged
 * (AGENTS.md §6). The uses travel only in `details`, which are not logged.
 */
export const MEDIA_IN_USE = "This image is in use, so it can't be deleted.";
export const MEDIA_SHOWN = "This image is shown on the site, so it can't be made private.";

/** The `code` of each use in a refusal's `details`. */
export const MEDIA_IN_USE_CODE = 'media_in_use';

const SENTENCES: Record<UsageKind, (title: string) => string> = {
  'campaign cover': (title) => `The cover of campaign “${title}”`,
  'campaign gallery': (title) => `A photo in the gallery of campaign “${title}”`,
  'campaign story image': (title) => `A photo in the story of campaign “${title}”`,
  'programme cover': (title) => `The cover of programme “${title}”`,
  'product image': (title) => `The image of product “${title}”`,
  'blog featured image': (title) => `The featured image of blog post “${title}”`,
  'blog article image': (title) => `An image in blog post “${title}”`,
  'event cover': (title) => `The cover of event “${title}”`,
  'event gallery': (title) => `A photo in the gallery of event “${title}”`,
  'story cover': (title) => `The cover of story “${title}”`,
  'story gallery': (title) => `A photo in the gallery of story “${title}”`,
  'team photo': (title) => `The photo of team member “${title}”`,
  'impact cover': (title) => `The cover of impact update “${title}”`,
  'impact media': (title) => `A photo, video or document of impact update “${title}”`,
  'page banner': (title) => `A photo in the banner of the “${title}” page`,
};

function describeUsage(kind: UsageKind, title: string, shown: boolean): string {
  const sentence = SENTENCES[kind](title);
  return kind === 'campaign gallery' && !shown ? `${sentence} (staff only)` : sentence;
}

/**
 * Every use of one image, one entry per record and place, in a fixed order
 * (by place, then title).
 *
 * Run it on the delete's or make-private's transaction AFTER locking the media
 * row FOR UPDATE: a save that adds a use holds FOR SHARE on the row until it
 * commits, so the scan then sees every use committed before it. On the pool
 * it is a plain read, which is what the media page needs.
 */
export async function findMediaUsages(
  db: ExecutesSql,
  image: { id: string; storageKey: string; url: string | null },
): Promise<MediaUsage[]> {
  const result = await db.execute(sql`
    WITH m AS (
      SELECT ${image.id}::uuid AS id, ${image.storageKey}::text AS storage_key, ${image.url}::text AS url
    )
    SELECT u.kind, u.entity_type, u.entity_id::text AS entity_id, u.title, u.status, u.public,
           CASE WHEN iu.campaign_id IS NOT NULL THEN 'campaign'
                WHEN iu.program_id IS NOT NULL THEN 'program'
                WHEN iu.event_id IS NOT NULL THEN 'event'
           END AS parent_type,
           COALESCE(iu.campaign_id, iu.program_id, iu.event_id)::text AS parent_id
      FROM (
        SELECT 1 AS place, 'campaign cover'::text AS kind, 'campaign'::text AS entity_type,
               c.id AS entity_id, c.title::text AS title, c.status::text AS status, true AS public
          FROM m, campaigns c
         WHERE c.deleted_at IS NULL AND ${namesImage(sql`c.cover_image`)}
        UNION ALL
        SELECT 2, 'campaign gallery', 'campaign', c.id, c.title::text, c.status::text,
               g.visibility = 'public'
          FROM m
          JOIN campaign_gallery g ON g.media_id = m.id
          JOIN campaigns c ON c.id = g.campaign_id
         WHERE c.deleted_at IS NULL
        UNION ALL
        -- The story (Markdown from the blog's editor, 2026-11-28): shown on the
        -- campaign page once it is public, so a draft's counts as shown too.
        SELECT 3, 'campaign story image', 'campaign', c.id, c.title::text, c.status::text, true
          FROM m, campaigns c
         WHERE c.deleted_at IS NULL AND ${namesImage(sql`c.description`)}
        UNION ALL
        SELECT 4, 'programme cover', 'program', p.id, p.title::text, p.status::text, true
          FROM m, programs p
         WHERE p.deleted_at IS NULL AND ${namesImage(sql`p.cover_image`)}
        UNION ALL
        SELECT 5, 'product image', 'product', pr.id, pr.name::text, pr.status::text, true
          FROM m, products pr
         WHERE pr.deleted_at IS NULL AND ${namesImage(sql`pr.image`)}
        UNION ALL
        SELECT 6, 'blog featured image', 'blog', b.id, b.title::text, b.status::text, true
          FROM m
          JOIN blog_posts b ON b.featured_media_id = m.id
         WHERE b.deleted_at IS NULL
        UNION ALL
        SELECT 7, 'blog article image', 'blog', b.id, b.title::text, b.status::text, true
          FROM m, blog_posts b
         WHERE b.deleted_at IS NULL AND ${namesImage(sql`b.content`)}
        UNION ALL
        SELECT 8, 'event cover', 'event', e.id, e.title::text, e.status::text, true
          FROM m, events e
         WHERE e.deleted_at IS NULL AND ${namesImage(sql`e.cover_image`)}
        UNION ALL
        SELECT 9, 'event gallery', 'event', e.id, e.title::text, e.status::text, true
          FROM m, events e
         WHERE e.deleted_at IS NULL AND ${namesImage(sql`e.gallery::text`)}
        UNION ALL
        SELECT 10, 'story cover', 'story', s.id, s.title::text, s.status::text, true
          FROM m, success_stories s
         WHERE s.deleted_at IS NULL AND ${namesImage(sql`s.cover_image`)}
        UNION ALL
        SELECT 11, 'story gallery', 'story', s.id, s.title::text, s.status::text, true
          FROM m, success_stories s
         WHERE s.deleted_at IS NULL AND ${namesImage(sql`s.gallery::text`)}
        UNION ALL
        SELECT 12, 'team photo', 'team_member', t.id, t.name::text, t.status::text, true
          FROM m, team_members t
         WHERE t.deleted_at IS NULL AND ${namesImage(sql`t.photo_url`)}
        UNION ALL
        -- impact_updates has no deleted_at: every row is reachable.
        SELECT 13, 'impact cover', 'impact_update', i.id, i.title::text, i.status::text, true
          FROM m, impact_updates i
         WHERE ${namesImage(sql`i.cover_image`)}
        UNION ALL
        SELECT 14, 'impact media', 'impact_update', i.id, i.title::text, i.status::text, true
          FROM m, impact_updates i
         WHERE ${namesImage(sql`i.images::text`)}
            OR ${namesImage(sql`i.videos::text`)}
            OR ${namesImage(sql`i.documents::text`)}
        UNION ALL
        -- An interior page's banner (migration 0046): always on the site. The
        -- row's id stands in for a record, the page's name for its title.
        SELECT 15, 'page banner', 'page_banner', pb.id, initcap(pb.page)::text,
               'published', true
          FROM m
          JOIN page_banner_images pb ON pb.media_id = m.id
      ) u
      -- The parent of an impact update, for its link; no match for any other use.
      LEFT JOIN impact_updates iu ON u.entity_type = 'impact_update' AND iu.id = u.entity_id
     ORDER BY u.place, u.title, u.entity_id
  `);

  return ((result.rows ?? []) as Array<Record<string, unknown>>).map((row) => {
    const kind = String(row.kind) as UsageKind;
    const title = String(row.title);
    const shown = row.public === true;
    return {
      kind,
      entityType: String(row.entity_type) as UsageEntityType,
      entityId: String(row.entity_id),
      title,
      status: String(row.status),
      public: shown,
      description: describeUsage(kind, title, shown),
      ...(row.parent_type
        ? {
            parentType: String(row.parent_type) as UsageParentType,
            parentId: String(row.parent_id),
          }
        : {}),
    };
  });
}

/** The uses that keep an image from being made private: all but staff-only gallery items. */
export function shownOnSite(usages: readonly MediaUsage[]): MediaUsage[] {
  return usages.filter((usage) => usage.public);
}

/** Each use as a refusal detail: the sentence, and the record it is about. */
export function usageDetails(usages: readonly MediaUsage[]): ApiErrorDetail[] {
  return usages.map((usage) => ({
    code: MEDIA_IN_USE_CODE,
    message: usage.description,
    entityType: usage.entityType,
    entityId: usage.entityId,
  }));
}

/** The media page's older summary, `{ kind, count }` per place, kept for the current web. */
export function countByKind(usages: readonly MediaUsage[]): { kind: UsageKind; count: number }[] {
  const counts = new Map<UsageKind, number>();
  for (const usage of usages) counts.set(usage.kind, (counts.get(usage.kind) ?? 0) + 1);
  return [...counts].map(([kind, count]) => ({ kind, count }));
}
