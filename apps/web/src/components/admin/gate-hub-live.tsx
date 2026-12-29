'use client';

import * as React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, MapPin, Users, QrCode, ChevronRight, CheckCircle2, Clock } from 'lucide-react';

import { Button, formatDate } from '@sailent/ui';
import type { AdminEvent } from '@/lib/admin/api';
import { gateHubSummary, isOnToday, peopleAdmitted, peopleBooked } from '@/lib/admin/gate-hub';

import { eventGateWindow, useClientNow } from './gate-window-notice';
import { useOnline, useVisiblePoll } from './use-visible-poll';

/** How often the gate hub re-reads its numbers (owner, 2026-11-27: every 10 seconds). */
export const GATE_HUB_REFRESH_MS = 10_000;

/** What the hub shows: published events, newest first, as the API lists them. */
export interface GateHubData {
  events: AdminEvent[];
  /** More published events exist than the hub read (it reads the latest 100). */
  truncated: boolean;
}

export type FetchGateHub = (signal: AbortSignal) => Promise<GateHubData>;

/** A refusal that asking again will not fix: signed out, or no access. */
export class GateHubStopped extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GateHubStopped';
  }
}

const STOPPED_MESSAGES: Record<number, string> = {
  401: 'Your session has ended. Sign in again to keep these numbers up to date.',
  403: 'You cannot read the events list, so these numbers are not kept up to date.',
};

/**
 * The hub's numbers, read through the BFF proxy as JSON.
 *
 * NOT `router.refresh()` (2026-11-27). In Next 16 a refresh whose request
 * fails becomes a full-page load: on venue Wi-Fi that drops, the hub landed
 * on the browser's offline page and stayed there. A failed read here only
 * leaves the last numbers on screen, marked as such.
 */
export const fetchGateHubEvents: FetchGateHub = async (signal) => {
  const params = new URLSearchParams({ status: 'published', limit: '100', sort: '-startDate' });
  const response = await fetch(`/api/bff/admin/events?${params}`, { cache: 'no-store', signal });
  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: { items?: AdminEvent[]; pagination?: { total?: number } };
    error?: { message?: string };
  } | null;

  if (!response.ok || !payload?.success || !payload.data) {
    const stopped = STOPPED_MESSAGES[response.status];
    if (stopped) throw new GateHubStopped(stopped);
    throw new Error(payload?.error?.message ?? 'Could not refresh the gate numbers.');
  }
  const events = payload.data.items ?? [];
  return { events, truncated: (payload.data.pagination?.total ?? 0) > events.length };
};

const CLOCK = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'Asia/Kolkata',
});

type SyncStatus = 'live' | 'retrying' | 'stopped';

/**
 * The gate hub's live body: the numbers, the event cards and the earlier
 * events, re-read every 10 seconds while the tab is visible (`useVisiblePoll`).
 *
 * `initial` is what the server read for the first render — null when it could
 * not, and the hub then says so (never "0 / 0 / 0") and loads at once.
 * `renderedAt` is the server's clock for that render, so the first render
 * here sorts events into today and earlier exactly as the server did.
 */
