'use client';

import * as React from 'react';

import type { ActionState } from '@/lib/admin/actions';
import { isEditFingerprint } from '@/lib/admin/edit-fingerprint';

/**
 * An admin form whose save is refused, not applied, when someone else saved
 * since it was opened, and which keeps what was typed when that happens
 * (owner, 2026-11-28).
 *
 *   const { formRef, onSubmit, fingerprint } = useFingerprintedForm(opened, state, action);
 *   <form ref={formRef} action={action} onSubmit={onSubmit}>
 *     <input type="hidden" name="expectedFingerprint" value={fingerprint} />
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHY IT EXISTS.
 *
 * 1. THE FINGERPRINT. The page renders the form with the fingerprint of what
 *    it shows (`opened`). The form posts it back in a hidden field, and the
 *    API refuses the save (`STALE_EDIT`) if anything changed since then.
 *    It changes ONLY when this form's own save succeeds and returns the
 *    fingerprint of what it wrote. A re-render with newer props must not
 *    change it. Another panel's action on the same page, or a
 *    `router.refresh()`, re-renders the form with the server's latest values.
 *    Taking that fingerprint would let this form's older typed values
 *    overwrite a colleague's save unseen. A success without a valid
 *    fingerprint keeps the old one, so the next save is refused rather than
 *    sent unchecked.
 *
 * 2. THE TYPED VALUES. React 19 resets an uncontrolled `<form action>` after
 *    EVERY completion, refusals included. A refused save would then wipe
 *    what was typed (docs/ui-feedback.md §2: the entered values are kept).
 *    So the form submits through `onSubmit`: it prevents the default and
 *    starts the action in a transition itself. React still sets the form's
 *    pending status (`useFormStatus`, and `useActionState`'s pending), but
 *    skips its own action-and-reset path, so nothing is reset on a refusal.
 *    After a SUCCESS this hook resets the form, as React would: the saved
 *    values show and the reason field empties (`resetAfterSave`).
 *
 * `action` stays on the form, so a submit before the page has hydrated still
 * reaches the server action, with the opened fingerprint. A button with its
 * own `formAction` is left to React: it runs that action, not this save.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function useFingerprintedForm(
  opened: string,
  state: ActionState,
  dispatch: (data: FormData) => void,
) {
  const formRef = React.useRef<HTMLFormElement>(null);

  // An API older than the fingerprints sends none. The save is then refused
  // as out of date before anything is sent, never sent unchecked.
  const [fingerprint, setFingerprint] = React.useState(opened ?? '');

  // A save's fingerprint is taken in the same render that shows its result,
  // so the hidden field is never a render behind it.
  const [settled, setSettled] = React.useState(state);
  if (settled !== state) {
    setSettled(state);
    if (state.ok && !state.error && isEditFingerprint(state.fingerprint)) {
      setFingerprint(state.fingerprint);
    }
  }

  // React resets in the commit, before paint; a layout effect does the same.
  React.useLayoutEffect(() => {
    if (state.ok && !state.error && formRef.current) resetAfterSave(formRef.current);
  }, [state]);

  const onSubmit = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      // React bubbles a submit through portals. A form in a dialog inside this one is not ours.
      if (event.target !== event.currentTarget) return;
      const submitter = (event.nativeEvent as SubmitEvent).submitter;
      // A button with its own action ("Save draft") runs that action, as React would run it.
      if (submitter?.hasAttribute('formaction')) return;
      event.preventDefault();
      // As React builds it: the button that submitted contributes its name and value.
      const data = new FormData(event.currentTarget, submitter);
      React.startTransition(() => dispatch(data));
    },
    [dispatch],
  );

  return { formRef, onSubmit, fingerprint };
}

/**
 * Reset a form after a successful save, as React would, without undoing the
 * save.
 *
 * What was TYPED is reset natively, as React does: each field goes back to its
 * default, which the refreshed page has just set to the saved value, and the
 * reason field empties.
 *
 * What was CHOSEN is not reset: a select, checkbox or radio keeps what was just
 * saved. A plain `form.reset()` would undo it:
 * - Radix Select, Checkbox, Switch and RadioGroup answer the form's `reset`
 *   event by going back to the value they mounted with (the donor's state and
 *   city, the campaign's programme);
 * - the native controls go back to their mount-time defaults, which React does
 *   not update afterwards for a select or a controlled checkbox (the campaign's
 *   "Feature on the homepage").
 * The next save would then send the opened choice back with the fresh
 * fingerprint, and nothing would warn. So no listener hears this reset, and
 * every choice is put back as it was a moment before.
 */
function resetAfterSave(form: HTMLFormElement) {
  const restores: (() => void)[] = [];
  for (const element of Array.from(form.elements)) {
    if (element instanceof HTMLSelectElement) {
      const chosen = Array.from(element.selectedOptions);
      restores.push(() => {
        for (const option of Array.from(element.options)) option.selected = chosen.includes(option);
      });
    } else if (
      element instanceof HTMLInputElement &&
      (element.type === 'checkbox' || element.type === 'radio')
    ) {
      const checked = element.checked;
      restores.push(() => {
        element.checked = checked;
      });
    }
  }

  const unheard = (event: Event) => {
    if (event.target === form) event.stopImmediatePropagation();
  };
  // Caught on the way down, before it reaches the form's own listeners.
  const page = form.ownerDocument;
  page.addEventListener('reset', unheard, true);
  try {
    form.reset();
  } finally {
    page.removeEventListener('reset', unheard, true);
  }
  for (const restore of restores) restore();
}
