'use client';

import * as React from 'react';

import { Banner, type BannerTone } from '@sailent/ui';
import { gateWindow, type GateWindow } from '@sailent/validation';
import type { AdminEvent } from '@/lib/admin/api';

/**
 * The time, from the browser, refreshed every `everyMs` — or null until the
 * page is running. Null first, because a time in the server's render would be
 * the server's clock and the server's locale (Safari prints "PM" where Node
 * prints "pm"): a hydration mismatch that re-renders the whole desk.
 */
export function useClientNow(everyMs = 30_000): Date | null {
  const [now, setNow] = React.useState<Date | null>(null);
  React.useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}

/** The gate's admission window for `event` (owner, 2026-11-28), or null until the page is running. */
export function eventGateWindow(event: AdminEvent, now: Date | null): GateWindow | null {
  if (!now) return null;
  return gateWindow(
    {
      status: event.status,
      lifecycle: event.registrationStatus,
      startDate: event.startDate,
      endDate: event.endDate,
    },
    now,
  );
}

type ClosedReason = Exclude<GateWindow, { open: true }>['reason'];

/**
 * The house Banner's tone per reason: red for a cancelled event — as the
 * desk's EVENT CANCELLED verdict and the event card show it — and amber for a
 * gate that is shut for now, or for good, by the calendar.
 */
const TONE: Record<ClosedReason, BannerTone> = {
  cancelled: 'error',
  not_published: 'warning',
  completed: 'warning',
  not_yet: 'warning',
  over: 'warning',
};

/**
 * Says, before anyone scans, that the gate is not admitting — and when it
 * will (owner, 2026-11-28: from two hours before the start until the end of
 * the day the event ends, India time). The same words the API answers a scan
 * with, in the house Banner (`docs/ui-feedback.md`: a condition that lasts).
 * Nothing while the gate is open; it clears by itself when it opens, and a
 * screen reader hears "Scanning is now open." — one live region stays mounted
 * for that, because a region that appears with its text, or disappears, is
 * not reliably announced.
 */
export function GateWindowNotice({ event, className }: { event: AdminEvent; className?: string }) {
  const now = useClientNow();
  const gate = eventGateWindow(event, now);
  const open = gate?.open ?? null;

  const wasClosed = React.useRef(false);
  const [justOpened, setJustOpened] = React.useState(false);
  React.useEffect(() => {
    if (open === false) {
      wasClosed.current = true;
      setJustOpened(false);
    } else if (open === true && wasClosed.current) {
      wasClosed.current = false;
      setJustOpened(true);
    }
  }, [open]);

  if (!gate) return null;
  return (
    <>
      <p role="status" className="sr-only">
        {justOpened ? 'Scanning is now open.' : ''}
      </p>
      {!gate.open ? (
        <div data-testid="gate-window-notice" data-reason={gate.reason} className={className}>
          <Banner tone={TONE[gate.reason]} title={gate.message} />
        </div>
      ) : null}
    </>
  );
}
