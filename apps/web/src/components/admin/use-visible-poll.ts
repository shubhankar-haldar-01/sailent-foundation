'use client';

import * as React from 'react';

/** What one round of a poll came to. */
export type PollOutcome = 'ok' | 'retry' | 'stop';

/** While the device is offline, wait this much longer between tries. */
const OFFLINE_BACKOFF_MS = 30_000;
/** After failures (including "too many requests"), back off up to this. */
const MAX_BACKOFF_MS = 60_000;

/**
 * Runs `poll` every `intervalMs`: the gate screens' one scheduler (2026-11-27).
 *
 *   • only while the tab is visible, and at once when it comes back or the
 *     device comes back online;
 *   • never two rounds at a time: the next is scheduled when one has ended;
 *   • after 'retry' (or a throw), slower each time — doubling, at most a
 *     minute; while offline, every 30 seconds;
 *   • after 'stop', never again: a refusal that asking again cannot fix;
 *   • the round in flight is aborted when the screen is left.
 *
 * `poll` is read afresh each round, so it may use the latest props. The loop
 * itself starts ONCE and does not restart when they change: a re-render must
 * never reset its clock. (A desk re-rendered by every admission would
 * otherwise keep pushing its next round five seconds away, and never catch
 * up with the other gates.)
 */
export function useVisiblePoll(
  poll: (signal: AbortSignal) => Promise<PollOutcome>,
  { intervalMs, immediately = false }: { intervalMs: number; immediately?: boolean },
): void {
  const pollRef = React.useRef(poll);
  React.useEffect(() => {
    pollRef.current = poll;
  });
  // Read once, like the rest of the loop's starting conditions.
  const [startAtOnce] = React.useState(immediately);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inFlight: AbortController | null = null;
    let failures = 0;
    let halted = false;

    const nextDelay = () => {
      if (navigator.onLine === false) return OFFLINE_BACKOFF_MS;
      if (failures > 0) return Math.min(MAX_BACKOFF_MS, intervalMs * 2 ** failures);
      return intervalMs;
    };

    const schedule = (delay: number) => {
      if (halted) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void tick(), delay);
    };

    async function run() {
      if (inFlight || halted) return;
      const controller = new AbortController();
      inFlight = controller;
      try {
        const outcome = await pollRef.current(controller.signal);
        if (halted || controller.signal.aborted) return;
        if (outcome === 'stop') {
          halted = true;
          return;
        }
        failures = outcome === 'retry' ? failures + 1 : 0;
      } catch {
        if (!halted && !controller.signal.aborted) failures += 1;
      } finally {
        if (inFlight === controller) inFlight = null;
      }
    }

    async function tick() {
      timer = undefined;
      const visible = document.visibilityState === 'visible';
      const online = navigator.onLine !== false;
      if (visible && online) await run();
      schedule(nextDelay());
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') schedule(0);
    };
    const onOnline = () => schedule(0);

    schedule(startAtOnce ? 0 : intervalMs);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);
    return () => {
      halted = true;
      if (timer) clearTimeout(timer);
      inFlight?.abort();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, [intervalMs, startAtOnce]);
}

function subscribeToConnection(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** Whether the device says it is online; true on the server, so nothing differs at hydration. */
export function useOnline(): boolean {
  return React.useSyncExternalStore(
    subscribeToConnection,
    () => navigator.onLine !== false,
    () => true,
  );
}
