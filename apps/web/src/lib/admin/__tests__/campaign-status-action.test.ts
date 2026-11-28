// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  "Back to draft" on a published campaign failed with "Required" (found
  2026-11-28): the button posts to the general route, POST
  admin/campaigns/:id/status, which needs the status to move to, and the
  action sent only a reason. The named routes (publish, pause, …) already know
  their status and must not be sent one.
*/

const { revalidatePath, updateTag } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath, updateTag }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { changeCampaignStatus } from '../actions';

const fetchMock = vi.fn();

function ok(data: unknown) {
  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
}

function sent() {
  const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
  return { url: String(url), body: JSON.parse(String(init.body)) as Record<string, unknown> };
}

describe('changeCampaignStatus', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(ok({ id: 'c1', status: 'draft' }));
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends the status the general route needs ("Back to draft")', async () => {
    const state = await changeCampaignStatus(
      {},
      form({ id: 'c1', slug: 'water', action: 'status', target: 'draft' }),
    );

    expect(state).toEqual({ ok: true });
    const { url, body } = sent();
    expect(url).toMatch(/\/admin\/campaigns\/c1\/status$/);
    expect(body).toEqual({ status: 'draft' });
  });

  it('sends no status to a named route, which knows its own', async () => {
    await changeCampaignStatus(
      {},
      form({ id: 'c1', slug: 'water', action: 'pause', target: 'paused', reason: 'Supplies late' }),
    );

    const { url, body } = sent();
    expect(url).toMatch(/\/admin\/campaigns\/c1\/pause$/);
    expect(body).toEqual({ reason: 'Supplies late' });
    expect(body).not.toHaveProperty('status');
  });
});
