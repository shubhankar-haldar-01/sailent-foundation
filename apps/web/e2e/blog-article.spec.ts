import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { E2E_POST } from './global-setup';
import { settleAnimations } from './settle-animations';

/**
 * The blog article, "Quiet Essay" (owner, 2026-11-27; AGENTS.md §11 item 32).
 *
 * One centred 680px column that every block shares; the body styled by
 * ARTICLE_PROSE, which the admin editor uses too; one Share and a quiet way to
 * the open campaigns; focus never hidden under the sticky header; and a print
 * that is the article, not the website.
 *
 * Two pages: the seeded post (`global-setup.ts`), a real row with no photo, no
 * tags and no other posts; and `/dev/article`, the sample with every construct
 * — the photograph, a long URL, a wrapping code chip, "N min read", three next
 * reads (development only; the e2e stack runs with APP_ENV=development).
 */
const POST = `/blog/${E2E_POST.slug}`;
const SAMPLE = '/dev/article';

async function expectNoAxeViolations(page: Page) {
  await settleAnimations(page);
  const results = await new AxeBuilder({ page })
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

async function openPost(page: Page) {
  await page.goto(POST);
  await expect(page.getByRole('heading', { level: 1, name: E2E_POST.title })).toBeVisible();
}

async function openSample(page: Page) {
  await page.goto(SAMPLE);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

/** Where the article's parts sit, and how its paragraphs are set. */
function measure(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      return { left: rect.left, width: rect.width };
    };
    const body = document.querySelector('[data-article-body]');
    const paragraph = document.querySelector('[data-article-body] > p');
    const style = paragraph ? getComputedStyle(paragraph) : null;
    return {
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      parts: {
        trail: box('main nav[aria-label="Breadcrumb"]'),
        title: box('article h1'),
        body: box('[data-article-body]'),
        end: box('article > footer'),
        // The photograph (MediaFrame's root comes straight after the header).
        photo: box('article > header + div:not([data-article-body])'),
        latest: box('nav[aria-labelledby="latest-articles"]'),
      },
      // A long URL or code chip that does not wrap shows up here first.
      bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
      paragraph: style
        ? {
            fontSize: style.fontSize,
            lineHeight: style.lineHeight,
            marginBottom: style.marginBottom,
          }
        : null,
    };
  });
}

test.describe('blog article: one centred column', () => {
  for (const [name, open, full] of [
    ['the seeded post', openPost, false],
    ['the sample article', openSample, true],
  ] as const) {
    for (const width of [320, 390, 768, 1024, 1440]) {
      test(`${name} shares one left edge and never scrolls sideways at ${width}px`, async ({
        page,
      }, testInfo) => {
        test.skip(testInfo.project.name !== 'desktop', 'the widths are set here, once');
        await page.setViewportSize({ width, height: 900 });
        await open(page);

        const measured = await measure(page);
        expect(measured.scrollWidth).toBeLessThanOrEqual(measured.clientWidth);
        expect(measured.bodyOverflow).toBe(0);

        const { body, photo, latest } = measured.parts;
        expect(body).not.toBeNull();
        if (full) {
          // The sample has every optional part, so each must be there.
          expect(photo, 'photograph').not.toBeNull();
          expect(latest, 'latest articles').not.toBeNull();
        }
        for (const [part, rect] of Object.entries(measured.parts)) {
          if (!rect) {
            expect(['photo', 'latest'], `${part} is missing`).toContain(part);
            continue;
          }
          expect(Math.abs(rect.left - body!.left), `${part} left edge`).toBeLessThanOrEqual(1);
          // Nothing is wider than the column — the photograph included (the
          // owner chose the text width over a breakout).
          expect(Math.abs(rect.width - body!.width), `${part} width`).toBeLessThanOrEqual(1);
        }

        if (width >= 712) {
          // 680px, centred on the page.
          expect(Math.round(body!.width)).toBe(680);
          expect(Math.abs(body!.left - (measured.clientWidth - 680) / 2)).toBeLessThanOrEqual(1);
        }

        // 18px on a 1.65 line, 24px between paragraphs (AGENTS.md §11 item 23).
        expect(measured.paragraph).toEqual({
          fontSize: '18px',
          lineHeight: '29.7px',
          marginBottom: '24px',
        });
      });
    }
  }

  test('fits this device, and shows the separator only where it cannot be stranded', async ({
    page,
  }) => {
    await openPost(page);

    const measured = await measure(page);
    expect(measured.scrollWidth).toBeLessThanOrEqual(measured.clientWidth);

    const separator = await page.evaluate(() => {
      const line = document.querySelector('article > header > p:last-child');
      const author = line?.querySelector('span.font-medium');
      const dot = line?.querySelector('span[aria-hidden="true"]');
      const date = line?.querySelector('time');
      if (!author || !dot || !date) return null;
      const shown = getComputedStyle(dot).display !== 'none';
      if (!shown) return { shown, withAuthor: null, withDate: null };
      const authorLines = author.getClientRects();
      const top = dot.getBoundingClientRect().top;
      return {
        shown,
        withAuthor: Math.abs(authorLines[authorLines.length - 1]!.top - top) <= 2,
        withDate: Math.abs(date.getBoundingClientRect().top - top) <= 2,
      };
    });
    expect(separator, 'the author, the dot and the date').not.toBeNull();

    // From 768px the author and the date share a line, with the dot between;
    // below it the author takes its own line and the dot is hidden.
    const wide = page.viewportSize()!.width >= 768;
    expect(separator!.shown).toBe(wide);
    if (wide) {
      expect(separator!.withAuthor).toBe(true);
      expect(separator!.withDate).toBe(true);
    }
  });

  test('has no detectable accessibility violations, the sample article included', async ({
    page,
  }) => {
    await openPost(page);
    await expectNoAxeViolations(page);

    await openSample(page);
    await expectNoAxeViolations(page);
  });
});

