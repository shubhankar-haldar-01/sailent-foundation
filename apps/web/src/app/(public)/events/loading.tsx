import { CalendarDays } from 'lucide-react';

import { EVENTS_EYEBROW, EVENTS_LEAD, EVENTS_TITLE_LINES } from '@/components/events/events-copy';
import { PageShell } from '@/components/layout/page-shell';
import { UpcomingEventsSkeleton } from '@/components/events/events-skeletons';
import { PageBanner } from '@/components/sections/page-banner';
import { SectionTitle } from '@/components/sections/section-title';

/**
 * The page as it will look, with the cards still to come: the hero's words
 * and the section heading are the real ones, and only the photo's frame is
 * drawn empty, so nothing jumps when the page arrives.
 */
export default function Loading() {
  return (
    <div className="pb-14 md:pb-20">
      <PageBanner
        id="events-title"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Events', path: '/events' },
        ]}
        eyebrow={EVENTS_EYEBROW}
        eyebrowIcon={CalendarDays}
        title={EVENTS_TITLE_LINES}
        lead={EVENTS_LEAD}
        photos={[]}
        photosLoading
      />
      <section className="pt-10 md:pt-12 lg:pt-14">
        <PageShell>
          <SectionTitle as="p">Upcoming events</SectionTitle>
          <p className="text-body-sm lg:text-body text-muted-foreground mt-2">
            Explore our upcoming events and find the ones that interest you.
          </p>
          <UpcomingEventsSkeleton />
        </PageShell>
      </section>
    </div>
  );
}
