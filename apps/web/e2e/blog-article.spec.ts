import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { E2E_POST } from './global-setup';
import { settleAnimations } from './settle-animations';

/**
 * The blog article is A GLASS CARD ON A SOFT GLOW (owner, 2026-11-29: "make
 * the card design more elegant and modern … nexus like design"; chose "Soft
 * glow and glass card"; AGENTS.md §11 item 32).
 *
 * A frosted card — part of the surface, blurred, a hairline, 24px corners
 * (20px on a phone), a soft neutral shadow — over a green and blue glow at the
 * top of the page; and inside it ONE column — the title, the photograph, the
 * body and the end share one left edge and one width (832px from 1024px since the
 * card was made 20% wider on 2026-12-07; 680px before) —
 * and nothing after the card: no "Latest articles" (owner, the same day:
 * "remove this section"); the body styled by ARTICLE_PROSE, which the admin
 * editor uses too; the share bar (owner, 2026-11-29, from a reference image:
 * "Share this article" and round buttons for Facebook, X, WhatsApp and Copy
 * link; no LinkedIn and no "See open campaigns" — owner, the same day); focus
 * never hidden under the sticky header; and a print that is the article, not
 * the website, with no card and no glow.
 *
 * Two pages: the seeded post (`global-setup.ts`), a real row with no photo, no
 * tags and no other posts; and `/dev/article`, the sample with every construct
 * — the photograph, a long URL, a wrapping code chip, and three
 * other posts in its data, which the page must not list (development only;
 * the e2e stack runs with APP_ENV=development).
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
      return { left: rect.left, width: rect.width, top: rect.top, bottom: rect.bottom };
    };
    const body = document.querySelector('[data-article-body]');
    const paragraph = document.querySelector('[data-article-body] > p');
    const style = paragraph ? getComputedStyle(paragraph) : null;
    const card = document.querySelector('[data-article-card]');
    const cardStyle = card ? getComputedStyle(card) : null;
    return {
      // The card the article sits in, and the page's ground behind it.
      card:
        card && cardStyle
          ? {
              ...box('[data-article-card]')!,
              border: cardStyle.borderTopWidth,
              radius: cardStyle.borderTopLeftRadius,
              shadow: cardStyle.boxShadow,
              background: cardStyle.backgroundColor,
              blur:
                cardStyle.getPropertyValue('backdrop-filter') ||
                cardStyle.getPropertyValue('-webkit-backdrop-filter'),
              padding: parseFloat(cardStyle.paddingLeft),
            }
          : null,
      // The glow that sat behind the card until 2026-12-07; none now.
      glow: (() => {
        const glow = document.querySelector<HTMLElement>('[data-article-glow]');
        if (!glow) return null;
        const glowStyle = getComputedStyle(glow);
        const rect = glow.getBoundingClientRect();
        return {
          hidden: glow.getAttribute('aria-hidden'),
          gradients: (glowStyle.backgroundImage.match(/radial-gradient/g) ?? []).length,
          pointerEvents: glowStyle.pointerEvents,
          zIndex: glowStyle.zIndex,
          left: rect.left,
          width: rect.width,
        };
      })(),
      ground: getComputedStyle(document.body).backgroundColor,
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      // No visible breadcrumb trail since 2026-11-29 (owner): the title leads the column.
      trail: document.querySelectorAll('main nav[aria-label="Breadcrumb"]').length,
      // The reading column, inside the card.
      parts: {
        body: box('[data-article-body]'),
        end: box('[data-article-card] > footer'),
      },
      // The header, above the card: since 2026-12-08 the story page's — the
      // photograph, then the title centred under it.
      titleAlign: (() => {
        const h1 = document.querySelector('article > header h1');
        return h1 ? getComputedStyle(h1).textAlign : null;
      })(),
      header: {
        title: box('article > header h1'),
        photo: box('article > header > figure > div'),
        // No facts row under the photograph since 2026-12-07 (owner).
        facts: box('article > header > ul'),
      },
      // The date, as a capsule at the top of the card (owner, 2026-12-07).
      date: box('[data-article-card] > [data-article-date]'),
      // No "Latest articles" under the article since 2026-11-29 (owner).
      latest: document.querySelectorAll('nav[aria-labelledby="latest-articles"]').length,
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

        const { body } = measured.parts;
        const { title, photo, facts } = measured.header;
        expect(body).not.toBeNull();
        expect(measured.trail, 'no breadcrumb trail').toBe(0);
        expect(measured.latest, 'no latest articles').toBe(0);
        if (full) {
          // The sample has a photograph, so it must be there.
          expect(photo, 'photograph').not.toBeNull();
        }
        for (const [part, rect] of Object.entries(measured.parts)) {
          if (!rect) {
            expect(part, `${part} is missing`).toBe('photo');
            continue;
          }
          // The body and the end share the 832px column: the same left edge and
          // the same width, nothing wider than the text.
          expect(Math.abs(rect.left - body!.left), `${part} left edge`).toBeLessThanOrEqual(1);
          expect(Math.abs(rect.width - body!.width), `${part} width`).toBeLessThanOrEqual(1);
        }

        // THE HEADER, as the story page's since 2026-12-08 (owner: "do it with
        // blog detail page now"): the photograph first, across the page's
        // content width inside its margins at every width ("the both side
        // should free space", 2026-12-06), then the title CENTRED under it —
        // centred text on the page's centre line, never wider than 48rem —
        // then the card. With no photograph the title comes first.
        // Nothing else in the header since 2026-12-07: the date is a capsule
        // at the top of the card, on the text's left edge, never wider than it.
        expect(title).not.toBeNull();
        expect(facts).toBeNull();
        expect(measured.titleAlign).toBe('center');
        expect(
          Math.abs(title!.left + title!.width / 2 - measured.clientWidth / 2),
          'title centred',
        ).toBeLessThanOrEqual(1);
        expect(title!.width).toBeLessThanOrEqual(768 + 1);
        expect(title!.bottom).toBeLessThan(measured.card!.top);
        const { date } = measured;
        expect(date, 'the date capsule').not.toBeNull();
        expect(Math.abs(date!.left - body!.left)).toBeLessThanOrEqual(1);
        expect(date!.width).toBeLessThanOrEqual(body!.width);
        expect(date!.top).toBeLessThan(body!.top);
        if (photo) {
          expect(photo.left).toBeGreaterThanOrEqual(16);
          expect(
            Math.abs(photo.left + photo.width / 2 - measured.clientWidth / 2),
            'photo centred',
          ).toBeLessThanOrEqual(1);
          // Wider than the text, and above the title.
          expect(photo.width).toBeGreaterThanOrEqual(body!.width - 1);
          expect(photo.bottom).toBeLessThan(title!.top);
        }

        // THE CARD: frosted glass — a hairline, 24px corners (20px on a phone),
        // a soft shadow, the blur, and a ground that is not the page's; the
        // column sits inside it with the same padding on both sides, and the
        // card is centred on the page.
        const card = measured.card!;
        expect(card).not.toBeNull();
        expect(card.border).toBe('1px');
        expect(card.radius).toBe(width >= 640 ? '24px' : '20px');
        expect(card.shadow).not.toBe('none');
        expect(card.blur).toContain('blur(');
        expect(card.background).not.toBe(measured.ground);

        // NO GLOW since 2026-12-07 (owner: "it should be this color #F9F9FC on the
        // blog detail page background"): the page's own ground, as every page.
        expect(measured.glow).toBeNull();
        expect(card.padding).toBeGreaterThanOrEqual(20);
        expect(Math.abs(body!.left - (card.left + 1 + card.padding))).toBeLessThanOrEqual(1);
        expect(Math.abs(body!.width - (card.width - 2 - card.padding * 2))).toBeLessThanOrEqual(1);
        expect(
          Math.abs(card.left + card.width / 2 - measured.clientWidth / 2),
          'card centred',
        ).toBeLessThanOrEqual(1);
        // Never touching the window's edge: the page's gutter stays around it.
        expect(card.left).toBeGreaterThanOrEqual(16);

        if (width >= 1024) {
          // 832px of text, as in the admin editor: the card 20% wider since 2026-12-07
          // (owner: "make the blog content card 20 percent increases width"), 914px.
          expect(Math.round(body!.width)).toBe(832);
          expect(Math.round(card.width)).toBe(914);
          expect(card.padding).toBe(40);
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

  test('fits this device, and gives the date as a capsule in the card — no author, no reading time', async ({
    page,
  }) => {
    await openPost(page);

    const measured = await measure(page);
    expect(measured.scrollWidth).toBeLessThanOrEqual(measured.clientWidth);

    /*
      The date, as a capsule at the top of the card (owner, 2026-12-07: "add
      these info - 29 November 2026 Published in this card with capsule
      design"), on one line; no author and no reading time (owner, the same
      day: "dont want this Development Admin Written by and 1 min read Reading
      time in blog details page"), and nothing under the photograph.
    */
    const capsule = await page.evaluate(() => {
      const pill = document.querySelector('[data-article-card] > [data-article-date]');
      if (!pill) return null;
      const style = getComputedStyle(pill);
      return {
        first: pill.parentElement?.firstElementChild === pill,
        text: (pill.textContent ?? '').replace(/\s+/g, ' ').trim(),
        time: Boolean(pill.querySelector('time[datetime]')),
        round: parseFloat(style.borderTopLeftRadius) >= pill.getBoundingClientRect().height / 2,
        oneLine: pill.getBoundingClientRect().height < 48,
        factsRow: document.querySelectorAll('article > header > ul').length,
        disc: document.querySelectorAll('article > header .rounded-full').length,
      };
    });
    expect(capsule, 'the date capsule').not.toBeNull();
    expect(capsule!.first).toBe(true);
    expect(capsule!.text).toMatch(/^Published ?\d{1,2} [A-Z][a-z]+ \d{4}$/);
    expect(capsule!.time).toBe(true);
    expect(capsule!.round).toBe(true);
    expect(capsule!.oneLine).toBe(true);
    expect(capsule!.factsRow).toBe(0);
    expect(capsule!.disc).toBe(0);
    await expect(page.locator('article')).not.toContainText(/Written by|Reading time|min read/);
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
    // Same type, spacing and colour — and the same 832px of text (680px until
    // 2026-12-07), so the editor breaks its lines exactly where readers' lines break.
    expect(inEditor).toEqual(onPage);
    expect(onPage.textWidth).toBe(832);

    // And what both of them are.
    expect(onPage.img!['border-radius']).toBe('12px');
    expect(onPage.link!.color).toBe(linkInk);
    expect(onPage.link!['text-decoration-line']).toBe('underline');
    expect(onPage.boldInLink!.color).toBe(onPage.link!.color);
    // The quote's rule: 2px, upright.
    expect(onPage.blockquote!['border-left-width']).toBe('2px');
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
  test('Copy link copies the article’s own address and says so', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'clipboard permissions are granted in Chromium only');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openPost(page);

    await page.getByRole('button', { name: 'Copy link' }).click();

    await expect(page.getByText('Link copied')).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe(new URL(POST, page.url()).toString());
  });

  test('the share bar is a rounded panel in the column, with four round controls that are easy to hit', async ({
    page,
  }) => {
    await openPost(page);

    const bar = page.getByRole('group', { name: 'Share this article' });
    await expect(bar).toBeVisible();
    await expect(bar.getByText('Share this article')).toBeVisible();

    const shape = await bar.evaluate((panel) => {
      const style = getComputedStyle(panel);
      const rect = panel.getBoundingClientRect();
      const body = document.querySelector('[data-article-body]')!.getBoundingClientRect();
      const card = getComputedStyle(document.querySelector('article[data-print="article"]')!);
      return {
        radius: style.borderTopLeftRadius,
        border: style.borderTopWidth,
        // Its own ground: not the card's.
        ownGround: style.backgroundColor !== card.backgroundColor,
        // The column's edge and width, like everything else in the card.
        inColumn: Math.abs(rect.left - body.left) <= 1 && Math.abs(rect.width - body.width) <= 1,
        controls: Array.from(panel.querySelectorAll('a, button')).map((control) => {
          const box = control.getBoundingClientRect();
          return {
            width: Math.round(box.width),
            height: Math.round(box.height),
            round: getComputedStyle(control).borderTopLeftRadius,
            // Inside the panel, never spilling out of it on a phone.
            inside: box.left >= rect.left && box.right <= rect.right + 0.5,
          };
        }),
      };
    });
    expect(shape.radius).toBe('20px');
    expect(shape.border).toBe('1px');
    expect(shape.ownGround).toBe(true);
    expect(shape.inColumn).toBe(true);
    expect(shape.controls).toHaveLength(4);
    for (const control of shape.controls) {
      expect(control.width).toBe(44);
      expect(control.height).toBe(44);
      expect(parseFloat(control.round)).toBeGreaterThanOrEqual(22);
      expect(control.inside).toBe(true);
    }
  });

  test('each network button is a plain link to that network’s share page, with this article’s address', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'the links are the same on every device');
    await openPost(page);

    const address = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(address).toMatch(new RegExp(`${POST}$`));
    const encoded = encodeURIComponent(address!);
    const title = encodeURIComponent(E2E_POST.title);

    const bar = page.getByRole('group', { name: 'Share this article' });
    const links = await bar.getByRole('link').evaluateAll((anchors) =>
      anchors.map((anchor) => ({
        name: anchor.getAttribute('aria-label'),
        href: anchor.getAttribute('href'),
        target: anchor.getAttribute('target'),
        rel: anchor.getAttribute('rel'),
      })),
    );
    const newTab = { target: '_blank', rel: 'noopener noreferrer' };
    expect(links).toEqual([
      {
        name: 'Share on Facebook (opens in a new tab)',
        href: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
        ...newTab,
      },
      {
        name: 'Share on X (opens in a new tab)',
        href: `https://x.com/intent/post?text=${title}&url=${encoded}`,
        ...newTab,
      },
      {
        name: 'Share on WhatsApp (opens in a new tab)',
        href: `https://api.whatsapp.com/send?text=${title}%20${encoded}`,
        ...newTab,
      },
    ]);
    // Nothing is loaded from the networks: no script, frame or image in the bar.
    await expect(bar.locator('script, iframe, img')).toHaveCount(0);
  });

  test('the share bar is the end: no LinkedIn, no "See open campaigns", no orange', async ({
    page,
  }) => {
    await openPost(page);

    // Removed (owner, 2026-11-29: "remove the linkedin icon and the See open campaigns").
    // In the article only: the site footer keeps its own LinkedIn link.
    const article = page.locator('article[data-print="article"]');
    await expect(article.getByRole('link', { name: /LinkedIn/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'See open campaigns' })).toHaveCount(0);
    // The share bar is the last thing in the card's end.
    const last = await page.evaluate(() =>
      document
        .querySelector('[data-article-card] > footer')
        ?.lastElementChild?.getAttribute('role'),
    );
    expect(last).toBe('group');
    await expect(page.locator('main .bg-action')).toHaveCount(0);

    // No breadcrumb trail to tap (owner, 2026-11-29: "i dont want this
    // navigation in public website").
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(0);
  });

  test('the page ends with the article: no "Latest articles", even when there are other posts', async ({
    page,
  }) => {
    // The sample's data carries three other posts (owner, 2026-11-29: "remove
    // this section" — the list that used to follow the article).
    await openSample(page);

    await expect(page.getByRole('navigation', { name: 'Latest articles' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Latest articles' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'All articles' })).toHaveCount(0);
    await expect(page.locator('main a[href^="/blog/"]')).toHaveCount(0);

    // Nothing of the page's own comes after the article's footer: the card is
    // the last thing in the article (its header above it since 2026-12-06), the
    // footer the last thing in the card, and nothing follows the article.
    const after = await page.evaluate(() => {
      const article = document.querySelector('article[data-print="article"]')!;
      const card = document.querySelector('[data-article-card]')!;
      return {
        cardLast: article.lastElementChild?.contains(card) ?? false,
        lastInCard: card.lastElementChild?.tagName,
        nextSibling: article.nextElementSibling?.tagName ?? null,
      };
    });
    expect(after).toEqual({ cardLast: true, lastInCard: 'FOOTER', nextSibling: null });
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

    // Room to scroll: the seeded post is short, and nothing follows an article
    // since 2026-11-29. WAITED FOR — under reduced motion every property still
    // "transitions" for 0.01ms (tokens.css), so the padding lands a frame
    // later, and a scroll made before that is clamped to the page's own height
    // (the "Latest articles" list used to make the page tall enough to hide it).
    await page.evaluate(() => {
      document.body.style.paddingBottom = '3000px';
    });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight))
      .toBeGreaterThanOrEqual(3000);

    // The share bar's last two controls (the article's last controls since the
    // "See open campaigns" link went, 2026-11-29).
    const whatsapp = page.getByRole('link', { name: /Share on WhatsApp/ });
    const copy = page.getByRole('button', { name: 'Copy link' });
    const header = page.locator('header').first();

    // [the control, the one beside it, and the key that moves focus across].
    const moves = [
      [whatsapp, copy, 'Shift+Tab'],
      [copy, whatsapp, 'Tab'],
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
          end: shown('[data-article-card] > footer'),
          ink: paragraph ? getComputedStyle(paragraph).color : null,
          titleInk: getComputedStyle(document.querySelector('article h1')!).color,
          // On paper there is no card and no glow: no border, padding, ground,
          // shadow or blur.
          card: (() => {
            const style = getComputedStyle(document.querySelector('[data-article-card]')!);
            return [
              style.borderTopWidth,
              style.paddingLeft,
              style.backgroundColor,
              style.boxShadow,
              style.getPropertyValue('backdrop-filter') || 'none',
            ];
          })(),
          glow: shown('[data-article-glow]'),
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
        end: false,
        card: ['0px', '0px', 'rgba(0, 0, 0, 0)', 'none', 'none'],
        glow: false,
      });
    }
    // Dark mode prints in the same ink as light mode, not in its pale grey —
    // the title too (it takes the title ink).
    expect(dark.ink).not.toBeNull();
    expect(dark.ink).toBe(light.ink);
    expect(dark.titleInk).toBe(light.titleInk);
  });

  test('a printed article keeps each outside link’s address', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'print is checked once');
    await openSample(page);

    await page.emulateMedia({ media: 'print' });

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
