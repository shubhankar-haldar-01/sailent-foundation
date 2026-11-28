'use client';

import * as React from 'react';

import type { AdminEventRegistration } from '@/lib/admin/api';

import { useVisiblePoll } from './use-visible-poll';

/** How often a scanner catches up with the other gates (owner, 2026-11-27: every 5 seconds). */
export const GATE_SCANNER_REFRESH_MS = 5_000;

/**
 * Each catch-up asks again from this long before the previous answer's time.
 *
 * A booking's `updated_at` is stamped while its change is being written; a
 * change still uncommitted when the list was read commits a moment later
 * carrying an EARLIER time than that read. Asking with an overlap picks it up
 * on the next round. Reading a booking twice costs nothing (merged by id).
 */
export const CATCH_UP_OVERLAP_MS = 15_000;

/** A runaway guard only: 50 pages of 100 is far beyond any event's changes in five seconds. */
const MAX_PAGES = 50;

export interface CatchUpChanges {
  items: AdminEventRegistration[];
  /** The server's time, taken just BEFORE it read the list. */
  asOf: string;
}

export type FetchChanges = (
  eventId: string,
  since: string | null,
  signal: AbortSignal,
) => Promise<CatchUpChanges>;

/** A refusal that asking again will not fix: signed out, no access, no such event. */
export class CatchUpStopped extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'CatchUpStopped';
  }
}

const STOPPED_MESSAGES: Record<number, string> = {
  401: 'Your session has ended. Sign in again to keep this list up to date.',
  403: 'You cannot read this guest list, so it is not kept up to date.',
  404: 'This event no longer exists.',
};

/**
 * The bookings changed since `since` (all of them when `since` is null).
 *
 * A plain GET through the BFF proxy (`/api/bff`, which attaches the staff
 * token on the server), NOT a server action: the browser runs a page's server
 * actions one at a time, so a background read built as one would hold up the
 * next check-in at the gate behind it.
 */
export const fetchRegistrationChanges: FetchChanges = async (eventId, since, signal) => {
  const items: AdminEventRegistration[] = [];
  let asOf: string | undefined;

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const params = new URLSearchParams({ status: 'all', limit: '100', page: String(page) });
    if (since) params.set('updatedSince', since);

    const response = await fetch(
      `/api/bff/admin/events/${encodeURIComponent(eventId)}/registrations?${params}`,
      { cache: 'no-store', signal },
    );
    const payload = (await response.json().catch(() => null)) as {
      success?: boolean;
      data?: {
        asOf?: string;
        items?: AdminEventRegistration[];
        pagination?: { hasNext?: boolean };
      };
      error?: { message?: string };
    } | null;

    if (!response.ok || !payload?.success || !payload.data) {
      const stopped = STOPPED_MESSAGES[response.status];
      if (stopped) throw new CatchUpStopped(stopped, response.status);
      throw new Error(payload?.error?.message ?? 'Could not refresh the guest list.');
    }

    // The FIRST page's time: every later page was read after it, so starting
    // the next catch-up there can miss nothing.
    asOf ??= payload.data.asOf;
    items.push(...(payload.data.items ?? []));
    if (!payload.data.pagination?.hasNext) break;
  }

  if (!asOf) throw new Error('The guest list came back without the time it was read.');
  return { items, asOf };
};

export type CatchUpStatus = 'live' | 'retrying' | 'stopped';

export interface CatchUpState {
  status: CatchUpStatus;
  /** When this desk last had the other gates' changes. */
  updatedAt: Date | null;
  message: string | null;
}

/**
 * Keeps a gate desk's guest list current with the OTHER gates (2026-11-27).
 *
 * Every five seconds it asks only for bookings changed since its last answer,
 * and hands them to `onChanges`. The schedule is `useVisiblePoll`'s: visible
 * tab only (at once when it comes back), never two reads at a time, slower
 * while offline or refused, and stopped for good on a refusal that repeating
 * cannot fix.
 *
 * `localWrites` counts this desk's own check-ins. An answer that was under way
 * while this desk admitted someone may predate that admission, so it is
 * dropped and the same window asked again — the desk never shows an admitted
 * person as still waiting.
 *
 * `initialAsOf` is read ONCE. The page can render again while the desk is
 * open (with a newer read time); moving the cursor to it would skip changes
 * the desk never fetched.
 */
export function useGateCatchUp({
  eventId,
  initialAsOf,
  localWrites,
  onChanges,
  intervalMs = GATE_SCANNER_REFRESH_MS,
  fetchChanges = fetchRegistrationChanges,
}: {
  eventId: string;
  /** When the page's own list was read; null when it could not be — then the first round loads everything. */
  initialAsOf: string | null;
  localWrites: React.RefObject<number>;
  onChanges: (changes: AdminEventRegistration[]) => void;
  intervalMs?: number;
  fetchChanges?: FetchChanges;
}): CatchUpState {
  /*
    No time on the server's render. The clock is formatted by the browser's
    own locale data, and Safari writes "PM" where Node writes "pm": a time in
    the first render is a hydration mismatch, and React's recovery re-renders
    the desk — wiping a pass number typed in the first moment (found by the
    e2e run on WebKit, 2026-11-27). The page's own read time is shown once
    the desk is running, below.
  */
  const [state, setState] = React.useState<CatchUpState>({
    status: 'live',
    updatedAt: null,
    message: null,
  });
  const [firstAsOf] = React.useState(initialAsOf);
  const cursor = React.useRef(firstAsOf);

  const onChangesRef = React.useRef(onChanges);
  React.useEffect(() => {
    onChangesRef.current = onChanges;
  }, [onChanges]);

  React.useEffect(() => {
    if (!firstAsOf) return;
    const readAt = new Date(firstAsOf);
    setState((previous) => (previous.updatedAt ? previous : { ...previous, updatedAt: readAt }));
  }, [firstAsOf]);

  useVisiblePoll(
    async (signal) => {
      const writesAtStart = localWrites.current;
      const since = cursor.current
        ? new Date(new Date(cursor.current).getTime() - CATCH_UP_OVERLAP_MS).toISOString()
        : null;
      try {
        const result = await fetchChanges(eventId, since, signal);
        if (localWrites.current !== writesAtStart) return 'ok'; // the same window, next round
        cursor.current = result.asOf;
        if (result.items.length > 0) onChangesRef.current(result.items);
        setState({ status: 'live', updatedAt: new Date(), message: null });
        return 'ok';
      } catch (error) {
        if (signal.aborted) return 'stop';
        if (error instanceof CatchUpStopped) {
          setState((previous) => ({ ...previous, status: 'stopped', message: error.message }));
          return 'stop';
        }
        setState((previous) => ({
          ...previous,
          status: 'retrying',
          message: error instanceof Error ? error.message : null,
        }));
        return 'retry';
      }
    },
    // Nothing loaded with the page: load it all at once rather than in five seconds.
    { intervalMs, immediately: !firstAsOf },
  );

  return state;
}
