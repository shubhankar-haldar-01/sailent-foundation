import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { cn } from '../cn';

/**
 * Every font size in tokens.css must be declared to tailwind-merge (`cn.ts`),
 * or `cn()` takes it for a colour and drops whichever of the two comes first.
 *
 * Found twice: the Donate button's label (2.42:1), and on 2026-12-03 the home
 * hero's campaign spotlight, whose `text-display-hero` headline lost
 * `text-white` and rendered dark ink on the violet. Read from the token file
 * itself, so a size added later without declaring it fails here.
 */
const tokens = readFileSync(
  fileURLToPath(new URL('../../styles/tokens.css', import.meta.url)),
  'utf8',
);
const SIZES = [
  ...new Set(
    [...tokens.matchAll(/^\s+--text-([a-z0-9-]+?)\s*:/gm)]
      .map((match) => match[1]!)
      .filter((name) => !/--|color/.test(name)),
  ),
];

describe('cn: the custom font sizes', () => {
  it('finds the size tokens in tokens.css', () => {
    expect(SIZES).toEqual(expect.arrayContaining(['display-hero', 'section', 'control', 'body']));
  });

  it.each(SIZES)('keeps a text colour beside text-%s, in either order', (size) => {
    for (const merged of [cn('text-white', `text-${size}`), cn(`text-${size}`, 'text-white')]) {
      expect(merged.split(' ')).toEqual(expect.arrayContaining(['text-white', `text-${size}`]));
    }
  });

  it('still lets a later size replace an earlier one', () => {
    expect(cn('text-body', 'text-section')).toBe('text-section');
  });
});

/**
 * The project's font families (`--font-display`, `--font-product`, …) are
 * families, never weights: `cn()` keeps a weight beside them, and a later
 * family replaces an earlier one. Before they were declared, tailwind-merge
 * could not tell `font-product` from a weight (2026-12-04, Poppins on the
 * product cards).
 */
describe('cn: the custom font families', () => {
  it('keeps a weight beside a family, and the later of two families', () => {
    expect(cn('font-product font-bold')).toBe('font-product font-bold');
    expect(cn('font-display font-semibold')).toBe('font-display font-semibold');
    expect(cn('font-display font-product')).toBe('font-product');
    expect(cn('font-bold font-extrabold')).toBe('font-extrabold');
  });
});
