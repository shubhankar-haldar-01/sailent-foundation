import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

import { BANNER_PAGES, MAX_BANNER_PHOTOS } from '@sailent/database';

/**
 * The photo banners of the interior pages (owner, 2026-12-05).
 *
 * The pages are a CLOSED SET, the same as the CHECK in migration 0046: a page
 * is a route in the code, so a path naming any other page is refused here
 * rather than reaching the database.
 */
export const bannerPageParam = z.object({
  page: z.enum(BANNER_PAGES, {
    errorMap: () => ({ message: 'Not a page that has a banner.' }),
  }),
});

export type BannerPageParam = z.infer<typeof bannerPageParam>;

/**
 * A page's hero photo, as a list. The WHOLE list: a save replaces what the
 * page had, so an empty list clears it (the page then shows its standard
 * photo). At most one (owner, 2026-12-05: "instead of two image it should be
 * one").
 */
export const updatePageBannerSchema = z
  .object({
    mediaIds: z
      .array(z.string().uuid('Not a valid image id').toLowerCase())
      .max(MAX_BANNER_PHOTOS, "A page's hero shows one photo.")
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Each photo can be used once in a banner.',
      }),
  })
  .strict();

export type UpdatePageBannerInput = z.infer<typeof updatePageBannerSchema>;

/** The PUT body as the API docs show it. `updatePageBannerSchema` is what is enforced. */
export class UpdatePageBannerDto {
  @ApiProperty({
    type: [String],
    maxItems: MAX_BANNER_PHOTOS,
    description: 'Public media library ids, in order. Empty clears the banner.',
  })
  mediaIds!: string[];
}
