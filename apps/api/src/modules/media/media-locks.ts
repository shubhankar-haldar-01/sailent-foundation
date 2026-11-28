import { sql, type SQL } from 'drizzle-orm';

import { ConflictException, ValidationException } from '../../common/exceptions.js';
import { isLockTimeout } from '../../common/utils/lock-timeout.js';

/** The least of a Drizzle transaction this needs. */
interface ExecutesSql {
  execute(query: SQL): Promise<{ rows?: unknown[] }>;
}

/** A media row as a writer sees it while holding its share lock. */
export interface LockedMedia {
  id: string;
  url: string | null;
  storageKey: string;
  visibility: 'public' | 'private';
}

/** Said when a save or a delete waited the full bound on the other (2026-11-28). */
export const MEDIA_BUSY = 'This image is being changed. Try again in a moment.';

/**
 * THE MATCHING RULE, defined once (2026-11-28): does a piece of text name a
 * library image? True when it contains the image's storage key — unique,
 * durable, and inside every address the library has issued, whatever the host
 * (a previous R2 host, `/uploads/` locally, a URL with a query, a URL inside
 * Markdown or JSON) — or its stored url (seeded rows whose url is not built
 * from the key). An upload's key holds 128 random bits, so a false match is
 * practically impossible, and a wrong match can only cause a refusal, never a
 * dangling reference.
 *
 * `text` is any SQL text expression; the `media` columns are named `m.`.
 */
export function namesImage(text: SQL): SQL {
  return sql`(strpos(${text}, m.storage_key) > 0 OR (coalesce(m.url, '') <> '' AND strpos(${text}, m.url) > 0))`;
}

/**
 * ASSIGNMENTS LOCK THE IMAGES FIRST (2026-11-28).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * Every save that can add a use of a library image takes FOR SHARE on the
 * image rows it names, inside its own transaction and BEFORE it locks or
 * writes its own record. Deleting an image, or making it private, takes FOR
 * UPDATE on the image row and only then scans every place an image can be
 * used. FOR SHARE and FOR UPDATE conflict and both last until commit, so the
 * two take turns, and under READ COMMITTED each later statement sees every
 * earlier commit:
 *   - the save commits first: the delete's scan sees the new use and refuses;
 *   - the delete (or make-private) commits first: this read finds the row
 *     gone, or private, and the save refuses.
 * There is no third order, so no save can leave a page pointing at an image
 * that was deleted at the same moment.
 *
 * ONE ORDER FOR EVERY WRITER: image rows first, in id order, in ONE statement
 * (ids and urls together); then the record's own row; then its child rows.
 * Share locks never conflict with each other, and a delete or make-private
 * holds exactly one image row and nothing a saving record holds, so no cycle
 * can form.
 *
 * Run `BOUNDED_LOCK_WAIT` first in the transaction: a delete holds its lock
 * while it scans (and, making private, while it moves the object), so a save
 * waits at most five seconds, then answers 409 MEDIA_BUSY (`mediaLockTimeout`).
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Returns the rows found (missing ones are simply absent): the caller decides
 * what a missing or private row means for its field (see the `require…`
 * checks below). Values a record already holds are locked too, on purpose:
 * judging "unchanged" from a row read before the transaction let a third
 * request slip a deleted image back in.
 */
export async function lockMedia(
  tx: ExecutesSql,
  names: { ids?: readonly string[]; urls?: readonly (string | null | undefined)[] },
): Promise<LockedMedia[]> {
  const ids = [...new Set((names.ids ?? []).filter((id) => typeof id === 'string' && id))];
  const urls = [
    ...new Set(
      (names.urls ?? []).filter((url): url is string => typeof url === 'string' && url !== ''),
    ),
  ];
  if (ids.length === 0 && urls.length === 0) return [];

  const idList =
    ids.length > 0
      ? sql`ARRAY[${sql.join(
          ids.map((id) => sql`${id}`),
          sql`, `,
        )}]::uuid[]`
      : sql`ARRAY[]::uuid[]`;
  const urlList =
    urls.length > 0
      ? sql`ARRAY[${sql.join(
          urls.map((url) => sql`${url}`),
          sql`, `,
        )}]::text[]`
      : sql`ARRAY[]::text[]`;

  const result = await tx.execute(sql`
    SELECT m.id, m.url, m.storage_key, m.visibility::text AS visibility
      FROM media m
     WHERE m.id = ANY(${idList}) OR m.url = ANY(${urlList})
     ORDER BY m.id
       FOR SHARE
  `);
  return ((result.rows ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    url: (row.url as string | null) ?? null,
    storageKey: String(row.storage_key),
    visibility: row.visibility === 'private' ? 'private' : 'public',
  }));
}

/**
 * Locks every library image a piece of text names (`namesImage`), FOR SHARE,
 * in id order — for fields that hold images inside free text, such as a blog
 * article body. Same rules as `lockMedia`; call it in the same position.
 */
export async function lockMediaNamedIn(
  tx: ExecutesSql,
  text: string | null | undefined,
): Promise<LockedMedia[]> {
  if (!text) return [];
  const result = await tx.execute(sql`
    SELECT m.id, m.url, m.storage_key, m.visibility::text AS visibility
      FROM media m
     WHERE ${namesImage(sql`${text}::text`)}
     ORDER BY m.id
       FOR SHARE
  `);
  return ((result.rows ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    url: (row.url as string | null) ?? null,
    storageKey: String(row.storage_key),
    visibility: row.visibility === 'private' ? 'private' : 'public',
  }));
}

/**
 * The cover rule (Phase 13), now judged on locked rows inside the write: a
 * campaign or programme cover, or a product image, must be the url of a
 * PUBLIC library image. Null or empty clears it. Same refusal as before.
 */
export function requirePublicCover(
  locked: readonly LockedMedia[],
  coverImage: string | null | undefined,
  field = 'coverImage',
): void {
  if (coverImage === undefined || coverImage === null || coverImage === '') return;
  if (locked.some((row) => row.url === coverImage && row.visibility === 'public')) return;
  throw new ValidationException([
    { field, code: 'not_in_library', message: 'Choose a public image from the media library.' },
  ]);
}

/**
 * Every id must still exist in the library (and be public, when the use is
 * public). Refuses with 422 on `field`, naming nothing but the problem.
 */
export function requireMediaIds(
  locked: readonly LockedMedia[],
  ids: readonly string[],
  field: string,
  options: { public?: boolean } = {},
): void {
  const byId = new Map(locked.map((row) => [row.id, row]));
  for (const id of ids) {
    const row = byId.get(id);
    if (!row) {
      throw new ValidationException([
        {
          field,
          code: 'media_missing',
          message: 'One of the chosen images is no longer in the media library.',
        },
      ]);
    }
    if (options.public && row.visibility !== 'public') {
      throw new ValidationException([
        {
          field,
          code: 'media_private',
          message: 'One of the chosen images is private. Choose a public image.',
        },
      ]);
    }
  }
}

/**
 * A lock wait that ran out (BOUNDED_LOCK_WAIT) becomes the 409 "being
 * changed"; anything else is rethrown unchanged. Use in the catch around a
 * transaction that took media locks: `catch (e) { throw mediaLockTimeout(e) }`.
 */
export function mediaLockTimeout(error: unknown): unknown {
  return isLockTimeout(error) ? new ConflictException(MEDIA_BUSY) : error;
}
