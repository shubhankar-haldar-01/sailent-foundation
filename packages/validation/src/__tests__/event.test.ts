import { describe, expect, it } from 'vitest';

import {
  ATTENDANCE_OUTCOMES,
  EVENT_LIFECYCLE_TRANSITIONS,
  EVENT_PUBLISH_TRANSITIONS,
  canTransitionEventLifecycle,
  canTransitionEventPublish,
  gateWindow,
  holdsSeat,
  isPassAdmitted,
  parsePassCode,
  passNumberFor,
  passQueryFromScan,
  passesOf,
  registrationAvailability,
  registrationClosesAt,
  type EventLifecycle,
} from '../domain/event.js';

const NOW = new Date('2026-09-21T10:00:00+05:30');
const IN_A_WEEK = new Date('2026-09-28T10:00:00+05:30');
const YESTERDAY = new Date('2026-09-20T10:00:00+05:30');

/** A published, open, uncapped event a week away. Each test spoils one thing. */
const OPEN = {
  status: 'published' as const,
  lifecycle: 'open' as const,
  startDate: IN_A_WEEK,
  registrationDeadline: null,
  capacity: null,
  registeredCount: 0,
};

describe('event lifecycle transitions', () => {
  it('lets an operator close and reopen registration', () => {
    expect(canTransitionEventLifecycle('open', 'closed')).toBe(true);
    expect(canTransitionEventLifecycle('closed', 'open')).toBe(true);
  });

  it('treats completed as terminal', () => {
    expect(EVENT_LIFECYCLE_TRANSITIONS.completed).toEqual([]);
    for (const target of ['open', 'closed', 'full', 'cancelled'] as EventLifecycle[]) {
      expect(canTransitionEventLifecycle('completed', target)).toBe(false);
    }
  });

  it('reinstates a cancelled event with registration SHUT, never open', () => {
    // Cancellation emails have gone out by this point. Reopening silently would
    // leave the people who got one holding a place they believe is void.
    expect(canTransitionEventLifecycle('cancelled', 'closed')).toBe(true);
    expect(canTransitionEventLifecycle('cancelled', 'open')).toBe(false);
  });

  it('allows cancellation from every live state', () => {
    for (const from of ['open', 'closed', 'full'] as EventLifecycle[]) {
      expect(canTransitionEventLifecycle(from, 'cancelled')).toBe(true);
    }
  });

  it('keeps publication a separate axis from the lifecycle', () => {
    expect(EVENT_PUBLISH_TRANSITIONS.published).toContain('draft');
    expect(canTransitionEventPublish('archived', 'published')).toBe(false);
    // An archived event comes back deliberately, as a draft, and is reviewed.
    expect(canTransitionEventPublish('archived', 'draft')).toBe(true);
  });
});

describe('registrationClosesAt', () => {
  it('is the explicit deadline when there is one', () => {
    expect(
      registrationClosesAt({ startDate: IN_A_WEEK, registrationDeadline: YESTERDAY }).getTime(),
    ).toBe(YESTERDAY.getTime());
  });

  it('is the start when there is not — registering for something under way is never meant', () => {
    expect(registrationClosesAt({ startDate: IN_A_WEEK }).getTime()).toBe(IN_A_WEEK.getTime());
  });
});

describe('registrationAvailability', () => {
  it('is open for a published, open, uncapped event', () => {
    const result = registrationAvailability(OPEN, NOW);
    expect(result.state).toBe('open');
    expect(result).toHaveProperty('seatsLeft', null);
  });

  it('reports seats left when there is a cap', () => {
    const result = registrationAvailability({ ...OPEN, capacity: 10, registeredCount: 4 }, NOW);
    expect(result).toEqual({ state: 'open', seatsLeft: 6 });
  });

  it('is full when the request wants more seats than remain', () => {
    const result = registrationAvailability(
      { ...OPEN, capacity: 10, registeredCount: 9, attendeeCount: 2 },
      NOW,
    );
    expect(result.state).toBe('full');
  });

  it('is full at exactly capacity', () => {
    expect(registrationAvailability({ ...OPEN, capacity: 3, registeredCount: 3 }, NOW).state).toBe(
      'full',
    );
  });

  it('tells somebody an event is cancelled before it tells them they are late', () => {
    // Order matters: "this event was cancelled" is the useful answer; "you
    // missed the deadline" for an event that is not happening is not.
    const result = registrationAvailability(
      { ...OPEN, lifecycle: 'cancelled', registrationDeadline: YESTERDAY },
      NOW,
    );
    expect(result.state).toBe('cancelled');
  });

  it('refuses after the deadline', () => {
    expect(registrationAvailability({ ...OPEN, registrationDeadline: YESTERDAY }, NOW).state).toBe(
      'deadline-passed',
    );
  });

  it('refuses once the event itself has started, with no deadline set', () => {
    expect(registrationAvailability({ ...OPEN, startDate: YESTERDAY }, NOW).state).toBe(
      'deadline-passed',
    );
  });

  it('refuses a draft or archived event without saying why in detail', () => {
    expect(registrationAvailability({ ...OPEN, status: 'draft' }, NOW).state).toBe('unpublished');
    expect(registrationAvailability({ ...OPEN, status: 'archived' }, NOW).state).toBe(
      'unpublished',
    );
  });

  it('refuses a completed event', () => {
    expect(registrationAvailability({ ...OPEN, lifecycle: 'completed' }, NOW).state).toBe(
      'completed',
    );
  });

  it('accepts ISO strings as well as Dates, because that is what an API payload carries', () => {
    const result = registrationAvailability(
      { ...OPEN, startDate: IN_A_WEEK.toISOString(), registrationDeadline: null },
      NOW,
    );
    expect(result.state).toBe('open');
  });
});

