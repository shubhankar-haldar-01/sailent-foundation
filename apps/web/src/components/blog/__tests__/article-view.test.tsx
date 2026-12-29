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
  (`article-glass`, in `styles/globals.css`) — on the page's own ground since
  2026-12-07, when the decorative glow behind it was removed. SINCE 2026-12-06 THE HEADER IS THE CAMPAIGN PAGE'S (owner:
  "just like campaign details page design … same should be in every detail
  page"): the title, the photograph across the page (no caption since 2026-12-07) and the
  author, date and reading time as facts sat ABOVE the card — since 2026-12-08
  the photograph first and the title centred under it, the facts gone and the
  date a capsule in the card, and the card holds
  the summary, the body and the end matter, 832px of text since 2026-12-07 (680px before). Nothing after it: no "Latest articles" (owner, the same day: "remove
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
  it('has one article and one h1, the title exactly as written, with only the photograph above it', () => {
    const { container } = render(<ArticleView post={samplePost()} />);

    expect(container.querySelectorAll('article')).toHaveLength(1);
    const title = screen.getByRole('heading', { level: 1 });
    expect(title).toHaveTextContent(
      'Why a School Kit Changes a Whole Year for a Child in Rural Jharkhand',
    );
    // No label or overline before the title: only the photograph, since
    // 2026-12-08 (owner: "do it with blog detail page now").
    expect(title.previousElementSibling?.tagName).toBe('FIGURE');
    expect(title.previousElementSibling!.previousElementSibling).toBeNull();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('opens with its title when the post has no photograph', () => {
    render(<ArticleView post={{ ...samplePost(), featuredImageUrl: null }} />);

    const title = screen.getByRole('heading', { level: 1 });
    expect(title.previousElementSibling).toBeNull();
    // No gap kept for a photograph that is not there.
    expect(title).not.toHaveClass('mt-8');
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

  /*
    Until 2026-12-07 the author, the date and the reading time were facts under
    the photograph. The owner then: "dont want this Development Admin Written
    by and 1 min read Reading time in blog details page", and the date moved
    into the card: "add these info - 29 November 2026 Published in this card
    with capsule design".
  */
  it('puts the date in a capsule at the top of the card — no author, no reading time', () => {
    const long = { ...samplePost(), content: 'word '.repeat(450) };
    const { container, unmount } = render(<ArticleView post={long} />);

    const card = container.querySelector('[data-article-card]')!;
    const capsule = card.querySelector('[data-article-date]')!;
    expect(card.firstElementChild).toBe(capsule);
    expect(capsule).toHaveClass('rounded-full', 'inline-flex');
    expect(capsule).toHaveTextContent(/^Published\s*26 January 2026$/);
    const time = capsule.querySelector('time')!;
    expect(time).toHaveAttribute('dateTime', '2026-01-26T04:30:00.000Z');
    expect(time).toHaveTextContent('26 January 2026');

    // Nothing under the photograph any more, and no author or reading time anywhere.
    const header = container.querySelector('article > header')!;
    expect(header.querySelector('ul')).toBeNull();
    expect(header.querySelector('time')).toBeNull();
    expect(container).not.toHaveTextContent(/Written by|Sample author|Reading time|min read/);
    expect(screen.queryByText('SA')).toBeNull();
    unmount();

    // A short post has no reading time either.
    const short = render(<ArticleView post={samplePost('short')} />);
    expect(short.container).not.toHaveTextContent(/min read/);
  });

  it('shows no date capsule for a post with no publication date', () => {
    const { container } = render(<ArticleView post={{ ...samplePost(), publishedAt: null }} />);
    expect(container.querySelector('[data-article-date]')).toBeNull();
    expect(container.querySelector('article > header > ul')).toBeNull();
  });

  it('opens with the campaign page’s header, then one glass card for the reading', () => {
    const { container } = render(<ArticleView post={samplePost()} />);

    // The header first, outside the card: since 2026-12-08 (owner: "do it with
    // blog detail page now") the photograph, with no margin of its own, then the
    // title centred under it in the story page's look — the section title at
    // text-h2 with the marigold stroke; no facts row since 2026-12-07 (the date
    // is in the card).
    const article = container.querySelector('article')!;
    expect(article).toHaveClass('@container');
    const header = article.firstElementChild!;
    expect(header.tagName).toBe('HEADER');
    const figure = header.firstElementChild!;
    expect(figure.tagName).toBe('FIGURE');
    // The photograph's frame takes no top margin (the page's padding is the gap).
    expect(frames[0]!.className).toContain('mt-0');
    expect(frames[0]!.className).not.toContain('mt-5');
    const title = within(header as HTMLElement).getByRole('heading', { level: 1 });
    expect(figure.nextElementSibling).toBe(title);
    expect(title).toHaveClass(
      'font-semibold',
      'text-title-ink',
      'text-h2',
      'text-center',
      'mx-auto',
      'max-w-[48rem]',
      'mt-8',
      'lg:mt-10',
    );
    expect(title.querySelector('svg')).not.toBeNull();
    expect(header.querySelector(':scope > ul')).toBeNull();

    const card = container.querySelector('[data-article-card]')!;
    expect(card.closest('header')).toBeNull();
    // This page's own card (owner, 2026-11-29): frosted glass, 24px corners
    // (20px on a phone) — not the site's standard card.
    expect(card).toHaveClass('article-glass', 'rounded-[1.25rem]', 'sm:rounded-3xl');
    expect(card).not.toHaveClass('card-standard');
    for (const part of [':scope > [data-article-body]', ':scope > footer']) {
      expect(card.querySelector(part), part).not.toBeNull();
    }
    // The date capsule opens the card, then the summary.
    expect(card.firstElementChild).toHaveAttribute('data-article-date');
    expect(card.firstElementChild!.nextElementSibling).toHaveTextContent(
      /What goes into a kit, what it costs/,
    );
    // 832px of text + the padding and border, centred; nothing breaks out of it. The
    // card is 20% wider since 2026-12-07 (owner: "make the blog content card 20 percent
    // increases width"): 914px, where it was 762px.
    const frame = card.parentElement!;
    expect(frame).toHaveClass('mx-auto', 'max-w-[57.125rem]');
    expect(container.querySelector('[class*="max-w-[60rem]"]')).toBeNull();
    // On paper it is the article alone (the utility drops its glass in print).
    expect(card).toHaveClass('print:rounded-none', 'print:p-0');
  });

  // Until 2026-12-07 a green and blue glow sat behind the card; the owner then: "it
  // should be this color #F9F9FC on the blog detail page background".
  it('draws no glow: the page is on its own ground, as every other page', () => {
    const { container } = render(<ArticleView post={samplePost()} />);
    expect(container.querySelector('[data-article-glow]')).toBeNull();
    expect(container.querySelector('.article-glow')).toBeNull();
    // Nothing paints a ground of its own around the article.
    expect(container.querySelector('[class*="gradient"]')).toBeNull();
  });

  it('loads the photograph first, across the page as the campaign page’s, with its stored alt', () => {
    render(<ArticleView post={samplePost()} />);

    // The only photograph on the page.
    expect(frames).toHaveLength(1);
    expect(frames[0]).toMatchObject({
      priority: true,
      sizes: '(max-width: 1440px) 100vw, 1360px',
      media: {
        url: '/images/campaign-school-kits-jharkhand.webp',
        alt: 'Children in a classroom holding their new school kits',
      },
    });
    // The campaign page's shape, rounded and inside the page's margins at every
    // width (owner, 2026-12-06: "the both side should free space"), wider from 1024px.
    for (const token of ['aspect-[1000/567]', 'rounded-xl', 'lg:aspect-[2.2/1]']) {
      expect(frames[0]!.className).toContain(token);
    }
    expect(frames[0]!.className).not.toContain('max-md:-mx-4');
    expect(frames[0]!.className).not.toContain('max-md:rounded-none');
  });

  // Until 2026-12-07 the library's caption showed under the photograph; the
  // owner then: "it should be not show in public website of the image caption".
  it('shows no caption under the photograph, even when the library holds one', () => {
    const { container } = render(
      <ArticleView
        post={{ ...samplePost(), featuredImageCaption: 'Kits handed out in Ranchi.' }}
      />,
    );
    expect(container.querySelector('article > header > figure')).not.toBeNull();
    expect(container.querySelector('article > header > figure > figcaption')).toBeNull();
    expect(container).not.toHaveTextContent('Kits handed out in Ranchi.');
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
    const footer = container.querySelector('[data-article-card] > footer')!;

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
    const footer = container.querySelector('[data-article-card] > footer') as HTMLElement;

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
    const card = container.querySelector('[data-article-card]')!;
    expect(card.nextElementSibling).toBeNull();
    expect(card.lastElementChild!.tagName).toBe('FOOTER');
  });
});
