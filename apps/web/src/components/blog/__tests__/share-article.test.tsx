import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Toaster, resetToastsForTests } from '@sailent/ui';

import { ShareArticle, shareTargets } from '../share-article';

/*
  The share bar at the end of an article (owner, 2026-11-29, from a reference
  image: "make the share blog design like that"): "Share this article" and
  round buttons — Facebook, X, WhatsApp as plain links to each
  network's own share page, and Copy link, which copies and says so with the
  "Link copied" pill, or shows the link to copy by hand (docs/ui-feedback.md §2).
  It replaced the single Share button of 2026-11-27. No LinkedIn (owner, the
  same day: "remove the linkedin icon").
*/

const TITLE = 'What a school kit actually costs & why';
const PATH = '/blog/sample-article';
const URL_ = 'https://sailent.example/blog/sample-article';

afterEach(() => {
  vi.unstubAllGlobals();
  resetToastsForTests();
});

function renderShare() {
  return render(
    <>
      <ShareArticle title={TITLE} path={PATH} url={URL_} />
      <Toaster />
    </>,
  );
}

const ownUrl = () => `${window.location.origin}${PATH}`;
const pressCopy = () => fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));

describe('ShareArticle', () => {
  it('is one labelled group: the words, then four round controls — no LinkedIn', () => {
    renderShare();

    const bar = screen.getByRole('group', { name: 'Share this article' });
    // Sentence case, and not a heading: it must not join the article's outline.
    expect(within(bar).getByText('Share this article').tagName).toBe('P');
    expect(within(bar).queryByRole('heading')).toBeNull();

    const controls = within(bar).getAllByRole('listitem');
    expect(controls).toHaveLength(4);
    expect(
      within(bar)
        .getAllByRole('link')
        .map((link) => link.getAttribute('aria-label')),
    ).toEqual([
      'Share on Facebook (opens in a new tab)',
      'Share on X (opens in a new tab)',
      'Share on WhatsApp (opens in a new tab)',
    ]);
    // Round, 44px, the brand green on the surface — never a network's own colour.
    for (const control of [...within(bar).getAllByRole('link'), screen.getByRole('button')]) {
      expect(control).toHaveClass('size-11', 'rounded-full', 'bg-surface', 'text-primary');
      expect(control.className).not.toMatch(/#1877F2|#25D366|#0A66C2/i);
      // The icon is decoration: the name is on the control.
      expect(control.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('links each network to its own share page with the article’s address, encoded', () => {
    renderShare();
    const u = encodeURIComponent(URL_);
    const t = encodeURIComponent(TITLE);

    const href = (name: RegExp) => screen.getByRole('link', { name }).getAttribute('href');
    expect(href(/Facebook/)).toBe(`https://www.facebook.com/sharer/sharer.php?u=${u}`);
    expect(href(/Share on X/)).toBe(`https://x.com/intent/post?text=${t}&url=${u}`);
    expect(screen.queryByRole('link', { name: /LinkedIn/ })).toBeNull();
    expect(href(/WhatsApp/)).toBe(`https://api.whatsapp.com/send?text=${t}%20${u}`);
    // The "&" in the title never becomes a second parameter.
    expect(t).toContain('%26');

    for (const link of screen.getAllByRole('link')) {
      // A new tab, so the article stays open; the opener is never handed over.
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('only ever points at the three networks, over https', () => {
    expect(shareTargets(TITLE, URL_).map((target) => new URL(target.href).origin)).toEqual([
      'https://www.facebook.com',
      'https://x.com',
      'https://api.whatsapp.com',
    ]);
  });

  it('loads nothing from the networks: no script, frame or image', () => {
    const { container } = renderShare();
    expect(container.querySelector('script, iframe, img')).toBeNull();
  });

  it('copies this page’s own address and shows the pill', async () => {
    const share = vi.fn(async () => undefined);
    const writeText = vi.fn(async (_text: string) => undefined);
    vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } });
    renderShare();

    pressCopy();

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(ownUrl()));
    expect(await screen.findByText('Link copied')).toBeInTheDocument();
    // Copy is copy: the platform's share sheet is not opened behind it.
    expect(share).not.toHaveBeenCalled();
  });

  it('shows the link to copy by hand when the clipboard is blocked', async () => {
    const writeText = vi.fn(async () => {
      throw new Error('blocked');
    });
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    renderShare();

    pressCopy();

    expect(await screen.findByText('Copy this link to share')).toBeInTheDocument();
    expect(screen.getByText(ownUrl())).toBeInTheDocument();
  });
});
