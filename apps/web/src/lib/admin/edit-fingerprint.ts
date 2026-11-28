/**
 * Edit fingerprints: how an admin form shows that it is saving over what it
 * was opened with.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * TWO PEOPLE EDITING THE SAME THING (owner, 2026-11-28).
 *
 * An admin form sends every field when it saves. So a form opened earlier and
 * saved later used to put its older values back over a colleague's newer save
 * without a word. Now the page gives the form a fingerprint of exactly the
 * values it shows: an opaque code from the API, not the values. The save
 * sends it back. The API recomputes it inside the save and, if anything
 * changed since the form was opened, refuses with `STALE_EDIT` and writes
 * nothing. Refuse only: there is no "save mine anyway".
 *
 * Three forms carry one so far:
 * - Settings: one fingerprint per setting, together in one hidden JSON field.
 *   Settings counts as one page, because the form sends every section.
 * - The donor correction form.
 * - The campaign edit form.
 *
 * A pure module, NOT `'use server'`: a server-action module may export only
 * async functions, and the client forms need these words and checks too.
 * ══════════════════════════════════════════════════════════════════════════
 */

/** What the API issues: 43 characters of base64url. Opaque: only its shape is checked here. */
export const FINGERPRINT_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/**
 * The organisation settings, as the API names them (`GET /admin/settings`).
 * The Settings form's fingerprint map may name only these.
 */
export const SETTING_KEYS = [
  'organization_name',
  'registration_details',
  'donation_minimum_paise',
  'fcra_enabled',
  'organization_contact',
  'organization_social',
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

/** One fingerprint per setting, as the Settings form holds them. */
export type SettingsFingerprints = Partial<Record<SettingKey, string>>;

/**
 * The second line of a refusal, under the refusal's own sentence and in the
 * same banner. The owner's words (2026-11-28). Words only, with no "Reload"
 * button: a button would throw away what was typed.
 */
export const STALE_EDIT_HINT =
  'Your changes were not saved and are still in the form. Copy anything you want to keep, then reload the page to see the latest version.';

/**
 * A form that carries no fingerprint, or a garbled one: a page opened before
 * this check existed, or altered. It is refused before the API is asked.
 * Short on purpose: the banner shows STALE_EDIT_HINT under it, which already
 * says the changes were kept and to reload (2026-11-28 — the longer sentence
 * said "reload … to see the latest version" twice).
 */
export const OUT_OF_DATE_MESSAGE = 'This page is out of date.';

export function isFingerprint(value: unknown): value is string {
  return typeof value === 'string' && FINGERPRINT_PATTERN.test(value);
}

function isSettingKey(key: string): key is SettingKey {
  return (SETTING_KEYS as readonly string[]).includes(key);
}

/** One record's fingerprint, from its hidden field. Null when it is missing or not fingerprint-shaped. */
export function formFingerprint(form: FormData, name = 'expectedFingerprint'): string | null {
  const value = form.get(name);
  return isFingerprint(value) ? value : null;
}

/**
 * A settings fingerprint map, `{ organization_name: '<fingerprint>', … }`, or
 * null.
 *
 * Refused whole unless it is a plain object with at least one entry, only
 * setting keys, and a fingerprint-shaped value for each. Anything else was not
 * rendered from the API's answer. It reads both the API's map and the parsed
 * hidden field.
 */
export function settingsFingerprintMap(value: unknown): SettingsFingerprints | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (entries.length === 0) return null;

  const map: SettingsFingerprints = {};
  for (const [key, fingerprint] of entries) {
    if (!isSettingKey(key) || !isFingerprint(fingerprint)) return null;
    map[key] = fingerprint;
  }
  return map;
}

function parseSettingsFingerprints(json: string): SettingsFingerprints | null {
  try {
    return settingsFingerprintMap(JSON.parse(json));
  } catch {
    return null;
  }
}

/** The Settings form's hidden `settingsFingerprints` field (the JSON of a settings map), or null. */
export function formSettingsFingerprints(form: FormData): SettingsFingerprints | null {
  const raw = form.get('settingsFingerprints');
  return typeof raw === 'string' ? parseSettingsFingerprints(raw) : null;
}

/**
 * Whether a save's returned `fingerprint` may replace the one a form holds:
 * one record's fingerprint, or the JSON of a settings map.
 */
export function isEditFingerprint(value: unknown): value is string {
  return (
    isFingerprint(value) || (typeof value === 'string' && parseSettingsFingerprints(value) !== null)
  );
}
