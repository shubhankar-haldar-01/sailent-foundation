import { describe, expect, it } from 'vitest';
import { cn } from '@sailent/ui';

import { CONTENT_CLASS } from '@/components/admin/article-editor';

import { ARTICLE_PROSE } from '../article-prose';

/*
  ONE DEFINITION OF HOW AN ARTICLE BODY LOOKS (2026-11-27; AGENTS.md §11 items
  26 and 32): the public page and the admin editor both use ARTICLE_PROSE, so
  the writer sees what readers see.
*/
describe('ARTICLE_PROSE', () => {
  it('survives cn() whole: tailwind-merge drops none of its classes', () => {
    expect(cn(ARTICLE_PROSE)).toBe(ARTICLE_PROSE);
  });

  it('is what the admin editor styles its content with', () => {
    expect(CONTENT_CLASS).toContain(ARTICLE_PROSE);
  });

  it('writes image corners in rem, so the admin’s smaller radius cannot shrink them', () => {
    expect(ARTICLE_PROSE).toContain('[&_img]:rounded-[0.75rem]');
  });

  it.each(['italic', 'border-l-4', 'border-primary', 'rounded-xl', 'leading-[1.75]'])(
    'no longer carries the old look: %s',
    (old) => {
      const tokens = ARTICLE_PROSE.split(/\s+/);
      // Neither on its own nor after a variant, e.g. `[&>blockquote]:italic`.
      expect(tokens).not.toContain(old);
      expect(tokens.some((token) => token.endsWith(`:${old}`))).toBe(false);
    },
  );
});