test.describe('blog article: the editor shows what readers see', () => {
  /** The computed look of the first of each element, inside `root`. */
  function readStyles(page: Page, root: string) {
    return page.evaluate((rootSelector) => {
      const scope = document.querySelector<HTMLElement>(rootSelector)!;
      const pick = (selector: string) => scope.querySelector(selector);
      const read = (element: Element | null, props: string[]) => {
        if (!element) return null;
        const style = getComputedStyle(element);
        return Object.fromEntries(props.map((prop) => [prop, style.getPropertyValue(prop)]));
      };
      const type = ['font-size', 'line-height', 'font-weight', 'font-style', 'color'];
      const box = [...type, 'margin-top', 'margin-bottom'];
      // The width the text actually wraps in: where lines break.
      const frame = getComputedStyle(scope);
      const textWidth =
        scope.clientWidth - parseFloat(frame.paddingLeft) - parseFloat(frame.paddingRight);
      return {
        textWidth: Math.round(textWidth),
        h2: read(pick(':scope > h2'), box),
        h3: read(pick(':scope > h3'), box),
        h4: read(pick(':scope > h4'), box),
        p: read(pick(':scope > p'), box),
        li: read(pick(':scope li + li'), box),
        blockquote: read(pick(':scope > blockquote'), [
          ...box,
          'border-left-width',
          'border-left-color',
          'padding-left',
        ]),
        // Not ProseMirror's zero-size cursor helper (`img.ProseMirror-separator`),
        // which the editor inserts after an inline image and styles itself.
        img: read(pick(':scope img:not(.ProseMirror-separator)'), [
          'margin-top',
          'margin-bottom',
          'border-radius',
        ]),
        link: read(pick(':scope a'), ['color', 'text-decoration-line']),
        boldInLink: read(pick(':scope a strong'), ['color', 'font-weight']),
      };
    }, root);
  }

  test('every element computes the same type, spacing and colour on the page and in the editor', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'compared once, at one width');

    await openSample(page);
    const onPage = await readStyles(page, '[data-article-body]');
    // The brand's link colour, resolved by the browser from the token itself.
    const linkInk = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--primary-ink)';
      document.querySelector('[data-article-body]')!.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });

    await page.goto(`${SAMPLE}?view=editor`);
    const editor = page.getByRole('textbox');
    await expect(editor.locator('h2').first()).toBeVisible();
    const inEditor = await readStyles(page, '[role="textbox"]');

    for (const part of Object.values(onPage)) expect(part).not.toBeNull();
    // Same type, spacing and colour — and the same 680px of text, so the
    // editor breaks its lines exactly where readers' lines break.
    expect(inEditor).toEqual(onPage);
    expect(onPage.textWidth).toBe(680);

    // And what both of them are.
    expect(onPage.img!['border-radius']).toBe('12px');
    expect(onPage.link!.color).toBe(linkInk);
    expect(onPage.link!['text-decoration-line']).toBe('underline');
    expect(onPage.boldInLink!.color).toBe(onPage.link!.color);
    expect(onPage.blockquote!['border-left-width']).toBe('1px');
    expect(onPage.blockquote!['font-style']).toBe('normal');
  });

  test('numbers an ordered list with tabular figures, on the page', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'checked once');
    await openSample(page);
    const numeric = await page
      .locator('[data-article-body] ol > li')
      .first()
      .evaluate((li) => getComputedStyle(li, '::marker').fontVariantNumeric);
    expect(numeric).toContain('tabular-nums');
  });
});

