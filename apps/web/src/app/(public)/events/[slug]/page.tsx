import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { EventRegistrationFlow } from '@/components/events/event-registration-flow';
import { EventRegistrationHero } from '@/components/events/event-registration-hero';
import { EventSummaryCard } from '@/components/events/event-summary-card';
import { cardAction, eventDescriptionLine } from '@/components/events/events-query';
import { currentDonor } from '@/lib/auth/donor-session';
import { getEvent } from '@/lib/content';
import { getOrganisation } from '@/lib/content/organisation';
import { donorFetch, type DonorProfile } from '@/lib/donor/api';
import { buildMetadata, canonicalUrl } from '@/lib/seo/metadata';
import { jsonLd } from '@/lib/seo/structured-data';
import { cn } from '@sailent/ui';
import { SectionHeading } from '@/components/sections/section-heading';
import { SECTION_LEAD_SIZE } from '@/components/sections/section-title';

interface MyRegistration {
  id: string;
  status: 'registered' | 'confirmed' | 'attended' | 'no_show' | 'cancelled' | 'waitlisted';
  attendeeCount: number;
  meetingUrl: string | null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event) return buildMetadata({ title: 'Event not found', path: '/events', noIndex: true });
  return buildMetadata({
    title: event.title,
    description: eventDescriptionLine(event),
    path: `/events/${event.slug}`,
  });
}

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();

  const [organisation, donor] = await Promise.all([getOrganisation(), currentDonor()]);

  // No programme on events (owner, 2026-11-28; `AGENTS.md` §11 item 33): the
  // hero and the summary card show no category, for any event.
  // The shared rule, as the card on /events and the API apply it.
  const action = cardAction(event);

  // Load donor profile & registration if signed in
  let profile: DonorProfile | null = null;
  let myReg: MyRegistration | null = null;

  if (donor) {
    try {
      profile = await donorFetch<DonorProfile>('me');
    } catch {
      profile = null;
    }

    if (event.id) {
      try {
        myReg = await donorFetch<MyRegistration>(`events/${event.id}/registration`);
      } catch {
        myReg = null;
      }
    }
  }

  const isRegistered = myReg !== null && myReg.status !== 'cancelled';
  const seatsLeft =
    event.capacity === null ? null : Math.max(0, event.capacity - event.registeredCount);

  // The organisation's own contact details, and nothing in their place.
  const supportEmail = organisation.email;
  const supportPhone = organisation.phoneDisplay;
  const supportPhoneHref = organisation.phoneHref ? `tel:${organisation.phoneHref}` : null;

  const initialProfile = profile
    ? {
        fullName: [profile.firstName, profile.lastName].filter(Boolean).join(' ') || undefined,
        email: profile.email || undefined,
        phone: profile.phone || undefined,
      }
    : null;

  /**
   * Event structured data. `eventAttendanceMode` and `location` reflect what is
   * actually true; no `offers` block is emitted because attendance is free.
   */
  const eventSchema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: eventDescriptionLine(event),
    startDate: event.startsAt,
    ...(event.endsAt ? { endDate: event.endsAt } : {}),
    eventStatus: `https://schema.org/Event${event.status === 'cancelled' ? 'Cancelled' : 'Scheduled'}`,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: event.venueName ?? 'Venue to be confirmed',
      address: event.address ?? event.city ?? 'India',
    },
    organizer: { '@type': 'NGO', name: 'Sailent Foundation' },
  };

  return (
    <div className="bg-background print:bg-surface relative flex min-h-screen flex-col overflow-hidden print:m-0 print:min-h-0 print:overflow-visible print:p-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(eventSchema)} />

      {/* 1. Event Hero Section matching exact design */}
      <div className="print:hidden">
        <EventRegistrationHero event={event} />
      </div>

      {/* 2. Main Two-Column Layout */}
      <div className="container-page flex-1 py-8 lg:py-10 print:m-0 print:w-full print:max-w-none print:p-0">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10 print:m-0 print:block print:w-full print:p-0">
          {/* Left Column (Width ~ 7 cols): what the event is, then registration */}
          <div className="lg:col-span-7 xl:col-span-7 print:m-0 print:block print:w-full print:max-w-none print:p-0">
            {/*
              ABOUT THIS EVENT (2026-12-06, "kindly fix the event details page"):
              the event's own description, which the admin form requires and the
              page had never shown — with no summary any more, the page carried
              no words about the event at all. Left out when there is none; not
              printed (a printed page is the pass).
            */}
            {event.description.length > 0 ? (
              <section aria-labelledby="about-event-heading" className="mb-8 print:hidden">
                <SectionHeading id="about-event-heading" title="About this event" />
                <div
                  className={cn(
                    SECTION_LEAD_SIZE,
                    'text-muted-foreground mt-3 space-y-4 text-pretty leading-relaxed',
                  )}
                >
                  {event.description.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ) : null}

            <EventRegistrationFlow
              eventId={event.id || ''}
              slug={event.slug}
              eventTitle={event.title}
              startsAt={event.startsAt}
              endsAt={event.endsAt}
              venueName={event.venueName}
              city={event.city}
              isPaid={event.isPaid}
              feeAmount={event.feeAmount}
              isRegistered={isRegistered}
              isSignedIn={Boolean(donor)}
              availability={action.kind}
              registrationDeadline={event.registrationDeadline ?? null}
              signInHref={`/sign-in?next=/events/${event.slug}`}
              initialProfile={initialProfile}
              supportEmail={supportEmail}
              supportPhone={supportPhone}
              functions={event.functions}
            />
          </div>

          {/* Right Column (Width ~ 5 cols): Event Summary Card */}
          <div className="lg:sticky lg:top-24 lg:col-span-5 xl:col-span-5 print:hidden">
            <EventSummaryCard
              event={event}
              supportEmail={supportEmail}
              supportPhone={supportPhone}
              supportPhoneHref={supportPhoneHref}
              seatsLeft={seatsLeft}
              availability={action.kind}
              shareUrl={canonicalUrl(`/events/${event.slug}`)}
              // The header above shows the photo, title, date, time and place.
              compact
            />
          </div>
        </div>
      </div>
    </div>
  );
}
