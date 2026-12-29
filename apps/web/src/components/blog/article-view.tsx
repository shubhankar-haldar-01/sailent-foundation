import * as React from 'react';
import { Fragment } from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { cn, formatDate } from '@sailent/ui';

import { ShareArticle } from '@/components/blog/share-article';
import { PageShell } from '@/components/layout/page-shell';
import { DetailPhoto } from '@/components/sections/detail-header';
import { BreadcrumbData } from '@/components/sections/breadcrumb-data';
import { SectionTitle } from '@/components/sections/section-title';
import { ARTICLE_PROSE } from '@/lib/blog/article-prose';
import {
  parseMarkdownBlocks,
  quoteSpeaker,
  renderInline,
  renderMarkdownBlock,
} from '@/lib/blog/markdown';
import { canonicalUrl } from '@/lib/seo/metadata';
import type { BlogPostDetail } from '@/lib/content';

/**
 * A blog article: A GLASS CARD ON A SOFT GLOW (owner, 2026-11-29: "make the
 * card design more elegant and modern and card and background of the card
 * design make nexus like design"; chose "Soft glow and glass card" — after the
 * same day's "the content should be in card design"; AGENTS.md §11 item 32).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * SINCE 2026-12-08 THE PHOTOGRAPH COMES FIRST AND THE TITLE IS CENTRED UNDER
 * IT, as on the story and event pages (owner: "do it with blog detail page
 * now"): the photograph across the page, 24px under the site header (32px
 * from 1024px); then the title, centred — the section title (`SectionTitle`:
 * Poppins 600, the title ink, the marigold stroke under the last word) at
 * `text-h2`, 24px on a phone to 30px, at most 48rem wide — still the page's
 * h1; then the card. No hairline between them (the story and event pages
 * draw one before their content): here the card's own edge is the line. The
 * date stays in the card, as a capsule (owner, 2026-12-07). A post without a
 * photograph opens with its title. The fourth exception to `AGENTS.md` §11
 * item 63; only the campaign page keeps its title above the photograph. What
 * follows describes the header before that day where it puts the title first.
 *
 * SINCE 2026-12-06 THE HEADER IS THE CAMPAIGN PAGE'S, ABOVE THE CARD (owner:
 * "just like campaign details page design … same should be in every detail
 * page"; AGENTS.md §11 item 63): the title, the photograph across the page
 * (no caption since 2026-12-07), and nothing under it — no author or reading
 * time since 2026-12-07 (owner: "dont want this Development Admin Written by
 * and 1 min read Reading time in blog details page"), and the date moved into
 * the card that day as a capsule at its top (owner: "add these info … in this
 * card with capsule design"). What follows describes the card, which now holds
 * the date, the summary, the body and the
 * end; where it speaks of the header, the title or the photograph inside the
 * card, that is the layout before that day.
 *
 * THE ARTICLE IS THE CARD: frosted glass with 24px corners, a light edge and a
 * soft neutral shadow (`article-glass`, in `styles/globals.css`), on the page's
 * own ground — the green and blue glow behind it was removed on 2026-12-07
 * (owner: "it should be this color #F9F9FC on the blog detail page
 * background"). THIS PAGE'S OWN EXCEPTION to DESIGN.md's "Only-What-Floats" (a
 * shadow on a card at rest): do not copy it to another page without the
 * owner. Inside the card, one column and one left edge — 832px of text (680px
 * until the card was made 20% wider on 2026-12-07) from
 * 1024px, the card's padding around it.
 *   - The header: the category when a post has one, the title at the Headline
 *     token, the summary, and ONE line of record — the author, the date and
 *     "N min read". No initials disc.
 *   - The photograph is the width of the text, 16:9, with 12px corners, and no
 *     caption under it (owner, 2026-12-07: no image caption on the public site).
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
  return (
    /*
      FOCUS NEVER HIDDEN UNDER THE STICKY HEADER (WCAG 2.4.11): every link and
      button in the article carries the header's offset as its scroll margin,
      so one focused from the keyboard while under the header is scrolled out
      from under it. On these controls only — a site-wide scroll-padding was
      tried and reverted (tokens.css): it moved other pages' anchors and made
      the page jump when focus entered the header itself.
    */
    <div className="relative isolate pb-16 pt-6 md:pb-24 lg:pt-8 print:p-0 [&_:is(a,button)]:scroll-mt-[calc(var(--header-offset)_+_1rem)]">
      {/*
        No glow (owner, 2026-12-07: "it should be this color #F9F9FC on the blog
        detail page background"): the page's own ground, as every other page —
        `--background`, #FAF9FC, one step from the colour asked for. The green
        and blue wash at the top of the page, item 32's exception, is gone.
      */}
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
          THE STORY PAGE'S HEADER (owner, 2026-12-08: "do it with blog detail
          page now"): the photograph first, across the page (inside the margins
          on a phone, wider from 1024px), then the title centred under it — no
          category above it (2026-12-06) — and nothing else: no facts row since
          2026-12-07. Before 2026-12-08 the title came first, as the campaign
          page's (owner, 2026-12-06).
          The card that held them now holds the date (as a capsule, since
          2026-12-07), the summary, the article and its end — 832px of text since 2026-12-07 (680px before).
        */}
        <article data-print="article" className="@container">
          <header>
            {post.featuredImageUrl ? (
              <figure className="print:break-inside-avoid">
                <DetailPhoto
                  media={{
                    seed: `blog-${post.slug}`,
                    url: post.featuredImageUrl,
                    alt: post.featuredImageAlt ?? '',
                  }}
                  wide
                  // The page's largest paint: fetched first, at its real width.
                  sizes="(max-width: 1440px) 100vw, 1360px"
                  // Nothing above it: the page's own top padding is the gap.
                  className="mt-0"
                />
                {/*
                  No caption under the photograph (owner, 2026-12-07: "it should
                  be not show in public website of the image caption"). The
                  media library keeps the caption; the site shows none.
                */}
              </figure>
            ) : null}

            {/*
              The title, exactly as the admin wrote it, centred under the
              photograph (owner, 2026-12-08: "do it with blog detail page now",
              after the story and event pages).
            */}
            <SectionTitle
              as="h1"
              className={cn(
                'text-h2 wrap-break-word mx-auto max-w-[48rem] text-center',
                post.featuredImageUrl && 'mt-8 lg:mt-10',
              )}
            >
              {post.title}
            </SectionTitle>
            {/*
              No facts row: no "Written by" and no "Reading time" (owner,
              2026-12-07: "dont want this Development Admin Written by and 1 min
              read Reading time in blog details page"), and the date is a
              capsule in the card.
            */}
          </header>

          {/*
            THE CARD, 20% WIDER SINCE 2026-12-07 (owner, with a screenshot of
            it: "make the blog content card 20 percent increases width"): 914px
            where it was 762px. 57.125rem = 832px of text + 40px of padding each
            side + the two 1px borders, so from 1024px the lines break exactly
            where the admin editor's do (its form is sized the same way). Below
            that the card takes the page's width and the padding steps down.
          */}
          <div className="mx-auto mt-8 max-w-[57.125rem] md:mt-10 print:max-w-none">
            <div
              data-article-card=""
              className="article-glass rounded-[1.25rem] p-5 sm:rounded-3xl sm:p-8 md:p-10 print:rounded-none print:p-0"
            >
              {/*
                THE DATE, AS A CAPSULE AT THE TOP OF THE CARD (owner,
                2026-12-07, with a screenshot of the card: "add these info -
                29 November 2026 Published in this card with capsule design").
                The share bar's hairline and sunken ground, a violet calendar
                disc, "Published", a hairline divider, the date in ink. One
                line always: a little smaller under 360px, so it fits a 320px
                phone's card.
              */}
              {post.publishedAt ? (
                <p
                  data-article-date=""
                  className="border-border bg-surface-sunken/70 text-caption text-muted-foreground max-[22.5rem]:gap-1.5 max-[22.5rem]:pr-3 max-[22.5rem]:text-[0.75rem] mb-6 inline-flex items-center gap-2 whitespace-nowrap rounded-full border py-1 pl-1 pr-3.5 md:mb-8"
                >
                  <span
                    aria-hidden="true"
                    className="bg-primary/10 text-primary grid size-7 shrink-0 place-items-center rounded-full"
                  >
                    <CalendarDays className="size-3.5" />
                  </span>
                  <span>Published</span>
                  <span aria-hidden="true" className="bg-border h-3.5 w-px" />
                  <time dateTime={post.publishedAt} className="text-foreground font-semibold">
                    {formatDate(post.publishedAt)}
                  </time>
                </p>
              ) : null}

              {post.excerpt ? (
                <p className="text-body-lg text-muted-foreground mb-8 text-pretty md:mb-10">
                  {post.excerpt}
                </p>
              ) : null}

              {/*
              The body. Every element comes from the blog renderer
              (`renderMarkdownBlock`, `renderInline`), never from HTML, so nothing
              an author typed can become markup (`lib/blog/markdown.tsx`).
            */}
              <div data-article-body="" className={ARTICLE_PROSE}>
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
            </div>
            {/* The page ends with the card: no "Latest articles" under it
                (owner, 2026-11-29: "remove this section"). */}
          </div>
        </article>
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
