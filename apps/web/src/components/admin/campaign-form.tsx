'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  cn,
  formatCurrency,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@sailent/ui';

import { ArticleEditor } from '@/components/admin/article-editor';
import { Field, FormStatus, SubmitButton } from '@/components/admin/form-shell';
import { useFingerprintedForm } from '@/components/admin/use-fingerprinted-form';
import { getVideoEmbedUrl } from '@/components/campaigns/campaign-gallery';
import type { CatalogueProduct } from '@/components/products/types';
import { UploadSpecNote } from '@/components/admin/upload-spec-note';
import { IMAGE_ACCEPT, VIDEO_ACCEPT, uploadProblem } from '@/lib/admin/upload-specs';
import { errorText } from '@/lib/feedback/error-messages';
import { useEditorGuard } from '@/lib/feedback/use-unsaved-changes-guard';
import {
  createCampaign,
  updateCampaign,
  uploadCampaignVideo,
  uploadMediaDirect,
  type ActionState,
  type DirectUploadResult,
} from '@/lib/admin/actions';
import type { AdminGalleryItem, AdminMedia, AdminProgram } from '@/lib/admin/api';
import {
  StagedFaqsManager,
  StagedProductsManager,
  type StagedCampaignFaq,
  type StagedCampaignProduct,
} from './campaign-staged-managers';

/** Paise on the wire, rupees in the form. Converted at this one boundary. */
function toRupees(paise: number | undefined): string {
  if (paise === undefined || paise === null || paise === 0) return '';
  return String(paise / 100);
}

const DEFAULT_PRESET_AMOUNTS = [500, 1000, 2500, 5000, 10000];

