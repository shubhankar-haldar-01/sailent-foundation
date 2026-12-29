import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

const loadContent = vi.fn();

vi.mock('@/lib/content/source', () => ({
  loadContent: (options: unknown) => loadContent(options),
  publicCache: (tag: string) => ({ next: { revalidate: 300, tags: [tag] } }),
  requestTimeOnly: async () => {},
}));

import { BANNER_PAGES } from '@/lib/page-banners';

/*
  The banner photos (owner, 2026-12-05): what Admin → Page banners holds for
  a page, or else the page's standard photos — and never anything next/image
  could not load or that a response should not be able to put on the page.
  `getBannerPhotos` caches per request (React `cache`), so each test imports
  a fresh module.
*/
async function fresh() {
  vi.resetModules();
  return import('@/lib/content/page-banners');
}

describe('getBannerPhotos', () => {
  beforeEach(() => {
    loadContent.mockReset();
  });

  it('shows the photo staff uploaded for the page: the first, and only that', async () => {
    loadContent.mockResolvedValue({
      about: [1, 2, 3, 4, 5].map((n) => ({
        url: `/uploads/media/${n}.webp`,
        width: 800,
        height: 600,
      })),
    });
    const { getBannerPhotos } = await fresh();

    const photos = await getBannerPhotos('about');
    expect(photos.map((photo) => photo.url)).toEqual(['/uploads/media/1.webp']);
    expect(photos[0]).toEqual({ url: '/uploads/media/1.webp', width: 800, height: 600 });
  });

  it('asks the API once, under the tag the admin save refreshes', async () => {
    loadContent.mockResolvedValue({});
    const { getBannerPhotos } = await fresh();
    await getBannerPhotos('about');

    const options = loadContent.mock.calls[0]![0] as {
      fromApi: (api: { get: (...args: unknown[]) => unknown }) => unknown;
    };
    const get = vi.fn();
    options.fromApi({ get });
    expect(get).toHaveBeenCalledWith('page-banners', {
      next: { revalidate: 300, tags: ['page-banners'] },
    });
  });

  it('drops anything that is not the site’s own path or an https address', async () => {
    loadContent.mockResolvedValue({
      contact: [
        { url: 'javascript:alert(1)' },
        { url: '//evil.example/x.jpg' },
        { url: 'http://plain.example/x.jpg' },
        { url: 42 },
        null,
        { url: 'https://media.example/ok.webp', width: '9', height: null },
      ],
    });
    const { getBannerPhotos } = await fresh();

    expect(await getBannerPhotos('contact')).toEqual([
      { url: 'https://media.example/ok.webp', width: null, height: null },
    ]);
  });

  it('shows the page’s standard photos when nothing is uploaded', async () => {
    loadContent.mockResolvedValue({ about: [] });
    const { getBannerPhotos, standardBannerPhotos } = await fresh();

    expect(await getBannerPhotos('about')).toEqual(standardBannerPhotos('about'));
  });

  it('shows the standard photos when the API cannot be reached, without failing the page', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    loadContent.mockRejectedValue(new Error('connect ECONNREFUSED'));
    const { getBannerPhotos, standardBannerPhotos } = await fresh();

    expect(await getBannerPhotos('events')).toEqual(standardBannerPhotos('events'));
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it('gives every page its own standard photo, one that exists in public/images', async () => {
    const { standardBannerPhotos } = await fresh();
    for (const page of BANNER_PAGES) {
      const photos = standardBannerPhotos(page);
      expect(photos).toHaveLength(1);
      for (const photo of photos) {
        expect(existsSync(resolve(__dirname, '../../../public', `.${photo.url}`))).toBe(true);
      }
    }
    const all = BANNER_PAGES.map((page) => standardBannerPhotos(page)[0]!.url);
    expect(new Set(all).size).toBe(BANNER_PAGES.length);
  });
});
