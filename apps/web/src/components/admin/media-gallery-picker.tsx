'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight, Lock, Plus, Upload, X } from 'lucide-react';

import { cn, Input, Spinner } from '@sailent/ui';

import { UploadSpecNote } from '@/components/admin/upload-spec-note';
import type { AdminMedia } from '@/lib/admin/api';
import { uploadMediaFile } from '@/lib/admin/upload-media-file';
import { IMAGE_ACCEPT, uploadProblem } from '@/lib/admin/upload-specs';
import { errorText } from '@/lib/feedback/error-messages';

/** One chosen photograph as the form holds it. `url` is null for a private image. */
export interface GallerySelection {
  mediaId: string;
  url: string | null;
  altText: string;
}

/**
 * An ordered set of library photographs: choose from the media library or
 * upload one, reorder, remove. The order is posted in a hidden input named
 * `name`, as comma-separated media ids.
 *
 * Shared by the campaign form's gallery and the page banners (2026-12-05),
 * which had been one component inside the campaign form. `max` caps the set
 * (a banner shows four); without it there is no cap, as the gallery always
 * had.
 *
 * EVERY item it was opened with is kept, a private image's too (2026-11-28):
 * a save posts the list whole and the API removes each item it leaves out,
 * so dropping the ones without a public url silently deleted them.
 */
