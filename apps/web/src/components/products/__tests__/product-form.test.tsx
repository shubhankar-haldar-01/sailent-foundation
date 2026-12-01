import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AdminMedia } from '@/lib/admin/api';

import type { CatalogueProduct } from '../types';

/**
 * The product form's image panel (owner, 2026-11-22: "the same upload section"
 * as the campaign's hero cover).
 *
 * Pins what the server action reads: a hidden `image` field carrying the
 * chosen media-library URL — the product's current image when editing, empty
 * when there is none — and the two ways to choose one.
 */

vi.mock('@/lib/admin/actions', () => ({
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  uploadMediaDirect: vi.fn(),
}));

const { ProductForm } = await import('../product-form');

const PHOTO: AdminMedia = {
  id: 'media-1',
  storageKey: 'media/2026/11/kit.webp',
  url: 'https://images.example.org/media/2026/11/kit.webp',
  altText: 'A school kit laid out on a table',
  caption: null,
  mimeType: 'image/webp',
  sizeBytes: 2048,
  width: 1200,
  height: 900,
  visibility: 'public',
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

const PRODUCT: CatalogueProduct = {
  id: 'product-1',
  name: 'School kit',
  slug: 'school-kit',
  description: 'Books, a bag and stationery for one child for a year.',
  image: PHOTO.url,
  defaultPrice: 90_000,
  unit: 'kit',
  status: 'active',
  campaignCount: 0,
};

function imageField(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[type="hidden"][name="image"]');
}

describe('ProductForm: the product image', () => {
  it('offers the library and a device upload in its own titled section', () => {
    render(<ProductForm mediaOptions={[PHOTO]} />);

    const section = screen.getByRole('region', { name: 'Product image' });
    expect(within(section).getByRole('button', { name: /choose from library/i })).toBeVisible();
    expect(within(section).getByRole('button', { name: /upload from device/i })).toBeVisible();
    expect(within(section).getByText(/no image selected/i)).toBeVisible();
  });

  it('submits no image for a new product until one is chosen', () => {
    const { container } = render(<ProductForm mediaOptions={[PHOTO]} />);
    expect(imageField(container)).toHaveValue('');
  });

  it('shows and submits the product’s current image when editing', () => {
    const { container } = render(<ProductForm product={PRODUCT} mediaOptions={[PHOTO]} />);

    expect(imageField(container)).toHaveValue(PHOTO.url);
    const section = screen.getByRole('region', { name: 'Product image' });
    expect(within(section).getByAltText(PHOTO.altText)).toHaveAttribute('src', PHOTO.url);
    expect(within(section).getByText('Active product image')).toBeVisible();
    expect(within(section).getByRole('button', { name: /remove image/i })).toBeVisible();
  });

  it('still shows a current image the library page did not include', () => {
    // The picker lists only the first page of the library.
    const { container } = render(<ProductForm product={PRODUCT} mediaOptions={[]} />);
    expect(imageField(container)).toHaveValue(PHOTO.url);
  });
});

/**
 * A device upload must stay chosen.
 *
 * The picker used to re-sync its selection to the form's starting value
 * whenever its option list changed, and an upload adds to that list: the file
 * was stored, then the panel showed — and the form submitted — the old image,
 * or none. Both cases: a new product, and replacing an existing image.
 */
describe('ProductForm: uploading from the device', () => {
  const UPLOADED: AdminMedia = {
    ...PHOTO,
    id: 'media-new',
    url: '/uploads/media/2026/11/new-kit.webp',
    altText: 'New kit',
  };

  afterEach(() => vi.unstubAllGlobals());

  async function uploadFromDevice(container: HTMLElement) {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ success: true, data: UPLOADED }), {
            status: 201,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await act(async () => {
      fireEvent.change(input, {
        target: {
          files: [new File([new Uint8Array([1])], 'new-kit.webp', { type: 'image/webp' })],
        },
      });
    });
    // The upload resolves on a later tick.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }

  it('keeps the uploaded image on a new product', async () => {
    const { container } = render(<ProductForm mediaOptions={[]} />);
    await uploadFromDevice(container);

    expect(imageField(container)).toHaveValue(UPLOADED.url);
    expect(screen.getByAltText(UPLOADED.altText)).toBeVisible();
  });

  it('replaces an existing image with the uploaded one', async () => {
    const { container } = render(<ProductForm product={PRODUCT} mediaOptions={[PHOTO]} />);
    await uploadFromDevice(container);

    expect(imageField(container)).toHaveValue(UPLOADED.url);
    expect(screen.queryByAltText(PHOTO.altText)).toBeNull();
  });
});

/*
  The formats, the limit and the best size, under the upload button (owner,
  2026-12-01: "kindly mention the size and the type of format"), and a file
  the server would refuse is refused before it is sent.
*/
describe('ProductForm: what to upload', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('says the formats, the 10 MB limit and the best size for a product photo', () => {
    render(<ProductForm mediaOptions={[PHOTO]} />);

    const section = screen.getByRole('region', { name: 'Product image' });
    const upload = within(section).getByRole('button', { name: /upload from device/i });
    const note = document.getElementById(upload.getAttribute('aria-describedby') ?? '');
    expect(note?.textContent).toContain('JPG, PNG or WebP');
    expect(note?.textContent).toContain('up to 10 MB');
    expect(note?.textContent).toContain('1200 × 900 px (4:3)');
  });

  it('offers only the formats the server accepts', () => {
    const { container } = render(<ProductForm mediaOptions={[PHOTO]} />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input?.accept).toBe('image/jpeg,image/png,image/webp');
  });

  it('refuses a HEIC photo before sending it, and says why', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<ProductForm mediaOptions={[PHOTO]} />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;

    fireEvent.change(input, {
      target: { files: [new File(['x'], 'IMG_0001.HEIC', { type: 'image/heic' })] },
    });

    expect(screen.getByText(/not a JPG, PNG or WebP photo/)).toBeVisible();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
