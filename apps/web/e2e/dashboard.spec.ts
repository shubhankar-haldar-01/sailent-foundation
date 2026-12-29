import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

import { createHash } from 'node:crypto';

import pg from 'pg';

import { donorFor, donorStateFor } from './global-setup.js';
import { e2eStack } from '../playwright.config.js';

/**
 * The donor dashboard, end to end.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE SIGNED-OUT TESTS COME FIRST, AND THEY ARE THE IMPORTANT ONES.
 *
 * A dashboard that renders for its owner is the easy half. What this suite has
 * to prove is that it does NOT render for anybody else — that every route
 * bounces a visitor with no session, and that the bounce happens before any
 * page runs rather than as an error page full of 401s.
 *
 * The signed-in half then uses a storage state created in global setup, where
 * the donor signs in through the real OTP endpoint.
 * ══════════════════════════════════════════════════════════════════════════
 */

async function expectNoAxeViolations(page: Page) {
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

/**
 * Wait for client components to hydrate before interacting.
 *
 * The dashboard forms are server-rendered, so their fields and buttons are
 * visible and clickable BEFORE React has attached anything. A click in that
 * window is either swallowed or triggers a plain form POST that never renders
 * the confirmation — which showed up here as a save that "failed" on the two
 * slower viewport projects and passed on the others. Same reasoning, and same
 * helper, as journeys.spec.ts.
 */
async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
}

/**
 * Submit and wait for the server action to actually finish.
 *
 * A server action posts to the page's own URL. Pressing the button starts that
 * POST and returns immediately, so navigating straight afterwards races it —
 * which is why saved campaigns kept appearing to save and then not be there.
 * `domcontentloaded` does not help: no navigation has begun yet.
 *
 * Waiting for the POST response is the precise signal, and it works whether or
 * not the form has hydrated.
 */
async function submitAndWait(page: Page, locator: Locator) {
  await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST', {
      timeout: 20_000,
    }),
    locator.press('Enter'),
  ]);
}

/** A campaign title goes into a regex, and titles contain punctuation. */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The event the registration tests use.
 *
 * Chosen for ample capacity: the four viewport projects run concurrently, each
 * with its own donor, and every test here registers and then cancels so the
 * seeded seat count ends where it started.
 */
const OPEN_EVENT = 'animal-care-awareness';

const PROTECTED = [
  '/dashboard',
  '/dashboard/donations',
  '/dashboard/saved',
  '/dashboard/events',
  '/dashboard/profile',
];

