import { expect, test, type Page, type Route } from '@playwright/test';

/**
 * What a donor sees at each payment outcome, in a real browser (Phase 3 of the
 * UI feedback system, 2026-11-19).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A STAND-IN FOR RAZORPAY, NOT A DRIVE OF IT.
 *
 * `donations.spec.ts` stops before Checkout opens, for good reasons: Razorpay's
 * modal is a cross-origin iframe needing live credentials. These tests replace
 * Checkout's script with a stand-in that behaves like it (pay, fail, close)
 * and answer the site's own donation endpoints in the browser, so they run with
 * no Razorpay account and touch no money. What they check is the browser's
 * part: one donation per press, "cancelled" is not an error, the outcome comes
 * from the server, and the donor's details survive a retry.
 *
 * The server's side (signatures, capture, webhooks, idempotency) is the API's
 * integration suite, against a real database.
 * ══════════════════════════════════════════════════════════════════════════
 */

const CAMPAIGN = '/campaigns/school-kits-jharkhand';
const REFERENCE = 'DON-E2EPAY01';

type Outcome = 'paid' | 'failed' | 'dismiss';

/** Razorpay Checkout's shape, enough for `razorpay-checkout.ts`. */
const FAKE_CHECKOUT = `
  window.Razorpay = function (options) {
    var failed = [];
    return {
      on: function (event, handler) { if (event === 'payment.failed') failed.push(handler); },
      open: function () {
        window.__razorpayOpens = (window.__razorpayOpens || 0) + 1;
        var outcome = window.__razorpayOutcome || 'paid';
        setTimeout(function () {
          if (outcome === 'paid') {
            options.handler({ razorpay_order_id: options.order_id, razorpay_payment_id: 'pay_e2e', razorpay_signature: 'sig_e2e' });
          } else if (outcome === 'failed') {
            failed.forEach(function (h) { h({ error: { description: 'Your bank declined the payment.' } }); });
            options.modal.ondismiss();
          } else {
            options.modal.ondismiss();
          }
        }, 150);
      },
    };
  };
`;

interface Stubs {
  /** POSTs that would have created a donation. */
  creates: number;
  /** Statuses the server reports, one per poll; the last repeats. */
  statuses: string[];
  /** The body of the last create, as sent. */
  lastBody?: Record<string, unknown>;
}

/** The 80G claim's state on the donation (2026-11-27). */
type TaxDetails = { recorded: boolean; canAdd: boolean; deadline: string } | null;

async function stubPayments(
  page: Page,
  outcome: Outcome,
  statuses: string[] = ['successful'],
  taxDetails: TaxDetails = null,
) {
  const stubs: Stubs = { creates: 0, statuses: [...statuses] };
  await page.addInitScript((value) => {
    (window as unknown as { __razorpayOutcome: string }).__razorpayOutcome = value;
  }, outcome);
  await page.route('https://checkout.razorpay.com/v1/checkout.js', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: FAKE_CHECKOUT }),
  );

  const json = (route: Route, body: unknown, status = 200) =>
    route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

  await page.route('**/api/bff/donations', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    stubs.creates += 1;
    stubs.lastBody = route.request().postDataJSON() as Record<string, unknown>;
    return json(route, {
      success: true,
      data: {
        razorpayKeyId: 'rzp_test_e2e',
        razorpayOrderId: 'order_e2e',
        amount: 140_000,
        currency: 'INR',
        donationId: '00000000-0000-4000-8000-00000000e2e1',
        reference: REFERENCE,
        donor: { name: 'Asha Verma', email: 'asha@example.org', phone: '9876543210' },
      },
    });
  });
  await page.route('**/api/bff/donations/*/verify-payment', (route) =>
    json(route, { success: true, data: { status: 'successful' } }),
  );
  await page.route(`**/api/bff/donations/${REFERENCE}`, (route) => {
    const status = stubs.statuses.length > 1 ? stubs.statuses.shift()! : stubs.statuses[0]!;
    return json(route, {
      success: true,
      data: {
        reference: REFERENCE,
        status,
        amount: 140_000,
        donationType: 'hybrid',
        campaignSlug: 'school-kits-jharkhand',
        campaignTitle: 'School kits for Jharkhand',
        donorName: 'Asha',
        completedAt: status === 'successful' ? new Date().toISOString() : null,
        items: [
          {
            itemType: 'custom',
            itemName: 'Additional donation',
            quantity: 1,
            unitPrice: 140_000,
            totalPrice: 140_000,
          },
        ],
        taxDetails: status === 'successful' ? taxDetails : null,
      },
    });
  });
  await page.route(`**/api/bff/donations/${REFERENCE}/receipt`, (route) =>
    json(route, {
      success: true,
      data: {
        receiptNumber: 'SFL-2026-E2E001',
        issuedAt: new Date().toISOString(),
        donorName: 'Asha Verma',
        programTitle: null,
      },
    }),
  );
  return stubs;
}

