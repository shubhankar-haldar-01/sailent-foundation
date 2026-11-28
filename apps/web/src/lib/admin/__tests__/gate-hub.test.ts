import { describe, expect, it } from 'vitest';

import type { AdminEvent } from '../api';
import {
  gateHubSummary,
  isLiveForGate,
  isOnToday,
  peopleAdmitted,
  peopleBooked,
  startOfTodayInIndia,
} from '../gate-hub';

function event(overrides: Partial<AdminEvent>): AdminEvent {
  return {
    id: 'e0e0e0e0-0000-4000-8000-000000000000',
    title: 'Event',
    slug: 'event',
    summary: null,
    description: null,
    coverImage: null,
    startDate: '2026-12-01T04:30:00.000Z',
    endDate: null,
    timezone: 'Asia/Kolkata',
    venueName: null,
    location: null,
    address: null,
    city: null,
    state: null,
    isOnline: false,
    meetingUrl: null,
    capacity: null,
    registeredCount: 0,
    isPaid: false,
    feeAmount: null,
    registrationStatus: 'open',
    registrationDeadline: null,
    organizer: null,
    status: 'published',
    programId: null,
    campaignId: null,
    publishedAt: '2026-11-01T00:00:00.000Z',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

// 1 December 2026, 9:00 am in India.
const NOW = new Date('2026-12-01T03:30:00.000Z');

describe('startOfTodayInIndia', () => {
  it('is midnight in India, which is 18:30 the evening before in UTC', () => {
    expect(startOfTodayInIndia(NOW).toISOString()).toBe('2026-11-30T18:30:00.000Z');
  });

  it('has already moved to the next day at 00:10 in India, while UTC is still on the last', () => {
    // 00:10 on 2 December in India = 18:40 UTC on 1 December.
    const justAfterMidnight = new Date('2026-12-01T18:40:00.000Z');
    expect(startOfTodayInIndia(justAfterMidnight).toISOString()).toBe('2026-12-01T18:30:00.000Z');
  });
});

describe('isLiveForGate — today and upcoming (owner, 2026-11-27)', () => {
  it('counts an event later today, and one in the future', () => {
    expect(isLiveForGate(event({ startDate: '2026-12-01T12:30:00.000Z' }), NOW)).toBe(true);
    expect(isLiveForGate(event({ startDate: '2026-12-20T04:30:00.000Z' }), NOW)).toBe(true);
  });

  it('counts an event that began earlier today, even with no end time', () => {
    // 6:00 am in India today: already started, still today's event.
    expect(isLiveForGate(event({ startDate: '2026-12-01T00:30:00.000Z' }), NOW)).toBe(true);
  });

  it('counts a multi-day event still running today', () => {
    const festival = event({
      startDate: '2026-11-28T04:30:00.000Z',
      endDate: '2026-12-02T12:30:00.000Z',
    });
    expect(isLiveForGate(festival, NOW)).toBe(true);
  });

  it('does not count an event that ended before today began', () => {
    expect(isLiveForGate(event({ startDate: '2026-11-30T12:00:00.000Z' }), NOW)).toBe(false);
  });

  it('does not count cancelled, completed or unpublished events, whatever their date', () => {
    const future = { startDate: '2026-12-20T04:30:00.000Z' };
    expect(isLiveForGate(event({ ...future, registrationStatus: 'cancelled' }), NOW)).toBe(false);
    expect(isLiveForGate(event({ ...future, registrationStatus: 'completed' }), NOW)).toBe(false);
    expect(isLiveForGate(event({ ...future, status: 'draft' }), NOW)).toBe(false);
    expect(isLiveForGate(event({ ...future, status: 'archived' }), NOW)).toBe(false);
  });

  it('still counts a full or closed event: the gate works it even though booking has stopped', () => {
    expect(
      isLiveForGate(
        event({ startDate: '2026-12-01T12:30:00.000Z', registrationStatus: 'full' }),
        NOW,
      ),
    ).toBe(true);
    expect(
      isLiveForGate(
        event({ startDate: '2026-12-01T12:30:00.000Z', registrationStatus: 'closed' }),
        NOW,
      ),
    ).toBe(true);
  });
});

describe('isOnToday', () => {
  it('is true for an event running at some moment of today in India, and only then', () => {
    expect(isOnToday(event({ startDate: '2026-12-01T12:30:00.000Z' }), NOW)).toBe(true);
    expect(isOnToday(event({ startDate: '2026-12-02T04:30:00.000Z' }), NOW)).toBe(false);
    expect(isOnToday(event({ startDate: '2026-11-30T12:00:00.000Z' }), NOW)).toBe(false);
    expect(
      isOnToday(
        event({ startDate: '2026-11-28T04:30:00.000Z', endDate: '2026-12-02T12:30:00.000Z' }),
        NOW,
      ),
    ).toBe(true);
  });
});

describe('peopleBooked and peopleAdmitted', () => {
  it('counts people from the booking rows, falling back to the cached counter', () => {
    expect(peopleBooked(event({ seatsHeld: 7, registeredCount: 9 }))).toBe(7);
    expect(peopleBooked(event({ registeredCount: 9 }))).toBe(9);
  });

  it("reads the list's admitted, or the single-event counts, or nothing", () => {
    expect(peopleAdmitted(event({ admitted: 3 }))).toBe(3);
    expect(
      peopleAdmitted(
        event({
          counts: { seatsHeld: 4, registrations: 2, attended: 1, cancelled: 0, admitted: 3 },
        }),
      ),
    ).toBe(3);
    // `counts.attended` is BOOKINGS: never read as people.
    expect(
      peopleAdmitted(
        event({ counts: { seatsHeld: 4, registrations: 2, attended: 1, cancelled: 0 } }),
      ),
    ).toBe(0);
  });
});

describe('gateHubSummary', () => {
  const past = event({
    id: 'past',
    startDate: '2026-11-20T04:30:00.000Z',
    seatsHeld: 90,
    admitted: 80,
  });
  const today = event({
    id: 'today',
    startDate: '2026-12-01T12:30:00.000Z',
    seatsHeld: 12,
    admitted: 5,
  });
  const later = event({
    id: 'later',
    startDate: '2026-12-15T04:30:00.000Z',
    seatsHeld: 30,
    admitted: 0,
  });
  const cancelled = event({
    id: 'cancelled',
    startDate: '2026-12-10T04:30:00.000Z',
    registrationStatus: 'cancelled',
    seatsHeld: 4,
    admitted: 0,
  });

  it('counts only today and upcoming, in people, and lists the rest as earlier', () => {
    const summary = gateHubSummary([later, past, cancelled, today], NOW);
    expect(summary.live.map((e) => e.id)).toEqual(['today', 'later']);
    expect(summary.earlier.map((e) => e.id)).toEqual(['cancelled', 'past']);
    expect(summary.booked).toBe(42);
    expect(summary.admitted).toBe(5);
  });

  it('is all zeros with nothing live', () => {
    expect(gateHubSummary([past], NOW)).toMatchObject({ live: [], booked: 0, admitted: 0 });
    expect(gateHubSummary([], NOW)).toEqual({ live: [], earlier: [], booked: 0, admitted: 0 });
  });
});
