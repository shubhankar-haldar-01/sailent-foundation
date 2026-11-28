import { act, fireEvent, render, screen } from '@testing-library/react';
import * as React from 'react';
import { createPortal, useFormStatus } from 'react-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ActionState } from '@/lib/admin/actions';

import { useFingerprintedForm } from '../use-fingerprinted-form';

/*
  The hook behind the three fingerprinted admin forms (owner, 2026-11-28: two
  people editing the same thing).

  It must:
  - send what the page was opened with, and move only to what this form's own
    successful save wrote, never to a newer render's props;
  - keep every typed value after a refusal: React 19 resets a plain
    `<form action>` after every completion, refusals included (the first test
    shows it does here too);
  - reset after a success, as React would;
  - ignore a submit that bubbles up from a form in a portal;
  - leave `useFormStatus` working.
*/

/** A fingerprint-shaped value: 43 characters of base64url. */
const fp = (seed: string) => seed.padEnd(43, 'A');
const OPENED = fp('opened');
const SAVED = fp('saved');
const NEWER = fp('newer');

/**
 * Saves still running. React entangles every transition with a pending async
 * action, so one left running would hold up every later test's transitions:
 * each is settled after its test.
 */
const running = new Set<(state: ActionState) => void>();

afterEach(async () => {
  await act(async () => {
    for (const settle of running) settle({});
  });
  running.clear();
});

/** An action that waits until the test settles it, and keeps what it was sent. */
function controllableAction() {
  const sent: FormData[] = [];
  const waiting: ((state: ActionState) => void)[] = [];
  const action = vi.fn((_prev: ActionState, data: FormData) => {
    sent.push(data);
    return new Promise<ActionState>((resolve) => {
      waiting.push(resolve);
      running.add(resolve);
    });
  });
  return {
    action,
    sent,
    /** Settle the oldest save still running with `state`. */
    async finish(state: ActionState) {
      const settle = waiting.shift();
      expect(settle, 'a save to settle').toBeDefined();
      running.delete(settle!);
      await act(async () => {
        settle!(state);
      });
    },
  };
}

function SavingLine() {
  const { pending } = useFormStatus();
  return <p data-testid="form-status">{pending ? 'Saving…' : 'Ready'}</p>;
}

function Harness({
  opened,
  action,
  savedName = 'Opened name',
  wired = true,
  children,
}: {
  opened: string;
  action: (prev: ActionState, data: FormData) => Promise<ActionState>;
  /** The name as the page last rendered it (a refreshed page passes the saved one). */
  savedName?: string;
  /** False: a plain `<form action>`, as before the hook. */
  wired?: boolean;
  children?: React.ReactNode;
}) {
  const [state, dispatch] = React.useActionState(action, {});
  const { formRef, onSubmit, fingerprint } = useFingerprintedForm(opened, state, dispatch);
  const [pan, setPan] = React.useState('AAAAA0000A');
  const [featured, setFeatured] = React.useState(false);

  return (
    <form
      ref={wired ? formRef : undefined}
      action={dispatch}
      onSubmit={wired ? onSubmit : undefined}
      aria-label="Edit record"
    >
      <input type="hidden" name="expectedFingerprint" value={fingerprint} />
      <label htmlFor="name">Name</label>
      <input id="name" name="name" defaultValue={savedName} />
      <label htmlFor="pan">PAN</label>
      <input id="pan" name="pan" value={pan} onChange={(event) => setPan(event.target.value)} />
      <label htmlFor="reason">Reason</label>
      <input id="reason" name="reason" />
      {/* Choices: an uncontrolled select and a controlled checkbox. */}
      <label htmlFor="programme">Programme</label>
      <select id="programme" name="programme" defaultValue="education">
        <option value="education">Education</option>
        <option value="health">Health</option>
      </select>
      <label htmlFor="featured">Featured</label>
      <input
        id="featured"
        name="featured"
        type="checkbox"
        checked={featured}
        onChange={(event) => setFeatured(event.target.checked)}
      />
      <SavingLine />
      {state.error ? <p role="alert">{state.error}</p> : null}
      {state.ok && !state.error ? <p>Saved</p> : null}
      <button type="submit" name="intent" value="save">
        Save
      </button>
      {children}
    </form>
  );
}

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const hiddenFingerprint = () =>
  document.querySelector<HTMLInputElement>('input[name="expectedFingerprint"]')!.value;
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save' }));

function typeEverything() {
  fireEvent.change(field('Name'), { target: { value: 'Typed name' } });
  fireEvent.change(field('PAN'), { target: { value: 'ZZZZZ9999Z' } });
  fireEvent.change(field('Reason'), { target: { value: 'Donor called' } });
}

