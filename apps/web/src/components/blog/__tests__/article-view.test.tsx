import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { MediaFrameProps } from '@/components/media/media-frame';
import { ARTICLE_PROSE } from '@/lib/blog/article-prose';
import { samplePost } from '@/lib/blog/sample-article';
import { siteConfig } from '@/lib/site-config';

/*
  The blog article is A GLASS CARD ON A SOFT GLOW (owner, 2026-11-29: "make the
  card design more elegant and modern … nexus like design"; chose "Soft glow
  and glass card"; AGENTS.md §11 item 32): the article is a frosted card
  (`article-glass`, in `styles/globals.css`) over a decorative glow
  (`article-glow`), holding one column — title, summary, one line of record,
  the photograph at the text's width with its caption, the body and the end
  matter. Nothing after it: no "Latest articles" (owner, the same day: "remove
  this section"). The body is styled only by ARTICLE_PROSE, which the editor
  shares.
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

  it('gives one line of record: the author, the date and the reading time — no initials disc', () => {
    const long = { ...samplePost(), content: 'word '.repeat(450) };
    const { container, unmount } = render(<ArticleView post={long} />);

    const time = container.querySelector('header time')!;
    expect(time).toHaveAttribute('dateTime', '2026-01-26T04:30:00.000Z');
    expect(time).toHaveTextContent('26 January 2026');
    // One paragraph holds all three, and nothing stands in for a portrait.
    const record = time.closest('p')!;
    expect(within(record).getByText('Sample author')).toBeInTheDocument();
    expect(screen.queryByText('SA')).toBeNull();
    expect(container.querySelector('header .rounded-full')).toBeNull();

    // What a screen reader hears: the dots are hidden from it, the spaces are
    // not, so the date and the reading time never run together ("…20262 min").
    const line = record.cloneNode(true) as HTMLElement;
    line.querySelectorAll('[aria-hidden="true"]').forEach((dot) => dot.remove());
    expect(line.textContent!.replace(/\s+/g, ' ').trim()).toBe(
      'Sample author 26 January 2026 2 min read',
    );
    unmount();

    // A short post says so too (since 2026-11-29).
    const short = render(<ArticleView post={samplePost('short')} />);
    expect(short.container.querySelector('header')).toHaveTextContent('1 min read');
  });

  it('is one glass card: the article itself, rounded, holding every part', () => {
    const { container } = render(<ArticleView post={samplePost()} />);

    const card = container.querySelector('article')!;
    // This page's own card (owner, 2026-11-29): frosted glass, 24px corners
    // (20px on a phone) — not the site's standard card.
    expect(card).toHaveClass('article-glass', 'rounded-[1.25rem]', 'sm:rounded-3xl');
    expect(card).not.toHaveClass('card-standard');
    for (const part of [
      ':scope > header',
      ':scope > figure',
      ':scope > [data-article-body]',
      ':scope > footer',
    ]) {
      expect(card.querySelector(part), part).not.toBeNull();
    }
    // 680px of text + the padding and border, centred; nothing breaks out of it.
    const frame = card.parentElement!;
    expect(frame).toHaveClass('mx-auto', 'max-w-[47.625rem]');
    expect(container.querySelector('[class*="max-w-[60rem]"]')).toBeNull();
    // On paper it is the article alone (the utility drops its glass in print).
    expect(card).toHaveClass('print:rounded-none', 'print:p-0');
  });

  it('puts one glow behind the card, as decoration only', () => {
    const { container } = render(<ArticleView post={samplePost()} />);

    const glows = container.querySelectorAll('[data-article-glow]');
    expect(glows).toHaveLength(1);
    const glow = glows[0]!;
    expect(glow).toHaveClass('article-glow');
    expect(glow).toHaveAttribute('aria-hidden', 'true');
    expect(glow).toBeEmptyDOMElement();
    // Behind the content, in the page's own stacking context; never inside the card.
    expect(glow.parentElement).toHaveClass('relative', 'isolate');
    expect(glow.closest('article')).toBeNull();
  });

  it('loads the photograph first, at the width of the text, with its stored alt', () => {
    render(<ArticleView post={samplePost()} />);

    // The only photograph on the page.
    expect(frames).toHaveLength(1);
    expect(frames[0]).toMatchObject({
      aspect: 'video',
      priority: true,
      sizes:
        '(min-width: 1024px) 680px, (min-width: 768px) calc(100vw - 8.125rem), (min-width: 640px) calc(100vw - 6.125rem), calc(100vw - 4.625rem)',
      media: {
        url: '/images/campaign-school-kits-jharkhand.webp',
        alt: 'Children in a classroom holding their new school kits',
      },
    });
    // The site's own 12px corners (the frame's default), nothing of its own.
    expect(frames[0]!.rounded).toBeUndefined();
    expect(frames[0]!.className).toBeUndefined();
  });

  it('shows the library caption under the photograph only when there is one', () => {
    const { container, unmount } = render(
      <ArticleView
        post={{ ...samplePost(), featuredImageCaption: 'Kits handed out in Ranchi.' }}
      />,
    );
    expect(container.querySelector('article > figure > figcaption')).toHaveTextContent(
      'Kits handed out in Ranchi.',
    );
    unmount();

    const bare = render(<ArticleView post={{ ...samplePost(), featuredImageCaption: null }} />);
    expect(bare.container.querySelector('article > figure > figcaption')).toBeNull();
  });

  it('draws a quote with its speaker as one figure, and a quote alone as a quote', () => {
    const content = [
      '> She asks to read out her answers now.',
      '— Mrs. Kumari, class teacher',
      'Between them.',
      '> A quote with nobody named.',
    ].join('\n\n');
    const { container } = render(<ArticleView post={{ ...samplePost(), content }} />);
    const body = container.querySelector('[data-article-body]')!;

    const pull = body.querySelector(':scope > figure')!;
    expect(pull.querySelector('blockquote')).toHaveTextContent(
      'She asks to read out her answers now.',
    );
    expect(pull.querySelector('figcaption')).toHaveTextContent('— Mrs. Kumari, class teacher');
    // The name is not also left as a paragraph of its own.
    expect(body.querySelectorAll(':scope > p')).toHaveLength(1);
    expect(body.querySelectorAll(':scope > blockquote')).toHaveLength(1);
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

  it('ends with the share bar alone — no LinkedIn, no "See open campaigns", no orange', () => {
    const { container } = render(<ArticleView post={samplePost()} />);
    const footer = container.querySelector('article > footer') as HTMLElement;

    // The share bar (owner, 2026-11-29, from a reference image), inside the card's end.
    const bar = within(footer).getByRole('group', { name: 'Share this article' });
    expect(within(bar).getAllByRole('link')).toHaveLength(3);
    expect(within(bar).getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    // Each network link carries THIS article's public address.
    const address = encodeURIComponent(`${siteConfig.url}/blog/${samplePost().slug}`);
    for (const link of within(bar).getAllByRole('link')) {
      expect(link.getAttribute('href')).toContain(address);
    }
    // No hairline above it: the bar is its own divider.
    expect(footer).not.toHaveClass('border-t');

    // Removed (owner, 2026-11-29: "remove the linkedin icon and the See open campaigns").
    expect(screen.queryByRole('link', { name: /LinkedIn/ })).toBeNull();
    expect(screen.queryByRole('link', { name: 'See open campaigns' })).toBeNull();
    // The bar is the last thing in the card's end.
    expect(footer.lastElementChild).toBe(bar);
    // No Donate button and no orange (owner, 2026-11-27).
    expect(container.querySelector('.bg-action')).toBeNull();
    expect(screen.queryByRole('link', { name: /donate/i })).toBeNull();
  });

  it('ends there: no "Latest articles" or other next reads, even when the API sends some', () => {
    const post = samplePost();
    // The sample still carries three other posts; the page shows none of them.
    expect(post.related).toHaveLength(3);
    const { container } = render(<ArticleView post={post} />);

    expect(screen.queryByRole('navigation', { name: 'Latest articles' })).toBeNull();
    expect(container).not.toHaveTextContent(
      /Latest articles|All articles|Related|More from the blog/,
    );
    for (const other of post.related) {
      expect(screen.queryByText(other.title)).toBeNull();
      expect(container.querySelector(`a[href="/blog/${other.slug}"]`)).toBeNull();
    }
    // The card is the last thing on the page, and its footer the last thing in it.
    const card = container.querySelector('article')!;
    expect(card.nextElementSibling).toBeNull();
    expect(card.lastElementChild!.tagName).toBe('FOOTER');
  });
});
