import { Fragment } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatDate } from '@sailent/ui';

import { LatestArticles } from '@/components/blog/latest-articles';
import { ShareArticle } from '@/components/blog/share-article';
import { PageShell } from '@/components/layout/page-shell';
import { MediaFrame } from '@/components/media/media-frame';
import { BreadcrumbData } from '@/components/sections/breadcrumb-data';
import { ARTICLE_PROSE } from '@/lib/blog/article-prose';
import { renderMarkdown } from '@/lib/blog/markdown';
import { countWords, readingStats } from '@/lib/blog/reading-time';
import type { BlogPostDetail } from '@/lib/content';

/** "N min read" appears from 2 minutes (about 300 words). "1 min read" on every short post is noise. */
const SHOW_READING_TIME_FROM = 2;

/**
 * A blog article: "Quiet Essay" (owner, 2026-11-27; AGENTS.md §11 item 32).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * ONE CENTRED 680px COLUMN, and every block shares its left edge: the title
 * (no visible trail above it since 2026-11-29, owner), a standfirst, one quiet line of record, the photograph at the
 * column's width, the body, a hairline with Share and the way to the open
 * campaigns, then the latest articles as text rows. Hierarchy comes only from
 * Inter's weights, the existing size tokens and space; links are the only
 * colour in the text, and there is no orange on the page.
 *
 * The body is styled by `ARTICLE_PROSE` alone — the same string the admin
 * editor uses — so the writer sees what readers see. Nothing here may change
 * how a body element looks on the page but not in the editor.
 *
 * Both the page (`app/(public)/blog/[slug]/page.tsx`) and the development
 * preview (`app/dev/article/page.tsx`) render this, so what is checked there is
 * what ships.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function ArticleView({ post }: { post: BlogPostDetail }) {
  const { minutes } = readingStats(countWords(post.content));

  return (
    /*
      FOCUS NEVER HIDDEN UNDER THE STICKY HEADER (WCAG 2.4.11): every link and
      button in the article carries the header's offset as its scroll margin,
      so one focused from the keyboard while under the header is scrolled out
      from under it. On these controls only — a site-wide scroll-padding was
      tried and reverted (tokens.css): it moved other pages' anchors and made
      the page jump when focus entered the header itself.
    */
    <div className="pb-16 pt-10 md:pb-24 md:pt-14 print:p-0 [&_:is(a,button)]:scroll-mt-[calc(var(--header-offset)_+_1rem)]">
      <PageShell className="print:px-0">
        <div className="prose-measure mx-auto">
          {/* No visible trail (owner, 2026-11-29: "i dont want this navigation in
              public website"); its structured data, Home › Blog, stays. */}
          <BreadcrumbData
            entries={[
              { name: 'Home', path: '/' },
              { name: 'Blog', path: '/blog' },
            ]}
          />

          <article data-print="article">
            <header>
              {/* Exactly as the admin wrote it, at the Headline token; nothing above it. */}
              <h1 className="text-h1 text-foreground wrap-break-word">{post.title}</h1>

              {post.excerpt ? (
                <p className="text-muted-foreground mt-4 text-pretty text-xl/normal">
                  {post.excerpt}
                </p>
              ) : null}

              {post.authorName || post.publishedAt ? (
                <p className="text-body-sm text-muted-foreground mt-5 tabular-nums">
                  {/*
                    A NAME AND A DATE, and nothing else about the author. On a
                    phone the name takes its own line and its separator is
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
                      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
                      {minutes >= SHOW_READING_TIME_FROM ? (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span> {minutes} min read
                        </>
                      ) : null}
                    </span>
                  ) : null}
                </p>
              ) : null}
            </header>

            {post.featuredImageUrl ? (
              <MediaFrame
                media={{
                  seed: `blog-${post.slug}`,
                  url: post.featuredImageUrl,
                  alt: post.featuredImageAlt ?? '',
                }}
                aspect="hero"
                // The page's largest paint: fetched first, at the column's real width.
                priority
                sizes="(min-width: 712px) 680px, calc(100vw - 2rem)"
                className="mt-10 md:mt-12 print:break-inside-avoid"
              />
            ) : null}

            {/*
              The body. `renderMarkdown` returns React ELEMENTS and never HTML, so
              nothing an author typed can become markup (`lib/blog/markdown.tsx`).
            */}
            <div data-article-body="" className={`${ARTICLE_PROSE} mt-10 md:mt-12`}>
              {renderMarkdown(post.content)}
            </div>

            <footer className="border-border mt-12 border-t pt-6">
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
                THE WAY ON (owner, 2026-11-27: the quiet link). One Share, and a
                green path to the open campaigns in the site's own words
                (`CampaignClosedCard`) — no Donate box and no orange here.
              */}
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
                <ShareArticle title={post.title} path={`/blog/${post.slug}`} />
                <Link
                  href="/campaigns"
                  className="text-primary text-body-sm inline-flex min-h-11 items-center gap-1.5 font-medium underline-offset-[0.18em] hover:underline"
                >
                  See open campaigns
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </footer>
          </article>

          <LatestArticles posts={post.related} />
        </div>
      </PageShell>
    </div>
  );
}
