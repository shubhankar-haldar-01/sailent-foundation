/**
 * Reading time, one formula for the editor and the public page (owner, 2026-11-27).
 *
 * No React or Tiptap import: the public article page uses this on the server,
 * and pulling the editor's schema in for one division would ship Tiptap to
 * every reader.
 */

/**
 * Words in a Markdown article — the WHOLE article, never the 160-character
 * summary `plainTextFrom` makes for a meta description.
 *
 * Images are dropped (alt text is not read as prose), a link counts as its
 * text, and heading, quote and list markers are not words. A token counts only
 * if it holds a letter or a digit, so a stray `*` or `—` adds nothing.
 */
export function countWords(markdown: string | null | undefined): number {
  if (!markdown) return 0;

  const text = markdown
    // Images: `![alt](src)`.
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    // Links: keep the text, drop the address.
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Heading, quote and list markers at the start of a line.
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '');

  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/** Words in a Markdown article, for "512 words · 3 min read". */
export function readingStats(words: number): { words: number; minutes: number } {
  return { words, minutes: Math.max(1, Math.round(words / 200)) };
}