export function MediaGalleryPicker({
  name,
  options,
  initialItems,
  onPhotoUploaded,
  onChange,
  max,
  placeName = 'gallery',
  emptyTitle = 'No gallery photographs selected yet.',
  emptyHint,
}: {
  /** The hidden input's name. */
  name: string;
  options: AdminMedia[];
  /** The photographs as loaded, in their order. */
  initialItems: readonly GallerySelection[];
  onPhotoUploaded?: (media: AdminMedia) => void;
  /** Called with the ids in order after every change. */
  onChange?: (mediaIds: string[]) => void;
  /** At most this many photographs. */
  max?: number;
  /** For the buttons' names: "Remove … from {placeName}". */
  placeName?: string;
  emptyTitle?: string;
  emptyHint?: string;
}) {
  const [allOptions, setAllOptions] = React.useState<AdminMedia[]>(options);

  // Sync if options prop updates
  React.useEffect(() => {
    setAllOptions((prev) => {
      const existingIds = new Set(prev.map((o) => o.id));
      const newItems = options.filter((o) => !existingIds.has(o.id));
      return [...newItems, ...prev];
    });
  }, [options]);

  const usableOptions = React.useMemo(
    () => allOptions.filter((item) => item.visibility === 'public' && Boolean(item.url)),
    [allOptions],
  );

  const [selected, setSelected] = React.useState<GallerySelection[]>(() =>
    initialItems.map((item) => ({
      mediaId: item.mediaId,
      url: item.url,
      altText: item.altText,
    })),
  );

  // Tell the parent after the change has rendered, never during it.
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;
  const firstRender = React.useRef(true);
  React.useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    onChangeRef.current?.(selected.map((item) => item.mediaId));
  }, [selected]);

  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = React.useState(false);
  const [uploadPhotoError, setUploadPhotoError] = React.useState<string | null>(null);
  const photoInputRef = React.useRef<HTMLInputElement>(null);

  const selectedMediaIds = React.useMemo(() => new Set(selected.map((s) => s.mediaId)), [selected]);
  const isFull = max !== undefined && selected.length >= max;

  const handleAdd = (item: AdminMedia) => {
    if (!item.url || selectedMediaIds.has(item.id)) return;
    setSelected((prev) => {
      if (max !== undefined && prev.length >= max) return prev;
      return [...prev, { mediaId: item.id, url: item.url!, altText: item.altText }];
    });
  };

  const handleRemove = (mediaId: string) => {
    setSelected((prev) => prev.filter((item) => item.mediaId !== mediaId));
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= selected.length) return;
    setSelected((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
  };

  const handleDirectPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const problem = uploadProblem(file, 'image');
    if (problem) {
      setUploadPhotoError(problem);
      if (photoInputRef.current) photoInputRef.current.value = '';
      return;
    }

    setIsUploadingPhoto(true);
    setUploadPhotoError(null);

    try {
      const res = await uploadMediaFile(file);
      if (res.ok && res.media && res.media.url) {
        const newMedia = res.media;
        setAllOptions((prev) => [newMedia, ...prev.filter((m) => m.id !== newMedia.id)]);
        onPhotoUploaded?.(newMedia);
        setSelected((prev) => {
          if (prev.some((s) => s.mediaId === newMedia.id)) return prev;
          // Full: the upload is in the library, ready to swap in.
          if (max !== undefined && prev.length >= max) return prev;
          return [...prev, { mediaId: newMedia.id, url: newMedia.url!, altText: newMedia.altText }];
        });
      } else {
        setUploadPhotoError(res.error || 'Failed to upload photo.');
      }
    } catch (err) {
      setUploadPhotoError(errorText(err, 'Couldn’t upload the photo. Try again.'));
    } finally {
      setIsUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const filteredOptions = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return usableOptions.filter((item) => {
      if (!q) return true;
      return (
        item.altText.toLowerCase().includes(q) ||
        (item.caption && item.caption.toLowerCase().includes(q))
      );
    });
  }, [usableOptions, search]);

  return (
    <div className="space-y-3">
      {/* Hidden input submitted with the form */}
      <input type="hidden" name={name} value={selected.map((s) => s.mediaId).join(',')} />

      {/* Hidden file input for direct photo upload */}
      <input
        ref={photoInputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        disabled={isUploadingPhoto || isFull}
        onChange={handleDirectPhotoUpload}
      />

      {/* Selected Gallery Items */}
      {selected.length === 0 ? (
        <div className="border-border rounded-lg border border-dashed p-4 text-center">
          <p className="text-body-sm text-muted-foreground">{emptyTitle}</p>
          {emptyHint ? (
            <p className="text-caption text-muted-foreground mt-0.5">{emptyHint}</p>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {selected.map((item, index) => (
            <div
              key={`${item.mediaId}-${index}`}
              className="border-border bg-surface shadow-xs group relative flex flex-col overflow-hidden rounded-lg border"
            >
              <div className="bg-muted relative aspect-[4/3] w-full overflow-hidden">
                {item.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.url}
                    alt={item.altText}
                    className="h-full w-full object-cover transition-transform group-hover:scale-105"
                  />
                ) : (
                  // A private image has no public URL to show: a plain tile, never a broken image.
                  <div className="text-muted-foreground flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center">
                    <Lock className="size-5 opacity-60" aria-hidden="true" />
                    <span className="text-caption font-medium">Private image</span>
                  </div>
                )}
                <span className="text-caption backdrop-blur-xs absolute left-1.5 top-1.5 rounded-full bg-black/60 px-2 py-0.5 font-semibold text-white">
                  #{index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(item.mediaId)}
                  aria-label={`Remove ${item.altText} from ${placeName}`}
                  className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-white transition-opacity hover:bg-black/80"
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="bg-surface flex items-center justify-between gap-1 p-2">
                <p
                  className="text-caption text-muted-foreground truncate font-medium"
                  title={item.altText}
                >
                  {item.altText}
                </p>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => handleMove(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move ${item.altText} earlier`}
                    className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-6 place-items-center rounded disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(index, 1)}
                    disabled={index === selected.length - 1}
                    aria-label={`Move ${item.altText} later`}
                    className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-6 place-items-center rounded disabled:pointer-events-none disabled:opacity-30"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Button to toggle photo picker modal / tray & direct upload */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className="border-border bg-surface text-body-sm text-foreground sweep-fill inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 font-medium transition-all duration-300 motion-reduce:transition-none"
        >
          <Plus className="text-primary size-4" aria-hidden="true" />
          {isOpen ? 'Close Media Library selection' : 'Choose from media library'}
        </button>

        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          disabled={isUploadingPhoto || isFull}
          className="border-border bg-surface text-body-sm text-foreground sweep-fill inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 font-medium transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
        >
          {isUploadingPhoto ? (
            <Spinner className="text-primary size-4" />
          ) : (
            <Upload className="text-primary size-4" aria-hidden="true" />
          )}
          {isUploadingPhoto ? 'Uploading photo...' : 'Upload photo from local device'}
        </button>
      </div>
      {isFull ? (
        <p className="text-caption text-muted-foreground" role="status">
          {`Up to ${max} photos. Remove one to add another.`}
        </p>
      ) : null}
      <UploadSpecNote spec="landscape" />

      {uploadPhotoError ? (
        <p className="text-destructive text-xs font-medium">{uploadPhotoError}</p>
      ) : null}

      {/* Media Library Photo Selector Tray */}
      {isOpen ? (
        <div className="border-border bg-muted/30 space-y-3 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className="text-body-sm text-foreground font-medium">
              Choose photographs from Media Library
            </h5>
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={isUploadingPhoto || isFull}
              className="text-caption text-primary hover:text-primary-hover inline-flex cursor-pointer items-center gap-1.5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploadingPhoto ? (
                <Spinner className="size-3.5" />
              ) : (
                <Upload className="size-3.5" aria-hidden="true" />
              )}
              {isUploadingPhoto ? 'Uploading...' : 'Upload new photo'}
            </button>
          </div>

          {usableOptions.length > 6 ? (
            <Input
              type="search"
              placeholder="Filter photos by alt text or caption..."
              aria-label="Filter photos"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
          ) : null}

          {usableOptions.length === 0 ? (
            <div className="border-border rounded-lg border border-dashed p-6 text-center">
              <p className="text-body-sm text-muted-foreground">
                No public photos in the media library yet.
              </p>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={isUploadingPhoto || isFull}
                className="bg-primary text-primary-foreground hover:bg-primary-hover mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Upload className="size-3.5" aria-hidden="true" />
                Upload photograph now
              </button>
            </div>
          ) : (
            <div className="grid max-h-72 grid-cols-3 gap-2.5 overflow-y-auto p-1 sm:grid-cols-4 md:grid-cols-6">
              {filteredOptions.map((item) => {
                const isSelected = selectedMediaIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => (isSelected ? handleRemove(item.id) : handleAdd(item))}
                    disabled={!isSelected && isFull}
                    aria-pressed={isSelected}
                    className={cn(
                      'group relative aspect-[4/3] w-full overflow-hidden rounded-lg border-2 text-left transition-all disabled:cursor-not-allowed disabled:opacity-40',
                      isSelected
                        ? 'border-primary ring-primary/20 ring-2'
                        : 'border-border/60 hover:border-primary/60',
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.url!}
                      alt={item.altText}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 truncate bg-black/65 p-1 text-[11px] text-white">
                      {item.altText}
                    </div>
                    {isSelected ? (
                      <span className="bg-primary text-primary-foreground absolute right-1 top-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold">
                        ✓
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
