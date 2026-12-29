import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { settleAnimations } from './settle-animations';

import { E2E_POST } from './global-setup';

/**
 * Critical public journeys.
 *
 * These follow the eight paths named in the Phase 2 brief. They assert that a
 * visitor can get from the homepage to each destination and that the
 * destination is genuinely usable — not merely that a route returns 200.
 *
 * No payment is exercised: the donation flow stops at the point where Phase 5
 * takes over.
 */

async function expectNoAxeViolations(page: Page) {
  // Audit the page people read, not a frame of its entrance: the same WCAG
  // checks, run once the cards have finished fading in (see the helper).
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

/** The nav collapses below lg, so link-following differs by viewport. */
/**
 * The donation total appears on two surfaces: a sticky rail on desktop, and a
 * collapsed bottom bar on mobile that expands into the full itemisation. Both
 * are correct; which one is visible depends on the viewport.
 *
 * Asserting on "the first match" breaks because the hidden surface is still in
 * the DOM, so this checks that the amount is visible SOMEWHERE — which is the
 * behaviour that actually matters to a donor.
 */
/**
 * Wait for client components to hydrate before interacting.
 *
 * The donation builder is server-rendered, so its markup — and therefore its
 * buttons — are visible and clickable BEFORE React has attached handlers. A
 * click in that window is silently swallowed, which shows up as a flaky test
 * with no error. Waiting for the network to settle is the practical signal
 * that the page chunks have loaded and run.
 */
async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
}

async function expectAmountVisible(page: Page, amount: string) {
  // `.filter({ visible: true })` narrows the matched set. Chaining
  // `.locator('visible=true')` instead would look for a visible DESCENDANT,
  // and these amounts are leaf nodes — so it never matches.
  await expect(
    page.getByText(amount, { exact: true }).filter({ visible: true }).first(),
  ).toBeVisible();
}

async function navigateTo(page: Page, label: string | RegExp, href: string) {
  const isDesktop = (page.viewportSize()?.width ?? 0) >= 1024;
  if (!isDesktop) {
    await page.goto(href);
    return;
  }
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: label })
    .click();
  await page.waitForURL(`**${href}`);
}

test.describe('journey: homepage → campaign', () => {
  test('a visitor can reach a campaign and see its progress and products', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await navigateTo(page, 'Campaigns', '/campaigns');
    await expect(
      page.getByRole('heading', { level: 1, name: /support causes that create real change/i }),
    ).toBeVisible();

    // Follow the first campaign through to its detail page, by its title.
    await page
      .getByRole('list', { name: 'Campaigns' })
      .getByRole('heading')
      .first()
      .getByRole('link')
      .click();
    await page.waitForURL('**/campaigns/**');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    /*
      PROGRESS PER PRODUCT, AND FOR THE CAMPAIGN.

      Each item states its own — "354 / 500 Donated, 71%" — which is the
      figure that decides whether somebody buys that item. Both counts are
      asserted, not just the percentage: 1% of 500 and 1% of 5 are very
      different asks, and a bare percentage hides which one this is. The
      donation card adds the campaign's own "46% complete" against its goal.
    */
    await expect(page.getByText(/^[\d,]+ \/ [\d,]+ Donated$/).first()).toBeVisible();
    await expect(page.getByText(/^\d+%$/).first()).toBeVisible();
    await expect(
      page
        .getByText(/^\d+% complete$/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
  });
});

/**
 * The featured band moves on its own, so it must still be stoppable.
 *
 * Its visible pause button was removed at the client's request; WCAG 2.2.2
 * (Level A) still needs a way to stop it that works without a pointer. This
 * holds that line: the control is present, out of sight until it is tabbed to,
 * and it pauses the rail.
 */
test.describe('featured campaigns rail', () => {
  test('keyboard users can still pause it', async ({ page, browserName }) => {
    await page.goto('/');
    const pause = page.getByRole('button', { name: 'Pause featured campaigns' });
    await expect(pause).toHaveCount(1);

    // Nothing for a pointer to see…
    expect(await pause.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);

    // …until it is reached from the keyboard, as the stop before "View All".
    await page.getByRole('link', { name: 'View all campaigns' }).focus();
    // Safari's Tab skips buttons and links unless the user turns that on;
    // Option+Tab always reaches them, so that is the keyboard path tested there.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Shift+Tab' : 'Shift+Tab');
    await expect(pause).toBeFocused();
    expect(await pause.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(40);

    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Play featured campaigns' })).toHaveCount(1);
  });
});

/**
 * NO UNCONFIRMED PRESS OR QUOTES ON THE HOMEPAGE (owner, 2026-11-21).
 *
 * "In the spotlight" showed press marks and "Voices of hope and change" showed
 * named quotes, none of them records (AGENTS.md §10, §12). Both are hidden
 * (`lib/content/hidden-sections.ts`) until real, consented content exists.
 * When the testimonials rail returns, so does its test: no arrows, and a
 * keyboard pause that keeps it stoppable (WCAG 2.2.2) — see this file's git
 * history before 2026-11-21.
 */
/*
  Shown with placeholder content at the owner's request (2026-11-21), to be
  replaced with real coverage and consented quotes before launch
  (lib/content/hidden-sections.ts).
*/
test.describe('homepage press and testimonials', () => {
  test('are shown, while their content is placeholder', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /In the spotlight/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Voices of hope and change/i })).toBeVisible();
  });
});