const STALE: ActionState = {
  error: 'This campaign has been saved since you opened it, by someone else or in another tab.',
  stale: true,
};

describe('useFingerprintedForm: what was typed', () => {
  it('(why it exists) React itself resets a plain <form action> after a refusal', async () => {
    const { action, finish } = controllableAction();
    render(<Harness opened={OPENED} action={action} wired={false} />);

    typeEverything();
    save();
    await finish(STALE);

    expect(screen.getByRole('alert')).toHaveTextContent(STALE.error!);
    // The uncontrolled fields lost what was typed.
    expect(field('Name')).toHaveValue('Opened name');
    expect(field('Reason')).toHaveValue('');
  });

  it('keeps every typed value after a refusal, controlled and uncontrolled', async () => {
    const { action, finish } = controllableAction();
    render(<Harness opened={OPENED} action={action} />);

    typeEverything();
    save();
    expect(action).toHaveBeenCalledTimes(1);
    await finish(STALE);

    expect(screen.getByRole('alert')).toHaveTextContent(STALE.error!);
    expect(field('Name')).toHaveValue('Typed name');
    expect(field('PAN')).toHaveValue('ZZZZZ9999Z');
    expect(field('Reason')).toHaveValue('Donor called');
  });

  it('keeps them after any other refusal too (a field error, a failure)', async () => {
    const { action, finish } = controllableAction();
    render(<Harness opened={OPENED} action={action} />);

    typeEverything();
    save();
    await finish({ error: 'Check the form.', fieldErrors: { name: 'Too long.' } });

    expect(screen.getByRole('alert')).toHaveTextContent('Check the form.');
    expect(field('Name')).toHaveValue('Typed name');
    expect(field('Reason')).toHaveValue('Donor called');
  });

  it('resets after a success, as React would: the saved values show and the reason empties', async () => {
    const { action, finish } = controllableAction();
    const { rerender } = render(<Harness opened={OPENED} action={action} />);

    typeEverything();
    save();
    await finish({ ok: true, fingerprint: SAVED });

    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(field('Reason')).toHaveValue('');
    expect(field('Name')).toHaveValue('Opened name');
    // The refreshed page renders the saved values, and the form shows them.
    rerender(<Harness opened={NEWER} action={action} savedName="Typed name" />);
    expect(field('Name')).toHaveValue('Typed name');
    // A controlled field holds its own state, as before.
    expect(field('PAN')).toHaveValue('ZZZZZ9999Z');
  });

  it('keeps every choice after a success, so the next save does not undo this one', async () => {
    // A plain form.reset() would put the opened choice back: a select and a
    // controlled checkbox go back to their mount-time defaults, which React
    // does not update afterwards. The fresh fingerprint would then carry the
    // opened choice back over this save, unwarned.
    const { action, sent, finish } = controllableAction();
    render(<Harness opened={OPENED} action={action} />);

    fireEvent.change(field('Programme'), { target: { value: 'health' } });
    fireEvent.click(field('Featured'));
    fireEvent.change(field('Reason'), { target: { value: 'Moved to health' } });
    save();
    expect(sent[0]!.get('programme')).toBe('health');
    expect(sent[0]!.get('featured')).toBe('on');
    await finish({ ok: true, fingerprint: SAVED });

    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(field('Reason')).toHaveValue('');
    expect(field('Programme')).toHaveValue('health');
    expect(field('Featured')).toBeChecked();

    save();
    expect(sent[1]!.get('expectedFingerprint')).toBe(SAVED);
    expect(sent[1]!.get('programme')).toBe('health');
    expect(sent[1]!.get('featured')).toBe('on');
  });

  it('resets after a success without the form’s reset listeners hearing it', async () => {
    // Radix Select, Checkbox, Switch and RadioGroup answer the event by going
    // back to the value they mounted with.
    const { action, finish } = controllableAction();
    render(<Harness opened={OPENED} action={action} />);
    const heard = vi.fn();
    screen.getByRole('form', { name: 'Edit record' }).addEventListener('reset', heard);

    fireEvent.change(field('Reason'), { target: { value: 'Donor called' } });
    save();
    await finish({ ok: true, fingerprint: SAVED });

    expect(field('Reason')).toHaveValue('');
    expect(heard).not.toHaveBeenCalled();
  });
});

