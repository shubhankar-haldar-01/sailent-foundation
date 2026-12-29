/**
 * How an article's body looks, on the public page (`components/blog/article-view.tsx`)
 * AND in the admin editor (`CONTENT_CLASS` in `components/admin/article-editor.tsx`):
 * one definition, so the two cannot drift (owner, 2026-11-27; AGENTS.md §11 items 26
 * and 32).
 *
 * `renderMarkdown` (`lib/blog/markdown.tsx`) emits bare h2/h3/h4/p/ul/ol/li/
 * blockquote/a/strong/em/code/img with no classes; this styles them from their
 * wrapper. Render its output inside an element carrying this class.
 *
 * A TypeScript constant rather than a hand-written `@utility`: the type tokens
 * (`--text-h3`, `--text-body-lg`…) live in `@theme inline`, so Tailwind inlines
 * their values into its own utilities and a hand-written rule would have to
 * restate them. These are the real utilities, and `cn()` keeps every one of
 * them (`lib/blog/__tests__/article-prose.test.ts`).
 *
 * Joined with spaces, never through `cn()`, where the strings are combined.
 */
export const ARTICLE_PROSE = [
  // 18px on a 1.65 line (Body Large), ink at 90%; even wrapping; long URLs never overflow at 320px.
  'text-body-lg text-foreground/90 text-pretty wrap-break-word',
  '[&>:first-child]:mt-0 [&>:last-child]:mb-0',
  // Paragraphs, 24px apart.
  '[&>p]:my-6',
  // The author's #, ## and ### → 24 / 20 / 18px, more space above than below. The calm
  // scale again since 2026-11-29 (owner: "simple design", "Plain single column"): the
  // title is 38px there, and a 30px section heading crowded it. SEMIBOLD, said here: the
  // base layer's headings went to 500 on 2026-12-04, which left an article's sections at
  // 500 over 18px text — barely a step. Bold again (owner, 2026-12-07, with a reference
  // article: "you can see the content design where should be bold where should be
  // small"), as the site's section titles have been since 2026-12-06.
  '[&>:is(h2,h3,h4)]:text-foreground [&>:is(h2,h3,h4)]:font-semibold',
  '[&>h2]:text-h3 [&>h2]:mt-12 [&>h2]:mb-3',
  '[&>h3]:text-h4 [&>h3]:mt-10 [&>h3]:mb-2',
  '[&>h4]:text-body-lg [&>h4]:leading-snug [&>h4]:mt-8 [&>h4]:mb-2',
  // The block after a heading sits right under it (specificity 0,1,2 beats the 0,1,1 margins).
  '[&>:is(h2,h3,h4)+:is(h2,h3,h4,p,ul,ol,blockquote)]:mt-0',
  // Flat lists in the paragraph's size, ink and leading; muted markers; tabular numbers.
  '[&>:is(ul,ol)]:my-6 [&>:is(ul,ol)]:pl-7 [&>ul]:list-disc [&>ol]:list-decimal [&_li+li]:mt-3',
  '[&_li]:marker:text-muted-foreground [&_ol>li]:marker:[font-variant-numeric:tabular-nums]',
  // A quote: plain — upright 20px in full ink at the body's weight, behind a 2px neutral
  // rule (2026-11-29, "Plain single column"; the 24px pull-quote at 500 went). On the
  // article page a quote with its speaker is a figure, the name under it in small muted
  // type (the editor has no figure: it shows the name as the line it is).
  '[&>:is(blockquote,figure)]:my-10 [&>blockquote]:border-l-2 [&>blockquote]:border-border-strong [&>blockquote]:pl-5 sm:[&>blockquote]:pl-6 [&>blockquote]:text-xl/normal [&>blockquote]:text-foreground',
  '[&>figure]:border-l-2 [&>figure]:border-border-strong [&>figure]:pl-5 sm:[&>figure]:pl-6 [&>figure>blockquote]:text-xl/normal [&>figure>blockquote]:text-foreground',
  '[&>figure>figcaption]:mt-3 [&>figure>figcaption]:text-body-sm [&>figure>figcaption]:text-muted-foreground',
  // Links: the only colour in the text, always underlined, thicker on hover (instant).
  '[&_a]:text-primary [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-[0.18em] [&_a]:hover:decoration-2',
  // Bold at 600 in full ink; inside a link it keeps the link's green.
  '[&_strong]:font-semibold [&_strong]:text-foreground [&_a_strong]:text-current',
  // Inline code: the muted chip. Its padding is SLICED where it wraps, not cloned: cloned
  // padding pushed a wrapped chip up to 5px past the column at some phone widths (Chromium,
  // 306/364/390px), because the line breaker does not count it.
  '[&_code]:bg-muted [&_code]:rounded [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[0.9em]',
  // Images: column width, natural ratio, 12px corners. Written in rem: the admin's --radius is 6px, so rounded-xl would be 10px in the editor.
  '[&_img]:my-8 [&_img]:block [&_img]:h-auto [&_img]:w-full [&_img]:rounded-[0.75rem]',
].join(' ');
