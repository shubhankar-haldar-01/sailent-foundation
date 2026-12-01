import { test, expect, type Page } from '@playwright/test';

import { STAFF_STATE } from './global-setup';

/*
  Every admin upload says what it takes, and refuses what it cannot take before
  anything is sent (owner, 2026-12-01: "kindly mention the size and the type of
  format ... you decide the size and format that will good fit"; then "now test
  all the edge cases").

  In a real browser, signed in as staff, on every form that uploads. The E2E
  stack has no R2 (see admin-media.spec.ts), so a photograph that passes the
  page's check is refused by the API with a 503: these tests prove what the
  PAGE does — the note, the refusal, and that a refused file never leaves the
  browser. The campaign video, written to this server's own disk, is uploaded
  end to end.
*/

test.use({ storageState: STAFF_STATE });

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One width is enough for form behaviour.');
});

/** A file the browser will call `image/heic`, as an iPhone photo arrives. */
const HEIC = { name: 'IMG_0001.HEIC', mimeType: 'image/heic', buffer: Buffer.from('heic') };
/** A real PNG header followed by padding to one byte over 10 MB. */
const OVERSIZED = {
  name: 'drone-shot.png',
  mimeType: 'image/png',
  buffer: Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    Buffer.alloc(10 * 1024 * 1024 + 1 - 8),
  ]),
};
/** The first bytes of a real MP4 (an `ftyp` box, brand isom). */
const MP4 = {
  name: 'campaign-clip.mp4',
  mimeType: 'video/mp4',
  buffer: Buffer.from('0000001866747970' + '69736f6d00000200' + '69736f6d6d703431', 'hex'),
};
const MOV = { name: 'IMG_0042.MOV', mimeType: 'video/quicktime', buffer: MP4.buffer };

/**
 * Open a form and wait for React to hydrate, as journeys.spec.ts and
 * dashboard.spec.ts do: the file field is in the server's HTML, and a file
 * chosen before hydration reaches no handler at all.
 */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
}

/** Counts upload requests (the BFF media route and server-action posts) from now on. */
function countUploads(page: Page) {
  const seen: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'POST') return;
    const url = request.url();
    if (url.includes('/api/bff/admin/media') || request.headers()['next-action']) seen.push(url);
  });
  return seen;
}

const FORMS = [
  { path: '/admin/stories/new', best: '1920 × 1080 px, landscape (16:9)' },
  { path: '/admin/programs/new', best: '1920 × 1080 px, landscape (16:9)' },
  { path: '/admin/events/new', best: '1920 × 1080 px, landscape (16:9)' },
  { path: '/admin/blog/new', best: '1920 × 1080 px, landscape (16:9)' },
  { path: '/admin/products/new', best: '1200 × 900 px (4:3)' },
  { path: '/admin/team/new', best: '1200 × 1500 px, portrait (4:5)' },
] as const;

for (const form of FORMS) {
  test.describe(`${form.path}`, () => {
    test('says the formats, the 10 MB limit and the best size', async ({ page }) => {
      await open(page, form.path);

      await expect(page.getByText('JPG, PNG or WebP').first()).toBeVisible();
      await expect(page.getByText('10 MB').first()).toBeVisible();
      await expect(page.getByText(form.best).first()).toBeVisible();
    });

    test('offers only JPG, PNG and WebP in the file chooser', async ({ page }) => {
      await open(page, form.path);
      const accepts = await page
        .locator('input[type="file"]')
        .evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).accept));
      expect(accepts.length).toBeGreaterThan(0);
      for (const accept of accepts) expect(accept).toBe('image/jpeg,image/png,image/webp');
    });

    test('refuses a HEIC and a photo over 10 MB, sending neither', async ({ page }) => {
      await open(page, form.path);
      const uploads = countUploads(page);
      const input = page.locator('input[type="file"]').first();

      await input.setInputFiles(HEIC);
      await expect(page.getByText(/not a JPG, PNG or WebP photo/).first()).toBeVisible();

      await input.setInputFiles(OVERSIZED);
      await expect(page.getByText(/the limit is 10 MB/).first()).toBeVisible();

      expect(uploads).toEqual([]);
    });
  });
}

