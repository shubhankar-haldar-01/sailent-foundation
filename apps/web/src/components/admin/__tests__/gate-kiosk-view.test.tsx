import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GateKioskView } from '../gate-kiosk-view';
import { NO_CONNECTION_ADMIT, NO_CONNECTION_LOOKUP } from '@/lib/admin/gate';
import { checkInEventAttendeeAction, verifyEventPassAction } from '@/lib/admin/actions';
import type { VerifyPassResponse } from '@/lib/admin/actions';
import type { AdminEvent, AdminEventRegistration } from '@/lib/admin/api';

vi.mock('@/lib/admin/actions', () => ({
  verifyEventPassAction: vi.fn(),
  checkInEventAttendeeAction: vi.fn(),
}));

// No camera in jsdom: the scanner starts and simply never reads a code.
const scanner = vi.hoisted(() => ({ start: vi.fn(), stop: vi.fn() }));
vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    isScanning = false;
    start = scanner.start;
    stop = scanner.stop;
  },
}));

const verifyMock = vi.mocked(verifyEventPassAction);
const checkInMock = vi.mocked(checkInEventAttendeeAction);

/*
  A published, open event starting within the hour, so the gate's admission
  window (owner, 2026-11-28) is open whenever these tests run. (It was a fixed
  date with no status, so every test showed a "not published" notice.)
*/
const EVENT = {
  id: 'f0f0f0f0-0000-4000-8000-000000000001',
  title: 'Health camp',
  status: 'published',
  registrationStatus: 'open',
  startDate: new Date(Date.now() + 60 * 60_000).toISOString(),
  endDate: new Date(Date.now() + 5 * 60 * 60_000).toISOString(),
  venueName: 'Ward 12 Hall',
  registeredCount: 3,
} as unknown as AdminEvent;

const REGISTRATION_ID = 'e355f430-1b2c-4d5e-8f90-123456789abc';

function found(matchedBy: 'pass' | 'search'): VerifyPassResponse {
  const pass = {
    fullName: 'Kavya Nair',
    passNumber: 'SF-EVT-E355F430',
    checkedInAt: null,
    admitted: false,
  };
  return {
    valid: true,
    status: 'valid',
    matchedBy,
    message: 'Found.',
    registration: {
      id: REGISTRATION_ID,
      eventId: EVENT.id,
      fullName: 'Kavya Nair',
      email: 'kavya@example.test',
      phone: '9876543210',
      attendeeCount: 1,
      functionName: null,
      status: 'registered',
      registeredAt: '2026-11-01T04:30:00.000Z',
      attendedAt: null,
      isPaid: false,
      paidAmount: null,
      basePassId: 'SF-EVT-E355F430',
      matchedAttendee: pass,
      allAttendees: [pass],
    },
  };
}

async function lookUp(text: string) {
  fireEvent.change(screen.getByPlaceholderText(/Pass ID/i), { target: { value: text } });
  await act(async () => {
    fireEvent.submit(screen.getByPlaceholderText(/Pass ID/i).closest('form')!);
  });
}

function turnOnAutoAdmit() {
  fireEvent.click(screen.getByTitle(/Auto-Admit instantly admits/i));
}

