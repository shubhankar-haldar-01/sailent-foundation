'use client';

import * as React from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@sailent/ui';

import { FormStatus, SubmitButton } from '@/components/admin/form-shell';
import { MediaGalleryPicker } from '@/components/admin/media-gallery-picker';
import { savePageBanner, type ActionState } from '@/lib/admin/actions';
import type { AdminBannerPhoto, AdminMedia } from '@/lib/admin/api';
import {
  BANNER_PAGE_INFO,
  BANNER_PAGES,
  MAX_BANNER_PHOTOS,
  type BannerPage,
} from '@/lib/page-banners';

/**
 * The photo banners of the interior pages, one card per page (owner,
 * 2026-12-05: "Admin uploads per page").
 *
 * Each card saves on its own, so changing the About banner cannot touch the
 * Contact one. The photos are chosen from the media library or uploaded,
 * reordered and removed in the same picker as a campaign's gallery, capped
 * at four.
 */
export function PageBannersForm({
  banners,
  media,
  canEdit,
}: {
  banners: Record<BannerPage, AdminBannerPhoto[]>;
  media: AdminMedia[];
  canEdit: boolean;
}) {
  // Shared between the cards, so a photo uploaded on one is offered on the others.
  const [extraMedia, setExtraMedia] = React.useState<AdminMedia[]>([]);
  const options = React.useMemo(() => {
    const seen = new Set(extraMedia.map((item) => item.id));
    return [...extraMedia, ...media.filter((item) => !seen.has(item.id))];
  }, [extraMedia, media]);

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {BANNER_PAGES.map((page) => (
        <BannerCard
          key={page}
          page={page}
          photos={banners[page] ?? []}
          options={options}
          canEdit={canEdit}
          onPhotoUploaded={(item) => setExtraMedia((prev) => [item, ...prev])}
        />
      ))}
    </div>
  );
}

function BannerCard({
  page,
  photos,
  options,
  canEdit,
  onPhotoUploaded,
}: {
  page: BannerPage;
  photos: AdminBannerPhoto[];
  options: AdminMedia[];
  canEdit: boolean;
  onPhotoUploaded: (media: AdminMedia) => void;
}) {
  const info = BANNER_PAGE_INFO[page];
  const [state, action, pending] = React.useActionState<ActionState, FormData>(
    savePageBanner.bind(null, page),
    {},
  );
  const titleId = `banner-${page}-title`;

  return (
    <Card id={`banner-${page}`} aria-labelledby={titleId} className="scroll-mt-24">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="min-w-0">
          <CardTitle id={titleId}>{info.label}</CardTitle>
          <p className="text-caption text-muted-foreground mt-1">
            {photos.length === 0
              ? 'No photo yet: the page shows its standard photo.'
              : 'Photo chosen.'}
          </p>
        </div>
        <Link
          href={info.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-body-sm text-primary hover:text-primary-hover inline-flex shrink-0 items-center gap-1.5 font-medium"
        >
          View page
          <ExternalLink className="size-3.5" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </Link>
      </CardHeader>
      <CardContent>
        {canEdit ? (
          <form action={action} className="space-y-4">
            <MediaGalleryPicker
              name="mediaIds"
              options={options}
              initialItems={photos}
              onPhotoUploaded={onPhotoUploaded}
              max={MAX_BANNER_PHOTOS}
              placeName={`the ${info.label} banner`}
              emptyTitle="No photo chosen."
              emptyHint="One photo, shown beside the page's title. Leave empty to use the standard photo."
            />
            <FormStatus state={state} success={`${info.label} banner saved`} />
            <div className="flex justify-end">
              <SubmitButton pending={pending}>Save {info.label} banner</SubmitButton>
            </div>
          </form>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((photo) => (
              <li key={photo.mediaId} className="bg-muted aspect-[4/3] overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={photo.altText} className="h-full w-full object-cover" />
              </li>
            ))}
            {photos.length === 0 ? (
              <li className="text-body-sm text-muted-foreground col-span-full">
                No photo: the page shows its standard photo.
              </li>
            ) : null}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