test.describe('/admin/campaigns/new', () => {
  test('names the landscape size for the cover and gallery, and MP4 or WebM for the video', async ({
    page,
  }) => {
    await open(page, '/admin/campaigns/new');

    await expect(page.getByText('1920 × 1080 px, landscape (16:9)').first()).toBeVisible();
    await expect(page.getByText('MP4 (H.264) or WebM')).toBeVisible();
    await expect(page.getByText('100 MB')).toBeVisible();
    await expect(page.getByText('1920 × 1080 px (16:9), under 2 minutes')).toBeVisible();
  });

  test('refuses a MOV before sending it, then uploads a real MP4', async ({ page }) => {
    await open(page, '/admin/campaigns/new');
    const video = page.locator('input[type="file"][accept*="video"]');
    expect(await video.getAttribute('accept')).not.toMatch(/quicktime|ogg/);

    const uploads = countUploads(page);
    await video.setInputFiles(MOV);
    await expect(page.getByText(/This video is not MP4 or WebM/)).toBeVisible();
    expect(uploads).toEqual([]);

    await video.setInputFiles(MP4);
    await expect(page.getByText('Video attached')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/This video is not MP4 or WebM/)).toHaveCount(0);
  });

  test('refuses a photo over 10 MB in the gallery, sending nothing', async ({ page }) => {
    await open(page, '/admin/campaigns/new');
    const uploads = countUploads(page);
    const images = page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');
    expect(await images.count()).toBeGreaterThanOrEqual(1);

    for (let i = 0; i < (await images.count()); i += 1) {
      await images.nth(i).setInputFiles(OVERSIZED);
    }
    await expect(page.getByText(/the limit is 10 MB/).first()).toBeVisible();
    expect(uploads).toEqual([]);
  });
});

test.describe('/admin/media', () => {
  const openUpload = async (page: Page) => {
    await open(page, '/admin/media');
    await page
      .getByRole('button', { name: /upload an image/i })
      .first()
      .click();
    return page.getByRole('dialog');
  };

  test('names the formats, the limit and the best size in the upload dialog', async ({ page }) => {
    const dialog = await openUpload(page);
    await expect(dialog.getByText('JPG, PNG or WebP')).toBeVisible();
    await expect(dialog.getByText('1920 × 1080 px, landscape (16:9)')).toBeVisible();
  });

  test('says why a dropped GIF is refused, instead of ignoring it', async ({ page }) => {
    const dialog = await openUpload(page);
    const dropzone = dialog.getByText(/click to browse or drag and drop/i);

    const transfer = await page.evaluateHandle(() => {
      const data = new DataTransfer();
      data.items.add(new File(['GIF89a'], 'dance.gif', { type: 'image/gif' }));
      return data;
    });
    await dropzone.dispatchEvent('drop', { dataTransfer: transfer });

    await expect(dialog.getByRole('alert')).toContainText(/not a JPG, PNG or WebP photo/);
  });

  test('refuses an empty file and shows no preview', async ({ page }) => {
    const dialog = await openUpload(page);
    await dialog
      .locator('input[type="file"]')
      .setInputFiles({ name: 'blank.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(0) });

    await expect(dialog.getByRole('alert')).toContainText(/empty/);
    await expect(dialog.getByAltText('Upload preview')).toHaveCount(0);
  });

  test('accepts a real PNG into the form: a preview, and no message', async ({ page }) => {
    const dialog = await openUpload(page);
    await dialog.locator('input[type="file"]').setInputFiles({
      name: 'school.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        '89504e470d0a1a0a0000000d4948445200000001000000010806000000' +
          '1f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082',
        'hex',
      ),
    });

    await expect(dialog.getByAltText('Upload preview')).toBeVisible();
    await expect(dialog.getByRole('alert')).toHaveCount(0);
  });
});
