import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActionState } from '@/lib/admin/actions';
import type { AdminGalleryItem, AdminProgram } from '@/lib/admin/api';
import { markInteractedForTests } from '@/lib/ui/reveal-result';

/*
  The campaign edit form's gallery (2026-11-28). The save posts the gallery
  whole (`galleryMediaIds`, in order) and the API removes every item it leaves
  out. The form used to keep only the items with a public URL, so each save
  silently deleted the items whose image is private. It now keeps every item,
  shows a private one as a plain "Private image" tile, and, when the page did
  not load the gallery (no `campaign_gallery.manage`), posts nothing about it,
  so the save cannot empty it.
*/

const { updateCampaign } = vi.hoisted(() => ({ updateCampaign: vi.fn() }));
vi.mock('@/lib/admin/actions', () => ({
  createCampaign: vi.fn(),
  updateCampaign,
  uploadCampaignVideo: vi.fn(),
  uploadMediaDirect: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { CampaignForm } from '../campaign-form';

const OPENED = 'opened'.padEnd(43, 'A');

const PROGRAMS: AdminProgram[] = [
  {
    id: 'program-1',
    title: 'Education',
    slug: 'education',
    shortDescription: null,
    category: null,
    categoryId: null,
    status: 'published',
    displayOrder: 0,
    campaignCount: 1,
    publishedAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
];

const CAMPAIGN = {
  id: 'campaign-1',
  title: 'School kits for Jharkhand',
  slug: 'school-kits-jharkhand',
  coverImage: null,
  shortDescription: 'Kits for 500 children.',
  description: 'The story.',
  beneficiaryContext: null,
  fundUtilization: null,
  internalNotes: null,
  programId: 'program-1',
  categoryId: null,
  location: 'Ranchi',
  state: 'Jharkhand',
  fundraisingGoal: 50_000_00,
  beneficiaryTarget: 500,
  startDate: null,
  endDate: null,
  amountRaised: 0,
  presetAmounts: null,
  videoUrl: null,
  isFeatured: false,
  featuredOrder: null,
  editFingerprint: OPENED,
};

function galleryItem(mediaId: string, overrides: Partial<AdminGalleryItem> = {}): AdminGalleryItem {
  return {
    id: `item-${mediaId}`,
    displayOrder: 10,
    visibility: 'public',
    mediaId,
    storageKey: `media/${mediaId}.jpg`,
    url: `https://pub-example.r2.dev/media/${mediaId}.jpg`,
    altText: `Photo ${mediaId}`,
    caption: null,
    ...overrides,
  };
}

/** A staff-only item whose image is private: no public URL, by database constraint. */
const GALLERY = [
  galleryItem('a', { displayOrder: 10 }),
  galleryItem('b', { displayOrder: 20, visibility: 'private', url: null }),
  galleryItem('c', { displayOrder: 30 }),
];

const sent: FormData[] = [];

beforeAll(() => {
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

beforeEach(() => {
  markInteractedForTests();
  sent.length = 0;
  updateCampaign.mockReset();
  updateCampaign.mockImplementation(async (_prev: ActionState, data: FormData) => {
    sent.push(data);
    return {} satisfies ActionState;
  });
});

async function save(container: HTMLElement) {
  await act(async () => {
    fireEvent.submit(container.querySelector('form')!);
  });
  expect(sent).toHaveLength(1);
  return sent[0]!;
}

const galleryField = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[name="galleryMediaIds"]');

describe('CampaignForm: the gallery', () => {
  it('keeps a private image in the gallery and posts every item in order', async () => {
    const { container } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} initialGallery={GALLERY} />,
    );

    expect(galleryField(container)).toHaveValue('a,b,c');

    const data = await save(container);
    expect(data.get('galleryMediaIds')).toBe('a,b,c');
    // The step 4 fingerprint still travels with the save.
    expect(data.get('expectedFingerprint')).toBe(OPENED);
  });

  it('shows a private image as a "Private image" tile, never a broken image', () => {
    const { container } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} initialGallery={GALLERY} />,
    );

    expect(screen.getByText('Private image')).toBeInTheDocument();
    const sources = [...container.querySelectorAll('img')].map((img) => img.getAttribute('src'));
    expect(sources).toEqual([
      'https://pub-example.r2.dev/media/a.jpg',
      'https://pub-example.r2.dev/media/c.jpg',
    ]);
  });

  it('moves and removes a private item like any other, and posts the new order', async () => {
    const { container } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} initialGallery={GALLERY} />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Move Photo b earlier' }));
    expect(galleryField(container)).toHaveValue('b,a,c');

    fireEvent.click(screen.getByRole('button', { name: 'Remove Photo a from gallery' }));
    expect(galleryField(container)).toHaveValue('b,c');

    const data = await save(container);
    expect(data.get('galleryMediaIds')).toBe('b,c');
  });

  it('posts no gallery at all when the page did not load it', async () => {
    const { container } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} initialGallery={null} />,
    );

    expect(galleryField(container)).toBeNull();
    expect(screen.getByText(/saving this form leaves it as it is/)).toBeInTheDocument();
    // No picker to add photographs that would not be saved: the one left is the cover's.
    expect(screen.getAllByRole('button', { name: 'Choose from media library' })).toHaveLength(1);
    expect(screen.queryByText('No gallery photographs selected yet.')).toBeNull();

    const data = await save(container);
    expect(data.has('galleryMediaIds')).toBe(false);
    expect(data.get('expectedFingerprint')).toBe(OPENED);
  });

  it('posts an empty gallery when the loaded gallery is empty', async () => {
    const { container } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} initialGallery={[]} />,
    );

    const data = await save(container);
    expect(data.get('galleryMediaIds')).toBe('');
  });
});

/*
  The formats, the limit and the best size beside each upload (owner,
  2026-12-01: "kindly mention the size and the type of format ... you decide
  the size and format that will good fit").
*/
describe('CampaignForm: what to upload', () => {
  it('names MP4 or WebM up to 100 MB for the video, and refuses a MOV before sending it', async () => {
    const { uploadCampaignVideo } = await import('@/lib/admin/actions');
    const { container } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} initialGallery={GALLERY} />,
    );

    expect(screen.getByText('MP4 (H.264) or WebM')).toBeInTheDocument();
    expect(screen.getByText('100 MB')).toBeInTheDocument();

    const video = container.querySelector<HTMLInputElement>('input[type="file"][accept*="video"]')!;
    expect(video.accept).not.toMatch(/quicktime|ogg/);
    fireEvent.change(video, {
      target: { files: [new File(['x'], 'IMG_0042.MOV', { type: 'video/quicktime' })] },
    });

    expect(screen.getByText(/not MP4 or WebM/)).toBeInTheDocument();
    expect(uploadCampaignVideo).not.toHaveBeenCalled();
  });

  it('gives the best landscape size for the cover and the gallery photographs', () => {
    render(<CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} initialGallery={GALLERY} />);

    expect(screen.getAllByText('1920 × 1080 px, landscape (16:9)').length).toBeGreaterThanOrEqual(
      2,
    );
    expect(screen.getAllByText('JPG, PNG or WebP').length).toBeGreaterThanOrEqual(2);
  });
});
