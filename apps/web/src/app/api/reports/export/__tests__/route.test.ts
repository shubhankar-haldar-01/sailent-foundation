// @vitest-environment node
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  The report export (2026-11-29, owner: "fix them these are not working"). A
  refusal for a password must say WHICH export was asked for, so the reports
  page can start it once the password is confirmed instead of asking again.
*/

const { getAccessToken } = vi.hoisted(() => ({ getAccessToken: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ getAccessToken }));

import { GET } from '../route';

const fetchMock = vi.fn();
const request = (query: string) =>
  new NextRequest(`http://localhost:3000/api/reports/export?${query}`);

beforeEach(() => {
  getAccessToken.mockResolvedValue('staff-token');
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe('GET /api/reports/export', () => {
  it('sends a password refusal back to the reports page with the export that was asked for', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: { code: 'REAUTH_REQUIRED', message: 'Confirm.' } }),
        { status: 403, headers: { 'content-type': 'application/json' } },
      ),
    );

    const response = await GET(request('dataset=donations&from=2026-10-30&to=2026-11-28'));

    expect(response.status).toBe(307);
    const back = new URL(response.headers.get('location')!);
    expect(back.pathname).toBe('/admin/reports');
    expect(Object.fromEntries(back.searchParams)).toEqual({
      from: '2026-10-30',
      to: '2026-11-28',
      exportError: 'REAUTH_REQUIRED',
      exportMessage: 'Confirm.',
      dataset: 'donations',
    });
  });

  it('hands a confirmed export to the browser as a file, never cached', async () => {
    fetchMock.mockResolvedValue(
      new Response('"reference"\n"D-1"\n', {
        status: 200,
        headers: { 'content-disposition': 'attachment; filename="sailent-donations.csv"' },
      }),
    );

    const response = await GET(request('dataset=donations&from=2026-10-30&to=2026-11-28'));

    expect(response.status).toBe(200);
    expect(response.headers.get('content-disposition')).toBe(
      'attachment; filename="sailent-donations.csv"',
    );
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.text()).toBe('"reference"\n"D-1"\n');
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      dataset: 'donations',
      from: '2026-10-30',
      to: '2026-11-28',
    });
  });

  it('sends a signed-out operator to sign in, and asks the API nothing', async () => {
    getAccessToken.mockResolvedValue(null);
    const response = await GET(request('dataset=donors&from=2026-10-30&to=2026-11-28'));

    expect(new URL(response.headers.get('location')!).pathname).toBe('/admin/login');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
