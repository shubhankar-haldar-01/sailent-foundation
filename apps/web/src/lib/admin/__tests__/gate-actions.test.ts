// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  The gate desk's admission action must not revalidate (2026-11-27).

  In Next 16 any revalidatePath inside an action re-renders the page the
  action was called from — the gate desk. Every admission then re-read the
  event and the whole guest list (more calls against the venue's shared rate
  limit) and re-rendered the desk. Nothing needs it: the registrations page is
  `force-dynamic` and admin data is never cached.
*/

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath, updateTag: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { checkInEventAttendeeAction } from '../actions';

const fetchMock = vi.fn();

beforeEach(() => {
  revalidatePath.mockClear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('checkInEventAttendeeAction', () => {
  it('admits through the API and revalidates nothing', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: { success: true, alreadyAttended: false, message: 'Admitted.' },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const result = await checkInEventAttendeeAction('event-1', 'reg-1', 'SF-EVT-ABCDEF12');

    expect(result.ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/admin\/events\/event-1\/check-in$/);
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({
      registrationId: 'reg-1',
      passNumber: 'SF-EVT-ABCDEF12',
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
