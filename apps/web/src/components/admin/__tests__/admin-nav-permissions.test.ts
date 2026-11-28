import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { adminNav } from '../admin-sidebar';

/**
 * Every admin menu item must name a permission that exists (2026-11-28).
 *
 * The sidebar hides an item unless the signed-in account holds its permission.
 * Reports, Tax compliance and Email templates named `report.view`, `tax.read`
 * and `notification.manage` — keys that were never seeded — so nobody could
 * ever see them, and nothing failed. The permission list lives in the database
 * seed (the web does not depend on @sailent/database), so it is read as text.
 */
const SEED = resolve(__dirname, '../../../../../../packages/database/src/seed/permissions.ts');
const seeded = new Set(
  [...readFileSync(SEED, 'utf8').matchAll(/key:\s*'([a-z_.]+)'/g)].map((m) => m[1]),
);

describe('admin menu permissions', () => {
  it('reads the real permission list', () => {
    expect(seeded.size).toBeGreaterThan(50);
    expect(seeded.has('reports.read')).toBe(true);
  });

  it('names only permissions that exist', () => {
    const missing = adminNav
      .flatMap((group) => group.items)
      .filter((item) => item.permission && !seeded.has(item.permission))
      .map((item) => `${item.label}: ${item.permission}`);
    expect(missing).toEqual([]);
  });

  it('shows Reports and Tax compliance to anyone who can read reports', () => {
    const finance = adminNav.flatMap((group) => group.items);
    expect(finance.find((item) => item.href === '/admin/reports')?.permission).toBe('reports.read');
    expect(finance.find((item) => item.href === '/admin/tax')?.permission).toBe('reports.read');
  });
});
