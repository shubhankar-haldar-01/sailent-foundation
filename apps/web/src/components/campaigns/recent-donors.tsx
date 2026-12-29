'use client';

import * as React from 'react';

import { cn, formatCurrency } from '@sailent/ui';

import { PANEL_CARD, SectionPanel } from '@/components/campaigns/section-panel';
import { SectionHeading } from '@/components/sections/section-heading';

export interface CampaignDonor {
  name: string;
  anonymous: boolean;
  /** Paise. */
  amount: number;
  donatedAt: string | null;
}

/**
 * Who recently gave.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE ANONYMITY DECISION IS THE API'S, AND THIS COMPONENT DOES NOT SECOND-GUESS
 * IT.
 *
 * `GET /campaigns/:slug/donors` returns the literal 'Anonymous Donor' for a
 * hidden gift — the real name is never read out of the database. So there is no
 * conditional here that decides what to show: this renders `name`, whatever it
 * is. Any masking logic in this file would imply the server sent something that
 * needed masking, and one day it would be the only thing doing it.
 *
 * The avatar's letter comes from the SAME string for the same reason. Taking
 * it from a separate field would put "R" beside "Anonymous Donor".
 * ══════════════════════════════════════════════════════════════════════════
 *
 * The two views are a client-side re-sort of one fetched list, not two
 * requests. Five rows do not justify a round trip, and the toggle then responds
 * instantly rather than flashing a spinner at somebody who is browsing.
 */
/**
 * The avatar discs (owner, 2026-12-04, with a reference list: "the second
 * image design impliment same in our website"): one letter on a soft disc
 * lifted by a white ring and a small shadow, in one of three tones — the
 * lavender tint, the marigold tint, or solid violet with a white letter. The
 * tone comes from the name, so a donor keeps theirs when the list re-sorts.
 *
 * Each pairing clears 4.5:1 for its letter: deep violet ink on the lavender
 * (the matching mid-violet once measured 4.24:1 and failed), ink on the
 * marigold tint, white on the violet from `brand-600` down (6:1 or more; the
 * lighter `brand-500` would be about 3.9:1).
 */
const AVATAR_TONES = [
  'bg-accent text-brand-800 dark:text-foreground',
  'bg-highlight-soft text-foreground',
  'bg-gradient-to-br from-brand-600 to-brand-800 text-white',
] as const;

function toneOf(name: string): string {
  let sum = 0;
  for (const char of name) sum += char.codePointAt(0) ?? 0;
  return AVATAR_TONES[sum % AVATAR_TONES.length]!;
}

/** One letter, from whatever the server chose to call this donor ("Anonymous Donor" → "A"). */
function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}

/** "2 hours ago". Absolute dates are noise on a list whose point is recency. */
function relativeTime(value: string | null): string {
  if (!value) return '';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return '';

  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['day', 86_400],
    ['hour', 3600],
    ['minute', 60],
  ];

  const formatter = new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' });
  for (const [unit, size] of units) {
    if (seconds >= size) return formatter.format(-Math.floor(seconds / size), unit);
  }
  return 'just now';
}

export function RecentDonors({ donors }: { donors: CampaignDonor[] }) {
  const [view, setView] = React.useState<'recent' | 'generous'>('recent');

  const rows = React.useMemo(() => {
    if (view === 'recent') return donors;
    return [...donors].sort((a, b) => b.amount - a.amount);
  }, [donors, view]);

  if (donors.length === 0) return null;

  /*
    A radio group, not two buttons. These are mutually exclusive views of one
    list, and `aria-pressed` on a pair of toggles announces two independent
    switches — one of which is always on.

    As the reference draws it: a pill track the width of the panel, halves
    of equal width, the chosen one a violet pill with a white label and a
    soft violet shadow, the other a violet label on the track.
  */
  const sortControl = (
    <div
      role="radiogroup"
      aria-label="Sort supporters"
      className="border-border bg-surface/80 shadow-xs mt-4 grid grid-cols-2 gap-1 rounded-full border p-1"
    >
      {(
        [
          ['recent', 'Recent'],
          ['generous', 'Most generous'],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={view === value}
          onClick={() => setView(value)}
          className={cn(
            'text-body-sm focus-visible:outline-ring pointer-coarse:touch-target relative min-h-9 rounded-full px-4 font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none',
            view === value
              ? 'from-brand-600 to-brand-800 shadow-brand-600/30 bg-gradient-to-br text-white shadow-md'
              : 'text-primary hover:bg-primary/5',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <section
      id="campaign-supporters"
      aria-labelledby="donors-heading"
      className="mt-12 scroll-mt-32"
    >
      {/*
        ONE PANEL, AS THE REFERENCE HAS IT (owner, 2026-12-04): the warm
        surface with a hairline and 24px corners, a faint grid that fades
        down the panel and a marigold glow in its top corner (both drawn
        behind everything, `aria-hidden`); in it the title and its line, the
        Recent / Most generous switch, and each supporter on a card of their
        own. The words stay this site's: "Recent supporters", sentence case,
        the time under each name, whole-rupee amounts. The panel and the
        cards are `SectionPanel` and `PANEL_CARD`, shared with the FAQs.
      */}
      <SectionPanel>
        <SectionHeading
          id="donors-heading"
          title="Recent supporters"
          lead="People who recently supported this campaign."
        />
        {sortControl}

        {/*
          WHO AND WHEN TOGETHER, HOW MUCH AT THE END. The time sits under the
          name, so the eye reads one person's line without travelling; the
          amount is in a white pill at the end of the card, in deep violet ink.
        */}
        <ul className="mt-4 flex flex-col gap-2.5">
          {rows.map((donor, index) => (
            <li
              key={`${donor.name}-${donor.donatedAt ?? index}`}
              className={cn(PANEL_CARD, 'flex items-center gap-3 px-3 py-2.5 sm:px-3.5')}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'text-body-sm ring-surface grid size-10 shrink-0 place-items-center rounded-full font-semibold shadow-sm ring-[3px]',
                  toneOf(donor.name),
                )}
              >
                {initialOf(donor.name)}
              </span>

              <span className="min-w-0 flex-1">
                <span className="text-body block truncate font-semibold leading-snug">
                  {donor.name}
                </span>
                {donor.donatedAt ? (
                  <time
                    dateTime={donor.donatedAt}
                    className="text-caption text-muted-foreground block font-medium leading-snug"
                  >
                    {relativeTime(donor.donatedAt)}
                  </time>
                ) : null}
              </span>

              <span
                data-numeric=""
                className="border-border bg-surface text-body-sm text-brand-950 dark:text-foreground shadow-xs shrink-0 rounded-full border px-2.5 py-1 font-semibold tabular-nums"
              >
                {/* Paise only when there are any: "₹500", but "₹319.50". */}
                {formatCurrency(donor.amount)}
              </span>
            </li>
          ))}
        </ul>
      </SectionPanel>
    </section>
  );
}
