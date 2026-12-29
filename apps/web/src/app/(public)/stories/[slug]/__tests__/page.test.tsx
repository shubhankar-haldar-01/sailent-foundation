import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { stories } from '@/lib/mock/stories';
import type { Campaign, Story } from '@/lib/mock/types';

const getStory = vi.fn<(slug: string) => Promise<Story | null>>();
const getStories = vi.fn<() => Promise<Story[]>>();
const getCampaign = vi.fn<(slug: string) => Promise<Campaign | null>>();

vi.mock('@/lib/content', () => ({
  getStory: (slug: string) => getStory(slug),
  getStories: () => getStories(),
  getCampaign: (slug: string) => getCampaign(slug),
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

import StoryDetailPage from '../page';

const story: Story = {
  ...stories[0]!,
  title: 'A New Beginning for Meera',
  location: 'Ranchi, Jharkhand',
  campaignSlug: null,
};

async function renderPage() {
  render(await StoryDetailPage({ params: Promise.resolve({ slug: story.slug }) }));
}

/*
  The story page's header as the programme page's (owner, 2026-12-08: "same
  header pacement i want in stories detail page"; chose "Under photo, no
  card"): the photograph first, then the title centred under it — still the
  page's one h1 — then the place and date centred (no reading time since
  2026-12-08), a hairline, and the story.
*/
describe('StoryDetailPage header', () => {
  beforeEach(() => {
    getStory.mockReset().mockResolvedValue(story);
    getStories.mockReset().mockResolvedValue([]);
    getCampaign.mockReset().mockResolvedValue(null);
  });

  it('opens with the photograph, then the title centred under it as the one h1', async () => {
    await renderPage();

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    const title = headings[0]!;
    expect(title).toHaveTextContent('A New Beginning for Meera');
    // The programme name's look: the section title, centred, a step larger,
    // with the marigold stroke under the last word.
    expect(title).toHaveClass('text-center', 'text-h2', 'font-semibold', 'text-title-ink');
    expect(title.querySelector('svg')).not.toBeNull();

    // Nothing above the photograph: it is the header's first child, with no
    // margin of its own, and the title comes after it.
    const header = title.closest('header')!;
    const photo = header.firstElementChild!;
    expect(photo).not.toBe(title);
    expect(photo).toHaveClass('mt-0');
    // A photograph, or the placeholder drawn when a story has none.
    expect(
      photo.querySelector('img, [role="img"]') ?? (photo.matches('[role="img"]') ? photo : null),
    ).not.toBeNull();
    expect(photo.nextElementSibling).toBe(title);
  });

  it('centres the facts under the title, then draws a hairline before the story', async () => {
    await renderPage();

    const title = screen.getByRole('heading', { level: 1 });
    const facts = title.nextElementSibling!;
    expect(facts).toHaveAttribute('data-story-facts');
    // Centred on a phone too (not the campaign page's corners).
    expect(facts).toHaveClass(
      'max-md:justify-center',
      'md:justify-center',
      'gap-x-5',
      'sm:gap-x-8',
    );
    expect(facts).not.toHaveClass('max-md:justify-between');
    expect(facts).toHaveTextContent('Ranchi,');
    expect(facts).toHaveTextContent('Jharkhand');
    expect(facts).toHaveTextContent('Published');
    // No reading time (owner, 2026-12-08: "remove this 5 min read Reading time"):
    // the place and the date only.
    expect(facts.children).toHaveLength(2);
    expect(screen.queryByText(/min read/)).toBeNull();
    expect(screen.queryByText('Reading time')).toBeNull();

    const rule = title.closest('header')!.nextElementSibling!;
    expect(rule).toHaveAttribute('data-story-rule');
    expect(rule).toHaveClass('border-t');
    expect(rule).toHaveAttribute('aria-hidden', 'true');
    // The story's chapters follow it.
    expect(screen.getByRole('heading', { level: 2, name: 'The challenge' })).toBeInTheDocument();
  });

  it("heads 'More stories' with the site's section heading", async () => {
    getStories.mockResolvedValue(stories);
    await renderPage();

    // Owner, 2026-12-08: "for this header More stories in stories detail page
    // use that header design" — the section title with the marigold stroke,
    // its line, and "View all stories" (SectionHeading).
    const heading = screen.getByRole('heading', { level: 2, name: 'More stories' });
    expect(heading).toHaveAttribute('id', 'more-stories');
    expect(heading).toHaveClass('font-semibold', 'text-title-ink', 'text-section');
    expect(heading).not.toHaveClass('font-normal');
    expect(heading.querySelector('svg')).not.toBeNull();
    expect(heading.nextElementSibling).toHaveTextContent(
      'Discover more stories of change, resilience and hope from the communities we work with.',
    );
    expect(screen.getByRole('link', { name: /View all stories/ })).toHaveAttribute(
      'href',
      '/stories',
    );
  });

  it("sets the chapter titles semibold, as the programme page's", async () => {
    await renderPage();

    // Owner, 2026-12-08: "The challenge, What we did, The journey, The outcome
    // should be little bolder these text like pregramm detal page headers text".
    const chapters = ['The challenge', 'What we did', 'The journey', 'The outcome'].filter(
      (name) => screen.queryByRole('heading', { level: 2, name }) !== null,
    );
    expect(chapters.length).toBeGreaterThan(0);
    for (const name of chapters) {
      const heading = screen.getByRole('heading', { level: 2, name });
      expect(heading).toHaveClass('font-semibold', 'text-xl', 'sm:text-2xl');
      expect(heading).not.toHaveClass('font-normal');
    }
  });
});
