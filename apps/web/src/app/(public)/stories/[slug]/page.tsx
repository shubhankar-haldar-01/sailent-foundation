import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Droplets,
  GraduationCap,
  HeartPulse,
  MapPin,
  Sparkles,
  Sprout,
  Stethoscope,
  Target,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { Button, cn, formatCurrency, formatNumber } from '@sailent/ui';

import { PageShell } from '@/components/layout/page-shell';
import { MediaFigure, MediaFrame } from '@/components/media/media-frame';
import { BreadcrumbData } from '@/components/sections/breadcrumb-data';
import { SectionHeading } from '@/components/sections/section-heading';
import { SectionTitle } from '@/components/sections/section-title';
import { storyDateLong } from '@/components/stories/featured-story';
import { StoryCard } from '@/components/stories/story-card';
import { getCampaign, getStories, getStory } from '@/lib/content';
import type { Campaign, Story } from '@/lib/mock/types';
import { buildMetadata } from '@/lib/seo/metadata';
import { blogPostingSchema, jsonLd } from '@/lib/seo/structured-data';
import { campaignStorySummary } from '@sailent/validation';
import { DetailFact, DetailFacts, DetailPhoto } from '@/components/sections/detail-header';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const story = await getStory((await params).slug);
  if (!story) return buildMetadata({ title: 'Story not found', path: '/stories', noIndex: true });
  return buildMetadata({
    title: story.title,
    description: storyDescriptionLine(story),
    path: `/stories/${story.slug}`,
    type: 'article',
    publishedAt: story.publishedAt,
  });
}

/**
 * The four chapters of the story's five-part structure, matched exactly to the
 * approved design (2026-10-16): a disc with an icon beside each heading,
 * joined by a timeline line. Chapter icons adapt contextually to the cause.
 */
function getChapterConfig(category?: string | null): {
  key: 'challenge' | 'intervention' | 'journey' | 'outcome';
  heading: string;
  icon: LucideIcon;
  iconTone: string;
  discTone: string;
}[] {
  const cat = (category ?? '').toLowerCase();

  let challengeIcon: LucideIcon = HeartPulse;
  let interventionIcon: LucideIcon = Stethoscope;

  if (cat.includes('education')) {
    challengeIcon = BookOpen;
    interventionIcon = GraduationCap;
  } else if (cat.includes('women') || cat.includes('livelihood')) {
    challengeIcon = Target;
    interventionIcon = Sparkles;
  } else if (cat.includes('environment')) {
    challengeIcon = Droplets;
    interventionIcon = Sprout;
  }

  return [
    {
      key: 'challenge',
      heading: 'The challenge',
      icon: challengeIcon,
      iconTone: 'text-primary',
      discTone: 'bg-muted',
    },
    {
      key: 'intervention',
      heading: 'What we did',
      icon: interventionIcon,
      iconTone: 'text-primary',
      discTone: 'bg-accent',
    },
    {
      key: 'journey',
      heading: 'The journey',
      icon: Users,
      iconTone: 'text-primary',
      discTone: 'bg-muted',
    },
    {
      key: 'outcome',
      heading: 'The outcome',
      icon: TrendingUp,
      iconTone: 'text-primary',
      discTone: 'bg-accent',
    },
  ];
}

/**
 * The one line that describes a story to search engines and link previews: the
 * first lines of the story itself, as a campaign's are of its story — a story
 * has no summary any more (owner, 2026-12-06: "do this for stories now", after events lost theirs) — or, without any, a plain line.
 */
function storyDescriptionLine(story: Story): string {
  return (
    campaignStorySummary(
      // The sections the page shows; "What it means" is not one since 2026-12-07.
      [story.challenge, story.intervention, story.journey, story.outcome]
        .filter(Boolean)
        .join('\n\n'),
    ) ?? `Read “${story.title}”, a story from Sailent Foundation.`
  );
}

