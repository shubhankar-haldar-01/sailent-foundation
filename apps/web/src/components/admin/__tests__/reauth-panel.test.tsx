import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  The password panel goes where it is told once the password is confirmed
  (2026-11-29). The reports page's export used to come back to its own flagged
  address — the flag that shows this panel — so confirming showed the panel
  again, for ever, and no export ever downloaded.
*/

const { refresh, replace, reauthenticate } = vi.hoisted(() => ({
  refresh: vi.fn(),
  replace: vi.fn(),
  reauthenticate: vi.fn(),
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, replace, back: vi.fn(), push: vi.fn() }),
}));
vi.mock('@/lib/admin/actions', () => ({ reauthenticate }));

import { markInteractedForTests } from '@/lib/ui/reveal-result';
import { ReauthPanel } from '../reauth-panel';

async function confirm() {
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: 'secret-password' } });
  await act(async () => {
    fireEvent.submit(screen.getByRole('button', { name: 'Confirm' }).closest('form')!);
  });
}

beforeEach(() => {
  markInteractedForTests();
  refresh.mockReset();
  replace.mockReset();
  reauthenticate.mockReset();
  reauthenticate.mockResolvedValue({ ok: true });
});
afterEach(() => window.history.replaceState(null, '', '/'));

describe('ReauthPanel', () => {
  it('goes to returnTo when it is another address: the export that was asked for', async () => {
    window.history.replaceState(
      null,
      '',
      '/admin/reports?from=2026-10-30&to=2026-11-28&exportError=REAUTH_REQUIRED&dataset=donations',
    );
    const returnTo = '/admin/reports?from=2026-10-30&to=2026-11-28&download=donations';
    render(<ReauthPanel returnTo={returnTo} what="An export is a file of real records." />);

    await confirm();

    expect(replace).toHaveBeenCalledWith(returnTo);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes when returnTo is this very address', async () => {
    window.history.replaceState(null, '', '/admin/blog');
    render(<ReauthPanel returnTo="/admin/blog" what="Drafts are unpublished work." />);

    await confirm();

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it('stays, and goes nowhere, when the password is refused', async () => {
    reauthenticate.mockResolvedValue({ ok: false, error: 'That password is not right.' });
    render(<ReauthPanel returnTo="/admin/reports" what="These are the platform's figures." />);

    await confirm();

    expect(replace).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(screen.getByText('Confirm it is you')).toBeInTheDocument();
  });
});