describe('GateKioskView', () => {
  beforeEach(() => {
    scanner.start.mockReset().mockResolvedValue(undefined);
    scanner.stop.mockReset().mockResolvedValue(undefined);
    verifyMock.mockReset();
    checkInMock.mockReset();
    checkInMock.mockResolvedValue({
      ok: true,
      data: {
        success: true,
        message: 'Checked in: Kavya Nair',
        alreadyAttended: false,
        attendedAt: '2026-12-01T04:35:00.000Z',
        passNumber: 'SF-EVT-E355F430',
        attendeeName: 'Kavya Nair',
        admittedCount: 1,
        totalPasses: 1,
      },
    });
  });

  it('auto-admits an exact pass match', async () => {
    verifyMock.mockResolvedValue({ ok: true, data: found('pass') });
    render(<GateKioskView event={EVENT} />);

    turnOnAutoAdmit();
    await lookUp('SF-EVT-E355F430');

    await waitFor(() =>
      expect(checkInMock).toHaveBeenCalledWith(EVENT.id, REGISTRATION_ID, 'SF-EVT-E355F430'),
    );
  });

  it('never auto-admits someone found by name, even with Auto-Admit on', async () => {
    verifyMock.mockResolvedValue({ ok: true, data: found('search') });
    render(<GateKioskView event={EVENT} />);

    turnOnAutoAdmit();
    await lookUp('Kavya');

    expect(await screen.findByText(/FOUND BY NAME/i)).toBeInTheDocument();
    expect(checkInMock).not.toHaveBeenCalled();
  });

  it('lists every match instead of picking one, and looks up the chosen booking by id', async () => {
    verifyMock.mockResolvedValueOnce({
      ok: true,
      data: {
        valid: false,
        status: 'multiple_matches',
        matchedBy: 'search',
        message: '2 bookings match. Choose the right person.',
        candidates: [
          {
            registrationId: REGISTRATION_ID,
            fullName: 'Kavya Nair',
            passNumber: 'SF-EVT-E355F430',
            attendeeNames: ['Kavya Nair'],
            status: 'registered',
            totalPasses: 1,
            admittedCount: 0,
          },
          {
            registrationId: '9a9a9a9a-0000-4000-8000-000000000002',
            fullName: 'Kavya Raman',
            passNumber: 'SF-EVT-9A9A9A9A',
            attendeeNames: ['Kavya Raman'],
            status: 'registered',
            totalPasses: 1,
            admittedCount: 0,
          },
        ],
      },
    });
    verifyMock.mockResolvedValueOnce({ ok: true, data: found('pass') });
    render(<GateKioskView event={EVENT} />);

    turnOnAutoAdmit();
    await lookUp('Kavya');

    expect(await screen.findByText(/SEVERAL MATCHES/i)).toBeInTheDocument();
    expect(screen.getByText('Kavya Raman')).toBeInTheDocument();
    expect(checkInMock).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(screen.getByText('Kavya Nair').closest('button')!);
    });
    expect(verifyMock).toHaveBeenLastCalledWith(EVENT.id, REGISTRATION_ID);
    // Chosen by name, so shown for confirmation: Auto-Admit stays out of it.
    expect(await screen.findByText(/ADMIT ATTENDEE NOW/i)).toBeInTheDocument();
    expect(checkInMock).not.toHaveBeenCalled();
  });

  it('gives each person on a group booking their own Check In, and counts people', async () => {
    const group: AdminEventRegistration = {
      id: REGISTRATION_ID,
      fullName: 'Asha One',
      email: 'asha@example.test',
      phone: '9876543210',
      attendeeCount: 3,
      functionName: null,
      attendees: [
        {
          fullName: 'Asha One',
          passNumber: 'SF-EVT-E355F430-1',
          checkedInAt: '2026-12-01T04:31:00.000Z',
        },
        { fullName: 'Bina Two', passNumber: 'SF-EVT-E355F430-2', checkedInAt: null },
        { fullName: 'Chitra Three', passNumber: 'SF-EVT-E355F430-3', checkedInAt: null },
      ],
      status: 'attended',
      registeredAt: '2026-11-01T04:30:00.000Z',
      attendedAt: '2026-12-01T04:31:00.000Z',
      cancellationReason: null,
    };
    render(<GateKioskView event={EVENT} initialRegistrations={[group]} />);

    expect(screen.getByText('1 / 3 Admitted')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Guest List/i }));
    expect(screen.getAllByRole('button', { name: /Check In/i })).toHaveLength(2);
    expect(screen.getByText('Bina Two')).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: /Check In/i })[0]!);
    });
    expect(checkInMock).toHaveBeenCalledWith(EVENT.id, REGISTRATION_ID, 'SF-EVT-E355F430-2');
  });

  it('puts the camera area on screen before the camera starts (or no pass is ever read)', async () => {
    // html5-qrcode sizes its scan box from the area's on-screen size when the
    // video starts; an area that is still display:none measures 0×0 and the
    // scanner never starts reading.
    let classWhenStarted: string | null = null;
    scanner.start.mockImplementation(async () => {
      classWhenStarted = document.getElementById('kiosk-camera-viewport')!.className;
    });

    render(<GateKioskView event={EVENT} />);

    await waitFor(() => expect(scanner.start).toHaveBeenCalled());
    expect(classWhenStarted).not.toBeNull();
    const classes = String(classWhenStarted).split(/\s+/);
    expect(classes).not.toContain('hidden');
    expect(classes).toContain('block');
  });

  it('says why the camera did not start, instead of a generic line', async () => {
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true });
    scanner.start.mockRejectedValue(new DOMException('Permission denied', 'NotAllowedError'));

    render(<GateKioskView event={EVENT} />);

    expect(await screen.findByText(/Camera access was refused/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enable camera/i })).toBeInTheDocument();
  });

  describe('leaving the page', () => {
    type FakeScanner = { isScanning: boolean; busy?: boolean };

    it('does not crash when the camera is still stopping (Exit desk)', async () => {
      // Like html5-qrcode: a second stop while one is under way THROWS.
      scanner.start.mockImplementation(async function (this: FakeScanner) {
        this.isScanning = true;
      });
      scanner.stop.mockImplementation(function (this: FakeScanner) {
        if (this.busy) throw 'Cannot transition to a new state, already under transition';
        this.busy = true;
        return new Promise<void>((resolve) =>
          setTimeout(() => {
            this.isScanning = false;
            this.busy = false;
            resolve();
          }, 20),
        );
      });

      const { unmount } = render(<GateKioskView event={EVENT} />);
      expect(await screen.findByRole('button', { name: /Pause/i })).toBeInTheDocument();

      expect(() => unmount()).not.toThrow();
      expect(scanner.stop).toHaveBeenCalledTimes(1);
    });

    it('switches the camera off if the page was left while it was starting', async () => {
      let finishStart: () => void = () => {};
      scanner.start.mockImplementation(function (this: FakeScanner) {
        return new Promise<void>((resolve) => {
          finishStart = () => {
            this.isScanning = true;
            resolve();
          };
        });
      });
      scanner.stop.mockImplementation(async function (this: FakeScanner) {
        this.isScanning = false;
      });

      const { unmount } = render(<GateKioskView event={EVENT} />);
      await waitFor(() => expect(scanner.start).toHaveBeenCalled());
      unmount();
      await act(async () => {
        finishStart();
      });

      await waitFor(() => expect(scanner.stop).toHaveBeenCalled());
    });
  });

  describe('Auto-Admit and the Admitted list', () => {
    it('shows a pass it has just admitted as ADMITTED, not ALREADY ADMITTED', async () => {
      verifyMock.mockResolvedValue({ ok: true, data: found('pass') });
      render(<GateKioskView event={EVENT} />);

      turnOnAutoAdmit();
      await lookUp('SF-EVT-E355F430');

      expect(await screen.findByText('ADMITTED', { exact: true })).toBeInTheDocument();
      expect(screen.queryByText('ALREADY ADMITTED')).not.toBeInTheDocument();
    });

    it('still says ALREADY ADMITTED for someone let in before', async () => {
      const before = found('pass');
      before.status = 'already_attended';
      before.valid = false;
      before.registration!.matchedAttendee!.admitted = true;
      verifyMock.mockResolvedValue({ ok: true, data: before });
      render(<GateKioskView event={EVENT} />);

      turnOnAutoAdmit();
      await lookUp('SF-EVT-E355F430');

      expect(await screen.findByText('ALREADY ADMITTED')).toBeInTheDocument();
      expect(checkInMock).not.toHaveBeenCalled();
    });

    it('looks a pass held in front of the camera up once, and still takes a different one', async () => {
      verifyMock.mockResolvedValue({ ok: true, data: found('pass') });
      render(<GateKioskView event={EVENT} />);
      await waitFor(() => expect(scanner.start).toHaveBeenCalled());
      const onScan = scanner.start.mock.calls[0]![2] as (code: string) => Promise<void>;

      await act(async () => {
        await onScan('SF-EVT-E355F430');
      });
      // Past the 1.2s cooldown, the same pass is still being read.
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 1300));
      });
      await act(async () => {
        await onScan('SF-EVT-E355F430');
        await onScan('SF-EVT-E355F430');
      });
      expect(verifyMock).toHaveBeenCalledTimes(1);

      await act(async () => {
        await onScan('SF-EVT-9A9A9A9A');
      });
      expect(verifyMock).toHaveBeenCalledTimes(2);
      expect(verifyMock).toHaveBeenLastCalledWith(EVENT.id, 'SF-EVT-9A9A9A9A');
    });

    it('lists people admitted before the page was opened, matching the header count', () => {
      const group: AdminEventRegistration = {
        id: REGISTRATION_ID,
        fullName: 'Asha One',
        email: 'asha@example.test',
        phone: '9876543210',
        attendeeCount: 2,
        functionName: 'Dance',
        attendees: [
          {
            fullName: 'Asha One',
            passNumber: 'SF-EVT-E355F430-1',
            checkedInAt: '2026-12-01T04:31:00.000Z',
          },
          { fullName: 'Bina Two', passNumber: 'SF-EVT-E355F430-2', checkedInAt: null },
        ],
        status: 'attended',
        registeredAt: '2026-11-01T04:30:00.000Z',
        attendedAt: '2026-12-01T04:31:00.000Z',
        cancellationReason: null,
      };
      render(<GateKioskView event={EVENT} initialRegistrations={[group]} />);

      expect(screen.getByText('1 / 2 Admitted')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /^Admitted \(1\)/ }));
      expect(screen.getByText('1 Guests')).toBeInTheDocument();
      expect(screen.getByText('SF-EVT-E355F430-1')).toBeInTheDocument();
      expect(screen.queryByText('SF-EVT-E355F430-2')).not.toBeInTheDocument();
    });
  });
});

