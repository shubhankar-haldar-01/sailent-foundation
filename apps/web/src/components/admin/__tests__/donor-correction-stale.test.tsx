import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { Toaster, resetToastsForTests } from '@sailent/ui';

import type { ActionState } from '@/lib/admin/actions';
import { STALE_EDIT_HINT } from '@/lib/admin/edit-fingerprint';
import { STATE_CITIES } from '@/lib/india-locations';
import { markInteractedForTests } from '@/lib/ui/reveal-result';

/*
  The donor correction form when someone else changed the record first (owner,
  2026-11-28): a colleague, another tab, or the donor themselves.

  The save is refused, and every value typed stays: the uncontrolled name,
  email, address and reason, and the controlled PAN, state and city. The form's
  own banner adds the hint. Kept apart from donor-correction-form.test.tsx,
  whose PAN tests use the real action.

  After a success the state and city stay as saved: a form reset must not put
  the opened ones back, or the next save would undo this one under the fresh
  fingerprint.
*/

const { correctDonor } = vi.hoisted(() => ({ correctDonor: vi.fn() }));
vi.mock('@/lib/admin/actions', () => ({ correctDonor }));

import { DonorCorrectionForm } from '../donor-correction-form';

/** A fingerprint-shaped value: 43 characters of base64url. */
const fp = (seed: string) => seed.padEnd(43, 'A');
const OPENED = fp('opened');
const SAVED = fp('saved');
const NEWER = fp('newer');

const DONOR = {
  id: '123e4567-e89b-12d3-a456-426614174000',
  firstName: 'Aarav',
  lastName: 'Sharma',
  email: 'aarav@example.com',
  taxIdType: 'pan',
  taxIdNumber: null,
  addressLine1: '123 Main Road',
  city: 'Mumbai',
  state: 'Maharashtra',
  postalCode: '400001',
  editFingerprint: OPENED,
};

const DONOR_SENTENCE =
  'This donor’s record has changed since you opened it, by a colleague, in another tab or by the donor.';

/** Saves still running; each is settled after its test (React entangles transitions). */
const running = new Set<(state: ActionState) => void>();
const sent: FormData[] = [];
const waiting: ((state: ActionState) => void)[] = [];