test.describe('blog article: the end of the article', () => {
  test('Share copies the article’s own address and says so', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'clipboard permissions are granted in Chromium only');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    // No share sheet here, so Share copies (the sheet itself is the platform's).
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true });
    });
    await openPost(page);

    await page.getByRole('button', { name: 'Share' }).click();

    await expect(page.getByText('Link copied')).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(new URL(POST, page.url()).toString());
  });

  test('its controls are easy to hit, and the way on is green, not orange', async ({ page }) => {
    await openPost(page);

    const share = await page.getByRole('button', { name: 'Share' }).boundingBox();
    expect(share!.height).toBeGreaterThanOrEqual(44);

    const campaigns = page.getByRole('link', { name: 'See open campaigns' });
    await expect(campaigns).toHaveAttribute('href', '/campaigns');
    expect((await campaigns.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('main .bg-action')).toHaveCount(0);

    // On a touch screen each crumb has a 44×44 hit area.
    if (await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) {
      const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link');
      for (const crumb of await crumbs.all()) {
        const area = await crumb.evaluate((element) => {
          const before = getComputedStyle(element, '::before');
          return { width: parseFloat(before.width), height: parseFloat(before.height) };
        });
        expect(area.width).toBeGreaterThanOrEqual(44);
        expect(area.height).toBeGreaterThanOrEqual(44);
      }
    }
  });

  test('each latest article is a whole-row link, and All articles is easy to hit', async ({
    page,
  }) => {
    await openSample(page);
    const next = page.getByRole('navigation', { name: 'Latest articles' });
    const rows = next.locator('li');
    await expect(rows).toHaveCount(3);

    const all = await next.getByRole('link', { name: 'All articles' }).boundingBox();
    expect(all!.height).toBeGreaterThanOrEqual(44);

    for (const row of await rows.all()) {
      await row.scrollIntoViewIfNeeded();
      const hit = await row.evaluate((li) => {
        const rect = li.getBoundingClientRect();
        const link = li.querySelector('a');
        // A point in the row's bottom padding, away from the title's text:
        // only the link's ::after overlay can answer for it.
        const target = document.elementFromPoint(rect.left + 12, rect.bottom - 8);
        return { height: rect.height, isRowLink: !!link && target?.closest('a') === link };
      });
      expect(hit.height).toBeGreaterThanOrEqual(64);
      expect(hit.isRowLink).toBe(true);
    }
  });
});

