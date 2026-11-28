import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActionState } from '@/lib/admin/actions';
import type { AdminSettings } from '@/lib/admin/api';
import { SETTING_KEYS, STALE_EDIT_HINT } from '@/lib/admin/edit-fingerprint';
import { markInteractedForTests } from '@/lib/ui/reveal-result';

/*
  The Settings form when someone else saved first (owner, 2026-11-28).
  Settings counts as one page: the form sends every section, so it carries
  every setting's fingerprint in one hidden field. The PAN, 80G and 12A numbers
  print on receipts, which is why an older page must never quietly win.
*/

const { updateSettings, refresh } = vi.hoisted(() => ({
  updateSettings: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock('@/lib/admin/actions', () => ({ updateSettings }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

import { SettingsForm } from '../settings-form';

/** A fingerprint-shaped value: 43 characters of base64url. */
const fp = (seed: string) => seed.padEnd(43, 'A');
const map = (prefix: string) =>
  Object.fromEntries(SETTING_KEYS.map((key) => [key, fp(`${prefix}-${key}`)])) as Record<
    (typeof SETTING_KEYS)[number],
    string
  >;
const OPENED = map('opened');
const SAVED = map('saved');
const NEWER = map('newer');

const SETTINGS: AdminSettings = {
  organization_name: 'Sailent Foundation',
  registration_details: {
    registrationNumber: 'REG-1',
    pan: 'AAATS1234F',
    section12A: null,
    section80G: 'AAATS1234FF20221',
    section80GValidFromAY: '2022-23',
    section80GValidUntilAY: '2026-27',
  },
  donation_minimum_paise: 1000,
  fcra_enabled: false,
  organization_contact: {
    email: 'hello@example.org',
    pressEmail: null,
    phone: '+91 20 4000 1234',
    officeHours: null,
    address: {
      line1: null,
      line2: null,
      city: 'Pune',
      state: null,
      postalCode: null,
      country: null,
    },
  },
  organization_social: [],
  editFingerprints: OPENED,
};

const SETTINGS_SENTENCE =
  'These settings have been saved since you opened them, by someone else or in another tab.';

/** Saves still running; each is settled after its test (React entangles transitions). */
const running = new Set<(state: ActionState) => void>();
const sent: FormData[] = [];
const waiting: ((state: ActionState) => void)[] = [];

beforeEach(() => {
  markInteractedForTests();
  refresh.mockClear();
  sent.length = 0;
  waiting.length = 0;
  updateSettings.mockReset();
  updateSettings.mockImplementation(
    (_prev: ActionState, data: FormData) =>
      new Promise<ActionState>((resolve) => {
        sent.push(data);
        waiting.push(resolve);
        running.add(resolve);
      }),
  );
});

afterEach(async () => {
  await act(async () => {
    for (const settle of running) settle({});
  });
  running.clear();
});

async function finish(state: ActionState) {
  const settle = waiting.shift();
  expect(settle, 'a save to settle').toBeDefined();
  running.delete(settle!);
  await act(async () => {
    settle!(state);
  });
}

const input = (label: string | RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const hiddenFingerprints = () =>
  document.querySelector<HTMLInputElement>('input[name="settingsFingerprints"]')!.value;
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save settings' }));

describe('SettingsForm: a save from an older page', () => {
  it('carries every setting’s fingerprint, as the page was opened, not a newer render’s', () => {
    const { rerender } = render(<SettingsForm settings={SETTINGS} />);
    expect(hiddenFingerprints()).toBe(JSON.stringify(OPENED));

    rerender(<SettingsForm settings={{ ...SETTINGS, editFingerprints: NEWER }} />);
    expect(hiddenFingerprints()).toBe(JSON.stringify(OPENED));

    save();
    expect(sent[0]!.get('settingsFingerprints')).toBe(JSON.stringify(OPENED));
  });

  it('is refused and keeps what was typed, with the hint, and does not refresh', async () => {
    render(<SettingsForm settings={SETTINGS} />);

    fireEvent.change(input(/Organisation name/), { target: { value: 'Sailent Trust' } });
    fireEvent.change(input(/^PAN/), { target: { value: 'AAATS9999Z' } });
    fireEvent.change(input('Section 80G registration'), { target: { value: 'NEW80G' } });
    fireEvent.change(input(/Reason for this change/), { target: { value: 'New 80G order' } });
    save();
    await finish({ error: SETTINGS_SENTENCE, stale: true });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(SETTINGS_SENTENCE);
    expect(alert).toHaveTextContent(STALE_EDIT_HINT);
    expect(document.activeElement).toBe(alert);

    expect(input(/Organisation name/)).toHaveValue('Sailent Trust');
    expect(input(/^PAN/)).toHaveValue('AAATS9999Z');
    expect(input('Section 80G registration')).toHaveValue('NEW80G');
    expect(input(/Reason for this change/)).toHaveValue('New 80G order');
    expect(hiddenFingerprints()).toBe(JSON.stringify(OPENED));
    expect(refresh).not.toHaveBeenCalled();
  });

  it('after a success, empties the reason and carries what that save wrote', async () => {
    render(<SettingsForm settings={SETTINGS} />);

    fireEvent.change(input(/Reason for this change/), { target: { value: 'New 80G order' } });
    save();
    await finish({ ok: true, fingerprint: JSON.stringify(SAVED) });

    expect(input(/Reason for this change/)).toHaveValue('');
    expect(hiddenFingerprints()).toBe(JSON.stringify(SAVED));
    expect(refresh).toHaveBeenCalled();
  });

  it('sends nothing usable when the API gave the page no fingerprints', () => {
    // An API older than the check: the action then refuses the save as out of date.
    const { editFingerprints: _none, ...older } = SETTINGS;
    render(<SettingsForm settings={older as AdminSettings} />);
    expect(hiddenFingerprints()).toBe('');
  });
});