beforeAll(() => {
  // jsdom lacks the pointer-capture and scrolling calls Radix Select makes.
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

beforeEach(() => {
  markInteractedForTests();
  resetToastsForTests();
  sent.length = 0;
  waiting.length = 0;
  correctDonor.mockReset();
  correctDonor.mockImplementation(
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
const hiddenFingerprint = () =>
  document.querySelector<HTMLInputElement>('input[name="expectedFingerprint"]')!.value;

async function chooseState(name: string) {
  await choose('State', name);
}

async function choose(label: string, name: string) {
  fireEvent.keyDown(screen.getByRole('combobox', { name: label }), { key: 'ArrowDown' });
  fireEvent.click(screen.getByRole('option', { name }));
  // Radix hands focus back to the trigger on a timer once the list closes. In
  // a browser that is long before anyone presses Save; let it run here too.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('DonorCorrectionForm: a correction over a newer change', () => {
  it('sends the fingerprint the record was opened with, not a newer render’s', () => {
    const { rerender } = render(<DonorCorrectionForm donor={DONOR} />);
    expect(hiddenFingerprint()).toBe(OPENED);

    rerender(<DonorCorrectionForm donor={{ ...DONOR, editFingerprint: NEWER }} />);
    expect(hiddenFingerprint()).toBe(OPENED);
  });

  it('is refused and keeps everything typed, controlled fields too, with the hint', async () => {
    render(
      <>
        <Toaster />
        <DonorCorrectionForm donor={DONOR} />
      </>,
    );

    fireEvent.change(input('First name'), { target: { value: 'Aarav K' } });
    fireEvent.change(input('Email'), { target: { value: 'aarav.k@example.com' } });
    fireEvent.change(input(/PAN/), { target: { value: 'abcde1234f' } });
    fireEvent.change(input('Address'), { target: { value: '7 Lake View' } });
    await chooseState('Karnataka');
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }));
    fireEvent.change(input('City'), { target: { value: 'Sirsi' } });
    fireEvent.change(input('PIN code'), { target: { value: '581401' } });
    fireEvent.change(input(/Reason/), { target: { value: 'Donor called with a new address' } });

    fireEvent.click(screen.getByRole('button', { name: 'Save correction' }));

    // While it runs, the button says so (useFormStatus, from a submit started in onSubmit).
    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
    expect(correctDonor).toHaveBeenCalledTimes(1);
    expect(Object.fromEntries(sent[0]!)).toMatchObject({
      expectedFingerprint: OPENED,
      firstName: 'Aarav K',
      taxIdNumber: 'ABCDE1234F',
      state: 'Karnataka',
      city: 'Sirsi',
    });

    await finish({ error: DONOR_SENTENCE, stale: true });

    // One banner: the API's sentence in bold, then the hint as a regular line.
    const alert = screen.getByRole('alert');
    const [message, hint, ...rest] = Array.from(alert.querySelectorAll('p'));
    expect(rest).toHaveLength(0);
    expect(message).toHaveTextContent(DONOR_SENTENCE);
    expect(message).toHaveClass('font-semibold');
    expect(hint).toHaveTextContent(STALE_EDIT_HINT);
    expect(hint).not.toHaveClass('font-semibold');
    expect(document.activeElement).toBe(alert);
    // Words only: no Reload button, and no toast.
    expect(within(alert).queryByRole('button')).toBeNull();
    expect(screen.queryByText('Record corrected')).toBeNull();
    expect(screen.getAllByRole('alert')).toHaveLength(1);

    expect(input('First name')).toHaveValue('Aarav K');
    expect(input('Last name')).toHaveValue('Sharma');
    expect(input('Email')).toHaveValue('aarav.k@example.com');
    expect(input(/PAN/)).toHaveValue('ABCDE1234F');
    expect(input('Address')).toHaveValue('7 Lake View');
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveTextContent('Karnataka');
    expect(input('City')).toHaveValue('Sirsi');
    expect(input('PIN code')).toHaveValue('581401');
    expect(input(/Reason/)).toHaveValue('Donor called with a new address');
    expect(screen.getByRole('button', { name: 'Save correction' })).toBeEnabled();
    // Still the opened fingerprint: the same save would be refused again.
    expect(hiddenFingerprint()).toBe(OPENED);
  });

  it('shows no hint on an ordinary refusal', async () => {
    render(<DonorCorrectionForm donor={DONOR} />);
    fireEvent.change(input(/Reason/), { target: { value: 'Fixing a typo in the name' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save correction' }));

    await finish({ error: 'That PAN is already on another donor’s record.' });

    expect(screen.getByRole('alert')).not.toHaveTextContent(STALE_EDIT_HINT);
    expect(input(/Reason/)).toHaveValue('Fixing a typo in the name');
  });

  it('after a success, empties the reason and sends what that save wrote next time', async () => {
    const { rerender } = render(<DonorCorrectionForm donor={DONOR} />);
    fireEvent.change(input(/Reason/), { target: { value: 'Fixing a typo in the name' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save correction' }));

    await finish({ ok: true, fingerprint: SAVED });

    expect(input(/Reason/)).toHaveValue('');
    expect(hiddenFingerprint()).toBe(SAVED);
    // The refreshed page brings the record's latest; the form keeps what it wrote.
    rerender(<DonorCorrectionForm donor={{ ...DONOR, editFingerprint: NEWER }} />);
    expect(hiddenFingerprint()).toBe(SAVED);
  });

  it('after a success, keeps the saved state and city, and the next save sends them', async () => {
    const city = STATE_CITIES['Karnataka']![0]!;
    const { rerender } = render(
      <>
        <Toaster />
        <DonorCorrectionForm donor={DONOR} />
      </>,
    );
    await chooseState('Karnataka');
    await choose('City', city);
    fireEvent.change(input(/Reason/), { target: { value: 'Donor moved to Karnataka' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save correction' }));
    expect(Object.fromEntries(sent[0]!)).toMatchObject({ state: 'Karnataka', city });

    await finish({ ok: true, fingerprint: SAVED });

    expect(screen.getByText('Record corrected')).toBeInTheDocument();
    expect(input(/Reason/)).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveTextContent('Karnataka');
    expect(screen.getByRole('combobox', { name: 'City' })).toHaveTextContent(city);

    // The revalidated page brings the saved record.
    rerender(
      <>
        <Toaster />
        <DonorCorrectionForm
          donor={{ ...DONOR, state: 'Karnataka', city, editFingerprint: NEWER }}
        />
      </>,
    );
    expect(screen.getByRole('combobox', { name: 'State' })).toHaveTextContent('Karnataka');
    expect(screen.getByRole('combobox', { name: 'City' })).toHaveTextContent(city);

    fireEvent.change(input(/Reason/), { target: { value: 'Second correction, name only' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save correction' }));
    expect(Object.fromEntries(sent[1]!)).toMatchObject({
      expectedFingerprint: SAVED,
      state: 'Karnataka',
      city,
    });
  });
});