describe('useFingerprintedForm: the fingerprint', () => {
  it('sends what the page was opened with, and not a newer render’s', () => {
    const { action, sent } = controllableAction();
    const { rerender } = render(<Harness opened={OPENED} action={action} />);
    expect(hiddenFingerprint()).toBe(OPENED);

    // Another panel's action, or router.refresh(), re-renders with the server's latest.
    rerender(<Harness opened={NEWER} action={action} />);
    expect(hiddenFingerprint()).toBe(OPENED);

    save();
    expect(sent[0]!.get('expectedFingerprint')).toBe(OPENED);
  });

  it('takes the one its own successful save returns, and sends it next time', async () => {
    const { action, sent, finish } = controllableAction();
    const { rerender } = render(<Harness opened={OPENED} action={action} />);

    save();
    await finish({ ok: true, fingerprint: SAVED });
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(hiddenFingerprint()).toBe(SAVED);

    rerender(<Harness opened={NEWER} action={action} />);
    expect(hiddenFingerprint()).toBe(SAVED);

    save();
    expect(sent[1]!.get('expectedFingerprint')).toBe(SAVED);
  });

  it.each<[string, ActionState]>([
    ['none', { ok: true }],
    ['an empty one', { ok: true, fingerprint: '' }],
    ['"undefined"', { ok: true, fingerprint: 'undefined' }],
    ['a garbled one', { ok: true, fingerprint: SAVED.slice(1) }],
    ['a broken settings map', { ok: true, fingerprint: '{"organization_name":"x"}' }],
  ])('keeps the old one when a success brings %s', async (_label, state) => {
    const { action, finish } = controllableAction();
    render(<Harness opened={OPENED} action={action} />);

    save();
    await finish(state);

    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(hiddenFingerprint()).toBe(OPENED);
  });

  it.each<[string, ActionState]>([
    ['a stale refusal', { ...STALE, fingerprint: SAVED }],
    ['an error that also says ok', { ok: true, error: 'Partly failed.', fingerprint: SAVED }],
  ])('never takes one from %s', async (_label, state) => {
    const { action, finish } = controllableAction();
    render(<Harness opened={OPENED} action={action} />);

    save();
    await finish(state);

    expect(screen.getByRole('alert')).toHaveTextContent(state.error!);
    expect(hiddenFingerprint()).toBe(OPENED);
  });

  it('carries the Settings map the same way', async () => {
    const opened = JSON.stringify({ organization_name: fp('o1'), registration_details: fp('o2') });
    const written = JSON.stringify({ organization_name: fp('s1'), registration_details: fp('s2') });
    const { action, finish } = controllableAction();
    render(<Harness opened={opened} action={action} />);

    expect(hiddenFingerprint()).toBe(opened);
    save();
    await finish({ ok: true, fingerprint: written });
    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(hiddenFingerprint()).toBe(written);
  });
});

describe('useFingerprintedForm: submitting', () => {
  it('shows useFormStatus pending while the action runs, and sends the button that submitted', async () => {
    const { action, sent, finish } = controllableAction();
    render(<Harness opened={OPENED} action={action} />);
    expect(screen.getByTestId('form-status')).toHaveTextContent('Ready');

    save();
    expect(screen.getByTestId('form-status')).toHaveTextContent('Saving…');
    expect(sent[0]!.get('intent')).toBe('save');

    await finish({ ok: true, fingerprint: SAVED });
    expect(screen.getByTestId('form-status')).toHaveTextContent('Ready');
  });

  it('ignores a submit that bubbles up from a form in a portal (a dialog inside the form)', () => {
    const { action } = controllableAction();
    const dialogSubmitted = vi.fn();
    render(
      <Harness opened={OPENED} action={action}>
        {createPortal(
          <form
            aria-label="Dialog"
            onSubmit={(event) => {
              event.preventDefault();
              dialogSubmitted();
            }}
          >
            <input name="note" defaultValue="from the dialog" />
          </form>,
          document.body,
        )}
      </Harness>,
    );

    fireEvent.submit(screen.getByRole('form', { name: 'Dialog' }));

    expect(dialogSubmitted).toHaveBeenCalledTimes(1);
    expect(action).not.toHaveBeenCalled();
    expect(screen.getByTestId('form-status')).toHaveTextContent('Ready');
  });

  it('leaves a button with its own formAction to React: it runs that action, not the save', async () => {
    const { action } = controllableAction();
    const draft = vi.fn<(data: FormData) => void>();
    render(
      <Harness opened={OPENED} action={action}>
        <button type="submit" formAction={draft}>
          Save draft
        </button>
      </Harness>,
    );

    fireEvent.change(field('Name'), { target: { value: 'Typed name' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    });

    expect(draft).toHaveBeenCalledTimes(1);
    expect(draft.mock.calls[0]![0].get('name')).toBe('Typed name');
    expect(action).not.toHaveBeenCalled();
  });
});
