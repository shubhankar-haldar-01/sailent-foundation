import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Toaster, resetToastsForTests } from '@sailent/ui';

import { ShareArticle } from '../share-article';

/*
  One quiet Share at the end of an article (owner, 2026-11-27): the platform's
  sheet where there is one, otherwise copy and say so with the "Copied" pill,
  otherwise show the link to copy by hand (docs/ui-feedback.md §2).
*/

afterEach(() => {
  vi.unstubAllGlobals();
  resetToastsForTests();
});

function renderShare() {
  return render(
    <>
      <ShareArticle title="What a school kit actually costs" path="/blog/sample-article" />
      <Toaster />
    </>,
  );
}

const pageUrl = () => `${window.location.origin}/blog/sample-article`;
const press = () => fireEvent.click(screen.getByRole('button', { name: 'Share' }));

describe('ShareArticle', () => {
  it('hands the article’s own address to the share sheet, and copies nothing', async () => {
    const share = vi.fn(async (_data: ShareData) => undefined);
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } });
    renderShare();

    press();

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    expect(share.mock.calls[0]![0]).toEqual({
      title: 'What a school kit actually costs',
      url: pageUrl(),
    });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('says nothing and copies nothing when the reader closes the sheet', async () => {
    const share = vi.fn(async () => {
      throw new DOMException('Share canceled', 'AbortError');
    });
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } });
    renderShare();

    press();

    await waitFor(() => expect(share).toHaveBeenCalledTimes(1));
    // Give any (wrong) fallback a chance to run before asserting it did not.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByText('Link copied')).toBeNull();
  });

  it('copies instead when the platform refuses to share', async () => {
    const share = vi.fn(async () => {
      throw new DOMException('Not allowed', 'NotAllowedError');
    });
    const writeText = vi.fn(async (_text: string) => undefined);
    vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } });
    renderShare();

    press();

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(pageUrl()));
    expect(await screen.findByText('Link copied')).toBeInTheDocument();
  });

  it('copies the link and shows the pill where the browser cannot share', async () => {
    const writeText = vi.fn(async (_text: string) => undefined);
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    renderShare();

    press();

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(pageUrl()));
    expect(await screen.findByText('Link copied')).toBeInTheDocument();
  });

  it('shows the link to copy by hand when the clipboard is blocked too', async () => {
    const writeText = vi.fn(async () => {
      throw new Error('blocked');
    });
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    renderShare();

    press();

    expect(await screen.findByText('Copy this link to share')).toBeInTheDocument();
    expect(screen.getByText(pageUrl())).toBeInTheDocument();
  });
});
