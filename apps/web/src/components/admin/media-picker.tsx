'use client';

import { ImageOff } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { AdminMedia } from '@/lib/admin/api';

/**
 * Choose an image that is already in the media library.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * ONE PICKER, NOT ONE PER FEATURE.
 *
 * This was a private function inside `story-form.tsx`. The blog needs the same
 * control, and copying it would have produced two components that drift — one
 * of which would eventually grow its own upload button and, with it, a second
 * path to R2 with its own idea of the magic-byte check and the storage key.
 *
 * IT DOES NOT UPLOAD, and must not. Uploading belongs to `/admin/media`
 * (Phase 10.6), which owns validation, the bucket choice and the delete-safety
 * rules. This only ever selects from what is already there, and links to that
 * screen when there is nothing to select.
 *
 * PUBLIC IMAGES ONLY are offered. A private image has no public URL by
 * database constraint, so it would render as a broken image for every visitor
 * — the API refuses one as a featured image, and offering it here would mean
 * showing an editor a choice the server rejects.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Keyed by MEDIA ID rather than by URL. `success_stories.cover_image` is a
 * text URL because it predates the media library; `blog_posts` has a real
 * foreign key, which is what lets the library refuse to delete an image an
 * article is using. Callers that still store a URL pass `valueMode="url"`.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A URL IS NOT A FILE.
 *
 * The API gives every public row a URL — for one stored without, it builds
 * `/uploads/<key>` from the storage key (`media.service.ts` `present`). The
 * seeded demo rows (`demo/campaigns/<slug>/N.jpg`) have no object behind that
 * URL, and an object can also vanish from the bucket. Only the browser finds
 * out, when the image fails to load, so a failed image becomes a "Missing"
 * tile of the same size that cannot be chosen (a chosen one can still be
 * removed); its tooltip and accessible name say "file missing" in full. Every
 * image sits in a fixed 4:3 box that clips, so even before the failure is
 * noticed a browser's alt text cannot stretch the grid — the bug this
 * replaced was one tile spelling "Demo photograph 3 from the …" down the
 * sidebar one word per line.
 *
 * The grid fits its container, not the viewport: the blog form puts the
 * picker in a narrow side column, where five columns per row made 33px
 * thumbnails at 1024px. Three across below a 20rem container, five above:
 * the same as before at 390, 768 and 1440px, and three at 1024px.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function MediaPicker({
  options,
  selectedId,
  onSelect,
  label = 'Featured image',
}: {
  options: AdminMedia[];
  selectedId: string | null;
  onSelect: (media: AdminMedia | null) => void;
  label?: string;
}) {
  const usable = options.filter((item) => item.visibility === 'public' && item.url);
  const selected = usable.find((item) => item.id === selectedId) ?? null;

  const [missing, setMissing] = useState<ReadonlySet<string>>(() => new Set());
  const markMissing = useCallback((id: string) => {
    setMissing((current) => (current.has(id) ? current : new Set(current).add(id)));
  }, []);
  const selectedMissing = selected ? missing.has(selected.id) : false;

  if (usable.length === 0) {
    return (
      <p className="text-body-sm text-muted-foreground">
        No public images in the library yet.{' '}
        <Link href="/admin/media" className="hover:text-foreground underline">
          Upload one
        </Link>
        , then come back.
      </p>
    );
  }

  return (
    <fieldset>
      <legend className="text-body-sm mb-2 font-medium">{label}</legend>

      {selected ? (
        <div className="mb-3 flex items-start gap-3">
          <span className="border-border relative block h-20 w-28 shrink-0 overflow-hidden rounded-md border">
            {selectedMissing ? (
              <MissingFile />
            ) : (
              <LibraryImage
                id={selected.id}
                src={selected.url!}
                alt={selected.altText}
                onMissing={markMissing}
              />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-body-sm truncate font-medium">{selected.altText}</p>
            {selectedMissing ? (
              <p className="text-caption text-destructive mt-0.5">
                This image’s file is missing. Choose another, or remove it.
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => onSelect(null)}
              className="text-caption text-muted-foreground hover:text-foreground mt-1 underline"
            >
              Remove the featured image
            </button>
          </div>
        </div>
      ) : (
        <p className="text-caption text-muted-foreground mb-2">No image chosen.</p>
      )}

      <div className="@container">
        <ul className="@xs:grid-cols-5 grid grid-cols-3 gap-2">
          {usable.map((item) => {
            const isSelected = item.id === selectedId;
            const isMissing = missing.has(item.id);

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(isSelected ? null : item)}
                  aria-pressed={isSelected}
                  // A missing file is not a choice, but a chosen one stays clickable to remove.
                  disabled={isMissing && !isSelected}
                  title={isMissing ? `File missing: ${item.altText}` : undefined}
                  className={`relative block aspect-[4/3] w-full overflow-hidden rounded-md border-2 disabled:cursor-not-allowed ${
                    isSelected ? 'border-primary' : 'hover:enabled:border-border border-transparent'
                  }`}
                >
                  {isMissing ? (
                    <MissingFile />
                  ) : (
                    <LibraryImage
                      id={item.id}
                      src={item.url!}
                      alt={item.altText}
                      onMissing={markMissing}
                      lazy
                    />
                  )}
                  <span className="sr-only">
                    {isMissing
                      ? isSelected
                        ? 'Selected, file missing: '
                        : 'Unavailable, file missing: '
                      : isSelected
                        ? 'Selected: '
                        : 'Use '}
                    {item.altText}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="text-caption text-muted-foreground mt-2">
        <Link href="/admin/media" className="hover:text-foreground underline">
          Manage the full library
        </Link>
      </p>
    </fieldset>
  );
}

/**
 * A library image that reports when its file cannot be loaded.
 *
 * `onError` alone misses the commonest case: this form is rendered on the
 * server, and an image that fails before React hydrates fires its error event
 * with no listener attached. So the image is also checked once mounted — a
 * finished load with no width is a failure.
 */
function LibraryImage({
  id,
  src,
  alt,
  onMissing,
  lazy = false,
}: {
  id: string;
  src: string;
  alt: string;
  onMissing: (id: string) => void;
  lazy?: boolean;
}) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = ref.current;
    if (image?.complete && image.naturalWidth === 0) onMissing(id);
  }, [id, src, onMissing]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={lazy ? 'lazy' : undefined}
      onError={() => onMissing(id)}
      className="absolute inset-0 size-full object-cover"
    />
  );
}

/** Fills its (fixed-size) box in place of an image whose file is gone. */
function MissingFile() {
  return (
    <span className="bg-muted text-muted-foreground absolute inset-0 flex flex-col items-center justify-center gap-0.5 p-1 text-center">
      <ImageOff aria-hidden className="size-4 shrink-0" />
      <span aria-hidden className="text-caption leading-tight">
        Missing
      </span>
    </span>
  );
}