/**
 * The campaigns page's grid, added to the homepage before "Who we are".
 *
 * It sits BESIDE the featured band rather than replacing it, so both have to
 * be on the page — and its tiles must narrow only its own cards.
 */
test.describe('homepage campaigns grid', () => {
  const grid = (page: Page) => page.getByRole('list', { name: 'Campaigns by cause' });
  const tiles = (page: Page) => page.getByRole('group', { name: 'Filter campaigns by cause' });

  test('sits beside the featured band, before "Who we are"', async ({ page }) => {
    await page.goto('/');
    await expect(grid(page).getByRole('listitem').first()).toBeVisible();

    // The featured band is still there; the focus-area strip under the hero
    // was removed at the client's request.
    await expect(page.getByRole('heading', { name: /What we work on/i })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Make a real difference' })).toBeVisible();
    await expect(page.getByRole('list', { name: /Featured campaigns/i })).toBeVisible();

    // Two rows of four at most, and it comes before "Who we are".
    expect(await grid(page).getByRole('listitem').count()).toBeLessThanOrEqual(8);
    const gridBox = await grid(page).boundingBox();
    const aboutBox = await page.getByRole('heading', { name: 'Who we are' }).boundingBox();
    expect(gridBox?.y ?? Infinity).toBeLessThan(aboutBox?.y ?? -Infinity);
  });

  test('its tiles are toggles, and each change is announced', async ({ page }) => {
    await page.goto('/');
    const cards = grid(page).getByRole('listitem');
    await expect(cards.first()).toBeVisible();
    const all = await cards.count();
    const live = page.locator(
      'section[aria-labelledby="campaign-showcase-title"] [aria-live="polite"]',
    );

    const education = tiles(page).getByRole('button', { name: /^Education/ });
    await education.click();
    await expect(education).toHaveAttribute('aria-pressed', 'true');
    await expect(cards).toHaveCount(1);
    await expect(live).toHaveText(/Showing 1 Education campaign\./);

    // Pressing it again is the way back to every campaign.
    await education.click();
    await expect(education).toHaveAttribute('aria-pressed', 'false');
    await expect(cards).toHaveCount(all);
  });

  test('its tiles narrow its own cards, and View More carries the cause', async ({ page }) => {
    await page.goto('/');
    const featured = page.getByRole('list', { name: /Featured campaigns/i }).getByRole('listitem');
    await expect(featured.first()).toBeVisible();
    const featuredBefore = await featured.count();

    await tiles(page)
      .getByRole('button', { name: /^Women Empowerment/ })
      .click();
    await expect(grid(page).getByRole('listitem')).toHaveCount(1);
    // The band above keeps its own selection.
    await expect(featured).toHaveCount(featuredBefore);

    const more = page.getByRole('link', { name: /View more Women Empowerment campaigns/ });
    await expect(more).toHaveAttribute('href', '/campaigns?category=women-empowerment');
  });
});

/**
 * The campaign listing: search, causes and the cards themselves.
 *
 * Every filter is a URL the server renders, so these assert on the address as
 * well as on what is drawn — a filter that changed the grid but not the URL
 * would not survive a refresh or a shared link.
 */
test.describe('campaign listing', () => {
  const grid = (page: Page) => page.getByRole('list', { name: 'Campaigns' }).getByRole('listitem');
  const cause = (page: Page, name: string | RegExp) =>
    page.getByRole('navigation', { name: 'Filter campaigns by cause' }).getByRole('link', { name });

  test('searches through the API, and says so when nothing matches', async ({ page }) => {
    await page.goto('/campaigns');
    await page.getByRole('searchbox', { name: 'Search campaigns' }).fill('school');
    await page.getByRole('searchbox', { name: 'Search campaigns' }).press('Enter');

    await page.waitForURL(/\/campaigns\?q=school$/);
    await expect(grid(page)).toHaveCount(1);
    await expect(grid(page).first()).toContainText(/Educate Rural Children/i);

    // The search travels with a cause, and an empty result is a state, not a blank.
    await cause(page, /Healthcare/).click();
    await page.waitForURL(/q=school&category=healthcare/);
    await expect(page.getByText('No campaigns found')).toBeVisible();
    await expect(page.getByRole('link', { name: 'View all campaigns' })).toHaveAttribute(
      'href',
      '/campaigns',
    );
  });

  test('each card states its figures and offers one way to give', async ({ page }) => {
    await page.goto('/campaigns');
    const card = grid(page).first();

    for (const term of ['Donors', 'Raised', 'Goal']) {
      await expect(card.getByRole('term').filter({ hasText: term })).toBeVisible();
    }
    await expect(card.getByRole('img', { name: /% of the ₹[\d,]+ goal raised/ })).toBeVisible();
    await expect(card.getByRole('link', { name: /Donate now/ })).toHaveAttribute(
      'href',
      /^\/campaigns\/[a-z0-9-]+#give$/,
    );
  });

  test('the status menu offers closed campaigns, and filters to them', async ({ page }) => {
    await page.goto('/campaigns');
    const menu = page.getByRole('combobox', { name: 'Show campaigns' });
    await expect(menu).toContainText('Active campaigns');

    // The menu is a client component: a click that lands before hydration
    // opens nothing, so open it once hydrated — every assertion below stands.
    await expect(async () => {
      await menu.click();
      await expect(page.getByRole('option').first()).toBeVisible({ timeout: 1_000 });
    }).toPass();
    await expect(page.getByRole('option')).toHaveText([
      /Active campaigns/,
      /Closed campaigns/,
      /Completed campaigns/,
      /All campaigns/,
    ]);
    await page.getByRole('option', { name: /Closed campaigns/ }).click();

    await page.waitForURL(/\/campaigns\?status=closed$/);
    await expect(menu).toContainText('Closed campaigns');
  });

  /*
    No status or programme badge on the cards (owner, 2026-11-27): a card says
    whether a campaign is still taking donations through its one button.
  */
  test('every card says through its button whether it takes donations, with no badges', async ({
    page,
  }) => {
    await page.goto('/campaigns');
    const cards = page.getByRole('list', { name: 'Campaigns', exact: true }).getByRole('listitem');
    await expect(cards.first()).toBeVisible();
    await expect(cards.filter({ hasText: /Status:/ })).toHaveCount(0);

    await page.goto('/campaigns?status=completed');
    const completed = page
      .getByRole('list', { name: 'Campaigns', exact: true })
      .getByRole('listitem');
    await expect(completed.first()).toBeVisible();
    await expect(completed.filter({ hasText: 'See what happened' })).toHaveCount(
      await completed.count(),
    );
    await expect(completed.filter({ hasText: 'Donate now' })).toHaveCount(0);
  });

  test('the save heart is shown signed out, and leads to sign-in', async ({ page }) => {
    await page.goto('/campaigns');
    const heart = grid(page)
      .first()
      .getByRole('link', { name: /^Sign in to save / });
    await expect(heart).toHaveAttribute('href', /^\/sign-in\?next=%2Fcampaigns/);
  });
});

/**
 * The partner strip scrolls itself continuously, which makes it the second
 * piece of the homepage that can break without a screenshot showing anything.
 */
test.describe('partner strip', () => {
  const strip = (page: Page) => page.locator('.marquee');

  /*
    ══════════════════════════════════════════════════════════════════════════
    DORMANT WHILE THERE ARE NO PARTNERS, NOT DELETED.

    The list was emptied on 25 September 2026 because nobody could confirm the
    eight supplied marks were real partners or that they could be used, so the
    section renders nothing and every assertion below has no subject.

    The COMPONENT still ships — `partners` is one of the nine types the section
    composer offers — so it will render again the day a confirmed partner is
    added, and these tests are what stop it coming back broken. They skip on
    the absence of the strip rather than on a hard-coded expectation, so they
    wake up on their own.

    The band's absence is not left untested: `never shows an unverified partner
    mark` below asserts it directly, and fails if logos reappear.
    ══════════════════════════════════════════════════════════════════════════
  */
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    test.skip(
      (await strip(page).count()) === 0,
      'No partners are configured, so the band does not render.',
    );
  });

  /** The animated offset of the first group, in CSS pixels. */
  const offset = (page: Page) =>
    strip(page)
      .locator('> ul')
      .first()
      .evaluate((el) => Math.round(new DOMMatrixReadOnly(getComputedStyle(el).transform).m41));

  async function settle(page: Page) {
    await page.goto('/');
    await strip(page).scrollIntoViewIfNeeded();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(300);
  }

  test('scrolls on its own and pauses under the pointer', async ({ page }) => {
    await settle(page);
    const start = await offset(page);
    await expect.poll(() => offset(page), { timeout: 8_000 }).not.toBe(start);

    // Hover pauses in CSS alone, so this holds even if the bundle never lands.
    await strip(page).hover();
    const held = await offset(page);
    await page.waitForTimeout(2_500);
    expect(await offset(page)).toBe(held);
  });

  /**
   * WCAG 2.2.2 (Level A). This fails if somebody removes the control.
   *
   * It is deliberately NOT visible chrome — it sits transparent and out of the
   * layout until it takes focus. So the assertions are about what the
   * requirement actually asks for: that the mechanism exists, is announced, is
   * reachable by keyboard, and works.
   */
  test('keeps a keyboard-reachable pause control that actually stops it', async ({ page }) => {
    await settle(page);

    const pause = page.getByRole('button', { name: /Pause the scrolling list of partners/i });

    // In the accessibility tree and operable, though not painted.
    await expect(pause).toBeAttached();
    await expect(pause).toBeEnabled();

    // Reachable by keyboard, and revealed once it gets there.
    await pause.focus();
    await expect(pause).toBeFocused();
    await expect(pause).toHaveCSS('opacity', '1');

    await pause.press('Enter');
    await page.mouse.move(5, 5);
    // Blur, or `focus-within` would be what is holding the strip still.
    await page.locator('h1').first().focus();

    const stopped = await offset(page);
    await page.waitForTimeout(3_000);
    expect(await offset(page)).toBe(stopped);

    await expect(
      page.getByRole('button', { name: /Resume the scrolling list of partners/i }),
    ).toBeAttached();
  });

  test('shows no pause button in the layout', async ({ page }) => {
    await settle(page);

    // The visual design carries no control. Transparent and out of flow, so it
    // takes no space in the row and nothing can be clicked by accident.
    const pause = page.getByRole('button', { name: /scrolling list of partners/i });
    await expect(pause).toHaveCSS('opacity', '0');
    await expect(pause).toHaveCSS('pointer-events', 'none');
  });

  test('loops without a seam, and never widens the page', async ({ page }) => {
    await settle(page);

    // Daylight at either edge would mean the hand-over between the two groups
    // is landing short — a stutter once per cycle.
    for (let sample = 0; sample < 12; sample += 1) {
      await page.waitForTimeout(250);
      const gap = await strip(page).evaluate((el) => {
        const box = el.getBoundingClientRect();
        const marks = [...el.querySelectorAll('img')].map((mark) => mark.getBoundingClientRect());
        if (marks.length === 0) return 0;
        return Math.round(
          Math.max(
            Math.min(...marks.map((mark) => mark.left)) - box.left,
            box.right - Math.max(...marks.map((mark) => mark.right)),
          ),
        );
      });
      expect(gap).toBeLessThanOrEqual(1);
    }
  });

  test('names each partner once, not twice', async ({ page }) => {
    await settle(page);

    // The seam copy must be hidden from assistive technology, or a screen
    // reader announces all eight partners over again.
    const exposed = await strip(page).evaluate(
      (el) => el.querySelectorAll('ul:not([aria-hidden="true"]) img').length,
    );
    const total = await strip(page).evaluate((el) => el.querySelectorAll('img').length);

    expect(exposed).toBeGreaterThan(0);
    expect(total).toBe(exposed * 2);
  });

  test('falls back to a static wrapping row under reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await settle(page);

    // `innerWidth` is read INSIDE the page. `page.viewportSize()` is a
    // Playwright API and does not exist in the browser context, so calling it
    // here throws rather than failing the assertion it was meant to make.
    const state = await strip(page).evaluate((el) => {
      const first = el.querySelector('ul')!;
      const marks = [...first.querySelectorAll('img')];
      return {
        animation: getComputedStyle(first).animationName,
        // A paused marquee still clips. Anyone who asked for less motion would
        // lose every logo past the right edge, so the clipping has to go too.
        overflow: getComputedStyle(el).overflow,
        onScreen: marks.filter((mark) => {
          const box = mark.getBoundingClientRect();
          return box.left >= -1 && box.right <= window.innerWidth + 1;
        }).length,
        total: marks.length,
      };
    });

    expect(state.animation).toBe('none');
    expect(state.overflow).toBe('visible');
    expect(state.onScreen).toBe(state.total);

    // Nothing is moving, so a control to stop it would be a lie.
    await expect(page.getByRole('button', { name: /scrolling list of partners/i })).toHaveCount(0);

    await context.close();
  });
});

