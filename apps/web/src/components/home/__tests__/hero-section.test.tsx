import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { HeroSection } from '@/components/home/hero-section';
import { campaigns } from '@/lib/mock/campaigns';
import type { Campaign } from '@/lib/mock/types';

// The hero's photograph is a next/image; a plain img keeps the test about the hero.
vi.mock('next/image', () => ({
  default: ({
    fill: _fill,
    priority: _priority,
    fetchPriority: _f,
    ...props
  }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element -- a test stub standing in for next/image
    <img {...(props as React.ImgHTMLAttributes<HTMLImageElement>)} />
  ),
}));

const open: Campaign = {
  ...campaigns[0]!,
  status: 'active',
  donation: { state: 'open' },
  // Paise, as the API sends them: ₹10,00,000 and ₹4,50,250.
  goalAmount: 100_000_000,
  amountRaised: 45_025_000,
  donorCount: 321,
};
const { progress: _progress, ...openWithoutProgress } = open;
const featuredOpen: Campaign = {
  ...openWithoutProgress,
  slug: 'educate-rural-children',
  title: 'Educate Rural Children',
};
const paused: Campaign = {
  ...featuredOpen,
  slug: 'paused-one',
  title: 'A paused campaign',
  status: 'paused',
};
const ended: Campaign = {
  ...featuredOpen,
  slug: 'ended-one',
  title: 'An ended campaign',
  donation: { state: 'ended' },
};

const clinic: Campaign = {
  ...featuredOpen,
  slug: 'mobile-health-clinic',
  title: 'Mobile health clinic',
  shortDescription: 'A doctor, a nurse and a pharmacist, twice a week.',
  cover: {
    seed: 'clinic',
    alt: 'The clinic van at a village school',
    url: '/images/campaign-clinic.webp',
  },
};
const water: Campaign = { ...clinic, slug: 'water', title: 'Clean water for Kalahandi' };

const slidesOf = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[aria-roledescription="slide"]'));

describe('HeroSection: campaigns only (owner, 2026-12-03)', () => {
  it('is no hero at all with nothing ticked, and the page keeps its title', () => {
    const { container } = render(<HeroSection />);
    expect(container.querySelector('section')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Sailent Foundation');
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('sr-only');
  });

  it('is no hero when every ticked campaign is closed', () => {
    const { container } = render(<HeroSection heroCampaigns={[paused, ended]} />);
    expect(container.querySelector('section')).toBeNull();
  });

  it('holds no static slide: no foundation headline, photograph or "Donate now"', () => {
    const { container } = render(<HeroSection heroCampaigns={[clinic, water]} />);
    expect(container).not.toHaveTextContent(/Every child deserves|Donate now|See our work/);
    expect(container.innerHTML).not.toMatch(/hero-banner/);
    expect(slidesOf(container)).toHaveLength(2);
  });

  it('is one card with no slide controls for one campaign', () => {
    const { container } = render(<HeroSection heroCampaigns={[clinic]} />);
    expect(container.querySelector('section')).toHaveAttribute('data-hero-mode', 'campaign');
    expect(slidesOf(container)).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /Pause slides|Next slide/ })).toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Mobile health clinic');
  });

  it('is slides, in the order given, for several campaigns; closed ones passed over', () => {
    const { container } = render(<HeroSection heroCampaigns={[clinic, paused, ended, water]} />);
    const section = container.querySelector('section')!;
    expect(section).toHaveAttribute('data-hero-mode', 'slides');
    expect(section).toHaveAttribute('aria-roledescription', 'carousel');
    expect(slidesOf(container).map((slide) => slide.getAttribute('aria-label'))).toEqual([
      '1 of 2: Mobile health clinic',
      '2 of 2: Clean water for Kalahandi',
    ]);
    expect(slidesOf(container)[0]).toHaveAttribute('data-active');
  });

  it('shows five campaigns at most, the first five in order', () => {
    const many = Array.from({ length: 7 }, (_, index) => ({
      ...clinic,
      slug: `campaign-${index + 1}`,
      title: `Campaign ${index + 1}`,
    }));
    const { container } = render(<HeroSection heroCampaigns={many} />);
    const labels = slidesOf(container).map((slide) => slide.getAttribute('aria-label'));
    expect(labels).toEqual([1, 2, 3, 4, 5].map((n) => `${n} of 5: Campaign ${n}`));
  });

  it('gives each campaign its slide: photo, title with no label above it, story, donate, progress', () => {
    const { container } = render(<HeroSection heroCampaigns={[clinic]} />);
    const section = container.querySelector<HTMLElement>('section')!;
    const title = within(section).getByRole('heading', { level: 2 });
    expect(title).toHaveTextContent('Mobile health clinic');
    // Ink on the light card: `cn()` once took `text-display-hero` for a colour and
    // dropped the headline's colour class (packages/ui `cn.ts`).
    expect(title).toHaveClass('text-foreground', 'text-display-hero');
    // No "Featured campaign" (or any) label (owner: "why you mention text").
    expect(section).not.toHaveTextContent(/featured campaign/i);
    expect(section.querySelector('.uppercase')).toBeNull();
    expect(section).toHaveTextContent('A doctor, a nurse and a pharmacist, twice a week.');
    expect(
      within(section).getByRole('img', { name: 'The clinic van at a village school' }),
    ).toHaveAttribute('src', '/images/campaign-clinic.webp');
    expect(within(section).getByRole('link', { name: /Donate to this campaign/ })).toHaveAttribute(
      'href',
      '/campaigns/mobile-health-clinic#give',
    );
    expect(within(section).getByRole('link', { name: 'See all campaigns' })).toHaveAttribute(
      'href',
      '/campaigns',
    );
    const card = section.querySelector<HTMLElement>('[data-hero-campaign]')!;
    expect(card).toHaveTextContent(/₹4,50,250 raised of ₹10,00,000/);
    expect(card).toHaveTextContent('321 donors');
    expect(within(card).queryByRole('link')).toBeNull();
  });

  it('shows donors from five up, as the donation card does, and none below', () => {
    const { container, rerender } = render(
      <HeroSection heroCampaigns={[{ ...clinic, donorCount: 5 }]} />,
    );
    expect(container.querySelector('[data-hero-campaign]')).toHaveTextContent('5 donors');
    rerender(<HeroSection heroCampaigns={[{ ...clinic, donorCount: 4 }]} />);
    expect(container.querySelector('[data-hero-campaign]')).not.toHaveTextContent(/donor/);
  });

  it('sets a long title a size down, still in ink', () => {
    const long = { ...clinic, title: 'Keep the mobile health clinic running in Bastar district' };
    render(<HeroSection heroCampaigns={[long]} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveClass('text-h1', 'text-foreground');
  });

  it('is a light card with the photograph as it is: no violet, no fade', () => {
    const { container } = render(<HeroSection heroCampaigns={[clinic]} />);
    expect(container.innerHTML).not.toMatch(/bg-brand-900|text-brand-100|text-white/);
    expect(container.innerHTML).not.toMatch(/mask-image|bg-gradient|from-black|to-transparent/);
  });
});
