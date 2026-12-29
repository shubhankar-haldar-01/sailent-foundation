import Link from 'next/link';
import { ArrowDown, Newspaper } from 'lucide-react';

import { Button } from '@sailent/ui';

import { BANNER_BUTTON, PageBanner } from '@/components/sections/page-banner';
import type { BannerPhoto } from '@/lib/page-banners';

/**
 * The /blog hero (owner, 2026-12-05; AGENTS.md §11 item 59): the interior
 * pages' hero, as the owner's reference, with the blog's own words. It
 * replaced the approved artwork that had the headline painted into the
 * picture.
 */
export function BlogHero({
  photos,
  photosLoading = false,
}: {
  photos: readonly BannerPhoto[];
  photosLoading?: boolean;
}) {
  return (
    <PageBanner
      id="blog-title"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'Blog', path: '/blog' },
      ]}
      eyebrow="From our blog"
      eyebrowIcon={Newspaper}
      title={['Ideas, insights and', 'stories that matter']}
      lead="News, updates and perspectives from our work in the field."
      actions={
        <>
          <Button asChild size="lg" className={BANNER_BUTTON}>
            <a href="#articles">
              Read the latest
              <ArrowDown aria-hidden="true" className="size-4" />
            </a>
          </Button>
          <Button asChild size="lg" variant="outline" className={BANNER_BUTTON}>
            <Link href="/stories">Stories of change</Link>
          </Button>
        </>
      }
      photos={photos}
      photosLoading={photosLoading}
    />
  );
}