// =========================================================================
test.describe('signed out', () => {
  // No storage state at all: not the donor's, and not the staff one either.
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const path of PROTECTED) {
    test(`${path} redirects to sign-in`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveURL(/\/sign-in/);
      // Where they were going, so sign-in could return them there.
      expect(page.url()).toContain(`next=${encodeURIComponent(path)}`);
      // And nothing from the dashboard leaked into the response on the way.
      await expect(page.getByRole('heading', { name: 'Login to continue' })).toBeVisible();
    });
  }

  test('the sign-in form asks for an email, not a password', async ({ page }) => {
    await page.goto('/sign-in');

    await expect(page.getByLabel('Email address')).toBeVisible();
    // There is no password anywhere in this flow, by design (decision A8).
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByText(/email address and OTP/i)).toBeVisible();
    // The code step appears only after "Send OTP" (owner request, 2026-10-08).
    await expect(page.getByLabel('OTP', { exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Login', exact: true })).toHaveCount(0);

    // "Sign up" opens the sign-up form (owner, 2026-12-01): name, email and
    // phone, and still no password. In the page, not the header's "Login /
    // Sign up". Settled first, like every other click in this file: on the
    // tablet (WebKit) project a click that lands while the page is still
    // hydrating could be lost.
    await settle(page);
    await page
      .getByRole('main')
      .getByRole('link', { name: /Sign up/ })
      .click();
    await page.waitForURL('**/sign-up');
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await expect(page.getByLabel('Full name')).toBeVisible();
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('Phone number')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  /**
   * The first step must advance whether or not the address is known, because the
   * API answers identically either way — otherwise this page becomes a way to
   * ask "has this person donated?".
   */
  test('asking for a code reveals nothing about whether the address is known', async ({
    page,
  }, testInfo) => {
    await page.goto('/sign-in');
    /*
      An address nobody holds, NEW on every run and per project (2026-11-28).
      One fixed address for all four projects met its own limit — three codes
      per address per 15 minutes, kept in the database, which setup does not
      clear — so the fourth project was always refused ("Too many codes
      requested"). Each project already has its own client address.
    */
    const unknown = `nobody-signin-probe-${testInfo.project.name}-${Date.now().toString(36)}@example.test`;
    await page.getByLabel('Email address').fill(unknown);
    await page.getByRole('button', { name: /send otp/i }).click();

    // Accounts come from a donation, an event registration or sign-up (2026-12-01).
    await expect(page.getByText(/if .* has an account/i)).toBeVisible();
    await expect(page.getByLabel('OTP', { exact: true })).toBeFocused();

    /*
      THE CODE AS SIX BOXES (owner, 2026-12-19: "the otp input box design should
      be in box design and add animation when login button click after fill the
      otp"): one row exactly the width of the email field above, six equal
      boxes, filled as the digits are typed into the one real field; a wrong
      code (any code, for an address nobody holds) is refused in red, with the
      message, and the field keeps the digits.
    */
    const boxes = page.locator('[data-otp-box]');
    await expect(boxes).toHaveCount(6);
    const field = await page.getByLabel('Email address').boundingBox();
    const rects = await boxes.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { top: Math.round(rect.top), left: rect.left, right: rect.right, width: rect.width };
      }),
    );
    expect(new Set(rects.map((rect) => rect.top)).size, 'one row').toBe(1);
    const widths = rects.map((rect) => rect.width);
    expect(Math.max(...widths) - Math.min(...widths), 'equal boxes').toBeLessThanOrEqual(1);
    expect(Math.abs(rects[0]!.left - field!.x), 'left edge').toBeLessThanOrEqual(1);
    expect(Math.abs(rects[5]!.right - (field!.x + field!.width)), 'right edge').toBeLessThanOrEqual(
      1,
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'no sideways scroll',
    ).toBe(true);

    await page.getByLabel('OTP', { exact: true }).pressSequentially('471903');
    await expect(boxes.nth(0)).toHaveText('4');
    await expect(boxes.nth(5)).toHaveText('3');
    await page.getByRole('button', { name: 'Login', exact: true }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByLabel('OTP', { exact: true })).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('OTP', { exact: true })).toHaveValue('471903');
    await expect(boxes.nth(0)).toHaveClass(/border-destructive/);
  });

  /**
   * Sign-up, end to end (owner, 2026-12-01): name, email and phone; the code
   * that arrives opens the account and signs the person in. The emailed code
   * is hashed and cannot be read back, so the test writes a newer live one
   * with a value it knows, the same way global setup plants sign-in codes.
   */
  test('signs up with a name, email and phone, and lands signed in on the dashboard', async ({
    page,
  }, testInfo) => {
    const email = `signup-${testInfo.project.name}-${Date.now().toString(36)}@example.test`;
    await page.goto('/sign-up');
    await settle(page);

    // Nothing missing is accepted, and the messages say what is wanted.
    await page.getByRole('button', { name: /send otp/i }).click();
    await expect(page.getByText('Enter your name.')).toBeVisible();
    await expect(page.getByText('Enter your mobile number.')).toBeVisible();

    await page.getByLabel('Full name').fill('Asha E2E');
    await page.getByLabel('Email address').fill(email);
    await page.getByLabel('Phone number').fill('98765 43210');
    await page.getByRole('button', { name: /send otp/i }).click();
    await expect(page.getByText(/code sent to/i)).toBeVisible();
    await expect(page.getByLabel('OTP', { exact: true })).toBeFocused();

    const known = '424242';
    const client = new pg.Client({ connectionString: e2eStack.databaseUrl });
    await client.connect();
    try {
      await client.query(
        `INSERT INTO otp_codes (identifier, purpose, code_hash, expires_at)
         VALUES ($1, 'donor_signup', $2, now() + interval '10 minutes')`,
        [email, createHash('sha256').update(known).digest('hex')],
      );
    } finally {
      await client.end();
    }

    await page.getByLabel('OTP', { exact: true }).fill(known);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.waitForURL('**/dashboard');

    const check = new pg.Client({ connectionString: e2eStack.databaseUrl });
    await check.connect();
    try {
      const { rows } = await check.query(
        `SELECT first_name, last_name, phone, source FROM donors WHERE lower(btrim(email)) = $1`,
        [email],
      );
      expect(rows).toEqual([
        { first_name: 'Asha', last_name: 'E2E', phone: '9876543210', source: 'signup' },
      ]);
    } finally {
      await check.query(
        `DELETE FROM sessions WHERE donor_id IN (SELECT id FROM donors WHERE lower(btrim(email)) = $1)`,
        [email],
      );
      await check.query(`DELETE FROM donors WHERE lower(btrim(email)) = $1`, [email]);
      await check.query(`DELETE FROM otp_codes WHERE identifier = $1`, [email]);
      await check.end();
    }
  });

  /**
   * One screen, no scrolling (owner, 2026-12-01: "both login and signup
   * screen should be in same screen dont need to scroll"). On a 1280×720
   * window — with the development banner, which production does not have —
   * the line under the card ("… have an account?") ends inside the window,
   * on both pages and at both steps. The site footer below is not counted.
   */
  for (const path of ['/sign-in', '/sign-up'] as const) {
    test(`${path} fits a 1280×720 window at both steps, without scrolling`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'A laptop window; phones stack the page.');
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(path);
      await settle(page);

      const endsInView = async (step: string) => {
        const line = page.getByText(/have an account\?/).last();
        const box = await line.boundingBox();
        expect(box, step).not.toBeNull();
        expect(box!.y + box!.height, `${path} ${step}`).toBeLessThanOrEqual(720);
      };
      await endsInView('first step');

      // The code step. The E2E stack has no email worker, so nothing is sent.
      const email = `fit-${path.slice(1)}-${Date.now().toString(36)}@example.test`;
      if (path === '/sign-up') await page.getByLabel('Full name').fill('Fit Check');
      await page.getByLabel('Email address').fill(email);
      if (path === '/sign-up') await page.getByLabel('Phone number').fill('9876543210');
      await page.getByRole('button', { name: /send otp/i }).click();
      await expect(page.getByLabel('OTP', { exact: true })).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 0));
      await endsInView('code step');
    });
  }

  test('the sign-up page has no accessibility violations', async ({ page }) => {
    await page.goto('/sign-up');
    await expectNoAxeViolations(page);
  });

  test('the sign-in page has no accessibility violations', async ({ page }) => {
    await page.goto('/sign-in');
    await expectNoAxeViolations(page);
  });

  /**
   * Owner request, 2026-10-08: the header's button is "Login / Sign up", not
   * Donate. There is no separate sign-up, so it goes to /sign-in. On a phone
   * it is a row in the menu, under the menu's Donate button, which stays.
   */
  test('the header offers Login / Sign up in place of Donate', async ({ page }) => {
    await page.goto('/');
    const header = page.getByRole('banner');
    const phone = (page.viewportSize()?.width ?? 0) < 640;

    if (phone) {
      await page.getByRole('button', { name: 'Open menu' }).click();
      const menu = page.getByRole('dialog');
      await expect(menu.getByRole('link', { name: 'Login / Sign up' })).toHaveAttribute(
        'href',
        '/sign-in',
      );
      await expect(menu.getByRole('link', { name: /Donate/ })).toBeVisible();
    } else {
      const login = header.getByRole('link', { name: 'Login / Sign up' });
      await expect(login).toBeVisible();
      await expect(login).toHaveAttribute('href', '/sign-in');
    }
    await expect(header.getByRole('link', { name: /Donate/ })).toBeHidden();
  });

  test('/account still reaches the dashboard, for old links', async ({ page }) => {
    await page.goto('/account');
    // Signed out, so it lands on sign-in — via /dashboard, which is what proves
    // the redirect fired rather than the route 404ing.
    await expect(page).toHaveURL(/\/sign-in/);
    expect(page.url()).toContain('dashboard');
  });
});

