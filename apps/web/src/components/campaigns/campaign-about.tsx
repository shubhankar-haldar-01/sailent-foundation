import * as React from 'react';
import { FileText, Sparkle } from 'lucide-react';

import { cn } from '@sailent/ui';

import { CampaignGallery } from '@/components/campaigns/campaign-gallery';
import {
  hasStory,
  splitStory,
  storySource,
  type StoryChapter,
  type StoryPiece,
} from '@/components/campaigns/campaign-story';
import { SectionHeading } from '@/components/sections/section-heading';
import { ARTICLE_PROSE } from '@/lib/blog/article-prose';
import { renderInline, renderMarkdownBlock } from '@/lib/blog/markdown';
import type { Campaign } from '@/lib/mock/types';

/**
 * About this campaign — the photographs, then the campaign's story.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * EVERY WORD COMES FROM THE CAMPAIGN'S OWN RECORD: its story, as written — in
 * one "Why this campaign?" card, or, when it has headings, its opening and one
 * card per chapter. Nothing is filled in with something plausible (decision
 * A14). A page that says less is better than one that says something nobody on
 * the campaign team wrote.
 *
 * NO "WHAT WILL YOUR SUPPORT PROVIDE?" CARD (owner, 2026-11-29: "remove this
 * section", from the admin form and this page). It summarised the products,
 * which are listed with their prices under "Choose how you want to help";
 * what the admin typed for it stays stored, unused.
 *
 * NO "OUR GOAL" CARD (owner, 2026-11-29: "remove this section"). Its goal,
 * raised, donors and progress are on the donation card beside the page, and
 * under the title on a phone; the people helped and the line about who the
 * campaign serves (`beneficiaryContext`) are no longer shown on the page.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * The narrative card is in the page's own language — a plain heading,
 * left-aligned text, its first paragraph a lead.
 *
 * THE CAMPAIGN'S PHOTOGRAPHS LEAD IT. When the campaign has a gallery, one
 * photo at a time sits under the heading, with arrows to step through the
 * rest, so the reader sees the work before reading about it.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE STORY IN CHAPTERS (owner, 2026-11-28: "i like the cards design of the
 * competitor only").
 *
 * The story is written in the blog's editor and stored as Markdown
 * (`campaign-story.ts`). When the admin gives it headings, it is told in
 * order: the media (the video first when there is one — it is the gallery's
 * first slide — then the photographs), the OPENING (the text before the first
 * heading) as plain left-aligned text under it, then ONE CARD PER CHAPTER on
 * the warm wash the product cards use, a hairline, 16px corners and no shadow.
 * Inside a card every line is centred — the heading, the paragraphs, a quote
 * and its speaker — in a measure of about seventy characters, and a library
 * image takes the card's width; a small orange sparkle sits in its top-right
 * corner (owner, 2026-11-28: "Exactly like my picture", which replaced the
 * left-aligned text and "No mark" chosen earlier the same day). Bold, quotes
 * and images are drawn by the blog's renderer. The section ends with the
 * last chapter.
 *
 * A story with no heading — every story written before this — is shown as it
 * always was: one "Why this campaign?" card, its first paragraph the lead.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function CampaignAbout({ campaign }: { campaign: Campaign }) {
  const story = splitStory(storySource(campaign.story));
  const chaptered = story.chapters.length > 0;

  const documents = campaign.documents.filter((document) => document.fileUrl);

  if (!hasAboutContent(campaign)) return null;

  return (
    <section id="campaign-about" aria-labelledby="about-heading" className="mt-12 scroll-mt-32">
      <SectionHeading id="about-heading" size="md" title="About this campaign" />

      {/* The video, when there is one, is the gallery's first slide; the
          photographs follow it. */}
      <CampaignGallery
        images={campaign.gallery}
        title={campaign.title}
        videoUrl={campaign.videoUrl}
      />

      {/* The story in chapters: the opening plainly, then a card per heading. */}
      {chaptered && story.opening.length > 0 ? (
        <div data-story="opening" className={`${OPENING_PROSE} prose-measure mt-6 sm:mt-8`}>
          <StoryPieces pieces={story.opening} keyPrefix="o" />
        </div>
      ) : null}

      {chaptered ? (
        <div className="mt-6 space-y-4 sm:mt-8 sm:space-y-5">
          {story.chapters.map((chapter, index) => (
            <ChapterCard key={index} id={`about-chapter-${index + 1}`} chapter={chapter} />
          ))}
        </div>
      ) : null}

      {/* A story with no headings, as it has always been shown. */}
      {!chaptered && hasStory(story) ? (
        <div className="mt-4">
          <AboutCard id="about-why" title="Why this campaign?">
            {/* Held to a reading measure: lines across the full card are hard to
                follow back to their start. */}
            <div className={`${WHY_EXTRAS} max-w-[68ch] space-y-2.5`}>
              <StoryPieces pieces={story.opening} keyPrefix="w" leadFirst />
            </div>
          </AboutCard>
        </div>
      ) : null}

      {/*
        ══════════════════════════════════════════════════════════════════════
        THE ONLY PLACE A DOCUMENT REACHES A VISITOR.

        §4.20: "No public document library … the only documents a visitor sees
        are ones explicitly attached to a campaign and marked public." The API
        has already filtered on `visibility = 'public' AND published_at IS NOT
        NULL` in the WHERE clause, so a private document is not merely hidden
        here — it was never fetched, and `fileUrl` comes back null for anything
        that is not public even if it were.

        The size is printed so somebody on a metered connection knows what they
        are about to pull down.
        ══════════════════════════════════════════════════════════════════════
      */}
      {documents.length > 0 ? (
        <section aria-labelledby="campaign-documents" className="mt-6">
          <h3 id="campaign-documents" className="text-h4 font-semibold">
            Documents
          </h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {documents.map((document) => (
              <li key={document.id}>
                <a
                  href={document.fileUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border-border bg-surface hover:bg-muted/50 focus-visible:outline-ring flex h-full items-start gap-3 rounded-xl border p-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <FileText
                    className="text-muted-foreground mt-0.5 size-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="text-body-sm block font-semibold">{document.title}</span>
                    {document.description ? (
                      <span className="text-body-sm text-muted-foreground mt-0.5 block">
                        {document.description}
                      </span>
                    ) : null}
                    <span className="text-caption text-muted-foreground mt-1 block">
                      {/* Announced as part of the link text, so a screen reader
                          reaches "opens in a new tab" before the tab opens. */}
                      {(document.sizeBytes / (1024 * 1024)).toFixed(1)} MB · opens in a new tab
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}

/**
 * Whether the About section will render anything — the page's section links
 * ask, so "About" is never offered for a section that is not there.
 *
 * Products alone no longer count (2026-11-29): they reached this section only
 * through the "What will your support provide?" card, which the owner
 * removed; they are listed under "Choose how you want to help". Nor do a goal,
 * the people helped or who the campaign serves, since the "Our goal" card went
 * the same day (owner: "remove this section").
 */
export function hasAboutContent(campaign: Campaign): boolean {
  const story = splitStory(storySource(campaign.story));
  return (
    hasStory(story) ||
    Boolean(campaign.videoUrl?.trim()) ||
    campaign.documents.some((document) => document.fileUrl) ||
    campaign.gallery.length > 0
  );
}

/**
 * One About card: a plain heading, then whatever the card holds, on a
 * bordered, unshadowed surface (cards are border-first and only clickable
 * ones lift; this one is not clickable). The pastel icon tile was retired
 * for clean typography (visual polish Phase 3, 2026-11-21).
 */
function AboutCard({
  id,
  title,
  className,
  children,
}: {
  id: string;
  title: string;
  className?: string | null;
  children: React.ReactNode;
}) {
  return (
    <article aria-labelledby={id} className={cn('card-standard rounded-2xl p-5 sm:p-6', className)}>
      <h3 id={id} className="text-h4 font-semibold leading-tight">
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </article>
  );
}

/**
 * The OPENING: plain, left-aligned text under the media, in the site's 680px
 * reading column (`prose-measure`), styled exactly as a blog article's body
 * (`ARTICLE_PROSE`: 18px on 1.65, bold in full ink, links green and
 * underlined, a quote upright behind a 1px neutral rule — never italic, never
 * coloured — images with 12px corners). Added: a quote with its speaker's name
 * is a figure, the rule beside the words and the name, the name under the
 * words in small muted type. Joined with spaces, as `ARTICLE_PROSE` asks.
 */
const OPENING_PROSE = [
  ARTICLE_PROSE,
  '[&>figure]:my-10 [&>figure]:border-l [&>figure]:border-border-strong [&>figure]:pl-4 sm:[&>figure]:pl-6',
  '[&>figure>blockquote]:text-xl/normal [&>figure>blockquote]:text-foreground',
  '[&>figure>figcaption]:mt-3 [&>figure>figcaption]:text-body-sm [&>figure>figcaption]:text-muted-foreground',
].join(' ');

/**
 * The text inside a CHAPTER CARD: every line centred (owner, 2026-11-28,
 * "Exactly like my picture").
 *
 * The article's body values (`ARTICLE_PROSE`) restated with the centring,
 * rather than `ARTICLE_PROSE` plus overrides: its quote is a rule at the left,
 * which cannot frame centred lines, and two rules for one property on the same
 * element would be settled by Tailwind's output order, not by this list.
 *   - 18px on a 1.65 line, ink at 90%, even wrapping, paragraphs 24px apart;
 *   - each block in a measure of about seventy characters (40rem of Inter at
 *     18px; CSS `ch` is the width of a "0", so `70ch` would be nearer ninety
 *     letters), centred in the card; a paragraph that is only an image
 *     (`data-wide`) takes the card's full width, with 12px corners;
 *   - a list keeps its markers beside its centred words (`list-inside`);
 *   - a quote, upright at 20px in full ink, never italic, never coloured, is
 *     set apart by a 1px neutral rule above and below, in a narrower measure;
 *     the speaker's name under it in small muted type;
 *   - links green and always underlined, bold at 600 in full ink, inline code
 *     as the muted chip — as in an article.
 * Joined with spaces, never through `cn()`, like `ARTICLE_PROSE`.
 */
const CHAPTER_PROSE = [
  'text-body-lg text-foreground/90 text-pretty wrap-break-word text-center',
  '[&>:first-child]:mt-0 [&>:last-child]:mb-0',
  '[&>*]:mx-auto [&>*]:max-w-[40rem] [&>[data-wide]]:max-w-none',
  '[&>p]:my-6',
  '[&>:is(ul,ol)]:my-6 [&>:is(ul,ol)]:list-inside [&>ul]:list-disc [&>ol]:list-decimal [&_li+li]:mt-3',
  '[&_li]:marker:text-muted-foreground [&_ol>li]:marker:[font-variant-numeric:tabular-nums]',
  '[&>:is(blockquote,figure)]:my-10 [&>:is(blockquote,figure)]:max-w-[34rem] [&>:is(blockquote,figure)]:border-y [&>:is(blockquote,figure)]:border-border-strong [&>:is(blockquote,figure)]:py-6',
  '[&_blockquote]:text-xl/normal [&_blockquote]:text-foreground',
  '[&_figcaption]:mt-3 [&_figcaption]:text-body-sm [&_figcaption]:text-muted-foreground',
  '[&_a]:text-primary [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-[0.18em] [&_a]:hover:decoration-2',
  '[&_strong]:font-semibold [&_strong]:text-foreground [&_a_strong]:text-current',
  '[&_code]:bg-muted [&_code]:rounded [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em]',
  '[&_img]:my-8 [&_img]:block [&_img]:h-auto [&_img]:w-full [&_img]:rounded-[0.75rem]',
].join(' ');

/**
 * What a story with no headings may also hold, now that it is written in the
 * editor: drawn in the "Why this campaign?" card's own sizes, so a story that
 * gains a bold word or a quote keeps the card's look. Plain paragraphs carry
 * the card's classes themselves (`StoryPieces`, `leadFirst`).
 */
const WHY_EXTRAS = [
  '[&_strong]:font-semibold [&_strong]:text-foreground [&_a_strong]:text-current',
  '[&_a]:text-primary [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-[0.18em] [&_a]:hover:decoration-2',
  '[&_code]:bg-muted [&_code]:rounded [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em]',
  '[&>:is(ul,ol)]:text-body [&>:is(ul,ol)]:text-muted-foreground-strong [&>:is(ul,ol)]:leading-relaxed [&>:is(ul,ol)]:pl-6 [&>ul]:list-disc [&>ol]:list-decimal [&_li+li]:mt-1.5 [&_li]:marker:text-muted-foreground',
  '[&>:is(blockquote,figure)]:my-4 [&>:is(blockquote,figure)]:border-l [&>:is(blockquote,figure)]:border-border-strong [&>:is(blockquote,figure)]:pl-4',
  '[&_blockquote]:text-body-lg [&_blockquote]:text-foreground [&_blockquote]:leading-relaxed',
  '[&_figcaption]:mt-1.5 [&_figcaption]:text-body-sm [&_figcaption]:text-muted-foreground',
  '[&_img]:block [&_img]:h-auto [&_img]:w-full [&_img]:rounded-[0.75rem]',
].join(' ');

/** The "Why this campaign?" card's paragraphs, as they have always been set. */
const WHY_LEAD = 'text-body-lg text-foreground font-medium leading-relaxed';
const WHY_BODY = 'text-body text-muted-foreground-strong leading-relaxed';

/**
 * One chapter, on a white-to-cream wash (`surface-cream`, the owner's one
 * cream, 2026-11-28: "Cream, like my picture") with a hairline and 16px
 * corners. No shadow: it is not clickable (DESIGN.md, "Only-What-Floats").
 * Its heading and its text are centred (`CHAPTER_PROSE`).
 */
function ChapterCard({ id, chapter }: { id: string; chapter: StoryChapter }) {
  return (
    <article
      aria-labelledby={id}
      className="border-border-card from-surface to-surface-cream relative rounded-2xl border bg-gradient-to-br px-5 py-8 sm:px-8 sm:py-10 lg:px-10"
    >
      {/*
        OWNER DECISION (2026-11-28, "Exactly like my picture"): a small sparkle
        in the card's top-right corner, in the Donate orange (`text-action`).
        It departs, at the owner's choice, from DESIGN.md's rule that orange is
        only for giving. It is decoration: hidden from assistive technology,
        drawn as an icon (never a glyph), and on chapter cards only — no other
        card on the page carries a mark.
      */}
      <Sparkle
        aria-hidden="true"
        focusable="false"
        className="text-action absolute right-4 top-4 size-[1.125rem] fill-current sm:right-5 sm:top-5"
      />
      {/* As the admin wrote it (DESIGN.md: admin-entered titles show as written).
          Kept clear of the corner's sparkle by its side padding. */}
      <h3
        id={id}
        className="text-h4 sm:text-h3 text-foreground mx-auto max-w-[40rem] text-balance px-5 text-center font-semibold sm:px-6"
      >
        {renderInline(chapter.heading, `${id}-h`)}
      </h3>
      {chapter.pieces.length > 0 ? (
        <div className={`${CHAPTER_PROSE} mt-5 sm:mt-6`}>
          <StoryPieces pieces={chapter.pieces} keyPrefix="c" />
        </div>
      ) : null}
    </article>
  );
}

/**
 * A story's pieces as elements, every one of them from the blog renderer
 * (`renderMarkdownBlock`, `renderInline`): never markup from a string.
 * `leadFirst` sets plain paragraphs in the "Why this campaign?" card's classes,
 * the first of them the lead.
 */
function StoryPieces({
  pieces,
  keyPrefix,
  leadFirst = false,
}: {
  pieces: readonly StoryPiece[];
  keyPrefix: string;
  leadFirst?: boolean;
}) {
  return (
    <>
      {pieces.map((piece, index) => {
        const key = `${keyPrefix}${index}`;
        switch (piece.kind) {
          case 'image':
            return (
              <p key={key} data-wide="">
                {renderInline(piece.text, key)}
              </p>
            );
          case 'quote':
            return piece.name ? (
              <figure key={key}>
                <blockquote>{renderInline(piece.text, key)}</blockquote>
                <figcaption>— {renderInline(piece.name, `${key}-name`)}</figcaption>
              </figure>
            ) : (
              <blockquote key={key}>{renderInline(piece.text, key)}</blockquote>
            );
          case 'block':
            if (leadFirst && piece.block.type === 'paragraph') {
              return (
                <p key={key} className={index === 0 ? WHY_LEAD : WHY_BODY}>
                  {renderInline(piece.block.text, key)}
                </p>
              );
            }
            return (
              <React.Fragment key={key}>{renderMarkdownBlock(piece.block, index)}</React.Fragment>
            );
        }
      })}
    </>
  );
}
