import { Inject, Injectable } from '@nestjs/common';
import { asc, eq, sql } from 'drizzle-orm';

import {
  BANNER_PAGES,
  media,
  pageBannerImages,
  type BannerPage,
  type DatabaseClient,
} from '@sailent/database';
import type { AuthenticatedActor } from '@sailent/types';

import { DATABASE } from '../database/database.module.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuditContext } from '../catalog/programs.service.js';
import { BOUNDED_LOCK_WAIT } from '../../common/utils/lock-timeout.js';
import { lockMedia, mediaLockTimeout, requireMediaIds } from '../media/media-locks.js';
import type { UpdatePageBannerInput } from './dto/page-banners.dto.js';

type Tx = Parameters<Parameters<DatabaseClient['db']['transaction']>[0]>[0];

/** One photo of a banner, as the public site needs it. */
export interface BannerPhoto {
  url: string;
  width: number | null;
  height: number | null;
}

/** One photo of a banner, as the admin needs it: the library row too. */
export interface AdminBannerPhoto extends BannerPhoto {
  mediaId: string;
  altText: string;
}

/**
 * The photo banners of the interior pages (owner, 2026-12-05: "i want this
 * type desigin my whole website hero section image"; "Admin uploads per
 * page").
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A SAVE REPLACES THE PAGE'S WHOLE LIST, IN ONE TRANSACTION, IN THE ORDER
 * EVERY MEDIA WRITER TAKES (`media-locks.ts`):
 *
 *   1. `BOUNDED_LOCK_WAIT`, so a delete in progress is waited on for five
 *      seconds at most (then 409 MEDIA_BUSY, nothing written);
 *   2. the chosen images FOR SHARE (`lockMedia`), then the check that each
 *      still exists and is public (`requireMediaIds`): a banner is on the
 *      public site, so a private image is refused (422);
 *   3. the page itself — a transaction-scoped advisory lock on its key, since
 *      a page with no photos has no row to lock — so two saves of one page
 *      queue rather than interleave their delete and insert;
 *   4. delete the page's rows and insert the new list, 0..3.
 *
 * A delete of an image takes FOR UPDATE on it and then scans its uses
 * (`findMediaUsages`, which reads this table): either this save commits
 * first and the delete is refused, or the delete commits first and this save
 * finds the image gone. The foreign key (RESTRICT) backs both up.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * The public read returns only public images with a url. Step 2 means a
 * banner never names a private one, and making a banner image private is
 * refused while the banner shows it (`shownOnSite`), but the read does not
 * rely on either.
 */
@Injectable()
export class PageBannersService {
  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly audit: AuditService,
  ) {}

  /** Every banner page with its photos in order; a page with none has an empty list. */
  async listAll(): Promise<Record<BannerPage, AdminBannerPhoto[]>> {
    const rows = await this.database.db
      .select({
        page: pageBannerImages.page,
        mediaId: media.id,
        url: media.url,
        width: media.width,
        height: media.height,
        altText: media.altText,
        visibility: media.visibility,
      })
      .from(pageBannerImages)
      .innerJoin(media, eq(media.id, pageBannerImages.mediaId))
      .orderBy(asc(pageBannerImages.page), asc(pageBannerImages.displayOrder));

    const pages = Object.fromEntries(BANNER_PAGES.map((page) => [page, []])) as unknown as Record<
      BannerPage,
      AdminBannerPhoto[]
    >;
    for (const row of rows) {
      if (row.visibility !== 'public' || !row.url) continue;
      pages[row.page]?.push({
        mediaId: row.mediaId,
        url: row.url,
        width: row.width,
        height: row.height,
        altText: row.altText,
      });
    }
    return pages;
  }

  /** What the public site reads: the url and size of each photo, nothing else. */
  async listPublic(): Promise<Record<BannerPage, BannerPhoto[]>> {
    const all = await this.listAll();
    return Object.fromEntries(
      BANNER_PAGES.map((page) => [
        page,
        all[page].map(({ url, width, height }) => ({ url, width, height })),
      ]),
    ) as Record<BannerPage, BannerPhoto[]>;
  }

  /** Replaces one page's photos (see the class comment for the order). */
  async replace(
    page: BannerPage,
    input: UpdatePageBannerInput,
    actor: AuthenticatedActor,
    context: AuditContext,
  ): Promise<{ page: BannerPage; photos: AdminBannerPhoto[] }> {
    const mediaIds = input.mediaIds;

    let before: string[];
    try {
      before = await this.database.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);
        const locked = await lockMedia(tx, { ids: mediaIds });
        requireMediaIds(locked, mediaIds, 'mediaIds', { public: true });
        await this.lockPage(tx, page);

        const previous = await tx
          .select({ mediaId: pageBannerImages.mediaId })
          .from(pageBannerImages)
          .where(eq(pageBannerImages.page, page))
          .orderBy(asc(pageBannerImages.displayOrder));

        await tx.delete(pageBannerImages).where(eq(pageBannerImages.page, page));
        if (mediaIds.length > 0) {
          await tx.insert(pageBannerImages).values(
            mediaIds.map((mediaId, displayOrder) => ({
              page,
              mediaId,
              displayOrder,
              updatedBy: actor.id,
            })),
          );
        }
        return previous.map((row) => row.mediaId);
      });
    } catch (error) {
      throw mediaLockTimeout(error);
    }

    await this.audit.record({
      actorType: 'user',
      userId: actor.id,
      action: 'page_banner.update',
      entityType: 'page_banner',
      oldValues: { page, mediaIds: before },
      newValues: { page, mediaIds },
      ...context,
    });

    const all = await this.listAll();
    return { page, photos: all[page] };
  }

  /** Step 3: the page's own lock, held until the save commits or rolls back. */
  private async lockPage(tx: Tx, page: BannerPage): Promise<void> {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`page_banner:${page}`}))`);
  }
}
