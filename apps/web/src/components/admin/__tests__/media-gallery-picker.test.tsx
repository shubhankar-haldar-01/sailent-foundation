import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { AdminMedia } from '@/lib/admin/api';

vi.mock('@/lib/admin/actions', () => ({ uploadMediaDirect: vi.fn() }));

import { MediaGalleryPicker } from '../media-gallery-picker';

/*
  The shared photo picker (2026-12-05): the campaign gallery's, now also the
  page banners', where it is capped at four.
*/

function media(id: string, altText: string): AdminMedia {
  return {
    id,
    storageKey: `media/${id}.webp`,
    url: `/uploads/media/${id}.webp`,
    altText,
    caption: null,
    mimeType: 'image/webp',
    sizeBytes: 1000,
    width: 800,
    height: 600,
    visibility: 'public',
    createdAt: '2026-12-05T00:00:00.000Z',
    updatedAt: '2026-12-05T00:00:00.000Z',
  };
}

const LIBRARY = [media('a', 'Classroom'), media('b', 'Clinic'), media('c', 'Market')];

function posted(name = 'mediaIds') {
  return (document.querySelector(`input[type="hidden"][name="${name}"]`) as HTMLInputElement).value;
}

describe('MediaGalleryPicker', () => {
  it('posts the chosen ids in order under its name, and reorders', () => {
    const onChange = vi.fn();
    render(
      <MediaGalleryPicker
        name="mediaIds"
        options={LIBRARY}
        initialItems={[
          { mediaId: 'a', url: LIBRARY[0]!.url, altText: 'Classroom' },
          { mediaId: 'b', url: LIBRARY[1]!.url, altText: 'Clinic' },
        ]}
        onChange={onChange}
        placeName="the About banner"
      />,
    );
    expect(posted()).toBe('a,b');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Move Clinic earlier' }));
    expect(posted()).toBe('b,a');
    expect(onChange).toHaveBeenLastCalledWith(['b', 'a']);

    fireEvent.click(screen.getByRole('button', { name: 'Remove Classroom from the About banner' }));
    expect(posted()).toBe('b');
  });

  it('stops at the cap: nothing more can be added until one is removed', () => {
    render(
      <MediaGalleryPicker
        name="mediaIds"
        options={LIBRARY}
        initialItems={[{ mediaId: 'a', url: LIBRARY[0]!.url, altText: 'Classroom' }]}
        max={2}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Choose from media library' }));
    fireEvent.click(screen.getByRole('button', { name: /Clinic/, pressed: false }));
    expect(posted()).toBe('a,b');

    expect(screen.getByRole('status')).toHaveTextContent('Up to 2 photos');
    const market = screen.getByRole('button', { name: /Market/, pressed: false });
    expect(market).toBeDisabled();
    expect(screen.getByRole('button', { name: /Upload photo from local device/ })).toBeDisabled();
    fireEvent.click(market);
    expect(posted()).toBe('a,b');

    // A chosen one can still be taken off, which makes room again.
    fireEvent.click(screen.getByRole('button', { name: /Clinic/, pressed: true }));
    expect(posted()).toBe('a');
    expect(screen.getByRole('button', { name: /Market/, pressed: false })).toBeEnabled();
  });

  it('keeps a private image it was opened with, shown as a plain tile', () => {
    render(
      <MediaGalleryPicker
        name="galleryMediaIds"
        options={LIBRARY}
        initialItems={[{ mediaId: 'p', url: null, altText: 'Staff only' }]}
      />,
    );
    expect(posted('galleryMediaIds')).toBe('p');
    expect(screen.getByText('Private image')).toBeInTheDocument();
  });

  it('says what an empty banner does', () => {
    render(
      <MediaGalleryPicker
        name="mediaIds"
        options={LIBRARY}
        initialItems={[]}
        max={4}
        emptyTitle="No photos chosen."
        emptyHint="2 or 4 photos look best. Leave empty to use the standard photo."
      />,
    );
    expect(screen.getByText('No photos chosen.')).toBeInTheDocument();
    expect(screen.getByText(/Leave empty to use the standard photo/)).toBeInTheDocument();
    expect(posted()).toBe('');
  });
});
