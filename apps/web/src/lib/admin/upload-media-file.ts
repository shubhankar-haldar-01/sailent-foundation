import { uploadMediaDirect, type DirectUploadResult } from '@/lib/admin/actions';
import type { AdminMedia } from '@/lib/admin/api';

/**
 * Upload a local image to the media library as a PUBLIC image: through the
 * BFF (`/api/bff/admin/media`), falling back to the server action
 * `uploadMediaDirect` when the fetch itself fails.
 *
 * One copy for every picker (2026-12-05): the cover picker, the campaign form
 * and the page banners each had their own, and they had begun to differ.
 * Without alt text the file's name stands in ("school-kit.jpg" → "school
 * kit"), which the library lets staff correct later.
 */
export async function uploadMediaFile(
  file: File,
  altText?: string,
  caption?: string,
): Promise<DirectUploadResult> {
  const fd = new FormData();
  fd.append('file', file, file.name);
  const fallbackAlt =
    altText?.trim() ||
    file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .trim() ||
    'Uploaded photograph';
  fd.append('altText', fallbackAlt);
  if (caption?.trim()) {
    fd.append('caption', caption.trim());
  }
  fd.append('visibility', 'public');

  try {
    const res = await fetch('/api/bff/admin/media', {
      method: 'POST',
      body: fd,
    });
    const payload = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      data?: AdminMedia;
      error?: { code?: string; message?: string; details?: { field?: string; message?: string }[] };
    };

    if (res.ok && payload.success && payload.data) {
      return { ok: true, media: payload.data };
    }

    const errorMessage =
      payload.error?.message ||
      (Array.isArray(payload.error?.details) && payload.error.details[0]?.message) ||
      'Failed to upload photo.';
    return { ok: false, error: errorMessage };
  } catch {
    return uploadMediaDirect(fd);
  }
}
