import { render, screen, within } from '@testing-library/react';
import { Heart } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import type { BannerPhoto } from '@/lib/page-banners';

vi.mock('next/image', () => ({
  default: ({ priority, fetchPriority: _f, fill: _fill, ...props }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element -- a test stub standing in for next/image
    <img
      {...(props as React.ImgHTMLAttributes<HTMLImageElement>)}
      data-priority={priority ? 'true' : undefined}
    />
  ),
}));

import { BANNER_BUTTON, PageBanner } from '../page-banner';

const photo = (name: string): BannerPhoto => ({
  url: `/images/${name}.webp`,
  width: null,
  height: null,
});

function show(props: Partial<React.ComponentProps<typeof PageBanner>> = {}) {
  return render(
    <PageBanner
      id="test-title"
      breadcrumbs={[
        { name: 'Home', path: '/' },
        { name: 'About us', path: '/about' },
      ]}
      eyebrow="Who we are"
      eyebrowIcon={Heart}
      title={['Real people.', 'Lasting change.']}
      lead="We work with communities."
      actions={
        <>
          <button type="button">See our programs</button>
          <button type="button">Meet our team</button>
        </>
      }
      photos={[photo('one')]}
      {...props}
    />,
  );
}

/*
  The interior pages' hero, as the owner's reference (2026-12-05; AGENTS.md
  §11 item 59): the photo fills the hero, a black shade over its left side,
  the words in white on it — at every width, a phone included.
*/
describe('PageBanner', () => {
  it('is a region named by its one h1, whose two lines read as one sentence', () => {
    show();
    const region = screen.getByRole('region', { name: 'Real people. Lasting change.' });
    const heading = within(region).getByRole('heading', { level: 1 });
    expect(heading).toHaveAttribute('id', 'test-title');
    expect(heading).toHaveTextContent('Real people. Lasting change.');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole('navigation')).toBeNull();
    expect(document.querySelector('script[type="application/ld+json"]')?.textContent).toContain(
      'BreadcrumbList',
    );
  });

  it('sets the headline heavy and white on the photo, with the marigold stroke under its last word', () => {
    show();
    const heading = screen.getByRole('heading', { level: 1 });
    // Poppins 700, these heroes only (the owner chose "Bold like the reference").
    expect(heading).toHaveClass('font-product', 'font-bold');
    // White letters with a shadow of their own; nothing laid over the photo.
    const words = document.querySelector('[data-banner-words]')!;
    expect(words).toHaveClass('text-white');
    expect(words.className).toMatch(/text-shadow/);
    const [first, second] = heading.querySelectorAll(':scope > span');
    expect(first).toHaveClass('block');
    expect(first).toHaveTextContent('Real people.');
    expect(second).toHaveClass('block');
    expect(second!.className).not.toMatch(/text-primary|text-foreground/);
    const stroke = second!.querySelector('svg');
    expect(stroke).toHaveAttribute('aria-hidden', 'true');
    expect(stroke).toHaveClass('text-highlight');
    // Under the last word only.
    expect(stroke!.parentElement).toHaveTextContent(/^change\.$/);
  });

  it('underlines a one-word second line whole', () => {
    show({ title: ['Come', 'together.'] });
    const stroke = screen.getByRole('heading', { level: 1 }).querySelector('svg')!;
    expect(stroke.parentElement).toHaveTextContent(/^together\.$/);
  });

  it('shows the tag in capitals with its icon, the one line, and the buttons — no list of facts', () => {
    show();
    const region = screen.getByRole('region', { name: 'Real people. Lasting change.' });
    const tag = within(region).getByText('Who we are');
    expect(tag).toHaveClass('uppercase', 'rounded-full');
    expect(tag.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(within(region).getByText('We work with communities.')).toBeInTheDocument();
    expect(
      within(region)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['See our programs', 'Meet our team']);
    expect(within(region).queryByRole('list')).toBeNull();
  });

  it('fills the whole hero with the one photo, a black shade over its left side', () => {
    // Owner, 2026-12-05: "it should only the image in full width" (inside the
    // margins), then "add these black shade in corner like this".
    show({ photos: [photo('one'), photo('two')] });
    const frames = [...document.querySelectorAll('[data-banner-photo]')];
    expect(frames).toHaveLength(1);
    const [frame] = frames;
    expect(frame!.querySelector('img')).toHaveAttribute('src', '/images/one.webp');
    expect(frame!.querySelector('img')).toHaveAttribute(
      'sizes',
      '(min-width: 1400px) 1320px, 100vw',
    );
    expect(frame).toHaveClass('absolute', 'inset-0');
    // The photo itself is not faded or tinted.
    expect(frame!.className).not.toMatch(/mask-|hidden|w-\[|opacity-/);
    // The shade: over the photo, under the words, decoration, darkest at the left.
    const shade = document.querySelector('[data-banner-shade]')!;
    expect(shade).toHaveAttribute('aria-hidden', 'true');
    expect(shade).toHaveClass('absolute', 'inset-0', 'pointer-events-none');
    expect(shade.className).toMatch(/linear-gradient\(90deg,rgb\(0_0_0\/0\.7/);
    expect(shade.className).toMatch(/radial-gradient\(ellipse_\d+%_80%_at_0%_100%/);
    expect(frame!.compareDocumentPosition(shade) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector('[data-banner-words] [data-banner-shade]')).toBeNull();
    // Only the first photo: a second is never shown.
    expect(document.querySelector('img[src="/images/two.webp"]')).toBeNull();
  });

  it('has no ground of its own behind a photo, and a dark one while the photo loads', () => {
    const { unmount } = show();
    const card = document.querySelector('[data-banner-card]')!;
    expect(card.className).not.toMatch(/\bbg-|color-mix|ring-/);
    expect(card.querySelector('.bg-highlight\\/10')).toBeNull();
    unmount();

    show({ photos: [], photosLoading: true });
    expect(document.querySelectorAll('img')).toHaveLength(0);
    expect(document.querySelector('[data-banner-shade]')).toBeNull();
    // White words need a dark ground until the photo arrives.
    expect(document.querySelector('[data-banner-card]')!.className).toMatch(/bg-\[oklch\(0\.3/);
  });

  it('keeps the photo decorative, and draws no heart doodles', () => {
    show();
    for (const image of document.querySelectorAll('img')) {
      expect(image).toHaveAttribute('alt', '');
      expect(image.closest('[aria-hidden="true"]')).not.toBeNull();
    }
    // Owner, 2026-12-05: "remove these design from every hero sections images".
    expect(document.querySelector('[data-banner-doodles]')).toBeNull();
    expect(document.querySelector('[data-banner-card] .text-cta')).toBeNull();
    expect(document.querySelector('[data-banner-card] [stroke-dasharray]')).toBeNull();
  });

  it('keeps the words to 40% of the hero, with less text on a phone', () => {
    // Owner, 2026-12-05: "its cover the hero section image almost 70 percent
    // wide so make them in 40 and text should less".
    show();
    const words = document.querySelector('[data-banner-words]')!;
    expect(words).toHaveClass('w-[40%]', 'min-w-[9.5rem]', 'sm:min-w-0');
    expect(words.className).not.toMatch(/(sm|lg|xl):w-\[/);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.className).toContain('text-[clamp(0.75rem,9.4cqi,3rem)]');
    // The sentence is not shown on a phone.
    expect(screen.getByText('We work with communities.')).toHaveClass('hidden', 'sm:block');
    // The buttons: pills, the column's width and one under the other on a
    // phone, 32px below 1024px, 44px to touch on a touch screen.
    expect(BANNER_BUTTON).toContain('rounded-full');
    expect(BANNER_BUTTON).toContain('max-sm:w-full');
    // Owner, 2026-12-05: "the buttons are little higher size … make the
    // smaller and also make sure the design of the button should be align":
    // 28px with 10px words on a phone, one width, stacked until they fit.
    expect(BANNER_BUTTON).toContain('max-sm:h-7');
    expect(BANNER_BUTTON).toContain('max-sm:text-[0.625rem]');
    const group = screen.getByRole('button', { name: 'See our programs' }).parentElement!;
    expect(group).toHaveClass('grid', 'grid-cols-1', 'sm:w-max', 'xl:flex', 'xl:flex-row');
    expect(BANNER_BUTTON).toContain('max-lg:h-8');
    expect(BANNER_BUTTON).toContain('pointer-coarse:max-lg:touch-target');
  });

  it('keeps the headline to two rows: each of its lines on one row', () => {
    // Owner, 2026-12-05: "this text from the hero section should be in two
    // rows only complete".
    show({ title: ['Support causes that', 'create real change'] });
    const lines = screen.getByRole('heading', { level: 1 }).querySelectorAll(':scope > span');
    expect(lines).toHaveLength(2);
    for (const line of lines) expect(line).toHaveClass('block', 'whitespace-nowrap');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Support causes that create real change',
    );
  });
});
