import * as React from 'react';

/**
 * Markdown → React ELEMENTS. Never HTML.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHY THERE IS NO SANITISER HERE, AND WHY THAT IS THE SAFER CHOICE.
 *
 * The usual shape is: store HTML, run it through a sanitiser, hand the result
 * to `dangerouslySetInnerHTML`. That makes safety a DENYLIST — it has to stay
 * ahead of every parser quirk, every new attribute and every mutation-XSS
 * trick for the life of the product. Get it wrong once and an editor's article
 * executes script in a reader's browser.
 *
 * This produces React elements instead. There is no point at which a string
 * from the database becomes markup: text becomes `children`, which React
 * escapes, and every element and attribute here is one this file wrote. An
 * article containing a script tag renders those characters as words, because
 * that is all they can be.
 *
 * `dangerouslySetInnerHTML` does not appear in this file, and must not.
 *
 * URLS ARE STILL CHECKED, because a URL is the one place an author-supplied
 * string reaches an attribute React cannot make safe for us: a `javascript:`
 * href executes on click. `safeUrl` allows http, https, mailto and
 * site-relative paths, and drops everything else.
 *
 * SUPPORTED, because it is what an NGO article needs and no more: headings,
 * paragraphs, bold, italic, links, ordered and unordered lists, blockquotes,
 * images and inline code. No tables, no raw HTML, no embeds. A page builder is
 * explicitly not what this is.
 *
 * NO CLASSES (2026-11-27). This emits bare elements; how they look lives in
 * `ARTICLE_PROSE` (`lib/blog/article-prose.ts`) on the element that wraps the
 * output — the same string the admin editor uses, so the two cannot drift.
 * Layout (the photograph, figures, anchors) belongs to the page, never here.
 * ══════════════════════════════════════════════════════════════════════════
 */

/**
 * Characters a browser ignores inside a scheme, which a naive regex does not.
 *
 * `no-control-regex` is disabled deliberately and narrowly. The rule exists to
 * catch control characters that got into a pattern by accident; here they are
 * the entire subject — `java<TAB>script:` and `java<NUL>script:` are read by a
 * browser as a `javascript:` scheme, so a check that cannot see them is a check
 * that can be walked around.
 */
// eslint-disable-next-line no-control-regex
const IGNORED_IN_SCHEME = /[\u0000-\u0020]/g;

/**
 * A URL we are willing to put in an attribute.
 *
 * Normalised before the scheme is read: entity- and control-character tricks
 * such as `java&#09;script:` reach the browser as a scheme even though they do
 * not match a plain `^javascript:` test.
 */
export function safeUrl(raw: string): string | null {
  const value = raw.trim();
  if (value === '') return null;

  // Site-relative and fragment links carry no scheme and are always fine.
  if (value.startsWith('/') || value.startsWith('#')) return value;

  const normalised = value.replace(/&#?[a-z0-9]+;?/gi, '').replace(IGNORED_IN_SCHEME, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(normalised)?.[1]?.toLowerCase();

  if (!scheme) return value.includes(':') ? null : value;
  return ['http', 'https', 'mailto'].includes(scheme) ? value : null;
}

// ---------------------------------------------------------------------------
// Inline
// ---------------------------------------------------------------------------

/**
 * Images, links, bold, italic and inline code.
 *
 * A SOURCE STRING, compiled afresh on every call rather than shared.
 *
 * `renderInline` recurses — link text and bold runs are themselves inline
 * markdown — and a `/g` regex carries `lastIndex` on the object itself. Sharing
 * one instance meant the inner call rewound the outer call's cursor, so the
 * outer `while` re-matched the same span forever. It did not fail a test: it
 * hung the worker.
 */
const INLINE_SOURCE =
  String.raw`(!?)\[([^\]]*)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_|` +
  '`([^`]+)`';

/**
 * One line of inline Markdown as React nodes. Exported for the campaign story
 * (`components/campaigns/campaign-about.tsx`), which draws its chapter headings
 * and a quote's name itself but must not parse inline Markdown a second way.
 */
export function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = new RegExp(INLINE_SOURCE, 'g');
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const key = `${keyPrefix}-i${index++}`;

    const [full, bang, linkText, url, strongA, strongB, emA, emB, code] = match;

    if (url !== undefined) {
      const href = safeUrl(url);

      if (bang === '!') {
        // An image with no usable source is dropped rather than rendered
        // broken — a broken image tells a reader nothing.
        if (href) {
          nodes.push(
            // eslint-disable-next-line @next/next/no-img-element
            <img key={key} src={href} alt={linkText ?? ''} loading="lazy" decoding="async" />,
          );
        }
      } else if (href) {
        const external = /^https?:/i.test(href);
        nodes.push(
          <a
            key={key}
            href={href}
            // SAME TAB (2026-11-27): a link that opens a new window without
            // saying so disorients readers (WCAG G201), and Back still works.
            // `noopener noreferrer` stays on external links all the same.
            {...(external ? { rel: 'noopener noreferrer' } : {})}
          >
            {renderInline(linkText ?? '', key)}
          </a>,
        );
      } else {
        // A refused URL keeps its visible text. Silently deleting an editor's
        // words is worse than showing them unlinked.
        nodes.push(linkText ?? '');
      }
    } else if (strongA ?? strongB) {
      nodes.push(<strong key={key}>{renderInline((strongA ?? strongB)!, key)}</strong>);
    } else if (emA ?? emB) {
      nodes.push(<em key={key}>{renderInline((emA ?? emB)!, key)}</em>);
    } else if (code) {
      nodes.push(<code key={key}>{code}</code>);
    } else {
      nodes.push(full);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

/**
 * One block of an article, as the block pass reads it: still Markdown inside
 * (its text is rendered by the inline pass), but its kind is decided.
 */
export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] };

