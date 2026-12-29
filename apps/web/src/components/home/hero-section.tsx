import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Button, cn, formatCurrency, formatNumber, percentOf } from '@sailent/ui';

import { acceptsDonationsNow } from '@/components/campaigns/campaign-status';
import { HeroCarousel } from '@/components/home/hero-carousel';
import { MediaFrame } from '@/components/media/media-frame';
import { PageShell } from '@/components/layout/page-shell';
import type { Campaign } from '@/lib/mock/types';

/** A campaign title longer than this is set a size down, so it stays within about three lines. */
const LONG_TITLE = 40;

/** Campaign slides at most. */
export const MAX_CAMPAIGN_SLIDES = 5;

/** The card each slide sits in: the surface, a hairline, the elevated shadow. */
const HERO_CARD =
  'border-border bg-surface shadow-elevated relative isolate overflow-hidden rounded-[1.25rem] border p-3 sm:p-4';

/**
 * Homepage hero: the campaigns an administrator chose, as slides.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * CAMPAIGNS ONLY (owner, 2026-12-03: "remove the slide one becuse its in not
 * the campaign i guess its static data"). One slide per campaign ticked "Show
 * in the homepage hero" on its edit form that is taking donations, in its
 * slide order, five at most (`campaigns.is_hero`, `hero_order`; migrations
 * 0044 and 0045). The foundation's hard-coded slide — the children's
 * photograph and "Every child deserves a brighter future" — is gone, with its
 * two image files.
 *
 *   NO CAMPAIGN — nothing ticked, or every ticked campaign paused, ended or
 *   stopped at its goal: no hero; the page opens on the Featured campaigns
 *   band. The page's h1 is then, as always, the visually hidden name below.
 *   ONE — a single card, no slide controls.
 *   SEVERAL — `HeroCarousel` moves between them.
 *
 * A slide: one light card (white with a hairline; the dark surface in dark
 * mode), the campaign's cover framed with its own rounded corners and a clean
 * edge — no fade, tint or overlay — its title (an h2), the first lines of its
 * story, "Donate to this campaign" to its donation panel (`#give`) beside
 * "See all campaigns", and its recorded progress. No label above the title
 * (owner, the same day: "why you mention text on the hero section").
 *
 * The page never offers a campaign that cannot take a gift, and nothing here
 * is invented: every figure is the campaign's recorded one, as on its card
 * below and its own page.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function HeroSection({ heroCampaigns = [] }: { heroCampaigns?: Campaign[] }) {
  const slides = heroCampaigns
    .filter((campaign) => acceptsDonationsNow(campaign))
    .slice(0, MAX_CAMPAIGN_SLIDES);

  /*
    The home page's one h1, visually hidden: the slides' titles are campaign
    names (h2), and with no slides there is no hero at all.
  */
  const pageTitle = <h1 className="sr-only">Sailent Foundation</h1>;

  if (slides.length === 0) return pageTitle;

  return (
    <section
      aria-label="Campaign highlights"
      {...(slides.length > 1 ? { 'aria-roledescription': 'carousel' } : {})}
      data-hero-mode={slides.length > 1 ? 'slides' : 'campaign'}
      className="relative pt-4 sm:pt-6"
    >
      {pageTitle}
      <PageShell>
        {slides.length === 1 ? (
          <div className={HERO_CARD}>
            <CampaignSlide campaign={slides[0]!} first />
          </div>
        ) : (
          <HeroCarousel
            labels={slides.map((campaign) => campaign.title)}
            slides={slides.map((campaign, index) => (
              <CampaignSlide key={campaign.slug} campaign={campaign} first={index === 0} />
            ))}
          />
        )}
      </PageShell>
    </section>
  );
}

/**
 * A campaign ticked "Show in the homepage hero", while it is taking donations.
 *
 * The photograph framed (its own 16px corners, a clean edge, no fade) on top
 * below 1024px (4:3, 7:5 from 768px), the left half from 1024px and never
 * less than 32rem tall; the words beside it, centred, or under it with the
 * progress card at the foot, so a shorter slide's spare height (every slide
 * is as tall as the tallest) sits above the card.
 */
