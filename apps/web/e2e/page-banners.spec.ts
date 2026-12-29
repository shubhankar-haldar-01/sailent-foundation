import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { STAFF_STATE } from './global-setup';
import { settleAnimations } from './settle-animations';

/**
 * THE HERO OF THE INTERIOR PAGES, AS THE OWNER'S REFERENCE (owner, 2026-12-05;
 * AGENTS.md §11 item 59): one warm card — a tag pill, a heavy two-line
 * headline (ink, then violet with a marigold stroke), one short line and two
 * buttons in white on the photo, which fills the hero inside the page
 * margins under a black shade at its left. The same view at every width.
 * The homepage keeps its campaign slides.
 *
 * Every project runs the page checks, so each is held at 1280, the iPad Mini,
 * the Pixel 5 and 320px. The admin flow runs once, on desktop.
 */

const PAGES = [
  { path: '/campaigns', title: 'Support causes that create real change' },
  { path: '/programs', title: 'Long-term work, lasting impact' },
  { path: '/stories', title: 'Real voices, real change' },
  { path: '/events', title: 'Come together. Make a difference.' },
  { path: '/about', title: 'Real people. Lasting change.' },
  { path: '/team', title: 'The people behind every possibility.' },
  { path: '/blog', title: 'Ideas, insights and stories that matter' },
  { path: '/contact', title: 'Get in touch. We’re here to help.' },
] as const;

async function expectNoAxeViolations(page: Page) {
  await settleAnimations(page);
  const results = await new AxeBuilder({ page })
    .include('[data-page-banner]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.length,
    })),
  ).toEqual([]);
}

test.describe('the interior hero', () => {
  for (const { path, title } of PAGES) {
    test(`${path}: the photo fills the hero, shaded at the left, the words in white on it`, async ({
      page,
    }) => {
      await page.goto(path);
      await settleAnimations(page);

      const banner = page.locator('[data-page-banner]');
      await expect(banner).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByRole('region', { name: title })).toHaveCount(1);
      const heading = banner.getByRole('heading', { level: 1 });
      await expect(heading).toBeVisible();
      await expect(page.getByRole('navigation', { name: /breadcrumb/i })).toHaveCount(0);
      // The tag, one line and the buttons: no list of facts.
      await expect(banner.getByRole('list')).toHaveCount(0);
      const words = banner.locator('[data-banner-words]');
      await expect(words.locator('p.uppercase')).toBeVisible();
      const buttons = words.getByRole('link');
      expect(await buttons.count()).toBeGreaterThanOrEqual(1);
      expect(await buttons.count()).toBeLessThanOrEqual(2);

      // The headline: heavy, and two rows at every width — each of its lines on
      // one row (owner, 2026-12-05: "should be in two rows only complete").
      const type = await heading.evaluate((element) => {
        const style = getComputedStyle(element);
        const lineHeight = parseFloat(style.lineHeight);
        return {
          weight: style.fontWeight,
          lines: [...element.querySelectorAll(':scope > span')].map((line) =>
            Math.round(line.getBoundingClientRect().height / lineHeight),
          ),
        };
      });
      expect(type).toEqual({ weight: '700', lines: [1, 1] });
      const phone = (page.viewportSize()?.width ?? 0) < 640;

      // The words cover 40% of the hero (owner, 2026-12-05: "make them in 40");
      // on a small phone the column keeps 152px so a button's label fits.
      const share = await banner.evaluate((element) => {
        const card = element.querySelector('[data-banner-card]')!.getBoundingClientRect();
        const column = element.querySelector('[data-banner-words]')!.getBoundingClientRect();
        return Math.round(((column.right - card.left) / card.width) * 100);
      });
      if ((page.viewportSize()?.width ?? 0) >= 430) expect(share).toBeLessThanOrEqual(41);
      else expect(share).toBeLessThanOrEqual(54);
      // Less text on a phone: no sentence under the headline.
      const sentence = words.locator('p.font-medium');
      if (phone) await expect(sentence).toBeHidden();
      else await expect(sentence).toBeVisible();

      // One photo filling the whole hero (owner, 2026-12-05: "it should only
      // the image in full width"; inside the page margins), a black shade on
      // its left ("add these black shade in corner"). The words sit on it.
      const photo = banner.locator('[data-banner-photo]');
      await expect(photo).toHaveCount(1);
      const [cardBox, photoBox, wordsBox] = await Promise.all([
        banner.locator('[data-banner-card]').boundingBox(),
        photo.boundingBox(),
        words.boundingBox(),
      ]);
      for (const edge of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(photoBox![edge] - cardBox![edge])).toBeLessThan(2);
      }
      expect(wordsBox!.x).toBeGreaterThanOrEqual(cardBox!.x);
      expect(wordsBox!.y).toBeGreaterThanOrEqual(cardBox!.y - 1);
      expect(wordsBox!.y + wordsBox!.height).toBeLessThanOrEqual(cardBox!.y + cardBox!.height + 1);
      const look = await banner.evaluate((element) => {
        const frame = element.querySelector('[data-banner-photo]')!;
        const style = getComputedStyle(frame);
        const mask =
          style.getPropertyValue('mask-image') ||
          style.getPropertyValue('-webkit-mask-image') ||
          'none';
        const h1 = element.querySelector('h1')!;
        const shade = element.querySelector('[data-banner-shade]');
        const shadeBox = shade?.getBoundingClientRect();
        const frameBox = frame.getBoundingClientRect();
        return {
          mask,
          opacity: style.opacity,
          color: getComputedStyle(h1).color,
          shade:
            Boolean(shade) && getComputedStyle(shade!).backgroundImage.includes('linear-gradient'),
          shadeCovers:
            Boolean(shadeBox) &&
            Math.abs(shadeBox!.width - frameBox.width) < 2 &&
            Math.abs(shadeBox!.height - frameBox.height) < 2,
        };
      });
      // The photo untouched, the black shade over it (owner, 2026-12-05), white words.
      expect(look).toEqual({
        mask: 'none',
        opacity: '1',
        color: 'rgb(255, 255, 255)',
        shade: true,
        shadeCovers: true,
      });
      // The card itself is the photo's edge: inside the page margins.
      const viewport = page.viewportSize()!.width;
      expect(cardBox!.x).toBeGreaterThan(0);
      expect(cardBox!.x + cardBox!.width).toBeLessThan(viewport);
      // The buttons line up (owner, 2026-12-05: "make sure the design of the
      // button should be align"): one under the other at one width until they
      // fit side by side from 1280px; their left edge on the headline's.
      const boxes = await buttons.evaluateAll((all) =>
        all.map((a) => {
          const b = a.getBoundingClientRect();
          return { left: Math.round(b.left), top: Math.round(b.top), width: Math.round(b.width) };
        }),
      );
      const headlineLeft = await heading.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return Math.round(Math.min(...[...range.getClientRects()].map((b) => b.left)));
      });
      expect(boxes[0]!.left).toBe(headlineLeft);
      if (boxes.length === 2) {
        if (viewport >= 1280) expect(boxes[1]!.top).toBe(boxes[0]!.top);
        else
          expect(boxes[1]).toEqual({ ...boxes[1], left: boxes[0]!.left, width: boxes[0]!.width });
      }

      // The photo is decoration, and there are no heart doodles (owner, 2026-12-05).
      await expect(banner.locator('[data-banner-doodles]')).toHaveCount(0);
      for (const image of await banner.locator('img').all()) {
        await expect(image).toHaveAttribute('alt', '');
      }
      expect(
        await banner.evaluate((element) =>
          [...element.querySelectorAll('img')].every((node) =>
            node.closest('[aria-hidden="true"]'),
          ),
        ),
      ).toBe(true);

      // Nothing runs off the side, down to 320px (WCAG 1.4.10).
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);
    });
  }

  for (const path of ['/campaigns', '/contact', '/about'] as const) {
    test(`${path}: the banner passes axe`, async ({ page }) => {
      await page.goto(path);
      await expectNoAxeViolations(page);
    });
  }

  test('the homepage keeps its campaign slides, not the banner', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-page-banner]')).toHaveCount(0);
  });
});

