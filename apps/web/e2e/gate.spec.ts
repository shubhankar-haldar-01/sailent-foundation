import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';

import { STAFF_STATE } from './global-setup';
import { e2eStack } from '../playwright.config';

/**
 * The gate with two staff at once, and screens that keep up (2026-11-27).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * The owner's question: "pass A is scanned by two staff at the same time".
 * Two staff sessions — two browser contexts, as two phones would be — look
 * the same pass up and press Admit together. One admits; the other is told
 * "already admitted"; the database holds ONE stamp and ONE audit row.
 *
 * Then the screens: one desk admits a guest the other desk has on screen.
 * The other desk's card turns to "already admitted" and its Admitted count
 * moves by themselves (every 5 seconds), and the gate hub's card for the
 * event follows (every 10 seconds) — no reload anywhere. And when the hub's
 * reads fail, it stays on screen with its last numbers and says so.
 *
 * THE SPEC OWNS ITS EVENT, one per project and repetition, written straight
 * to the E2E database: the admin pages read the API uncached, so nothing has
 * to be revalidated. Its title carries a word only this run uses.
 *
 * THE REQUEST BUDGET: an open desk asks every 5 seconds. Limits are per
 * route and per client (100 a minute; each project has its own client
 * address, see playwright.config.ts). With a configured JWT_ACCESS_SECRET the
 * gate routes count per signed-in session instead (2026-11-28; the E2E stack
 * sets none). Desks are closed as soon as a test is done.
 * ══════════════════════════════════════════════════════════════════════════
 */

async function query<T extends pg.QueryResultRow>(sql: string, values: unknown[] = []) {
  const client = new pg.Client({ connectionString: e2eStack.databaseUrl });
  await client.connect();
  try {
    return (await client.query<T>(sql, values)).rows;
  } finally {
    await client.end();
  }
}

/** `passNumberFor` (`@sailent/validation`): the first eight hex digits of the booking id. */
const passFor = (registrationId: string) =>
  `SF-EVT-${registrationId.replace(/-/g, '').slice(0, 8).toUpperCase()}`;

interface Booking {
  id: string;
  pass: string;
  name: string;
}

interface Desk {
  context: BrowserContext;
  page: Page;
}

async function openDesk(browser: Browser, eventId: string): Promise<Desk> {
  const context = await browser.newContext({ storageState: STAFF_STATE, javaScriptEnabled: true });
  const page = await context.newPage();
  await page.goto(`/admin/gate/${eventId}`);
  // The time appears once the desk is running (it is not in the server's
  // render): only then does typing reach it, as it would for a person.
  await expect(page.getByTestId('gate-sync-status')).toContainText('updated');
  return { context, page };
}

async function lookUp(page: Page, pass: string) {
  const input = page.getByPlaceholder('Pass ID (SF-EVT-...), Name, or phone...');
  await input.fill(pass);
  await input.press('Enter');
}

const admitButton = (page: Page) => page.getByRole('button', { name: 'ADMIT ATTENDEE NOW' });

/** The verdict badge on the lookup card: "ADMITTED" here, or "ALREADY ADMITTED". */
async function verdict(page: Page): Promise<string> {
  const badge = page.getByText(/^(ALREADY )?ADMITTED$/);
  await expect(badge).toBeVisible({ timeout: 15_000 });
  return (await badge.textContent())!.trim();
}

