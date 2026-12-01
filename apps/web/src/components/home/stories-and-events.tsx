import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { cn, formatDate } from '@sailent/ui';

import { MediaFrame } from '@/components/media/media-frame';
import { PageShell } from '@/components/layout/page-shell';
import { SectionHead } from '@/components/home/section-head';
import type { SailentEvent, Story } from '@/lib/mock/types';

/**
 * A story card: a tall crop on the left, the story on the right.
 *
 * The crop stays a narrow upright strip at every width rather than becoming a
 * banner on a phone — a face reads at 64px wide, and the horizontal form is
 * what lets three of these share a row without the band running to a full
 * screen.
 */
function StoryCard({ story, wide }: { story: Story; wide: boolean }) {
  return (
    <article className="card-interactive group relative flex h-full w-full flex-col rounded-[22px] p-3.5 sm:p-4">
      {/* Photograph on top: rounded with card inset */}
      <div className="bg-muted relative aspect-[16/10] overflow-hidden rounded-[16px]">
        <MediaFrame
          media={story.cover}
          aspect="video"
          rounded={false}
          // Three across the page's full width when there are no events beside them.
          sizes={
            wide
              ? '(max-width: 640px) 92vw, (max-width: 1024px) 33vw, 400px'
              : '(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 260px'
          }
          className="hover-zoom size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:scale-100"
        />
      </div>

      <div className="flex flex-1 flex-col pt-3.5">
        <h3 className="font-display text-foreground text-base font-bold leading-snug tracking-tight sm:text-[1.0625rem]">
          <Link
            href={`/stories/${story.slug}`}
            className="focus-visible:outline-ring hover:text-primary rounded-sm after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {story.title}
          </Link>
        </h3>
        <p className="text-muted-foreground mt-2 line-clamp-3 text-xs leading-relaxed sm:text-[13px]">
          {story.summary}
        </p>
        <p className="text-primary mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-bold sm:text-[13px]">
          Read story
          <ArrowRight
            className="size-3.5 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </p>
      </div>
    </article>
  );
}

function EventRow({ event }: { event: SailentEvent }) {
  const date = new Date(event.startsAt);
  const day = date.toLocaleDateString('en-IN', { day: '2-digit' });
  const month = date.toLocaleDateString('en-IN', { month: 'short' });

  return (
    <li className="card-interactive group relative flex items-center justify-between gap-3.5 rounded-[20px] p-3.5 sm:p-4">
      <div className="flex min-w-0 items-center gap-3.5">
        {/* Date badge on left */}
        <p
          aria-hidden="true"
          className="sm:size-15 border-border bg-muted flex size-14 shrink-0 flex-col items-center justify-center rounded-[16px] border text-center"
        >
          <span
            data-numeric=""
            className="text-foreground block text-lg font-black tabular-nums leading-none sm:text-xl"
          >
            {day}
          </span>
          <span className="text-muted-foreground mt-1 block text-[10px] font-extrabold uppercase leading-none tracking-wider sm:text-[11px]">
            {month}
          </span>
        </p>

        {/* Event info */}
        <div className="min-w-0">
          <h3 className="font-display text-foreground line-clamp-1 text-sm font-bold leading-snug tracking-tight sm:text-[15px]">
            <Link
              href={`/events/${event.slug}`}
              className="hover:text-info-action focus-visible:outline-ring rounded-sm after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {event.title}
            </Link>
          </h3>
          <p className="text-muted-foreground mt-1 truncate text-xs sm:text-[13px]">
            {event.venueName ?? event.city ?? 'Venue to be confirmed'}
          </p>
          <time dateTime={event.startsAt} className="sr-only">
            {formatDate(event.startsAt)}
          </time>
        </div>
      </div>

      {/* Register link on right */}
      <span className="text-primary inline-flex shrink-0 items-center gap-1 text-xs font-bold sm:text-sm">
        Register
        <ArrowRight
          className="size-3.5 transition-transform duration-200 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </span>
    </li>
  );
}

/**
 * Stories and events, side by side: the stories in two-thirds of the width,
 * the upcoming events in the last third.
 *
 * ONE ALONE TAKES THE WHOLE WIDTH (owner, 2026-11-29: "the corner side is
 * completely empty, it's not aligned with the whole homepage"). With no
 * upcoming events the events column is left out, and the stories used to keep
 * their two-thirds, leaving the right third of the band empty. Now a column on
 * its own spans the page like every other homepage section: the three stories
 * across the full width, or the events as cards three across.
 */
export function StoriesAndEvents({
  stories,
  events,
  className,
}: {
  stories: Story[];
  events: SailentEvent[];
  className?: string;
}) {
  if (stories.length === 0 && events.length === 0) return null;
  const both = stories.length > 0 && events.length > 0;

  return (
    <section className={cn('bg-background border-border border-b', className)}>
      <PageShell className="band-y">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-10">
          {stories.length > 0 ? (
            <div
              data-column="stories"
              className={cn('flex flex-col', both ? 'lg:col-span-8' : 'lg:col-span-12')}
            >
              <SectionHead
                id="stories-title"
                title="Stories of change"
                viewAll={{ href: '/stories', label: 'View all stories' }}
              />
              <ul className="mt-6 grid flex-1 gap-4 sm:grid-cols-3">
                {stories.map((story) => (
                  <li key={story.slug} className="flex h-full">
                    <StoryCard story={story} wide={!both} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {events.length > 0 ? (
            <div
              data-column="events"
              className={cn('flex flex-col', both ? 'lg:col-span-4' : 'lg:col-span-12')}
            >
              <SectionHead
                id="events-title"
                title="Upcoming events"
                viewAll={{ href: '/events', label: 'View all events' }}
              />
              <ul
                className={cn(
                  'mt-6',
                  both ? 'space-y-3.5' : 'grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3',
                )}
              >
                {events.map((event) => (
                  <EventRow key={event.slug} event={event} />
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </PageShell>
    </section>
  );
}
