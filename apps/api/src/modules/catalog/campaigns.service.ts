import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, ilike, isNull, ne, notInArray, or, sql, type SQL } from 'drizzle-orm';

import {
  campaignGallery,
  campaigns,
  donations,
  programs,
  type Campaign,
  type DatabaseClient,
} from '@sailent/database';
import {
  campaignProgress,
  canTransitionCampaign,
  daysRemaining,
  type CampaignStatus,
} from '@sailent/validation';
import type { ApiErrorDetail, AuthenticatedActor } from '@sailent/types';

import { DATABASE } from '../database/database.module.js';
import { AuditService } from '../audit/audit.service.js';
import {
  lockMedia,
  mediaLockTimeout,
  requireMediaIds,
  requirePublicCover,
  unusableImageAdded,
  type LockedMedia,
  type TextImageProblem,
} from '../media/media-locks.js';
import { SlugService } from './slug.service.js';
import type { AuditContext } from './programs.service.js';
import {
  ConflictException,
  NotFoundException,
  StaleEditException,
  ValidationException,
} from '../../common/exceptions.js';
import {
  offsetFor,
  paginate,
  resolveSort,
  type PaginationQuery,
} from '../../common/dto/pagination.dto.js';
import { EditFingerprintService } from '../../common/security/edit-fingerprint.service.js';
import { BOUNDED_LOCK_WAIT, isLockTimeout } from '../../common/utils/lock-timeout.js';
import { CAMPAIGN_STORY_WORDS } from '../../common/utils/campaign-summary.js';

type Tx = Parameters<Parameters<DatabaseClient['db']['transaction']>[0]>[0];

/**
 * WHAT THE ADMIN CAMPAIGN FORM POSTS (2026-11-28), and so exactly what its
 * edit fingerprint covers, with the gallery's media ids in order.
 *
 * Read from `updateCampaign` (apps/web/src/lib/admin/actions.ts) and the edit
 * form (campaign-form.tsx). Only these, because a change to anything else
 * cannot be overwritten by that form, so it must not refuse it:
 * - lifecycle, counters and `updated_at` change on a publish, a pause or a
 *   donation, and an open form must survive all three;
 * - `city`, `stopAtGoal`, `allowCustomAmount`, `minDonationAmount`,
 *   `impactNotes`, `metaTitle`, `metaDescription`, `supportProvides`, `slug`
 *   and `shortDescription` are writable here, but the form has no field for
 *   them. The last three left it on 2026-11-29 (owner: "remove this section";
 *   "remove this from admin side i dont want this"): a campaign's URL is made
 *   from its title when it is created and never changes from the form, and a
 *   public answer's `shortDescription` is the story's first lines
 *   (`common/utils/campaign-summary.ts`). What they hold stays stored;
 * - `beneficiaryContext`, `startDate`, `endDate`, `fundUtilization` and
 *   `internalNotes` are sent by `updateCampaign` only when the form has those
 *   fields, and it has none of them today.
 * A field added to the form must be added here, or a stale save of it goes
 * through unnoticed (campaign-edits.spec checks each one refuses).
 *
 * ONE GAP, until the web step lands: the form leaves out any gallery image
 * without a URL (a private one), so the gallery it posts depends on which
 * images are public, which this does not cover. A form opened while an image
 * was private, and saved after a colleague made it public in the media
 * library, removes it from the gallery unrefused. Saved without that change,
 * the same form removes it too (it never shows private images), so this is
 * the form's existing loss, not one the fingerprint adds. It closes when the
 * form keeps private images, the fix planned with the campaign web step, after
 * which what it posts depends only on the gallery rows.
 */
const FORM_COLUMNS = {
  title: campaigns.title,
  programId: campaigns.programId,
  coverImage: campaigns.coverImage,
  description: campaigns.description,
  videoUrl: campaigns.videoUrl,
  location: campaigns.location,
  state: campaigns.state,
  fundraisingGoal: campaigns.fundraisingGoal,
  beneficiaryTarget: campaigns.beneficiaryTarget,
  presetAmounts: campaigns.presetAmounts,
  isFeatured: campaigns.isFeatured,
  featuredOrder: campaigns.featuredOrder,
  isHero: campaigns.isHero,
  heroOrder: campaigns.heroOrder,
} as const;

type FormFields = Pick<Campaign, keyof typeof FORM_COLUMNS>;

/** A save from a form opened before somebody else saved the campaign or its gallery. */
const SAVED_SINCE_OPENED =
  'This campaign has been saved since you opened it, by someone else or in another tab.';

/**
 * A save that waited the full bound (`BOUNDED_LOCK_WAIT`) on another save of
 * the campaign: a lock wait that ran out on the CAMPAIGN row. One that ran
 * out on an image row is the image being changed instead (`MEDIA_BUSY`).
 * The gallery routes answer the same (campaign-content.service.ts).
 */
export const BEING_SAVED = 'This is being saved by someone else right now. Try again in a moment.';

/** What a save's new values name, for its image locks and checks. */
interface NamedImages {
  coverImage?: string | null;
  galleryMediaIds?: readonly string[] | null;
  /** The story, Markdown written in the blog's editor, which can show library images. */
  description?: string | null;
}

