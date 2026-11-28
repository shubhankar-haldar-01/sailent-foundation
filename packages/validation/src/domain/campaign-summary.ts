/**
 * A campaign's summary: the first lines of its story (owner, 2026-11-29).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * NOBODY TYPES A SHORT DESCRIPTION ANY MORE.
 *
 * The owner took the "Short description" field out of the admin campaign form
 * ("remove this from admin side i dont want this") and chose "Story's first
 * lines" for every place that showed it. So wherever a campaign needs a line
 * about itself — link previews (WhatsApp, Google), the Donate page's list, a
 * donor's saved campaigns, a success story's campaign, search results — it is
 * the start of the campaign's story, as plain words, cut short at a word.
 * Short descriptions typed before stay stored, unused.
 *
 * Shared by the API, which sends it as a campaign's `shortDescription`, and the
 * web, so there is one definition of "the first lines".
 * ══════════════════════════════════════════════════════════════════════════
 *
 * THE STORY IS MARKDOWN, written in the blog's editor. It is read here with the
 * same block rules as the page's renderer (`parseMarkdownBlocks`,
 * apps/web/src/lib/blog/markdown.tsx) — keep the two in step:
 *   - a line starting `#`, `##` or `###` is a heading: it starts a chapter;
 *   - lines starting `>` are a quote, lines starting `-`, `*`, `+` or `1.` a
 *     list;
 *   - other consecutive lines are a paragraph; a blank line ends a block.
 *
 * WHAT COUNTS AS "THE FIRST LINES": the story's paragraphs in order, from the
 * opening (the text before the first heading) or, when there is none, from
 * the first chapter, never crossing into the next chapter once there are
 * words. Left out, as a summary has no use for them: headings, quotes and the
 * speaker's name after one, lists, images, and a paragraph that is only one of
 * the admin form's labels (`isCampaignFormLabel`).
 */

/** About the length of a search result's description, and two or three lines of a card. */
export const CAMPAIGN_SUMMARY_LENGTH = 160;

/**
 * The admin campaign form's labels and headings, past and present. They have
 * been saved as a campaign's text — the "mountain" campaign's story was "Why
 * This Campaign? (The Story)" — and say nothing a donor can use.
 */
const CAMPAIGN_FORM_LABELS = new Set([
  'why this campaign? (the story)',
  'why this campaign?',
  'the story',
  'what will your support provide?',
  'what your support provides',
  'campaign narrative',
  'campaign story',
]);

