import { Suspense, type CSSProperties } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { unstable_rethrow } from 'next/navigation';
import { AlertCircle, SearchX } from 'lucide-react';
import { Button, cn } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import { CampaignCard } from '@/components/campaigns/campaign-card';
import { CampaignListingSkeleton } from '@/components/campaigns/listing-skeleton';
import { CampaignSearchBar } from '@/components/campaigns/campaign-search-bar';
import { ViewMoreLink } from '@/components/campaigns/view-more-link';
import { CampaignsBanner } from '@/components/campaigns/campaigns-banner';
import { CauseFilters } from '@/components/campaigns/cause-filters';
import {
  API_STATUS,
  MAX_PAGES,
  MOBILE_PAGE_SIZE,
  PAGE_SIZE,
  listingHref,
  parseListingQuery,
  type ListingQuery,
} from '@/components/campaigns/listing-query';
import { categoryKey } from '@/lib/categories';
import {
  getBannerPhotos,
  getCampaignFilters,
  getCampaignListing,
  type CampaignListing,
} from '@/lib/content';
import { readDonorViewer } from '@/lib/donor/viewer';
import { buildMetadata } from '@/lib/seo/metadata';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const DESCRIPTION =
  'Support causes that create real change. Browse Sailent Foundation campaigns, see what each has raised against its goal, and donate to the one you care about.';

/**
 * One canonical URL for every filtered view, so a cause or a page count is
 * never indexed as a page of its own. A free-text SEARCH result is also kept
 * out of the index: it is whatever somebody typed, not a page anybody wrote.
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { q } = parseListingQuery(await searchParams);
  return buildMetadata({
    title: 'Campaigns',
    description: DESCRIPTION,
    path: '/campaigns',
    noIndex: q !== '',
  });
}

/**
 * The campaign listing.
 *
 * Hero, then search, then causes, then the cards — the order a visitor
 * narrows by. Everything is driven by the URL (see `listing-query.ts`), so the
 * search box, the cause tiles, the status menu and "View More" are all
 * shareable, back-button-safe, and work without scripting.
 *
 * The hero and search bar render at once. The causes and the cards wait on
 * the API inside a Suspense boundary, shown as a skeleton on first arrival
 * only. After that, a new cause, status or search keeps the tiles and cards on
 * screen — dimmed, the tapped tile lit — until its own results replace them in
 * place (owner, 2026-10-15: the skeleton swap read as the page reloading).
 */
export default async function CampaignsPage({ searchParams }: { searchParams: SearchParams }) {
  const [query, bannerPhotos] = await Promise.all([
    searchParams.then(parseListingQuery),
    getBannerPhotos('campaigns'),
  ]);

  return (
    <>
      <CampaignsBanner photos={bannerPhotos} />

      <PageShell className="relative z-10 mt-3 lg:-mt-7">
        <div id="campaigns-list" className="mx-auto max-w-4xl scroll-mt-24">
          <CampaignSearchBar query={query} />
        </div>
      </PageShell>

      <section aria-labelledby="campaign-results-title" className="pb-16 pt-8 md:pb-20">
        <PageShell>
          <div className="max-w-(--container-wide) mx-auto">
            <h2 id="campaign-results-title" className="sr-only">
              Campaigns
            </h2>
            {/*
              NOT keyed on the query. Choosing a cause, a status or a search
              is a navigation in a transition, and an unkeyed boundary that is
              already showing keeps its content until the new results arrive —
              the tiles and the cards stay put (dimmed while they load, see
              CampaignDiscovery) instead of collapsing into a skeleton and back,
              which read as the page reloading. The skeleton is for the first
              arrival only.
            */}
            <Suspense fallback={<CampaignListingSkeleton />}>
              <CampaignDiscovery query={query} />
            </Suspense>
          </div>
        </PageShell>
      </section>
    </>
  );
}

/**
 * The causes and the grid, fetched together.
 *
 * The cause list comes first, because the cause in the URL is resolved against
 * it before the cards can be asked for. What a signed-in donor has saved does
 * not depend on either, so that read starts straight away and overlaps both.
 */
