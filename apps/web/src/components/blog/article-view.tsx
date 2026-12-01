import * as React from 'react';
import { Fragment } from 'react';
import Link from 'next/link';
import { formatDate } from '@sailent/ui';

import { ShareArticle } from '@/components/blog/share-article';
import { PageShell } from '@/components/layout/page-shell';
import { MediaFrame } from '@/components/media/media-frame';
import { BreadcrumbData } from '@/components/sections/breadcrumb-data';
import { ARTICLE_PROSE } from '@/lib/blog/article-prose';
import {
  parseMarkdownBlocks,
  quoteSpeaker,
  renderInline,
  renderMarkdownBlock,
} from '@/lib/blog/markdown';
import { countWords, readingStats } from '@/lib/blog/reading-time';
import { canonicalUrl } from '@/lib/seo/metadata';
import type { BlogPostDetail } from '@/lib/content';

/**
 * A blog article: A GLASS CARD ON A SOFT GLOW (owner, 2026-11-29: "make the
 * card design more elegant and modern and card and background of the card
 * design make nexus like design"; chose "Soft glow and glass card" — after the
 * same day's "the content should be in card design"; AGENTS.md §11 item 32).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE ARTICLE IS THE CARD: frosted glass with 24px corners, a light edge and a
 * soft neutral shadow (`article-glass`), over a green and blue glow — the
 * logo's two colours — at the top of the page (`article-glow`); both live in
 * `styles/globals.css`. THIS PAGE'S OWN EXCEPTION to DESIGN.md's "no colour
 * wash" and "Only-What-Floats": do not copy it to another page without the
 * owner. Inside the card, one column and one left edge — 680px of text from
 * 1024px, the card's padding around it.
 *   - The header: the category when a post has one, the title at the Headline
 *     token, the summary, and ONE line of record — the author, the date and
 *     "N min read". No initials disc.
 *   - The photograph is the width of the text, 16:9, with 12px corners and the
 *     library's caption under it when it has one.
 *   - The body is styled by `ARTICLE_PROSE` alone — the same string the admin
 *     editor uses — so the writer sees what readers see. The one addition
 *     here: a quote followed by "— Name" is one figure, the name under the
 *     quote (`quoteSpeaker`, as a campaign story does); the editor shows the
 *     name as the line it is.
 *   - The end, inside the card: the share bar (`ShareArticle`: "Share this
 *     article" and round buttons for Facebook, X, WhatsApp and Copy
 *     link — owner, 2026-11-29, from a reference image), and nothing else: no
 *     LinkedIn button and no "See open campaigns" link (owner, the same day:
 *     "remove the linkedin icon and the See open campaigns"), no orange on the
 *     page. Nothing after the card: the "Latest articles" list was removed
 *     (owner, 2026-11-29: "remove this section").
 *   - On paper the card and the glow are dropped: no border, ground, shadow
 *     or padding.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Both the page (`app/(public)/blog/[slug]/page.tsx`) and the development
 * preview (`app/dev/article/page.tsx`) render this, so what is checked there is
 * what ships.
 */
