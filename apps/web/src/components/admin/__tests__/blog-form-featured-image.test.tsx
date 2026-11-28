import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AdminBlogPost, AdminMedia } from '@/lib/admin/api';

/**
 * The blog form's featured image (owner, 2026-11-22: the same upload section
 * as products and campaigns).
 *
 * The post stores a MEDIA ID, while the shared picker deals in URLs — so these
 * pin what the server action actually reads, the hidden `featuredMediaId`:
 * the current image's id when editing, the new image's id after choosing or
 * uploading one, empty once removed, and never a private image's id.
 */

vi.mock('@/lib/admin/actions', () => ({
  createBlogPost: vi.fn(),
  updateBlogPost: vi.fn(),
  setBlogStatus: vi.fn(),
  uploadMediaDirect: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), back: vi.fn() }),
}));

const { BlogForm } = await import('../blog-form');

const base = {
  caption: null,
  mimeType: 'image/webp',
  sizeBytes: 2048,
  width: 1600,
  height: 900,
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
};

const CURRENT: AdminMedia = {
  ...base,
  id: '11111111-1111-4111-8111-111111111111',
  storageKey: 'media/2026/11/classroom.webp',
  url: '/uploads/media/2026/11/classroom.webp',
  altText: 'Children in a classroom',
  visibility: 'public',
};

const UPLOADED: AdminMedia = {
  ...base,
  id: '22222222-2222-4222-8222-222222222222',
  storageKey: 'media/2026/11/new.webp',
  url: '/uploads/media/2026/11/new.webp',
  altText: 'A new photograph',
  visibility: 'public',
};

const POST = {
  id: 'post-1',
  title: 'Stories of hope',
  slug: 'stories-of-hope',
  excerpt: 'A summary.',
  content: 'A body.',
  status: 'draft',
  featuredMediaId: CURRENT.id,
  featuredImageUrl: CURRENT.url,
  featuredImageAlt: CURRENT.altText,
  publishBlockers: [],
  tags: [],
} as unknown as AdminBlogPost;

function featuredField(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[type="hidden"][name="featuredMediaId"]')!;
}

afterEach(() => vi.unstubAllGlobals());

describe('BlogForm: the featured image section', () => {
  it('is the shared upload section, under its own heading', () => {
    render(<BlogForm mediaOptions={[CURRENT]} />);

    const section = screen.getByRole('region', { name: 'Featured image' });
    expect(within(section).getByRole('button', { name: /choose from library/i })).toBeVisible();
    expect(within(section).getByRole('button', { name: /upload from device/i })).toBeVisible();
    expect(within(section).getByText(/no image selected/i)).toBeVisible();
  });

  it('submits no picker URL of its own — only the media id', () => {
    const { container } = render(<BlogForm post={POST} mediaOptions={[CURRENT]} />);

    expect(container.querySelector('input[type="hidden"][name="coverImage"]')).toBeNull();
    expect(featuredField(container)).toHaveValue(CURRENT.id);
  });

  it('shows the post’s current image', () => {
    render(<BlogForm post={POST} mediaOptions={[CURRENT]} />);

    const section = screen.getByRole('region', { name: 'Featured image' });
    expect(within(section).getByAltText(CURRENT.altText)).toHaveAttribute('src', CURRENT.url);
    expect(within(section).getByText('Active featured image')).toBeVisible();
  });

  it('records an image uploaded from the device by its media id', async () => {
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
    const { container } = render(<BlogForm post={POST} mediaOptions={[CURRENT]} />);

    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await act(async () => {
      fireEvent.change(input, {
        target: { files: [new File([new Uint8Array([1])], 'new.webp', { type: 'image/webp' })] },
      });
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(featuredField(container)).toHaveValue(UPLOADED.id);
    expect(screen.getByAltText(UPLOADED.altText)).toBeVisible();
  });

  it('clears the media id when the image is removed', () => {
    const { container } = render(<BlogForm post={POST} mediaOptions={[CURRENT]} />);

    fireEvent.click(screen.getByRole('button', { name: /remove image/i }));

    expect(featuredField(container)).toHaveValue('');
    expect(screen.getByText(/no image selected/i)).toBeVisible();
  });

  it('never records a private image, which the site cannot show', async () => {
    const PRIVATE: AdminMedia = {
      ...UPLOADED,
      id: '33333333-3333-4333-8333-333333333333',
      url: null,
      visibility: 'private',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ success: true, data: PRIVATE }), {
            status: 201,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );
    const { container } = render(<BlogForm post={POST} mediaOptions={[CURRENT]} />);

    // An upload answered with a private row (no URL) is not selected at all.
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    await act(async () => {
      fireEvent.change(input, {
        target: { files: [new File([new Uint8Array([1])], 'scan.webp', { type: 'image/webp' })] },
      });
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(featuredField(container)).not.toHaveValue(PRIVATE.id);
  });
});
