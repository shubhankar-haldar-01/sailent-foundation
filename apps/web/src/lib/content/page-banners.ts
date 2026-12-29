import 'server-only';

import { cache } from 'react';

import {
  BANNER_PAGES,
  MAX_BANNER_PHOTOS,
  type BannerPage,
  type BannerPhoto,
} from '@/lib/page-banners';

import { loadContent, publicCache, requestTimeOnly } from './source';

/**
 * The photos of the interior pages' banners (owner, 2026-12-05).
 *
 * One request for all eight pages (`GET /page-banners`), cached under the tag
 * `page-banners`, which the admin's save refreshes.
 *
 * WHEN NOTHING IS UPLOADED, OR THE API CANNOT BE REACHED, A PAGE SHOWS ITS
 * STANDARD PHOTO. The photos are decoration beside the page's title: a
 * banner that cannot load its photos must not take the page down with it.
 * The standard photos are the site's own, chosen to hold no words in the
 * picture (the old banner images with "EVENTS" or "OUR TEAM" written on them
 * are not used).
 */

const STANDARD: Record<BannerPage, readonly string[]> = {
  campaigns: ['/images/campaign-child-nutrition-gaya.webp'],
  programs: ['/images/programs-hero.webp'],
  stories: ['/images/story-meera.webp'],
  events: ['/images/program-healthcare.webp'],
  about: ['/images/about-hero-photo.webp'],
  team: ['/images/community-volunteers.webp'],
  blog: ['/images/program-livelihood.webp'],
  contact: ['/images/about-presence-walk.webp'],
};

/** The standard photo of a page, as a list of banner photos (one). */
export function standardBannerPhotos(page: BannerPage): BannerPhoto[] {
  return STANDARD[page].map((url) => ({ url, width: null, height: null }));
}

/** A url next/image can load: the site's own path, or an https address. */
function usableUrl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    ((value.startsWith('/') && !value.startsWith('//')) || value.startsWith('https://'))
  );
}

/** Only well-formed photos, at most one, whatever the response holds. */
function photosFrom(value: unknown): BannerPhoto[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (photo): photo is Record<string, unknown> => Boolean(photo) && typeof photo === 'object',
    )
    .filter((photo) => usableUrl(photo.url))
    .slice(0, MAX_BANNER_PHOTOS)
    .map((photo) => ({
      url: photo.url as string,
      width: typeof photo.width === 'number' ? photo.width : null,
      height: typeof photo.height === 'number' ? photo.height : null,
    }));
}

const loadUploaded = cache(async (): Promise<Partial<Record<BannerPage, BannerPhoto[]>>> => {
  // Outside the try: during `next build` this must bail the route out of
  // prerendering, not be caught as a failure (see `requestTimeOnly`).
  await requestTimeOnly();
  try {
    const all = await loadContent<Record<string, unknown>>({
      label: 'page banners',
      fromApi: (api) =>
        api.get<Record<string, unknown>>('page-banners', publicCache('page-banners')),
      fallback: () => ({}),
    });
    return Object.fromEntries(BANNER_PAGES.map((page) => [page, photosFrom(all?.[page])]));
  } catch (error) {
    console.error(
      `[content] page banners unavailable: ${error instanceof Error ? error.message : String(error)}`,
    );
    return {};
  }
});

/**
 * The photos a page's banner shows: what staff uploaded for it, in their
 * order, or else the page's standard photos.
 */
export async function getBannerPhotos(page: BannerPage): Promise<BannerPhoto[]> {
  const uploaded = (await loadUploaded())[page] ?? [];
  return uploaded.length > 0 ? uploaded : standardBannerPhotos(page);
}
