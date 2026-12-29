import Link from 'next/link';
import { ArrowDown, Heart } from 'lucide-react';

import { Button } from '@sailent/ui';

import { BANNER_BUTTON, PageBanner } from '@/components/sections/page-banner';
import type { BannerPhoto } from '@/lib/page-banners';

/**
 * The /campaigns hero (owner, 2026-12-05; AGENTS.md §11 item 59): the interior
 * pages' hero, as the owner's reference, with the listing's own words. Shared
 * by the page and its `loading.tsx` so nothing changes under the reader when
 * the page arrives. "Explore campaigns" goes to the search right under it.
 */
export function CampaignsBanner({
  photos,
  photosLoading = false,
}: {
  photos: readonly BannerPhoto[];
  photosLoading?: boolean;
}) {
  return (
    <PageBanner
      id="campaigns-hero-title"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'Campaigns', path: '/campaigns' },
      ]}
      eyebrow="Give together"
      eyebrowIcon={Heart}
      title={['Support causes that', 'create real change']}
      lead="Find a cause you care about and help fund it today."
      actions={
        <>
          <Button asChild size="lg" className={BANNER_BUTTON}>
            <a href="#campaigns-list">
              Explore campaigns
              <ArrowDown aria-hidden="true" className="size-4" />
            </a>
          </Button>
          <Button asChild size="lg" variant="outline" className={BANNER_BUTTON}>
            <Link href="/about">How we work</Link>
          </Button>
        </>
      }
      photos={photos}
      photosLoading={photosLoading}
    />
  );
}
