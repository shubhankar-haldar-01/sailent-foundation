import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AdminMedia } from '@/lib/admin/api';

/**
 * Neither cover-image picker may offer an image that cannot be shown.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE BUG THIS PINS: a grid of broken-image icons.
 *
 * `media.url` is NULL for a private image by database constraint, and also for
 * the seeded demo rows — `demo/campaigns/<slug>/N.jpg` keys with no object
 * behind them. The Success Stories picker mapped those to `item.url ?? ''` and
 * rendered `<img src="">`, which a browser resolves against the current page.
 * The result was a picker full of broken images announcing "Demo photograph 3
 * from the tailoring-training-centre campaign".
 *
 * An unusable entry is not a choice: the API refuses a cover image with no
 * public URL, so offering one shows an editor an option the server rejects.
 *
 * Asserted on the rendered DOM rather than on props, because `src=""` is a
 * rendering fault — a component can hold a perfectly sensible object and still
 * emit an image element with nowhere to point.
 * ══════════════════════════════════════════════════════════════════════════
 */

// `story-form` pulls in server actions and the router; neither is the subject.
vi.mock('@/lib/admin/actions', () => ({
  createStory: vi.fn(),
  updateStory: vi.fn(),
  setStoryStatus: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const { MediaPicker } = await import('../media-picker');

const base = {
  storageKey: 'x',
  caption: null,
  mimeType: 'image/jpeg',
  sizeBytes: 1024,
  width: 1600,
  height: 1200,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

/** A seeded demo row: public, but with no object and therefore no URL. */
const DEMO_WITHOUT_URL: AdminMedia = {
  ...base,
  id: 'demo-1',
  storageKey: 'demo/campaigns/tailoring-training-centre/3.jpg',
  url: null,
  altText: 'Demo photograph 3 from the tailoring-training-centre campaign',
  visibility: 'public',
};

/** A private image. `url` is NULL by database constraint. */
const PRIVATE_WITHOUT_URL: AdminMedia = {
  ...base,
  id: 'private-1',
  url: null,
  altText: 'A private document scan',
  visibility: 'private',
};

const USABLE: AdminMedia = {
  ...base,
  id: 'usable-1',
  url: 'https://pub-example.r2.dev/media/2026/01/abc.jpg',
  altText: 'A real classroom photograph',
  visibility: 'public',
};

/** Every image element that would request nothing, or request this page. */
function emptySourceImages(container: HTMLElement): HTMLImageElement[] {
  return [...container.querySelectorAll('img')].filter((image) => {
    const src = image.getAttribute('src');
    return src === null || src.trim() === '';
  });
}

describe.each([
  [
    'the shared MediaPicker (campaign cover and gallery)',
    (options: AdminMedia[]) =>
      render(<MediaPicker options={options} selectedId={null} onSelect={() => {}} />),
  ],
])('%s', (_label, renderPicker) => {
  it('never renders an image with an empty source', () => {
    const { container } = renderPicker([DEMO_WITHOUT_URL, PRIVATE_WITHOUT_URL, USABLE]);
    expect(emptySourceImages(container)).toHaveLength(0);
  });

  it('does not offer a demo record that has no object behind it', () => {
    renderPicker([DEMO_WITHOUT_URL, USABLE]);
    expect(screen.queryByAltText(DEMO_WITHOUT_URL.altText)).toBeNull();
  });

  it('does not offer a private image, which can have no public URL', () => {
    renderPicker([PRIVATE_WITHOUT_URL, USABLE]);
    expect(screen.queryByAltText(PRIVATE_WITHOUT_URL.altText)).toBeNull();
  });

  it('still offers an image that does resolve', () => {
    renderPicker([DEMO_WITHOUT_URL, PRIVATE_WITHOUT_URL, USABLE]);
    const image = screen.getByAltText(USABLE.altText);
    expect(image).toHaveAttribute('src', USABLE.url!);
  });

  it('says so plainly when nothing in the library can be used', () => {
    /*
      The state the demo rows actually produce on a fresh database: fifteen
      media records, none of them usable. "No images in the library yet" would
      be wrong — there are fifteen — so both pickers say nothing is USABLE and
      link to the library.
    */
    renderPicker([DEMO_WITHOUT_URL, PRIVATE_WITHOUT_URL]);
    expect(screen.getByText(/no (usable )?(public )?images in the library yet/i)).toBeVisible();
    expect(screen.getByRole('link', { name: /upload one/i })).toBeVisible();
  });
});

/**
 * A public row whose URL leads nowhere.
 *
 * What the seeded demo rows really look like to the picker: the database holds
 * no URL, but the API builds `/uploads/<key>` from the storage key for every
 * public row (`media.service.ts` `present`), so the `item.url` filter above
 * lets them through. Only a failed load shows the file is not there — in the
 * blog editor this was one tile spelling out its alt text down the sidebar.
 */
const DEMO_WITH_DERIVED_URL: AdminMedia = {
  ...base,
  id: 'demo-2',
  storageKey: 'demo/campaigns/greener-communities-bhopal/3.jpg',
  url: '/uploads/demo/campaigns/greener-communities-bhopal/3.jpg',
  altText: 'Demo photograph 3 from the greener-communities-bhopal campaign',
  visibility: 'public',
};

describe('the shared MediaPicker, when an image file is missing', () => {
  afterEach(() => vi.restoreAllMocks());

  it('turns a failed image into a "Missing" tile that cannot be chosen', () => {
    const onSelect = vi.fn();
    render(
      <MediaPicker
        options={[DEMO_WITH_DERIVED_URL, USABLE]}
        selectedId={null}
        onSelect={onSelect}
      />,
    );

    fireEvent.error(screen.getByAltText(DEMO_WITH_DERIVED_URL.altText));

    // The broken image (and its alt text) is gone; a placeholder stands in.
    expect(screen.queryByAltText(DEMO_WITH_DERIVED_URL.altText)).toBeNull();
    const tile = screen.getByRole('button', {
      name: `Unavailable, file missing: ${DEMO_WITH_DERIVED_URL.altText}`,
    });
    expect(tile).toBeDisabled();
    expect(tile).toHaveTextContent('Missing');

    fireEvent.click(tile);
    expect(onSelect).not.toHaveBeenCalled();

    // The good image is untouched and still choosable.
    const good = screen.getByRole('button', { name: new RegExp(`Use ${USABLE.altText}$`) });
    expect(good).toBeEnabled();
    fireEvent.click(good);
    expect(onSelect).toHaveBeenCalledWith(USABLE);
  });

  it('catches an image that failed before the page hydrated', () => {
    /*
      Server-rendered images start loading before React attaches `onError`,
      so a fast 404 is never reported as an event. jsdom never loads images;
      this stands in for a browser that already finished and failed.
    */
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);

    render(<MediaPicker options={[DEMO_WITH_DERIVED_URL]} selectedId={null} onSelect={() => {}} />);

    expect(screen.queryByAltText(DEMO_WITH_DERIVED_URL.altText)).toBeNull();
    expect(
      screen.getByRole('button', {
        name: `Unavailable, file missing: ${DEMO_WITH_DERIVED_URL.altText}`,
      }),
    ).toBeDisabled();
  });

  it('does not mark an image missing while it is still loading', () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(false);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);

    render(<MediaPicker options={[USABLE]} selectedId={null} onSelect={() => {}} />);

    expect(screen.getByAltText(USABLE.altText)).toBeInTheDocument();
    expect(screen.queryByText('Missing')).toBeNull();
  });

  it('says so when the chosen image is missing, and still lets it be removed', () => {
    const onSelect = vi.fn();
    render(
      <MediaPicker
        options={[DEMO_WITH_DERIVED_URL, USABLE]}
        selectedId={DEMO_WITH_DERIVED_URL.id}
        onSelect={onSelect}
      />,
    );

    // The preview and the tile are the same file; either failing marks both.
    fireEvent.error(screen.getAllByAltText(DEMO_WITH_DERIVED_URL.altText)[0]!);

    expect(screen.queryByAltText(DEMO_WITH_DERIVED_URL.altText)).toBeNull();
    expect(screen.getByText(/this image’s file is missing/i)).toBeVisible();

    const tile = screen.getByRole('button', {
      name: `Selected, file missing: ${DEMO_WITH_DERIVED_URL.altText}`,
    });
    expect(tile).toBeEnabled();
    fireEvent.click(tile);
    expect(onSelect).toHaveBeenCalledWith(null);

    fireEvent.click(screen.getByRole('button', { name: /remove the featured image/i }));
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });
});
