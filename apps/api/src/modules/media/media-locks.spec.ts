import { describe, expect, it } from 'vitest';

import { ConflictException, ValidationException } from '../../common/exceptions.js';
import {
  MEDIA_BUSY,
  libraryUploadKeys,
  lockMedia,
  mediaLockTimeout,
  requireMediaIds,
  requirePublicCover,
  textNamesImage,
  unusableImageAdded,
  type LockedMedia,
} from './media-locks.js';

const PUBLIC: LockedMedia = {
  id: '00000000-0000-4000-8000-000000000001',
  url: 'https://media.test.invalid/media/2026/11/a.jpg',
  storageKey: 'media/2026/11/a.jpg',
  visibility: 'public',
};
const PRIVATE: LockedMedia = {
  id: '00000000-0000-4000-8000-000000000002',
  url: null,
  storageKey: 'media/2026/11/b.jpg',
  visibility: 'private',
};

/** 2026-11-28: the checks a save makes on the image rows it has locked. */
describe('media locks', () => {
  describe('requirePublicCover', () => {
    it('accepts the url of a locked public image, and an empty value', () => {
      expect(() => requirePublicCover([PUBLIC], PUBLIC.url)).not.toThrow();
      expect(() => requirePublicCover([], null)).not.toThrow();
      expect(() => requirePublicCover([], '')).not.toThrow();
      expect(() => requirePublicCover([], undefined)).not.toThrow();
    });

    it('refuses anything else on the named field, as before', () => {
      expect(() => requirePublicCover([], 'https://elsewhere.test/x.jpg', 'image')).toThrow(
        ValidationException,
      );
      try {
        requirePublicCover([PRIVATE], 'https://elsewhere.test/x.jpg', 'image');
      } catch (error) {
        expect((error as ValidationException).details?.[0]).toMatchObject({
          field: 'image',
          code: 'not_in_library',
        });
      }
    });
  });

  describe('requireMediaIds', () => {
    it('accepts ids that are all locked', () => {
      expect(() =>
        requireMediaIds([PUBLIC, PRIVATE], [PUBLIC.id, PRIVATE.id], 'gallery'),
      ).not.toThrow();
    });

    it('refuses an id that is gone', () => {
      expect(() => requireMediaIds([PUBLIC], [PRIVATE.id], 'gallery')).toThrow(ValidationException);
    });

    it('refuses a private image where the use is public', () => {
      expect(() => requireMediaIds([PRIVATE], [PRIVATE.id], 'gallery', { public: true })).toThrow(
        ValidationException,
      );
      expect(() => requireMediaIds([PRIVATE], [PRIVATE.id], 'gallery')).not.toThrow();
    });
  });

  it('turns a lock wait that ran out into the "being changed" conflict, and nothing else', () => {
    const timedOut = mediaLockTimeout(Object.assign(new Error('lock timeout'), { code: '55P03' }));
    expect(timedOut).toBeInstanceOf(ConflictException);
    expect((timedOut as ConflictException).message).toBe(MEDIA_BUSY);

    const other = new Error('something else');
    expect(mediaLockTimeout(other)).toBe(other);
  });

  it('takes no lock at all when nothing is named', async () => {
    const tx = { execute: () => Promise.reject(new Error('must not run')) };
    await expect(lockMedia(tx as never, { ids: [], urls: [null, '', undefined] })).resolves.toEqual(
      [],
    );
    for (const text of ['', null, undefined]) {
      await expect(lockMedia(tx as never, { text })).resolves.toEqual([]);
    }
  });

  /*
    2026-11-28: the rule for images inside free text, shared by an article body
    and a campaign story (moved here from blog.service.ts). The integration
    suites drive it through the saves; these pin the rule itself.
  */
  describe('free text', () => {
    const key = (hex: string) => `media/2026/11/${hex.repeat(32 / hex.length)}.webp`;
    const GONE = key('d');

    it('finds a library upload key however its address is written, once each', () => {
      const text = [
        `![A](https://media.test.invalid/${GONE})`,
        `![B](/uploads/${GONE}?v=2)`,
        `It is at https://old-host.test.invalid/${key('e')}.`,
      ].join('\n');
      expect(libraryUploadKeys(text)).toEqual([GONE, key('e')]);
    });

    it('does not take an outside address, or a longer token, for a library key', () => {
      const hex = 'f'.repeat(32);
      expect(
        libraryUploadKeys(
          [
            'https://example.org/media/2024/05/fundraiser2024.jpg',
            `https://cdn.example.org/media/2026/11/${hex}.webpx`,
            `https://cdn.example.org/x-media/2026/11/${hex}.webp`,
            `https://cdn.example.org/media/2026/11/${hex}.webp.bak`,
          ].join(' '),
        ),
      ).toEqual([]);
    });

    it('names an image by its storage key or its stored url, never by an empty url', () => {
      expect(textNamesImage(`x ${PUBLIC.storageKey} y`, PUBLIC)).toBe(true);
      expect(textNamesImage(`![A](${PUBLIC.url}?v=2)`, PUBLIC)).toBe(true);
      expect(textNamesImage('nothing here', { ...PRIVATE, url: '' })).toBe(false);
    });

    it('refuses what the new text ADDS: a private image first, then a gone upload', () => {
      const shows = (...keys: string[]) => keys.map((k) => `![x](https://h.test/${k})`).join(' ');
      expect(unusableImageAdded([PRIVATE], shows(PRIVATE.storageKey), '')).toBe('media_private');
      expect(unusableImageAdded([], shows(GONE), '')).toBe('media_missing');
      expect(unusableImageAdded([PRIVATE], shows(GONE, PRIVATE.storageKey), '')).toBe(
        'media_private',
      );
      // A public library image, and an outside image, are accepted.
      expect(unusableImageAdded([PUBLIC], shows(PUBLIC.storageKey), '')).toBeNull();
      expect(unusableImageAdded([], '![x](https://example.org/photo.jpg)', '')).toBeNull();
    });

    it('leaves alone what the previous text already named', () => {
      const held = `![x](https://h.test/${PRIVATE.storageKey}) ![y](https://h.test/${GONE})`;
      expect(unusableImageAdded([PRIVATE], `An edited opening. ${held}`, held)).toBeNull();
      // Still the only ones: another gone upload is refused.
      expect(unusableImageAdded([PRIVATE], `${held} ![z](https://h.test/${key('e')})`, held)).toBe(
        'media_missing',
      );
    });

    it('ignores locked rows the text does not name (a cover locked in the same statement)', () => {
      expect(unusableImageAdded([PRIVATE, PUBLIC], 'A story with no image.', '')).toBeNull();
    });
  });
});