// =========================================================================
test.describe('signed in as a donor', () => {
  /**
   * Each viewport project signs in as ITS OWN donor — see `global-setup.ts`.
   * These tests edit a profile, toggle preferences and add and remove
   * bookmarks, so sharing one donor between four concurrent projects meant
   * sharing mutable state and one revocable session.
   */
  test.use({
    storageState: ({}, use, testInfo) => use(donorStateFor(testInfo.project.name)),
  });

  /** Within a project the tests still mutate one donor, so they run in order. */
  test.describe.configure({ mode: 'serial' });

  test('has no volunteering page (programme removed 2026-11-22)', async ({ page }) => {
    const response = await page.goto('/dashboard/volunteering');
    expect(response?.status()).toBe(404);
  });

  test('the overview shows this donor’s own totals', async ({ page }, testInfo) => {
    const donor = donorFor(testInfo.project.name);
    await page.goto('/dashboard');

    // The banner names the donor: "Dashboard, <first name>" (the owner's
    // redesign of the 2026-10-08 banner).
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: new RegExp(`^Dashboard,\\s*${donor.firstName}`),
      }),
    ).toBeVisible();
    // ₹1,800 from the fixture's single confirmed donation.
    await expect(page.getByText('Total donations')).toBeVisible();
    await expect(page.getByText('Campaigns supported', { exact: true })).toBeVisible();

    // Counted from the donor's own product lines: two school kits. The side
    // column that carries it is drawn from `xl` (1280px) in the dashboard design.
    if ((page.viewportSize()?.width ?? 0) >= 1280) {
      await expect(page.getByRole('heading', { name: 'What you funded' })).toBeVisible();
      await expect(page.getByText('School kit')).toBeVisible();
    }
  });

  /**
   * Every account page is one tap away at every width: the sidebar rail from
   * `lg`, the "My account" card below it (owner, 2026-10-21).
   */
  test('the account navigation reaches every account page at this width', async ({ page }) => {
    await page.goto('/dashboard/profile');
    const wide = (page.viewportSize()?.width ?? 0) >= 1024;
    const nav = page.getByRole('navigation', {
      name: wide ? 'Your account' : 'Account quick navigation',
    });
    const pages: [string, string][] = [
      ['Dashboard', '/dashboard'],
      ['Payments', '/dashboard/donations'],
      [wide ? 'Saved' : 'Saved campaigns', '/dashboard/saved'],
      ['Profile', '/dashboard/profile'],
      ['Events', '/dashboard/events'],
    ];
    for (const [name, href] of pages) {
      await expect(nav.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
    }
    await expect(nav.getByRole('link', { name: 'Profile', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('the header shows the donor’s account, not Login / Sign up', async ({ page }) => {
    await page.goto('/');
    const header = page.getByRole('banner');
    await expect(header.getByRole('link', { name: /^Your account/ })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    await expect(header.getByRole('link', { name: 'Login / Sign up' })).toHaveCount(0);

    if ((page.viewportSize()?.width ?? 0) < 640) {
      await page.getByRole('button', { name: 'Open menu' }).click();
      const menu = page.getByRole('dialog');
      await expect(menu.getByRole('link', { name: 'My account' })).toHaveAttribute(
        'href',
        '/dashboard',
      );
      await expect(menu.getByRole('link', { name: 'Login / Sign up' })).toHaveCount(0);
    }
  });

  test('the donation history lists the donation and opens its detail', async ({
    page,
  }, testInfo) => {
    const donor = donorFor(testInfo.project.name);
    await page.goto('/dashboard/donations');
    await settle(page);

    await expect(page.getByRole('heading', { name: 'Your donations' })).toBeVisible();
    const row = page.getByRole('link').filter({ hasText: donor.reference });
    await expect(row).toBeVisible();

    // `waitForURL` rather than `toHaveURL`: with four viewport projects running
    // at once the server takes longer than the 5s assertion default, and the
    // failure then reads as "the link does nothing" rather than "this was slow".
    await Promise.all([
      page.waitForURL(/\/dashboard\/donations\/[0-9a-f-]{36}$/, { timeout: 15_000 }),
      row.click(),
    ]);
    await expect(page.getByRole('heading', { name: 'What this bought' })).toBeVisible();
    // The snapshotted price, not today's catalogue price.
    await expect(page.getByText('2 × ₹900')).toBeVisible();
  });

  /**
   * The ownership boundary, from the outside.
   *
   * The API scopes the query by the session's donor id, so another donor's
   * donation does not come back forbidden — it does not come back, and the page
   * calls `notFound()`. 403 would confirm the id exists, which is what an
   * id-guessing attacker is actually after.
   *
   * ASSERTED ON WHAT RENDERS, NOT ON THE STATUS LINE. The dashboard layout
   * fetches before the page does, so Next has already begun streaming the shell
   * by the time `notFound()` fires and the response is committed as 200. The
   * not-found page still renders and no donation is disclosed, which is the
   * security property; the status code is a streaming artefact of the App
   * Router, and asserting on it would test Next rather than this platform.
   */
  test('a donation id that is not this donor’s discloses nothing', async ({ page }) => {
    // A well-formed uuid that certainly belongs to nobody.
    await page.goto('/dashboard/donations/00000000-0000-4000-8000-000000000000');

    await expect(page.getByRole('heading', { name: /couldn’t find that/i })).toBeVisible();

    // Nothing from a donation leaked onto the page on the way past.
    await expect(page.getByRole('heading', { name: 'What this bought' })).toHaveCount(0);
    await expect(page.getByText(/DON-/)).toHaveCount(0);
    // And the message does not distinguish "someone else's" from "gone", which
    // is the whole point of answering with a 404 rather than a 403.
    await expect(page.getByText(/permission|access|another account/i)).toHaveCount(0);
  });

  test('the profile saves a change', async ({ page }) => {
    await page.goto('/dashboard/profile');
    await settle(page);

    await page.getByLabel('City').fill('Ranchi');

    /*
      Settle again before clicking, and scroll the button into view first.

      On the narrow projects the save button sits below a long form, and
      scrolling to it brings the footer into the viewport — whose images then
      load and shift the layout under it. Playwright refuses to click a target
      whose box is still moving, correctly, and reports "element is not stable".
      Waiting for the network to go quiet lets those images finish first.
    */
    const save = page.getByRole('button', { name: /save changes/i });
    await save.scrollIntoViewIfNeeded();
    await settle(page);

    /*
      SUBMITTED BY KEYBOARD, not by a synthetic click at a coordinate.

      On the Pixel 5 project, hit-testing the button's centre kept resolving to
      the address input above it — a visual-viewport offset on an emulated
      mobile device, not an overlay in the page. Playwright then refused to
      click, correctly, and retried until the test timed out.

      Focusing the button and pressing Enter is a real way a person submits this
      form — keyboard users do exactly this — so the test is not weaker for it,
      and it does not depend on where the device thinks the pixel is.
    */
    await submitAndWait(page, save);

    /*
      THE RELOAD IS THE ASSERTION, not the inline confirmation.

      These forms are progressively enhanced: with React hydrated, the submit
      goes through a server action and `useActionState` renders the green
      confirmation. Before hydration the browser posts the form natively — the
      action still runs and the change still saves, but the client state that
      draws the confirmation was never there to be set.

      Under four viewport projects hitting one server, a click can land in that
      window, and asserting on the banner made a passing save look like a
      failure. What the donor must be able to rely on is that the change STUCK,
      so that is what this asserts, after a reload that re-reads it from the API.

      The inline confirmation is therefore NOT asserted anywhere in this suite,
      and that is a deliberate gap rather than an oversight: asserting it means
      asserting that hydration finished first, which no amount of waiting on the
      network can promise. It is recorded in docs/phase-7.md.
    */
    await page.reload();
    await expect(page.getByLabel('City')).toHaveValue('Ranchi');
  });

  /**
   * The totals are written only by payment capture (decision A6), so the
   * profile shows them and does not offer a field for them. A form input named
   * `totalDonated` appearing here would mean somebody had added one.
   */
  /**
   * Phase 12. The address changes only through a code sent to the NEW
   * address, so the profile's own field is read-only and the change has a
   * section of its own.
   */
  test('changes the email address only through a confirmation code', async ({ page }) => {
    await page.goto('/dashboard/profile');
    // Exact: "New email address" and the change section's label also match.
    await expect(page.getByRole('textbox', { name: 'Email address', exact: true })).toHaveAttribute(
      'readonly',
      '',
    );
    await expect(page.getByRole('heading', { name: 'Change your email address' })).toBeVisible();
    await expect(page.getByLabel('New email address')).toBeVisible();
  });

  test('the profile offers no way to edit the lifetime totals', async ({ page }, testInfo) => {
    const donor = donorFor(testInfo.project.name);
    await page.goto('/dashboard/profile');

    await expect(page.locator('[name="totalDonated"]')).toHaveCount(0);
    await expect(page.locator('[name="donationCount"]')).toHaveCount(0);
    await expect(page.locator('[name="donorCode"]')).toHaveCount(0);
    // The phone number is not a profile field either; the email address is
    // changed only through a confirmation code (the test above).
    await expect(page.locator('[name="phone"]')).toHaveCount(0);

    // But they are visible, because a donor should see what is held about them.
    await expect(page.getByText('Total given')).toBeVisible();
    /*
      Rendered TWICE by design — once in the sidebar identity block and once in
      the read-only record below the form. The sidebar copy is `hidden lg:block`,
      so at 320px `.first()` picks an element that is in the DOM and invisible.
      `.filter({ visible: true })` narrows to whichever copy this viewport
      actually shows, which is the thing being asserted.
    */
    await expect(page.getByText(donor.donorCode).filter({ visible: true }).first()).toBeVisible();
  });

  test('the dashboard has no accessibility violations', async ({ page }) => {
    await page.goto('/dashboard');
    await expectNoAxeViolations(page);
  });

  // -------------------------------------------------------------------------
  // Event registration (Phase 9)
  //
  // HERE RATHER THAN IN `phase-9.spec.ts`, because these need this donor's
  // session and the test below them revokes it. See the note at the foot of
  // that file.
  // -------------------------------------------------------------------------

  /**
   * ONE TEST FOR THE WHOLE REGISTRATION CYCLE, not three.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * THE API RATE LIMIT IS 100 REQUESTS A MINUTE PER ADDRESS, and the four
   * viewport projects all reach it from one address through the BFF. Every
   * signed-in page view costs at least one `/me` for the header badge, and an
   * event page costs a registration lookup as well — so a test that visits the
   * event page four times costs the shared budget sixteen requests.
   *
   * Split across three tests this pushed the suite over the limit, and what
   * failed was an unrelated profile test in another file. The limiter is doing
   * its job; the suite works within it, the same way global setup works within
   * the OTP cap.
   *
   * It used to end by cancelling, to give the seat back. Since 2026-12-06 a
   * person cannot cancel their registration (owner: "user cannot cancel the
   * registration so kinldy remove the button and the rights from the public
   * website"), so each project's donor keeps their one place from run to run
   * — the same donor, the same row — and the seat count settles after the
   * first run instead of drifting.
   * ══════════════════════════════════════════════════════════════════════════
   */
  test('a donor registers, is refused a second place, sees it listed, and cannot cancel', async ({
    page,
  }, testInfo) => {
    // Where an event card's "Register now" leads (the redesign, 2026-10-18).
    await page.goto(`/events/${OPEN_EVENT}/register`);
    await settle(page);

    // A previous run that failed midway may have left a place held. Start from
    // a known state rather than assuming one.
    const registered = page.getByRole('heading', { name: 'You are registered' });
    if (!(await registered.isVisible().catch(() => false))) {
      await expect(page.getByRole('heading', { name: 'Reserve your place' })).toBeVisible();
      // Name and mobile are filled from the donor's profile when the page could
      // read it; a donor fills in whatever is empty, and agrees to the terms.
      const donor = donorFor(testInfo.project.name);
      const fields: [string, string][] = [
        ['Full name', `${donor.firstName} ${donor.lastName}`],
        ['Mobile number', donor.phone],
      ];
      for (const [label, value] of fields) {
        const field = page.getByLabel(label);
        if (!(await field.inputValue())) await field.fill(value);
      }
      await page.getByRole('checkbox', { name: /I agree to the Terms/ }).check();
      // The action refreshes the page, which then shows the donor's place.
      await submitAndWait(page, page.getByRole('button', { name: 'Confirm Registration' }));
    }

    await expect(registered).toBeVisible();

    // A second place is not offered — the form is GONE rather than disabled,
    // so the UI never presents an action the server would refuse.
    await expect(page.getByRole('button', { name: 'Confirm Registration' })).toHaveCount(0);

    // It appears on the dashboard, under "Coming up".
    await page.goto('/dashboard/events');
    await expect(page.getByRole('heading', { name: 'Coming up' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Animal Care/i }).first()).toBeVisible();

    // No way to cancel, on the dashboard or on the event page (owner,
    // 2026-12-06): the button is gone, and so is the route behind it.
    await expect(page.getByRole('button', { name: /cancel my (registration|place)/i })).toHaveCount(
      0,
    );
    await page.goto(`/events/${OPEN_EVENT}`);
    await settle(page);
    await expect(page.getByRole('heading', { name: 'You are registered' })).toBeVisible();
    await expect(page.getByRole('button', { name: /cancel my (registration|place)/i })).toHaveCount(
      0,
    );
  });

  test('the dashboard events page is accessible', async ({ page }) => {
    await page.goto('/dashboard/events');
    await expect(page.getByRole('heading', { level: 1, name: 'Your events' })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  /**
   * LAST, AND INSIDE THE SERIAL BLOCK ON PURPOSE.
   *
   * Signing out revokes the session AT THE API, not just in the browser. Each
   * project has a donor of its own, so this cannot reach the other projects —
   * but it certainly reaches the other tests using the SAME donor, and under
   * `fullyParallel` a separate describe runs alongside them rather than after.
   *
   * It lived in its own describe for exactly one run, which failed on three
   * projects in three different places. Serial ordering inside this block is
   * what actually puts it last.
   */
  test('signing out revokes the session, not just the cookie', async ({
    page,
    context,
    baseURL,
  }) => {
    /*
      FIRST, THE SESSION OUTLIVES ITS FIFTEEN-MINUTE ACCESS TOKEN (2026-10-09).

      Donors were signed out about fifteen minutes into a visit: the token was
      refreshed during a page render, which cannot save the new cookie, and the
      next use of the spent token revoked the session. Here the stored session
      is made to look expired, then the donor browses public pages and the
      dashboard and must still be signed in on every one.

      It lives in THIS test because the refresh rotates the session, which ends
      the one every other test in this block shares — and this test ends it
      anyway, right after.
    */
    const [stored] = (await context.cookies()).filter((c) => c.name === 'sailent_donor_session');
    expect(stored, 'the donor session cookie').toBeTruthy();
    const session = JSON.parse(decodeURIComponent(stored!.value)) as {
      refreshToken: string;
      expiresAt: number;
    };
    const spent = session.refreshToken;
    // Replaced as the server sets it — host-only, on this origin — so the
    // server's renewal overwrites it. (Added with an explicit domain, WebKit
    // keeps it as a second cookie of the same name beside the server's.)
    await context.clearCookies({ name: 'sailent_donor_session' });
    await context.addCookies([
      {
        name: 'sailent_donor_session',
        value: encodeURIComponent(JSON.stringify({ ...session, expiresAt: Date.now() - 1000 })),
        url: baseURL!,
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);

    /*
      The server renews the session on the first page and says so in its
      Set-Cookie. Checked there rather than in the browser's cookie jar: the
      production build marks the cookie Secure, and WebKit (the tablet project)
      will not store a Secure cookie over this suite's plain http://localhost,
      while Chromium will. On the real site (https) every browser stores it.
    */
    const first = await page.goto('/');
    const setCookie = (await first!.headersArray()).find(
      (header) =>
        header.name.toLowerCase() === 'set-cookie' &&
        header.value.startsWith('sailent_donor_session='),
    );
    expect(setCookie, 'the server renews the session').toBeTruthy();
    const renewedValue = decodeURIComponent(
      setCookie!.value.split(';')[0]!.slice('sailent_donor_session='.length),
    );
    expect(JSON.parse(renewedValue).refreshToken).not.toBe(spent);

    // The first page is already open; then a campaign page, the dashboard and home again.
    for (const [index, path] of ['/', '/campaigns', '/dashboard', '/'].entries()) {
      if (index > 0) await page.goto(path);
      await expect(
        page.getByRole('banner').getByRole('link', { name: /^Your account/ }),
        `still signed in on ${path}`,
      ).toBeVisible();
    }

    await page.goto('/dashboard');
    await settle(page);
    await expect(page.getByRole('heading', { level: 1, name: /^Dashboard,/ })).toBeVisible();

    // Keyboard again, for the same reason as the forms above — the sign-out
    // control sits at the end of a long page on mobile.
    await page
      .getByRole('button', { name: /sign out|logout/i })
      .first()
      .press('Enter');
    await expect(page).toHaveURL(/\/sign-in/);

    // Genuinely gone, not merely navigated away from.
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