/**
 * The pair to the skip guarding the block above: that one lets the strip's
 * tests stand down while there is nothing to test, this one makes sure the
 * reason stays true.
 */
test.describe('partner claims', () => {
  test('never shows an unverified partner mark', async ({ page }) => {
    await page.goto('/');

    /*
      A logo on a partner strip is a claim that the organization endorses us.
      The eight that used to sit in this band — UNICEF, the WHO, Microsoft and
      the rest — were supplied with the design and never confirmed, and the
      visitor most likely to recognise them is the one deciding whether to
      trust us with money.

      The assertion is on the HEADING rather than the images, because an empty
      list has to take the whole section with it: a titled band with nothing
      under it would be its own defect.
    */
    await expect(page.getByRole('heading', { name: /Partners & Supporters/i })).toHaveCount(0);
  });
});

test.describe('journey: campaign → donation UI', () => {
  test('products can be selected and the total updates', async ({ page }) => {
    await page.goto('/campaigns/school-kits-jharkhand');

    /*
      The products come straight after the campaign's facts, so there is no
      in-page "Donate now" anchor to follow — the ask is the first section
      rather than a builder somebody has to scroll down to find.
    */
    await expect(page.getByRole('heading', { name: 'Choose how you want to help' })).toBeVisible();
    await settle(page);

    // Add one School kit and confirm the summary reflects it.
    await page
      .getByRole('button', { name: /Add one School kit/i })
      .first()
      .click();

    // One School kit at ₹900 — the line total appears on whichever summary
    // surface this viewport shows.
    await expectAmountVisible(page, '₹900');
  });

  test('hybrid giving combines products and a custom amount', async ({ page }) => {
    await page.goto('/campaigns/school-kits-jharkhand#give');
    await settle(page);

    await page
      .getByRole('button', { name: /Add one School kit/i })
      .first()
      .click();
    await page
      .getByRole('button', { name: /Add one School kit/i })
      .first()
      .click();
    /*
      PICKED FROM A PRESET — and the smallest is chosen on arrival.

      The donation card offers round amounts as buttons beside the total, and
      opens with ₹500 already pressed, so the products are added on top of it.
      On a phone the card is in the page, after the ways of giving.
    */
    await expect(
      page
        .getByRole('group', { name: 'Add an amount' })
        .filter({ visible: true })
        .first()
        .getByRole('button', { name: '₹500', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');

    // 2 × ₹900 + ₹500 = ₹2,300, shown with Indian digit grouping.
    await expectAmountVisible(page, '₹2,300');
  });

  test('continue is disabled until something is selected, with the reason stated', async ({
    page,
  }) => {
    await page.goto('/campaigns/school-kits-jharkhand#give');
    await settle(page);

    /*
      The card opens with ₹500 chosen, so "nothing selected" means taking it
      off first — in the side column on a desktop, in the page on a phone.
    */
    await page
      .getByRole('group', { name: 'Add an amount' })
      .filter({ visible: true })
      .first()
      .getByRole('button', { name: '₹500', exact: true })
      .click();

    // At every width, the card says what to do rather than only greying the
    // button out, and the action itself is unavailable until there is
    // something to give.
    await expect(
      page.getByText('Choose an item above, or pick an amount below.').filter({ visible: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /^Donate( ₹[\d,.]+)?$/ }).filter({ visible: true }),
    ).toBeDisabled();
  });
});

/*
  THE VOLUNTEER PROGRAMME WAS REMOVED on 2026-11-22 (owner: the field work is
  done by staff). Its pages are gone, not hidden, and nothing links to them.
*/
test.describe('the volunteer programme is gone', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  // `/dashboard/volunteering` is checked signed in, in dashboard.spec.ts.
  for (const path of ['/volunteer', '/verify/VC-TEST-0000']) {
    test(`${path} is not found`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    });
  }

  test('no header or footer link points at it', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('a[href^="/volunteer"]')).toHaveCount(0);
    await expect(page.locator('a[href^="/verify"]')).toHaveCount(0);
    await expect(page.locator('a[href="/dashboard/volunteering"]')).toHaveCount(0);
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: /volunteer/i }),
    ).toHaveCount(0);
  });
});

