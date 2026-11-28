import { Inject, Injectable, Logger } from '@nestjs/common';
import { and, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';

import { media, type DatabaseClient } from '@sailent/database';
import type { AuthenticatedActor } from '@sailent/types';

import { DATABASE } from '../database/database.module.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuditContext } from '../catalog/programs.service.js';
import {
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
  ValidationException,
} from '../../common/exceptions.js';
import { offsetFor, paginate, resolveSort } from '../../common/dto/pagination.dto.js';
import { BOUNDED_LOCK_WAIT } from '../../common/utils/lock-timeout.js';
import { StorageService, type StorageBucket } from '../storage/storage.service.js';
import { UnsupportedImageError, inspectImage } from '../storage/image-inspection.js';
import { stripImageMetadata } from '../storage/strip-metadata.js';
import { MAX_UPLOAD_BYTES, type MediaListQuery, type UpdateMediaInput } from './dto/media.dto.js';
import { mediaLockTimeout } from './media-locks.js';
import {
  MEDIA_IN_USE,
  MEDIA_SHOWN,
  countByKind,
  findMediaUsages,
  shownOnSite,
  usageDetails,
  type MediaUsage,
} from './media-usage.js';

type MediaRow = typeof media.$inferSelect;

/**
 * The media library.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * TWO THINGS MUST AGREE: THE ROW AND THE OBJECT.
 *
 * Every operation here writes to a database and to an object store, and the
 * two cannot be made atomic. So the ORDER is chosen so that the failure modes
 * are survivable:
 *
 *   UPLOAD — object first, then the row. A failure leaves an object nobody
 *   references: invisible, costs a fraction of a penny, and is collectable.
 *   The other order leaves a row pointing at nothing, which renders as a
 *   broken image on a public page.
 *
 *   DELETE — row first, then the object. A failure leaves an orphan object
 *   again, rather than a row pointing at something that is gone.
 *
 * Both failure modes are the same one, chosen deliberately: an unreferenced
 * object, never a dangling reference.
 *
 * AN IMAGE IN USE STAYS (2026-11-28). An image that anything still uses can
 * be neither deleted nor made private (`media-usage.ts` lists every place).
 * Both take the media row FOR UPDATE and only then scan for uses, inside one
 * transaction; a save that adds a use holds FOR SHARE on the same row until
 * it commits (`media-locks.ts`). So the two take turns: the delete sees the
 * new use and refuses, or the save finds the image gone or private and
 * refuses. Every such transaction waits at most five seconds for the lock
 * (`BOUNDED_LOCK_WAIT`), then answers 409 MEDIA_BUSY.
 * ══════════════════════════════════════════════════════════════════════════
 */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly storage: StorageService,
    private readonly audit: AuditService,
  ) {}

  private get db() {
    return this.database.db;
  }

  /**
   * Refuse clearly when there is nowhere to put anything.
   *
   * `StorageNotConfiguredError` is a plain Error, so it would surface as a 500
   * and read as a bug. This is a deployment state with a specific remedy, and
   * the message says what it is — without naming which variable is missing,
   * which is not an administrator's problem to solve from a browser.
   */
  private assertStorageReady(): void {
    if (this.storage.isConfigured) return;
    throw new ServiceUnavailableException(
      'Image storage is not configured on this server, so there is nowhere to put the file. ' +
        'Nothing was uploaded or changed. This needs a deployment change, not a different image.',
    );
  }

  // -------------------------------------------------------------------------
  // Reads
  // -------------------------------------------------------------------------

  async list(query: MediaListQuery) {
    const filters: SQL[] = [];
    if (query.visibility !== 'all') filters.push(eq(media.visibility, query.visibility));

    if (query.q) {
      const term = `%${query.q}%`;
      // Alt text and caption — what a person would remember about an image.
      // NOT the storage key, which is random hex and searchable by nobody.
      const search = or(ilike(media.altText, term), ilike(media.caption, term));
      if (search) filters.push(search);
    }

    const where = filters.length > 0 ? and(...filters) : undefined;
    const sortable = { createdAt: media.createdAt, sizeBytes: media.sizeBytes };
    const { column } = resolveSort(query.sort ?? '-createdAt', sortable, 'createdAt');

    const [items, [count]] = await Promise.all([
      this.db
        .select()
        .from(media)
        .where(where)
        .orderBy(desc(column))
        .limit(query.limit)
        .offset(offsetFor(query.page, query.limit)),
      this.db
        .select({ value: sql<number>`count(*)::int` })
        .from(media)
        .where(where),
    ]);

    return paginate(
      await Promise.all(items.map((item) => this.present(item))),
      query.page,
      query.limit,
      count?.value ?? 0,
    );
  }

  /**
   * One image, with where it is used.
   *
   * `usages` lists every use, one entry per record and place, with the
   * record's id, title and status, so the media page can link to each.
   * `references` is the older summary (`{ kind, count }` per place), kept so
   * the current admin page keeps working until it reads `usages`.
   */
  async getById(id: string) {
    const [row] = await this.db.select().from(media).where(eq(media.id, id)).limit(1);
    if (!row) throw new NotFoundException('Media');

    const usages = await findMediaUsages(this.db, row);
    return { ...(await this.present(row)), references: countByKind(usages), usages };
  }

  /**
   * Add a usable URL, without ever exposing where the object really lives.
   *
   * A public object gets its permanent URL. A PRIVATE one gets a signed URL
   * that expires — the private bucket has no public hostname, so this is the
   * only way to see it, and a link copied out of the browser stops working.
   *
   * The `storageKey` stays on the admin payload: an administrator debugging a
   * missing image needs it, and this response is already behind `media.read`.
   * It is never on a public response.
   */
  private async present(row: typeof media.$inferSelect) {
    if (row.visibility === 'public') {
      return { ...row, url: row.url ?? this.storage.publicUrl(row.storageKey) };
    }

    let signedUrl: string | null = null;
    try {
      signedUrl = this.storage.isConfigured ? await this.storage.signedUrl(row.storageKey) : null;
    } catch {
      // A preview is a convenience. Failing to mint one must not make the
      // library unreadable.
      signedUrl = null;
    }

    // `url` stays null — `media_private_has_no_url` enforces that in the
    // database, and the signed URL is a separate, expiring field.
    return { ...row, url: null, signedUrl };
  }

  // -------------------------------------------------------------------------
  // Upload
  // -------------------------------------------------------------------------

  async upload(
    file: { buffer: Buffer; mimetype?: string; size?: number },
    input: { altText: string; caption?: string; visibility: 'public' | 'private' },
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    /*
      Refused before anything is read or written — and as a 503 naming the
      cause, not a 500.

      An administrator whose upload fails needs to know it is a deployment
      problem rather than something wrong with their file. "Something went
      wrong" sends them to re-export the image half a dozen times.
    */
    this.assertStorageReady();

    if (file.buffer.byteLength > MAX_UPLOAD_BYTES) {
      throw new ValidationException([
        {
          code: 'file_too_large',
          field: 'file',
          message: `That file is larger than ${MAX_UPLOAD_BYTES / (1024 * 1024)}MB.`,
        },
      ]);
    }

    /*
      THE DECLARED TYPE DECIDES NOTHING.

      `file.mimetype` is whatever the multipart part claimed. The real type
      comes from the bytes, and everything downstream — the stored content
      type, the extension in the key, the database column — uses the sniffed
      one.
    */
    let inspected;
    try {
      inspected = inspectImage(file.buffer, file.mimetype);
    } catch (error) {
      if (error instanceof UnsupportedImageError) {
        throw new ValidationException(
          [{ code: 'unsupported_type', field: 'file', message: error.message }],
          'That file cannot be uploaded.',
        );
      }
      throw error;
    }

    const bucket: StorageBucket = input.visibility === 'public' ? 'public' : 'private';
    const key = this.storage.buildKey({ prefix: 'media', mimeType: inspected.mimeType });

    /*
      EXIF, GPS and text metadata removed before anything is stored (Phase 13,
      `strip-metadata.ts`). Byte-level, no re-encoding: the picture itself is
      untouched, and the size recorded below is the size actually stored.
    */
    const bytes = stripImageMetadata(file.buffer, inspected.mimeType).bytes;

    // Object first. See the note at the top of this class.
    await this.storage.put(bucket, key, bytes, inspected.mimeType);

    const [created] = await this.db
      .insert(media)
      .values({
        storageKey: key,
        // Only a PUBLIC object carries a URL. The database enforces this too.
        url: input.visibility === 'public' ? this.storage.publicUrl(key) : null,
        altText: input.altText,
        caption: input.caption ?? null,
        mimeType: inspected.mimeType,
        sizeBytes: bytes.byteLength,
        width: inspected.width,
        height: inspected.height,
        visibility: input.visibility,
        uploadedBy: actor.id,
      })
      .returning({ id: media.id });

    if (!created) throw new ConflictException('Could not record the upload.');

    await this.audit.record({
      actorType: 'user',
      userId: actor.id,
      action: 'media.upload',
      entityType: 'media',
      entityId: created.id,
      // Metadata only. Never the file, and never a URL that would outlive the
      // row in a log with a longer retention period.
      newValues: {
        storageKey: key,
        mimeType: inspected.mimeType,
        sizeBytes: bytes.byteLength,
        visibility: input.visibility,
      },
      ...context,
    });

    return this.getById(created.id);
  }

  // -------------------------------------------------------------------------
  // Metadata
  // -------------------------------------------------------------------------

  /**
   * Edit the fields a person is allowed to edit.
   *
   * `storageKey`, `mimeType`, `sizeBytes`, `width`, `height`, `uploadedBy` and
   * the timestamps are all absent from the schema that reaches here — they
   * describe what was actually stored, and letting somebody retype them would
   * let the row disagree with the object it names.
   */
  async update(
    id: string,
    input: UpdateMediaInput,
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    /*
      CHANGING VISIBILITY MOVES THE OBJECT BETWEEN BUCKETS.

      The two buckets differ in exactly the way that matters: one has a public
      hostname and the other does not. Flipping the column without moving the
      object would leave a "private" row whose bytes are still served from a
      public URL that anybody who saw it once can still use.

      Copy to the new bucket, then delete from the old; the other order would
      lose it. What a failed delete from the old bucket means depends on the
      direction (2026-11-28):
        - PUBLIC → PRIVATE: the delete is last and fatal. On failure the row
          stays public and the object exists twice: wasteful, and safe, since
          the image is public anyway.
        - PRIVATE → PUBLIC: the failure is logged and the move COMMITS. The
          object is then where the row says (public), plus a leftover private
          copy that nobody can reach and that goes when the image is deleted.
          Rolling back instead would leave a PRIVATE row with a public copy at
          an address anyone who saw it while it was public can fetch again.
      Not covered: a put into the public bucket that reports failure after it
      wrote. Removing that copy blindly is not safe, because with local storage
      (no R2) both bucket names are one file, the real object itself.

      ════════════════════════════════════════════════════════════════════════
      WHERE THE MOVE HAPPENS, RELATIVE TO THE LOCK (2026-11-28).

      The row locked FOR UPDATE decides everything: whether a move is needed
      at all, the scan for uses, and which bucket is the source. `seen`, read
      before the lock, is used only to PLAN the expensive part early and to
      refuse early — a refusal writes nothing, so a plain read is enough to
      refuse; only allowing needs the locked scan.

      PUBLIC → PRIVATE: the object is copied into the private bucket BEFORE the
      transaction, so the lock is not held while up to 10 MB are read and
      written. Under the lock: the scan, the row update and the delete from
      the public bucket. The early copy is made only when the private bucket
      does not hold the key already: a copy left by an earlier attempt is the
      same bytes (a key is never rewritten with other content), and with local
      storage both bucket names are one file, so "copying" would rewrite the
      real object and the refusal clean-up below would then delete it. Only a
      copy THIS request made is ever cleaned up. Why each failure is
      survivable:
        - Refused under the lock (a use was added while this waited): the copy
          is removed under the lock, where the row says public, so it is not
          the real object. If a make-private queued behind this one was
          relying on that copy, it finds it missing (`exists`, under its own
          lock) and copies again before it deletes anything.
        - The image was deleted meanwhile (404): the copy is removed after the
          transaction. The key is random and the row gone, so nothing can
          name it again.
        - The wait ran out (MEDIA_BUSY), or anything else failed: the copy is
          LEFT in the private bucket — unreachable from outside, the
          unreferenced-object failure this class accepts. Removing it without
          the lock could remove a concurrent make-private's real object. A
          later make-private reuses it, and deleting the image removes it
          (`remove` clears the key from both buckets).
        - Two make-private at once: the second finds the row already private
          under the lock and moves nothing (one copy, no 500). Its early read
          may find the public bucket already emptied; that is not an error
          here — the locked row decides, and copies under the lock if a move
          is still needed.

      PRIVATE → PUBLIC: the copy is made UNDER the lock. A copy made in
      advance would sit in the PUBLIC bucket, and if this request then lost
      the lock wait there would be no safe moment to remove it — a concurrent
      make-public may be about to commit with that very object — so a private
      image could stay reachable at an address someone once saw. Holding the
      lock for the copy costs only waiting saves, which get MEDIA_BUSY after
      five seconds, never a hang.

      A DELETE racing either move takes the same lock, and then removes the key
      from both buckets, so nothing is left wherever the committed move put it.

      With local storage (no R2) a completed move still deletes the one file
      both bucket names point to. That limit was there before this change and
      sits in `StorageService`'s local fallback, not here.
      ════════════════════════════════════════════════════════════════════════
    */
    const [seen] = await this.db.select().from(media).where(eq(media.id, id)).limit(1);
    if (!seen) throw new NotFoundException('Media');

    if (input.visibility !== undefined && input.visibility !== seen.visibility) {
      this.assertStorageReady();
    }

    let copiedToPrivate = false;
    if (input.visibility === 'private' && seen.visibility === 'public') {
      const shown = shownOnSite(await findMediaUsages(this.db, seen));
      if (shown.length > 0) throw this.shownRefusal(shown);

      try {
        // Only when the private bucket lacks it (see above: leftovers, local storage).
        if (!(await this.storage.exists('private', seen.storageKey))) {
          const bytes = await this.storage.read('public', seen.storageKey);
          await this.storage.put('private', seen.storageKey, bytes, seen.mimeType);
          copiedToPrivate = true;
        }
      } catch {
        // Possibly moved or deleted at this moment. The locked row decides.
      }
    }

    let changed: { before: MediaRow; movingTo: 'public' | 'private' | null };
    try {
      changed = await this.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);
        const [before] = await tx.select().from(media).where(eq(media.id, id)).for('update');
        if (!before) throw new NotFoundException('Media');

        const key = before.storageKey;
        const movingTo =
          input.visibility !== undefined && input.visibility !== before.visibility
            ? input.visibility
            : null;

        if (movingTo === 'private') {
          const shown = shownOnSite(await findMediaUsages(tx, before));
          if (shown.length > 0) {
            // Only while the real object is still in the public bucket; a
            // failure here leaves a harmless private copy, never a 500.
            if (copiedToPrivate) {
              await this.storage
                .exists('public', key)
                .then((there) => (there ? this.storage.delete('private', key) : undefined))
                .catch(() => undefined);
            }
            throw this.shownRefusal(shown);
          }
        }

        await tx
          .update(media)
          .set({
            ...(input.altText !== undefined ? { altText: input.altText } : {}),
            ...(input.caption !== undefined ? { caption: input.caption ?? null } : {}),
            ...(movingTo
              ? {
                  visibility: movingTo,
                  url: movingTo === 'public' ? this.storage.publicUrl(key) : null,
                }
              : {}),
            updatedAt: new Date(),
          })
          .where(eq(media.id, id));

        if (movingTo === 'private') {
          this.assertStorageReady();
          // The early copy, or a leftover of the same bytes, if it is still
          // there: under this lock nothing else can remove it.
          if (!(await this.storage.exists('private', key))) {
            const bytes = await this.storage.read('public', key);
            await this.storage.put('private', key, bytes, before.mimeType);
          }
          // Last and fatal, so any failure rolls the row back to public with
          // the object still in the public bucket.
          await this.storage.delete('public', key);
        } else if (movingTo === 'public') {
          this.assertStorageReady();
          const bytes = await this.storage.read('private', key);
          await this.storage.put('public', key, bytes, before.mimeType);
          try {
            await this.storage.delete('private', key);
          } catch (error) {
            // NOT fatal (see above): rolling back would leave a private row
            // with a public copy. The id only: no key, address or provider text.
            this.logger.warn(
              `Media ${id} is now public, but its private-bucket copy could not be removed (${
                error instanceof Error ? error.name : 'unknown error'
              }).`,
            );
          }
        }

        return { before, movingTo };
      });
    } catch (error) {
      if (copiedToPrivate && error instanceof NotFoundException) {
        await this.storage.delete('private', seen.storageKey).catch(() => undefined);
      }
      throw mediaLockTimeout(error);
    }

    const { before, movingTo } = changed;
    await this.audit.record({
      actorType: 'user',
      userId: actor.id,
      action: movingTo ? 'media.visibility_changed' : 'media.update',
      entityType: 'media',
      entityId: id,
      oldValues: { altText: before.altText, visibility: before.visibility },
      newValues: {
        altText: input.altText ?? before.altText,
        visibility: movingTo ?? before.visibility,
      },
      // Making something public is a disclosure decision.
      severity: movingTo === 'public' ? 'warning' : 'info',
      ...context,
    });

    return this.getById(id);
  }

  /**
   * The make-private refusal: the generic message (it is logged), the field,
   * and each use the site shows — titles in `details` only.
   */
  private shownRefusal(shown: readonly MediaUsage[]): ConflictException {
    return new ConflictException(MEDIA_SHOWN, [
      { field: 'visibility', code: 'media_shown', message: MEDIA_SHOWN },
      ...usageDetails(shown),
    ]);
  }

  // -------------------------------------------------------------------------
  // Deletion
  // -------------------------------------------------------------------------

  /**
   * Delete a media record and its object.
   *
   * HARD DELETION, stated plainly: `media` has no `deleted_at` column, so
   * there is no archived state to move a row into, and adding one was not
   * justified by anything this phase needs. What makes it safe is the use
   * check — an image in use cannot be deleted at all.
   *
   * One transaction, in this order (2026-11-28): the row FOR UPDATE, then the
   * scan of every use, then the writes. The database alone would not stop the
   * delete: covers, photos and article bodies hold the image as text, with no
   * key at all, and a post's featured image is `ON DELETE SET NULL`.
   * `campaign_gallery.media_id` IS a key, `ON DELETE RESTRICT` — which is why
   * a soft-deleted campaign's leftover gallery rows (not a use: nothing
   * brings that campaign back) are removed here, or the image could never be
   * deleted at all.
   */
  async remove(id: string, actor: AuthenticatedActor, context: AuditContext) {
    let removed: { row: MediaRow; clearedGalleryRows: number };
    try {
      removed = await this.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);
        const [row] = await tx.select().from(media).where(eq(media.id, id)).for('update');
        if (!row) throw new NotFoundException('Media');

        const usages = await findMediaUsages(tx, row);
        if (usages.length > 0) throw new ConflictException(MEDIA_IN_USE, usageDetails(usages));

        this.assertStorageReady();

        const cleared = await tx.execute(sql`
          DELETE FROM campaign_gallery g
           USING campaigns c
           WHERE g.media_id = ${id}::uuid
             AND c.id = g.campaign_id
             AND c.deleted_at IS NOT NULL
        `);

        // Row first. See the note at the top of this class.
        await tx.delete(media).where(eq(media.id, id));
        return { row, clearedGalleryRows: cleared.rowCount ?? 0 };
      });
    } catch (error) {
      throw mediaLockTimeout(error);
    }

    const { row, clearedGalleryRows } = removed;
    /*
      BOTH BUCKETS. The locked row says where the real object is, but the other
      bucket may hold a leftover of it: a make-private that copied ahead of its
      lock and then timed out leaves one in the private bucket, and a failed
      move can leave one in either. A deleted image (a beneficiary's photo
      after consent is withdrawn) must leave no bytes behind. Safe: the row is
      gone and the key is unique and random, so nothing can name it again, and
      deleting a missing key does nothing.
    */
    await Promise.all([
      this.storage.delete('public', row.storageKey),
      this.storage.delete('private', row.storageKey),
    ]);

    await this.audit.record({
      actorType: 'user',
      userId: actor.id,
      action: 'media.delete',
      entityType: 'media',
      entityId: id,
      // The row is gone; the audit entry is the only remaining record of it.
      oldValues: {
        storageKey: row.storageKey,
        altText: row.altText,
        visibility: row.visibility,
        removedFromDeletedCampaigns: clearedGalleryRows,
      },
      severity: 'warning',
      ...context,
    });

    return { id, deleted: true };
  }
}
