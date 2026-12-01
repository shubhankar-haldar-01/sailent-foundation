'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Button, Skeleton, cn, formatCurrency, formatNumber, percentOf } from '@sailent/ui';

import { SaveCampaignHeart } from '@/components/dashboard/save-campaign-button';
import { acceptsDonationsNow } from './campaign-status';
import { MediaFrame } from '@/components/media/media-frame';
import type { Campaign } from '@/lib/mock/types';

/**
 * The card's one action: it lifts and deepens under the pointer, presses in
 * when tapped, and its arrow leans the way it is going. The lift and lean are
 * movement, so they stand down under reduced motion; the colour change stays.
 */
// `background-size`, `color` and `border-color` too: the secondary button's
// fill sweeps in from the left with its label turning white (2026-12-01).
const CTA_MOTION = cn(
  'group/cta duration-(--duration-slow) ease-(--ease-out-soft) transition-[translate,scale,box-shadow,background-color,background-size,color,border-color]',
  'active:scale-[0.98]',
);
const CTA_ARROW =
  'duration-(--duration-base) ease-(--ease-out-soft) transition-[translate] motion-safe:group-hover/cta:translate-x-1';

/**
 * Campaign card — the listing's card, on /campaigns, the homepage and programme pages.
 *
 * SIMPLIFIED (owner, 2026-11-21; `AGENTS.md` §11 item 2): the whole card is the
 * link; the figures as a plain row (Raised, Goal, Donors); the progress bar in
 * the brand; and one quiet "Donate now" (a brand outline, not the orange —
 * orange is for the page's own Donate). No coloured discs.
 *
 * NO BADGES ON THE PHOTOGRAPH (owner, 2026-11-27: "remove the status and
 * programme badge from the campaign cards"): only the save heart sits on it. A
 * campaign that has stopped taking donations still says so — its button reads
 * "See what happened" or "View campaign" instead of "Donate now".
 */
