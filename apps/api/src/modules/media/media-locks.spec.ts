import { describe, expect, it } from 'vitest';

import { ConflictException, ValidationException } from '../../common/exceptions.js';
import {
  MEDIA_BUSY,
  lockMedia,
  mediaLockTimeout,
  requireMediaIds,
  requirePublicCover,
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
  });
});