function normaliseLabel(text: string): string {
  return text
    .toLowerCase()
    .replace(/[“”"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Nothing but one of the admin form's labels, whatever its case or quotes. */
export function isCampaignFormLabel(text: string | null | undefined): boolean {
  return CAMPAIGN_FORM_LABELS.has(normaliseLabel(text ?? ''));
}

/**
 * How much of a story is read: its first 4,000 characters (code points, as
 * Postgres's `left` counts them), plenty for its first lines, and only whole
 * lines of them when the story is longer, so a block is never read half-way
 * (half an image's address, a bold run without its end). The API's lists read
 * one character more (`left(description, 4001)`), which is how a cut story is
 * known to be cut: a campaign's summary is the same in a list and on its page,
 * and a very long story costs no more than a short one.
 */
export const CAMPAIGN_STORY_HEAD = 4000;

const HEADING = /^#{1,3}\s+/;
const QUOTE = /^>/;
const LIST_ITEM = /^(?:\d+[.)]|[-*+])\s+/;
/** The line naming the speaker after a quote: a dash, then the name (as the page reads it). */
const SPEAKER = /^(?:—|–|―|-{1,2})\s*(\S.*)$/;
/** A name is a name, not a paragraph: anything longer is ordinary text. */
const SPEAKER_MAX = 120;

/*
  Inline Markdown, each pattern bounded so that a story with many markers left
  open cannot make a match scan the rest of it again and again.
*/
const CODE_SPAN = /(`[^`\n]{0,500}`)/;
const IMAGE = /!\[[^\]\n]{0,500}\]\([^)\n]{0,2048}\)/g;
const LINK = /\[([^\]\n]{0,500})\]\([^)\n]{0,2048}\)/g;
const STRONG = /(\*\*|__)(?=\S)([^\n]{1,500}?)(?<=\S)\1/g;
const EMPHASIS = /(?<![\p{L}\p{N}])([*_])(?=\S)([^\n]{1,500}?)(?<=\S)\1(?![\p{L}\p{N}])/gu;

/** Ends a sentence: the next paragraph can follow it after a space. */
const SENTENCE_END = /[.!?…:;।॥]["'”’)\]]*$/u;

type Block = { kind: 'heading' | 'quote' | 'list' } | { kind: 'paragraph'; text: string };

/** The first `count` characters of `text`, counted in code points. */
function firstCharacters(text: string, count: number): string {
  if (text.length <= count) return text;
  // Each code point takes at most two UTF-16 units, so the first `count` of
  // them lie inside the first `2 × count` units.
  return Array.from(text.slice(0, count * 2))
    .slice(0, count)
    .join('');
}

/** The part of a story that is read (`CAMPAIGN_STORY_HEAD`). */
function storyHead(story: string): string {
  const head = firstCharacters(story, CAMPAIGN_STORY_HEAD);
  if (head.length === story.length) return head;
  const lastBreak = head.lastIndexOf('\n');
  return lastBreak > 0 ? head.slice(0, lastBreak) : head;
}

function blocksOf(story: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let open: 'quote' | 'list' | null = null;
  const flush = () => {
    const text = paragraph.join(' ');
    // A paragraph that is only an admin form label is dropped before anything
    // else is read, as the page drops it (`splitStory`): a quote and the
    // speaker's name either side of one still belong together.
    if (paragraph.length > 0 && !isCampaignFormLabel(text)) {
      blocks.push({ kind: 'paragraph', text });
    }
    paragraph = [];
    open = null;
  };

  for (const raw of story.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (line === '') {
      flush();
    } else if (HEADING.test(line)) {
      flush();
      blocks.push({ kind: 'heading' });
    } else if (QUOTE.test(line) || LIST_ITEM.test(line)) {
      const kind = QUOTE.test(line) ? 'quote' : 'list';
      if (open !== kind) {
        flush();
        blocks.push({ kind });
        open = kind;
      }
    } else {
      if (open !== null) flush();
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** The line after a quote that names its speaker, as the page reads it. */
function namesSpeaker(text: string): boolean {
  const name = SPEAKER.exec(text)?.[1]?.trim() ?? '';
  return name !== '' && name.length <= SPEAKER_MAX && !/!\[[^\]]*\]\(/.test(name);
}

/**
 * Inline Markdown as plain words: images dropped, a link's words kept, the
 * bold, italic and code markers removed. Code is read first, so what is inside
 * it (`__init__`) stays as written. An underscore or asterisk inside a word
 * ("snake_case", "5*3") is a character, not a marker, and stays.
 */
function plainWords(text: string): string {
  return text
    .split(CODE_SPAN)
    .map((part, index) =>
      index % 2 === 1
        ? part.slice(1, -1)
        : part
            .replace(IMAGE, ' ')
            .replace(LINK, '$1')
            .replace(STRONG, '$2')
            .replace(EMPHASIS, '$2')
            // A bold marker left without its pair: its pair lies past what is read.
            .replace(/\*\*|__/g, ''),
    )
    .join('')
    .replace(/^#+\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The end of a cut made at `units` (UTF-16) moved back to the last whole
 * grapheme, so a flag or an emoji with a skin tone is never cut in half.
 */
function wholeGraphemesBefore(text: string, units: number): number {
  if (typeof Intl === 'undefined' || typeof Intl.Segmenter !== 'function') return units;
  let end = 0;
  for (const { index, segment } of new Intl.Segmenter(undefined, {
    granularity: 'grapheme',
  }).segment(text)) {
    if (index + segment.length > units) break;
    end = index + segment.length;
  }
  return end;
}

/** Cut on a word, never mid-word, with "…" inside `max` characters. */
function cutAtWord(text: string, max: number): string {
  const characters = Array.from(text);
  if (characters.length <= max) return text;
  const head = characters.slice(0, max - 1).join('');
  const space = head.lastIndexOf(' ');
  // One very long word: cut it, at a whole character, rather than leave almost nothing.
  const kept =
    space >= head.length / 2
      ? head.slice(0, space)
      : text.slice(0, wholeGraphemesBefore(text, head.length));
  return `${kept.replace(/[\s.,;:!?–—-]+$/u, '')}…`;
}

/**
 * The first lines of a campaign's story, as plain words, at most `maxLength`
 * characters; null when the story has no paragraph to take them from.
 * Paragraphs run on with a space, or with a full stop when one ends without
 * one (a line in bold used as a subheading, a link on its own).
 */
export function campaignStorySummary(
  story: string | null | undefined,
  maxLength: number = CAMPAIGN_SUMMARY_LENGTH,
): string | null {
  if (!story || story.trim() === '') return null;

  const blocks = blocksOf(storyHead(story));
  let summary = '';
  let length = 0;
  for (let index = 0; index < blocks.length && length < maxLength; index += 1) {
    const block = blocks[index]!;
    if (block.kind === 'heading') {
      if (summary !== '') break;
      continue;
    }
    if (block.kind !== 'paragraph') continue;
    if (blocks[index - 1]?.kind === 'quote' && namesSpeaker(block.text)) continue;
    const text = plainWords(block.text);
    if (text === '' || isCampaignFormLabel(text)) continue;
    summary = summary === '' ? text : `${summary}${SENTENCE_END.test(summary) ? ' ' : '. '}${text}`;
    length = Array.from(summary).length;
  }

  return summary === '' ? null : cutAtWord(summary, maxLength);
}
