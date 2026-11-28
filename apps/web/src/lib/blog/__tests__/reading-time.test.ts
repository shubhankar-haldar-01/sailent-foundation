import { describe, expect, it } from 'vitest';

import { countWords, readingStats } from '../reading-time';

/*
  One reading-time formula for the editor and the public page (2026-11-27).
  The page shows "N min read" from 2 minutes, so the count must be of the
  whole article — never the 160-character summary made for a meta description.
*/
describe('countWords', () => {
  it('ignores heading, list and quote markers', () => {
    expect(countWords('# One\n\n## Two\n\n- three\n- four\n\n1. five\n\n> six')).toBe(6);
  });

  it('drops images and link addresses, and counts a link as its text', () => {
    expect(
      countWords(
        '![alt text that is not prose](https://example.org/a.jpg) Read [the full report](https://example.org/report) today.',
      ),
    ).toBe(5);
  });

  it('never counts a link’s address as a word, even with no text around it', () => {
    // Without the link rule the bare address would count as a second word.
    expect(countWords('[](https://example.org/report) word')).toBe(1);
  });

  it('counts only tokens with a letter or a digit', () => {
    expect(countWords('Kits — 2026 * delivered')).toBe(3);
  });

  it('counts the whole article, not a summary of it', () => {
    const post = Array.from(
      { length: 45 },
      () => 'one two three four five six seven eight nine ten',
    ).join('\n\n');
    expect(countWords(post)).toBe(450);
  });

  it('is zero for an empty article', () => {
    expect(countWords('')).toBe(0);
    expect(countWords(null)).toBe(0);
    expect(countWords(undefined)).toBe(0);
  });
});

describe('readingStats', () => {
  it('reads at 200 words a minute, never under one minute', () => {
    expect(readingStats(450).minutes).toBe(2);
    expect(readingStats(299).minutes).toBe(1);
    expect(readingStats(0).minutes).toBe(1);
    expect(readingStats(450).words).toBe(450);
  });
});