export default async function StoryDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const story = await getStory((await params).slug);
  if (!story) notFound();

  const relatedCampaign = story.campaignSlug ? await getCampaign(story.campaignSlug) : null;
  const moreStories = (await getStories()).filter((item) => item.slug !== story.slug).slice(0, 3);

  // The chapter icons still follow the story's area (no longer shown as a tag).
  const chapters = getChapterConfig(story.category ?? story.programName).filter(
    (chapter) => story[chapter.key]?.trim().length > 0,
  );
  // "Ranchi, Jharkhand" as the campaign header sets a place: the place, the state under it.
  const [place, ...region] = (story.location ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  const schema = blogPostingSchema({
    type: 'Article',
    pathPrefix: '/stories',
    title: story.title,
    slug: story.slug,
    description: storyDescriptionLine(story),
    imageUrl: story.cover.url ?? null,
    authorName: null,
    publishedAt: story.publishedAt,
    updatedAt: null,
  });

  return (
    <>
      {schema ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      ) : null}

      <article>
        {/*
          THE PHOTOGRAPH FIRST, THE TITLE CENTRED UNDER IT (owner, 2026-12-08:
          "same header pacement i want in stories detail page", after the
          programme page's of 2026-12-07; chose "Under photo, no card"). The
          photograph across the page (inside the margins on a phone too, wider
          from 1024px as the page has no side column), starting where the
          title did; then the title, centred, in the programme name's look —
          the section title (`SectionTitle`: Poppins 600, title ink, the
          marigold stroke under the last word) at `text-h2`, 24px on a phone to
          30px — still the page's h1; then the place and the "Published"
          date, centred under it at every width — no reading time (owner,
          2026-12-08: "remove this 5 min read Reading time"); then a hairline
          across the page, and the story under it.
          THE STORY PAGE IS THE SECOND EXCEPTION to `AGENTS.md` §11 item 63
          (every detail page opening with its title above the photograph,
          owner, 2026-12-06), after the programme page: the campaign, event and
          blog pages keep theirs. No category tag above the title (2026-12-06).
        */}
        <PageShell className="@container pt-6 lg:pt-8">
          {/* No visible trail (owner, 2026-11-29); its structured data stays. */}
          <BreadcrumbData
            entries={[
              { name: 'Home', path: '/' },
              { name: 'Stories', path: '/stories' },
              { name: story.title, path: `/stories/${story.slug}` },
            ]}
          />

          <header>
            <DetailPhoto
              media={story.cover}
              wide
              focus="center 25%"
              sizes="(max-width: 1440px) 100vw, 1360px"
              // Nothing above it: the page's own top padding is the gap.
              className="mt-0"
            />
            <SectionTitle
              as="h1"
              className="text-h2 wrap-break-word mx-auto mt-8 max-w-[48rem] text-center lg:mt-10"
            >
              {story.title}
            </SectionTitle>
            <DetailFacts
              data-story-facts=""
              // Centred under the title at every width, on a phone too (not the
              // campaign page's corners), 20px apart there (32px from 640px), so
              // "Bastar, Chhattisgarh" and its date share one row at 320px. The
              // last fact drops the padding before a rule that is not there.
              className="gap-x-5 max-md:justify-center md:justify-center xl:[&>li:last-child]:pr-0"
            >
              {place ? (
                <DetailFact
                  icon={MapPin}
                  value={region.length > 0 ? `${place},` : place}
                  label={region.length > 0 ? region.join(', ') : 'Location'}
                />
              ) : null}
              <DetailFact
                icon={CalendarDays}
                value={<time dateTime={story.publishedAt}>{storyDateLong(story.publishedAt)}</time>}
                label="Published"
              />
              {/* No reading time (owner, 2026-12-08: "remove this 5 min read
                  Reading time"). */}
            </DetailFacts>
          </header>

          <div
            aria-hidden="true"
            data-story-rule=""
            className="border-border mt-8 border-t lg:mt-10"
          />
        </PageShell>

        {/* Two-column layout: Timeline chapters + Sidebar */}
        {/* The story, under the hairline. */}
        <PageShell className="pb-16 pt-10 lg:pb-20 lg:pt-12">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-x-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:gap-x-16">
            <div className="min-w-0">
              {chapters.length > 0 ? (
                <ol className="space-y-12">
                  {chapters.map((chapter, index) => {
                    const Icon = chapter.icon;
                    const last = index === chapters.length - 1;
                    return (
                      <li
                        key={chapter.key}
                        className="relative grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-5 sm:grid-cols-[4.25rem_minmax(0,1fr)] sm:gap-x-7"
                      >
                        {!last ? (
                          <span
                            aria-hidden="true"
                            className="dark:border-border border-border-strong absolute bottom-[-3rem] left-6 top-14 w-px border-l border-dashed sm:left-[2.125rem] sm:top-16"
                          />
                        ) : null}
                        <span
                          aria-hidden="true"
                          className={cn(
                            'grid size-12 shrink-0 place-items-center rounded-full sm:size-[4.25rem]',
                            chapter.discTone,
                            chapter.iconTone,
                          )}
                        >
                          <Icon className="size-6 sm:size-7" strokeWidth={1.8} />
                        </span>
                        <div className="min-w-0 pt-1 sm:pt-2">
                          {/* Semibold, as the programme page's "The challenge" and
                              "Our approach" (owner, 2026-12-08: "should be little
                              bolder these text like pregramm detal page headers
                              text"); the size is unchanged, 20px, 24px from 640px. */}
                          <h2 className="font-display text-foreground text-xl font-semibold leading-tight sm:text-2xl">
                            {chapter.heading}
                          </h2>
                          <p className="text-foreground/90 text-body-lg mt-3 font-normal leading-[1.75]">
                            {story[chapter.key]}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : null}

              {story.gallery.length > 0 ? (
                <div className="mt-12 grid gap-4 sm:grid-cols-2">
                  {story.gallery.map((media) => (
                    <MediaFigure key={media.seed} media={media} aspect="photo" />
                  ))}
                </div>
              ) : null}
            </div>

            {/* Sidebar */}
            <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
              {relatedCampaign ? (
                <RelatedCampaign campaign={relatedCampaign} />
              ) : (
                <section
                  aria-labelledby="support-program"
                  className="dark:border-border dark:bg-surface-warm border-border bg-muted rounded-2xl border p-6 sm:p-7"
                >
                  <h2
                    id="support-program"
                    className="font-display dark:text-foreground text-foreground text-2xl font-normal"
                  >
                    Support this program
                  </h2>
                  <p className="dark:text-muted-foreground text-muted-foreground text-body mt-3 leading-relaxed">
                    Fund a specific item, or give any amount.
                  </p>
                  <Button asChild fullWidth size="lg" variant="action" className="mt-5">
                    {/* A campaign of this story's programme (the /donate page is gone, 2026-11-29). */}
                    <Link
                      href={
                        story.programSlug
                          ? `/campaigns?category=${story.programSlug}`
                          : '/campaigns'
                      }
                    >
                      Donate
                      <ArrowRight aria-hidden="true" className="ml-1.5 size-4" />
                    </Link>
                  </Button>
                </section>
              )}

              {/*
                No "What it means" quote card (owner, 2026-12-07, with a
                screenshot of it: "remove this"; chose to remove the admin
                box too). The story's `impact` stays in the database, unused.
              */}
            </aside>
          </div>
        </PageShell>
      </article>

      {/* More stories section */}
      {moreStories.length > 0 ? (
        <section aria-labelledby="more-stories" className="bg-muted py-14 lg:py-16">
          <PageShell>
            {/*
              The site's section heading (owner, 2026-12-08: "for this header
              More stories in stories detail page use that header design"):
              the section title — Poppins 600, the title ink, the marigold
              stroke under the last word (`SectionHeading`, `AGENTS.md` §11
              item 60) — its line under it at the section-lead size, and "View
              all stories" at the right, as "Campaigns supporting this program".
            */}
            <SectionHeading
              id="more-stories"
              title="More stories"
              lead="Discover more stories of change, resilience and hope from the communities we work with."
              viewAll={{ href: '/stories', label: 'View all stories' }}
            />

            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {moreStories.map((item) => (
                <StoryCard key={item.slug} story={item} variant="compact" />
              ))}
            </div>
          </PageShell>
        </section>
      ) : null}
    </>
  );
}

/**
 * The campaign's own recorded figures — the same ones its card shows — and
 * nothing in their place: a donor count only from five donors (the card's
 * privacy floor), a goal only when one is set.
 */
function campaignFigures(campaign: Campaign): { value: string; label: string }[] {
  const raised = campaign.progress?.raised ?? campaign.amountRaised;
  const goal = campaign.progress?.goal ?? campaign.goalAmount;
  return [
    { value: formatCurrency(raised), label: 'Raised' },
    ...(goal > 0 ? [{ value: formatCurrency(goal), label: 'Goal' }] : []),
    ...(campaign.donorCount >= 5
      ? [{ value: formatNumber(campaign.donorCount), label: 'Donors' }]
      : []),
  ];
}

/**
 * The campaign this story came from: title, photograph, what it does, and
 * its recorded figures.
 */
function RelatedCampaign({ campaign }: { campaign: Campaign }) {
  const href = `/campaigns/${campaign.slug}`;
  const figures = campaignFigures(campaign);

  return (
    <section
      aria-labelledby="related-campaign"
      className="shadow-xs dark:border-border dark:bg-surface-warm border-border bg-muted rounded-2xl border p-6 sm:p-7"
    >
      <p className="text-overline tracking-(--text-overline--letter-spacing) dark:text-muted-foreground text-muted-foreground uppercase">
        RELATED CAMPAIGN
      </p>
      <h2
        id="related-campaign"
        className="font-display dark:text-foreground text-foreground mt-2 text-xl font-medium leading-snug tracking-tight"
      >
        <Link
          href={href}
          className="hover:text-primary transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {campaign.title}
        </Link>
      </h2>

      <div className="relative mt-4 aspect-[16/10] overflow-hidden rounded-xl">
        <MediaFrame
          media={campaign.cover}
          rounded={false}
          className="aspect-auto size-full object-cover"
          sizes="(max-width: 1024px) 100vw, 24rem"
        />
      </div>

      {campaign.shortDescription ? (
        <p className="dark:text-muted-foreground text-muted-foreground mt-4 text-sm leading-relaxed">
          {campaign.shortDescription}
        </p>
      ) : null}

      <Button
        asChild
        fullWidth
        size="lg"
        variant="action"
        className="shadow-xs mt-5 py-3 text-sm font-semibold transition-colors"
      >
        <Link href={`${href}#give`} className="inline-flex items-center justify-center gap-1.5">
          Support this work
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Button>

      {/* The campaign's recorded figures, under the design's divider */}
      <div className="dark:border-border/70 border-border mt-6 border-t pt-5">
        <div className="relative -mt-7 mb-2 flex items-center justify-between">
          <div className="dark:bg-border/60 bg-muted h-px flex-1" />
          <span className="dark:bg-surface-warm bg-muted text-muted-foreground px-2">
            <Users
              className="text-muted-foreground size-3.5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </span>
          <div className="dark:bg-border/60 bg-muted h-px flex-1" />
          <span className="dark:bg-surface-warm bg-muted text-muted-foreground px-2">
            <MapPin
              className="text-muted-foreground size-3.5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </span>
          <div className="dark:bg-border/60 bg-muted h-px flex-1" />
          <span className="dark:bg-surface-warm bg-muted text-muted-foreground px-2">
            <CheckCircle2
              className="text-muted-foreground size-3.5"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </span>
          <div className="dark:bg-border/60 bg-muted h-px flex-1" />
        </div>
        <dl
          className={cn(
            'grid gap-2 text-center',
            figures.length === 3
              ? 'grid-cols-3'
              : figures.length === 2
                ? 'grid-cols-2'
                : 'grid-cols-1',
          )}
        >
          {figures.map((figure) => (
            <div key={figure.label} className="flex min-w-0 flex-col-reverse">
              <dt className="dark:text-muted-foreground text-muted-foreground text-caption mt-0.5 font-medium">
                {figure.label}
              </dt>
              <dd
                data-numeric=""
                className="font-display dark:text-foreground text-foreground text-base font-semibold leading-tight sm:text-lg"
              >
                {figure.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
