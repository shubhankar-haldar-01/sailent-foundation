import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { Toaster, resetToastsForTests } from '@sailent/ui';

import type { ActionState } from '@/lib/admin/actions';
import { OUT_OF_DATE_MESSAGE, STALE_EDIT_HINT } from '@/lib/admin/edit-fingerprint';
import { markInteractedForTests } from '@/lib/ui/reveal-result';

import { FormStatus } from '../form-shell';

/*
  A save refused because someone else saved since the form was opened (owner,
  2026-11-28). It is a form's server error, so it is the inline banner at the
  form, revealed and focused (docs/ui-feedback.md §2). The API's sentence comes
  first, in bold, and the owner's hint follows as a second, regular line in the
  same banner. Words only: no toast, and no Reload button.
*/

const SETTINGS_SENTENCE =
  'These settings have been saved since you opened them, by someone else or in another tab.';

function Page({ state }: { state: ActionState }) {
  return (
    <>
      <Toaster />
      <FormStatus state={state} success="Settings saved" />
    </>
  );
}

beforeEach(() => {
  resetToastsForTests();
  markInteractedForTests();
});

describe('FormStatus: a stale refusal', () => {
  it('shows the API’s sentence, then the hint, in one focused alert', () => {
    const { rerender } = render(<Page state={{}} />);
    rerender(<Page state={{ error: SETTINGS_SENTENCE, stale: true }} />);

    const alert = screen.getByRole('alert');
    const [message, hint, ...rest] = Array.from(alert.querySelectorAll('p'));
    expect(rest).toHaveLength(0);
    expect(message).toHaveTextContent(SETTINGS_SENTENCE);
    expect(message).toHaveClass('font-semibold');
    expect(hint).toHaveTextContent(STALE_EDIT_HINT);
    expect(hint).not.toHaveClass('font-semibold');

    // Revealed and focused, like every save error (AGENTS.md §11 item 18).
    expect(document.activeElement).toBe(alert);
  });

  it('offers no button and raises no toast', () => {
    const { rerender } = render(<Page state={{}} />);
    rerender(<Page state={{ error: SETTINGS_SENTENCE, stale: true }} />);

    expect(within(screen.getByRole('alert')).queryByRole('button')).toBeNull();
    expect(screen.queryByText('Settings saved')).toBeNull();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  it('gives the out-of-date refusal the same second line', () => {
    render(<Page state={{ error: OUT_OF_DATE_MESSAGE, stale: true }} />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(OUT_OF_DATE_MESSAGE);
    expect(alert).toHaveTextContent(STALE_EDIT_HINT);
  });

  it('adds no hint to any other error', () => {
    render(
      <Page
        state={{ error: 'Check the form.', fieldErrors: { contactEmail: 'Enter an email.' } }}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Check the form.');
    expect(alert).toHaveTextContent('Enter an email.');
    expect(alert).not.toHaveTextContent(STALE_EDIT_HINT);
  });
});