/**
 * The block pass on its own: a line-oriented reading of the source into
 * headings, paragraphs, quotes and lists. Deliberately small: every construct
 * it understands is one this codebase can reason about, and anything it does
 * not understand stays a paragraph of the text the author typed.
 *
 * Exported so the campaign story can split a story into chapters by the SAME
 * reading the renderer uses (2026-11-28); `renderMarkdown` is this, then
 * `renderMarkdownBlock` on each block.
 */
export function parseMarkdownBlocks(source: string | null | undefined): MarkdownBlock[] {
  if (!source || source.trim() === '') return [];

  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];

  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let quote: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
    paragraph = [];
  };

  const flushList = () => {
    if (!list) return;
    blocks.push({ type: 'list', ordered: list.ordered, items: list.items });
    list = null;
  };

  const flushQuote = () => {
    if (quote.length === 0) return;
    blocks.push({ type: 'quote', text: quote.join(' ') });
    quote = [];
  };

  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed === '') {
      flushAll();
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flushAll();
      blocks.push({
        type: 'heading',
        level: heading[1]!.length as 1 | 2 | 3,
        text: heading[2]!,
      });
      continue;
    }

    const quoted = /^>\s?(.*)$/.exec(trimmed);
    if (quoted) {
      flushParagraph();
      flushList();
      quote.push(quoted[1]!);
      continue;
    }

    const ordered = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    const unordered = /^[-*+]\s+(.*)$/.exec(trimmed);
    if (ordered ?? unordered) {
      flushParagraph();
      flushQuote();
      const isOrdered = Boolean(ordered);
      if (list && list.ordered !== isOrdered) flushList();
      list ??= { ordered: isOrdered, items: [] };
      list.items.push((ordered ?? unordered)![1]!);
      continue;
    }

    flushList();
    flushQuote();
    paragraph.push(trimmed);
  }

  flushAll();
  return blocks;
}

/**
 * One block as a bare element. `index` is the block's place in its article:
 * it keys the element (`p0`, `h1`, `l2`…) and prefixes its inline keys.
 */
/** A line that names a quote's speaker: a dash, then the name. */
const SPEAKER_LINE = /^(?:—|–|―|-{1,2})\s*(\S.*)$/;

/** A name is a name, not a paragraph: anything longer is ordinary text. */
const SPEAKER_MAX = 120;

/**
 * The speaker's name, when `block` — the block straight after a quote — is the
 * line naming it: "— Sunita Devi", "– Sunita", "-- Sunita", or a one-item
 * bulleted list (what typing "- Sunita Devi" there makes in the editor).
 *
 * One rule for every page that shows a quote with its speaker: a campaign's
 * story (`campaign-story.ts`, 2026-11-28) and a blog article
 * (`article-view.tsx`, 2026-11-29). The renderer itself does not pair them —
 * the editor reads its elements back (`markdown-to-editor.ts`), and knows the
 * name only as the paragraph or list it is.
 */
export function quoteSpeaker(block: MarkdownBlock | undefined): string | null {
  if (!block) return null;
  let candidate: string | null = null;
  if (block.type === 'paragraph') {
    candidate = SPEAKER_LINE.exec(block.text)?.[1] ?? null;
  } else if (block.type === 'list' && !block.ordered && block.items.length === 1) {
    candidate = block.items[0]!;
  }
  const name = candidate?.trim() ?? '';
  if (name === '' || name.length > SPEAKER_MAX || /!\[[^\]]*\]\(/.test(name)) return null;
  return name;
}

export function renderMarkdownBlock(block: MarkdownBlock, index: number): React.ReactElement {
  switch (block.type) {
    case 'heading': {
      /*
        An article's own `#` starts at h2. The page title is the h1, and a
        document with two h1s is both a heading-order failure for a screen
        reader and a muddled signal for a crawler.
      */
      const Tag = (block.level === 1 ? 'h2' : block.level === 2 ? 'h3' : 'h4') as
        'h2' | 'h3' | 'h4';
      return <Tag key={`h${index}`}>{renderInline(block.text, `h${index}`)}</Tag>;
    }
    case 'quote':
      return <blockquote key={`q${index}`}>{renderInline(block.text, `q${index}`)}</blockquote>;
    case 'list': {
      const children = block.items.map((item, itemIndex) => (
        <li key={itemIndex}>{renderInline(item, `l${index}-${itemIndex}`)}</li>
      ));
      return block.ordered ? (
        <ol key={`l${index}`}>{children}</ol>
      ) : (
        <ul key={`l${index}`}>{children}</ul>
      );
    }
    case 'paragraph':
      return <p key={`p${index}`}>{renderInline(block.text, `p${index}`)}</p>;
  }
}

/**
 * Render an article body: the block pass, then the inline pass on each block.
 */
export function renderMarkdown(source: string | null | undefined): React.ReactNode {
  if (!source || source.trim() === '') return null;
  return parseMarkdownBlocks(source).map(renderMarkdownBlock);
}

/**
 * A plain-text summary, for a meta description when none was written.
 *
 * Strips the markers rather than rendering them, because a `<meta>` attribute
 * takes text and nothing else.
 */
export function plainTextFrom(source: string | null | undefined, limit = 160): string {
  if (!source) return '';

  const text = source
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= limit) return text;
  // Cut on a word boundary: a description ending mid-word looks broken in a
  // search result.
  const cut = text.lastIndexOf(' ', limit);
  return `${text.slice(0, cut > 0 ? cut : limit).trimEnd()}…`;
}