/** The campaign row as a save finds it under its lock: the images it already holds. */
interface HeldImages {
  coverImage: string | null;
  galleryMediaIds: readonly string[];
  /** The story as stored: the images it already names are left alone. */
  description: string | null;
}

/**
 * A story that adds an image it may not (2026-11-28): the article body's
 * refusals (blog.service.ts), with the same codes, worded for a story. The
 * rule is the one both share, `unusableImageAdded` (media-locks.ts).
 */
const STORY_REFUSALS: Record<TextImageProblem, ApiErrorDetail> = {
  media_private: {
    field: 'description',
    code: 'media_private',
    message:
      'The story shows a private image. Make it public in the media library, or remove it from the story.',
  },
  media_missing: {
    field: 'description',
    code: 'media_missing',
    message:
      'The story shows an image that is no longer in the media library. Remove it, or choose another.',
  },
};

export interface CampaignWriteInput {
  title: string;
  slug?: string;
  programId?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  beneficiaryContext?: string | null;
  coverImage?: string | null;
  categoryId?: string | null;
  location?: string | null;
  state?: string | null;
  city?: string | null;
  startDate?: Date | null;
  endDate?: Date | null;
  fundraisingGoal?: number;
  beneficiaryTarget?: number | null;
  fundUtilization?: string | null;
  stopAtGoal?: boolean;
  allowCustomAmount?: boolean;
  minDonationAmount?: number;
  presetAmounts?: number[] | null;
  supportProvides?: string | null;
  videoUrl?: string | null;
  galleryMediaIds?: string[] | null;
  isFeatured?: boolean;
  featuredOrder?: number | null;
  /** A slide of the homepage hero (any number; the web shows the first five). */
  isHero?: boolean;
  heroOrder?: number | null;
  impactNotes?: { label: string; value: number; unit?: string }[] | null;
  internalNotes?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
}

/** An edit: any writable field, and the fingerprint the form was opened with. */
export type CampaignUpdateInput = Partial<CampaignWriteInput> & {
  /** `editFingerprint` from the GET that opened the form. Absent: not compared. */
  expectedFingerprint?: string;
};

export interface CampaignListQuery extends PaginationQuery {
  status?: CampaignStatus | 'all';
  categoryId?: string;
  programId?: string;
  slug?: string;
  state?: string;
  startsAfter?: Date;
  endsBefore?: Date;
}

const SORTABLE = {
  createdAt: campaigns.createdAt,
  updatedAt: campaigns.updatedAt,
  title: campaigns.title,
  endDate: campaigns.endDate,
  startDate: campaigns.startDate,
  amountRaised: campaigns.amountRaised,
  fundraisingGoal: campaigns.fundraisingGoal,
  status: campaigns.status,
} as const;

/**
 * Campaign administration.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * TWO INVARIANTS GOVERN THIS FILE.
 *
 * 1. `amountRaised`, `donorCount` and `beneficiariesReached` are NEVER written
 *    from a request payload. They are derived counters (decision A6), moved
 *    only inside the transaction that records a captured payment. The
 *    protection is structural: `writableFields()` is an allow-list and they
 *    are not on it, so there is no code path from a request body to those
 *    columns — not one that is checked and passes, one that does not exist.
 *
 * 2. Status changes go through `canTransitionCampaign`. A request naming any
 *    other transition is refused here, server-side, whatever the UI offered.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * CONCURRENCY, for Phase 5. When payment capture lands it must update the
 * counters as:
 *
 *     BEGIN;
 *     SELECT amount_raised FROM campaigns WHERE id = $1 FOR UPDATE;
 *     UPDATE campaigns SET amount_raised = amount_raised + $2 ... WHERE id = $1;
 *     COMMIT;
 *
 * — the increment expressed IN SQL, under a row lock taken in the same
 * transaction that writes the donation. Read-modify-write in application code
 * loses concurrent donations silently, and the ones it loses are real money.
 * Nothing in this service changes those columns. Since 2026-11-28 `update()`
 * locks the row too, for a different reason (comparing the edit form's
 * fingerprint, see there), with FOR NO KEY UPDATE, which conflicts with the
 * capture's FOR UPDATE: a save and a capture take turns for a moment, and
 * neither waits on anything the other is waiting for. It does NOT conflict
 * with the key-share lock a checkout's INSERT of a donation takes on this
 * row, so a donor is not made to wait for an admin's save (`readForm`). The
 * one exception is a save that renames the slug, a key column: it takes
 * FOR UPDATE, up front, and a checkout waits for its short transaction.
 */