/** From the campaign page to the donor form, then fill it. */
async function reachCheckout(page: Page) {
  await page.goto(CAMPAIGN);
  const add = page.getByRole('button', { name: /Add one School kit/i }).first();
  await add.scrollIntoViewIfNeeded();
  await add.click();
  await page.waitForLoadState('networkidle');
  await page
    .getByRole('button', { name: /^(Donate( ₹[\d,.]+)?|Proceed to Donate|Continue)$/ })
    .locator('visible=true')
    .first()
    .click();
  await page.getByLabel(/Full name/i).fill('Asha Verma');
  await page.getByLabel(/^Email\s*\*?$/i).fill('asha@example.org');
  await page.getByLabel(/Mobile number/i).fill('9876543210');
  return page.getByRole('button', { name: /^Pay ₹/ });
}

test.describe('payment outcomes', () => {
  test('success: the server confirms, then the success page', async ({ page }) => {
    await stubPayments(page, 'paid');
    await (await reachCheckout(page)).click();

    await expect(page).toHaveURL(new RegExp(`/donation/${REFERENCE}$`));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, Asha!');
    await expect(page.getByText('Payment successful').first()).toBeVisible();
  });

  test('pending: says it is confirming, and shows success once the server does', async ({
    page,
  }) => {
    await stubPayments(page, 'paid', ['pending', 'pending', 'successful']);
    await (await reachCheckout(page)).click();

    await expect(page.getByText('Confirming your payment').first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, Asha!', {
      timeout: 15_000,
    });
  });

  /*
    "Your donation was not completed" (owner, 2026-11-28): closing Razorpay, or
    a failure it reports, turns the checkout into this screen, with "Retry
    payment securely", "Go to home" and "Change your details".
  */
  const notCompleted = (page: Page) =>
    page.getByRole('heading', { name: 'Your donation was not completed' });

  test('failure: Razorpay’s reason and the reference, and the details are kept', async ({
    page,
  }) => {
    await stubPayments(page, 'failed');
    await (await reachCheckout(page)).click();

    await expect(notCompleted(page)).toBeVisible();
    const status = page.locator('[role="status"]', { has: notCompleted(page) });
    await expect(status).toContainText('Razorpay said: Your bank declined the payment.');
    await expect(status).toContainText(REFERENCE);
    await expect(page.getByRole('dialog')).not.toContainText(/refund/i);

    await page.getByRole('button', { name: 'Change your details' }).click();
    await expect(page.getByLabel(/Full name/i)).toHaveValue('Asha Verma');
    await expect(page.getByLabel(/Full name/i)).toBeFocused();
    await expect(page.getByRole('button', { name: /^Pay ₹/ })).toBeEnabled();
  });

  test('cancellation: closing Razorpay is "not completed", not an error', async ({ page }) => {
    await stubPayments(page, 'dismiss');
    await (await reachCheckout(page)).click();

    const heading = notCompleted(page);
    await expect(heading).toBeVisible();
    await expect(heading).toBeFocused();
    await expect(
      page.getByRole('dialog', { name: 'Your donation was not completed' }),
    ).toBeVisible();
    // Information, not an error. (Next.js's route announcer is always role="alert".)
    await expect(page.locator('[role="status"]', { has: heading })).toHaveCount(1);
    await expect(
      page.locator('[role="alert"]', {
        hasText: /cancel|declined|could not|couldn’t|not completed/i,
      }),
    ).toHaveCount(0);
    await expect(page.getByText('Payment not completed')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to home' })).toHaveAttribute('href', '/');
    const contact = page.getByRole('link', { name: /^Contact us/ });
    await expect(contact).toHaveAttribute('href', '/contact');
    await expect(contact).toHaveAttribute('target', '_blank');

    await page.getByRole('button', { name: 'Change your details' }).click();
    await expect(page.getByLabel(/^Email\s*\*?$/i)).toHaveValue('asha@example.org');
  });

  test('double-click: one donation, however fast Pay is pressed', async ({ page }) => {
    const stubs = await stubPayments(page, 'dismiss');
    const pay = await reachCheckout(page);

    await pay.dblclick();

    await expect(notCompleted(page)).toBeVisible();
    expect(stubs.creates).toBe(1);
  });

  test('retry: Razorpay opens again on the same donation, never a second one', async ({ page }) => {
    // The order is still open when the retry asks the server about it.
    const stubs = await stubPayments(page, 'dismiss', ['pending']);
    await (await reachCheckout(page)).click();
    await expect(notCompleted(page)).toBeVisible();

    await page.getByRole('button', { name: /Retry payment securely/ }).dblclick();

    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { __razorpayOpens?: number }).__razorpayOpens),
      )
      .toBe(2);
    // Closed again: the screen is back, and there is still one donation.
    await expect(notCompleted(page)).toBeVisible();
    expect(stubs.creates).toBe(1);
  });

  /*
    80G (owner, 2026-11-27): a claim made at checkout travels beside the
    donor's details and never into this tab's storage; and the thank-you page
    offers "Claiming 80G? Add your PAN" in one line, still fitting a laptop
    screen (AGENTS.md §11 item 15).
  */
  test('80G: the claim travels with the donation, never into this tab’s storage', async ({
    page,
  }) => {
    const stubs = await stubPayments(page, 'paid');
    const pay = await reachCheckout(page);
    await page.getByRole('checkbox', { name: /claim 80G tax relief/i }).click();
    await page.getByRole('textbox', { name: /^PAN/ }).fill('pqrst7391k');
    await page.getByRole('textbox', { name: /^Address\s*\*?$/ }).fill('7 Station Road');
    await page.getByRole('textbox', { name: /^City or town/ }).fill('Motihari');
    await page.getByRole('combobox', { name: /^State/ }).selectOption('Bihar');
    await page.getByRole('textbox', { name: /^PIN code/ }).fill('845401');
    await pay.click();

    await expect(page).toHaveURL(new RegExp(`/donation/${REFERENCE}$`));
    expect(stubs.lastBody?.taxClaim).toEqual({
      pan: 'PQRST7391K',
      addressLine1: '7 Station Road',
      city: 'Motihari',
      state: 'Bihar',
      postalCode: '845401',
    });
    const stored = await page.evaluate(() => JSON.stringify({ ...window.sessionStorage }));
    expect(stored).not.toMatch(/PQRST|7391|Station Road|Motihari|845401/);
  });

  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
  ]) {
    test(`80G: the thank-you page offers the link and still fits ${viewport.width}×${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await stubPayments(page, 'paid', ['successful'], {
        recorded: false,
        canAdd: true,
        deadline: '2027-05-31T18:29:59.999Z',
      });
      await page.goto(`/donation/${REFERENCE}`);

      const link = page.getByRole('link', { name: 'Claiming 80G? Add your PAN' });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', `/donation/${REFERENCE}/claim-80g`);

      // The success layout's bottom edge is on the first screen.
      const bottom = await page.evaluate(
        () => document.querySelector('h1')?.closest('.grid')?.getBoundingClientRect().bottom ?? 0,
      );
      expect(bottom).toBeGreaterThan(0);
      expect(bottom).toBeLessThanOrEqual(viewport.height);
    });
  }

  /*
    On a phone the thank-you page runs across, not down (owner, 2026-12-07:
    "all the detail are in potrait i want it in landsacpe mode or something
    like square type in mobile view"): the thanks takes the card's width, the
    date sits beside the amount, and the details are in two columns — one on
    the narrowest phones, so no number breaks across lines.
  */
  test('on a phone the thank-you page runs across, and keeps one column at 320px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await stubPayments(page, 'paid', ['successful']);
    await page.goto(`/donation/${REFERENCE}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, Asha!');

    const layout = () =>
      page.evaluate(() => {
        const box = (element: Element | null | undefined) => element!.getBoundingClientRect();
        const h1 = document.querySelector('h1')!;
        const card = h1.closest('[class*="overflow-hidden"]')!;
        const text = (selector: string, value: string) =>
          [...document.querySelectorAll(selector)].find((node) => node.textContent === value);
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          cardWidth: box(card).width,
          thanksWidth: box(h1.parentElement).width,
          amountTop: box(text('p', 'Amount paid')).top,
          dateTop: box(text('p', 'Date & time')).top,
          status: box(text('dt', 'Status')),
          method: box(text('dt', 'Payment method')),
          reference: box(text('dt', 'Donation reference')),
          receipt: box(text('dt', 'Receipt number')),
        };
      });

    const phone = await layout();
    expect(phone.overflow).toBe(0);
    // The thanks is no longer squeezed beside the "Payment successful" pill.
    expect(phone.thanksWidth).toBeGreaterThan(phone.cardWidth * 0.8);
    // The date beside the amount; the details side by side.
    expect(Math.abs(phone.dateTop - phone.amountTop)).toBeLessThan(2);
    expect(Math.abs(phone.method.top - phone.status.top)).toBeLessThan(2);
    expect(phone.method.left).toBeGreaterThan(phone.status.right);
    expect(Math.abs(phone.receipt.top - phone.reference.top)).toBeLessThan(2);

    await page.setViewportSize({ width: 320, height: 700 });
    const narrow = await layout();
    expect(narrow.overflow).toBe(0);
    expect(narrow.method.top).toBeGreaterThan(narrow.status.bottom);
  });
});