async function CampaignDiscovery({ query }: { query: ListingQuery }) {
  const viewerRead = readDonorViewer();
  const filters = await getCampaignFilters().catch(failSoft({ categories: [], locations: [] }));

  /*
    RESOLVED, not merely present. The slug from the URL is matched against the
    categories campaigns actually have; a stale or mistyped one falls back to
    every campaign rather than to an empty page, and the tiles then show "All
    Causes" as selected — so the two halves of the page agree.
  */
  const activeCategory = query.category
    ? (filters.categories.find((name) => categoryKey(name) === categoryKey(query.category)) ?? null)
    : null;

  const [listing, viewer] = await Promise.all([
    getCampaignListing({
      q: query.q || undefined,
      category: activeCategory ?? undefined,
      status: API_STATUS[query.status],
      limit: PAGE_SIZE * query.page,
    }).catch(failSoft<CampaignListing | null>(null)),
    viewerRead,
  ]);

  const isFiltered = query.q !== '' || activeCategory !== null || query.status !== 'active';
  // Below 768px only the first six per page show (`MOBILE_PAGE_SIZE`).
  const mobileShown = MOBILE_PAGE_SIZE * query.page;
  const moreOnPhone = listing !== null && (listing.hasMore || listing.items.length > mobileShown);
  const returnTo = listingHref({ ...query, page: 1 });

  return (
    // `group/listing`: while a cause tile's navigation is pending, the results dim.
    <div className="group/listing">
      <CauseFilters categories={filters.categories} activeCategory={activeCategory} query={query} />

      <div className="duration-(--duration-base) transition-opacity group-has-[[data-pending]]/listing:pointer-events-none group-has-[[data-pending]]/listing:opacity-50">
        {listing === null ? (
          <LoadError retryHref={listingHref(query)} />
        ) : (
          <>
            {/*
            What is on screen, said in words. Visible only once somebody has
            narrowed the list — the unfiltered page needs no caption — but always
            in the DOM for assistive technology.
          */}
            <p
              role="status"
              className={isFiltered ? 'text-body-sm text-muted-foreground mt-6' : 'sr-only'}
            >
              {/* What each screen shows: six per page on a phone, eight from 768px. */}
              <span className="md:hidden">
                {resultSummary(
                  listing,
                  query,
                  activeCategory,
                  Math.min(listing.items.length, mobileShown),
                )}
              </span>
              <span className="max-md:hidden">
                {resultSummary(listing, query, activeCategory, listing.items.length)}
              </span>
              {isFiltered ? (
                <>
                  {' '}
                  <Link
                    href="/campaigns"
                    scroll={false}
                    className="text-info-action focus-visible:outline-ring rounded-sm font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    Clear filters
                  </Link>
                </>
              ) : null}
            </p>

            {listing.items.length === 0 ? (
              <NoResults />
            ) : (
              <ul
                aria-label="Campaigns"
                className="mt-6 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {listing.items.map((campaign, index) => (
                  /*
                  Each card rises in a beat after the one before. Counted per
                  page, so cards added by "View More" stagger from the first
                  of THEIR set rather than waiting behind the eight above.
                */
                  <li
                    key={campaign.slug}
                    className={cn('rise-in flex', index >= mobileShown && 'max-md:hidden')}
                    style={{ '--rise-delay': `${(index % PAGE_SIZE) * 70}ms` } as CSSProperties}
                  >
                    <CampaignCard
                      campaign={campaign}
                      className="w-full"
                      // Every view, so a card's state is always on the card.
                      save={{
                        signedIn: viewer.signedIn,
                        saved: viewer.savedIds.includes(campaign.id),
                        returnTo,
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}

            {/*
              "View More" wherever there is more for THIS screen: on a phone the
              page may already hold the next six (it fetched eight per page), so
              it can offer more where a laptop has reached the end.
            */}
            {moreOnPhone && query.page < MAX_PAGES ? (
              <div className={listing.hasMore ? undefined : 'md:hidden'}>
                <ViewMoreLink href={listingHref({ ...query, page: query.page + 1 })} />
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Catch a failed read and return `fallback` — but let Next.js's own control
 * flow (dynamic rendering bail-outs, redirects, not-found) through untouched,
 * because swallowing those breaks the page in ways that look unrelated.
 */
function failSoft<T>(fallback: T) {
  return (error: unknown): T => {
    unstable_rethrow(error);
    console.error('[campaigns] listing failed to load:', error);
    return fallback;
  };
}

function resultSummary(
  listing: CampaignListing,
  query: ListingQuery,
  category: string | null,
  shown: number,
): string {
  const noun = query.status === 'all' ? 'campaign' : `${query.status} campaign`;
  const scope = [category ? ` in ${category}` : '', query.q ? ` matching “${query.q}”` : ''].join(
    '',
  );

  return shown < listing.total
    ? `Showing ${shown} of ${listing.total} ${noun}s${scope}.`
    : `${listing.total} ${listing.total === 1 ? noun : `${noun}s`}${scope}.`;
}

function NoResults() {
  return (
    <div className="border-border bg-surface rise-in mt-6 flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center">
      <span className="bg-accent text-primary grid size-12 place-items-center rounded-full">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <p className="font-display text-h4 mt-4 font-semibold">No campaigns found</p>
      <p className="text-body-sm text-muted-foreground mt-1 max-w-md">
        Try another search or explore a different cause.
      </p>
      <Button asChild className="mt-5 font-semibold">
        <Link href="/campaigns" scroll={false}>
          View all campaigns
        </Link>
      </Button>
    </div>
  );
}

/**
 * The API could not be reached.
 *
 * Inline, under a hero and search bar that still work, rather than replacing
 * the page — and the retry is a link to this same listing, so it works with
 * or without scripting.
 */
function LoadError({ retryHref }: { retryHref: string }) {
  return (
    <div
      role="alert"
      className="border-destructive/25 bg-destructive-subtle rise-in mt-6 flex flex-col items-center rounded-2xl border px-6 py-14 text-center"
    >
      <AlertCircle className="text-destructive size-8" aria-hidden="true" />
      <p className="font-display text-h4 mt-3 font-semibold">Unable to load campaigns</p>
      <p className="text-body-sm text-muted-foreground mt-1 max-w-md">
        We couldn&apos;t load campaigns right now. Please try again.
      </p>
      <Button asChild variant="secondary" className="mt-5 font-semibold">
        <a href={retryHref}>Try again</a>
      </Button>
    </div>
  );
}
