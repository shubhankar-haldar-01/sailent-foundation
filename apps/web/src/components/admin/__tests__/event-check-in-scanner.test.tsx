import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { VerifyPassResponse } from '@/lib/admin/actions';
import type { AdminEvent } from '@/lib/admin/api';

/*
  The older check-in screen (Admin → Events → an event → Check-in) under the
  gate's admission window (owner, 2026-11-28): its badge follows the window,
  a "SCANNING CLOSED" lookup offers no admission, and nothing is admitted.
*/

const { verifyEventPassAction, checkInEventAttendeeAction } = vi.hoisted(() => ({
  verifyEventPassAction: vi.fn(),
  checkInEventAttendeeAction: vi.fn(),
}));
vi.mock('@/lib/admin/actions', () => ({ verifyEventPassAction, checkInEventAttendeeAction }));

// No camera in jsdom: the scanner starts and simply never reads a code.
vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class {
    isScanning = false;
    start() {
      return Promise.resolve();
    }
    stop() {
      return Promise.resolve();
    }
  },
}));

import { EventCheckInScanner } from '../event-check-in-scanner';

const HOUR = 60 * 60_000;

function eventStarting(inMs: number): AdminEvent {
  return {
    id: 'f0f0f0f0-0000-4000-8000-000000000001',
    title: 'Health camp',
    status: 'published',
    registrationStatus: 'open',
    startDate: new Date(Date.now() + inMs).toISOString(),
    endDate: null,
    venueName: 'Ward 12 Hall',
    registeredCount: 1,
  } as unknown as AdminEvent;
}

const PASS = 'SF-EVT-E355F430';

function closedLookup(): VerifyPassResponse {
  const pass = { fullName: 'Kavya Nair', passNumber: PASS, checkedInAt: null, admitted: false };
  return {
    valid: false,
    status: 'gate_closed',
    matchedBy: 'pass',
    message: 'Scanning opens on 9 December at 8:00 am IST, two hours before the start.',
    registration: {
      id: 'e355f430-1b2c-4d5e-8f90-123456789abc',
      eventId: 'f0f0f0f0-0000-4000-8000-000000000001',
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
      matchedAttendee: pass,
      allAttendees: [pass],
    },
  };
}

async function lookUp(code: string) {
  const input = screen.getByPlaceholderText('Enter pass code, attendee name, or phone...');
  fireEvent.change(input, { target: { value: code } });
  await act(async () => {
    fireEvent.submit(input.closest('form')!);
  });
}

beforeEach(() => {
  verifyEventPassAction.mockReset();
  checkInEventAttendeeAction.mockReset();
});

describe('EventCheckInScanner — the admission window', () => {
  it('says admission is active while the gate is open', async () => {
    render(<EventCheckInScanner event={eventStarting(HOUR)} />);
    expect(await screen.findByText('Gate admission active')).toBeInTheDocument();
    expect(screen.queryByTestId('gate-window-notice')).not.toBeInTheDocument();
  });

  it('says scanning is closed, and why, while the gate is shut', async () => {
    render(<EventCheckInScanner event={eventStarting(7 * 24 * HOUR)} />);
    expect(await screen.findByText('Scanning closed')).toBeInTheDocument();
    expect(screen.queryByText('Gate admission active')).not.toBeInTheDocument();
    expect(screen.getByTestId('gate-window-notice')).toHaveTextContent(/^Scanning opens on /);
  });

  it('shows a "SCANNING CLOSED" lookup with its reason, and offers no admission', async () => {
    verifyEventPassAction.mockResolvedValue({ ok: true, data: closedLookup() });
    render(<EventCheckInScanner event={eventStarting(HOUR)} />);

    await lookUp(PASS);
    expect(await screen.findByText('SCANNING CLOSED')).toBeInTheDocument();
    expect(
      screen.getByText('Scanning opens on 9 December at 8:00 am IST, two hours before the start.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /ADMIT & CHECK IN ATTENDEE/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Admit$/ })).not.toBeInTheDocument();
    expect(checkInEventAttendeeAction).not.toHaveBeenCalled();
  });
});
