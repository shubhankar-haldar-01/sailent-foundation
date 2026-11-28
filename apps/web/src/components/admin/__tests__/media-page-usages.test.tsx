import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AdminMediaDetail } from '@/lib/admin/api';

/*
  The image's page lists where the image is used, with links (approved plan,
  §5), for everyone who can open it. GET /admin/media/:id needs only
  media.read, so staff without media.update see the list too, without the
  edit form.
*/

const { getMedia, actor } = vi.hoisted(() => ({
  getMedia: vi.fn(),
  actor: { permissions: [] as string[] },
}));

vi.mock('@/lib/admin/api', () => ({
  AdminApiError: class AdminApiError extends Error {},
  getMedia,
}));
vi.mock('@/lib/auth/session', () => ({
  currentActor: async () => actor,
  can: (who: { permissions: string[] }, permission: string) => who.permissions.includes(permission),
}));
vi.mock('@/lib/admin/actions', () => ({
  updateMedia: vi.fn(),
  deleteMedia: vi.fn(),
  uploadMedia: vi.fn(),
  reauthenticate: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  notFound: vi.fn(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const { default: AdminMediaItemPage } = await import('@/app/admin/(workspace)/media/[id]/page');

const IMAGE: AdminMediaDetail = {
  id: 'media-1',
  storageKey: 'media/2026/11/abc.jpg',
  url: 'https://pub-example.r2.dev/media/2026/11/abc.jpg',
  signedUrl: null,
  altText: 'Children in a classroom',
  caption: null,
  mimeType: 'image/jpeg',
  sizeBytes: 2048,
  width: 1600,
  height: 1200,
  visibility: 'public',
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  references: [{ kind: 'campaign cover', count: 1 }],
  usages: [
    {
      kind: 'campaign cover',
      entityType: 'campaign',
      entityId: 'c1',
      title: 'Kits',
      status: 'draft',
      public: true,
      description: 'The cover of campaign “Kits”',
    },
  ],
};

async function renderPage() {
  render(await AdminMediaItemPage({ params: Promise.resolve({ id: 'media-1' }) }));
}

beforeEach(() => {
  getMedia.mockReset();
});

describe('The image’s page: where it is used', () => {
  it('lists the uses, with links, for staff who can only read media', async () => {
    actor.permissions = ['media.read'];
    getMedia.mockResolvedValue(IMAGE);

    await renderPage();

    expect(screen.getByText('You do not have permission to edit media properties.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Save changes' })).toBeNull();
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent("This image is in use, so it can't be deleted.");
    expect(
      within(notice).getByRole('link', { name: 'The cover of campaign “Kits”' }),
    ).toHaveAttribute('href', '/admin/campaigns/c1/edit');
    expect(within(notice).getByText('Draft')).toBeInTheDocument();
  });

  it('shows nothing about uses to a reader when nothing uses the image', async () => {
    actor.permissions = ['media.read'];
    getMedia.mockResolvedValue({ ...IMAGE, references: [], usages: [] });

    await renderPage();

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(/This image is in use/)).toBeNull();
  });

  it('shows the uses once to an editor, inside the edit panel', async () => {
    actor.permissions = ['media.read', 'media.update'];
    getMedia.mockResolvedValue(IMAGE);

    await renderPage();

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'The cover of campaign “Kits”' })).toHaveLength(1);
  });
});
