import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AdminEventRegistration } from '@/lib/admin/api';

import {
  CatchUpStopped,
  fetchRegistrationChanges,
  useGateCatchUp,
  type CatchUpChanges,
  type FetchChanges,
} from '../use-gate-catch-up';

const EVENT = 'e0e0e0e0-0000-4000-8000-000000000000';
const T0 = '2026-12-01T04:30:00.000Z';
const T1 = '2026-12-01T04:30:05.000Z';
const T2 = '2026-12-01T04:30:10.000Z';
/** 15 seconds before `iso`: the overlap each round asks with. */
const minus15 = (iso: string) => new Date(new Date(iso).getTime() - 15_000).toISOString();

function guest(id: string): AdminEventRegistration {
  return {
    id,
    fullName: 'Asha One',
    email: 'asha@example.test',
    phone: '9876543210',
    attendeeCount: 1,
    attendees: [],
    status: 'attended',
    registeredAt: T0,
    attendedAt: T1,
    cancellationReason: null,
    updatedAt: T1,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let visibility: DocumentVisibilityState = 'visible';

function setVisibility(next: DocumentVisibilityState) {
  visibility = next;
  document.dispatchEvent(new Event('visibilitychange'));
}

function mount(fetchChanges: FetchChanges, initialAsOf: string | null = T0) {
  const localWrites = { current: 0 };
  const onChanges = vi.fn();
  const hook = renderHook(() =>
    useGateCatchUp({ eventId: EVENT, initialAsOf, localWrites, onChanges, fetchChanges }),
  );
  return { ...hook, localWrites, onChanges };
}

const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibility,
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useGateCatchUp — the scanner keeps up with the other gates (every 5 seconds)', () => {
  it('asks every 5 seconds for what changed since 15 seconds before its last answer', async () => {
    const fetchChanges = vi
      .fn<FetchChanges>()
      .mockResolvedValueOnce({ items: [], asOf: T1 })
      .mockResolvedValue({ items: [], asOf: T2 });
    mount(fetchChanges);

    await advance(4_999);
    expect(fetchChanges).not.toHaveBeenCalled();
    await advance(1);
    expect(fetchChanges).toHaveBeenCalledTimes(1);
    expect(fetchChanges.mock.calls[0]?.slice(0, 2)).toEqual([EVENT, minus15(T0)]);

    await advance(5_000);
    expect(fetchChanges).toHaveBeenCalledTimes(2);
    expect(fetchChanges.mock.calls[1]?.[1]).toBe(minus15(T1));
  });

  it('hands over the changed bookings, and stays quiet when nothing changed', async () => {
    const changed = guest('a1a1a1a1-0000-4000-8000-000000000001');
    const fetchChanges = vi
      .fn<FetchChanges>()
      .mockResolvedValueOnce({ items: [], asOf: T1 })
      .mockResolvedValueOnce({ items: [changed], asOf: T2 });
    const { onChanges, result } = mount(fetchChanges);

    await advance(5_000);
    expect(onChanges).not.toHaveBeenCalled();
    expect(result.current.status).toBe('live');

    await advance(5_000);
    expect(onChanges).toHaveBeenCalledWith([changed]);
  });

  it('never runs two reads at once: a slow answer holds the next round back', async () => {
    const slow = deferred<CatchUpChanges>();
    const fetchChanges = vi
      .fn<FetchChanges>()
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValue({ items: [], asOf: T2 });
    mount(fetchChanges);

    await advance(5_000);
    await advance(20_000);
    expect(fetchChanges).toHaveBeenCalledTimes(1);

    slow.resolve({ items: [], asOf: T1 });
    await advance(0);
    await advance(5_000);
    expect(fetchChanges).toHaveBeenCalledTimes(2);
  });

  it('waits while the tab is hidden, and catches up at once when it comes back', async () => {
    const fetchChanges = vi.fn<FetchChanges>().mockResolvedValue({ items: [], asOf: T1 });
    mount(fetchChanges);

    setVisibility('hidden');
    await advance(30_000);
    expect(fetchChanges).not.toHaveBeenCalled();

    await act(async () => setVisibility('visible'));
    await advance(0);
    expect(fetchChanges).toHaveBeenCalledTimes(1);
  });

  it('drops an answer that was under way while this desk admitted someone, and asks again', async () => {
    const racing = deferred<CatchUpChanges>();
    const fetchChanges = vi
      .fn<FetchChanges>()
      .mockReturnValueOnce(racing.promise)
      .mockResolvedValue({ items: [], asOf: T2 });
    const { localWrites, onChanges } = mount(fetchChanges);

    await advance(5_000);
    localWrites.current += 1; // this desk's own check-in answered meanwhile
    racing.resolve({ items: [guest('a1a1a1a1-0000-4000-8000-000000000001')], asOf: T1 });
    await advance(0);
    expect(onChanges).not.toHaveBeenCalled();

    await advance(5_000);
    // The same window again: nothing the dropped answer carried is lost.
    expect(fetchChanges.mock.calls[1]?.[1]).toBe(minus15(T0));
  });

  it('backs off after a failure and says it is reconnecting, then recovers', async () => {
    const fetchChanges = vi
      .fn<FetchChanges>()
      .mockRejectedValueOnce(new Error('Too many requests.'))
      .mockResolvedValue({ items: [], asOf: T1 });
    const { result } = mount(fetchChanges);

    await advance(5_000);
    expect(result.current.status).toBe('retrying');

    await advance(5_000);
    expect(fetchChanges).toHaveBeenCalledTimes(1); // not yet: 10 seconds after one failure
    await advance(5_000);
    expect(fetchChanges).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe('live');
  });

  it('stops for good when asking again cannot help, and says why', async () => {
    const fetchChanges = vi
      .fn<FetchChanges>()
      .mockRejectedValue(new CatchUpStopped('Your session has ended.', 401));
    const { result } = mount(fetchChanges);

    await advance(5_000);
    expect(result.current).toMatchObject({
      status: 'stopped',
      message: 'Your session has ended.',
    });
    await advance(120_000);
    expect(fetchChanges).toHaveBeenCalledTimes(1);
  });

  it("renders no time before it is running (the server's and Safari's clocks differ), then the page's read time", async () => {
    const fetchChanges = vi.fn<FetchChanges>().mockResolvedValue({ items: [], asOf: T1 });
    const seen: (Date | null)[] = [];
    const localWrites = { current: 0 };
    renderHook(() => {
      const state = useGateCatchUp({
        eventId: EVENT,
        initialAsOf: T0,
        localWrites,
        onChanges: () => {},
        fetchChanges,
      });
      seen.push(state.updatedAt);
      return state;
    });
    expect(seen[0]).toBeNull();
    await advance(0);
    expect(seen.at(-1)?.toISOString()).toBe(T0);
  });

  it('loads everything at once when the page could not load the list', async () => {
    const fetchChanges = vi.fn<FetchChanges>().mockResolvedValue({ items: [], asOf: T1 });
    mount(fetchChanges, null);

    await advance(0);
    expect(fetchChanges).toHaveBeenCalledTimes(1);
    expect(fetchChanges.mock.calls[0]?.[1]).toBeNull();
  });

  it('neither restarts nor moves its cursor when the page renders again with a newer time', async () => {
    const fetchChanges = vi.fn<FetchChanges>().mockResolvedValue({ items: [], asOf: T1 });
    const localWrites = { current: 0 };
    const hook = renderHook(
      ({ asOf }: { asOf: string }) =>
        useGateCatchUp({
          eventId: EVENT,
          initialAsOf: asOf,
          localWrites,
          onChanges: () => {},
          fetchChanges,
        }),
      { initialProps: { asOf: T0 } },
    );

    await advance(3_000);
    // An admission re-rendered the page, with a read time newer than anything fetched.
    hook.rerender({ asOf: T2 });
    await advance(2_000);
    // Still on its own clock (5 seconds from the start, not from the re-render)…
    expect(fetchChanges).toHaveBeenCalledTimes(1);
    // …and still asking from its own cursor, so nothing in between is skipped.
    expect(fetchChanges.mock.calls[0]?.[1]).toBe(minus15(T0));
  });

  it('stops asking once the desk is closed', async () => {
    const fetchChanges = vi.fn<FetchChanges>().mockResolvedValue({ items: [], asOf: T1 });
    const { unmount } = mount(fetchChanges);
    unmount();
    await advance(30_000);
    expect(fetchChanges).not.toHaveBeenCalled();
  });
});

