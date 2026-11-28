import { expect, test, type Page } from '@playwright/test';

import { E2E_POST } from './global-setup';

/**
 * Where in-page jumps land, and that focus inside the sticky header never moves
 * the page.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHY THIS FILE EXISTS (2026-11-27). For the blog article, a site-wide
 * `scroll-padding-top` on html was tried and reverted after an independent
 * review measured two regressions:
 *
 *   • it is ADDED to a section's own `scroll-mt-*`, so a campaign section
 *     (scroll-mt-32) landed ~208/216px down instead of 128px — a 100px gap
 *     under the section nav — and an FAQ category (scroll-mt-24) at 176/184px
 *     instead of 96px;
 *   • it scrolled the page whenever focus landed inside the stuck header
 *     (Shift+Tab into it moved the page 430px a press).
 *
 * These pin the behaviour both regressions broke.
 * ══════════════════════════════════════════════════════════════════════════
 */

// Smooth scrolling off (tokens.css honours reduced motion), so a jump lands at once.
test.use({ reducedMotion: 'reduce' });

/** Room to scroll any section to the top of the window, however short the page. */
async function makeRoom(page: Page) {
  await page.evaluate(() => {
    document.body.style.paddingBottom = '3000px';
  });
}

const topOf = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) => Math.round(element.getBoundingClientRect().top));

test('a campaign section link lands the section just under the section nav, at 128px', async ({
  page,
}) => {
  await page.goto('/campaigns/school-kits-jharkhand');
  const nav = page.getByRole('navigation', { name: 'Campaign sections' });
  await expect(nav).toBeVisible();
  await makeRoom(page);

  await nav.getByRole('link', { name: 'About' }).click();

  // The section's own scroll-mt-32, and nothing added to it.
  await expect.poll(() => topOf(page, '#campaign-about')).toBeGreaterThanOrEqual(126);
  expect(await topOf(page, '#campaign-about')).toBeLessThanOrEqual(130);
});

test('an FAQ category link lands its section level with the category list, at 96px', async ({
  page,
}) => {
  await page.goto('/faq');
  const categories = page.getByRole('navigation', { name: 'FAQ categories' });
  const first = categories.getByRole('link').first();
  await expect(first).toBeVisible();
  const target = `#${(await first.getAttribute('href'))!.split('#')[1]}`;
  await makeRoom(page);
  // Start below the section, so the jump has to bring it up.
  await page.evaluate(() => window.scrollTo({ top: 2000, behavior: 'instant' }));

  await first.click();

  // The section's own scroll-mt-24 (the list is sticky at 96px from lg).
  await expect.poll(() => topOf(page, target)).toBeGreaterThanOrEqual(94);
  expect(await topOf(page, target)).toBeLessThanOrEqual(98);
});

test('moving focus into the stuck site header never scrolls the page', async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === 'webkit',
    'WebKit’s default Tab order skips buttons and links (Safari’s “Press Tab to highlight each item” setting)',
  );
  await page.goto(`/blog/${E2E_POST.slug}`);
  await expect(page.getByRole('heading', { level: 1, name: E2E_POST.title })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await makeRoom(page);
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }));
  // Where the page really is (the browser may clamp the scroll): well down it,
  // so the header is stuck and a jump would show.
  const start = await page.evaluate(() => window.scrollY);
  expect(start).toBeGreaterThan(400);

  // Focus the page's first control without scrolling, then walk back into the header.
  await page
    .locator('main')
    .getByRole('link')
    .first()
    .evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));

  const header = page.locator('header').first();
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press('Shift+Tab');
    // Focus is in the header, and the page has not moved.
    expect(await header.evaluate((bar) => bar.contains(document.activeElement))).toBe(true);
    expect(await page.evaluate(() => window.scrollY)).toBe(start);
  }
});
