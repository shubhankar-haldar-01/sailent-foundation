// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  The edit page's "Add N products" (owner, 2026-11-28: "add the multiple select
  in add product in campaign"). One request for every row, all or none: a row
  that fails the single add's checks stops the whole list before anything is
  sent, and the API's refusals come back under the same row keys, named for
  their product.
*/

const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath, updateTag: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { addCampaignProducts } from '../actions';

const fetchMock = vi.fn();

function form(rows: Record<string, string>[]) {
  const data = new FormData();
  data.set('campaignId', 'campaign-1');
  rows.forEach((row, index) => {
    for (const [key, value] of Object.entries(row)) data.set(`items.${index}.${key}`, value);
  });
  return data;
}

function answer(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

beforeEach(() => {
  revalidatePath.mockClear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('addCampaignProducts', () => {
  it('sends every row in one request, in paise, and refreshes the edit page', async () => {
    fetchMock.mockResolvedValue(answer(201, { success: true, data: { items: [] } }));

    const result = await addCampaignProducts(
      {},
      form([
        { productId: 'p-1', name: 'School kit', price: '900', targetQuantity: '100' },
        {
          productId: 'p-2',
          name: 'Relief kit',
          price: '1,250.50',
          targetQuantity: '40',
          isMostNeeded: 'true',
        },
      ]),
    );

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toMatch(/\/admin\/campaigns\/campaign-1\/products\/batch$/);
    expect((init as RequestInit).method).toBe('POST');
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({
      items: [
        { productId: 'p-1', price: 90_000, targetQuantity: 100, isMostNeeded: false },
        { productId: 'p-2', price: 125_050, targetQuantity: 40, isMostNeeded: true },
      ],
    });
    expect(revalidatePath).toHaveBeenCalledWith('/admin/campaigns/campaign-1/edit');
  });

  it('sends nothing when one row fails, naming each problem under its row', async () => {
    const result = await addCampaignProducts(
      {},
      form([
        { productId: 'p-1', name: 'School kit', price: '900', targetQuantity: '100' },
        { productId: 'p-2', name: 'Relief kit', price: '0', targetQuantity: '' },
        { productId: 'p-3', name: 'Blanket', price: '400', targetQuantity: '1.5' },
      ]),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
    expect(result.error).toBe('Nothing was added. Check the 2 highlighted products.');
    expect(result.fieldErrors).toEqual({
      'items.1.price': 'Enter a price above ₹0 for “Relief kit”.',
      'items.1.targetQuantity': 'Enter a target quantity for “Relief kit”.',
      'items.2.targetQuantity':
        'The target quantity for “Blanket” must be a positive whole number.',
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('passes the API’s refusal through by row, naming the product where the API did not', async () => {
    fetchMock.mockResolvedValue(
      answer(409, {
        success: false,
        error: {
          code: 'CONFLICT',
          message: '“Winter appeal” already offers “School kit”. Nothing was added.',
          details: [
            {
              field: 'items.0.productId',
              message:
                '“School kit” is already on this campaign. Remove it from the list to add the others.',
            },
            {
              field: 'items.1.price',
              message: 'That price looks wrong — check the number of zeroes',
            },
          ],
        },
      }),
    );

    const result = await addCampaignProducts(
      {},
      form([
        { productId: 'p-1', name: 'School kit', price: '900', targetQuantity: '100' },
        { productId: 'p-2', name: 'Relief kit', price: '5000000', targetQuantity: '4' },
      ]),
    );

    expect(result.error).toBe('“Winter appeal” already offers “School kit”. Nothing was added.');
    expect(result.fieldErrors).toEqual({
      'items.0.productId':
        '“School kit” is already on this campaign. Remove it from the list to add the others.',
      'items.1.price': '“Relief kit”: That price looks wrong — check the number of zeroes',
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('refuses an empty list without asking the API', async () => {
    const result = await addCampaignProducts({}, form([]));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      error: 'Choose at least one product from the catalogue.',
    });
  });
});