describe('fetchRegistrationChanges', () => {
  function respond(status: number, body: unknown) {
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  }

  it("asks the proxy for changed bookings, page by page, and keeps the FIRST page's time", async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        respond(200, {
          success: true,
          data: { asOf: T1, items: [guest('a')], pagination: { hasNext: true } },
        }),
      )
      .mockResolvedValueOnce(
        respond(200, {
          success: true,
          data: { asOf: T2, items: [guest('b')], pagination: { hasNext: false } },
        }),
      );

    const result = await fetchRegistrationChanges(EVENT, T0, new AbortController().signal);
    expect(result.asOf).toBe(T1);
    expect(result.items.map((item) => item.id)).toEqual(['a', 'b']);

    const firstUrl = new URL(String(fetchMock.mock.calls[0]?.[0]), 'http://desk.test');
    expect(firstUrl.pathname).toBe(`/api/bff/admin/events/${EVENT}/registrations`);
    expect(Object.fromEntries(firstUrl.searchParams)).toEqual({
      status: 'all',
      limit: '100',
      page: '1',
      updatedSince: T0,
    });
  });

  it('stops on signed-out, no-access and no-such-event; anything else is retried', async () => {
    for (const status of [401, 403, 404]) {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        respond(status, { success: false, error: { message: 'No.' } }),
      );
      await expect(
        fetchRegistrationChanges(EVENT, T0, new AbortController().signal),
      ).rejects.toBeInstanceOf(CatchUpStopped);
    }

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      respond(429, { success: false, error: { message: 'Too many requests.' } }),
    );
    const failure = fetchRegistrationChanges(EVENT, T0, new AbortController().signal);
    await expect(failure).rejects.toThrow('Too many requests.');
    await expect(failure).rejects.not.toBeInstanceOf(CatchUpStopped);
  });
});
