'use client';

import { useId, useMemo, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

import { Button } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import type { TeamMember } from '@/lib/mock/types';
import { MemberCard } from './member-card';
import { SectionTitle } from '@/components/sections/section-title';

interface TeamDirectoryProps {
  initialMembers: TeamMember[];
}

/** People per page: two rows of six on a wide screen, three of four on a tablet. */
const PAGE = 12;

/** Where the banner's "Meet our team" lands (`app/(public)/team/page.tsx` names it too). */
const GRID_ID = 'team-members';

/**
 * The /team page's people, under the page's photo banner (owner, 2026-12-05;
 * the banner is the page's, in `app/(public)/team/page.tsx`, so the h1 is
 * there even when nobody is listed).
 *
 * NO DEPARTMENT FILTERS (owner, 2026-11-22): everyone has the same role and a
 * card shows only a portrait and a name. The SEARCH stays and matches names
 * only — the one thing a card shows. "Show more people" appears only beyond
 * two rows. Leadership is not listed here (it is on About).
 */
export function TeamDirectory({ initialMembers }: TeamDirectoryProps) {
  const searchId = useId();
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE);

  const staff = useMemo(
    () => initialMembers.filter((m) => m.department !== 'Leadership'),
    [initialMembers],
  );

  const query = searchQuery.toLowerCase().trim();
  const matches = useMemo(
    () => (query ? staff.filter((m) => m.name.toLowerCase().includes(query)) : staff),
    [staff, query],
  );

  const shown = matches.slice(0, visibleCount);
  const remaining = matches.length - shown.length;

  if (staff.length === 0) return null;

  return (
    <>
      <PageShell className="pt-10 md:pt-14">
        <section id={GRID_ID} aria-labelledby="our-team-heading" className="scroll-mt-24">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionTitle id="our-team-heading">Our team</SectionTitle>
            <div className="relative w-full sm:w-72">
              <label htmlFor={searchId} className="sr-only">
                Search team members
              </label>
              <Search
                aria-hidden="true"
                className="text-muted-foreground pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2"
              />
              <input
                id={searchId}
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(PAGE);
                }}
                placeholder="Search by name..."
                className="border-border bg-surface text-foreground placeholder:text-muted-foreground hover:border-border-strong focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border pl-10 pr-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2"
              />
            </div>
          </div>

          {/* Announced to screen readers as the search narrows the list. */}
          <p aria-live="polite" className="sr-only">
            {query
              ? `${matches.length} ${matches.length === 1 ? 'person matches' : 'people match'}`
              : ''}
          </p>

          {shown.length > 0 ? (
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-6 lg:gap-y-10 xl:grid-cols-6">
              {shown.map((member) => (
                <li key={member.slug}>
                  <MemberCard member={member} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="border-border mt-8 border-y px-6 py-12 text-center">
              <p className="text-foreground text-base font-semibold">
                No one on the team is called &ldquo;{searchQuery.trim()}&rdquo;
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                Check the spelling, or try a first name.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-5"
                onClick={() => setSearchQuery('')}
              >
                Clear search
              </Button>
            </div>
          )}

          {remaining > 0 ? (
            <div className="mt-12 flex justify-center">
              <Button
                variant="outline"
                size="lg"
                onClick={() => setVisibleCount((prev) => prev + PAGE)}
              >
                Show more people
                <span className="text-muted-foreground font-normal tabular-nums">
                  ({remaining})
                </span>
                <ChevronDown aria-hidden="true" className="size-4" />
              </Button>
            </div>
          ) : null}
        </section>
      </PageShell>
    </>
  );
}
