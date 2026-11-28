import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';

import {
  campaignGallery,
  campaigns,
  documents,
  faqs,
  impactUpdates,
  media,
  type DatabaseClient,
} from '@sailent/database';
import type { AuthenticatedActor } from '@sailent/types';

import { DATABASE } from '../database/database.module.js';
import { AuditService } from '../audit/audit.service.js';
import { lockMedia, mediaLockTimeout, type LockedMedia } from '../media/media-locks.js';
import { SlugService } from './slug.service.js';
import { BEING_SAVED } from './campaigns.service.js';
import type { AuditContext } from './programs.service.js';
import {
  ConflictException,
  NotFoundException,
  ValidationException,
} from '../../common/exceptions.js';
import { BOUNDED_LOCK_WAIT, isLockTimeout } from '../../common/utils/lock-timeout.js';

type Tx = Parameters<Parameters<DatabaseClient['db']['transaction']>[0]>[0];

/**
 * A gallery write rolled back after a lock wait ran out (`BOUNDED_LOCK_WAIT`,
 * the first statement of every gallery write): on an image (already
 * MEDIA_BUSY, `lockImage`) or on the campaign row, a save of the campaign in
 * progress. Nothing was written.
 */
function galleryLockTimeout(error: unknown): unknown {
  return isLockTimeout(error) ? new ConflictException(BEING_SAVED) : error;
}

/**
 * The gallery's refusals for the ONE image a request names (2026-11-28),
 * judged on the row `lockImage` locked. The codes every image check answers
 * with (`media-locks.ts`), in the wording these routes have always used:
 * about that image, and what to do about it.
 */
function requireGalleryImage(
  locked: readonly LockedMedia[],
  mediaId: string,
  field: 'mediaId' | 'visibility',
  { mustBePublic }: { mustBePublic: boolean },
): void {
  const row = locked.find((candidate) => candidate.id === mediaId);
  if (!row) {
    throw new ValidationException([
      { field, code: 'media_missing', message: 'That image is not in the media library.' },
    ]);
  }
  if (mustBePublic && row.visibility !== 'public') {
    throw new ValidationException([
      {
        field,
        code: 'media_private',
        message:
          field === 'mediaId'
            ? 'That image is private. Make it public in the media library first.'
            : 'This image is private. Make it public in the media library first.',
      },
    ]);
  }
}

/**
 * Everything that hangs off a campaign: FAQs, gallery, progress
 * updates and documents.
 *
 * One service because every operation starts the same way — prove the campaign
 * exists, then act on a child of it. Five services would repeat that check five
 * times, and the one that forgot it would let a caller write a FAQ onto a
 * campaign id they made up.
 */
