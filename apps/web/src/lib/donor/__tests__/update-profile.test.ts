// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

/*
  What a profile save sends for the PAN (owner, 2026-11-23: the optional PAN
  field is back on the profile). A typed PAN goes with its type, upper-case;
  a blank field leaves the PAN on file alone; "Remove my PAN" clears it.
*/

const donorFetch = vi.fn(async () => ({}));
vi.mock('../api', () => ({
  DonorApiError: class extends Error {},
  donorFetch: (...args: unknown[]) => donorFetch(...(args as [])),
}));
vi.mock('@/lib/auth/donor-session', () => ({
  getDonorAccessToken: vi.fn(),
  readDonorSession: vi.fn(async () => null),
  writeDonorSession: vi.fn(),
}));
vi.mock('@/lib/api/forwarding', () => ({ actionForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

const { updateDonorProfile } = await import('../actions');

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  data.set('firstName', 'Asha');
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

/** The body of the PATCH /me the action sent. */
function sentBody(): Record<string, unknown> {
  const call = donorFetch.mock.calls[0] as unknown as [string, { body: Record<string, unknown> }];
  expect(call[0]).toBe('me');
  return call[1].body;
}

beforeEach(() => donorFetch.mockClear());

describe('updateDonorProfile: the PAN', () => {
  it('sends a typed PAN with its type, upper-case', async () => {
    await updateDonorProfile({}, form({ taxIdNumber: 'abcde1234f' }));
    expect(sentBody()).toMatchObject({ taxIdType: 'pan', taxIdNumber: 'ABCDE1234F' });
  });

  it('leaves the PAN on file alone when the field is blank', async () => {
    await updateDonorProfile({}, form({ taxIdNumber: '' }));
    const body = sentBody();
    expect(body.taxIdNumber).toBeUndefined();
    expect(body.taxIdType).toBeUndefined();
  });

  it('clears the PAN when the donor asks to remove it, whatever the field holds', async () => {
    await updateDonorProfile({}, form({ removeTaxId: 'on', taxIdNumber: 'ABCDE1234F' }));
    expect(sentBody()).toMatchObject({ taxIdNumber: '' });
    expect(sentBody()).not.toHaveProperty('taxIdType');
  });
});