export function GateHubLive({
  initial,
  renderedAt,
  canManage,
  intervalMs = GATE_HUB_REFRESH_MS,
  fetchEvents = fetchGateHubEvents,
}: {
  initial: GateHubData | null;
  renderedAt: string;
  canManage: boolean;
  intervalMs?: number;
  fetchEvents?: FetchGateHub;
}) {
  const [data, setData] = React.useState<GateHubData | null>(initial);
  const [now, setNow] = React.useState(() => new Date(renderedAt));
  const [sync, setSync] = React.useState<{
    status: SyncStatus;
    updatedAt: Date | null;
    message: string | null;
  }>({ status: initial ? 'live' : 'retrying', updatedAt: null, message: null });
  const online = useOnline();
  // The browser's clock, once running: for "Scanning opens at …" on the cards.
  const clientNow = useClientNow();

  // The time is not in the server's render (Safari prints "PM", Node "pm").
  const [hadInitial] = React.useState(Boolean(initial));
  React.useEffect(() => {
    if (!hadInitial) return;
    const readAt = new Date(renderedAt);
    setSync((previous) => (previous.updatedAt ? previous : { ...previous, updatedAt: readAt }));
  }, [hadInitial, renderedAt]);

  useVisiblePoll(
    async (signal) => {
      try {
        const next = await fetchEvents(signal);
        const readAt = new Date();
        setData(next);
        setNow(readAt);
        setSync({ status: 'live', updatedAt: readAt, message: null });
        return 'ok';
      } catch (error) {
        if (signal.aborted) return 'stop';
        if (error instanceof GateHubStopped) {
          setSync((previous) => ({ ...previous, status: 'stopped', message: error.message }));
          return 'stop';
        }
        setSync((previous) => ({ ...previous, status: 'retrying', message: null }));
        return 'retry';
      }
    },
    { intervalMs, immediately: !hadInitial },
  );

  const gateNotice = (evt: AdminEvent) => {
    const gate = eventGateWindow(evt, clientNow);
    if (!gate || gate.open) return null;
    return (
      <p
        data-testid="gate-event-window"
        className="text-2xs text-muted-foreground flex items-start gap-1.5"
      >
        <Clock className="mt-px size-3.5 shrink-0" aria-hidden="true" />
        {gate.message}
      </p>
    );
  };

  const summary = data ? gateHubSummary(data.events, now) : null;
  const live = summary?.live ?? [];
  const earlier = summary?.earlier ?? [];
  const booked = summary?.booked ?? 0;
  const admitted = summary?.admitted ?? 0;
  const events = data?.events ?? [];
  const truncated = data?.truncated ?? false;

  const syncStatus: SyncStatus | 'offline' =
    sync.status !== 'stopped' && !online ? 'offline' : sync.status;
  const seconds = Math.round(intervalMs / 1000);
  const stamp = sync.updatedAt ? CLOCK.format(sync.updatedAt) : null;
  const statusText =
    syncStatus === 'stopped'
      ? sync.message
      : syncStatus === 'offline'
        ? `Offline${stamp ? ` · showing the numbers from ${stamp}` : ''}`
        : syncStatus === 'retrying'
          ? `Reconnecting…${stamp ? ` · last updated ${stamp}` : ''}`
          : `${stamp ? `Updated ${stamp}` : 'Updating…'} · refreshes every ${seconds} seconds`;

  return (
    <>
      {/* Hero Section */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xs bg-accent text-primary rounded-full px-2.5 py-0.5 font-bold">
              EVENT ENTRANCE & ADMISSION
            </span>
          </div>
          <h1 className="text-foreground mt-2 text-2xl font-black tracking-tight sm:text-3xl">
            Gate pass scanner & check-in desk
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Select an event to open its high-speed QR pass camera scanner, instant search, and live
            guest list.
          </p>
        </div>
        {/* Other gates keep scanning: the numbers below re-read themselves. */}
        <p
          className="text-2xs text-muted-foreground tabular-nums"
          data-testid="gate-refresh-status"
          data-sync-status={syncStatus}
        >
          {statusText}
        </p>
      </div>

      {/* Live Metrics Ribbon — today's and upcoming events only, in people */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="shadow-xs border-border/90 bg-surface rounded-2xl border p-5">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs font-semibold">Events active</span>
            <span className="bg-accent text-primary flex size-8 items-center justify-center rounded-xl">
              <Calendar className="size-4" />
            </span>
          </div>
          <p
            className="text-foreground mt-2 text-2xl font-black tabular-nums"
            data-testid="gate-events-active"
          >
            {summary ? live.length : '—'}
          </p>
          <p className="text-2xs text-muted-foreground mt-0.5">Today and upcoming</p>
        </div>

        <div className="shadow-xs border-border/90 bg-surface rounded-2xl border p-5">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs font-semibold">People booked</span>
            <span className="bg-info-subtle text-info flex size-8 items-center justify-center rounded-xl">
              <Users className="size-4" />
            </span>
          </div>
          <p
            className="text-foreground mt-2 text-2xl font-black tabular-nums"
            data-testid="gate-people-booked"
          >
            {summary ? booked : '—'}
          </p>
          <p className="text-2xs text-muted-foreground mt-0.5">Places held on active events</p>
        </div>

        <div className="shadow-xs border-border/90 bg-surface rounded-2xl border p-5">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs font-semibold">Admitted</span>
            <span className="bg-success-subtle text-success flex size-8 items-center justify-center rounded-xl">
              <CheckCircle2 className="size-4" />
            </span>
          </div>
          <p
            className="text-success mt-2 text-2xl font-black tabular-nums"
            data-testid="gate-people-admitted"
          >
            {summary ? admitted : '—'}
          </p>
          <p className="text-2xs text-muted-foreground mt-0.5">People checked in at the entrance</p>
        </div>
      </div>

      {/* Event Cards Grid — the events the gate can be working */}
      {!summary ? (
        // Never zeros for a failure: the numbers are unknown, and the hub keeps asking.
        <div
          role="status"
          className="border-border-strong bg-surface text-muted-foreground flex flex-col items-center justify-center rounded-3xl border border-dashed p-12 text-center"
        >
          <Calendar className="text-muted-foreground mb-3 size-12" />
          <p className="text-foreground text-base font-bold">Could not load the events</p>
          <p className="text-muted-foreground mt-1 text-xs">
            Trying again by itself. Scanners already open keep working.
          </p>
        </div>
      ) : live.length === 0 ? (
        <div className="border-border-strong bg-surface text-muted-foreground flex flex-col items-center justify-center rounded-3xl border border-dashed p-12 text-center">
          <Calendar className="text-muted-foreground mb-3 size-12" />
          <p className="text-foreground text-base font-bold">No events today or upcoming</p>
          <p className="text-muted-foreground mt-1 text-xs">
            Publish an event in the admin dashboard to start accepting pass registrations and gate
            check-ins.
          </p>
          {canManage ? (
            <Button asChild variant="primary" size="sm" className="mt-4 font-bold">
              <Link href="/admin/events/new">Create event</Link>
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-2">
          {live.map((evt) => {
            const checkedIn = peopleAdmitted(evt);
            const total = peopleBooked(evt);
            const pending = Math.max(0, total - checkedIn);
            const percent = total > 0 ? Math.min(100, Math.round((checkedIn / total) * 100)) : 0;

            return (
              <div
                key={evt.id}
                data-testid="gate-event-card"
                className="shadow-xs border-border/90 bg-surface hover:border-primary/60 group relative flex flex-col justify-between overflow-hidden rounded-2xl border transition-all duration-200 hover:shadow-md"
              >
                <div>
                  {/* Event Banner / Cover */}
                  <div className="bg-muted relative h-44 w-full overflow-hidden">
                    {evt.coverImage ? (
                      <Image
                        src={evt.coverImage}
                        alt={evt.title}
                        fill
                        className="group-hover:scale-103 object-cover transition-transform duration-300"
                      />
                    ) : (
                      <div className="from-surface-inverse to-surface-inverse flex h-full w-full items-center justify-center bg-gradient-to-br text-white">
                        <Calendar className="text-muted-foreground size-12" />
                      </div>
                    )}
                    <div className="from-surface-inverse/80 via-surface-inverse/20 absolute inset-0 bg-gradient-to-t to-transparent" />

                    {/* Badges on cover */}
                    <div className="absolute left-3 top-3 flex items-center gap-1.5">
                      <span className="text-2xs backdrop-blur-xs bg-surface/95 text-foreground rounded-full px-2.5 py-1 font-black uppercase tracking-wider shadow-sm">
                        {evt.registrationStatus || 'OPEN'}
                      </span>
                      {isOnToday(evt, now) && (
                        <span className="text-2xs backdrop-blur-xs bg-success/95 flex items-center gap-1 rounded-full px-2.5 py-1 font-bold text-white shadow-sm">
                          <span className="bg-surface size-1.5 rounded-full" />
                          Today
                        </span>
                      )}
                    </div>

                    {/* Title on cover */}
                    <div className="absolute bottom-3 left-3 right-3">
                      <h3 className="text-xl font-black tracking-tight text-white drop-shadow-sm">
                        {evt.title}
                      </h3>
                    </div>
                  </div>

                  {/* Event Details */}
                  <div className="space-y-4 p-5">
                    <div className="text-muted-foreground grid grid-cols-2 gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Calendar className="text-primary size-4 shrink-0" />
                        <span className="text-foreground font-medium">
                          {formatDate(evt.startDate)}
                        </span>
                      </div>
                      {evt.venueName && (
                        <div className="flex items-center gap-2 truncate">
                          <MapPin className="text-primary size-4 shrink-0" />
                          <span className="text-foreground truncate font-medium">
                            {evt.venueName}
                            {evt.city ? `, ${evt.city}` : ''}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* The admission window (owner, 2026-11-28), on an upcoming event. */}
                    {gateNotice(evt)}

                    {/* Live Admission Progress Bar — people admitted of people booked */}
                    <div className="border-border bg-background/80 space-y-1.5 rounded-xl border p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-foreground font-semibold">Admitted guests</span>
                        <span
                          className="text-foreground font-mono font-bold"
                          data-testid="gate-event-admitted"
                        >
                          {checkedIn} / {total} ({percent}%)
                        </span>
                      </div>
                      <div className="bg-border h-2 w-full overflow-hidden rounded-full">
                        <div
                          className="bg-success h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(percent, total > 0 ? 3 : 0))}%`,
                          }}
                        />
                      </div>
                      <div className="text-2xs text-muted-foreground flex items-center justify-between pt-0.5">
                        <span>
                          {evt.capacity !== null ? `Capacity: ${evt.capacity}` : 'Open Capacity'}
                        </span>
                        <span>{pending} pending entry</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="border-border bg-background/50 border-t p-4">
                  <Button
                    asChild
                    variant="primary"
                    className="shadow-xs h-11 w-full gap-2 font-bold transition-all hover:shadow-md"
                  >
                    <Link href={`/admin/gate/${evt.id}`}>
                      <QrCode className="size-4" />
                      Launch gate scanner & desk
                      <ChevronRight className="ml-auto size-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/*
        Earlier events: over before today began, cancelled or completed. Not
        counted above; still one tap away, to look back at who was admitted.
      */}
      {earlier.length > 0 ? (
        <section aria-labelledby="gate-earlier-heading" className="mt-12">
          <h2
            id="gate-earlier-heading"
            className="text-foreground text-base font-medium tracking-tight"
          >
            Earlier events
          </h2>
          <p className="text-muted-foreground mt-1 text-xs">
            Past, cancelled and completed events. They are not counted above.
          </p>
          <ul className="border-border/90 bg-surface divide-border mt-4 divide-y overflow-hidden rounded-2xl border">
            {earlier.map((evt) => {
              const checkedIn = peopleAdmitted(evt);
              const total = peopleBooked(evt);
              return (
                <li key={evt.id} data-testid="gate-earlier-event">
                  <Link
                    href={`/admin/gate/${evt.id}`}
                    className="hover:bg-muted/60 focus-visible:bg-muted/60 flex items-center gap-3 px-4 py-3 transition-colors sm:px-5"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="text-foreground block truncate text-sm font-semibold">
                        {evt.title}
                      </span>
                      <span className="text-2xs text-muted-foreground block">
                        {formatDate(evt.startDate)}
                        {' · '}
                        <span className="capitalize">{evt.registrationStatus}</span>
                      </span>
                    </span>
                    <span className="text-foreground shrink-0 font-mono text-xs font-bold tabular-nums">
                      {checkedIn} / {total}
                      <span className="text-muted-foreground font-sans font-medium"> admitted</span>
                    </span>
                    <ChevronRight
                      className="text-muted-foreground size-4 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
          {truncated ? (
            <p className="text-2xs text-muted-foreground mt-2">
              Showing the latest {events.length} published events. Older ones are under Admin →
              Events.
            </p>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