function CampaignSlide({ campaign, first = false }: { campaign: Campaign; first?: boolean }) {
  return (
    <div className="flex h-full flex-col lg:grid lg:grid-cols-2 lg:gap-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl md:aspect-[7/5] lg:aspect-auto lg:min-h-[32rem]">
        <MediaFrame
          media={campaign.cover}
          aspect="photo"
          rounded={false}
          // The first slide is what loads with the page: its photograph first.
          priority={first}
          sizes="(max-width: 1023px) 100vw, 50vw"
          className="size-full [&>svg]:size-full"
        />
      </div>
      <div className="flex flex-1 flex-col gap-5 px-3 pb-3 pt-6 max-[379px]:px-0 sm:px-4 sm:pb-4 sm:pt-8 lg:justify-center lg:px-6 lg:py-10 xl:px-8">
        <h2
          className={cn(
            'text-foreground text-balance font-normal',
            campaign.title.length > LONG_TITLE
              ? 'text-h1 tracking-(--text-h1--letter-spacing)'
              : 'text-display-hero tracking-(--text-display-hero--letter-spacing)',
          )}
        >
          {campaign.title}
        </h2>
        {campaign.shortDescription ? (
          <p className="text-body-lg text-muted-foreground line-clamp-3 max-w-md leading-relaxed">
            {campaign.shortDescription}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
          {/* 16px sides below 380px, so "Donate to this campaign" fits the card at 320px in Poppins. */}
          <Button asChild variant="action" size="lg" className="max-[379px]:px-4">
            <Link href={`/campaigns/${campaign.slug}#give`}>
              Donate to this campaign
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Link
            href="/campaigns"
            className="text-control text-primary hover:text-primary-hover hover:bg-primary/5 focus-visible:outline-ring inline-flex h-12 items-center rounded-lg px-4 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            See all campaigns
          </Link>
        </div>
        <CampaignProgress campaign={campaign} />
      </div>
    </div>
  );
}

/**
 * The campaign's recorded progress: the same numbers as its card further down
 * and its own page. Donors from five up, as on the campaign's donation card
 * (item 50): a count of one or two can point at a person.
 */
function CampaignProgress({ campaign }: { campaign: Campaign }) {
  const goal = campaign.progress?.goal ?? campaign.goalAmount;
  const raised = campaign.progress?.raised ?? campaign.amountRaised;
  const percent = campaign.progress?.rawPercent ?? percentOf(raised, goal);
  const barWidth = Math.min(100, Math.max(percent, raised > 0 ? 2 : 0));
  const donors = campaign.donorCount ?? 0;

  return (
    <div
      data-hero-campaign=""
      className="border-border bg-surface text-foreground shadow-card mt-2 flex max-w-md flex-col gap-3 rounded-2xl border p-4 max-lg:mt-auto sm:p-5 lg:mt-3"
    >
      {goal > 0 ? (
        <div>
          <span
            role="img"
            aria-label={`${percent}% of the ${formatCurrency(goal)} goal raised`}
            className="bg-muted block h-2 overflow-hidden rounded-full"
          >
            <span
              className="fill-in bg-highlight block h-full rounded-full"
              style={{ width: `${barWidth}%` }}
            />
          </span>
          <p className="text-body-sm text-muted-foreground mt-2 flex items-baseline justify-between gap-3">
            <span>
              <span data-numeric="" className="text-foreground font-semibold">
                {formatCurrency(raised)}
              </span>{' '}
              raised of <span data-numeric="">{formatCurrency(goal)}</span>
            </span>
            <span data-numeric="" className="text-foreground font-semibold">
              {percent}%
            </span>
          </p>
        </div>
      ) : (
        <p className="text-body-sm text-muted-foreground">
          <span data-numeric="" className="text-foreground font-semibold">
            {formatCurrency(raised)}
          </span>{' '}
          raised
        </p>
      )}
      {donors >= 5 ? (
        <p className="text-body-sm text-muted-foreground" data-numeric="">
          {formatNumber(donors)} donors
        </p>
      ) : null}
    </div>
  );
}
