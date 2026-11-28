import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/*
  Every custom text size the app uses is defined in the theme (2026-11-28).

  `text-2xs` (the gate screens' small print) and `text-display-xs` (the
  check-in screen's headings) were used without being defined, so Tailwind
  generated nothing and the text fell back to the body size — silently. This
  reads the theme's `@theme inline` block in packages/ui/src/styles/tokens.css
  and every source file under apps/web/src, and fails on a custom size class
  the theme does not define. (Tailwind's own sizes — text-xs … text-9xl — are
  not custom and are not checked.)
*/

const tokens = readFileSync(
  resolve(__dirname, '../../../../../packages/ui/src/styles/tokens.css'),
  'utf8',
);
const theme = tokens.slice(tokens.indexOf('@theme inline {'));
const defined = new Set(
  [...theme.matchAll(/--text-([a-z0-9]+(?:-[a-z0-9]+)*):/g)].map((match) => match[1]),
);

/** The project's own size names, as the theme spells them. */
const CUSTOM_SIZE =
  /\btext-(\d?xs-custom|2xs|display(?:-[a-z]+)?|h[1-6]|body(?:-[a-z]+)?|caption|overline|section)\b/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === '__tests__' || name === 'node_modules' ? [] : sourceFiles(path);
    }
    return /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

describe('the type scale', () => {
  it('defines the gate screens’ small print, `text-2xs`, at the scale’s 12px floor', () => {
    expect(theme).toMatch(/--text-2xs:\s*0\.75rem;/);
    expect(theme).toMatch(/--text-2xs--line-height:\s*1\.35;/);
  });

  it('defines every custom text size the app uses', () => {
    const missing = new Map<string, string[]>();
    for (const file of sourceFiles(resolve(__dirname, '../..'))) {
      for (const match of readFileSync(file, 'utf8').matchAll(CUSTOM_SIZE)) {
        const name = match[1]!;
        if (defined.has(name)) continue;
        missing.set(name, [...(missing.get(name) ?? []), file.split('/src/')[1] ?? file]);
      }
    }
    expect(Object.fromEntries(missing)).toEqual({});
  });
});