test.describe('the gate with two staff at once', () => {
  test.describe.configure({ mode: 'serial' });

  let eventId: string;
  let title: string;
  const bookings: Booking[] = [];

  test.beforeAll(async ({}, testInfo) => {
    const key = `gatewren-${testInfo.project.name}-r${testInfo.repeatEachIndex}-end`;
    eventId = randomUUID();
    title = `${key} Gate Day`;
    // Starting within the hour: an event the gate is working today.
    await query(
      `INSERT INTO events (id, title, slug, start_date, end_date, status, registration_status,
                           registered_count, published_at, venue_name, city)
       VALUES ($1, $2, $3, now() + interval '1 hour', now() + interval '5 hours',
               'published', 'open', 2, now(), 'Gate Hall', 'Pune')`,
      [eventId, title, `${key}-gate-day`],
    );
    for (const name of ['Asha Gate', 'Ravi Gate']) {
      const id = randomUUID();
      const pass = passFor(id);
      await query(
        `INSERT INTO event_registrations (id, event_id, full_name, email, phone, attendee_count,
                                          attendees, status, registered_at)
         VALUES ($1, $2, $3, $4, '9876500001', 1, $5::jsonb, 'registered', now())`,
        [
          id,
          eventId,
          name,
          `${name.split(' ')[0]!.toLowerCase()}-${key}@example.test`,
          JSON.stringify([{ fullName: name, passNumber: pass }]),
        ],
      );
      bookings.push({ id, pass, name });
    }
  });

  test.afterAll(async () => {
    await query(`DELETE FROM event_registrations WHERE event_id = $1`, [eventId]);
    await query(`DELETE FROM events WHERE id = $1`, [eventId]);
  });

  test('admits a pass once when two staff press Admit at the same moment', async ({ browser }) => {
    const [first] = bookings;
    const desks = await Promise.all([openDesk(browser, eventId), openDesk(browser, eventId)]);
    try {
      await Promise.all(desks.map((desk) => lookUp(desk.page, first!.pass)));
      // Both desks are offered the same person…
      for (const desk of desks) await expect(admitButton(desk.page)).toBeVisible();
      // …and both press Admit together.
      await Promise.all(desks.map((desk) => admitButton(desk.page).click()));

      const verdicts = await Promise.all(desks.map((desk) => verdict(desk.page)));
      expect(verdicts.sort()).toEqual(['ADMITTED', 'ALREADY ADMITTED']);

      // One admission, as the database records it: one stamp, one audit row.
      const [row] = await query<{ status: string; attendees: { checkedInAt?: string | null }[] }>(
        `SELECT status, attendees FROM event_registrations WHERE id = $1`,
        [first!.id],
      );
      expect(row!.status).toBe('attended');
      expect(row!.attendees.filter((pass) => pass.checkedInAt)).toHaveLength(1);
      const [logged] = await query<{ n: number }>(
        `SELECT count(*)::int AS n FROM audit_logs
          WHERE action = 'event.attendance' AND new_values->>'registrationId' = $1`,
        [first!.id],
      );
      expect(logged!.n).toBe(1);
    } finally {
      await Promise.all(desks.map((desk) => desk.context.close()));
    }
  });

  test("shows another gate's admission on this desk within 5 seconds, and on the hub within 10", async ({
    browser,
  }) => {
    const [, second] = bookings;
    const watching = await openDesk(browser, eventId);
    const admitting = await openDesk(browser, eventId);
    const hubContext = await browser.newContext({
      storageState: STAFF_STATE,
      javaScriptEnabled: true,
    });
    try {
      const hub = await hubContext.newPage();
      await hub.goto('/admin/gate');
      const card = hub.getByTestId('gate-event-card').filter({ hasText: title });
      await expect(card.getByTestId('gate-event-admitted')).toHaveText('1 / 2 (50%)');

      // The watching desk has the guest on screen, ready to admit…
      await lookUp(watching.page, second!.pass);
      await expect(admitButton(watching.page)).toBeVisible();
      await expect(watching.page.getByRole('button', { name: 'Admitted (1)' })).toBeVisible();

      // …when the other desk lets them in.
      await lookUp(admitting.page, second!.pass);
      await admitButton(admitting.page).click();
      expect(await verdict(admitting.page)).toBe('ADMITTED');

      // The watching desk catches up by itself: the card, the button, the count.
      await expect(watching.page.getByText(/^ALREADY ADMITTED$/)).toBeVisible({
        timeout: 12_000,
      });
      await expect(admitButton(watching.page)).toHaveCount(0);
      await expect(watching.page.getByRole('button', { name: 'Admitted (2)' })).toBeVisible();
      await expect(watching.page.getByTestId('gate-sync-status')).toHaveAttribute(
        'data-sync-status',
        'live',
      );

      // And the hub, without a reload.
      await expect(card.getByTestId('gate-event-admitted')).toHaveText('2 / 2 (100%)', {
        timeout: 20_000,
      });
    } finally {
      await Promise.all([watching.context.close(), admitting.context.close(), hubContext.close()]);
    }
  });

  test('keeps the hub on screen, with its last numbers, while its reads fail', async ({
    browser,
  }) => {
    // A failed read (up to 10 s away), a 20 s backoff, then the recovery.
    test.setTimeout(90_000);
    const context = await browser.newContext({
      storageState: STAFF_STATE,
      javaScriptEnabled: true,
    });
    try {
      const hub = await context.newPage();
      let loads = 0;
      hub.on('load', () => (loads += 1));
      await hub.goto('/admin/gate');
      const card = hub.getByTestId('gate-event-card').filter({ hasText: title });
      const status = hub.getByTestId('gate-refresh-status');
      await expect(card.getByTestId('gate-event-admitted')).toHaveText('2 / 2 (100%)');
      await expect(status).toContainText('Updated');

      // The venue's connection to the server drops; the phone still thinks it is online.
      const reads = '**/api/bff/admin/events?**';
      await hub.route(reads, (route) => route.abort('internetdisconnected'));
      await expect(status).toHaveAttribute('data-sync-status', 'retrying', { timeout: 20_000 });
      await expect(status).toContainText('Reconnecting…');
      // Still the hub — not a reload into the browser's offline page — with its numbers.
      expect(new URL(hub.url()).pathname).toBe('/admin/gate');
      expect(loads).toBe(1);
      await expect(card.getByTestId('gate-event-admitted')).toHaveText('2 / 2 (100%)');

      // And it recovers by itself.
      await hub.unroute(reads);
      await expect(status).toHaveAttribute('data-sync-status', 'live', { timeout: 45_000 });
      expect(loads).toBe(1);
    } finally {
      await context.close();
    }
  });
});