describe('seat accounting', () => {
  it('counts a no-show as still holding their seat', () => {
    // They took the place. Freeing it retroactively would change the capacity
    // arithmetic for an event that has already happened.
    expect(holdsSeat('no_show')).toBe(true);
    expect(holdsSeat('attended')).toBe(true);
    expect(holdsSeat('registered')).toBe(true);
    expect(holdsSeat('confirmed')).toBe(true);
  });

  it('does not count a cancellation or a waitlist entry', () => {
    expect(holdsSeat('cancelled')).toBe(false);
    expect(holdsSeat('waitlisted')).toBe(false);
  });

  it('offers exactly two attendance outcomes', () => {
    // Marking somebody `cancelled` from the attendance screen would replace
    // "this person came" with "this person withdrew".
    expect(ATTENDANCE_OUTCOMES).toEqual(['attended', 'no_show']);
  });
});

describe('entry passes', () => {
  const ID = 'e355f430-1b2c-4d5e-8f90-123456789abc';

  it('derives the pass number from the registration id', () => {
    expect(passNumberFor(ID)).toBe('SF-EVT-E355F430');
  });

  it('reads printed, lower-case, prefix-less and per-person pass numbers', () => {
    expect(parsePassCode('SF-EVT-E355F430')).toEqual({ baseHex: 'e355f430', index: null });
    expect(parsePassCode(' sf-evt-e355f430-2 ')).toEqual({ baseHex: 'e355f430', index: 2 });
    expect(parsePassCode('E355F430')).toEqual({ baseHex: 'e355f430', index: null });
  });

  it('refuses anything that is not a pass number', () => {
    // A name, a wildcard, a phone number, a pass "number zero", a truncated code.
    for (const text of ['Priya', '%%', '_', '\\', '9876543210', 'SF-EVT-E355F430-0', 'E355F4']) {
      expect(parsePassCode(text)).toBeNull();
    }
  });

  it('takes the pass out of a scanned link, and leaves other text alone', () => {
    expect(passQueryFromScan('https://example.org/pass?code=SF-EVT-E355F430-1')).toBe(
      'SF-EVT-E355F430-1',
    );
    expect(passQueryFromScan('https://example.org/about')).toBe('https://example.org/about');
    expect(passQueryFromScan('  SF-EVT-E355F430 ')).toBe('SF-EVT-E355F430');
  });

  it('gives a booking without stored passes its one pass under the booking number', () => {
    expect(passesOf({ id: ID, fullName: 'Asha', attendees: [] })).toEqual([
      { fullName: 'Asha', passNumber: 'SF-EVT-E355F430', checkedInAt: null },
    ]);
  });

  it('numbers a group pass that lost its number by its position', () => {
    const passes = passesOf({
      id: ID,
      fullName: 'Asha',
      attendees: [{ fullName: 'Asha' }, { fullName: 'Bina' }],
    });
    expect(passes.map((pass) => pass.passNumber)).toEqual([
      'SF-EVT-E355F430-1',
      'SF-EVT-E355F430-2',
    ]);
  });

  it('admits each person on a group booking separately', () => {
    const registration = {
      status: 'attended',
      attendees: [
        { fullName: 'Asha', checkedInAt: '2026-09-28T04:30:00.000Z' },
        { fullName: 'Bina', checkedInAt: null },
      ],
    };
    expect(isPassAdmitted(registration, registration.attendees[0]!)).toBe(true);
    expect(isPassAdmitted(registration, registration.attendees[1]!)).toBe(false);
  });

  it('reads attendance marked before passes were stamped as everyone having come', () => {
    const legacy = { status: 'attended', attendees: [{ fullName: 'Asha' }, { fullName: 'Bina' }] };
    expect(isPassAdmitted(legacy, legacy.attendees[1]!)).toBe(true);
    const pending = { status: 'registered', attendees: [{ fullName: 'Asha' }] };
    expect(isPassAdmitted(pending, pending.attendees[0]!)).toBe(false);
  });
});

