import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AdminEvent } from '@/lib/admin/api';

import {
  GATE_HUB_REFRESH_MS,
  GateHubLive,
  GateHubStopped,
  type FetchGateHub,
  type GateHubData,
} from '../gate-hub-live';

// 1 December 2026, 9:00 am in India.
const RENDERED_AT = '2026-12-01T03:30:00.000Z';

function event(overrides: Partial<AdminEvent>): AdminEvent {
  return {
    id: 'e1',
    title: 'Health camp',
    slug: 'health-camp',
    summary: null,
    description: null,
    coverImage: null,
    startDate: '2026-12-01T12:30:00.000Z',
    endDate: null,
    timezone: 'Asia/Kolkata',
    venueName: 'Ward 12 Hall',
    location: null,
    address: null,
    city: 'Pune',
    state: null,
    isOnline: false,
    meetingUrl: null,
    capacity: null,
    registeredCount: 4,
    isPaid: false,
    feeAmount: null,
    registrationStatus: 'open',
    registrationDeadline: null,
    organizer: null,
    status: 'published',
    programId: null,
    campaignId: null,
    publishedAt: RENDERED_AT,
    createdAt: RENDERED_AT,
    updatedAt: RENDERED_AT,
    seatsHeld: 4,
    admitted: 1,
    ...overrides,
  };
}

const withAdmitted = (admitted: number): GateHubData => ({
  events: [event({ admitted })],
  truncated: false,
});

let visibility: DocumentVisibilityState = 'visible';

