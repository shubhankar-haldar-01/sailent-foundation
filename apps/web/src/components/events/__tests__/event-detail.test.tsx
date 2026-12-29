import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EventSummaryCard } from '../event-summary-card';
import { eventWhen } from '../events-query';
import type { SailentEvent } from '@/lib/mock/types';

/*
  THE EVENT PAGE, FIXED (2026-12-06: "kindly fix the event details page").
  Its header (the campaign page's) shows the photo, the title, the date, the
  time and the place, so the side card leaves them out there; an event over
  two days says so instead of "10:00 am – 8:00 pm" over "34 hours".
*/

function event(overrides: Partial<SailentEvent> = {}): SailentEvent {
  return {
    slug: 'champaran-mahosutsav',
    title: 'Champaran Mahosutsav',
    summary: '',
    startsAt: '2026-11-29T04:30:00.000Z', // 10:00 IST
    endsAt: '2026-11-29T08:30:00.000Z', // 14:00 IST
    venueName: 'Gaur Plaza',
    city: 'Gautam Buddha Nagar',
    isOnline: false,
    capacity: null,
    registeredCount: 0,
    status: 'registration_open',
    lifecycle: 'open',
    registrationDeadline: null,
    cover: { seed: 'event-champaran', alt: 'Mountains at dusk' },
    description: ['What the festival is.'],
    schedule: [],
    ...overrides,
  } as SailentEvent;
}

describe('eventWhen', () => {
  it('reads a one-day event as its date and weekday, its times and their length', () => {
    expect(eventWhen(event())).toEqual({
      date: '29 Nov 2026',
      day: 'Sunday',
      time: '10:00 am – 2:00 pm',
      timeNote: '4 hours',
    });
  });

  it('reads an event over two days as the range, not a count of hours', () => {
    const when = eventWhen(event({ endsAt: '2026-11-30T14:30:00.000Z' })); // 20:00 IST next day
    expect(when.date).toMatch(/^29\s?–\s?30 Nov 2026$/);
    expect(when.day).toBe('Sun – Mon');
    expect(when.time).toBe('10:00 am – 8:00 pm');
    expect(when.timeNote).toBe('Start – end');
  });

  it('reads an event with no end as its start alone', () => {
    expect(eventWhen(event({ endsAt: null }))).toMatchObject({
      time: '10:00 am',
      timeNote: 'Time',
    });
  });
});

describe('EventSummaryCard', () => {
  const props = { shareUrl: 'https://example.org/events/champaran-mahosutsav' } as const;

  it('in full (the registration page) shows the photo, the title and when and where', () => {
    render(<EventSummaryCard event={event()} availability="register" {...props} />);
    expect(screen.getByRole('heading', { name: 'Champaran Mahosutsav' })).toBeInTheDocument();
    expect(screen.getByText(/Gaur Plaza/)).toBeInTheDocument();
    expect(screen.getByText('Registration open')).toBeInTheDocument();
  });

  it('compact (the event page) leaves out what the header shows, and keeps its own facts', () => {
    const { container } = render(
      <EventSummaryCard event={event()} availability="register" compact {...props} />,
    );
    expect(screen.queryByRole('heading', { name: 'Champaran Mahosutsav' })).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.queryByText(/Gaur Plaza/)).toBeNull();
    expect(screen.queryByText('DATE')).toBeNull();
    // Its own: the fee, and while open, the places left.
    expect(screen.getByText('Free entry')).toBeInTheDocument();
    expect(screen.getByText('Registration open')).toBeInTheDocument();
  });

  it('compact does not repeat a closed registration the registration column already states', () => {
    render(<EventSummaryCard event={event()} availability="closed" compact {...props} />);
    expect(screen.queryByText('Registration closed')).toBeNull();
  });

  /*
    On a phone "Need help?" and "Share this event" share a row (owner,
    2026-12-07: "in mobile view this should be in same row"): the share
    buttons sit beside the phone number. The rearrangement is visual only;
    a screen reader and the Tab key still go help, email, phone, then share.
  */
  it('keeps help before sharing in reading and tab order, however it is laid out', () => {
    render(
      <EventSummaryCard
        event={event()}
        availability="register"
        compact
        supportEmail="hello@example.org"
        supportPhone="88514 40681"
        supportPhoneHref="tel:+918851440681"
        {...props}
      />,
    );
    const order = screen
      .getAllByRole('link')
      .concat(screen.getAllByRole('button', { name: 'Copy link' }))
      .map((element) => element.getAttribute('aria-label') ?? element.textContent);
    expect(order).toEqual([
      'hello@example.org',
      '88514 40681',
      'Share on Facebook',
      'Share on WhatsApp',
      'Copy link',
    ]);
    const help = screen.getByText('Need help?');
    const share = screen.getByRole('heading', { name: 'Share this event' });
    expect(help.compareDocumentPosition(share) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
