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

/** `namesImage` — THE matching rule — for text already in hand. */
export function textNamesImage(text: string, image: LockedMedia): boolean {
  return text.includes(image.storageKey) || (!!image.url && text.includes(image.url));
}

/**
 * A media-library upload's address inside free text — an article body, a
 * campaign story (2026-11-28; moved here from the blog when campaign stories
 * began to show library images).
 *
 * EXACTLY the storage key `MediaService.upload` builds (`StorageService.buildKey`
 * with the `media` prefix: `media/<yyyy>/<mm>/<32 lowercase hex>.<jpg|png|webp>`,
 * the hex being 16 random bytes), whatever host or path is in front of it — an
 * R2 URL, `/uploads/` locally, a previous host. Nothing looser: an outside site
 * with its own `media/2024/05/fundraiser2024.jpg` is an outside address and
 * stays accepted, and 128 random bits make a false match practically
 * impossible. The lookarounds keep a longer token whole: `…/x-media/…`,
 * `….webpx` and `….webp.bak` are not library addresses, while a query
 * (`?v=2`), a closing bracket or the full stop ending a sentence still ends
 * the key.
 */
const LIBRARY_UPLOAD_KEY =
  /(?<![0-9A-Za-z_-])media\/\d{4}\/\d{2}\/[0-9a-f]{32}\.(?:jpg|png|webp)(?![0-9A-Za-z_-]|\.[0-9A-Za-z])/g;

/** Every library upload key a piece of text names, once each. */
export function libraryUploadKeys(text: string): string[] {
  return [...new Set(text.match(LIBRARY_UPLOAD_KEY) ?? [])];
}

/** Why free text may not be saved as it is (`unusableImageAdded`). */
export type TextImageProblem = 'media_private' | 'media_missing';

/**
 * THE CHECK FOR FREE TEXT (2026-11-28), shared by an article body and a
 * campaign story, judged on the rows the save has locked (`lockMedia` with
 * `text`), never on a read made before its transaction.
 *
 * Free text may show outside images, which stay accepted. What a new value
 * may not do is ADD — name when `previous` did not — a private library image,
 * or the address of a library upload whose row is gone (deleted, possibly at
 * this very moment). An image the text already named is left alone, so
 * editing other text never fails over it. `previous` is the value read from
 * the record's own row under its lock ('' for a new record).
 *
 * Locked rows the text does not name (a cover, a gallery image locked in the
 * same statement) are ignored. Returns the code to refuse with — a private
 * image first — or null; the caller words the message for its field.
 */
export function unusableImageAdded(
  locked: readonly LockedMedia[],
  next: string,
  previous: string,
): TextImageProblem | null {
  const named = locked.filter((image) => textNamesImage(next, image));
  if (named.some((image) => image.visibility === 'private' && !textNamesImage(previous, image))) {
    return 'media_private';
  }
  const addsMissing = libraryUploadKeys(next).some(
    (key) => !named.some((image) => image.storageKey === key) && !previous.includes(key),
  );
  return addsMissing ? 'media_missing' : null;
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
 * (ids, urls and the images free text names, together); then the record's
 * own row; then its child rows.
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
  names: {
    ids?: readonly string[];
    urls?: readonly (string | null | undefined)[];
    /**
     * Free text that can show library images — an article body, a campaign
     * story: every image it names (`namesImage`) is locked in the SAME
     * statement, so a save's ids, urls and text images are taken in one id
     * order. Pick out the rows the text names with `textNamesImage`.
     */
    text?: string | null;
  },
): Promise<LockedMedia[]> {
  const ids = [...new Set((names.ids ?? []).filter((id) => typeof id === 'string' && id))];
  const urls = [
    ...new Set(
      (names.urls ?? []).filter((url): url is string => typeof url === 'string' && url !== ''),
    ),
  ];
  const text = names.text || null;
  if (ids.length === 0 && urls.length === 0 && !text) return [];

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
  // Only with text, so a save that names none sends the statement it always has.
  const inText = text ? sql` OR ${namesImage(sql`${text}::text`)}` : sql.empty();

  const result = await tx.execute(sql`
    SELECT m.id, m.url, m.storage_key, m.visibility::text AS visibility
      FROM media m
     WHERE m.id = ANY(${idList}) OR m.url = ANY(${urlList})${inText}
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
 * article body. Same rules as `lockMedia`; call it in the same position. A
 * save that also names images by id or url passes its text to `lockMedia`
 * instead, so that all of them are locked in one statement.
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