/*
  A request that never comes back (2026-11-27). The venue Wi-Fi drops, or the
  site is updated while the desk is open: the server action REJECTS. Before,
  the desk then stayed "busy" — the spinner on screen, the Admit button
  disabled, and the camera ignoring every later pass until the page was
  reloaded. Now it says nothing was decided, shows no one as admitted, and the
  next try works.
*/
describe('GateKioskView — a request that never comes back', () => {
  beforeEach(() => {
    scanner.start.mockReset().mockResolvedValue(undefined);
    scanner.stop.mockReset().mockResolvedValue(undefined);
    verifyMock.mockReset();
    checkInMock.mockReset();
  });

  it('says the pass was not checked, and the next lookup works', async () => {
    verifyMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({ ok: true, data: found('pass') });
    render(<GateKioskView event={EVENT} />);

    await lookUp('SF-EVT-E355F430');
    expect(await screen.findByText(NO_CONNECTION_LOOKUP)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'ADMIT ATTENDEE NOW' })).not.toBeInTheDocument();

    await lookUp('SF-EVT-E355F430');
    expect(await screen.findByRole('button', { name: 'ADMIT ATTENDEE NOW' })).toBeEnabled();
    expect(screen.queryByText(NO_CONNECTION_LOOKUP)).not.toBeInTheDocument();
  });

  it('says the person was NOT admitted, shows no one in, and the Admit button works again', async () => {
    verifyMock.mockResolvedValue({ ok: true, data: found('pass') });
    checkInMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce({
      ok: true,
      data: {
        success: true,
        message: 'Checked in: Kavya Nair',
        alreadyAttended: false,
        attendedAt: '2026-12-01T04:35:00.000Z',
        passNumber: 'SF-EVT-E355F430',
        attendeeName: 'Kavya Nair',
        admittedCount: 1,
        totalPasses: 1,
      },
    });
    render(<GateKioskView event={EVENT} />);

    await lookUp('SF-EVT-E355F430');
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'ADMIT ATTENDEE NOW' }));
    });

    // Seen, not only heard: under the lookup card, as an alert.
    expect(await screen.findByText(NO_CONNECTION_ADMIT)).toBeInTheDocument();
    expect(screen.getByText(NO_CONNECTION_ADMIT).closest('[role="alert"]')).not.toBeNull();
    expect(screen.queryByText('ADMITTED')).not.toBeInTheDocument();
    const again = screen.getByRole('button', { name: 'ADMIT ATTENDEE NOW' });
    expect(again).toBeEnabled();

    await act(async () => {
      fireEvent.click(again);
    });
    expect(await screen.findByText('ADMITTED')).toBeInTheDocument();
    expect(screen.queryByText(NO_CONNECTION_ADMIT)).not.toBeInTheDocument();
  });
});

