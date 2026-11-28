import { sql } from 'drizzle-orm';

import { CAMPAIGN_STORY_HEAD, campaignStorySummary } from '@sailent/validation';

/**
 * A campaign's `shortDescription` in every public answer: the first lines of
 * its story (owner, 2026-11-29: the "Short description" field left the admin
 * form, and "Story's first lines" replaced it wherever it showed).
 *
 * The admin no longer types one, so what is stored in `short_description` —
 * typed before — is not sent anywhere public: a public answer carries
 * `campaignStorySummary` of the story (`@sailent/validation`, one definition
 * shared with the web). The field keeps its name, so every page that showed a
 * campaign's line about itself shows this one.
 *
 * A listing selects `CAMPAIGN_STORY_START` — the story's first characters,
 * plenty for its first lines — rather than a whole story per row, then maps
 * each row through `withStorySummary`. One character more than the summary
 * reads (`CAMPAIGN_STORY_HEAD`), so it can tell a cut story from a whole one
 * and gives the same summary as the campaign's page. Literal SQL, as the
 * listing's other subquery is: the listing joins `programs`, which has columns
 * of the same names, so the column is named with its table.
 */
export const CAMPAIGN_STORY_START = sql<string | null>`left(campaigns.description, ${sql.raw(
  String(CAMPAIGN_STORY_HEAD + 1),
)})`;

/**
 * The story as it is searched (2026-11-29, when search began to look in the
 * story instead of the short description): its words, without the addresses
 * of its images and links (the `(…)` after `]`), so a search for "media",
 * "webp" or "https" does not find every campaign whose story shows a library
 * image. An image's description and a link's words are still found.
 */
export const CAMPAIGN_STORY_WORDS = sql<string>`regexp_replace(coalesce(campaigns.description, ''), '\]\([^)]*\)', ']', 'g')`;

/** A row with `storyStart` (`CAMPAIGN_STORY_START`), as a row with its `shortDescription`. */
export function withStorySummary<Row extends { storyStart: string | null }>(
  row: Row,
): Omit<Row, 'storyStart'> & { shortDescription: string | null } {
  const { storyStart, ...rest } = row;
  return { ...rest, shortDescription: campaignStorySummary(storyStart) };
}