export function ArticleView({ post }: { post: BlogPostDetail }) {
  const { minutes } = readingStats(countWords(post.content));
  // On every post, a short one too (since 2026-11-29).
  const readTime = `${Math.max(1, minutes)} min read`;
  const caption = post.featuredImageCaption?.trim() || null;

  return (
    /*
      FOCUS NEVER HIDDEN UNDER THE STICKY HEADER (WCAG 2.4.11): every link and
      button in the article carries the header's offset as its scroll margin,
      so one focused from the keyboard while under the header is scrolled out
      from under it. On these controls only — a site-wide scroll-padding was
      tried and reverted (tokens.css): it moved other pages' anchors and made
      the page jump when focus entered the header itself.
    */
    <div className="relative isolate pb-16 pt-8 md:pb-24 md:pt-12 print:p-0 [&_:is(a,button)]:scroll-mt-[calc(var(--header-offset)_+_1rem)]">
      {/* The glow behind the card: decoration only, at the top of the page. */}
      <div aria-hidden="true" data-article-glow="" className="article-glow" />
      <PageShell className="print:px-0">
        {/* No visible trail (owner, 2026-11-29: "i dont want this navigation in
            public website"); its structured data, Home › Blog, stays. */}
        <BreadcrumbData
          entries={[
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
          ]}
        />

        {/*
          THE CARD. 47.625rem = 680px of text + 40px of padding each side + the
          two 1px borders, so from 1024px the lines break exactly where the
          admin editor's do (its form is sized the same way). Below that the
          card takes the page's width and the padding steps down.
        */}
        <div className="mx-auto max-w-[47.625rem] print:max-w-none">
          <article
            data-print="article"
            className="article-glass rounded-[1.25rem] p-5 sm:rounded-3xl sm:p-8 md:p-10 print:rounded-none print:p-0"
          >
            <header>
              {post.categoryName ? (
                <p className="text-body-sm text-primary mb-3 font-semibold">{post.categoryName}</p>
              ) : null}
              {/* Exactly as the admin wrote it, at the Headline token. */}
              <h1 className="text-h1 text-foreground wrap-break-word text-balance">{post.title}</h1>

              {post.excerpt ? (
                <p className="text-body-lg text-muted-foreground mt-4 text-pretty">
                  {post.excerpt}
                </p>
              ) : null}

              {post.authorName || post.publishedAt ? (
                <p className="text-body-sm text-muted-foreground mt-5 tabular-nums">
                  {/*
                    ONE LINE OF RECORD: the name, the date, the reading time.
                    On a phone the name takes its own line and its separator is
                    hidden, so no "·" is ever stranded at a line's edge.

                    Only the DOT is hidden from screen readers; the spaces stay
                    outside it, or "26 January 2026" and "3 min read" would be
                    read as one run ("…20263 min read").
                  */}
                  {post.authorName ? (
                    <span className="text-foreground block font-medium md:inline">
                      {post.authorName}
                    </span>
                  ) : null}
                  {post.authorName && post.publishedAt ? (
                    <>
                      {' '}
                      <span aria-hidden="true" className="hidden md:inline">
                        ·
                      </span>{' '}
                    </>
                  ) : null}
                  {post.publishedAt ? (
                    <span className="whitespace-nowrap">
                      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>{' '}
                      <span aria-hidden="true">·</span> {readTime}
                    </span>
                  ) : null}
                </p>
              ) : null}
            </header>

            {post.featuredImageUrl ? (
              <figure className="mt-8 md:mt-10 print:break-inside-avoid">
                <MediaFrame
                  media={{
                    seed: `blog-${post.slug}`,
                    url: post.featuredImageUrl,
                    alt: post.featuredImageAlt ?? '',
                  }}
                  aspect="video"
                  // The page's largest paint: fetched first, at the column's real width.
                  priority
                  // Inside the card: its padding, border and the page's gutter come off.
                  sizes="(min-width: 1024px) 680px, (min-width: 768px) calc(100vw - 8.125rem), (min-width: 640px) calc(100vw - 6.125rem), calc(100vw - 4.625rem)"
                />
                {caption ? (
                  <figcaption className="text-body-sm text-muted-foreground mt-3">
                    {caption}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}

            {/*
              The body. Every element comes from the blog renderer
              (`renderMarkdownBlock`, `renderInline`), never from HTML, so nothing
              an author typed can become markup (`lib/blog/markdown.tsx`).
            */}
            <div data-article-body="" className={`${ARTICLE_PROSE} mt-8 md:mt-10`}>
              <ArticleBody source={post.content} />
            </div>

            <footer className="mt-10 md:mt-12">
              {post.tags.length > 0 ? (
                <p className="text-body-sm text-muted-foreground mb-5">
                  Filed under{' '}
                  {post.tags.map((tag, index) => (
                    <Fragment key={tag.slug}>
                      {index > 0 ? ', ' : null}
                      <Link
                        href={`/blog?tag=${tag.slug}`}
                        className="text-primary underline decoration-1 underline-offset-[0.18em] hover:decoration-2"
                      >
                        {tag.name}
                      </Link>
                    </Fragment>
                  ))}
                </p>
              ) : null}

              {/*
                THE END: the share bar alone (owner, 2026-11-29, from a reference
                image: a rounded panel with round network buttons). No "See open
                campaigns" link under it (owner, the same day: "remove … the See
                open campaigns"), and no Donate box or orange here.
              */}
              <ShareArticle
                title={post.title}
                path={`/blog/${post.slug}`}
                url={canonicalUrl(`/blog/${post.slug}`)}
              />
            </footer>
          </article>
          {/* The page ends with the card: no "Latest articles" under it
              (owner, 2026-11-29: "remove this section"). */}
        </div>
      </PageShell>
    </div>
  );
}

/**
 * The body's blocks, as `renderMarkdown` draws them, except that a quote
 * followed by the line naming its speaker becomes one figure: the quote and,
 * under it, the name (`quoteSpeaker`).
 */
function ArticleBody({ source }: { source: string | null }) {
  const blocks = parseMarkdownBlocks(source);
  const out: React.ReactNode[] = [];
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index]!;
    const speaker = block.type === 'quote' ? quoteSpeaker(blocks[index + 1]) : null;
    if (block.type === 'quote' && speaker !== null) {
      out.push(
        <figure key={index}>
          {renderMarkdownBlock(block, index)}
          <figcaption>— {renderInline(speaker, `speaker-${index}`)}</figcaption>
        </figure>,
      );
      index += 1;
    } else {
      out.push(renderMarkdownBlock(block, index));
    }
  }
  return <>{out}</>;
}