function PresetAmountsEditor({ initialAmounts }: { initialAmounts?: number[] | null }) {
  const [amounts, setAmounts] = React.useState<string[]>(() => {
    if (initialAmounts && initialAmounts.length > 0) {
      return initialAmounts.map(String);
    }
    return DEFAULT_PRESET_AMOUNTS.map(String);
  });

  const handleAmountChange = (index: number, val: string) => {
    setAmounts((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const handleRemove = (index: number) => {
    setAmounts((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAdd = () => {
    if (amounts.length >= 8) return;
    setAmounts((prev) => [...prev, '']);
  };

  const handleReset = () => {
    setAmounts(DEFAULT_PRESET_AMOUNTS.map(String));
  };

  // Valid positive integer amounts serialized for the form submission
  const serialized = amounts
    .map((a) => Number.parseInt(a.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 10_000_000)
    .join(', ');

  const validAmounts = amounts
    .map((a) => Number.parseInt(a.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 10_000_000);

  return (
    <div className="space-y-3">
      {/* Hidden input submitted with the form */}
      <input type="hidden" id="presetAmounts" name="presetAmounts" value={serialized} />

      {/* Editable buttons list */}
      <div className="flex flex-wrap items-center gap-2.5">
        {amounts.map((amount, idx) => (
          <div
            key={idx}
            className="border-border bg-card shadow-xs hover:border-primary/50 focus-within:border-primary focus-within:ring-primary/20 group inline-flex items-center gap-1 rounded-xl border px-3 py-2 transition-all focus-within:ring-2"
          >
            <span className="text-muted-foreground select-none text-sm font-bold">₹</span>
            <input
              type="number"
              min={1}
              max={10000000}
              placeholder="0"
              value={amount}
              onChange={(e) => handleAmountChange(idx, e.target.value)}
              aria-label={`Preset amount ${idx + 1}`}
              className="text-foreground w-20 bg-transparent text-sm font-semibold tabular-nums [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive ml-0.5 cursor-pointer rounded p-1 transition-colors"
              title="Remove this button"
              aria-label={`Remove preset ${amount || idx + 1}`}
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}

        {amounts.length < 8 && (
          <button
            type="button"
            onClick={handleAdd}
            className="border-border hover:border-primary text-muted-foreground hover:text-primary hover:bg-primary/5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-dashed px-3 py-2 text-xs font-semibold transition-colors"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>Add button</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleReset}
          className="text-muted-foreground hover:text-foreground ml-auto cursor-pointer text-xs underline decoration-dotted transition-colors"
        >
          Reset to defaults
        </button>
      </div>

      {/* Live Preview Bar */}
      <div className="border-border/70 bg-surface-sunken/40 rounded-lg border px-3.5 py-2.5">
        <div className="text-muted-foreground mb-1.5 text-[11px] font-semibold uppercase tracking-wider">
          Live donor form preview
        </div>
        {validAmounts.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {validAmounts.map((rupees, i) => (
              <span
                key={i}
                className={cn(
                  'inline-flex items-center justify-center rounded-lg border px-3 py-1 text-xs font-semibold tabular-nums',
                  i === 0
                    ? 'border-success bg-wash-mint text-wash-mint-ink-strong'
                    : 'border-border bg-surface text-foreground',
                )}
              >
                {formatCurrency(rupees * 100)}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-xs italic">
            No amounts set. Will default to ₹500, ₹1,000, ₹2,500, ₹5,000, ₹10,000 on the donor form.
          </p>
        )}
      </div>
    </div>
  );
}

function CampaignVideoUploadField({ initialUrl }: { initialUrl: string }) {
  const [videoUrl, setVideoUrl] = React.useState(initialUrl);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const embed = React.useMemo(() => getVideoEmbedUrl(videoUrl), [videoUrl]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // MP4 or WebM up to 100 MB, said before a large file is sent (2026-12-01).
    const problem = uploadProblem(file, 'video');
    if (problem) {
      setUploadError(problem);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    const fd = new FormData();
    fd.append('file', file);

    try {
      const res = await uploadCampaignVideo(fd);
      if (res.ok && res.url) {
        setVideoUrl(res.url);
      } else {
        setUploadError(res.error || 'Failed to upload video.');
      }
    } catch {
      setUploadError('Network error uploading video.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = () => {
    setVideoUrl('');
    setUploadError(null);
  };

  return (
    <div className="space-y-2">
      <input type="hidden" id="videoUrl" name="videoUrl" value={videoUrl} />

      <input
        ref={fileInputRef}
        type="file"
        accept={VIDEO_ACCEPT}
        className="sr-only"
        onChange={handleFileChange}
        disabled={isUploading}
      />

      {videoUrl ? (
        <div className="border-border bg-surface overflow-hidden rounded-xl border">
          <div className="relative aspect-video w-full max-w-xl bg-black">
            {embed?.type === 'direct' || !embed ? (
              <video
                src={embed?.embedUrl ?? videoUrl}
                controls
                playsInline
                className="h-full w-full object-contain"
              />
            ) : (
              <iframe
                src={embed.embedUrl}
                title="Campaign video"
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 p-3">
            <div className="flex items-center gap-2">
              <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium">
                <Video className="size-3.5" />
                Video attached
              </span>
              <span className="text-muted-foreground truncate text-xs" title={videoUrl}>
                {videoUrl.split('/').pop()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="border-border text-foreground sweep-fill inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-300 motion-reduce:transition-none"
              >
                <Upload className="size-3.5" />
                Replace video
              </button>
              <button
                type="button"
                onClick={handleRemove}
                disabled={isUploading}
                className="hover:bg-destructive/10 text-destructive border-destructive/20 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors"
              >
                <Trash2 className="size-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !isUploading && fileInputRef.current?.click()}
          className={cn(
            'border-border hover:border-primary/60 hover:bg-muted/40 group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition-all',
            isUploading && 'pointer-events-none opacity-60',
          )}
        >
          <div className="bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary mb-3 grid size-12 place-items-center rounded-full transition-colors">
            {isUploading ? <Spinner className="size-6" /> : <Video className="size-6" />}
          </div>
          <p className="text-body-sm text-foreground font-semibold">
            {isUploading
              ? 'Uploading campaign video...'
              : 'Upload campaign video from local device'}
          </p>
          <UploadSpecNote spec="video" className="mt-1 max-w-sm" />
          <button
            type="button"
            disabled={isUploading}
            className="border-border bg-surface text-foreground group-hover:border-primary/40 shadow-xs mt-4 inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold"
          >
            <Upload className="text-primary size-3.5" />
            Choose video file
          </button>
        </div>
      )}

      {uploadError ? <p className="text-destructive text-xs font-medium">{uploadError}</p> : null}
    </div>
  );
}

/**
 * Upload a local image file directly via the BFF (/api/bff/admin/media),
 * falling back to Server Action uploadMediaDirect if needed.
 */
async function uploadMediaFile(file: File): Promise<DirectUploadResult> {
  const fd = new FormData();
  fd.append('file', file, file.name);
  const fallbackAlt =
    file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .trim() || 'Uploaded photograph';
  fd.append('altText', fallbackAlt);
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
    // If BFF fetch encounters an unexpected failure, try server action
    return uploadMediaDirect(fd);
  }
}

/** One gallery photograph as the form holds it. `url` is null for a private image. */
interface GallerySelection {
  id: string;
  mediaId: string;
  url: string | null;
  altText: string;
}

function CampaignGalleryPicker({
  options,
  initialItems,
  onPhotoUploaded,
}: {
  options: AdminMedia[];
  /** The campaign's gallery as loaded, in its order. */
  initialItems: AdminGalleryItem[];
  onPhotoUploaded?: (media: AdminMedia) => void;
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

  /*
    EVERY item the campaign holds, in its order, a private image's too
    (2026-11-28). The save posts this list whole and the API removes each
    item it leaves out, so keeping only the items with a public URL silently
    deleted the private ones on every save.
  */
  const [selected, setSelected] = React.useState<GallerySelection[]>(() =>
    initialItems.map((item) => ({
      id: item.id,
      mediaId: item.mediaId,
      url: item.url,
      altText: item.altText,
    })),
  );

  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = React.useState(false);
  const [uploadPhotoError, setUploadPhotoError] = React.useState<string | null>(null);
  const photoInputRef = React.useRef<HTMLInputElement>(null);

  const selectedMediaIds = React.useMemo(() => new Set(selected.map((s) => s.mediaId)), [selected]);

  const handleAdd = (item: AdminMedia) => {
    if (!item.url || selectedMediaIds.has(item.id)) return;
    setSelected((prev) => [
      ...prev,
      {
        id: item.id,
        mediaId: item.id,
        url: item.url!,
        altText: item.altText,
      },
    ]);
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
          return [
            ...prev,
            {
              id: newMedia.id,
              mediaId: newMedia.id,
              url: newMedia.url!,
              altText: newMedia.altText,
            },
          ];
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
      <input
        type="hidden"
        name="galleryMediaIds"
        value={selected.map((s) => s.mediaId).join(',')}
      />

      {/* Hidden file input for direct photo upload */}
      <input
        ref={photoInputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        disabled={isUploadingPhoto}
        onChange={handleDirectPhotoUpload}
      />

      {/* Selected Gallery Items */}
      {selected.length === 0 ? (
        <div className="border-border rounded-lg border border-dashed p-4 text-center">
          <p className="text-body-sm text-muted-foreground">No gallery photographs selected yet.</p>
          <p className="text-caption text-muted-foreground mt-0.5">
            The carousel will only display on the public page when at least one photo or video is
            added.
          </p>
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
                  aria-label={`Remove ${item.altText} from gallery`}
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
          className="border-border bg-surface text-body-sm text-foreground sweep-fill inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 font-medium transition-all duration-300 motion-reduce:transition-none"
        >
          <Plus className="text-primary size-4" />
          {isOpen ? 'Close Media Library selection' : 'Choose from media library'}
        </button>

        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          disabled={isUploadingPhoto}
          className="border-border bg-surface text-body-sm text-foreground sweep-fill inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 font-medium transition-all duration-300 motion-reduce:transition-none"
        >
          {isUploadingPhoto ? (
            <Spinner className="text-primary size-4" />
          ) : (
            <Upload className="text-primary size-4" />
          )}
          {isUploadingPhoto ? 'Uploading photo...' : 'Upload photo from local device'}
        </button>
      </div>
      <UploadSpecNote spec="landscape" />

      {uploadPhotoError ? (
        <p className="text-destructive text-xs font-medium">{uploadPhotoError}</p>
      ) : null}

      {/* Media Library Photo Selector Tray */}
      {isOpen ? (
        <div className="border-border bg-muted/30 space-y-3 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className="text-body-sm text-foreground font-semibold">
              Choose photographs from Media Library
            </h5>
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={isUploadingPhoto}
              className="text-caption text-primary hover:text-primary-hover inline-flex cursor-pointer items-center gap-1.5 font-medium transition-colors"
            >
              {isUploadingPhoto ? (
                <Spinner className="size-3.5" />
              ) : (
                <Upload className="size-3.5" />
              )}
              {isUploadingPhoto ? 'Uploading...' : 'Upload new photo'}
            </button>
          </div>

          {usableOptions.length > 6 ? (
            <Input
              type="search"
              placeholder="Filter photos by alt text or caption..."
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
                disabled={isUploadingPhoto}
                className="bg-primary text-primary-foreground hover:bg-primary-hover mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Upload className="size-3.5" />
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
                    className={cn(
                      'group relative aspect-[4/3] w-full overflow-hidden rounded-lg border-2 text-left transition-all',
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

function CampaignCoverPicker({
  options,
  selectedCover,
  onSelectCover,
  onCoverUploaded,
}: {
  options: AdminMedia[];
  selectedCover: AdminMedia | null;
  onSelectCover: (media: AdminMedia | null) => void;
  onCoverUploaded?: (media: AdminMedia) => void;
}) {
  const [allOptions, setAllOptions] = React.useState<AdminMedia[]>(options);
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const problem = uploadProblem(file, 'image');
    if (problem) {
      setUploadError(problem);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const res = await uploadMediaFile(file);
      if (res.ok && res.media && res.media.url) {
        const newMedia = res.media;
        setAllOptions((prev) => [newMedia, ...prev.filter((m) => m.id !== newMedia.id)]);
        onCoverUploaded?.(newMedia);
        onSelectCover(newMedia);
      } else {
        setUploadError(res.error || 'Failed to upload photo.');
      }
    } catch (err) {
      setUploadError(errorText(err, 'Couldn’t upload the photo. Try again.'));
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-3">
      {/* Hidden input to pass coverImage URL to form submission */}
      <input type="hidden" name="coverImage" value={selectedCover?.url ?? ''} />

      {/* Hidden file input for uploading from local device */}
      <input
        ref={fileInputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        disabled={isUploading}
        onChange={handleFileChange}
      />

      {/* Selected Cover Display */}
      {selectedCover && selectedCover.url ? (
        <div className="border-border bg-surface flex items-start gap-3.5 rounded-lg border p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedCover.url}
            alt={selectedCover.altText}
            className="border-border h-20 w-28 shrink-0 rounded-md border object-cover"
          />
          <div className="min-w-0 flex-1">
            <p
              className="text-body-sm text-foreground truncate font-semibold"
              title={selectedCover.altText}
            >
              {selectedCover.altText}
            </p>
            <p className="text-caption text-muted-foreground mt-0.5">
              Active hero cover photograph
            </p>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectCover(null)}
                className="text-caption text-muted-foreground hover:text-destructive cursor-pointer underline transition-colors"
              >
                Remove cover photo
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="border-border rounded-lg border border-dashed p-4 text-center">
          <p className="text-body-sm text-muted-foreground">No cover photo chosen yet.</p>
          <p className="text-caption text-muted-foreground mt-0.5">
            With no cover photo, the public page displays its placeholder illustration.
          </p>
        </div>
      )}

      {/* Action buttons: choose from library or upload from local device */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="border-border bg-surface text-body-sm text-foreground sweep-fill inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 font-medium transition-all duration-300 motion-reduce:transition-none"
        >
          <Plus className="text-primary size-4" />
          {isOpen ? 'Close Media Library selection' : 'Choose from media library'}
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="border-border bg-surface text-body-sm text-foreground sweep-fill inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 font-medium transition-all duration-300 motion-reduce:transition-none"
        >
          {isUploading ? (
            <Spinner className="text-primary size-4" />
          ) : (
            <Upload className="text-primary size-4" />
          )}
          {isUploading ? 'Uploading photo...' : 'Upload photo from local device'}
        </button>
      </div>
      <UploadSpecNote spec="landscape" />

      {uploadError ? <p className="text-destructive text-xs font-medium">{uploadError}</p> : null}

      {/* Collapsible Media Library Tray */}
      {isOpen ? (
        <div className="border-border bg-muted/30 space-y-3 rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className="text-body-sm text-foreground font-semibold">
              Choose photograph from Media Library
            </h5>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="text-caption text-primary hover:text-primary-hover inline-flex cursor-pointer items-center gap-1.5 font-medium transition-colors"
            >
              {isUploading ? <Spinner className="size-3.5" /> : <Upload className="size-3.5" />}
              {isUploading ? 'Uploading...' : 'Upload new photo'}
            </button>
          </div>

          {usableOptions.length > 6 ? (
            <Input
              type="search"
              placeholder="Filter photos by alt text or caption..."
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
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="bg-primary text-primary-foreground hover:bg-primary-hover mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                <Upload className="size-3.5" />
                Upload photograph now
              </button>
            </div>
          ) : (
            <div className="grid max-h-72 grid-cols-3 gap-2.5 overflow-y-auto p-1 sm:grid-cols-4 md:grid-cols-6">
              {filteredOptions.map((item) => {
                const isSelected = selectedCover?.id === item.id || selectedCover?.url === item.url;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectCover(isSelected ? null : item);
                      if (!isSelected) setIsOpen(false);
                    }}
                    className={cn(
                      'group relative aspect-[4/3] w-full overflow-hidden rounded-lg border-2 text-left transition-all',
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

export function CampaignForm({
  programs,
  campaign,
  mediaOptions = [],
  initialGallery = [],
  catalogue = [],
}: {
  programs: AdminProgram[];
  campaign?: {
    id: string;
    title: string;
    coverImage?: string | null;
    description: string | null;
    beneficiaryContext: string | null;
    fundUtilization: string | null;
    internalNotes: string | null;
    programId: string | null;
    categoryId: string | null;
    location: string | null;
    state: string | null;
    fundraisingGoal: number;
    beneficiaryTarget: number | null;
    startDate: string | null;
    endDate: string | null;
    amountRaised: number;
    presetAmounts?: number[] | null;
    videoUrl?: string | null;
    isFeatured: boolean;
    featuredOrder: number | null;
    /** "Show in the homepage hero" and its slide order (2026-12-03). */
    isHero?: boolean;
    heroOrder?: number | null;
    /** The fingerprint of the campaign as the page shows it (opaque, from the API). */
    editFingerprint: string;
  };
  mediaOptions?: AdminMedia[];
  /**
   * The campaign's gallery, or null when the page did not load it (no
   * `campaign_gallery.manage`). Null leaves the gallery out of the save
   * altogether: the API replaces the gallery with the list posted, so an empty
   * list would delete every item.
   */
  initialGallery?: AdminGalleryItem[] | null;
  catalogue?: CatalogueProduct[];
}) {
  const [state, action, pending] = React.useActionState<ActionState, FormData>(
    campaign ? updateCampaign : createCampaign,
    {},
  );
  // A long editor: leaving with unsaved edits asks first (docs/ui-feedback.md).
  const guard = useEditorGuard(state);
  // The edit form only (owner, 2026-11-28): a save from a page opened before
  // someone else's is refused, and what was typed stays. Hooks run
  // unconditionally, so it is called here for the create form too, unused.
  const edit = useFingerprintedForm(campaign?.editFingerprint ?? '', state, action);
  const [isFeatured, setIsFeatured] = React.useState(campaign?.isFeatured ?? false);
  const [isHero, setIsHero] = React.useState(campaign?.isHero ?? false);
  const [extraMedia, setExtraMedia] = React.useState<AdminMedia[]>([]);
  const [stagedProducts, setStagedProducts] = React.useState<StagedCampaignProduct[]>([]);
  const [stagedFaqs, setStagedFaqs] = React.useState<StagedCampaignFaq[]>([]);

  const combinedMediaOptions = React.useMemo(() => {
    const existingIds = new Set(mediaOptions.map((m) => m.id));
    const uniqueExtra = extraMedia.filter((m) => !existingIds.has(m.id));
    return [...uniqueExtra, ...mediaOptions];
  }, [extraMedia, mediaOptions]);

  const existingCoverInOptions = combinedMediaOptions.find(
    (item) => item.url === campaign?.coverImage,
  );
  const effectiveOptions = React.useMemo(() => {
    if (campaign?.coverImage && !existingCoverInOptions) {
      return [
        {
          id: '__current__',
          url: campaign.coverImage,
          altText: 'Current cover image',
          visibility: 'public' as const,
        } as AdminMedia,
        ...combinedMediaOptions,
      ];
    }
    return combinedMediaOptions;
  }, [campaign?.coverImage, existingCoverInOptions, combinedMediaOptions]);

  const initialCover = effectiveOptions.find((item) => item.url === campaign?.coverImage) ?? null;
  const [selectedCover, setSelectedCover] = React.useState<AdminMedia | null>(initialCover);

  const formFields = (
    <>
      {/* Hero cover image */}
      <div className="border-border/80 bg-muted/20 space-y-4 rounded-xl border p-4">
        <div className="border-border/60 border-b pb-3">
          <h4 className="text-foreground flex items-center gap-2 text-sm font-semibold">
            <ImageIcon className="text-primary size-4" aria-hidden="true" />
            Hero cover image
          </h4>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Primary visual displayed at the top of the campaign and on listing cards.
          </p>
        </div>

        <CampaignCoverPicker
          options={effectiveOptions}
          selectedCover={selectedCover}
          onSelectCover={setSelectedCover}
          onCoverUploaded={(newMedia) => setExtraMedia((prev) => [newMedia, ...prev])}
        />
      </div>

      <Field label="Title" name="title" errors={state.fieldErrors} required>
        <Input id="title" name="title" defaultValue={campaign?.title} required />
      </Field>
      {/* No "URL" and no "Short description" (owner, 2026-11-29: "remove this
          from admin side i dont want this"). A campaign's URL is made from its
          title when it is created and never changes from here, as a blog
          post's; where a short description showed, the story's first lines
          show (`campaignStorySummary`, @sailent/validation). */}

      <div className="space-y-1.5">
        <Label htmlFor="programId">
          Program
          <span className="text-destructive ml-0.5" aria-hidden="true">
            *
          </span>
        </Label>
        <Select name="programId" defaultValue={campaign?.programId || undefined} required>
          <SelectTrigger id="programId" hasError={Boolean(state.fieldErrors?.programId)}>
            <SelectValue placeholder="Select a program..." />
          </SelectTrigger>
          <SelectContent position="popper" side="bottom" align="start">
            {programs.map((program) => (
              <SelectItem key={program.id} value={program.id}>
                {program.title}
                {program.status === 'draft' ? ' (Draft)' : ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p id="programId-hint" className="text-caption text-muted-foreground">
          Every campaign funds a specific piece of a program.
        </p>
        {state.fieldErrors?.programId ? (
          <p id="programId-error" className="text-caption text-destructive">
            {state.fieldErrors.programId}
          </p>
        ) : null}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Fundraising goal (₹)"
          name="fundraisingGoal"
          errors={state.fieldErrors}
          hint={
            campaign && campaign.amountRaised > 0
              ? `Cannot be set below the ₹${(campaign.amountRaised / 100).toLocaleString('en-IN')} already raised.`
              : 'Required above zero before publishing.'
          }
        >
          <Input
            id="fundraisingGoal"
            name="fundraisingGoal"
            type="number"
            min={1}
            step="1"
            inputMode="numeric"
            defaultValue={toRupees(campaign?.fundraisingGoal)}
          />
        </Field>

        <Field label="Beneficiary target" name="beneficiaryTarget" errors={state.fieldErrors}>
          <Input
            id="beneficiaryTarget"
            name="beneficiaryTarget"
            type="number"
            min={0}
            defaultValue={campaign?.beneficiaryTarget ?? ''}
          />
        </Field>

        <Field label="Location" name="location" errors={state.fieldErrors}>
          <Input id="location" name="location" defaultValue={campaign?.location ?? ''} />
        </Field>

        <Field label="State" name="state" errors={state.fieldErrors}>
          <Input id="state" name="state" defaultValue={campaign?.state ?? ''} />
        </Field>
      </div>

      <Field label="Preset donation amounts (₹)" name="presetAmounts" errors={state.fieldErrors}>
        <PresetAmountsEditor initialAmounts={campaign?.presetAmounts} />
      </Field>

      {/*
        What leads the homepage. Featured campaigns come first in the
        "Featured Campaigns" band, in this order; the band fills the rest with
        active campaigns ending soonest. See `lib/featured-campaigns.ts`.
      */}
      <fieldset className="border-border space-y-4 rounded-lg border p-4">
        <legend className="text-body-sm px-1 font-medium">Homepage</legend>

        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            name="isFeatured"
            checked={isFeatured}
            onChange={(changed) => setIsFeatured(changed.target.checked)}
            aria-describedby="isFeatured-hint"
            className="mt-0.5 size-4"
          />
          <span>
            <span className="text-body-sm block">Feature on the homepage</span>
            <span id="isFeatured-hint" className="text-caption text-muted-foreground block">
              Featured campaigns lead the homepage&rsquo;s &ldquo;Featured Campaigns&rdquo; band.
              Only active campaigns are shown there, so a paused or completed one waits until it is
              active again.
            </span>
          </span>
        </label>

        {isFeatured ? (
          <Field
            label="Featured order"
            name="featuredOrder"
            errors={state.fieldErrors}
            hint="Lower numbers come first. Leave blank to place it after the numbered ones."
          >
            <Input
              id="featuredOrder"
              name="featuredOrder"
              type="number"
              min={0}
              max={9999}
              step="1"
              inputMode="numeric"
              defaultValue={campaign?.featuredOrder ?? ''}
              aria-describedby="featuredOrder-hint"
              className="w-32"
            />
          </Field>
        ) : null}

        {/*
          THE HOMEPAGE HERO SLIDES (owner, 2026-12-03: "should be in the
          individual campaign only in campaign page"; then "admin csn select
          multiple cmapign for the hero section and that will show in slides
          type"). Any number of campaigns may be ticked; the hero shows the
          first five that are taking donations, by slide order (the
          foundation's own slide was removed by the owner the same day).
        */}
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            name="isHero"
            checked={isHero}
            onChange={(changed) => setIsHero(changed.target.checked)}
            // Named by its title alone; the explanation is its description.
            aria-labelledby="isHero-label"
            aria-describedby="isHero-hint"
            className="mt-0.5 size-4"
          />
          <span>
            <span id="isHero-label" className="text-body-sm block">
              Show in the homepage hero
            </span>
            <span id="isHero-hint" className="text-caption text-muted-foreground block">
              Adds a slide for this campaign to the top of the homepage: its cover photo, title, the
              first lines of its story and &ldquo;Donate to this campaign&rdquo;. Shown while it is
              taking donations. Several campaigns can be ticked; the first five by slide order are
              shown.
            </span>
          </span>
        </label>

        {isHero ? (
          <Field
            label="Slide order"
            name="heroOrder"
            errors={state.fieldErrors}
            hint="Lower numbers come first. Leave blank to place it after the numbered ones."
          >
            <Input
              id="heroOrder"
              name="heroOrder"
              type="number"
              min={0}
              max={9999}
              step="1"
              inputMode="numeric"
              defaultValue={campaign?.heroOrder ?? ''}
              aria-describedby="heroOrder-hint"
              className="w-32"
            />
          </Field>
        ) : null}
      </fieldset>

      <div className="space-y-4 pt-2">
        <div className="border-border border-t pt-4">
          <h3 className="text-foreground text-sm font-semibold">
            Story &amp; Public Narrative (&quot;About This Campaign&quot;)
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs">
            Content that powers the &quot;Why This Campaign?&quot; and impact sections on the public
            campaign page.
          </p>
        </div>

        {/* About This Campaign: Images & Video */}
        <div className="border-border/80 bg-muted/20 space-y-4 rounded-xl border p-4">
          <div>
            <h4 className="text-foreground flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="text-primary size-4" />
              About This Campaign — Visual Media (Images &amp; Video)
            </h4>
            <p className="text-muted-foreground mt-0.5 text-xs">
              Curate the carousel of photographs and video displayed under &quot;About This
              Campaign&quot; on the public page.
            </p>
          </div>

          <Field
            label="Campaign video"
            name="videoUrl"
            errors={state.fieldErrors}
            hint="Optional. When uploaded, the video appears in the 'About This Campaign' gallery carousel."
          >
            <CampaignVideoUploadField initialUrl={campaign?.videoUrl ?? ''} />
          </Field>

          {initialGallery ? (
            <Field
              label="Campaign gallery photographs"
              name="galleryImages"
              errors={state.fieldErrors}
              hint="Upload photos from your device or select existing photographs from your Media Library to show in the 'About This Campaign' carousel."
            >
              <CampaignGalleryPicker
                options={combinedMediaOptions}
                initialItems={initialGallery}
                onPhotoUploaded={(newMedia) => setExtraMedia((prev) => [newMedia, ...prev])}
              />
            </Field>
          ) : (
            // Not loaded, so not posted: the save leaves the gallery as it is.
            <Field label="Campaign gallery photographs" name="galleryImages">
              <p className="text-body-sm text-muted-foreground">
                Your role can’t change the gallery, so saving this form leaves it as it is.
              </p>
            </Field>
          )}
        </div>

        {/*
          THE STORY, IN THE BLOG'S EDITOR (owner, 2026-11-28): headings, bold,
          quotes and library images, saved as Markdown under the same
          `description` field, so the action and the API are unchanged. Each
          heading starts a chapter card on the public page; a story without
          one shows as the "Why this campaign?" card, as before
          (`components/campaigns/campaign-story.ts`). The hint sits above the
          editor, where it is read before writing, not under 28rem of it.
        */}
        <div className="space-y-1.5">
          {/* "Campaign story" (owner, 2026-11-29: the old "Why this campaign? (The
              story)" removed). A short visible label stays: a field needs one. */}
          <Label id="description-label">Campaign story</Label>
          <p id="description-hint" className="text-caption text-muted-foreground">
            Each heading (choose &ldquo;Heading&rdquo; in the Paragraph menu) starts a new card.
            Text before the first heading opens the story. To name who said a quote, put
            &ldquo;&mdash; Name&rdquo; on the line after it.
          </p>
          <ArticleEditor
            name="description"
            labelId="description-label"
            describedBy={
              state.fieldErrors?.description
                ? 'description-hint description-error'
                : 'description-hint'
            }
            initialMarkdown={campaign?.description ?? ''}
            media={combinedMediaOptions}
            onDirty={guard.markDirty}
            placeholder="Write the campaign’s story…"
          />
          {state.fieldErrors?.description ? (
            <p id="description-error" role="alert" className="text-caption text-destructive">
              {state.fieldErrors.description}
            </p>
          ) : null}
        </div>
        {/* "What will your support provide?" was here until 2026-11-29 (owner:
            "remove this section", from the form and the campaign page). The
            products and prices are under "Choose how you want to help"; text
            typed in the box before stays stored, unused. */}
      </div>
    </>
  );

  if (campaign) {
    return (
      <form
        ref={edit.formRef}
        action={action}
        onSubmit={edit.onSubmit}
        onChange={guard.markDirty}
        className="max-w-2xl space-y-5"
      >
        <input type="hidden" name="id" value={campaign.id} />
        <input type="hidden" name="expectedFingerprint" value={edit.fingerprint} />
        <FormStatus state={state} success="Campaign saved" />
        {formFields}
        <SubmitButton pending={pending}>Save changes</SubmitButton>
        {guard.dialog}
      </form>
    );
  }

  return (
    <form action={action} onChange={guard.markDirty} className="space-y-6">
      {guard.dialog}
      <FormStatus state={state} success="Campaign saved" />

      {/* Card 1: Campaign details & goals */}
      <Card className="border-border">
        <CardHeader className="border-border border-b pb-4">
          <CardTitle className="text-base font-semibold">Campaign details & goals</CardTitle>
          <p className="text-caption text-muted-foreground mt-1">
            Every campaign funds a specific piece of a program. Program association is required
            before publishing.
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <div className="max-w-2xl space-y-5">{formFields}</div>
        </CardContent>
      </Card>

      {/* Card 2: Catalogue products & targeted giving */}
      <Card className="border-border">
        <CardHeader className="border-border border-b pb-4">
          <CardTitle className="text-base font-semibold">
            Catalogue products & targeted giving
          </CardTitle>
          <p className="text-caption text-muted-foreground mt-1">
            Product allocations for itemized donor giving. Modifying pricing here applies
            specifically to this campaign.
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <StagedProductsManager
            catalogue={catalogue}
            products={stagedProducts}
            onChange={setStagedProducts}
          />
        </CardContent>
      </Card>

      {/* Card 3: Frequently asked questions */}
      <Card className="border-border">
        <CardHeader className="border-border border-b pb-4">
          <CardTitle className="text-base font-semibold">Frequently asked questions</CardTitle>
          <p className="text-caption text-muted-foreground mt-1">
            Questions and answers rendered specifically on this campaign detail page.
          </p>
        </CardHeader>
        <CardContent className="p-6">
          <StagedFaqsManager faqs={stagedFaqs} onChange={setStagedFaqs} />
        </CardContent>
      </Card>

      <input
        type="hidden"
        name="stagedProductsJson"
        value={JSON.stringify(
          stagedProducts.map((p) => ({
            productId: p.productId,
            price: p.pricePaise,
            targetQuantity: p.targetQuantity,
            isMostNeeded: p.isMostNeeded,
          })),
        )}
      />
      <input
        type="hidden"
        name="stagedFaqsJson"
        value={JSON.stringify(
          stagedFaqs.map((f) => ({
            question: f.question,
            answer: f.answer,
            isPublished: f.isPublished,
          })),
        )}
      />

      <div className="flex items-center gap-3">
        <SubmitButton pending={pending}>Create campaign</SubmitButton>
        <Button asChild variant="ghost">
          <Link href="/admin/campaigns">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
