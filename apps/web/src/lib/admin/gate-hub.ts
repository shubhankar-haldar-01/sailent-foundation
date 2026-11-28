import type { AdminEvent } from './api';

/**
 * The gate hub's numbers (owner, 2026-11-27).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHAT THE CARDS COUNT, AND WHY.
 *
 *   • EVENTS ACTIVE — events the gate can be working today: published, not
 *     cancelled or completed, and not over before today began in India
 *     (the owner chose "today and upcoming"). Past events move to "Earlier
 *     events"; they used to be counted as "live for gate check-in".
 *
 *   • PEOPLE BOOKED — places really held (`seatsHeld`, from the booking rows),
 *     on those events only. People, because a booking holds up to four.
 *
 *   • ADMITTED — people admitted at the gate (`admitted`, the API's twin of
 *     `isPassAdmitted`), on those events only. It used to read a field the
 *     list never sent, so it said 0 whatever was scanned.
 * ══════════════════════════════════════════════════════════════════════════
 */

/** India has one offset and no daylight saving. */
const IST_OFFSET_MS = 330 * 60_000;

/** 00:00 today in India, as an instant. */
export function startOfTodayInIndia(now: Date): Date {
  const shifted = new Date(now.getTime() + IST_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - IST_OFFSET_MS);
}

/** Can the gate be working this event today or later? */
export function isLiveForGate(event: AdminEvent, now: Date): boolean {
  if (event.status !== 'published') return false;
  if (event.registrationStatus === 'cancelled' || event.registrationStatus === 'completed') {
    return false;
  }
  // An event still running today counts, as well as one that starts today or later.
  const lastMoment = new Date(event.endDate ?? event.startDate);
  return lastMoment.getTime() >= startOfTodayInIndia(now).getTime();
}

/** Is the event running at some moment of today, in India? (The card's "Today" badge.) */
export function isOnToday(event: AdminEvent, now: Date): boolean {
  const dayStart = startOfTodayInIndia(now).getTime();
  const dayEnd = dayStart + 86_400_000;
  const start = new Date(event.startDate).getTime();
  const end = new Date(event.endDate ?? event.startDate).getTime();
  return start < dayEnd && end >= dayStart;
}

export interface GateHubSummary {
  /** Today's and upcoming events, soonest first. */
  live: AdminEvent[];
  /** Everything else (past, cancelled, completed), most recent first. */
  earlier: AdminEvent[];
  /** People holding places on the live events. */
  booked: number;
  /** People admitted on the live events. */
  admitted: number;
}

/** People booked on an event: the rows' own count, the cached counter only as a fallback. */
export function peopleBooked(event: AdminEvent): number {
  return event.seatsHeld ?? event.registeredCount ?? 0;
}

/** People admitted on an event. */
export function peopleAdmitted(event: AdminEvent): number {
  return event.admitted ?? event.counts?.admitted ?? 0;
}

export function gateHubSummary(events: AdminEvent[], now: Date): GateHubSummary {
  const live = events
    .filter((event) => isLiveForGate(event, now))
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  const liveIds = new Set(live.map((event) => event.id));
  const earlier = events
    .filter((event) => !liveIds.has(event.id))
    .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

  return {
    live,
    earlier,
    booked: live.reduce((sum, event) => sum + peopleBooked(event), 0),
    admitted: live.reduce((sum, event) => sum + peopleAdmitted(event), 0),
  };
}
