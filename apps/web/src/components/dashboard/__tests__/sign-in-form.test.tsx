import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The donor sign-in form when the API refuses a code request.
 *
 * Found 2026-11-23: a refusal (three requests per 15 minutes per client) used
 * to be shown as "a code is on its way". The action now returns the reason;
 * these pin what the form does with it — on the first request it stays on the
 * email step and says why, and on a refused "Resend OTP" it keeps the code
 * step, because the code already emailed is still valid for 10 minutes.
 */

const requestSignInCode = vi.fn();
vi.mock('@/lib/auth/donor-actions', () => ({
  requestSignInCode: (...args: unknown[]) => requestSignInCode(...args),
  verifySignInCode: vi.fn(async () => ({})),
}));

const { DonorSignInForm } = await import('../sign-in-form');

const REFUSED = { error: 'Too many codes requested. Wait a few minutes, then try again.' };

function requestForm(container: HTMLElement) {
  return container.querySelector<HTMLFormElement>('#sign-in-request')!;
}

async function submitRequest(container: HTMLElement) {
  await act(async () => {
    fireEvent.submit(requestForm(container));
  });
}

beforeEach(() => {
  requestSignInCode.mockReset();
});

describe('DonorSignInForm: a refused code request', () => {
  it('stays on the email step and says why, instead of promising a code', async () => {
    requestSignInCode.mockResolvedValueOnce(REFUSED);
    const { container } = render(<DonorSignInForm />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'asha@example.com' },
    });
    await submitRequest(container);

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/too many codes/i));
    expect(screen.queryByLabelText('OTP', { exact: true })).toBeNull();
    expect(screen.queryByText(/is on its way/i)).toBeNull();
  });

  it('keeps the code step when a resend is refused', async () => {
    requestSignInCode
      .mockResolvedValueOnce({ sent: true, email: 'asha@example.com' })
      .mockResolvedValueOnce(REFUSED);
    const { container } = render(<DonorSignInForm />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'asha@example.com' },
    });
    await submitRequest(container);
    await waitFor(() => expect(screen.getByLabelText('OTP', { exact: true })).toBeVisible());

    // "Resend OTP" submits the same request form.
    await submitRequest(container);

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/too many codes/i));
    expect(screen.getByLabelText('OTP', { exact: true })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Login' })).toBeVisible();
  });

  it('lets the donor abandon the old code by choosing a different email', async () => {
    requestSignInCode
      .mockResolvedValueOnce({ sent: true, email: 'asha@example.com' })
      .mockResolvedValueOnce(REFUSED);
    const { container } = render(<DonorSignInForm />);

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'asha@example.com' },
    });
    await submitRequest(container);
    await waitFor(() => expect(screen.getByLabelText('OTP', { exact: true })).toBeVisible());

    fireEvent.click(screen.getByRole('button', { name: /use a different email/i }));
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'other@example.com' },
    });
    await submitRequest(container);

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/too many codes/i));
    expect(screen.queryByLabelText('OTP', { exact: true })).toBeNull();
  });
});