test.describe('journey: homepage → programs', () => {
  test('a program detail page shows goals, activities and related campaigns', async ({ page }) => {
    await page.goto('/');
    await navigateTo(page, 'Programs', '/programs');

    /*
      SCOPED TO `main`, and to the programme's own href.

      An unscoped `.first()` matched the FOOTER's "Education" link — which goes
      to `/campaigns?categorySlug=education` — and the test then waited for a
      programme URL that was never coming. The footer carries a link of the same
      name on every page, so "the first Education link in the document" was
      never a reliable way to name the programme card.
    */
    // The card counts the programme's OPEN campaigns, live from the database
    // (the seed gives Education one). It read "Ongoing program" for every
    // programme while the count came from a rollup nothing wrote.
    await expect(
      page
        .getByRole('main')
        .locator('a[href="/programs/education"]')
        .first()
        .locator('xpath=ancestor::div[1]'),
    ).toContainText('1 active campaign');

    await page
      .getByRole('main')
      .getByRole('link', { name: 'Education' })
      .filter({ has: page.locator('[href="/programs/education"]') })
      .or(page.getByRole('main').locator('a[href="/programs/education"]'))
      .first()
      .click();
    await page.waitForURL('**/programs/education');

    await expect(page.getByRole('heading', { level: 1, name: 'Education' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'About this program' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Campaigns supporting this program' }),
    ).toBeVisible();
  });
});

test.describe('programs listing', () => {
  const grid = (page: Page) => page.getByRole('list', { name: 'Programs' }).getByRole('listitem');

  const categories = (page: Page) => page.getByRole('button', { name: 'All categories' });

  test('a category narrows the grid, and "All categories" brings everything back', async ({
    page,
  }) => {
    await page.goto('/programs');
    // Nothing chosen yet: the category menu says so, and the count is the whole
    // list (seven in the seed — more than the six cards of the first page).
    await expect(categories(page)).toBeVisible();
    const total = await grid(page).count();
    expect(total).toBeGreaterThan(1);
    const status = page.getByRole('status');
    await expect(status).toHaveText(/^\d+ programs/);
    const unfiltered = await status.textContent();

    await categories(page).click();
    await page.getByRole('menuitem', { name: 'Healthcare' }).click();
    await page.waitForURL(/\/programs\?category=healthcare$/);
    await expect(grid(page)).toHaveCount(1);
    await expect(grid(page).first()).toContainText('Healthcare');
    await expect(status).toContainText('1 program');

    // The menu now names the area in force, marks it inside, and still lists the rest.
    const narrowed = page.getByRole('button', { name: 'Healthcare' });
    await expect(narrowed).toBeVisible();
    await narrowed.click();
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem', { name: 'Healthcare' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await expect(menu.getByRole('menuitem', { name: 'Environment' })).toBeVisible();

    await menu.getByRole('menuitem', { name: 'All categories' }).click();
    await page.waitForURL(/\/programs$/);
    await expect(grid(page).first()).toBeVisible();
    expect(await grid(page).count()).toBe(total);
    await expect(status).toHaveText(unfiltered ?? '');
    await expect(categories(page)).toBeVisible();
  });

  test('search narrows by a word, keeps the area, and lifts when the box is emptied', async ({
    page,
  }) => {
    await page.goto('/programs');
    const box = page.getByRole('searchbox', { name: 'Search programs' });

    // "clinic" is in one programme's description (Healthcare) and no other.
    await box.fill('clinic');
    await box.press('Enter');
    await page.waitForURL(/\/programs\?q=clinic$/);
    await expect(grid(page)).toHaveCount(1);
    await expect(grid(page).first()).toContainText('Healthcare');
    await expect(page.getByRole('status')).toContainText('1 program');

    // A category keeps the search; the search keeps the category.
    await categories(page).click();
    await page.getByRole('menuitem', { name: 'Education' }).click();
    await page.waitForURL(/\/programs\?category=education&q=clinic$/);
    await expect(page.getByRole('status')).toContainText('0 programs');
    await expect(page.getByText('No programs match')).toBeVisible();
    await expect(box).toHaveValue('clinic');

    await box.fill('');
    await page.waitForURL(/\/programs\?category=education$/);
    await expect(grid(page)).toHaveCount(1);
    await expect(grid(page).first()).toContainText('Education');
  });

  test('"View more programs" adds the rest below, then goes away', async ({ page }) => {
    await page.goto('/programs');
    // Six at a time; the seed has more than six, so the button is there.
    await expect(grid(page)).toHaveCount(6);
    const more = page.getByRole('link', { name: 'View more programs' });

    await more.click();
    await page.waitForURL(/\/programs\?page=2$/);
    await expect.poll(() => grid(page).count()).toBeGreaterThan(6);
    await expect(more).toHaveCount(0);
  });
});

test.describe('journey: homepage → stories', () => {
  test('a story renders the five-part structure', async ({ page }) => {
    await page.goto('/stories');
    await page
      .getByRole('link', { name: /A New Beginning for Meera/i })
      .first()
      .click();
    await page.waitForURL('**/stories/**');

    await expect(page.getByRole('heading', { name: 'The challenge' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What we did' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'The outcome' })).toBeVisible();
  });
});

test.describe('journey: homepage → events', () => {
  test('an event shows its details and a registration form', async ({ page }) => {
    await page.goto('/events');
    // The hero, "Editorial split" (owner, 2026-12-05; AGENTS.md §11 item 59):
    // its h1 is the visible heading. No breadcrumb trail (owner, 2026-11-29).
    await expect(
      page.getByRole('heading', { level: 1, name: 'Come together. Make a difference.' }),
    ).toBeVisible();
    await expect(page.getByRole('navigation', { name: /breadcrumb/i })).toHaveCount(0);

    // From the LISTING: the next-event spotlight above it has its own
    // "Register" and "View details" links for the same event.
    await page
      .getByRole('list', { name: 'Upcoming events' })
      .getByRole('link', { name: /Community Clean-up Drive/i })
      .first()
      .click();
    await page.waitForURL('**/events/**');

    // The event page: its name as the h1, centred under the photograph since
    // 2026-12-08 ("same design like stories detail page"); under it the date,
    // the time and the place (the "Date" and "Location" labels went with the
    // header of 2026-12-06, AGENTS.md §11 item 63 — this test still looked for
    // them); then the registration form, which, for a visitor who is not
    // signed in, carries the way to sign in that registering needs.
    await expect(
      page.getByRole('heading', { level: 1, name: /Community Clean-up\s*Drive/i }),
    ).toBeVisible();
    const facts = page.locator('[data-event-facts]');
    await expect(facts).toBeVisible();
    await expect(facts.getByRole('listitem')).toHaveCount(3);
    // The date ("8 Nov 2026"), and the seeded city under the place.
    await expect(facts.getByRole('listitem').first()).toContainText(
      /\d{1,2}(–\d{1,2})? [A-Z][a-z]{2} \d{4}/,
    );
    await expect(facts).toContainText('Pune, Maharashtra');
    await expect(page.getByRole('heading', { level: 2, name: 'Reserve your place' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in to register' })).toBeVisible();
  });
});

test.describe('journey: homepage → blog', () => {
  test('an article renders with a named author and semantic markup', async ({ page }) => {
    /*
      THE ARTICLE IS A REAL ROW NOW, not one of eight invented posts.

      This used to open "Why we publish" by a "Head of Programs" — both from
      `lib/mock/blog.ts`, which Phase 10.7 deleted. The post it opens is seeded
      by `global-setup.ts` into the isolated E2E database and authored by the
      E2E staff user, so the byline below is a real `users` row rather than a
      string somebody typed into a fixture file.
    */
    await page.goto('/blog');
    await page
      .getByRole('link', { name: new RegExp(E2E_POST.title, 'i') })
      .first()
      .click();
    await page.waitForURL('**/blog/**');

    // THE article — and the only one: nothing follows it (no "Latest articles"
    // since 2026-11-29; AGENTS.md §11 item 32).
    const article = page.locator('article', {
      has: page.getByRole('heading', { level: 1, name: E2E_POST.title }),
    });
    await expect(article).toBeVisible();
    await expect(page.locator('article')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1, name: E2E_POST.title })).toBeVisible();

    // No breadcrumb trail above the title (owner, 2026-11-29: "i dont want
    // this navigation in public website").
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(0);

    // The author is not shown on the page since 2026-12-07 (owner: "dont want
    // this Development Admin Written by and 1 min read Reading time in blog
    // details page"; this test still looked for the name). The structured data
    // for search engines still names them — a real person, never "Admin".
    await expect(article).not.toContainText(/End-to-end Staff|Written by/);
    const authors = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((scripts) =>
        scripts
          .map((script) => JSON.parse(script.textContent ?? '{}') as { author?: { name?: string } })
          .map((data) => data.author?.name)
          .filter(Boolean),
      );
    expect(authors).toEqual(['End-to-end Staff']);

    /*
      And the body is rendered as SEMANTIC MARKUP, not a wall of text.

      Matched by NAME rather than by tag: the renderer deliberately shifts an
      article's own `##` down to `<h3>`, because the page title is the `h1` and
      a document with two `h1`s is both a heading-order failure for a screen
      reader and a muddled signal for a crawler. Asserting `article h2` was
      asserting the renderer did the wrong thing.
    */
    await expect(page.getByRole('heading', { name: 'What is in a kit' })).toBeVisible();
    await expect(article.locator('ul li').first()).toBeVisible();
    await expect(article.locator('blockquote')).toBeVisible();
  });
});

test.describe('journey: about → registration', () => {
  /**
   * The registration identifiers, and the guard that matters most on them.
   *
   * These used to live on `/transparency`, alongside lists of published
   * documents. That page and `/reports` were both removed — the platform keeps
   * documents admin-only — but the identifiers could not go with them: a donor
   * claiming relief under Section 80G needs the registration number, and
   * "verify us against the public register" is the most useful thing an NGO
   * site offers someone deciding whether to give. They sit on About now.
   *
   * Without the PAN, 12A, 80G and CSR-1 numbers since 2026-11-30 (owner:
   * "remove these from everywhere of public pages"); a donor gets them on the
   * receipt after paying.
   */
  test('about carries the identifiers a donor can verify us by', async ({ page }) => {
    await page.goto('/about');

    await expect(
      page.getByRole('heading', { level: 2, name: /check us before you give/i }),
    ).toBeVisible();
    await expect(page.getByText('Registered name')).toBeVisible();
    for (const removed of [
      'PAN',
      'Section 12A registration',
      'Section 80G registration',
      'CSR-1 registration',
    ]) {
      await expect(page.getByText(removed, { exact: true })).toHaveCount(0);
    }
  });

  test('registration identifiers are unmistakably marked as dummy values', async ({ page }) => {
    // The single most damaging thing a demo build could get wrong is publishing
    // a registration number that looks genuine. The identifiers are filled in
    // so the page can be reviewed complete, so the guard is not "are they
    // absent" but "is every one of them obviously fake".
    await page.goto('/about');
    const body = await page.locator('body').innerText();

    const panLike = body.match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/g) ?? [];
    for (const candidate of panLike) {
      expect(candidate, `${candidate} must carry a DEMO marker`).toContain('DEMO');
    }

    // And the page says so in words, not just in the identifiers.
    await expect(page.getByText(/dummy value/i).first()).toBeVisible();
  });

  /**
   * The public site must not offer a document library at all.
   *
   * `/reports` and `/transparency` are gone and nothing links to them. This
   * fails if either comes back, or if a nav entry starts pointing at one again.
   */
  test('publishes no public document library', async ({ page }) => {
    for (const path of ['/reports', '/transparency']) {
      const response = await page.goto(path);
      expect(response?.status(), `${path} must not exist`).toBe(404);
    }

    await page.goto('/');
    await expect(page.getByRole('link', { name: /^reports?$/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^transparency$/i })).toHaveCount(0);
  });
});

test.describe('journey: contact', () => {
  /**
   * The contact page (owner, 2026-12-01, from a reference image: "i want of
   * the contatc page design layout like this"; AGENTS.md §11 item 41): a
   * centred heading, then the details card beside the message form, and no
   * drawn "Illustrative map" (removed 2026-11-30).
   */
  test('contact puts the form first, the details after, and draws no map', async ({ page }) => {
    await page.goto('/contact');

    // The heading is the hero's h1 (owner, 2026-12-05, "Editorial split").
    const title = page.getByRole('heading', { level: 1, name: /Get in touch/ });
    const form = page.getByRole('heading', { level: 2, name: 'Tell us how we can help' });
    const details = page.getByText('Response time', { exact: true });
    await expect(title).toBeVisible();
    await expect(form).toBeVisible();
    await expect(details).toBeVisible();
    // The line to the FAQ under the details was removed (owner, 2026-12-01).
    await expect(page.getByText(/looking for something specific/i)).toHaveCount(0);
    // A phone number where the subject menu was (owner, the same day).
    await expect(page.getByLabel('Phone number')).toBeVisible();
    await expect(page.getByText('What is this about?')).toHaveCount(0);

    await expect(page.getByText(/illustrative map/i)).toHaveCount(0);
    await expect(page.getByRole('img', { name: /map/i })).toHaveCount(0);

    const [titleBox, formBox, detailsBox] = await Promise.all([
      title.boundingBox(),
      form.boundingBox(),
      details.boundingBox(),
    ]);
    if (!titleBox || !formBox || !detailsBox) throw new Error('The contact page did not lay out');
    // The heading leads at every width.
    expect(formBox.y).toBeGreaterThan(titleBox.y + titleBox.height);
    expect(detailsBox.y).toBeGreaterThan(titleBox.y + titleBox.height);
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      // Two cards: the details on the left, the form on the right.
      expect(detailsBox.x).toBeLessThan(formBox.x);
    } else {
      // One column: heading, form, details.
      expect(detailsBox.y).toBeGreaterThan(formBox.y);
    }
  });
});

test.describe('site-wide quality', () => {
  const pages = [
    { path: '/', name: 'homepage' },
    { path: '/campaigns', name: 'campaign listing' },
    { path: '/campaigns/school-kits-jharkhand', name: 'campaign detail' },
    { path: '/programs/education', name: 'program detail' },
    { path: '/stories/sunita-finished-school', name: 'story detail' },
    { path: '/contact', name: 'contact' },
    { path: '/blog', name: 'blog' },
    { path: '/events', name: 'events' },
    { path: '/search', name: 'search' },
    { path: '/about', name: 'about' },
  ];

  for (const entry of pages) {
    test(`${entry.name} has no horizontal scroll`, async ({ page }) => {
      await page.goto(entry.path);
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(overflows).toBe(false);
    });
  }

  /**
   * One test, fourteen page loads.
   *
   * The default 30s budget is for a test that does one thing. This walks the
   * whole site, and on the tablet project — the slowest, because its 2× pixel
   * ratio means the image optimiser is serving the largest variants — a busy
   * run tips it over. It was timing out intermittently on tablet alone, which
   * reads as a flake and is really a test asking for more than it was given.
   */
  /**
   * Every internal link goes somewhere.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * This exists because six of them did not.
   *
   * The donor account navigation listed Donations, Recurring, Receipts,
   * Campaigns supported, Impact and Profile, and every one was a 404 — pages
   * that were planned, never built, and left in the menu. Nothing caught it,
   * because each individual page test only visited pages that existed.
   *
   * A navigation item is a promise that there is something at the other end.
   * This walks the links the site actually renders and checks each one, so the
   * next broken promise fails here rather than in front of a donor.
   * ══════════════════════════════════════════════════════════════════════════
   */
  test('every internal link resolves', async ({ page }) => {
    test.slow();

    const seen = new Map<string, string[]>();

    for (const entry of pages) {
      await page.goto(entry.path);
      const hrefs = await page.$$eval('a[href^="/"]', (anchors) =>
        anchors.map((anchor) => anchor.getAttribute('href') ?? ''),
      );

      for (const href of hrefs) {
        // Fragments and query strings resolve to the same route.
        const route = href.split('#')[0]!.split('?')[0]!;
        if (!route || route === '/') continue;
        seen.set(route, [...(seen.get(route) ?? []), entry.name]);
      }
    }

    const broken: string[] = [];
    for (const [route, from] of seen) {
      const response = await page.goto(route, { waitUntil: 'commit' });
      const status = response?.status() ?? 0;
      if (status >= 400)
        broken.push(`${route} → ${status} (linked from ${[...new Set(from)].join(', ')})`);
    }

    expect(broken, `broken internal links:\n${broken.join('\n')}`).toEqual([]);
  });

  test('every page has exactly one h1', async ({ page }) => {
    test.slow();
    for (const entry of pages) {
      await page.goto(entry.path);

      /*
        `toHaveCount` RETRIES; `count()` takes one instantaneous snapshot.

        This used `expect(await …count()).toBe(1)`, which asks the DOM the
        question once, the moment `goto` resolves. Under four viewport projects
        against one server that occasionally landed a beat early and reported
        zero — on a different page each run, which is the signature of a race
        rather than a missing heading.

        The assertion is unchanged in what it rejects: zero h1s still fails, and
        so do two.
      */
      await expect(
        page.getByRole('heading', { level: 1 }),
        `${entry.name} should have exactly one h1`,
      ).toHaveCount(1);
    }
  });

  test('every page has a unique title and a canonical URL', async ({ page }) => {
    // Same fourteen page loads as the h1 sweep above.
    test.slow();
    const titles = new Set<string>();
    for (const entry of pages) {
      await page.goto(entry.path);
      const title = await page.title();
      expect(title, `${entry.name} needs a title`).toBeTruthy();
      expect(titles.has(title), `${entry.name} title is not unique`).toBe(false);
      titles.add(title);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    }
  });
});

/*
  No /donate page (owner, 2026-11-29: "kindly remove the donate page i dont want
  it"; chose "Campaigns list"): every "Donate now" leads to the campaigns, and
  the old address — on posters, in bookmarks — lands there too.
*/
test.describe('giving starts from the campaigns', () => {
  test('the old /donate address lands on the campaigns, and Donate now goes there', async ({
    page,
  }) => {
    await page.goto('/donate');
    await expect(page).toHaveURL(/\/campaigns$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // The home page (2026-12-03): its hero's own "Donate now" went with the
    // foundation's slide (owner: "remove the slide one"). EVERY "Donate now"
    // left — the campaign cards' — starts from the campaigns: the list, or a
    // campaign's own donation panel. None may lead anywhere else.
    await page.goto('/');
    const donateLinks = page.getByRole('link', { name: /^Donate now/ });
    // At least one, waited for as the page renders.
    await expect(donateLinks.first()).toBeAttached();
    const hrefs = await donateLinks.evaluateAll((links) =>
      links.map((link) => link.getAttribute('href')),
    );
    for (const href of hrefs) expect(href).toMatch(/^\/campaigns(\/[a-z0-9-]+#give)?$/);
  });
});

test.describe('accessibility', () => {
  const auditPages = [
    '/',
    '/campaigns',
    '/campaigns/school-kits-jharkhand',
    '/programs/education',
    '/stories/sunita-finished-school',
    '/contact',
    // A REAL article (seeded by global-setup). The slug this used to audit was
    // deleted with the mock posts, so the check had been running on the
    // not-found page (found 2026-11-27).
    `/blog/${E2E_POST.slug}`,
    '/events/volunteer-orientation-october',
  ];

  for (const path of auditPages) {
    test(`${path} has no detectable violations`, async ({ page }) => {
      await page.goto(path);
      await expectNoAxeViolations(page);
    });
  }
});