/** The gate's admission window (owner, 2026-11-28). */
describe('gateWindow', () => {
  // An event at 10:00 am India time on 1 December 2026 (04:30 UTC), ending at 4:00 pm.
  const event = {
    status: 'published',
    lifecycle: 'open',
    startDate: '2026-12-01T04:30:00.000Z',
    endDate: '2026-12-01T10:30:00.000Z',
  };
  const at = (iso: string) => new Date(iso);

  it('opens two hours before the start, and not a minute earlier', () => {
    // 07:59 and 08:00 am IST.
    expect(gateWindow(event, at('2026-12-01T02:29:00.000Z')).open).toBe(false);
    expect(gateWindow(event, at('2026-12-01T02:30:00.000Z')).open).toBe(true);
  });

  it('says when it opens: the time on the same day, the date and time before', () => {
    const sameDay = gateWindow(event, at('2026-12-01T01:00:00.000Z')); // 6:30 am IST
    expect(sameDay).toMatchObject({ open: false, reason: 'not_yet' });
    expect(sameDay.open === false && sameDay.message).toMatch(
      /^Scanning opens at 8:00 [ap]m IST, two hours before the start\.$/i,
    );

    const dayBefore = gateWindow(event, at('2026-11-30T06:00:00.000Z'));
    expect(dayBefore.open === false && dayBefore.message).toMatch(
      /^Scanning opens on 1 December at 8:00 [ap]m IST, two hours before the start\.$/i,
    );
  });

  it('names the year when it is not this one: the same date a year away is not today', () => {
    // 5 December 2026, 9:00 am IST — and an event on 5 December 2027 at 10:00 am.
    const now = at('2026-12-05T03:30:00.000Z');
    const nextYear = gateWindow(
      { ...event, startDate: '2027-12-05T04:30:00.000Z', endDate: null },
      now,
    );
    expect(nextYear.open === false && nextYear.message).toMatch(
      /^Scanning opens on 5 December 2027 at 8:00 [ap]m IST, two hours before the start\.$/i,
    );

    const lastYear = gateWindow(
      { ...event, startDate: '2025-12-01T04:30:00.000Z', endDate: null },
      now,
    );
    expect(lastYear.open === false && lastYear.message).toBe(
      'Scanning has closed: this event ended on 1 December 2025.',
    );
  });

  it('stays open after the end time, until the end of that day in India', () => {
    // 11:59 pm IST on 1 December: open; 00:00 on 2 December: closed.
    expect(gateWindow(event, at('2026-12-01T18:29:00.000Z')).open).toBe(true);
    const next = gateWindow(event, at('2026-12-01T18:30:00.000Z'));
    expect(next).toMatchObject({ open: false, reason: 'over' });
    expect(next.open === false && next.message).toBe(
      'Scanning has closed: this event ended on 1 December.',
    );
  });

  it('keeps a multi-day event open through its last day', () => {
    const festival = { ...event, endDate: '2026-12-03T10:30:00.000Z' };
    expect(gateWindow(festival, at('2026-12-02T12:00:00.000Z')).open).toBe(true);
    expect(gateWindow(festival, at('2026-12-03T18:29:00.000Z')).open).toBe(true);
    expect(gateWindow(festival, at('2026-12-03T18:30:00.000Z')).open).toBe(false);
  });

  it('uses the start date when there is no end date', () => {
    const noEnd = { ...event, endDate: null };
    expect(gateWindow(noEnd, at('2026-12-01T18:29:00.000Z')).open).toBe(true);
    expect(gateWindow(noEnd, at('2026-12-01T18:30:00.000Z')).open).toBe(false);
  });

  it('never opens for a cancelled, completed or unpublished event', () => {
    const during = at('2026-12-01T05:00:00.000Z');
    expect(gateWindow({ ...event, lifecycle: 'cancelled' }, during)).toMatchObject({
      open: false,
      reason: 'cancelled',
      message: 'This event has been cancelled. Entry denied.',
    });
    expect(gateWindow({ ...event, lifecycle: 'completed' }, during)).toMatchObject({
      open: false,
      reason: 'completed',
    });
    expect(gateWindow({ ...event, status: 'draft' }, during)).toMatchObject({
      open: false,
      reason: 'not_published',
    });
    expect(gateWindow({ ...event, status: 'archived' }, during)).toMatchObject({ open: false });
  });

  it('still opens for a full or closed event: booking has stopped, the gate has not', () => {
    const during = at('2026-12-01T05:00:00.000Z');
    expect(gateWindow({ ...event, lifecycle: 'full' }, during).open).toBe(true);
    expect(gateWindow({ ...event, lifecycle: 'closed' }, during).open).toBe(true);
  });
});