@Injectable()
export class CampaignsService {
  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly slugs: SlugService,
    private readonly audit: AuditService,
    private readonly fingerprints: EditFingerprintService,
  ) {}

  // -------------------------------------------------------------------------
  // Reads
  // -------------------------------------------------------------------------

  async list(query: CampaignListQuery) {
    const filters: SQL[] = [isNull(campaigns.deletedAt)];

    if (query.status && query.status !== 'all') {
      filters.push(eq(campaigns.status, query.status));
    } else {
      filters.push(ne(campaigns.status, 'archived'));
    }
    if (query.programId) filters.push(eq(campaigns.programId, query.programId));
    // Exact, for the admin preview, which is addressed by URL (2026-11-29: the
    // search below also reads stories, so a URL's word can match many).
    if (query.slug) filters.push(eq(campaigns.slug, query.slug));
    if (query.state) filters.push(eq(campaigns.state, query.state));
    if (query.startsAfter) filters.push(sql`${campaigns.startDate} >= ${query.startsAfter}`);
    if (query.endsBefore) filters.push(sql`${campaigns.endDate} <= ${query.endsBefore}`);

    if (query.q) {
      const term = `%${query.q}%`;
      const search = or(
        ilike(campaigns.title, term),
        // The story's words (2026-11-29), and the short description typed before
        // the field went, so a campaign stays findable by it.
        ilike(campaigns.shortDescription, term),
        ilike(CAMPAIGN_STORY_WORDS, term),
        ilike(campaigns.slug, term),
        ilike(campaigns.location, term),
      );
      if (search) filters.push(search);
    }

    const where = and(...filters);
    const { column, direction } = resolveSort(query.sort ?? '-createdAt', SORTABLE, 'createdAt');

    const [rows, [count]] = await Promise.all([
      this.database.db
        .select({
          id: campaigns.id,
          title: campaigns.title,
          slug: campaigns.slug,
          shortDescription: campaigns.shortDescription,
          coverImage: campaigns.coverImage,
          status: campaigns.status,
          category: campaigns.category,
          location: campaigns.location,
          state: campaigns.state,
          fundraisingGoal: campaigns.fundraisingGoal,
          amountRaised: campaigns.amountRaised,
          currency: campaigns.currency,
          donorCount: campaigns.donorCount,
          beneficiaryTarget: campaigns.beneficiaryTarget,
          beneficiariesReached: campaigns.beneficiariesReached,
          startDate: campaigns.startDate,
          endDate: campaigns.endDate,
          isFeatured: campaigns.isFeatured,
          featuredOrder: campaigns.featuredOrder,
          isHero: campaigns.isHero,
          heroOrder: campaigns.heroOrder,
          publishedAt: campaigns.publishedAt,
          createdAt: campaigns.createdAt,
          updatedAt: campaigns.updatedAt,
          programId: campaigns.programId,
          programTitle: programs.title,
          programSlug: programs.slug,
          // Raw SQL with an alias — see the note in categories.service.ts.
          productCount: sql<number>`(
            SELECT count(*)::int FROM campaign_products cp
            WHERE cp.campaign_id = campaigns.id AND cp.deleted_at IS NULL
          )`,
        })
        .from(campaigns)
        // Joined, not fetched per row: a list of twenty campaigns issuing
        // twenty programme lookups is the N+1 this join exists to avoid.
        .leftJoin(programs, eq(programs.id, campaigns.programId))
        .where(where)
        /*
          A DETERMINISTIC TIEBREAKER.

          Rows seeded or written in one statement share a `created_at` to the
          microsecond, and Postgres gives no defined order among ties — so two
          identical queries can return them in different orders. On a paginated
          list that is not cosmetic: a row can appear on page one AND page two,
          or on neither. It surfaced as a cross-suite test failure that passed
          in isolation, which is what an unstable sort looks like from outside.
        */
        .orderBy(direction === 'desc' ? desc(column) : asc(column), campaigns.id)
        .limit(query.limit)
        .offset(offsetFor(query.page, query.limit)),
      this.database.db
        .select({ value: sql<number>`count(*)::int` })
        .from(campaigns)
        .where(where),
    ]);

    return paginate(
      rows.map((row) => this.withProgress(row)),
      query.page,
      query.limit,
      count?.value ?? 0,
    );
  }

  /**
   * One campaign for the admin, with the `editFingerprint` its edit form is
   * opened with (2026-11-28; a save sends it back as `expectedFingerprint`).
   *
   * Built from the very row this returns, so it is the fingerprint of what the
   * form shows. The gallery is read after the row, and the edit page reads the
   * gallery it shows later still, so a gallery change in between makes the
   * save refused, never let through.
   */
  async getById(id: string) {
    const campaign = await this.read(id);
    const galleryMediaIds = await this.galleryMediaIds(this.database.db, campaign.id);
    return { ...campaign, editFingerprint: this.fingerprintOf(campaign, galleryMediaIds) };
  }

  /**
   * The admin view of one live campaign, without a fingerprint. A save reads
   * it to validate against and returns it with the fingerprint of what the
   * save itself wrote, never one computed from this later read.
   */
  private async read(id: string) {
    const [row] = await this.database.db
      .select({
        campaign: campaigns,
        programTitle: programs.title,
        programSlug: programs.slug,
        categoryName: programs.title,
      })
      .from(campaigns)
      .leftJoin(programs, eq(programs.id, campaigns.programId))
      .where(and(eq(campaigns.id, id), isNull(campaigns.deletedAt)))
      .limit(1);

    if (!row) throw new NotFoundException('Campaign');

    const slugHistory = await this.slugs.history('campaign', id);

    return {
      ...this.withProgress(row.campaign),
      programTitle: row.programTitle,
      programSlug: row.programSlug,
      categoryName: row.categoryName,
      slugHistory,
    };
  }

  /** Attach the single, shared progress calculation to a campaign row. */
  private withProgress<
    T extends {
      fundraisingGoal: number;
      amountRaised: number;
      endDate: Date | null;
      beneficiaryTarget?: number | null;
      beneficiariesReached?: number;
    },
  >(row: T) {
    return {
      ...row,
      progress: campaignProgress(row.fundraisingGoal, row.amountRaised),
      daysRemaining: daysRemaining(row.endDate),
    };
  }

  // -------------------------------------------------------------------------
  // Writes
  // -------------------------------------------------------------------------

  async create(input: CampaignWriteInput, actor: AuthenticatedActor, context: AuditContext) {
    const programRow = await this.assertProgramExists(input.programId);
    // The form has no URL field (2026-11-29): a title with no Latin letters
    // still gets one ("campaign-…", `SlugService.allocate`).
    const slug = await this.slugs.allocate('campaign', {
      title: input.title,
      slug: input.slug,
      fallback: 'campaign',
    });

    this.assertDatesCoherent(input.startDate ?? null, input.endDate ?? null);

    /*
      ONE TRANSACTION, IMAGES FIRST (2026-11-28; `media-locks.ts` states THE
      ORDER). The cover and the gallery images are locked FOR SHARE and
      checked on those locked rows, then the campaign and its gallery are
      written, all before anything commits. The cover used to be checked on
      the pool before the insert, and the gallery not at all, in separate
      statements: an image deleted or made private at that moment could
      become the cover of a new campaign, a private image became a PUBLIC
      gallery item, and an id not in the library failed on the foreign key
      after the campaign row was already written (a 500, and half a
      campaign). There is no campaign row to lock yet; everything the new
      values name is new, so everything is checked — the images the story
      shows too (2026-11-28), locked in the same statement.
    */
    let created: { id: string } | undefined;
    try {
      created = await this.database.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);
        const images = await this.lockNamedImages(tx, input);
        this.requireUsableImages(images, input, {
          coverImage: null,
          galleryMediaIds: [],
          description: null,
        });

        const [row] = await tx
          .insert(campaigns)
          .values({
            ...this.writableFields(input),
            title: input.title,
            slug,
            // Zero is permitted ONLY while the campaign is a draft — the database
            // check and `assertPublishable` both require a real goal before it can
            // become public. It lets an operator save a campaign before they know
            // the number.
            fundraisingGoal: input.fundraisingGoal ?? 0,
            category: programRow?.title ?? null,
            status: 'draft',
          })
          .returning({ id: campaigns.id });
        if (!row) return undefined;

        const galleryIds = input.galleryMediaIds ?? [];
        for (let i = 0; i < galleryIds.length; i++) {
          await tx
            .insert(campaignGallery)
            .values({
              campaignId: row.id,
              mediaId: galleryIds[i]!,
              displayOrder: (i + 1) * 10,
              visibility: 'public',
            })
            .onConflictDoNothing();
        }
        return row;
      });
    } catch (error) {
      // No campaign row exists to wait for: any wait that ran out was on an
      // image (`lockNamedImages` has already made it MEDIA_BUSY).
      throw mediaLockTimeout(error);
    }

    if (!created) throw new ConflictException('Could not create the campaign.');

    await this.audit.record({
      action: 'campaign.create',
      entityType: 'campaign',
      entityId: created.id,
      userId: actor.id,
      newValues: { title: input.title, slug, fundraisingGoal: input.fundraisingGoal ?? 0 },
      ...context,
    });

    return this.getById(created.id);
  }

  /**
   * Save the campaign edit form.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * A SAVE FROM A FORM OPENED BEFORE SOMEBODY ELSE SAVED IS REFUSED (owner,
   * 2026-11-28: "go ahead with all").
   *
   * The edit form sends every field it shows, and the whole gallery, so a form
   * opened earlier and saved later used to put its older values back over a
   * colleague's newer save, and drop any image added to the gallery since. The
   * form now sends back the `editFingerprint` it was opened with, and it is
   * compared HERE, inside the save's one transaction, against the campaign row
   * this transaction has locked and the gallery as it stands under that lock.
   * A comparison made before the transaction could pass, and a colleague's
   * save then commit between it and the write; under the lock nothing can
   * change in between, because every other writer of the row or its gallery
   * (the gallery routes included) takes the same lock first. A refused save
   * rolls back: nothing is written, no slug is retired, nothing is audited.
   *
   * A request without `expectedFingerprint` (a script, an older page) is not
   * compared. A donation, a publish or a pause changes nothing the fingerprint
   * covers (`FORM_COLUMNS`), so none of them refuses an open form.
   *
   * The fingerprint returned is that of what THIS save wrote, read inside its
   * own transaction. A re-read after the commit could already be somebody
   * else's save, and the form would adopt it while showing this person's
   * values.
   *
   * ONE LOCK ORDER for every writer of a campaign and its gallery
   * (2026-11-28, THE ORDER in `media-locks.ts`):
   *   1. the bounded wait (`BOUNDED_LOCK_WAIT`);
   *   2. FOR SHARE on every library image the NEW values name — the cover,
   *      every gallery image and every image the story shows, changed or
   *      not — in one statement, so in one id order;
   *   3. the campaign row, FOR NO KEY UPDATE (FOR UPDATE when the save
   *      renames the slug, see `readForm`), and its gallery as it stands
   *      under that lock;
   *   4. the checks, judged from those locked rows;
   *   5. the writes: the row, then its gallery rows.
   * Locking in any other order could leave a save and a gallery change (or
   * a delete of an image) each holding a row the other waits for.
   *
   * A PHOTO THAT IS STILL USED CANNOT BE DELETED OR MADE PRIVATE (owner,
   * 2026-11-28). The delete and the make-private lock the image FOR UPDATE
   * and then scan every use; this save holds FOR SHARE on the same row until
   * it commits. So the two take turns: either the delete's scan sees this
   * save's cover, gallery image or story image and refuses (409), or this
   * save finds the image gone or private and refuses (422 on `coverImage`,
   * `galleryMediaIds` or `description`) — never a page left naming a deleted
   * image. The story is Markdown from the blog's editor, which inserts
   * library images (2026-11-28); it follows the article body's rule.
   * ══════════════════════════════════════════════════════════════════════════
   */
  async update(
    id: string,
    input: CampaignUpdateInput,
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    // A condition of the save, not a field of it: never written, never audited.
    const { expectedFingerprint, ...changes } = input;
    const before = await this.read(id);

    const programRow =
      changes.programId !== undefined ? await this.assertProgramExists(changes.programId) : null;

    this.assertDatesCoherent(
      changes.startDate !== undefined ? changes.startDate : before.startDate,
      changes.endDate !== undefined ? changes.endDate : before.endDate,
    );

    /**
     * Lowering a goal below what has already been raised is refused. It would
     * make the campaign instantly over-funded and the progress bar meaningless,
     * and it is almost always a typo rather than an intention.
     */
    if (changes.fundraisingGoal !== undefined && changes.fundraisingGoal < before.amountRaised) {
      throw new ValidationException(
        [
          {
            field: 'fundraisingGoal',
            code: 'below_raised',
            message: `The goal cannot be less than the ${(before.amountRaised / 100).toLocaleString('en-IN')} rupees already raised.`,
          },
        ],
        'That goal is lower than the amount already raised.',
      );
    }

    let slug = before.slug;
    if (changes.slug !== undefined && changes.slug !== before.slug) {
      slug = await this.slugs.allocate('campaign', {
        title: changes.title ?? before.title,
        slug: changes.slug,
        exceptId: id,
      });
    }
    // Known before the transaction, so its one campaign lock is strong enough (`readForm`).
    const renames = slug !== before.slug;

    const editFingerprint = await this.database.db
      .transaction(async (tx) => {
        // 1. First, so a colleague's save in progress is waited on for a bounded time only.
        await tx.execute(BOUNDED_LOCK_WAIT);

        // 2. The images the new values name, before the campaign row.
        const images = await this.lockNamedImages(tx, changes);

        // 3. What the form would replace, the row locked until this commits or rolls back.
        const current = await this.readForm(tx, id, {
          lock: renames ? 'update' : 'no key update',
        });
        if (current === null) throw new NotFoundException('Campaign');
        if (
          expectedFingerprint !== undefined &&
          !this.fingerprints.matches(expectedFingerprint, current.fingerprint)
        ) {
          throw new StaleEditException(SAVED_SINCE_OPENED);
        }

        // 4. A new cover, gallery or story image must still be in the library, and public.
        this.requireUsableImages(images, changes, current);

        if (renames) {
          await this.slugs.retire('campaign', id, before.slug, actor.id, tx);
        }

        await tx
          .update(campaigns)
          .set({
            ...this.writableFields(changes),
            // Only a rename writes the slug, so only a rename changes a key
            // column and needs the FOR UPDATE it took at step 3.
            ...(renames ? { slug } : {}),
            ...(programRow ? { category: programRow.title } : {}),
            updatedAt: new Date(),
          })
          .where(eq(campaigns.id, id));

        if (changes.galleryMediaIds !== undefined) {
          await this.writeGallery(tx, id, changes.galleryMediaIds ?? []);
        }

        const saved = await this.readForm(tx, id);
        if (saved === null) throw new NotFoundException('Campaign');
        return saved.fingerprint;
      })
      .catch((error: unknown) => {
        // Rolled back after waiting the full bound: nothing was written. A
        // wait on an image has already become MEDIA_BUSY (`lockNamedImages`);
        // a raw lock timeout here came later, on the campaign row: a
        // colleague's save (for a rename, possibly a checkout's insert in
        // flight, answered the same: try again in a moment).
        throw isLockTimeout(error) ? new ConflictException(BEING_SAVED) : error;
      });

    // A change to the fundraising goal is called out separately in the audit
    // trail: it is the one edit that changes what the campaign is asking for.
    if (
      changes.fundraisingGoal !== undefined &&
      changes.fundraisingGoal !== before.fundraisingGoal
    ) {
      await this.audit.record({
        action: 'campaign.goal_changed',
        entityType: 'campaign',
        entityId: id,
        userId: actor.id,
        oldValues: { fundraisingGoal: before.fundraisingGoal },
        newValues: { fundraisingGoal: changes.fundraisingGoal },
        severity: 'warning',
        ...context,
      });
    }

    await this.audit.record({
      action: 'campaign.update',
      entityType: 'campaign',
      entityId: id,
      userId: actor.id,
      oldValues: { title: before.title, slug: before.slug, status: before.status },
      newValues: { ...changes, slug },
      ...context,
    });

    return { ...(await this.read(id)), editFingerprint };
  }

  /**
   * Replace the gallery with exactly these images, in this order, inside the
   * save's transaction (2026-11-28; it used to run after the commit). So a
   * refused or failed save leaves the gallery as it was, and a save whose
   * gallery cannot be written does not keep its other fields either.
   *
   * An item already in the gallery keeps its own visibility: only its place
   * changes. So a staff-only (private) item the form posts back stays
   * staff-only, and a new item is public, which is why a new image must be
   * public (`requireUsableImages`).
   */
  private async writeGallery(tx: Tx, id: string, mediaIds: readonly string[]): Promise<void> {
    if (mediaIds.length === 0) {
      await tx.delete(campaignGallery).where(eq(campaignGallery.campaignId, id));
      return;
    }

    await tx
      .delete(campaignGallery)
      .where(
        and(eq(campaignGallery.campaignId, id), notInArray(campaignGallery.mediaId, [...mediaIds])),
      );
    for (let i = 0; i < mediaIds.length; i++) {
      await tx
        .insert(campaignGallery)
        .values({
          campaignId: id,
          mediaId: mediaIds[i]!,
          displayOrder: (i + 1) * 10,
          visibility: 'public',
        })
        .onConflictDoUpdate({
          target: [campaignGallery.campaignId, campaignGallery.mediaId],
          set: { displayOrder: (i + 1) * 10 },
        });
    }
  }

  // -------------------------------------------------------------------------
  // Edit fingerprints (2026-11-28)
  // -------------------------------------------------------------------------

  /**
   * THE fingerprint builder for a campaign: used for the page that opens the
   * edit form (`getById`) and inside the save, always over values read from
   * the database, never over a request body, whose spelling and types can
   * differ. `FORM_COLUMNS` says what it covers, and why nothing else.
   *
   * The scope is the id AS STORED, read with the row, never the id in the
   * URL (2026-11-28). A route accepts an id in either case, so a page opened
   * at an upper-case address and a save posted to the lower-case one the
   * form gets back would otherwise disagree on every save, and reloading
   * the page would never fix it.
   */
  private fingerprintOf(
    row: FormFields & { id: string },
    galleryMediaIds: readonly string[],
  ): string {
    const fields: Record<string, unknown> = { galleryMediaIds };
    for (const key of Object.keys(FORM_COLUMNS) as (keyof FormFields)[]) {
      fields[key] = row[key];
    }
    return this.fingerprints.of(`campaign:${row.id}`, fields);
  }

  /**
   * The live campaign as it stands inside a save's transaction — its
   * fingerprint, and the cover, gallery images and story it already holds —
   * or null when there is no live campaign. With `lock` the row is locked
   * first, in that mode, which is what makes every other writer wait.
   *
   * FOR NO KEY UPDATE, not FOR UPDATE (2026-11-28). Every UPDATE of the row
   * takes at least that lock itself, and the payment capture takes FOR UPDATE
   * before its totals update, so every writer still takes turns with a save:
   * another save, a gallery route (`CampaignContentService.lockCampaign`, the
   * same mode), a publish or pause, a soft delete, a captured donation's
   * totals. Nothing can change the row between the comparison and the write.
   * What FOR NO KEY UPDATE does not block is the FOR KEY SHARE that Postgres
   * takes on this row for a foreign-key check: a donor's checkout inserting a
   * donation for the campaign, a campaign product, a donor saving it to
   * their list. FOR UPDATE made every one of those wait for an admin's save,
   * though none changes anything the form shows.
   *
   * A SAVE THAT RENAMES THE SLUG passes FOR UPDATE instead. The slug has a
   * plain unique index (`campaigns_slug_unique`), which makes it a key
   * column, so the UPDATE that changes it needs FOR UPDATE whatever was taken
   * here. Taken only there, it would be an upgrade halfway through the
   * transaction: waiting, while already holding the row, for every
   * checkout's key-share lock, then blocking checkouts to the commit. That is
   * the share-to-update kind of upgrade THE ORDER rules out for image rows,
   * because a writer holding a weaker lock that then asks for more can
   * deadlock with it. Taken here, once, the strongest lock the save needs
   * comes first. A save that does not rename never writes the slug (`update`),
   * so it never needs more than FOR NO KEY UPDATE.
   */
  private async readForm(
    tx: Tx,
    id: string,
    { lock }: { lock?: 'no key update' | 'update' } = {},
  ): Promise<(HeldImages & { fingerprint: string; galleryMediaIds: string[] }) | null> {
    const query = tx
      .select({ id: campaigns.id, ...FORM_COLUMNS })
      .from(campaigns)
      .where(and(eq(campaigns.id, id), isNull(campaigns.deletedAt)));
    const [row] = lock ? await query.for(lock) : await query;
    if (!row) return null;
    const galleryMediaIds = await this.galleryMediaIds(tx, row.id);
    return {
      fingerprint: this.fingerprintOf(row, galleryMediaIds),
      coverImage: row.coverImage,
      galleryMediaIds,
      description: row.description,
    };
  }

  // -------------------------------------------------------------------------
  // Library images (2026-11-28)
  // -------------------------------------------------------------------------

  /**
   * Step 2 of THE ORDER: FOR SHARE on every library image the new values
   * name — the cover's url, every gallery id and every image the story shows
   * (`namesImage`), whether or not it changed — in ONE statement, in id
   * order, before the campaign row (create and update alike). Values the
   * campaign already holds are locked too: judging "unchanged" from a read
   * made before the transaction let a third request slip a deleted image
   * back in. ONE statement, as the blog locks its featured image and its
   * body: two would hold the cover while waiting for a story image with a
   * lower id, out of the one order every writer follows.
   *
   * Its own catch, so the two waits answer differently: one that runs out
   * HERE is the image being changed (409 MEDIA_BUSY); one that runs out on
   * the campaign row afterwards is a colleague's save (`BEING_SAVED`).
   */
  private async lockNamedImages(tx: Tx, next: NamedImages): Promise<LockedMedia[]> {
    try {
      return await lockMedia(tx, {
        ids: next.galleryMediaIds ?? [],
        urls: [next.coverImage],
        text: next.description,
      });
    } catch (error) {
      throw mediaLockTimeout(error);
    }
  }

  /**
   * Step 4 of THE ORDER, judged from the rows this transaction has locked:
   * the images (`lockNamedImages`) and the campaign row (`readForm`), never
   * from a read made before the transaction.
   *
   * - A cover that differs from the one the locked row holds must be the url
   *   of a public library image (`requirePublicCover`, 422 `coverImage`).
   * - A gallery image the locked gallery does not hold yet must still be in
   *   the library, and public: it becomes a PUBLIC item, shown on the public
   *   page (422 `galleryMediaIds`, instead of the foreign-key 500 a missing
   *   id used to give, or a private image silently made a public item).
   * - The story may show outside images. What it may not do is ADD — show
   *   when the locked row's story did not — a private library image, or the
   *   address of a library upload whose row is gone: the article body's rule
   *   (`unusableImageAdded`), 422 on `description`.
   * - What the campaign already held is left alone, so legacy data — a cover
   *   from before the library, a staff-only item whose image is private, an
   *   image the story already showed — never refuses an unrelated save. It
   *   cannot be a deleted image: while it is held, the delete refuses.
   */
  private requireUsableImages(
    locked: readonly LockedMedia[],
    next: NamedImages,
    held: HeldImages,
  ): void {
    if (next.coverImage !== undefined && next.coverImage !== held.coverImage) {
      requirePublicCover(locked, next.coverImage, 'coverImage');
    }
    if (next.galleryMediaIds) {
      // Lower case, as Postgres returns a uuid: the route accepts either case.
      const kept = new Set(held.galleryMediaIds.map((id) => id.toLowerCase()));
      const added = next.galleryMediaIds
        .map((id) => id.toLowerCase())
        .filter((id) => !kept.has(id));
      requireMediaIds(locked, added, 'galleryMediaIds', { public: true });
    }
    if (next.description) {
      const added = unusableImageAdded(locked, next.description, held.description ?? '');
      if (added) throw new ValidationException([STORY_REFUSALS[added]]);
    }
  }

  /** The gallery's images in the order it shows them, ties broken by id. */
  private async galleryMediaIds(
    executor: DatabaseClient['db'] | Tx,
    campaignId: string,
  ): Promise<string[]> {
    const rows = await executor
      .select({ mediaId: campaignGallery.mediaId })
      .from(campaignGallery)
      .where(eq(campaignGallery.campaignId, campaignId))
      .orderBy(asc(campaignGallery.displayOrder), asc(campaignGallery.id));
    return rows.map((row) => row.mediaId);
  }

  /**
   * Move a campaign through its lifecycle.
   *
   * Every transition is validated against the shared table and written to the
   * audit log with the previous status, the new one, who did it and why — the
   * record the brief asks for, and the one an operator needs six months later
   * when somebody asks why a campaign stopped.
   */
  async setStatus(
    id: string,
    status: CampaignStatus,
    reason: string | undefined,
    actor: AuthenticatedActor,
    context: AuditContext,
  ) {
    const before = await this.getById(id);
    const from = before.status as CampaignStatus;

    if (!canTransitionCampaign(from, status)) {
      throw new ConflictException(`A campaign cannot go from ${from} to ${status}.`);
    }

    if (status === 'published' || status === 'active') {
      this.assertPublishable(before);
    }

    // Pausing and completing are the two an operator will be asked to justify.
    if ((status === 'paused' || status === 'completed') && !reason?.trim()) {
      throw new ValidationException(
        [{ field: 'reason', code: 'required', message: 'Give a reason for this change.' }],
        'A reason is required when pausing or completing a campaign.',
      );
    }

    await this.database.db
      .update(campaigns)
      .set({
        status,
        publishedAt:
          status === 'published' || status === 'active'
            ? (before.publishedAt ?? new Date())
            : before.publishedAt,
        pauseReason: status === 'paused' ? (reason ?? null) : null,
        updatedAt: new Date(),
      })
      .where(eq(campaigns.id, id));

    await this.audit.record({
      action: `campaign.${status}`,
      entityType: 'campaign',
      entityId: id,
      userId: actor.id,
      oldValues: { status: from },
      newValues: { status },
      reason,
      severity: status === 'archived' ? 'critical' : 'warning',
      ...context,
    });

    return this.getById(id);
  }

  async delete(id: string, actor: AuthenticatedActor, context: AuditContext) {
    const [row] = await this.database.db
      .select({
        id: campaigns.id,
        title: campaigns.title,
        status: campaigns.status,
        amountRaised: campaigns.amountRaised,
        donorCount: campaigns.donorCount,
      })
      .from(campaigns)
      .where(and(eq(campaigns.id, id), isNull(campaigns.deletedAt)))
      .limit(1);

    if (!row) throw new NotFoundException('Campaign');

    if (row.amountRaised > 0 || row.donorCount > 0) {
      throw new ConflictException(
        'Campaigns that have received donations cannot be deleted. Archive it instead.',
      );
    }

    const [donation] = await this.database.db
      .select({ id: donations.id })
      .from(donations)
      .where(eq(donations.campaignId, id))
      .limit(1);

    if (donation) {
      throw new ConflictException(
        'Campaigns with recorded donations cannot be deleted. Archive it instead.',
      );
    }

    await this.database.db
      .update(campaigns)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(campaigns.id, id));

    await this.audit.record({
      action: 'campaign.delete',
      entityType: 'campaign',
      entityId: id,
      userId: actor.id,
      oldValues: { title: row.title, status: row.status },
      newValues: { deletedAt: new Date().toISOString() },
      severity: 'critical',
      ...context,
    });

    return { success: true };
  }

  // -------------------------------------------------------------------------
  // Guards
  // -------------------------------------------------------------------------

  private async assertProgramExists(
    programId: string | null | undefined,
  ): Promise<{ id: string; title: string } | null> {
    if (!programId) return null;

    const [row] = await this.database.db
      .select({ id: programs.id, title: programs.title })
      .from(programs)
      .where(and(eq(programs.id, programId), isNull(programs.deletedAt)))
      .limit(1);

    if (!row) {
      throw new ValidationException([
        { field: 'programId', code: 'not_found', message: 'That programme does not exist.' },
      ]);
    }
    return row;
  }

  private assertDatesCoherent(start: Date | null, end: Date | null): void {
    if (start && end && end.getTime() < start.getTime()) {
      throw new ValidationException([
        {
          field: 'endDate',
          code: 'before_start',
          message: 'The end date cannot be before the start date.',
        },
      ]);
    }
  }

  /**
   * What a campaign must have before the public can see it.
   *
   * No short description since 2026-11-29: the admin no longer types one
   * (owner: "remove this from admin side i dont want this"), and where one
   * showed, the story's first lines show instead.
   */
  private assertPublishable(campaign: {
    title: string;
    fundraisingGoal: number;
    programId: string | null;
  }) {
    const missing: { field: string; code: string; message: string }[] = [];

    // A public campaign asking for an unspecified amount has no progress bar
    // and no way for a donor to judge what their gift does.
    if (!campaign.fundraisingGoal || campaign.fundraisingGoal <= 0) {
      missing.push({
        field: 'fundraisingGoal',
        code: 'required',
        message: 'Set a fundraising goal above zero before publishing.',
      });
    }

    // Decision A5: a campaign funds a specific piece of a programme. One
    // without a programme cannot be attributed, reported on, or rolled up.
    if (!campaign.programId) {
      missing.push({
        field: 'programId',
        code: 'required',
        message: 'Attach this campaign to a programme before publishing.',
      });
    }

    if (missing.length > 0) {
      throw new ValidationException(missing, 'This campaign is not ready to publish.');
    }
  }

  /**
   * The fields a client may write.
   *
   * `amountRaised`, `donorCount`, `beneficiariesReached`, `status` and
   * `publishedAt` are absent BY CONSTRUCTION. See the invariants at the top of
   * this file — there is no path from a payload to those columns.
   */
  private writableFields(input: Partial<CampaignWriteInput>): Partial<CampaignWriteInput> {
    const allowed = [
      'title',
      'programId',
      'shortDescription',
      'description',
      'beneficiaryContext',
      'coverImage',
      'location',
      'state',
      'city',
      'startDate',
      'endDate',
      'fundraisingGoal',
      'beneficiaryTarget',
      'fundUtilization',
      'stopAtGoal',
      'allowCustomAmount',
      'minDonationAmount',
      'presetAmounts',
      'supportProvides',
      'videoUrl',
      'isFeatured',
      'featuredOrder',
      'isHero',
      'heroOrder',
      'impactNotes',
      'internalNotes',
      'metaTitle',
      'metaDescription',
    ] as const;

    const fields: Partial<CampaignWriteInput> = {};
    for (const key of allowed) {
      if (input[key] !== undefined) {
        (fields as Record<string, unknown>)[key] = input[key];
      }
    }
    return fields;
  }
}