test.describe('blog article: focus is never hidden under the sticky header', () => {
  /*
    WCAG 2.4.11 (technique C43). The failure this guards against is a control
    that is ON SCREEN but under the sticky header: the browser counts it as
    visible, so moving focus to it scrolls nothing and the focused control
    stays hidden. The article's own links and buttons carry the header's offset
    as their scroll margin (`ArticleView`), so focus brings them out from under
    it. (A control wholly off screen is centred by the browser either way, so
    it proves nothing; and a site-wide html scroll-padding was tried and
    reverted, see `anchors.spec.ts`.) Focus moves by keyboard, as a person
    moves it.
  */
  test('a control focused from the keyboard under the header is scrolled out from under it', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === 'webkit',
      'WebKit’s default Tab order skips buttons and links (Safari’s “Press Tab to highlight each item” setting)',
    );
    // Reduced motion turns the page's smooth scrolling off (tokens.css), so each
    // move lands at once: where focus lands is the same either way.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openPost(page);
    await page.waitForLoadState('networkidle');
    await settleAnimations(page);

    // Room to scroll (the seeded post is short).
    await page.evaluate(() => {
      document.body.style.paddingBottom = '3000px';
    });

    const share = page.getByRole('button', { name: 'Share' });
    const campaigns = page.getByRole('link', { name: 'See open campaigns' });
    const header = page.locator('header').first();

    // [the control, the one beside it, and the key that moves focus across].
    const moves = [
      [share, campaigns, 'Shift+Tab'],
      [campaigns, share, 'Tab'],
    ] as const;

    for (const [control, neighbour, key] of moves) {
      await neighbour.evaluate((element: HTMLElement) => element.focus({ preventScroll: true }));
      // Park the control 8px below the top of the window: under the sticky header.
      await control.evaluate((element) =>
        window.scrollTo({
          top: element.getBoundingClientRect().top + window.scrollY - 8,
          behavior: 'instant',
        }),
      );
      const headerBox = (await header.boundingBox())!;
      const headerBottom = headerBox.y + headerBox.height;
      expect((await control.boundingBox())!.y).toBeLessThan(headerBottom);

      await page.keyboard.press(key);
      await expect(control).toBeFocused();

      await expect
        .poll(async () => (await control.boundingBox())!.y)
        .toBeGreaterThanOrEqual(headerBottom - 1);
    }
  });
});

test.describe('blog article: print', () => {
  test('prints the article, not the website, in ink from light and from dark mode', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'print is checked once');

    const printed = async (scheme: 'light' | 'dark') => {
      await page.emulateMedia({ media: 'screen', colorScheme: scheme });
      await openPost(page);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
        .toBe(scheme === 'dark');
      await page.emulateMedia({ media: 'print', colorScheme: scheme });
      return page.evaluate(() => {
        const shown = (selector: string) => {
          const element = document.querySelector(selector);
          return !!element && getComputedStyle(element).display !== 'none';
        };
        const paragraph = document.querySelector('[data-article-body] > p');
        const root = getComputedStyle(document.documentElement);
        return {
          // White paper around the article too: a dark colour scheme would
          // paint the page margins in Chromium's dark canvas colour.
          rootScheme: root.colorScheme,
          rootBackground: root.backgroundColor,
          page: getComputedStyle(document.body).getPropertyValue('page'),
          title: shown('article > header'),
          siteHeader: shown('body header'),
          trail: shown('nav[aria-label="Breadcrumb"]'),
          end: shown('article > footer'),
          ink: paragraph ? getComputedStyle(paragraph).color : null,
        };
      });
    };

    const light = await printed('light');
    const dark = await printed('dark');

    for (const result of [light, dark]) {
      expect(result).toMatchObject({
        rootScheme: 'light',
        rootBackground: 'rgb(255, 255, 255)',
        page: 'article',
        title: true,
        siteHeader: false,
        trail: false,
        end: false,
      });
    }
    // Dark mode prints in the same ink as light mode, not in its pale grey.
    expect(dark.ink).not.toBeNull();
    expect(dark.ink).toBe(light.ink);
  });

  test('a printed article drops the next reads and keeps each outside link’s address', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'print is checked once');
    await openSample(page);
    const latest = page.locator('nav[aria-labelledby="latest-articles"]');
    // There on screen…
    await expect(latest).toBeVisible();

    await page.emulateMedia({ media: 'print' });
    // …and not on paper.
    await expect(latest).toBeHidden();

    const after = await page
      .locator('[data-article-body] a[href="https://example.org/guidance"]')
      .evaluate((link) => getComputedStyle(link, '::after').content);
    expect(after).toContain('https://example.org/guidance');

    const internal = await page
      .locator('[data-article-body] a[href="/campaigns"]')
      .evaluate((link) => getComputedStyle(link, '::after').content);
    expect(internal).toBe('none');
  });
});
