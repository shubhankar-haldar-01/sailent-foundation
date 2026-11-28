// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  Two people editing the same thing (owner, 2026-11-28): the older save is
  refused, not applied over the newer one.

  The Settings form, the donor correction form and the campaign edit form each
  send back the fingerprint the page was opened with. These pin what the three
  server actions do with it:
  - a page without one, or with a garbled one, is refused BEFORE the API is
    asked;
  - the API's STALE_EDIT refusal becomes a stale state the form can show, with
    nothing revalidated;
  - a success hands back the fingerprint from THIS save's own response;
  - the donor's response, which holds the decrypted PAN, never reaches the
    browser.
*/

const { revalidatePath, updateTag } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  updateTag: vi.fn(),
}));
vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath, updateTag }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import {
  correctDonor,
  createCampaign,
  updateCampaign,
  updateSettings,
  type ActionState,
} from '../actions';
import { OUT_OF_DATE_MESSAGE, SETTING_KEYS } from '../edit-fingerprint';

const fetchMock = vi.fn();

/** A fingerprint-shaped value: 43 characters of base64url. */
const fp = (seed: string) => seed.padEnd(43, 'A');

const OPENED = fp('opened');
const WRITTEN = fp('written');
const PAN = 'ABCDE1234F';

/** One fingerprint per setting, as GET /admin/settings gives them. */
const OPENED_SETTINGS = Object.fromEntries(SETTING_KEYS.map((key) => [key, fp(`open-${key}`)]));
const WRITTEN_SETTINGS = Object.fromEntries(SETTING_KEYS.map((key) => [key, fp(`saved-${key}`)]));
/** Every setting the form writes: all but fcra_enabled. */
const FORM_KEYS = SETTING_KEYS.filter((key) => key !== 'fcra_enabled');

const STALE_SENTENCES = {
  settings:
    'These settings have been saved since you opened them, by someone else or in another tab.',
  donor:
    'This donor’s record has changed since you opened it, by a colleague, in another tab or by the donor.',
  campaign: 'This campaign has been saved since you opened it, by someone else or in another tab.',
};

function ok(data: unknown) {
  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function refused(status: number, code: string, message: string, details?: unknown[]) {
  return new Response(
    JSON.stringify({ success: false, error: { code, message, details, requestId: 'req-1' } }),
    { status, headers: { 'content-type': 'application/json' } },
  );
}

function formWith(fields: Record<string, string>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return form;
}

/** What the Settings form submits, with the map it was opened with. */
function settingsForm(fingerprints: string | null = JSON.stringify(OPENED_SETTINGS)) {
  return formWith({
    ...(fingerprints === null ? {} : { settingsFingerprints: fingerprints }),
    organization_name: 'Sailent Foundation',
    contactEmail: 'hello@example.org',
    phone: '+91 20 4000 1234',
    pan: 'aaaaa9999a',
    section80G: 'AAATS1234FF20221',
    donation_minimum_paise: '1000',
    reason: 'New 80G approval',
  });
}

/** What the donor correction form submits. */
function donorForm(fingerprint: string | null = OPENED, extra: Record<string, string> = {}) {
  return formWith({
    donorId: 'donor-1',
    ...(fingerprint === null ? {} : { expectedFingerprint: fingerprint }),
    firstName: 'Aarav',
    lastName: 'Sharma',
    email: 'aarav@example.com',
    taxIdType: 'pan',
    taxIdNumber: PAN,
    city: 'Pune',
    state: 'Maharashtra',
    reason: 'Donor called to correct their city',
    ...extra,
  });
}

/** What the campaign edit form submits. */
function campaignForm(fingerprint: string | null = OPENED, extra: Record<string, string> = {}) {
  return formWith({
    id: 'campaign-1',
    ...(fingerprint === null ? {} : { expectedFingerprint: fingerprint }),
    title: 'School kits for Jharkhand',
    programId: 'program-1',
    description: 'A longer story.',
    ...extra,
  });
}

/** The JSON body of the one API write the action made. */
function sentBody(): Record<string, unknown> {
  const writes = fetchMock.mock.calls.filter(([, init]) => init?.method && init.method !== 'GET');
  expect(writes).toHaveLength(1);
  return JSON.parse(String(writes[0]![1].body)) as Record<string, unknown>;
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  revalidatePath.mockClear();
  updateTag.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('each save sends the fingerprint it was opened with', () => {
  it('Settings: the fingerprints of exactly the settings it writes', async () => {
    fetchMock.mockResolvedValue(ok({ editFingerprints: WRITTEN_SETTINGS }));
    await updateSettings({}, settingsForm());

    const { expectedFingerprints } = sentBody();
    expect(expectedFingerprints).toEqual(
      Object.fromEntries(FORM_KEYS.map((key) => [key, OPENED_SETTINGS[key]])),
    );
    // The form does not write fcra_enabled, so it does not vouch for it either.
    expect(expectedFingerprints).not.toHaveProperty('fcra_enabled');
    // Everything else is sent as before.
    expect(sentBody()).toMatchObject({
      organization_name: 'Sailent Foundation',
      donation_minimum_paise: 1000,
      registration_details: { pan: 'AAAAA9999A' },
    });
  });

  it('the donor correction form', async () => {
    fetchMock.mockResolvedValue(ok({ id: 'donor-1', editFingerprint: WRITTEN }));
    await correctDonor({}, donorForm());

    expect(sentBody()).toMatchObject({ expectedFingerprint: OPENED, city: 'Pune' });
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/admin\/donors\/donor-1$/);
  });

  it('the campaign edit form', async () => {
    fetchMock.mockResolvedValue(ok({ id: 'campaign-1', editFingerprint: WRITTEN }));
    await updateCampaign({}, campaignForm());

    expect(sentBody()).toMatchObject({
      expectedFingerprint: OPENED,
      title: 'School kits for Jharkhand',
    });
    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/admin\/campaigns\/campaign-1$/);
  });
});

