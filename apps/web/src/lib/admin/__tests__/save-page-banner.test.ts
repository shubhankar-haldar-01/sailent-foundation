// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  Saving a page's banner photos (owner, 2026-12-05). The API decides who may
  and what is allowed; the action refuses what it can see is wrong before
  asking, sends the ids in order, and refreshes the public page it changed.
*/

const { revalidatePath, updateTag } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath, updateTag }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { savePageBanner } from '../actions';

const fetchMock = vi.fn();
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

function form(mediaIds: string) {
  const data = new FormData();
  data.set('mediaIds', mediaIds);
  return data;
}

const ok = () =>
  new Response(JSON.stringify({ success: true, data: { page: 'about', photos: [] } }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

beforeEach(() => {
  revalidatePath.mockClear();
  updateTag.mockClear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('savePageBanner', () => {
  it('replaces the page’s photo, and refreshes that page', async () => {
    fetchMock.mockResolvedValue(ok());

    const result = await savePageBanner('about', {}, form(` ${B} `));

    expect(result).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/admin\/page-banners\/about$/);
    expect((init as RequestInit).method).toBe('PUT');
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({ mediaIds: [B] });
    expect(updateTag).toHaveBeenCalledWith('page-banners');
    expect(revalidatePath).toHaveBeenCalledWith('/about');
  });

  it('clears the banner with an empty list', async () => {
    fetchMock.mockResolvedValue(ok());
    await savePageBanner('contact', {}, form(''));
    expect(JSON.parse(String((fetchMock.mock.calls[0]![1] as RequestInit).body))).toEqual({
      mediaIds: [],
    });
  });

  it('refuses a page that has no banner, without asking the API', async () => {
    const result = await savePageBanner('home', {}, form(A));
    expect(result.error).toMatch(/no banner/);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });

  it('refuses more than one photo, without asking the API', async () => {
    const result = await savePageBanner('about', {}, form([A, B].join(',')));
    expect(result.error).toMatch(/one photo/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('passes on the API’s refusal and refreshes nothing', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: 'VALIDATION_FAILED',
            message: 'The submitted data is not valid.',
            details: [
              {
                field: 'mediaIds',
                code: 'media_private',
                message: 'One of the chosen images is private. Choose a public image.',
              },
            ],
          },
        }),
        { status: 422, headers: { 'content-type': 'application/json' } },
      ),
    );

    const result = await savePageBanner('about', {}, form(A));

    expect(result.ok).toBeUndefined();
    expect(result.fieldErrors?.mediaIds).toMatch(/private/);
    expect(updateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
