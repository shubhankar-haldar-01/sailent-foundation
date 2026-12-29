import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { teamMembers } from '@/lib/mock/team';
import type { BannerPhoto } from '@/lib/page-banners';
import type { TeamMember } from '@/lib/mock/types';

const getTeam = vi.fn<() => Promise<TeamMember[]>>();
const getBannerPhotos = vi.fn<() => Promise<BannerPhoto[]>>();

vi.mock('@/lib/content', () => ({
  getTeam: () => getTeam(),
  getBannerPhotos: () => getBannerPhotos(),
}));
vi.mock('next/image', () => ({
  default: ({
    priority: _p,
    fetchPriority: _f,
    fill: _fill,
    ...props
  }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element -- a test stub standing in for next/image
    <img {...(props as React.ImgHTMLAttributes<HTMLImageElement>)} />
  ),
}));

import TeamPage from '../page';

const PHOTOS: BannerPhoto[] = [
  { url: '/images/community-volunteers.webp', width: null, height: null },
  { url: '/images/about-hero-photo.webp', width: null, height: null },
];

/*
  /team under the photo banner (owner, 2026-12-05; AGENTS.md §11 item 59).
  The banner is the page's, not the directory's, so the page keeps its h1
  when nobody is listed: before, an empty directory took the heading with it.
  Since 2026-12-05 the hero is the "Editorial split": words, then photos.
*/
describe('TeamPage', () => {
  beforeEach(() => {
    getTeam.mockReset();
    getBannerPhotos.mockReset();
    getBannerPhotos.mockResolvedValue(PHOTOS);
  });

  it('opens with the hero: one visible h1, its line, and "Meet our team" to the grid', async () => {
    getTeam.mockResolvedValue(teamMembers);
    render(await TeamPage());

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('The people behind every possibility.');
    expect(headings[0]).not.toHaveClass('sr-only');
    expect(
      screen.getByText('Meet the people who make the work happen, day after day.'),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: /Meet our team/ })).toHaveAttribute(
      'href',
      '#team-members',
    );
    expect(document.getElementById('team-members')).not.toBeNull();
  });

  it('keeps the h1 when nobody is listed, without a link to an empty grid', async () => {
    getTeam.mockResolvedValue(teamMembers.filter((m) => m.department === 'Leadership'));
    render(await TeamPage());

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole('link', { name: /Meet our team/ })).toBeNull();
  });

  it('shows the banner photos as decoration only: hidden from assistive technology, no alt text', async () => {
    getTeam.mockResolvedValue(teamMembers);
    render(await TeamPage());

    const banner = screen.getByRole('region', { name: 'The people behind every possibility.' });
    const images = banner.querySelectorAll('img');
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) {
      expect(image).toHaveAttribute('alt', '');
      expect(image.closest('[aria-hidden="true"]')).not.toBeNull();
    }
    // No portrait of a team member is used as a banner photo.
    for (const member of teamMembers) {
      if (!member.photo.url) continue;
      expect(banner.querySelector(`img[src="${member.photo.url}"]`)).toBeNull();
    }
  });
});