/*
  Fields that left the campaign form on 2026-11-29: "What will your support
  provide?" (owner: "remove this section"), "URL" and "Short description"
  ("remove this from admin side i dont want this"). The campaign fingerprint
  covers none of them, so neither save may send them, not even from a page
  opened before the change that still has the fields: that save would replace
  the stored values (or rename the campaign back) with nothing to check it
  against.
*/
describe('neither campaign save sends a field the form no longer has', () => {
  const OLD_PAGE = {
    supportProvides: 'Typed in the old box.',
    slug: 'renamed-by-an-old-page',
    shortDescription: 'Typed in the old field.',
  };
  const GONE = ['supportProvides', 'slug', 'shortDescription'];

  it('the edit form', async () => {
    fetchMock.mockResolvedValue(ok({ id: 'campaign-1', editFingerprint: WRITTEN }));
    await updateCampaign({}, campaignForm(OPENED, OLD_PAGE));

    expect(sentBody()).toMatchObject({ description: 'A longer story.' });
    for (const field of GONE) expect(sentBody()).not.toHaveProperty(field);
  });

  it('the new-campaign form', async () => {
    fetchMock.mockResolvedValue(ok({ id: 'campaign-2' }));
    await createCampaign({}, campaignForm(null, OLD_PAGE));

    expect(String(fetchMock.mock.calls[0]![0])).toMatch(/\/admin\/campaigns$/);
    expect(sentBody()).toMatchObject({ description: 'A longer story.' });
    for (const field of GONE) expect(sentBody()).not.toHaveProperty(field);
  });

  it('refreshes the campaign’s own page by the URL the API answers with', async () => {
    fetchMock.mockResolvedValue(
      ok({ id: 'campaign-1', slug: 'school-kits-jharkhand', editFingerprint: WRITTEN }),
    );
    await updateCampaign({}, campaignForm(OPENED, OLD_PAGE));

    const tags = updateTag.mock.calls.map(([tag]) => tag);
    expect(tags).toContain('campaign-school-kits-jharkhand');
    expect(tags).not.toContain('campaign-renamed-by-an-old-page');
  });
});

describe('a success hands back what THIS save wrote', () => {
  it('Settings: the JSON of the map in the save’s own response', async () => {
    fetchMock.mockResolvedValue(
      ok({ organization_name: 'Sailent Foundation', editFingerprints: WRITTEN_SETTINGS }),
    );

    const state = await updateSettings({}, settingsForm());

    expect(state).toEqual({ ok: true, fingerprint: JSON.stringify(WRITTEN_SETTINGS) });
    expect(updateTag).toHaveBeenCalledWith('settings');
  });

  it('the campaign: the response’s fingerprint', async () => {
    fetchMock.mockResolvedValue(ok({ id: 'campaign-1', editFingerprint: WRITTEN }));

    expect(await updateCampaign({}, campaignForm())).toEqual({ ok: true, fingerprint: WRITTEN });
    expect(revalidatePath).toHaveBeenCalledWith('/admin/campaigns/campaign-1/edit');
  });

  it('the donor: only ok and the fingerprint, never the record (it holds the decrypted PAN)', async () => {
    fetchMock.mockResolvedValue(
      ok({
        id: 'donor-1',
        firstName: 'Aarav',
        email: 'aarav@example.com',
        taxIdType: 'pan',
        taxIdNumber: PAN,
        addressLine1: '12 Station Road',
        editFingerprint: WRITTEN,
      }),
    );

    const state = await correctDonor({}, donorForm());

    expect(state).toEqual({ ok: true, fingerprint: WRITTEN });
    expect(Object.keys(state).sort()).toEqual(['fingerprint', 'ok']);
    expect(JSON.stringify(state)).not.toContain(PAN);
    expect(JSON.stringify(state)).not.toContain('aarav@example.com');
  });

  it.each([
    ['missing', {}],
    ['garbled', { editFingerprint: 'not-a-fingerprint' }],
    ['not a string', { editFingerprint: 42 }],
  ])(
    'a response whose fingerprint is %s returns none, so the form keeps its own',
    async (_l, extra) => {
      fetchMock.mockResolvedValue(ok({ id: 'x', ...extra }));
      expect(await updateCampaign({}, campaignForm())).toEqual({ ok: true });

      fetchMock.mockResolvedValue(ok({ id: 'x', taxIdNumber: PAN, ...extra }));
      expect(await correctDonor({}, donorForm())).toEqual({ ok: true });
    },
  );

  it.each([
    ['missing', undefined],
    ['empty', {}],
    ['garbled', { ...WRITTEN_SETTINGS, organization_name: 'abc' }],
  ])('Settings: a response whose map is %s returns none', async (_l, editFingerprints) => {
    fetchMock.mockResolvedValue(ok({ editFingerprints }));
    expect(await updateSettings({}, settingsForm())).toEqual({ ok: true });
  });

  it('Settings: a response naming only what it rewrote keeps the sent fingerprint for the rest', async () => {
    // The API checked every sent fingerprint inside this save, so a setting it
    // did not rewrite still has the one the page sent. Without this, the next
    // save from the same page would be refused after the person's own save.
    const rewritten = fp('rewritten-name');
    fetchMock.mockResolvedValue(ok({ editFingerprints: { organization_name: rewritten } }));

    const state = await updateSettings({}, settingsForm());

    expect(state.ok).toBe(true);
    expect(JSON.parse(state.fingerprint!)).toEqual({
      ...Object.fromEntries(FORM_KEYS.map((key) => [key, OPENED_SETTINGS[key]])),
      organization_name: rewritten,
    });
    // fcra_enabled is not written by the form, so it is not vouched for either.
    expect(JSON.parse(state.fingerprint!)).not.toHaveProperty('fcra_enabled');
  });
});

