// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  extensionOf,
  IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  UPLOAD_SPECS,
  uploadProblem,
} from '../upload-specs';

/*
  What the admin is told about uploads (owner, 2026-12-01: "kindly mention the
  size and the type of format"), and the check made before a file is sent.
*/

const file = (name: string, type: string, size: number) => {
  const f = new File([new Uint8Array(4)], name, { type });
  Object.defineProperty(f, 'size', { value: size });
  return f;
};

describe('the page says what the server accepts', () => {
  /*
    The API owns the rule; this module repeats it to say it. Read from the API's
    source, so a change there that is not made here fails this test.
  */
  it('matches the API media upload: JPEG, PNG and WebP, 10 MB', () => {
    const dto = readFileSync(
      resolve(__dirname, '../../../../../api/src/modules/media/dto/media.dto.ts'),
      'utf8',
    );
    expect(dto).toContain(
      `SUPPORTED_IMAGE_TYPES = [${IMAGE_TYPES.map((t) => `'${t}'`).join(', ')}]`,
    );
    expect(dto).toContain('MAX_UPLOAD_BYTES = 10 * 1024 * 1024');
    expect(MAX_IMAGE_BYTES).toBe(10 * 1024 * 1024);
  });

  it('names the formats and the limit for every kind of upload', () => {
    for (const spec of Object.values(UPLOAD_SPECS)) {
      expect(spec.formats).toBeTruthy();
      expect(spec.maxSize).toMatch(/^\d+ MB$/);
      expect(spec.best).toMatch(/\d+ × \d+ px/);
    }
    expect(UPLOAD_SPECS.landscape.best).toContain('16:9');
    expect(UPLOAD_SPECS.product.best).toContain('4:3');
    expect(UPLOAD_SPECS.portrait.best).toContain('4:5');
    expect(UPLOAD_SPECS.video.formats).toBe('MP4 (H.264) or WebM');
  });
});

describe('uploadProblem: images', () => {
  it.each([
    ['photo.jpg', 'image/jpeg'],
    ['photo.png', 'image/png'],
    ['photo.webp', 'image/webp'],
  ])('accepts %s', (name, type) => {
    expect(uploadProblem(file(name, type, 2_000_000), 'image')).toBeNull();
  });

  it.each([
    ['IMG_0001.HEIC', 'image/heic'],
    ['logo.svg', 'image/svg+xml'],
    ['anim.gif', 'image/gif'],
    ['notes.pdf', 'application/pdf'],
  ])('refuses %s, naming the formats it takes', (name, type) => {
    expect(uploadProblem(file(name, type, 100_000), 'image')).toMatch(/JPG, PNG or WebP/);
  });

  it('refuses a photo over 10 MB, saying how big it is', () => {
    const problem = uploadProblem(file('big.jpg', 'image/jpeg', 14.2 * 1024 * 1024), 'image');
    expect(problem).toMatch(/14\.2 MB/);
    expect(problem).toMatch(/limit is 10 MB/);
  });

  it('accepts a photo of exactly 10 MB', () => {
    expect(uploadProblem(file('edge.jpg', 'image/jpeg', MAX_IMAGE_BYTES), 'image')).toBeNull();
  });
});

describe('uploadProblem: video', () => {
  it.each([
    ['clip.mp4', 'video/mp4'],
    ['clip.m4v', 'video/x-m4v'],
    ['clip.webm', 'video/webm'],
    ['clip.mp4', ''],
  ])('accepts %s (%s)', (name, type) => {
    expect(uploadProblem(file(name, type, 20_000_000), 'video')).toBeNull();
  });

  it.each([
    ['IMG_0042.MOV', 'video/quicktime'],
    ['clip.ogg', 'video/ogg'],
    ['clip.avi', 'video/x-msvideo'],
    ['clip.mp4', 'video/quicktime'],
  ])('refuses %s (%s), and says to use MP4', (name, type) => {
    expect(uploadProblem(file(name, type, 20_000_000), 'video')).toMatch(/MP4/);
  });

  it('refuses a video over 100 MB', () => {
    expect(uploadProblem(file('long.mp4', 'video/mp4', MAX_VIDEO_BYTES + 1), 'video')).toMatch(
      /limit is 100 MB/,
    );
  });
});

/*
  Edge cases (owner, 2026-12-01: "now test all the edge cases"). The page must
  never refuse a file the server would take, and should catch what the server
  would refuse before a large file travels.
*/
describe('uploadProblem: edge cases', () => {
  it('refuses an empty file, photo or video', () => {
    expect(uploadProblem(file('blank.jpg', 'image/jpeg', 0), 'image')).toMatch(/empty/);
    expect(uploadProblem(file('blank.mp4', 'video/mp4', 0), 'video')).toMatch(/empty/);
  });

  it('accepts a 1-byte photo: the server judges its content', () => {
    expect(uploadProblem(file('tiny.png', 'image/png', 1), 'image')).toBeNull();
  });

  it('does not refuse a photo with no declared type when its name is a photo’s', () => {
    // Some phones and apps send no type; the server identifies JPEG by content.
    expect(uploadProblem(file('IMG_2024.JPG', '', 3_000_000), 'image')).toBeNull();
    expect(uploadProblem(file('scan.jfif', '', 3_000_000), 'image')).toBeNull();
  });

  it('lets a photo with no type and no extension through, for the server to judge', () => {
    expect(uploadProblem(file('photo', '', 3_000_000), 'image')).toBeNull();
  });

  it('refuses a photo with no declared type whose name is not a photo’s', () => {
    expect(uploadProblem(file('IMG_2024.HEIC', '', 3_000_000), 'image')).toMatch(
      /JPG, PNG or WebP/,
    );
  });

  it('refuses a photo one byte over 10 MB', () => {
    expect(uploadProblem(file('a.jpg', 'image/jpeg', MAX_IMAGE_BYTES + 1), 'image')).toMatch(
      /limit is 10 MB/,
    );
  });

  it('accepts a video of exactly 100 MB, and an upper-case name', () => {
    expect(uploadProblem(file('CLIP.MP4', 'video/mp4', MAX_VIDEO_BYTES), 'video')).toBeNull();
  });

  it('refuses a video named only ".mp4", as the server reads it (no extension)', () => {
    expect(uploadProblem(file('.mp4', 'video/mp4', 1_000), 'video')).toMatch(/MP4 or WebM/);
  });

  it('refuses a double extension that ends in something else', () => {
    expect(uploadProblem(file('clip.mp4.exe', 'video/mp4', 1_000), 'video')).toMatch(/MP4 or WebM/);
  });

  it('judges a video by the last extension', () => {
    expect(uploadProblem(file('clip.exe.mp4', 'video/mp4', 1_000), 'video')).toBeNull();
  });
});

describe('extensionOf: the server’s reading of a name', () => {
  it.each([
    ['clip.mp4', '.mp4'],
    ['CLIP.MP4', '.mp4'],
    ['clip.final.webm', '.webm'],
    ['.mp4', ''],
    ['clip', ''],
    ['clip.', '.'],
    ['C:\\fakepath\\clip.mp4', '.mp4'],
    ['folder/clip.m4v', '.m4v'],
  ])('%s → "%s"', (name, expected) => {
    expect(extensionOf(name)).toBe(expected);
  });
});