/*
  The admission window (owner, 2026-11-28): outside it the API answers a
  lookup with `gate_closed` and its reason. The desk says "SCANNING CLOSED",
  shows the reason, and offers no Admit.
*/
describe('GateKioskView — outside the admission window', () => {
  beforeEach(() => {
    scanner.start.mockReset().mockResolvedValue(undefined);
    scanner.stop.mockReset().mockResolvedValue(undefined);
    verifyMock.mockReset();
    checkInMock.mockReset();
  });

  it('shows that scanning is closed, says why, and offers no Admit', async () => {
    verifyMock.mockResolvedValue({
      ok: true,
      data: {
        ...found('pass'),
        valid: false,
        status: 'gate_closed',
        message: 'Scanning opens on 9 December at 8:00 am IST, two hours before the start.',
      },
    });
    render(<GateKioskView event={EVENT} />);

    await lookUp('SF-EVT-E355F430');
    expect(await screen.findByText('SCANNING CLOSED')).toBeInTheDocument();
    expect(
      screen.getByText('Scanning opens on 9 December at 8:00 am IST, two hours before the start.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'ADMIT ATTENDEE NOW' })).not.toBeInTheDocument();
    expect(checkInMock).not.toHaveBeenCalled();
  });
});

/*
  One unit on the whole desk (owner, 2026-11-28): the guest list's filter
  chips count PEOPLE, as the header and the tabs do — they counted bookings,
  "All" with the cancelled ones.
*/
describe('GateKioskView — the guest list counts people', () => {
  beforeEach(() => {
    scanner.start.mockReset().mockResolvedValue(undefined);
    scanner.stop.mockReset().mockResolvedValue(undefined);
  });

  it('counts people on the filter chips, as the tabs do', () => {
    const base = {
      email: 'guest@example.test',
      phone: '9876543210',
      functionName: null,
      registeredAt: '2026-11-01T04:30:00.000Z',
      cancellationReason: null,
    };
    const guests: AdminEventRegistration[] = [
      {
        ...base,
        id: 'a0000000-0000-4000-8000-000000000001',
        fullName: 'Group Of Three',
        attendeeCount: 3,
        status: 'attended',
        attendedAt: '2026-12-01T04:35:00.000Z',
        attendees: [
          {
            fullName: 'One',
            passNumber: 'SF-EVT-A0000000-1',
            checkedInAt: '2026-12-01T04:35:00.000Z',
          },
          {
            fullName: 'Two',
            passNumber: 'SF-EVT-A0000000-2',
            checkedInAt: '2026-12-01T04:36:00.000Z',
          },
          { fullName: 'Three', passNumber: 'SF-EVT-A0000000-3', checkedInAt: null },
        ],
      },
      {
        ...base,
        id: 'b0000000-0000-4000-8000-000000000002',
        fullName: 'Single In',
        attendeeCount: 1,
        status: 'attended',
        attendedAt: '2026-12-01T04:40:00.000Z',
        attendees: [
          {
            fullName: 'Single In',
            passNumber: 'SF-EVT-B0000000',
            checkedInAt: '2026-12-01T04:40:00.000Z',
          },
        ],
      },
      {
        ...base,
        id: 'c0000000-0000-4000-8000-000000000003',
        fullName: 'Cancelled Two',
        attendeeCount: 2,
        status: 'cancelled',
        attendedAt: null,
        attendees: [
          { fullName: 'Cancelled Two', passNumber: 'SF-EVT-C0000000-1' },
          { fullName: 'Plus One', passNumber: 'SF-EVT-C0000000-2' },
        ],
      },
    ];
    render(<GateKioskView event={EVENT} initialRegistrations={guests} />);

    fireEvent.click(screen.getByRole('button', { name: /^Guest List \(4\)$/ }));
    // Four people hold places; three are in; one is still to come.
    expect(screen.getByRole('button', { name: 'All (4)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pending (1)' })).toBeInTheDocument();
    // Named apart from the "Admitted (3)" tab, and agreeing with it.
    expect(screen.getByRole('button', { name: 'Checked in (3)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Admitted (3)' })).toBeInTheDocument();

    // Every person the chip counts is on its list: the part-admitted group too.
    fireEvent.click(screen.getByRole('button', { name: 'Checked in (3)' }));
    expect(screen.getByText('Group Of Three')).toBeInTheDocument();
    expect(screen.getByText('Single In')).toBeInTheDocument();
    expect(screen.queryByText('Cancelled Two')).not.toBeInTheDocument();
  });
});

/*
  While the gate is shut (owner, 2026-11-28), nothing on the desk offers to
  admit anyone — the server would refuse — and the desk says why.
*/
describe('GateKioskView — while the gate is shut', () => {
  beforeEach(() => {
    scanner.start.mockReset().mockResolvedValue(undefined);
    scanner.stop.mockReset().mockResolvedValue(undefined);
    checkInMock.mockReset();
  });

  it('says when scanning opens, and offers no Check In on the guest list', async () => {
    const nextWeek = {
      ...EVENT,
      startDate: new Date(Date.now() + 7 * 24 * 60 * 60_000).toISOString(),
      endDate: null,
    } as unknown as AdminEvent;
    const guest: AdminEventRegistration = {
      id: 'd0000000-0000-4000-8000-000000000004',
      fullName: 'Early Bird',
      email: 'early@example.test',
      phone: '9876543210',
      attendeeCount: 1,
      functionName: null,
      attendees: [{ fullName: 'Early Bird', passNumber: 'SF-EVT-D0000000' }],
      status: 'registered',
      registeredAt: '2026-11-01T04:30:00.000Z',
      attendedAt: null,
      cancellationReason: null,
    };
    render(<GateKioskView event={nextWeek} initialRegistrations={[guest]} />);

    const notice = await screen.findByTestId('gate-window-notice');
    expect(notice).toHaveAttribute('data-reason', 'not_yet');
    expect(notice).toHaveTextContent(/^Scanning opens on .+ IST, two hours before the start\.$/i);

    fireEvent.click(screen.getByRole('button', { name: /^Guest List/ }));
    const checkIn = screen.getByRole('button', { name: /Check In/ });
    expect(checkIn).toBeDisabled();
    expect(checkIn).toHaveAttribute('title', expect.stringMatching(/^Scanning opens /));
    fireEvent.click(checkIn);
    expect(checkInMock).not.toHaveBeenCalled();
  });

  it('shows a failed check-in on the guest list itself, not only on the scanner', async () => {
    checkInMock.mockResolvedValue({
      ok: false,
      error: 'This event has been cancelled, so nobody can be admitted.',
    });
    const guest: AdminEventRegistration = {
      id: 'e0000000-0000-4000-8000-000000000005',
      fullName: 'On The List',
      email: 'list@example.test',
      phone: '9876543210',
      attendeeCount: 1,
      functionName: null,
      attendees: [{ fullName: 'On The List', passNumber: 'SF-EVT-E0000000' }],
      status: 'registered',
      registeredAt: '2026-11-01T04:30:00.000Z',
      attendedAt: null,
      cancellationReason: null,
    };
    render(<GateKioskView event={EVENT} initialRegistrations={[guest]} />);

    fireEvent.click(screen.getByRole('button', { name: /^Guest List/ }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Check In/ }));
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This event has been cancelled, so nobody can be admitted.',
    );
  });
});