beforeEach(() => {
  /*
    The clock pinned to the fixture's day. The hub re-sorts by the browser's
    clock after every read, so with the real clock this 1 December 2026 event
    became an "earlier event" from 2 December and these tests failed (found by
    the review, 2026-11-28).
  */
  vi.useFakeTimers({ now: new Date(RENDERED_AT) });
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibility,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const admittedMetric = () => screen.getByTestId('gate-people-admitted');
const status = () => screen.getByTestId('gate-refresh-status');

describe('GateHubLive — the gate hub keeps its numbers current (every 10 seconds)', () => {
  it('is every 10 seconds, as the owner chose', () => {
    expect(GATE_HUB_REFRESH_MS).toBe(10_000);
  });

  it('shows the numbers it was rendered with, then re-reads them every 10 seconds', async () => {
    const fetchEvents = vi.fn<FetchGateHub>().mockResolvedValue(withAdmitted(3));
    render(
      <GateHubLive
        initial={withAdmitted(1)}
        renderedAt={RENDERED_AT}
        canManage
        fetchEvents={fetchEvents}
      />,
    );
    expect(admittedMetric()).toHaveTextContent('1');
    expect(screen.getByTestId('gate-event-admitted')).toHaveTextContent('1 / 4 (25%)');

    await advance(9_999);
    expect(fetchEvents).not.toHaveBeenCalled();
    await advance(1);
    expect(fetchEvents).toHaveBeenCalledTimes(1);
    expect(admittedMetric()).toHaveTextContent('3');
    expect(screen.getByTestId('gate-event-admitted')).toHaveTextContent('3 / 4 (75%)');
    expect(status()).toHaveTextContent(/Updated .* · refreshes every 10 seconds/);
  });

  it('keeps the last numbers when a refresh fails, says it is reconnecting, and recovers', async () => {
    const fetchEvents = vi
      .fn<FetchGateHub>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue(withAdmitted(2));
    render(
      <GateHubLive
        initial={withAdmitted(1)}
        renderedAt={RENDERED_AT}
        canManage
        fetchEvents={fetchEvents}
      />,
    );

    await advance(10_000);
    expect(admittedMetric()).toHaveTextContent('1'); // not 0, not blank
    expect(status()).toHaveAttribute('data-sync-status', 'retrying');
    expect(status()).toHaveTextContent(/Reconnecting…/);

    await advance(20_000); // backed off: 20 seconds after one failure
    expect(fetchEvents).toHaveBeenCalledTimes(2);
    expect(admittedMetric()).toHaveTextContent('2');
    expect(status()).toHaveAttribute('data-sync-status', 'live');
  });

  it('says it could not load — never 0 / 0 / 0 — when the first read failed, and loads at once', async () => {
    const fetchEvents = vi.fn<FetchGateHub>().mockResolvedValue(withAdmitted(1));
    render(
      <GateHubLive initial={null} renderedAt={RENDERED_AT} canManage fetchEvents={fetchEvents} />,
    );
    expect(screen.getByText('Could not load the events')).toBeInTheDocument();
    expect(admittedMetric()).toHaveTextContent('—');
    expect(screen.getByTestId('gate-people-booked')).toHaveTextContent('—');

    await advance(0);
    expect(fetchEvents).toHaveBeenCalledTimes(1);
    expect(admittedMetric()).toHaveTextContent('1');
    expect(screen.queryByText('Could not load the events')).not.toBeInTheDocument();
  });

  it('stops, and says why, when the session has ended', async () => {
    const fetchEvents = vi
      .fn<FetchGateHub>()
      .mockRejectedValue(new GateHubStopped('Your session has ended.'));
    render(
      <GateHubLive
        initial={withAdmitted(1)}
        renderedAt={RENDERED_AT}
        canManage
        fetchEvents={fetchEvents}
      />,
    );
    await advance(10_000);
    expect(status()).toHaveTextContent('Your session has ended.');
    await advance(120_000);
    expect(fetchEvents).toHaveBeenCalledTimes(1);
    expect(admittedMetric()).toHaveTextContent('1');
  });

  it('does nothing while the tab is hidden, and refreshes at once when it comes back', async () => {
    const fetchEvents = vi.fn<FetchGateHub>().mockResolvedValue(withAdmitted(2));
    render(
      <GateHubLive
        initial={withAdmitted(1)}
        renderedAt={RENDERED_AT}
        canManage
        fetchEvents={fetchEvents}
      />,
    );
    visibility = 'hidden';
    await advance(60_000);
    expect(fetchEvents).not.toHaveBeenCalled();

    visibility = 'visible';
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await advance(0);
    expect(fetchEvents).toHaveBeenCalledTimes(1);
  });

  it("says on an upcoming event's card when scanning opens", async () => {
    const data: GateHubData = {
      events: [
        // Today, 6:00 pm IST: the gate opens at 4:00 pm.
        event({ id: 'later-today', startDate: '2026-12-01T12:30:00.000Z' }),
        // Today, 10:00 am IST: the gate is already open.
        event({ id: 'now', title: 'Food camp', startDate: '2026-12-01T04:30:00.000Z' }),
      ],
      truncated: false,
    };
    render(<GateHubLive initial={data} renderedAt={RENDERED_AT} canManage={false} />);
    await advance(0);
    const notices = screen.getAllByTestId('gate-event-window');
    expect(notices).toHaveLength(1);
    expect(notices[0]).toHaveTextContent(
      /^Scanning opens at 4:00 pm IST, two hours before the start\.$/i,
    );
  });

  it('moves an event to "Earlier events" by itself once its day is over', async () => {
    const fetchEvents = vi.fn<FetchGateHub>().mockResolvedValue(withAdmitted(1));
    render(
      <GateHubLive
        initial={withAdmitted(1)}
        renderedAt={RENDERED_AT}
        canManage
        fetchEvents={fetchEvents}
      />,
    );
    expect(screen.getAllByTestId('gate-event-card')).toHaveLength(1);

    // To 00:00 on 2 December in India, then one more read.
    vi.setSystemTime(new Date('2026-12-01T18:30:00.000Z'));
    await advance(10_000);
    expect(screen.queryAllByTestId('gate-event-card')).toHaveLength(0);
    expect(screen.getAllByTestId('gate-earlier-event')).toHaveLength(1);
  });

  it('offers "Create event" only to someone who can create one', () => {
    const none: GateHubData = { events: [], truncated: false };
    const { rerender } = render(
      <GateHubLive initial={none} renderedAt={RENDERED_AT} canManage={false} />,
    );
    expect(screen.getByText('No events today or upcoming')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Create event' })).not.toBeInTheDocument();
    rerender(<GateHubLive initial={none} renderedAt={RENDERED_AT} canManage />);
    expect(screen.getByRole('link', { name: 'Create event' })).toBeInTheDocument();
  });
});
