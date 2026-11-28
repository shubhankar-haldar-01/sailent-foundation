// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  What a product save sends for its image.

  The picker submits the chosen media-library URL in a hidden `image` field,
  empty once removed. The API takes `null` as "remove it" — an empty string
  would be refused as not a library image — and a form without the picker must
  not clear an image it never showed.
*/

vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { createProduct, updateProduct } from '../actions';

const fetchMock = vi.fn();
const URL_ = 'https://images.example.org/media/2026/11/kit.webp';

function productForm(extra: Record<string, string> = {}): FormData {
  const form = new FormData();
  const fields: Record<string, string> = {
    id: 'product-1',
    name: 'School kit',
    description: 'Books and a bag.',
    defaultPrice: '900',
    unit: 'kit',
    ...extra,
  };
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return form;
}

function sentBody(): Record<string, unknown> {
  const write = fetchMock.mock.calls.find(([, init]) => init?.method && init.method !== 'GET');
  expect(write).toBeDefined();
  return JSON.parse(String(write![1].body)) as Record<string, unknown>;
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(
    async () =>
      new Response(JSON.stringify({ success: true, data: { id: 'product-1' } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('product save: the image', () => {
  it('sends the chosen image on create', async () => {
    await createProduct({}, productForm({ id: '', image: URL_ }));
    expect(sentBody()).toMatchObject({ image: URL_ });
  });

  it('sends the chosen image on update', async () => {
    await updateProduct({}, productForm({ image: URL_ }));
    expect(sentBody()).toMatchObject({ image: URL_ });
  });

  it('sends null when the image was removed', async () => {
    await updateProduct({}, productForm({ image: '' }));
    expect(sentBody()).toHaveProperty('image', null);
  });

  it('sends no image at all from a form without the picker', async () => {
    await updateProduct({}, productForm());
    expect(sentBody()).not.toHaveProperty('image');
  });
});
