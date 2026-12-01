import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type * as SailentUi from '@sailent/ui';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { campaigns } from '@/lib/mock/campaigns';
import { siteConfig } from '@/lib/site-config';

const toast = vi.hoisted(() => ({ success: vi.fn(), info: vi.fn(), copied: vi.fn() }));
vi.mock('@sailent/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof SailentUi>()),
  toast,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const { CampaignShare, campaignShareLinks } = await import('../campaign-share');
const { DonationBuilder } = await import('../donation-builder');

/*
  The donation card's share buttons (owner, 2026-12-02: "instead of the Share
  campaign it should be the icon for share cmapign whatsapp, facebook, insta").
*/

const TITLE = 'School kits for Jharkhand & more';
const URL_ = 'https://sailent.example/campaigns/school-kits-jharkhand';

/** A `matchMedia` that reports a phone's coarse pointer, or a mouse. */
function setPointer(coarse: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: coarse && query.includes('coarse'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

beforeEach(() => {
  setPointer(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  toast.success.mockReset();
  toast.info.mockReset();
  Reflect.deleteProperty(navigator, 'share');
});

describe('CampaignShare', () => {
  it('offers WhatsApp, Facebook and Instagram, in that order, under one label', () => {
    render(<CampaignShare title={TITLE} url={URL_} />);

    const group = screen.getByRole('group', { name: 'Share this campaign' });
    const names = within(group)
      .getAllByRole('listitem')
      .map((item) => item.firstElementChild?.getAttribute('aria-label'));
    expect(names).toEqual([
      'Share on WhatsApp (opens in a new tab)',
      'Share on Facebook (opens in a new tab)',
      'Share on Instagram',
    ]);
    expect(screen.queryByText('Share campaign')).toBeNull();
  });

  it('links WhatsApp and Facebook to their own share pages, in a new tab', () => {
    render(<CampaignShare title={TITLE} url={URL_} />);

    const whatsapp = screen.getByRole('link', { name: /WhatsApp/ });
    const facebook = screen.getByRole('link', { name: /Facebook/ });
    expect(whatsapp.getAttribute('href')).toBe(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(TITLE)}%20${encodeURIComponent(URL_)}`,
    );
    expect(facebook.getAttribute('href')).toBe(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(URL_)}`,
    );
    for (const link of [whatsapp, facebook]) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('encodes a title with an ampersand, so the message is not cut short', () => {
    expect(campaignShareLinks('A & B', URL_).whatsapp).toContain('A%20%26%20B');
  });

  it('on a computer, Instagram copies the link and says to paste it in Instagram', async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(<CampaignShare title={TITLE} url={URL_} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share on Instagram' }));
    });

    expect(writeText).toHaveBeenCalledWith(URL_);
    expect(toast.success).toHaveBeenCalledWith(
      'Campaign link copied',
      expect.objectContaining({ description: expect.stringMatching(/Instagram/) }),
    );
  });

  it('on a phone, Instagram opens the phone’s share sheet instead', async () => {
    setPointer(true);
    const share = vi.fn(async () => undefined);
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { ...navigator, share, clipboard: { writeText } });
    render(<CampaignShare title={TITLE} url={URL_} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share on Instagram' }));
    });

    expect(share).toHaveBeenCalledWith({ title: TITLE, url: URL_ });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('says nothing when the share sheet is closed without sharing', async () => {
    setPointer(true);
    const share = vi.fn(async () => {
      throw new DOMException('Share canceled', 'AbortError');
    });
    vi.stubGlobal('navigator', { ...navigator, share });
    render(<CampaignShare title={TITLE} url={URL_} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share on Instagram' }));
    });

    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
  });

  it('on a phone with no share sheet, copies the link as on a computer', async () => {
    setPointer(true);
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    render(<CampaignShare title={TITLE} url={URL_} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share on Instagram' }));
    });

    expect(writeText).toHaveBeenCalledWith(URL_);
  });

  it('shows the link to copy by hand when the clipboard is blocked', async () => {
    const writeText = vi.fn(async () => {
      throw new Error('blocked');
    });
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    render(<CampaignShare title={TITLE} url={URL_} />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Share on Instagram' }));
    });

    expect(toast.info).toHaveBeenCalledWith(
      'Copy this link to share on Instagram',
      expect.objectContaining({ description: URL_ }),
    );
  });
});

describe('the donation card shares the campaign’s public address', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  it('sends the campaign page on this site, not the address bar', () => {
    const campaign = campaigns[0]!;
    render(<DonationBuilder campaign={campaign} preselectSmallestAmount />);

    const expected = new URL(`/campaigns/${campaign.slug}`, siteConfig.url).toString();
    const facebook = screen.getAllByRole('link', { name: /Share on Facebook/ })[0]!;
    expect(facebook.getAttribute('href')).toBe(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(expected)}`,
    );
    expect(screen.queryByRole('button', { name: 'Share campaign' })).toBeNull();
  });
});
