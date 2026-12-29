import { Calendar, Clock, MapPin } from 'lucide-react';

import { DetailFact, DetailFacts, DetailPhoto } from '@/components/sections/detail-header';
import { SectionTitle } from '@/components/sections/section-title';
import { eventWhen } from '@/components/events/events-query';
import type { SailentEvent } from '@/lib/mock/types';

interface EventRegistrationHeroProps {
  event: SailentEvent;
  /** The programme's area; an event without a programme shows none. */
  categoryName?: string | null;
  isRegistrationPage?: boolean;
}

export function EventRegistrationHero({ event }: EventRegistrationHeroProps) {
  const when = eventWhen(event);
  const venue = event.venueName || event.address || 'Venue to be confirmed';
  const locationSub = event.city || 'India';

  return (
    /*
      THE STORY PAGE'S HEADER (owner, 2026-12-08: "now the event page event
      name in event detail page should be same design like stories detail
      page"): the photograph first, across the page (inside the margins on a
      phone too, wider from 1024px), 24px under the site header (32px from
      1024px, as the story page; the title was 24/32/40px down); then the
      event's name centred under it — the section title (`SectionTitle`:
      Poppins 600, the title ink, the marigold stroke under the last word) at
      `text-h2`, 24px on a phone to 30px, at most 48rem wide — still the page's
      h1 (`#event-title`); then the date, the time and the place centred under
      it at every width (on a phone one centred block, the icons in line, not
      the campaign page's corners); then
      a hairline across the page, and the rest of the page under it. THE THIRD
      EXCEPTION to `AGENTS.md` §11 item 63 (every detail page opening with its
      title above the photograph, owner, 2026-12-06), after the programme and
      story pages: the campaign and blog pages keep theirs.

      Since 2026-12-06: no "Home › Events" trail (none is shown anywhere on the
      website since 2026-11-29), no violet second half to the title, no grey
      band, framed photo, glow, "Sailent Event" pill or facts card. In the
      site's page container, as every detail page, and so is the rest of the
      event page.
    */
    <section aria-labelledby="event-title" className="w-full pt-6 lg:pt-8">
      <div className="container-page @container">
        <DetailPhoto
          media={event.cover}
          wide
          sizes="(max-width: 1280px) 100vw, 1216px"
          // Nothing above it: the section's own top padding is the gap.
          className="mt-0"
        />

        <SectionTitle
          as="h1"
          id="event-title"
          className="text-h2 wrap-break-word mx-auto mt-8 max-w-[48rem] text-center lg:mt-10"
        >
          {event.title}
        </SectionTitle>

        <DetailFacts
          data-event-facts=""
          // Centred under the name at every width. On a phone (below 640px),
          // where three facts cannot share a row, they are one centred block,
          // one under another with their icons in line (centred rows of their
          // own zigzagged); from 640px one centred row, a fact that does not
          // fit taking a second centred row. The last fact drops the padding
          // before a rule that is not there, so the row is exactly centred
          // from 1280px.
          className="max-md:justify-center max-sm:mx-auto max-sm:w-fit max-sm:flex-col max-sm:items-start md:justify-center xl:[&>li:last-child]:pr-0"
        >
          <DetailFact icon={Calendar} value={when.date} label={when.day} />
          <DetailFact icon={Clock} value={when.time} label={when.timeNote} />
          <DetailFact icon={MapPin} value={venue} label={locationSub} />
        </DetailFacts>

        <div
          aria-hidden="true"
          data-event-rule=""
          className="border-border mt-8 border-t lg:mt-10"
        />
      </div>
    </section>
  );
}