@Injectable()
export class CampaignContentService {
  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly audit: AuditService,
    private readonly slugs: SlugService,
  ) {}

  /**
   * Every method routes through this.
   *
   * It is the authorization boundary for child records: without it, a caller
   * with permission over their own campaign could edit another campaign's FAQs
   * by passing a different id.
   */
  private async assertCampaign(campaignId: string) {
    const [row] = await this.database.db
      .select({ id: campaigns.id, title: campaigns.title, programId: campaigns.programId })
      .from(campaigns)
      .where(and(eq(campaigns.id, campaignId), isNull(campaigns.deletedAt)))
      .limit(1);

    if (!row) throw new NotFoundException('Campaign');
    return row;
  }

  /**
   * THE CAMPAIGN LOCK OF EVERY GALLERY WRITE (2026-11-28): the live campaign
   * row, locked FOR NO KEY UPDATE until the write commits. It is also the
   * check above for these writes, made under the lock, so an item of a
   * soft-deleted campaign is refused (404) like the campaign itself.
   *
   * The campaign edit form shows the gallery and saves it whole, so a gallery
   * change here is a save of the campaign: it must take turns with the form's
   * save (`CampaignsService.update`), which locks this same row in the same
   * mode and compares the gallery under it, refusing a form opened before the
   * change. FOR NO KEY UPDATE conflicts with itself and with every UPDATE of
   * the row, so that still holds, but not with the key-share lock a donor's
   * checkout takes on the row when it inserts a donation (see
   * `CampaignsService.readForm`), so a gallery change never makes a donor wait.
   *
   * THE ORDER (`media-locks.ts`): image rows first, then this row, then
   * gallery rows. A route that names an image (an add, making an item public,
   * an alt text or caption) locks it before calling this; the others start
   * here. In that one order, a gallery change, a campaign save and a delete of
   * an image can never each hold a row another waits for.
   */
  private async lockCampaign(tx: Tx, campaignId: string): Promise<void> {
    const [row] = await tx
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(and(eq(campaigns.id, campaignId), isNull(campaigns.deletedAt)))
      .for('no key update');

    if (!row) throw new NotFoundException('Campaign');
  }

  /**
   * Step 2 of THE ORDER for a gallery write that names a library image: its
   * row, locked before the campaign. FOR SHARE to add it or to make an item
   * public — the lock every save that adds a use takes (`lockMedia`), so a
   * delete or make-private of the image (FOR UPDATE, then its scan for uses)
   * takes turns with this write. FOR NO KEY UPDATE when this write also
   * changes the image row itself (alt text, caption): the single strongest
   * lock it needs, taken once, because a share lock upgraded later could
   * deadlock with another writer holding a share lock on the same row.
   *
   * A wait that runs out here is the image being changed (409 MEDIA_BUSY).
   * Returns the row found, if any; the caller decides what a missing or
   * private image means (`requireGalleryImage`).
   */
  private async lockImage(
    tx: Tx,
    mediaId: string,
    strength: 'share' | 'no key update',
  ): Promise<LockedMedia[]> {
    try {
      if (strength === 'share') return await lockMedia(tx, { ids: [mediaId] });
      const { rows } = await tx.execute(sql`
        SELECT m.id, m.url, m.storage_key, m.visibility::text AS visibility
          FROM media m
         WHERE m.id = ${mediaId}::uuid
           FOR NO KEY UPDATE
      `);
      return (rows as Array<Record<string, unknown>>).map((row) => ({
        id: String(row.id),
        url: (row.url as string | null) ?? null,
        storageKey: String(row.storage_key),
        visibility: row.visibility === 'private' ? 'private' : 'public',
      }));
    } catch (error) {
      throw mediaLockTimeout(error);
    }
  }

  // =========================================================================
  // Products — MOVED to CampaignProductsService (Phase 5)
  //
  // A campaign's products stopped being a child of the campaign when `products`
  // became a master entity. What a School Kit IS belongs to the catalogue; what
  // THIS campaign charges for one belongs to a junction row. Neither is content
  // hanging off a campaign the way a FAQ is, so neither is managed here.
  //
  // See modules/products/campaign-products.service.ts.
  // =========================================================================

  // =========================================================================
  // FAQs
  // =========================================================================

  async listFaqs(campaignId: string, options: { publishedOnly?: boolean } = {}) {
    await this.assertCampaign(campaignId);

    const filters = [eq(faqs.contextType, 'campaign'), eq(faqs.contextId, campaignId)];
    if (options.publishedOnly) filters.push(eq(faqs.isPublished, true));

    const items = await this.database.db
      .select()
      .from(faqs)
      .where(and(...filters))
      .orderBy(asc(faqs.displayOrder), asc(faqs.createdAt));

    return { items };
  }

  async createFaq(
    campaignId: string,
    input: { question: string; answer: string; displayOrder?: number; isPublished?: boolean },
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    await this.assertCampaign(campaignId);

    const [created] = await this.database.db
      .insert(faqs)
      .values({
        question: input.question,
        answer: input.answer,
        contextType: 'campaign',
        contextId: campaignId,
        displayOrder: input.displayOrder ?? 100,
        isPublished: input.isPublished ?? false,
      })
      .returning({ id: faqs.id });

    if (!created) throw new ConflictException('Could not create the FAQ.');

    await this.audit.record({
      action: 'campaign_faq.create',
      entityType: 'faq',
      entityId: created.id,
      userId: actor.id,
      newValues: { campaignId, question: input.question },
      ...context,
    });

    return this.getFaq(campaignId, created.id);
  }

  async getFaq(campaignId: string, faqId: string) {
    const [row] = await this.database.db
      .select()
      .from(faqs)
      .where(and(eq(faqs.id, faqId), eq(faqs.contextId, campaignId)))
      .limit(1);

    if (!row) throw new NotFoundException('FAQ');
    return row;
  }

  async updateFaq(
    campaignId: string,
    faqId: string,
    input: { question?: string; answer?: string; displayOrder?: number; isPublished?: boolean },
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    const before = await this.getFaq(campaignId, faqId);

    await this.database.db
      .update(faqs)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(faqs.id, faqId));

    await this.audit.record({
      action: 'campaign_faq.update',
      entityType: 'faq',
      entityId: faqId,
      userId: actor.id,
      oldValues: { question: before.question, isPublished: before.isPublished },
      newValues: input,
      ...context,
    });

    return this.getFaq(campaignId, faqId);
  }

  async deleteFaq(
    campaignId: string,
    faqId: string,
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    const before = await this.getFaq(campaignId, faqId);

    // A hard delete, unlike campaigns and programmes: an FAQ is editorial text
    // with nothing referencing it and no financial history attached, so
    // keeping a tombstone would clutter the table for no benefit. The audit
    // row below is what preserves the record of it having existed.
    await this.database.db.delete(faqs).where(eq(faqs.id, faqId));

    await this.audit.record({
      action: 'campaign_faq.delete',
      entityType: 'faq',
      entityId: faqId,
      userId: actor.id,
      oldValues: { question: before.question, answer: before.answer },
      severity: 'warning',
      ...context,
    });
  }

  // =========================================================================
  // Gallery
  // =========================================================================

  async listGallery(campaignId: string, options: { publicOnly?: boolean } = {}) {
    await this.assertCampaign(campaignId);

    const filters = [eq(campaignGallery.campaignId, campaignId)];
    if (options.publicOnly) filters.push(eq(campaignGallery.visibility, 'public'));

    const items = await this.database.db
      .select({
        id: campaignGallery.id,
        displayOrder: campaignGallery.displayOrder,
        visibility: campaignGallery.visibility,
        mediaId: media.id,
        storageKey: media.storageKey,
        url: media.url,
        altText: media.altText,
        caption: media.caption,
        width: media.width,
        height: media.height,
      })
      .from(campaignGallery)
      .innerJoin(media, eq(media.id, campaignGallery.mediaId))
      .where(and(...filters))
      .orderBy(asc(campaignGallery.displayOrder));

    return { items };
  }

  async addGalleryItem(
    campaignId: string,
    input: { mediaId: string; displayOrder?: number; visibility?: 'public' | 'private' },
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    const visibility = input.visibility ?? 'public';
    // Lower case, as Postgres returns a uuid, so the locked row is found by it.
    const mediaId = input.mediaId.toLowerCase();

    /*
      One transaction in THE ORDER (2026-11-28): the image FOR SHARE, then the
      campaign (`lockCampaign`), then the check and the insert. The image was
      read after the campaign with no lock, so a delete or make-private of it
      at the same moment could leave a gallery item naming a deleted image (a
      500 on the foreign key at best) or a public item of a private one. Now
      the delete waits for this insert and then sees the use (409), or this
      add waits for the delete and finds the image gone or private (422).
    */
    let row: { id: string; mediaId: string };
    try {
      row = await this.database.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);
        const locked = await this.lockImage(tx, mediaId, 'share');
        await this.lockCampaign(tx, campaignId);

        // A public gallery item is shown on the public page, so its image must
        // have a public URL. A private image can only be a private gallery item.
        requireGalleryImage(locked, mediaId, 'mediaId', {
          mustBePublic: visibility === 'public',
        });

        // After the existing images unless an order is given.
        const [last] = await tx
          .select({ value: sql<number>`coalesce(max(${campaignGallery.displayOrder}), 0)` })
          .from(campaignGallery)
          .where(eq(campaignGallery.campaignId, campaignId));

        const [inserted] = await tx
          .insert(campaignGallery)
          .values({
            campaignId,
            mediaId,
            displayOrder: input.displayOrder ?? Math.min(Number(last?.value ?? 0) + 10, 9999),
            visibility,
          })
          .onConflictDoNothing()
          .returning({ id: campaignGallery.id });

        if (!inserted) throw new ConflictException('That image is already in this gallery.');
        return { id: inserted.id, mediaId };
      });
    } catch (error) {
      throw galleryLockTimeout(error);
    }

    await this.audit.record({
      action: 'campaign_gallery.add',
      entityType: 'campaign_gallery',
      entityId: row.id,
      userId: actor.id,
      newValues: { campaignId, mediaId: row.mediaId, visibility },
      ...context,
    });

    return this.listGallery(campaignId);
  }

  /**
   * Put the gallery in the given order (Phase 13). `ids` must be exactly this
   * campaign's gallery items — an id from another campaign is refused, never
   * silently reordered.
   */
  async reorderGallery(
    campaignId: string,
    ids: string[],
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    try {
      await this.database.db.transaction(async (tx) => {
        // Bounded like every gallery write: a save in progress means a 409, never a hang.
        await tx.execute(BOUNDED_LOCK_WAIT);
        // The campaign first (`lockCampaign`), then the check, under the lock.
        await this.lockCampaign(tx, campaignId);

        const current = await tx
          .select({ id: campaignGallery.id })
          .from(campaignGallery)
          .where(eq(campaignGallery.campaignId, campaignId));
        const known = new Set(current.map((row) => row.id));
        if (ids.length !== known.size || ids.some((id) => !known.has(id))) {
          throw new ValidationException([
            {
              field: 'ids',
              code: 'mismatch',
              message: 'List every image in this gallery exactly once, and no others.',
            },
          ]);
        }

        for (const [index, id] of ids.entries()) {
          await tx
            .update(campaignGallery)
            .set({ displayOrder: (index + 1) * 10, updatedAt: new Date() })
            .where(and(eq(campaignGallery.id, id), eq(campaignGallery.campaignId, campaignId)));
        }
      });
    } catch (error) {
      throw galleryLockTimeout(error);
    }

    await this.audit.record({
      action: 'campaign_gallery.reorder',
      entityType: 'campaign',
      entityId: campaignId,
      userId: actor.id,
      newValues: { order: ids },
      ...context,
    });

    return this.listGallery(campaignId);
  }

  async updateGalleryItem(
    campaignId: string,
    itemId: string,
    input: {
      altText?: string;
      caption?: string | null;
      displayOrder?: number;
      visibility?: 'public' | 'private';
    },
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    /*
      THIS CHANGES THE GALLERY ITEM, NOT THE IMAGE (owner, 2026-11-28).

      Making an item private hides that item only: the media row is not
      touched. It used to set the shared image private (and drop its url)
      behind everyone's back — without moving the object between buckets and
      without checking where else it was shown, so another campaign's cover
      or a published post could lose its picture. An image's own privacy now
      changes only in the media library, which checks its uses first.

      Making an item public needs the image itself to be public: a public
      item is shown on the public page. The image is locked FOR SHARE first,
      so a make-private of it takes turns with this (`lockImage`). An alt
      text or caption is still written to the image's row, as before, under
      FOR NO KEY UPDATE taken first instead. Either lock comes before the
      campaign's (THE ORDER); a write that needs neither starts at the
      campaign, as before.
    */
    const setsImageRow = input.altText !== undefined || input.caption !== undefined;
    const needsImage = setsImageRow || input.visibility === 'public';

    try {
      await this.database.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);

        // Which image this item shows, to lock it first. An item's image never
        // changes (only its place and its visibility do), so this plain read
        // cannot name the wrong row; the item itself is re-read under the lock.
        let locked: LockedMedia[] = [];
        let imageId: string | undefined;
        if (needsImage) {
          const [item] = await tx
            .select({ mediaId: campaignGallery.mediaId })
            .from(campaignGallery)
            .where(and(eq(campaignGallery.id, itemId), eq(campaignGallery.campaignId, campaignId)))
            .limit(1);
          imageId = item?.mediaId;
          if (imageId) {
            locked = await this.lockImage(tx, imageId, setsImageRow ? 'no key update' : 'share');
          }
        }

        // Then the campaign (`lockCampaign`, 404 when deleted), then the item, under the lock.
        await this.lockCampaign(tx, campaignId);

        const [existing] = await tx
          .select({ id: campaignGallery.id, mediaId: campaignGallery.mediaId })
          .from(campaignGallery)
          .where(and(eq(campaignGallery.id, itemId), eq(campaignGallery.campaignId, campaignId)))
          .limit(1);

        // Also when the item appeared only after the first read: its image is not locked.
        if (!existing || (needsImage && existing.mediaId !== imageId)) {
          throw new NotFoundException('Gallery image');
        }

        if (input.visibility === 'public') {
          requireGalleryImage(locked, existing.mediaId, 'visibility', { mustBePublic: true });
        }

        if (input.displayOrder !== undefined || input.visibility !== undefined) {
          await tx
            .update(campaignGallery)
            .set({
              ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
              ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
              updatedAt: new Date(),
            })
            .where(eq(campaignGallery.id, itemId));
        }

        if (setsImageRow) {
          await tx
            .update(media)
            .set({
              ...(input.altText !== undefined ? { altText: input.altText } : {}),
              ...(input.caption !== undefined ? { caption: input.caption } : {}),
              updatedAt: new Date(),
            })
            .where(eq(media.id, existing.mediaId));
        }
      });
    } catch (error) {
      throw galleryLockTimeout(error);
    }

    await this.audit.record({
      action: 'campaign_gallery.update',
      entityType: 'campaign_gallery',
      entityId: itemId,
      userId: actor.id,
      newValues: input,
      ...context,
    });

    return this.listGallery(campaignId);
  }

  async removeGalleryItem(
    campaignId: string,
    itemId: string,
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    try {
      await this.database.db.transaction(async (tx) => {
        // Bounded like every gallery write: a save in progress means a 409, never a hang.
        await tx.execute(BOUNDED_LOCK_WAIT);
        // The campaign first (`lockCampaign`), then the item, under the lock.
        await this.lockCampaign(tx, campaignId);

        const [existing] = await tx
          .select({ id: campaignGallery.id })
          .from(campaignGallery)
          .where(and(eq(campaignGallery.id, itemId), eq(campaignGallery.campaignId, campaignId)))
          .limit(1);

        if (!existing) throw new NotFoundException('Gallery image');

        // Removes the image from THIS gallery. The media row survives, because it
        // may be used by another campaign and because deleting the stored object
        // is a storage operation with its own lifecycle.
        await tx.delete(campaignGallery).where(eq(campaignGallery.id, itemId));
      });
    } catch (error) {
      throw galleryLockTimeout(error);
    }

    await this.audit.record({
      action: 'campaign_gallery.remove',
      entityType: 'campaign_gallery',
      entityId: itemId,
      userId: actor.id,
      ...context,
    });

    return this.listGallery(campaignId);
  }

  // =========================================================================
  // Progress updates  (stored in `impact_updates`)
  // =========================================================================

  async listUpdates(campaignId: string, options: { publishedOnly?: boolean } = {}) {
    await this.assertCampaign(campaignId);

    const filters = [eq(impactUpdates.campaignId, campaignId)];
    if (options.publishedOnly) {
      filters.push(eq(impactUpdates.status, 'published'), eq(impactUpdates.isPublic, true));
    }

    const items = await this.database.db
      .select()
      .from(impactUpdates)
      .where(and(...filters))
      .orderBy(desc(impactUpdates.impactDate));

    return { items };
  }

  async createUpdate(
    campaignId: string,
    input: {
      title: string;
      description: string;
      impactDate: string;
      location?: string | null;
      state?: string | null;
      metricType?: string | null;
      metricValue?: number | null;
      metricUnit?: string | null;
      verificationMethod?: string | null;
      statistics?: Record<string, unknown> | null;
    },
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    const campaign = await this.assertCampaign(campaignId);

    /**
     * An impact update now has a URL of its own, `/impact/[slug]`.
     *
     * Added in Phase 9. Allocated here rather than left to the caller because
     * this endpoint takes no slug: a campaign update is written in the
     * campaign's own editor, where nobody is thinking about an address. The
     * allocator de-duplicates, so two campaigns both reporting "October
     * progress" get distinct URLs rather than a constraint violation.
     */
    const slug = await this.slugs.allocate('impact', { title: input.title });

    const [created] = await this.database.db
      .insert(impactUpdates)
      .values({
        campaignId,
        slug,
        // Inherited so the update rolls up to the programme as well without
        // anyone having to remember to set it.
        programId: campaign.programId,
        title: input.title,
        description: input.description,
        impactDate: input.impactDate,
        location: input.location ?? null,
        state: input.state ?? null,
        metricType: input.metricType ?? null,
        metricValue: input.metricValue ?? null,
        metricUnit: input.metricUnit ?? null,
        verificationMethod: input.verificationMethod ?? null,
        statistics: input.statistics ?? null,
        status: 'draft',
        isPublic: false,
      })
      .returning({ id: impactUpdates.id });

    if (!created) throw new ConflictException('Could not create the update.');

    await this.audit.record({
      action: 'campaign_update.create',
      entityType: 'impact_update',
      entityId: created.id,
      userId: actor.id,
      newValues: { campaignId, title: input.title },
      ...context,
    });

    return this.getUpdate(campaignId, created.id);
  }

  async getUpdate(campaignId: string, updateId: string) {
    const [row] = await this.database.db
      .select()
      .from(impactUpdates)
      .where(and(eq(impactUpdates.id, updateId), eq(impactUpdates.campaignId, campaignId)))
      .limit(1);

    if (!row) throw new NotFoundException('Update');
    return row;
  }

  async updateUpdate(
    campaignId: string,
    updateId: string,
    input: Record<string, unknown>,
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    const before = await this.getUpdate(campaignId, updateId);

    // Allow-list: `status` and `isPublic` move only through `publishUpdate`.
    const allowed = [
      'title',
      'description',
      'impactDate',
      'location',
      'state',
      'metricType',
      'metricValue',
      'metricUnit',
      'verificationMethod',
      'statistics',
    ];
    const fields: Record<string, unknown> = {};
    for (const key of allowed) {
      if (input[key] !== undefined) fields[key] = input[key];
    }

    await this.database.db
      .update(impactUpdates)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(impactUpdates.id, updateId));

    await this.audit.record({
      action: 'campaign_update.update',
      entityType: 'impact_update',
      entityId: updateId,
      userId: actor.id,
      oldValues: { title: before.title },
      newValues: fields,
      ...context,
    });

    return this.getUpdate(campaignId, updateId);
  }

  async setUpdatePublished(
    campaignId: string,
    updateId: string,
    published: boolean,
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    return this.setUpdateStatus(
      campaignId,
      updateId,
      published ? 'published' : 'draft',
      actor,
      context,
    );
  }

  /** Draft, published or archived (Phase 13 adds archived). */
  async setUpdateStatus(
    campaignId: string,
    updateId: string,
    status: 'draft' | 'published' | 'archived',
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    const before = await this.getUpdate(campaignId, updateId);
    const published = status === 'published';

    /**
     * Decision A14 in its narrowest form: an update carrying a figure must say
     * how the figure was established before it is published. A number on a
     * public page with no stated basis is exactly what the rule exists to stop.
     */
    if (published && before.metricValue !== null && !before.verificationMethod?.trim()) {
      throw new ValidationException(
        [
          {
            field: 'verificationMethod',
            code: 'required',
            message:
              'This update reports a figure, so it needs a line saying how that figure was counted.',
          },
        ],
        'Explain how the number was established before publishing.',
      );
    }

    await this.database.db
      .update(impactUpdates)
      .set({
        status,
        // Only a published update is public; draft and archived are not.
        isPublic: published,
        publishedAt: published ? (before.publishedAt ?? new Date()) : before.publishedAt,
        updatedAt: new Date(),
      })
      .where(eq(impactUpdates.id, updateId));

    const verb =
      status === 'published' ? 'publish' : status === 'archived' ? 'archive' : 'unpublish';
    await this.audit.record({
      action: `campaign_update.${verb}`,
      entityType: 'impact_update',
      entityId: updateId,
      userId: actor.id,
      oldValues: { status: before.status },
      newValues: { status },
      severity: 'warning',
      ...context,
    });

    return this.getUpdate(campaignId, updateId);
  }

  // =========================================================================
  // Documents
  // =========================================================================

  /**
   * Documents attached to a campaign.
   *
   * `publicOnly` is what the public endpoint passes. Private and restricted
   * documents are filtered IN THE QUERY rather than after it — a private
   * document that is fetched and then dropped has still been read into a
   * response object that something might serialise.
   */
  async listDocuments(campaignId: string, options: { publicOnly?: boolean } = {}) {
    await this.assertCampaign(campaignId);

    const filters = [eq(documents.relatedType, 'campaign'), eq(documents.relatedId, campaignId)];
    if (options.publicOnly) {
      filters.push(eq(documents.visibility, 'public'), sql`${documents.publishedAt} IS NOT NULL`);
    }

    const items = await this.database.db
      .select({
        id: documents.id,
        title: documents.title,
        description: documents.description,
        documentType: documents.documentType,
        fileName: documents.fileName,
        mimeType: documents.mimeType,
        sizeBytes: documents.sizeBytes,
        financialYear: documents.financialYear,
        visibility: documents.visibility,
        publishedAt: documents.publishedAt,
        // `fileUrl` is returned ONLY for public documents. A private document's
        // location is released through a signed URL by the download endpoint,
        // which checks permission at the moment of access.
        fileUrl: sql<
          string | null
        >`CASE WHEN ${documents.visibility} = 'public' THEN ${documents.fileUrl} ELSE NULL END`,
      })
      .from(documents)
      .where(and(...filters))
      .orderBy(desc(documents.publishedAt));

    return { items };
  }
}
