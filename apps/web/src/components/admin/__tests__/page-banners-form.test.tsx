import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { AdminBannerPhoto } from '@/lib/admin/api';
import { BANNER_PAGES, type BannerPage } from '@/lib/page-banners';

vi.mock('@/lib/admin/actions', () => ({ savePageBanner: vi.fn(), uploadMediaDirect: vi.fn() }));

import { PageBannersForm } from '../page-banners-form';

/* Admin → Page banners (owner, 2026-12-05: "Admin uploads per page"). */

const empty = Object.fromEntries(BANNER_PAGES.map((page) => [page, []])) as unknown as Record<
  BannerPage,
  AdminBannerPhoto[]
>;
const withAbout = {
  ...empty,
  about: [
    { mediaId: 'm1', url: '/uploads/media/m1.webp', width: 800, height: 600, altText: 'Classroom' },
  ],
};

describe('PageBannersForm', () => {
  it('has one card per page, each saving on its own, with a link to the page', () => {
    render(<PageBannersForm banners={withAbout} media={[]} canEdit />);

    for (const label of [
      'Campaigns',
      'Programs',
      'Stories',
      'Events',
      'About',
      'Team',
      'Blog',
      'Contact',
    ]) {
      expect(screen.getByRole('button', { name: `Save ${label} banner` })).toBeInTheDocument();
    }
    const about = document.getElementById('banner-about')!;
    expect(within(about).getByText('Photo chosen.')).toBeInTheDocument();
    expect(within(about).getByRole('link', { name: /View page/ })).toHaveAttribute(
      'href',
      '/about',
    );
    expect(
      (about.querySelector('input[type="hidden"][name="mediaIds"]') as HTMLInputElement).value,
    ).toBe('m1');
    const contact = document.getElementById('banner-contact')!;
    expect(within(contact).getByText(/the page shows its standard photo/)).toBeInTheDocument();
  });

  it('shows the photos without the picker to someone who may only read', () => {
    render(<PageBannersForm banners={withAbout} media={[]} canEdit={false} />);

    expect(screen.queryByRole('button', { name: /Save .* banner/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Choose from media library' })).toBeNull();
    expect(screen.getByRole('img', { name: 'Classroom' })).toBeInTheDocument();
  });
});
