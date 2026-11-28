import { parseMarkdownBlocks, plainTextFrom, type MarkdownBlock } from '@/lib/blog/markdown';

import { isPlaceholderText } from './campaign-copy';

/**
 * A campaign's story, read into an opening and chapters (owner, 2026-11-28:
 * the competitor's "cards design", one card per chapter).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE STORY IS MARKDOWN, WRITTEN IN THE BLOG'S EDITOR, AND READ BY THE BLOG'S
 * RENDERER.
 *
 * The admin writes it in `ArticleEditor` (`components/admin/article-editor.tsx`),
 * which saves Markdown to the campaign's `description`. This reads it with the
 * renderer's own block pass (`parseMarkdownBlocks`, `lib/blog/markdown.tsx`), so
 * the page and the editor agree on what a heading, a quote or an image is, and
 * nothing here turns a string into markup: every element on the page comes from
 * `renderMarkdownBlock` / `renderInline`.
 *
 * THE SHAPE:
 *   - every HEADING starts a chapter, whatever its level, and is the chapter
 *     card's title, as the admin wrote it;
 *   - what comes before the first heading is the OPENING, shown plainly;
 *   - a story with no heading at all (every campaign written before this) has
 *     no chapters: the page shows it in the "Why this campaign?" card, as
 *     before.
 *
 * Inside a chapter or the opening:
 *   - a QUOTE followed by the speaker's name — a line starting with a dash
 *     ("— Sunita Devi", "– Sunita", "-- Sunita") — keeps the name with the
 *     quote. The editor turns a line typed as "- " into a bulleted list, so a
 *     one-item bulleted list straight after a quote is read as the name too:
 *     that is what typing "- Sunita Devi" there produces;
 *   - a paragraph that is only library images is marked, so the page can draw
 *     it at the card's full width rather than the reading measure;
 *   - a paragraph that is only an admin form label is dropped, as before
 *     (`isPlaceholderText`, `campaign-copy.ts`).
 * ══════════════════════════════════════════════════════════════════════════
 */

/** One piece of the opening or of a chapter, as the page draws it. */
export type StoryPiece =
  /** A paragraph or a list, drawn by the blog renderer. */
  | { kind: 'block'; block: MarkdownBlock }
  /** A paragraph holding nothing but library images (`![alt](src)`). */
  | { kind: 'image'; text: string }
  /** A quote, and the speaker's name when the admin put it after the quote. */
  | { kind: 'quote'; text: string; name: string | null };

export interface StoryChapter {
  /** The heading as the admin wrote it (inline Markdown). */
  heading: string;
  pieces: StoryPiece[];
}

export interface CampaignStoryParts {
  /** Everything before the first heading. */
  opening: StoryPiece[];
  /** One per heading, in order. Empty for a story with no heading. */
  chapters: StoryChapter[];
}

/** A line that names the speaker: a dash, then the name. */
const NAME_LINE = /^(?:—|–|―|-{1,2})\s*(\S.*)$/;

/** A name is a name, not a paragraph: anything longer is ordinary text. */
const NAME_MAX = 120;

/** A paragraph made only of images, as the editor inserts them. */
const IMAGES_ONLY = /^(?:!\[[^\]]*\]\([^)\s]+\)\s*)+$/;

function hasImage(text: string): boolean {
  return /!\[[^\]]*\]\(/.test(text);
}

/** The speaker's name, when `block` is the line naming the quote before it. */
function speakerName(block: MarkdownBlock | undefined): string | null {
  if (!block) return null;
  let candidate: string | null = null;
  if (block.type === 'paragraph') {
    candidate = NAME_LINE.exec(block.text)?.[1] ?? null;
  } else if (block.type === 'list' && !block.ordered && block.items.length === 1) {
    candidate = block.items[0]!;
  }
  const name = candidate?.trim() ?? '';
  if (name === '' || name.length > NAME_MAX || hasImage(name)) return null;
  return name;
}

function toPieces(blocks: readonly MarkdownBlock[]): StoryPiece[] {
  const pieces: StoryPiece[] = [];
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index]!;
    if (block.type === 'quote') {
      const name = speakerName(blocks[index + 1]);
      pieces.push({ kind: 'quote', text: block.text, name });
      if (name !== null) index += 1;
    } else if (block.type === 'paragraph' && IMAGES_ONLY.test(block.text)) {
      pieces.push({ kind: 'image', text: block.text });
    } else {
      pieces.push({ kind: 'block', block });
    }
  }
  return pieces;
}

/** The stored story (Markdown) as its opening and its chapters. */
export function splitStory(source: string | null | undefined): CampaignStoryParts {
  const opening: MarkdownBlock[] = [];
  const chapters: { heading: string; blocks: MarkdownBlock[] }[] = [];

  for (const block of parseMarkdownBlocks(source)) {
    if (block.type === 'paragraph' && isPlaceholderText(block.text)) continue;
    if (block.type === 'heading') {
      chapters.push({ heading: block.text, blocks: [] });
    } else {
      (chapters.at(-1)?.blocks ?? opening).push(block);
    }
  }

  return {
    opening: toPieces(opening),
    chapters: chapters.map((chapter) => ({
      heading: chapter.heading,
      pieces: toPieces(chapter.blocks),
    })),
  };
}

/**
 * The story as the page receives it. `Campaign.story` holds the stored text
 * split on blank lines (`lib/content/campaigns.ts`); a blank line ends every
 * Markdown block, so joining on one gives the renderer the story as written.
 */
export function storySource(story: readonly string[]): string {
  return story.join('\n\n');
}

export function hasStory(parts: CampaignStoryParts): boolean {
  return parts.opening.length > 0 || parts.chapters.length > 0;
}

/** Inline Markdown as plain words, whole (never cut short). */
function plain(text: string): string {
  return plainTextFrom(text, Number.POSITIVE_INFINITY);
}

/**
 * The story's paragraphs and quotes as PLAIN TEXT: no `#`, `**` or `>`, and
 * no images. For any place that needs words rather than the page's layout —
 * comparing "what your support provides" against the story, a preview.
 */
export function storyPlainParagraphs(parts: CampaignStoryParts): string[] {
  const out: string[] = [];
  const collect = (pieces: readonly StoryPiece[]) => {
    for (const piece of pieces) {
      if (piece.kind === 'quote') out.push(plain(piece.text));
      else if (piece.kind === 'block' && piece.block.type === 'paragraph') {
        out.push(plain(piece.block.text));
      }
    }
  };
  collect(parts.opening);
  for (const chapter of parts.chapters) collect(chapter.pieces);
  return out.filter((paragraph) => paragraph !== '');
}
