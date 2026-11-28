import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaFrameProps } from '@/components/media/media-frame';
import { ARTICLE_PROSE } from '@/lib/blog/article-prose';
import { samplePost } from '@/lib/blog/sample-article';

/*
  The blog article, "Quiet Essay" (owner, 2026-11-27; AGENTS.md §11 item 32):
  one centred column — trail, title, standfirst, line of record, photograph,
  body, end matter, latest articles — with the body styled only by
  ARTICLE_PROSE, which the editor shares.
*/

const frames: MediaFrameProps[] = [];
vi.mock('@/components/media/media-frame', () => ({
  MediaFrame: (props: MediaFrameProps) => {
    frames.push(props);
    return <div data-testid="media-frame" />;
  },
}));

const { ArticleView } = await import('../article-view');

beforeEach(() => {
  frames.length = 0;
});

describe('ArticleView: the page', () => {
  it('has one article and one h1, the title exactly as written, with nothing above it', () => {
    const { container } = render(<ArticleView post={samplePost()} />);

    expect(container.querySelectorAll('article')).toHaveLength(1);
    const title = screen.getByRole('heading', { level: 1 });
    expect(title).toHaveTextContent(
      'Why a School Kit Changes a Whole Year for a Child in Rural Jharkhand',
    );
    // No label or overline before the title in its header.
    expect(title.previousElementSibling).toBeNull();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('shows no breadcrumb trail; its structured data is Home › Blog (owner, 2026-11-29)', () => {
    const { container } = render(<ArticleView post={samplePost()} />);
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull();

    const trail = Array.from(container.querySelectorAll('script[type="application/ld+json"]'))
      .map((script) => JSON.parse(script.textContent ?? '{}') as Record<string, unknown>)
      .find((data) => data['@type'] === 'BreadcrumbList') as
      { itemListElement: { name: string }[] } | undefined;
    expect(trail?.itemListElement.map((item) => item.name)).toEqual(['Home', 'Blog']);
  });

  it('shows the summary as a standfirst only when there is one', () => {
    const { unmount } = render(<ArticleView post={samplePost()} />);
    expect(screen.getByText(/What goes into a kit, what it costs/)).toBeInTheDocument();
    unmount();

    render(<ArticleView post={samplePost('bare')} />);
    expect(screen.queryByText(/What goes into a kit, what it costs/)).toBeNull();
  });

  it('gives one line of record: author, the date, and the reading time from 2 minutes', () => {
    const long = { ...samplePost(), content: 'word '.repeat(450) };
    const { container, unmount } = render(<ArticleView post={long} />);

    expect(screen.getByText('Sample author')).toBeInTheDocument();
    const time = container.querySelector('header time')!;
    expect(time).toHaveAttribute('dateTime', '2026-01-26T04:30:00.000Z');
    expect(time).toHaveTextContent('26 January 2026');
    expect(container.querySelector('header')).toHaveTextContent('2 min read');

    // What a screen reader hears: the dots are hidden from it, the spaces are
    // not, so the date and the reading time never run together ("…20262 min").
    const line = container.querySelector('header p:last-child')!.cloneNode(true) as HTMLElement;
    line.querySelectorAll('[aria-hidden="true"]').forEach((dot) => dot.remove());
    expect(line.textContent!.replace(/\s+/g, ' ').trim()).toBe(
      'Sample author 26 January 2026 2 min read',
    );
    unmount();

    // A short post: no "1 min read" noise.
    const short = render(<ArticleView post={samplePost('short')} />);
    expect(short.container.querySelector('header')).not.toHaveTextContent(/min read/);
  });

  it('loads the photograph first, at the column’s width, with its stored alt', () => {
    render(<ArticleView post={samplePost()} />);

    expect(frames).toHaveLength(1);
    expect(frames[0]).toMatchObject({
      aspect: 'hero',
      priority: true,
      sizes: '(min-width: 712px) 680px, calc(100vw - 2rem)',
      media: {
        url: '/images/campaign-school-kits-jharkhand.webp',
        alt: 'Children in a classroom holding their new school kits',
      },
    });
  });

  it('draws no photograph when the post has none', () => {
    render(<ArticleView post={samplePost('bare')} />);
    expect(frames).toHaveLength(0);
    expect(screen.queryByTestId('media-frame')).toBeNull();
  });

  it('styles the body with ARTICLE_PROSE, the editor’s own class', () => {
    const { container } = render(<ArticleView post={samplePost()} />);
    const body = container.querySelector('[data-article-body]')!;

    for (const token of ARTICLE_PROSE.split(' ')) expect(body).toHaveClass(token);
    expect(body.querySelector('h2')).toHaveTextContent('What a kit holds');
  });
});

describe('ArticleView: the end of the article', () => {
  it('files old tagged posts under their tags, and nothing when there are none', () => {
    const { container, unmount } = render(<ArticleView post={samplePost()} />);
    const footer = container.querySelector('article > footer')!;

    expect(footer).toHaveTextContent('Filed under Education, Health');
    expect(within(footer as HTMLElement).getByRole('link', { name: 'Education' })).toHaveAttribute(
      'href',
      '/blog?tag=education',
    );
    unmount();

    render(<ArticleView post={samplePost('bare')} />);
    expect(screen.queryByText(/Filed under/)).toBeNull();
  });

  it('ends with one Share and the quiet way to the open campaigns — no orange', () => {
    const { container } = render(<ArticleView post={samplePost()} />);

    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See open campaigns' })).toHaveAttribute(
      'href',
      '/campaigns',
    );
    // The owner's choice (2026-11-27): a green link, not a Donate button.
    expect(container.querySelector('.bg-action')).toBeNull();
    expect(screen.queryByRole('link', { name: /donate/i })).toBeNull();
  });

  it('lists the latest articles as text rows: an h2, then one h3 link each, never clamped', () => {
    render(<ArticleView post={samplePost()} />);
    const next = screen.getByRole('navigation', { name: 'Latest articles' });

    expect(within(next).getByRole('heading', { level: 2, name: 'Latest articles' })).toBeVisible();
    const rows = within(next).getAllByRole('heading', { level: 3 });
    expect(rows).toHaveLength(3);
    const longest = within(next).getByRole('link', {
      name: 'How Women in Ranchi Turned One Sewing Machine Each Into a Cooperative That Pays Each Month',
    });
    expect(longest).toHaveAttribute('href', '/blog/sample-related-cooperative');
    expect(next.querySelector('[class*="line-clamp"]')).toBeNull();
    expect(within(next).getByRole('link', { name: 'All articles' })).toHaveAttribute(
      'href',
      '/blog',
    );
    // Rows are list items, so the page keeps exactly one <article>.
    expect(next.querySelector('article')).toBeNull();
  });

  it('leaves the next reads out when there are none', () => {
    render(<ArticleView post={samplePost('bare')} />);
    expect(screen.queryByRole('navigation', { name: 'Latest articles' })).toBeNull();
  });

  it('never calls the next reads "Related" or "More from the blog"', () => {
    const { container } = render(<ArticleView post={samplePost()} />);
    expect(container).not.toHaveTextContent(/Related|More from the blog/);
  });
});
