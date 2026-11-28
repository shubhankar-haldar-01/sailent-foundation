import { describe, expect, it } from 'vitest';

import type { VerifyPassResponse } from '../actions';
import type { AdminEventRegistration } from '../api';
import { admittedEntries, catchUpVerification, mergeRegistrationChanges } from '../gate';

function booking(overrides: Partial<AdminEventRegistration>): AdminEventRegistration {
  return {
    id: 'a1a1a1a1-0000-4000-8000-000000000001',
    fullName: 'Asha One',
    email: 'asha@example.test',
    phone: '9876543210',
    attendeeCount: 1,
    functionName: null,
    attendees: [],
    status: 'registered',
    registeredAt: '2026-11-01T04:30:00.000Z',
    attendedAt: null,
    cancellationReason: null,
    ...overrides,
  };
}

/** The gate desk's Admitted list: everyone in, newest first. */
describe('admittedEntries', () => {
  it('lists each admitted person of a group, newest first, and leaves out who is not in', () => {
    const group = booking({
      attendeeCount: 3,
      functionName: 'Dance',
      status: 'attended',
      attendedAt: '2026-12-01T04:31:00.000Z',
      attendees: [
        {
          fullName: 'Asha One',
          passNumber: 'SF-EVT-A1A1A1A1-1',
          checkedInAt: '2026-12-01T04:31:00.000Z',
        },
        { fullName: 'Bina Two', passNumber: 'SF-EVT-A1A1A1A1-2', checkedInAt: null },
        {
          fullName: 'Chitra Three',
          passNumber: 'SF-EVT-A1A1A1A1-3',
          checkedInAt: '2026-12-01T04:40:00.000Z',
        },
      ],
    });

    expect(admittedEntries([group]).map((entry) => [entry.name, entry.passNumber])).toEqual([
      ['Chitra Three', 'SF-EVT-A1A1A1A1-3'],
      ['Asha One', 'SF-EVT-A1A1A1A1-1'],
    ]);
    expect(admittedEntries([group])[0]).toMatchObject({ functionName: 'Dance' });
  });

  it('counts a booking marked attended before passes were stamped, at its attended time', () => {
    const older = booking({ status: 'attended', attendedAt: '2026-11-30T10:00:00.000Z' });
    expect(admittedEntries([older])).toEqual([
      expect.objectContaining({ name: 'Asha One', admittedAt: '2026-11-30T10:00:00.000Z' }),
    ]);
  });

  it('leaves out cancelled bookings and people not yet in', () => {
    const cancelled = booking({ status: 'cancelled', attendedAt: '2026-11-30T10:00:00.000Z' });
    const waiting = booking({ id: 'b2b2b2b2-0000-4000-8000-000000000002' });
    expect(admittedEntries([cancelled, waiting])).toEqual([]);
  });
});

/** Other gates' changes reaching this desk (2026-11-27). */
describe('mergeRegistrationChanges', () => {
  const asha = booking({ updatedAt: '2026-12-01T04:00:00.000Z' });
  const ravi = booking({
    id: 'b2b2b2b2-0000-4000-8000-000000000002',
    fullName: 'Ravi Two',
    updatedAt: '2026-12-01T04:00:00.000Z',
  });

  it('replaces a changed booking with the server copy and keeps the others as they were', () => {
    const admittedElsewhere = {
      ...ravi,
      status: 'attended' as const,
      attendedAt: '2026-12-01T04:05:00.000Z',
      attendees: [
        {
          fullName: 'Ravi Two',
          passNumber: 'SF-EVT-B2B2B2B2',
          checkedInAt: '2026-12-01T04:05:00.000Z',
        },
      ],
      updatedAt: '2026-12-01T04:05:00.000Z',
    };
    const merged = mergeRegistrationChanges([asha, ravi], [admittedElsewhere]);
    expect(merged).toHaveLength(2);
    expect(merged[0]).toBe(asha);
    expect(merged[1]).toBe(admittedElsewhere);
    expect(admittedEntries(merged).map((entry) => entry.name)).toEqual(['Ravi Two']);
  });

  it('adds a booking made after the page loaded, in name order', () => {
    const late = booking({
      id: 'c3c3c3c3-0000-4000-8000-000000000003',
      fullName: 'Bhavna Late',
      updatedAt: '2026-12-01T04:06:00.000Z',
    });
    expect(mergeRegistrationChanges([asha, ravi], [late]).map((guest) => guest.fullName)).toEqual([
      'Asha One',
      'Bhavna Late',
      'Ravi Two',
    ]);
  });

  it('takes a cancellation like any other change, and removes nobody', () => {
    const cancelled = {
      ...asha,
      status: 'cancelled' as const,
      updatedAt: '2026-12-01T04:07:00.000Z',
    };
    const merged = mergeRegistrationChanges([asha, ravi], [cancelled]);
    expect(merged.map((guest) => [guest.fullName, guest.status])).toEqual([
      ['Asha One', 'cancelled'],
      ['Ravi Two', 'registered'],
    ]);
  });

  it('returns the same list when nothing is newer (the overlap re-sends unchanged rows)', () => {
    const current = [asha, ravi];
    expect(mergeRegistrationChanges(current, [{ ...asha }, { ...ravi }])).toBe(current);
    expect(mergeRegistrationChanges(current, [])).toBe(current);
  });
});