describe('the API’s STALE_EDIT refusal', () => {
  const cases = [
    ['Settings', () => updateSettings({}, settingsForm()), STALE_SENTENCES.settings],
    ['the donor correction', () => correctDonor({}, donorForm()), STALE_SENTENCES.donor],
    ['the campaign edit', () => updateCampaign({}, campaignForm()), STALE_SENTENCES.campaign],
  ] as const;

  it.each(cases)(
    '%s: becomes a stale state with the API’s sentence, and nothing is revalidated',
    async (_label, save, sentence) => {
      fetchMock.mockResolvedValue(refused(409, 'STALE_EDIT', sentence));

      const state: ActionState = await save();

      // Exactly this: no field errors (there is nothing in a field to fix), not ok.
      expect(state).toEqual({ error: sentence, stale: true });
      expect(revalidatePath).not.toHaveBeenCalled();
      expect(updateTag).not.toHaveBeenCalled();
    },
  );

  it('a plain CONFLICT is still a field error, not stale (the PAN belongs to another donor)', async () => {
    fetchMock.mockResolvedValue(
      refused(409, 'CONFLICT', 'That PAN is already on another donor’s record.', [
        { field: 'taxIdNumber', message: 'That PAN is already on another donor’s record.' },
      ]),
    );

    const state = await correctDonor({}, donorForm());

    expect(state.stale).toBeUndefined();
    expect(state.fieldErrors).toEqual({
      taxIdNumber: 'That PAN is already on another donor’s record.',
    });
  });
});

describe('a page without a usable fingerprint is refused before the API is asked', () => {
  const OUT_OF_DATE = { error: OUT_OF_DATE_MESSAGE, stale: true };

  it.each([
    ['missing', null],
    ['empty', ''],
    ['garbled', 'abc'],
    ['one character short', OPENED.slice(1)],
    ['standard base64', `${OPENED.slice(1)}+`],
  ])('the donor and campaign forms: %s', async (_label, fingerprint) => {
    expect(await correctDonor({}, donorForm(fingerprint))).toEqual(OUT_OF_DATE);
    expect(await updateCampaign({}, campaignForm(fingerprint))).toEqual(OUT_OF_DATE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['missing', null],
    ['empty', ''],
    ['not JSON', '{organization_name'],
    ['an array', JSON.stringify(Object.values(OPENED_SETTINGS))],
    ['carrying an unknown key', JSON.stringify({ ...OPENED_SETTINGS, motto: fp('m') })],
    ['carrying a bad value', JSON.stringify({ ...OPENED_SETTINGS, organization_social: 'x' })],
    [
      'short of a setting the form writes',
      JSON.stringify({ ...OPENED_SETTINGS, registration_details: undefined }),
    ],
  ])('Settings: %s', async (_label, fingerprints) => {
    expect(await updateSettings({}, settingsForm(fingerprints))).toEqual(OUT_OF_DATE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is checked first: before the form’s own field checks', async () => {
    expect(await correctDonor({}, donorForm(null, { taxIdNumber: 'ABC' }))).toEqual(OUT_OF_DATE);
    expect(await updateCampaign({}, campaignForm(null, { title: '' }))).toEqual(OUT_OF_DATE);
    expect(
      await updateSettings({}, formWith({ donation_minimum_paise: '-1', organization_name: 'x' })),
    ).toEqual(OUT_OF_DATE);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns a new state each time, so a repeated refusal is shown again', async () => {
    const first = await correctDonor({}, donorForm(null));
    const second = await correctDonor(first, donorForm(null));
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
  });
});
