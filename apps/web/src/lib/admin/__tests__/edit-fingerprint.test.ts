// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  FINGERPRINT_PATTERN,
  OUT_OF_DATE_MESSAGE,
  SETTING_KEYS,
  STALE_EDIT_HINT,
  formFingerprint,
  formSettingsFingerprints,
  isEditFingerprint,
  settingsFingerprintMap,
} from '../edit-fingerprint';

/*
  The shapes a form's fingerprint may take (owner, 2026-11-28: two people
  editing the same thing). A fingerprint is opaque: only its shape is checked,
  and anything else is refused whole, so a page that was not rendered from the
  API's answer cannot save unchecked.
*/

/** A fingerprint-shaped value: 43 characters of base64url. */
const fp = (seed: string) => seed.padEnd(43, 'A');

function formWith(fields: Record<string, string | Blob>): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return form;
}

describe('the fingerprint shape', () => {
  it.each([fp('abc'), fp('Z09-_'), 'a'.repeat(43), '-'.repeat(43), '_'.repeat(43)])(
    'accepts 43 characters of base64url (%s)',
    (value) => {
      expect(FINGERPRINT_PATTERN.test(value)).toBe(true);
      expect(formFingerprint(formWith({ expectedFingerprint: value }))).toBe(value);
    },
  );

  it.each([
    ['empty', ''],
    ['42 characters', 'a'.repeat(42)],
    ['44 characters', 'a'.repeat(44)],
    ['standard base64 "+"', `${'a'.repeat(42)}+`],
    ['standard base64 "/"', `${'a'.repeat(42)}/`],
    ['padding', `${'a'.repeat(42)}=`],
    ['a space', ` ${'a'.repeat(42)}`],
    ['a trailing newline', `${'a'.repeat(43)}\n`],
    ['the word undefined', 'undefined'],
  ])('refuses %s', (_label, value) => {
    expect(formFingerprint(formWith({ expectedFingerprint: value }))).toBeNull();
  });

  it('reads expectedFingerprint unless told another field', () => {
    const form = formWith({ expectedFingerprint: fp('one'), other: fp('two') });
    expect(formFingerprint(form)).toBe(fp('one'));
    expect(formFingerprint(form, 'other')).toBe(fp('two'));
  });

  it('refuses a missing field and a file in its place', () => {
    expect(formFingerprint(formWith({}))).toBeNull();
    expect(formFingerprint(formWith({ expectedFingerprint: new Blob([fp('file')]) }))).toBeNull();
  });
});

describe('the Settings map (one hidden field for the whole page)', () => {
  const ALL = Object.fromEntries(SETTING_KEYS.map((key, i) => [key, fp(`k${i}`)]));

  function settingsForm(raw: string) {
    return formSettingsFingerprints(formWith({ settingsFingerprints: raw }));
  }

  it('accepts every setting, and any subset of them', () => {
    expect(settingsForm(JSON.stringify(ALL))).toEqual(ALL);
    expect(settingsForm(JSON.stringify({ organization_name: fp('n') }))).toEqual({
      organization_name: fp('n'),
    });
  });

  it.each([
    ['a missing field', null],
    ['an empty field', ''],
    ['text that is not JSON', '{organization_name:'],
    ['an array', JSON.stringify([fp('a')])],
    ['an array of pairs', JSON.stringify(Object.entries(ALL))],
    ['JSON null', 'null'],
    ['a JSON string', JSON.stringify(fp('a'))],
    ['a JSON number', '42'],
    ['an empty object', '{}'],
    ['an unknown key', JSON.stringify({ ...ALL, organization_motto: fp('m') })],
    // Written as raw JSON: in an object literal a string `__proto__` is dropped.
    ['a "__proto__" key', JSON.stringify(ALL).replace(/}$/, `,"__proto__":"${fp('p')}"}`)],
    ['a value that is not fingerprint-shaped', JSON.stringify({ ...ALL, fcra_enabled: 'abc' })],
    ['a number value', JSON.stringify({ ...ALL, donation_minimum_paise: 1000 })],
    ['a null value', JSON.stringify({ ...ALL, organization_social: null })],
    ['a nested object value', JSON.stringify({ ...ALL, organization_contact: { v: fp('c') } })],
  ])('refuses %s', (_label, raw) => {
    const form = raw === null ? formWith({}) : formWith({ settingsFingerprints: raw });
    expect(formSettingsFingerprints(form)).toBeNull();
  });

  it('reads the API’s own map the same way', () => {
    expect(settingsFingerprintMap(ALL)).toEqual(ALL);
    expect(settingsFingerprintMap(undefined)).toBeNull();
    expect(settingsFingerprintMap(JSON.stringify(ALL))).toBeNull();
    expect(settingsFingerprintMap({ ...ALL, extra: fp('x') })).toBeNull();
  });
});

describe('what a save may hand back to the form', () => {
  it('is one fingerprint, or the JSON of a settings map', () => {
    expect(isEditFingerprint(fp('saved'))).toBe(true);
    expect(isEditFingerprint(JSON.stringify({ organization_name: fp('n') }))).toBe(true);
  });

  it.each([undefined, null, '', 'undefined', 'null', '{}', '[]', fp('x').slice(1), 42])(
    'is never %s',
    (value) => {
      expect(isEditFingerprint(value)).toBe(false);
    },
  );
});

describe('the words (the owner’s, 2026-11-28)', () => {
  it('tells the person what happened to their changes and what to do', () => {
    expect(STALE_EDIT_HINT).toBe(
      'Your changes were not saved and are still in the form. Copy anything you want to keep, then reload the page to see the latest version.',
    );
    expect(OUT_OF_DATE_MESSAGE).toBe('This page is out of date.');
  });
});
