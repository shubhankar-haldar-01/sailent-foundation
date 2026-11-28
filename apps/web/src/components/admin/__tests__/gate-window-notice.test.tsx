import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AdminEvent } from '@/lib/admin/api';

import { GateWindowNotice } from '../gate-window-notice';

// 1 December 2026, 9:00 am in India.
const NOW = new Date('2026-12-01T03:30:00.000Z');

function event(overrides: Partial<AdminEvent>): AdminEvent {
  return {
    id: 'e1',
    title: 'Health camp',
    status: 'published',
    registrationStatus: 'open',
    startDate: '2026-12-01T04:30:00.000Z',
    endDate: null,
    ...overrides,
  } as AdminEvent;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

const notice = () => screen.queryByTestId('gate-window-notice');

describe('GateWindowNotice — the admission window, said before anyone scans', () => {
  it('says nothing while the gate is open', async () => {
    render(<GateWindowNotice event={event({})} />);
    await act(async () => {});
    expect(notice()).toBeNull();
  });

  it('says when scanning opens, and clears itself when it does', async () => {
    // Starts at 3:30 pm IST: the gate opens at 1:30 pm.
    render(<GateWindowNotice event={event({ startDate: '2026-12-01T10:00:00.000Z' })} />);
    await act(async () => {});
    expect(notice()).toHaveTextContent(
      /^Scanning opens at 1:30 pm IST, two hours before the start\.$/i,
    );
    expect(notice()).toHaveAttribute('data-reason', 'not_yet');

    await act(async () => {
      vi.advanceTimersByTime(4.5 * 60 * 60_000);
    });
    expect(notice()).toBeNull();
    // Said to a screen reader too, from a live region that was there all along.
    expect(screen.getByText('Scanning is now open.')).toBeInTheDocument();
  });

  it('shows a cancelled event in red, as an alert', async () => {
    render(<GateWindowNotice event={event({ registrationStatus: 'cancelled' })} />);
    await act(async () => {});
    expect(notice()).toHaveAttribute('data-reason', 'cancelled');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This event has been cancelled. Entry denied.',
    );
  });

  it('says scanning has closed once the event day is over', async () => {
    render(<GateWindowNotice event={event({ startDate: '2026-11-29T04:30:00.000Z' })} />);
    await act(async () => {});
    expect(notice()).toHaveTextContent('Scanning has closed: this event ended on 29 November.');
  });

  it('says so for a completed event, even on the day', async () => {
    render(<GateWindowNotice event={event({ registrationStatus: 'completed' })} />);
    await act(async () => {});
    expect(notice()).toHaveTextContent(
      'This event has been marked completed, so the gate has closed.',
    );
  });

  it('is not in the server’s render: no clock there, so nothing differs at hydration', () => {
    expect(
      renderToString(<GateWindowNotice event={event({ startDate: '2026-12-09T04:30:00.000Z' })} />),
    ).toBe('');
  });
});
