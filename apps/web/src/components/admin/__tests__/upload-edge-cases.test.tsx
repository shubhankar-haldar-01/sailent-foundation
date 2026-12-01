import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import type { AdminMedia } from '@/lib/admin/api';

/*
  How the upload controls behave at their edges (owner, 2026-12-01: "now test
  all the edge cases"): a refused file is said and never sent, a good file
  afterwards clears the message, the same refused file chosen twice is still
  refused, and a wrong file dropped on the library is said rather than ignored.
*/

const uploadMedia = vi.hoisted(() => vi.fn(async () => ({})));
const uploadMediaDirect = vi.hoisted(() => vi.fn());
vi.mock('@/lib/admin/actions', () => ({
  uploadMedia,
  uploadMediaDirect,
  updateMedia: vi.fn(),
  deleteMedia: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

beforeAll(() => {
  // jsdom has no object URLs; the previews need one.
  URL.createObjectURL = vi.fn(() => 'blob:preview');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  uploadMedia.mockClear();
  uploadMediaDirect.mockClear();
});

const { UploadPanel } = await import('../media-library');
const { CoverImagePicker } = await import('../cover-image-picker');

const photo = (name: string, type: string, size = 2_000_000) => {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

const UPLOADED: AdminMedia = {
  id: 'media-9',
  storageKey: 'media/2026/12/new.webp',
  url: 'https://images.example.org/media/2026/12/new.webp',
  altText: 'New photo',
  caption: null,
  mimeType: 'image/webp',
  sizeBytes: 2048,
  width: 1920,
  height: 1080,
  visibility: 'public',
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

/** The BFF route's answer to a successful upload. */
const uploaded = () =>
  new Response(JSON.stringify({ success: true, data: UPLOADED }), {
    status: 201,
    headers: { 'content-type': 'application/json' },
  });

describe('the cover picker: direct upload from the device', () => {
  const directInput = (container: HTMLElement) =>
    container.querySelector<HTMLInputElement>('input[type="file"]')!;

  it('refuses a HEIC, sends nothing, then a good photo clears the message and uploads', async () => {
    const fetchMock = vi.fn(async () => uploaded());
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<CoverImagePicker name="coverImage" />);

    fireEvent.change(directInput(container), {
      target: { files: [photo('IMG_0001.HEIC', 'image/heic')] },
    });
    expect(screen.getByText(/not a JPG, PNG or WebP photo/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.change(directInput(container), {
        target: { files: [photo('field-visit.jpg', 'image/jpeg')] },
      });
    });
    expect(screen.queryByText(/not a JPG, PNG or WebP photo/)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refuses the same oversized photo chosen twice in a row', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { container } = render(<CoverImagePicker name="coverImage" />);
    const big = photo('drone.jpg', 'image/jpeg', 25 * 1024 * 1024);

    fireEvent.change(directInput(container), { target: { files: [big] } });
    // The field is emptied after a refusal, so choosing the same file fires again.
    expect(directInput(container).value).toBe('');
    fireEvent.change(directInput(container), { target: { files: [big] } });

    expect(screen.getByText(/25\.0 MB; the limit is 10 MB/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says the default landscape size, tied to the upload button', () => {
    render(<CoverImagePicker name="coverImage" />);
    const button = screen.getByRole('button', { name: /upload from device/i });
    const note = document.getElementById(button.getAttribute('aria-describedby') ?? '');
    expect(note?.textContent).toContain('1920 × 1080 px, landscape (16:9)');
  });
});

describe('the cover picker: upload inside the library dialog', () => {
  it('says why a dropped PDF is refused, instead of ignoring it', () => {
    render(<CoverImagePicker name="coverImage" />);
    fireEvent.click(screen.getByRole('button', { name: /choose from library/i }));
    const dialog = screen.getByRole('dialog');
    // The header's button; the empty library offers a second one.
    fireEvent.click(within(dialog).getAllByRole('button', { name: /upload an image/i })[0]!);

    const dropzone = within(dialog)
      .getByText(/drag and drop your image here/i)
      .closest('div')!;
    fireEvent.drop(dropzone, {
      dataTransfer: { files: [photo('report.pdf', 'application/pdf')] },
    });

    expect(within(dialog).getByRole('alert')).toHaveTextContent(/not a JPG, PNG or WebP photo/);
  });
});

describe('the media library upload dialog', () => {
  const open = () => {
    render(<UploadPanel />);
    fireEvent.click(screen.getByRole('button', { name: /upload an image/i }));
    return screen.getByRole('dialog');
  };

  it('names the formats, the limit and the best size in the drop zone', () => {
    const dialog = open();
    expect(within(dialog).getByText('JPG, PNG or WebP')).toBeInTheDocument();
    expect(within(dialog).getByText('10 MB')).toBeInTheDocument();
  });

  it('says why a dropped GIF is refused (it was silently ignored)', () => {
    const dialog = open();
    const dropzone = within(dialog)
      .getByText(/click to browse or drag and drop/i)
      .closest('div')!;

    fireEvent.drop(dropzone, { dataTransfer: { files: [photo('dance.gif', 'image/gif')] } });

    expect(within(dialog).getByRole('alert')).toHaveTextContent(/not a JPG, PNG or WebP photo/);
    expect(uploadMedia).not.toHaveBeenCalled();
  });

  it('refuses an empty file chosen from the device, and keeps no preview', () => {
    const dialog = open();
    const input = dialog.querySelector<HTMLInputElement>('input[type="file"]')!;

    fireEvent.change(input, { target: { files: [photo('blank.jpg', 'image/jpeg', 0)] } });

    expect(within(dialog).getByRole('alert')).toHaveTextContent(/empty/);
    expect(within(dialog).queryByAltText('Upload preview')).toBeNull();
  });

  it('forgets the refusal when the dialog is closed and opened again', () => {
    const dialog = open();
    const input = dialog.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(input, { target: { files: [photo('IMG.HEIC', 'image/heic')] } });
    expect(within(dialog).getByRole('alert')).toBeInTheDocument();

    fireEvent.keyDown(dialog, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: /upload an image/i }));

    expect(within(screen.getByRole('dialog')).queryByText(/not a JPG/)).toBeNull();
  });

  it('accepts a good photo and shows its preview, with no message', () => {
    const dialog = open();
    const input = dialog.querySelector<HTMLInputElement>('input[type="file"]')!;

    fireEvent.change(input, { target: { files: [photo('school.webp', 'image/webp')] } });

    expect(within(dialog).queryByRole('alert')).toBeNull();
    expect(within(dialog).getByAltText('Upload preview')).toBeInTheDocument();
  });
});