export function CampaignCard({
  campaign,
  save,
  className,
}: {
  campaign: Campaign;
  save?: { signedIn: boolean; saved: boolean; returnTo?: string };
  variant?: 'standard' | 'featured';
  className?: string;
}) {
  const detailHref = `/campaigns/${campaign.slug}`;

  const goal = campaign.progress?.goal ?? campaign.goalAmount;
  const raised = campaign.progress?.raised ?? campaign.amountRaised;
  const percent = campaign.progress?.rawPercent ?? percentOf(raised, goal);
  const barWidth = Math.min(100, Math.max(percent, raised > 0 ? 2 : 0));
  const isOpen = acceptsDonationsNow(campaign);

  return (
    <article
      className={cn(
        'card-interactive @container group relative flex flex-col',
        'rounded-2xl p-3 sm:p-3.5',
        className,
      )}
    >
      <div className="relative">
        {/*
          The photograph is rounded at all four corners (owner's card design,
          2026-10-08). `overflow-hidden` here, not on the card, so the hover
          zoom stays inside the corners without clipping any focus ring.
          A soft shade rises from its foot on hover, for depth.
        */}
        <div className="relative overflow-hidden rounded-xl">
          <MediaFrame
            media={campaign.cover}
            aspect="video"
            rounded={false}
            className="hover-zoom aspect-[16/10] group-hover:scale-[1.03] motion-reduce:scale-100"
            sizes="(max-width: 767px) 92vw, (max-width: 1023px) 46vw, (max-width: 1279px) 31vw, 320px"
          />
        </div>

        {save ? (
          // Above the card-wide link overlay, so it keeps its own action.
          <SaveCampaignHeart
            campaignId={campaign.id}
            title={campaign.title}
            signedIn={save.signedIn}
            saved={save.saved}
            returnTo={save.returnTo}
            className="absolute right-2.5 top-2.5 z-10"
          />
        ) : null}
      </div>

      <div className="flex flex-1 flex-col px-1 pb-1 pt-2.5">
        {/*
          The display face, large, as the owner's card design sets it. Ordinary
          wrapping rather than the base layer's `balance` (which evens two lines
          out and leaves the right of the card empty), and anything past two
          lines ends in an ellipsis rather than pushing the figures down.
        */}
        <h3 className="font-display text-wrap text-[1.0625rem] font-semibold leading-snug [&>a]:line-clamp-2">
          {/* The card-wide link: its overlay makes the whole card clickable. */}
          <Link
            href={detailHref}
            className="group-hover:text-primary rounded-sm transition-colors after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {campaign.title}
          </Link>
        </h3>

        {/*
          `mt-auto` pins the figures, the bar and the button to the foot of the
          card. Cards in a row stretch to the tallest, so every progress bar in
          the row lands on the same line however long each title runs — the bar
          is what a reader compares ACROSS cards.
        */}
        <div className="mt-auto pt-2">
          {/*
            The figures as a plain row: label over value, no discs. Edge to
            edge like the line under the bar (owner, 2026-11-27): Raised at the
            left, Goal in the middle, Donors in the right-hand corner.
          */}
          <dl className="grid grid-cols-3 gap-2">
            <Figure label="Raised" value={formatCurrency(raised)} align="start" />
            <Figure label="Goal" value={formatCurrency(goal)} align="center" />
            <Figure label="Donors" value={formatNumber(campaign.donorCount ?? 0)} align="end" />
          </dl>

          {goal > 0 ? (
            <>
              {/* The brand, not orange (§11 item 12). The percentage beside it
                  carries the meaning; the bar is the cue. */}
              <div
                role="img"
                aria-label={`${percent}% of the ${formatCurrency(goal)} goal raised`}
                className="bg-muted mt-2.5 h-2 overflow-hidden rounded-full"
              >
                <span
                  aria-hidden="true"
                  // Grows from empty to its value as the card lands.
                  className="fill-in bg-highlight block h-full rounded-full"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
              <p className="text-muted-foreground mt-1 flex items-baseline justify-between gap-3 text-[0.8125rem]">
                <span data-numeric="">
                  <span className="text-foreground font-semibold">{percent}%</span> complete
                </span>
                <span data-numeric="">
                  {percent >= 100 ? 'Goal reached' : `${100 - percent}% to go`}
                </span>
              </p>
            </>
          ) : null}

          {/* z-10 lifts the action above the card-wide overlay link. */}
          <div className="relative z-10 mt-2.5">
            {isOpen ? (
              <Button
                asChild
                fullWidth
                size="sm"
                variant="secondary"
                className={cn('h-10', CTA_MOTION)}
              >
                <Link href={`${detailHref}#give`}>
                  Donate now
                  <ArrowRight aria-hidden="true" className={CTA_ARROW} />
                </Link>
              </Button>
            ) : (
              <Button
                asChild
                variant="outline"
                size="sm"
                fullWidth
                className={cn('h-10', CTA_MOTION)}
              >
                <Link href={detailHref}>
                  {campaign.status === 'completed' ? 'See what happened' : 'View campaign'}
                  <ArrowRight aria-hidden="true" className={CTA_ARROW} />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * One figure: the label over its value. The label comes first, so a screen
 * reader says "Raised, ₹4,67,400" rather than a bare amount.
 */
function Figure({
  label,
  value,
  align,
}: {
  label: string;
  value: string;
  /** Which edge of its column it keeps to. */
  align: 'start' | 'center' | 'end';
}) {
  return (
    <div
      className={cn(
        'min-w-0',
        align === 'center' && 'text-center',
        align === 'end' && 'text-right',
      )}
    >
      <dt className="text-muted-foreground text-xs leading-tight">{label}</dt>
      <dd
        data-numeric=""
        className="text-foreground mt-0.5 truncate text-sm font-semibold tabular-nums leading-snug"
      >
        {value}
      </dd>
    </div>
  );
}

/**
 * The card's loading shape, block for block.
 *
 * Same frame ratio, same padding, same line heights and the same button, so a
 * grid of these is replaced by a grid of cards without anything moving.
 */
export function CampaignCardSkeleton() {
  return (
    <div className="border-border bg-surface flex w-full flex-col rounded-2xl border p-3 sm:p-3.5">
      <Skeleton className="aspect-[16/10] w-full rounded-xl" />
      <div className="flex flex-1 flex-col px-1 pb-1 pt-2.5">
        <Skeleton className="h-5 w-4/5" />
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[0, 1, 2].map((key) => (
            <div key={key} className="flex flex-col gap-1">
              <Skeleton className="h-2.5 w-10" />
              <Skeleton className="h-3.5 w-14" />
            </div>
          ))}
        </div>
        <Skeleton className="mt-3.5 h-2 w-full rounded-full" />
        <div className="mt-1 flex justify-between">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-16" />
        </div>
        <Skeleton className="mt-2.5 h-10 rounded-lg" />
      </div>
    </div>
  );
}