test.describe('Admin → Page banners', () => {
  test.use({ storageState: STAFF_STATE });

  test('a photo chosen for About is shown on About, and clearing it brings the standard photos back', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'One project is enough.');

    await page.goto('/admin/page-banners');
    await expect(page.getByRole('heading', { level: 1, name: 'Page banners' })).toBeVisible();

    const about = page.locator('#banner-about');
    const hidden = about.locator('input[type="hidden"][name="mediaIds"]');
    // A run that failed half-way may have left a photo: start from none.
    if ((await hidden.inputValue()) !== '') {
      const remove = about.getByRole('button', { name: /^Remove .* from the About banner$/ });
      while ((await remove.count()) > 0) await remove.first().click();
      await about.getByRole('button', { name: 'Save About banner' }).click();
      await expect(about.getByText(/No photo yet/)).toBeVisible({ timeout: 15000 });
    }
    await expect(hidden).toHaveValue('');

    await about.getByRole('button', { name: 'Choose from media library' }).click();
    const firstPhoto = about
      .getByRole('button', { pressed: false })
      .filter({ has: page.locator('img') })
      .first();
    test.skip((await firstPhoto.count()) === 0, 'The E2E library holds no public photo to choose.');
    const chosenSrc = await firstPhoto.locator('img').getAttribute('src');
    await firstPhoto.click();
    await expect(hidden).not.toHaveValue('');

    await about.getByRole('button', { name: 'Save About banner' }).click();
    await expect(about.getByText('Photo chosen.')).toBeVisible({ timeout: 15000 });

    // The public page shows it as the hero's photo.
    await page.goto('/about');
    const photos = page.locator('[data-page-banner] [data-banner-photo] img');
    await expect(photos).toHaveCount(1);
    await expect(photos.first()).toHaveAttribute(
      'src',
      new RegExp(encodeURIComponent(chosenSrc!).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
    );

    // Cleared again, so the rest of the suite sees the standard photos.
    await page.goto('/admin/page-banners');
    const again = page.locator('#banner-about');
    await again.getByRole('button', { name: /^Remove .* from the About banner$/ }).click();
    await expect(again.locator('input[type="hidden"][name="mediaIds"]')).toHaveValue('');
    await again.getByRole('button', { name: 'Save About banner' }).click();
    await expect(again.getByText(/No photo yet/)).toBeVisible({ timeout: 15000 });

    await page.goto('/about');
    await expect(
      page.locator('[data-page-banner] [data-banner-photo] img').first(),
    ).toHaveAttribute('src', /about-hero-photo/);
  });

  test('the admin menu offers Page banners', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'One project is enough.');
    // That the media library names a banner photo as in use is covered
    // against the API (apps/api/test/page-banners.spec.ts, "the media library").
    await page.goto('/admin');
    await expect(page.getByRole('link', { name: 'Page banners' }).first()).toHaveAttribute(
      'href',
      '/admin/page-banners',
    );
  });
});
