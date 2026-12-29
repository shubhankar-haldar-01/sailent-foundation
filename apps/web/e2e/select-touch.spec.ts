import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * CLOSING A DROPDOWN ON A TOUCH SCREEN (owner, 2026-12-06: "fix this dropdown
 * close is not working propely in mobile view").
 *
 * While a select's menu was open, the first touch of a tap closed it and the
 * page took pointer events again, so the same tap's click landed on whatever
 * was under the finger: on the menu's own button it opened the menu again —
 * it could not be closed by tapping it — and on a link it followed the link.
 * The design system's `SelectContent` now closes the menu on the tap's click,
 * which reaches nothing else. Held on the two public selects: the campaigns
 * status menu the owner reported, and the events date filter.
 *
 * The taps are sent by position: while the menu is open the page ignores the
 * pointer, so Playwright's own `tap()` would wait for a target that never
 * takes it.
 */

const settle = (page: Page) => page.waitForTimeout(400);

async function tapOn(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('Nothing to tap.');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await settle(page);
}

async function openOnTap(page: Page, trigger: Locator) {
  await trigger.scrollIntoViewIfNeeded();
  await tapOn(page, trigger);
  await expect(trigger).toHaveAttribute('data-state', 'open');
}

test.describe('a dropdown on a touch screen', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(!testInfo.project.use.hasTouch, 'The touch projects (phone, tablet).');
  });

  test('the campaigns status menu closes when its button is tapped again, and stays closed', async ({
    page,
  }) => {
    await page.goto('/campaigns');
    // Found by its label, not its role: an open menu hides the page from the
    // accessibility tree.
    const trigger = page.locator('[role="combobox"][aria-label="Show campaigns"]');

    await openOnTap(page, trigger);
    await tapOn(page, trigger);
    await expect(trigger).toHaveAttribute('data-state', 'closed');
    await page.waitForTimeout(600);
    await expect(trigger).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('[role="listbox"]')).toHaveCount(0);
  });

  test('a tap outside closes the status menu without following what was tapped', async ({
    page,
  }) => {
    await page.goto('/campaigns');
    const trigger = page.locator('[role="combobox"][aria-label="Show campaigns"]');
    await openOnTap(page, trigger);

    // The header's home link, outside the open menu.
    await tapOn(page, page.locator('header a[href="/"]').first());

    await expect(trigger).toHaveAttribute('data-state', 'closed');
    await page.waitForTimeout(600);
    expect(new URL(page.url()).pathname).toBe('/campaigns');
  });

  test('a tapped option is still picked', async ({ page }) => {
    await page.goto('/campaigns');
    const trigger = page.locator('[role="combobox"][aria-label="Show campaigns"]');
    await openOnTap(page, trigger);

    await tapOn(page, page.locator('[role="option"]', { hasText: 'Completed campaigns' }));

    await expect(page).toHaveURL(/[?&]status=completed\b/);
    await expect(trigger).toHaveAttribute('data-state', 'closed');
  });

  test('the events date filter closes when its button is tapped again', async ({ page }) => {
    await page.goto('/events');
    const trigger = page.locator('[role="combobox"][aria-label="Filter events by date"]');

    await openOnTap(page, trigger);
    await tapOn(page, trigger);
    await page.waitForTimeout(600);
    await expect(trigger).toHaveAttribute('data-state', 'closed');
  });
});

test.describe('a dropdown with a mouse', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(Boolean(testInfo.project.use.hasTouch), 'The pointer projects.');
  });

  test('the campaigns status menu opens and closes on its button, and closes on a click outside', async ({
    page,
  }) => {
    await page.goto('/campaigns');
    const trigger = page.locator('[role="combobox"][aria-label="Show campaigns"]');
    await trigger.scrollIntoViewIfNeeded();
    const box = (await trigger.boundingBox())!;
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };

    await page.mouse.click(middle.x, middle.y);
    await expect(trigger).toHaveAttribute('data-state', 'open');
    await page.mouse.click(middle.x, middle.y);
    await expect(trigger).toHaveAttribute('data-state', 'closed');

    await page.mouse.click(middle.x, middle.y);
    await expect(trigger).toHaveAttribute('data-state', 'open');
    await page.mouse.click(5, box.y + box.height + 120);
    await expect(trigger).toHaveAttribute('data-state', 'closed');
  });
});