/** The lookup on screen follows the other gates. */
describe('catchUpVerification', () => {
  const PASS = 'SF-EVT-A1A1A1A1';

  function lookup(overrides: Partial<VerifyPassResponse> = {}): VerifyPassResponse {
    return {
      valid: true,
      status: 'valid',
      matchedBy: 'pass',
      message: 'Valid pass.',
      registration: {
        id: 'a1a1a1a1-0000-4000-8000-000000000001',
        eventId: 'e0e0e0e0-0000-4000-8000-000000000000',
        fullName: 'Asha One',
        email: 'asha@example.test',
        phone: '9876543210',
        attendeeCount: 1,
        functionName: null,
        status: 'registered',
        registeredAt: '2026-11-01T04:30:00.000Z',
        attendedAt: null,
        isPaid: false,
        paidAmount: null,
        matchedAttendee: {
          fullName: 'Asha One',
          passNumber: PASS,
          checkedInAt: null,
          admitted: false,
        },
        allAttendees: [
          { fullName: 'Asha One', passNumber: PASS, checkedInAt: null, admitted: false },
        ],
      },
      ...overrides,
    };
  }

  it('turns a "ready to admit" card to "already admitted" when another gate let them in', () => {
    const elsewhere = booking({
      status: 'attended',
      attendedAt: '2026-12-01T10:35:00.000Z',
      attendees: [
        { fullName: 'Asha One', passNumber: PASS, checkedInAt: '2026-12-01T10:35:00.000Z' },
      ],
    });
    const next = catchUpVerification(lookup(), [elsewhere]);
    expect(next).toMatchObject({ valid: false, status: 'already_attended' });
    // 10:35 UTC is 4:05 pm in India — the API's own wording.
    expect(next?.message).toBe('Asha One was already admitted at 4:05 pm IST.');
    expect(next?.registration?.matchedAttendee).toMatchObject({ admitted: true });
  });

  it('refuses a card whose booking was cancelled meanwhile', () => {
    const next = catchUpVerification(lookup(), [booking({ status: 'cancelled' })]);
    expect(next).toMatchObject({
      valid: false,
      status: 'cancelled',
      message: 'This registration was cancelled. Entry denied.',
    });
  });

  it('leaves the card alone when the change is about someone else, or already shown', () => {
    const shown = lookup();
    const someoneElse = booking({
      id: 'b2b2b2b2-0000-4000-8000-000000000002',
      status: 'cancelled',
    });
    expect(catchUpVerification(shown, [someoneElse])).toBe(shown);
    expect(catchUpVerification(shown, [booking({})])).toBe(shown);
    expect(catchUpVerification(null, [booking({ status: 'cancelled' })])).toBeNull();
  });

  it('marks one person of a group as in, and the whole card only when everyone is', () => {
    const passes = [
      { fullName: 'Asha One', passNumber: `${PASS}-1`, checkedInAt: null, admitted: false },
      { fullName: 'Bina Two', passNumber: `${PASS}-2`, checkedInAt: null, admitted: false },
    ];
    const group = lookup({
      registration: {
        ...lookup().registration!,
        attendeeCount: 2,
        matchedAttendee: null,
        allAttendees: passes,
      },
    });
    const one = booking({
      attendeeCount: 2,
      status: 'attended',
      attendedAt: '2026-12-01T10:35:00.000Z',
      attendees: [
        { fullName: 'Asha One', passNumber: `${PASS}-1`, checkedInAt: '2026-12-01T10:35:00.000Z' },
        { fullName: 'Bina Two', passNumber: `${PASS}-2`, checkedInAt: null },
      ],
    });
    const afterOne = catchUpVerification(group, [one]);
    expect(afterOne?.status).toBe('valid');
    expect(afterOne?.registration?.allAttendees?.map((pass) => pass.admitted)).toEqual([
      true,
      false,
    ]);

    const both = booking({
      ...one,
      attendees: [
        { fullName: 'Asha One', passNumber: `${PASS}-1`, checkedInAt: '2026-12-01T10:35:00.000Z' },
        { fullName: 'Bina Two', passNumber: `${PASS}-2`, checkedInAt: '2026-12-01T10:36:00.000Z' },
      ],
    });
    const afterBoth = catchUpVerification(afterOne, [both]);
    expect(afterBoth).toMatchObject({
      status: 'already_attended',
      message: 'Everyone on this booking has already been admitted.',
    });
  });
});
