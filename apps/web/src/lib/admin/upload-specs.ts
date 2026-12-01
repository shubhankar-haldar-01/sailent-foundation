/**
 * What the admin may upload, and what fits best where (owner, 2026-12-01: "in
 * admin dashboard where we upload image and video kindly mention the size and
 * the type of format also you decide the size and format that will good fit").
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE LIMITS ARE THE SERVER'S, NOT NEW ONES.
 *
 * Every admin photograph goes through the API's media upload, which accepts
 * JPEG, PNG and WebP up to 10 MB (`SUPPORTED_IMAGE_TYPES`, `MAX_UPLOAD_BYTES`
 * in `apps/api/src/modules/media/dto/media.dto.ts`; SVG is refused there on
 * purpose). The campaign video goes through `uploadCampaignVideo`, which takes
 * MP4 or WebM up to 100 MB. The figures below repeat those so the page can
 * say them and check a file before it is sent; the server still decides.
 *
 * THE BEST SIZES COME FROM HOW EACH PICTURE IS SHOWN. Campaign, programme,
 * story, blog and event photographs are shown landscape, cropped anywhere
 * from 16:10 to 2:1, so a 16:9 photograph with its subject near the middle
 * survives every crop. Product photographs are shown at 4:3, and team
 * portraits upright at 4:5. The site resizes and re-encodes every photograph
 * for each screen, so a larger original costs visitors nothing; it only has
 * to be under the upload limit.
 * ══════════════════════════════════════════════════════════════════════════
 */

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/x-m4v'] as const;
export const VIDEO_EXTENSIONS = ['.mp4', '.m4v', '.webm'] as const;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

/** What the `accept` attribute of each file field lists. */
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');
export const VIDEO_ACCEPT = [...VIDEO_TYPES, ...VIDEO_EXTENSIONS].join(',');

export interface UploadSpec {
  /** The formats accepted, as people name them. */
  formats: string;
  /** The largest file accepted. */
  maxSize: string;
  /** The size and shape that look best where this file is shown. */
  best: string;
  /** One practical line about framing or exporting. */
  tip: string;
}

const PHOTO_FORMATS = 'JPG, PNG or WebP';
const PHOTO_MAX = '10 MB';

export const UPLOAD_SPECS = {
  /** Campaign, programme, story, blog and event photographs. */
  landscape: {
    formats: PHOTO_FORMATS,
    maxSize: PHOTO_MAX,
    best: '1920 × 1080 px, landscape (16:9)',
    tip: 'At least 1600 px wide. Keep the subject near the centre: pages crop the edges.',
  },
  /** A product: shown at 4:3 on the campaign page. */
  product: {
    formats: PHOTO_FORMATS,
    maxSize: PHOTO_MAX,
    best: '1200 × 900 px (4:3)',
    tip: 'The item in the centre, on a plain, light background.',
  },
  /** A team member: shown upright at 4:5. */
  portrait: {
    formats: PHOTO_FORMATS,
    maxSize: PHOTO_MAX,
    best: '1200 × 1500 px, portrait (4:5)',
    tip: 'Head and shoulders, centred, with a little space above the head.',
  },
  /** The media library, whose photographs can go anywhere. */
  library: {
    formats: PHOTO_FORMATS,
    maxSize: PHOTO_MAX,
    best: '1920 × 1080 px, landscape (16:9)',
    tip: 'At least 1600 px wide. JPG suits photographs; PNG only for logos and graphics.',
  },
  /** The campaign video. */
  video: {
    formats: 'MP4 (H.264) or WebM',
    maxSize: '100 MB',
    best: '1920 × 1080 px (16:9), under 2 minutes',
    tip: 'From a phone, export or share it as MP4. MOV and other formats do not play in every browser.',
  },
} as const satisfies Record<string, UploadSpec>;

export type UploadSpecName = keyof typeof UPLOAD_SPECS;

const megabytes = (bytes: number) => `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/** The image extensions a browser names those three types by. */
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.jfif', '.png', '.webp'] as const;

/**
 * A file name's extension, lower-cased, as Node's `path.extname` reads it —
 * the server action's rule: none for a name that only starts with a dot
 * (".mp4"), so the page and the server agree about such a name.
 */
export function extensionOf(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot).toLowerCase() : '';
}

/**
 * Why a chosen file will be refused, before it is sent — or null when it is
 * fine. The same rules the server applies, said in words; the server still
 * checks, and for photographs it reads the content, not the name.
 *
 * EDGE CASES (2026-12-01, owner: "now test all the edge cases"):
 *   • an empty file is refused here, as the server would;
 *   • a photograph with NO declared type (some phones and apps send one) is
 *     not refused for that: the server identifies it by its content, so the
 *     page judges it by its extension, and lets one with none through;
 *   • a video named only ".mp4" has no extension, as the server reads it.
 */
export function uploadProblem(file: File, kind: 'image' | 'video'): string | null {
  if (file.size === 0) {
    return 'This file is empty. Choose the file again, or export a new copy.';
  }

  const extension = extensionOf(file.name);

  if (kind === 'image') {
    const typeOk = file.type
      ? (IMAGE_TYPES as readonly string[]).includes(file.type)
      : extension === '' || (IMAGE_EXTENSIONS as readonly string[]).includes(extension);
    if (!typeOk) {
      return 'This file is not a JPG, PNG or WebP photo. Choose one of those formats.';
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return `This photo is ${megabytes(file.size)}; the limit is 10 MB. Export it smaller (about 2000 px wide is plenty) and try again.`;
    }
    return null;
  }

  const extensionOk = (VIDEO_EXTENSIONS as readonly string[]).includes(extension);
  const typeOk = file.type === '' || (VIDEO_TYPES as readonly string[]).includes(file.type);
  if (!extensionOk || !typeOk) {
    return 'This video is not MP4 or WebM. Export or share it as MP4 and try again.';
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return `This video is ${megabytes(file.size)}; the limit is 100 MB. Shorten it or export it at 1080p and try again.`;
  }
  return null;
}
