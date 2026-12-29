import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDown, LayoutGrid, Sprout } from 'lucide-react';

import { Button } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import { ProgramCard } from '@/components/programs/program-card';
import { ProgramToolbar } from '@/components/programs/program-toolbar';
import {
  parseProgramsQuery,
  programAreaOptions,
  programsHref,
  programsView,
} from '@/components/programs/programs-query';
import { ViewMorePrograms } from '@/components/programs/view-more-programs';
import { BANNER_BUTTON, PageBanner } from '@/components/sections/page-banner';
import { buildMetadata } from '@/lib/seo/metadata';
import { getBannerPhotos, getPrograms } from '@/lib/content';
import { SectionTitle } from '@/components/sections/section-title';

export const metadata: Metadata = buildMetadata({
  title: 'Programs',
  description:
    'Our long-term programs — run for years, measured over time — and the campaigns that fund specific pieces of them.',
  path: '/programs',
});

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * The programs listing, matched to the owner's design (2026-10-14), with the
 * split hero since 2026-11-22 (words and breadcrumb beside the photograph):
 * the listing's introduction (a two-tone heading and a line of text), the toolbar (category menu, search and count), a grid of
 * compact programme cards
 * with "View more programs". The global footer follows. (The closing "Support
 * our programs" panel was removed at the owner's request, 2026-10-14.)
 *
 * EVERYTHING ON IT IS LIVE DATA. The programmes, their areas, covers and
 * open-campaign counts come from the API (`getPrograms`) in the order the CMS
 * sets; the toolbar's areas are the areas those programmes have; the grid
 * shows six at a time and "View more programs" appears only while more
 * remain. Any number of programmes works — none, one, six or a hundred.
 *
 * The area, the search and the page count live in the URL
 * (`programs-query.ts`), so the page is server-rendered for every state. The
 * only client script is the toolbar's menu and search box; "View More" is a
 * plain link that works without it.
 */
export default async function ProgramsPage({ searchParams }: { searchParams: SearchParams }) {
  const query = parseProgramsQuery(await searchParams);
  const [programs, bannerPhotos] = await Promise.all([getPrograms(), getBannerPhotos('programs')]);
  const areas = programAreaOptions(programs);
  const view = programsView(programs, query);
  const filtered = Boolean(view.activeArea || query.q);

  return (
    <>
      {/* The hero, as the owner's reference (2026-12-05; AGENTS.md §11 item 59). */}
      <PageBanner
        id="programs-title"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Programs', path: '/programs' },
        ]}
        eyebrow="Lasting work"
        eyebrowIcon={Sprout}
        title={['Long-term work,', 'lasting impact']}
        lead="Long-running work in communities, each funded through campaigns."
        actions={
          <>
            {programs.length > 0 ? (
              <Button asChild size="lg" className={BANNER_BUTTON}>
                <a href="#programs-list">
                  Explore programs
                  <ArrowDown aria-hidden="true" className="size-4" />
                </a>
              </Button>
            ) : null}
            <Button asChild size="lg" variant="outline" className={BANNER_BUTTON}>
              <Link href="/campaigns">See campaigns</Link>
            </Button>
          </>
        }
        photos={bannerPhotos}
      />

      <section
        id="programs-list"
        aria-labelledby="programs-list-title"
        className="scroll-mt-24 pb-16 pt-8 md:pb-20 md:pt-10 lg:pb-24"
      >
        <PageShell>
          {/*
            The listing's own introduction (owner's design, 2026-10-14), in the
            owner's words — set as a SECTION heading since the split hero above
            carries the page's h1 (2026-11-22). At its old display size it
            out-shouted the page title.
          */}
          <SectionTitle id="programs-list-title">Explore our programs</SectionTitle>

          {/* Nothing to search or narrow until there is a programme. */}
          {programs.length > 0 ? <ProgramToolbar areas={areas} query={query} view={view} /> : null}

          {view.visible.length === 0 ? (
            <NoPrograms filtered={filtered} />
          ) : (
            <ul
              aria-label="Programs"
              className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3"
            >
              {view.visible.map((program, index) => (
                <li key={program.slug} className="flex">
                  <ProgramCard program={program} imagePriority={index === 0} className="w-full" />
                </li>
              ))}
            </ul>
          )}

          {view.hasMore ? (
            <ViewMorePrograms
              href={programsHref({ category: view.activeArea, q: query.q, page: view.page + 1 })}
            />
          ) : null}
        </PageShell>
      </section>
    </>
  );
}

/**
 * Nothing to show: either nothing is published yet, or the search and area
 * in force match nothing — which says so, and offers the way back.
 */
function NoPrograms({ filtered }: { filtered: boolean }) {
  return (
    <div className="border-border bg-surface mt-7 flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center">
      <span className="bg-primary/10 text-primary grid size-12 place-items-center rounded-full">
        <LayoutGrid className="size-6" aria-hidden="true" />
      </span>
      <p className="font-display text-h4 mt-4 font-semibold">
        {filtered ? 'No programs match' : 'No programs published yet'}
      </p>
      <p className="text-body-sm text-muted-foreground mt-1 max-w-md">
        {filtered
          ? 'Try another word, or clear the filters to see every program.'
          : 'Programs appear here as soon as they are published.'}
      </p>
      {filtered ? (
        <Link
          href="/programs"
          scroll={false}
          className="text-info-action focus-visible:outline-ring mt-4 rounded-sm text-sm font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          View all programs
        </Link>
      ) : null}
    </div>
  );
}
