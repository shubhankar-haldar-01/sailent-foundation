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
const verifySignInCode = vi.fn(async () => ({}) as Record<string, unknown>);
vi.mock('@/lib/auth/donor-actions', () => ({
  requestSignInCode: (...args: unknown[]) => requestSignInCode(...args),
  verifySignInCode: (...args: unknown[]) => verifySignInCode(...(args as [])),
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
  verifySignInCode.mockReset();
  verifySignInCode.mockImplementation(async () => ({}));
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

/*
  The code as six boxes (owner, 2026-12-19: "the otp input box design should be
  in box design and add animation when login button click after fill the otp";
  chose "Wave, shake on error"). The field is still the one input labelled
  "OTP"; what changes is what the donor sees while the code is checked and when
  it is refused.
*/
describe('DonorSignInForm: the code in six boxes', () => {
  async function toCodeStep(container: HTMLElement) {
    requestSignInCode.mockResolvedValueOnce({ sent: true, email: 'asha@example.com' });
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'asha@example.com' },
    });
    await submitRequest(container);
    await waitFor(() => expect(screen.getByLabelText('OTP', { exact: true })).toBeVisible());
    return screen.getByLabelText('OTP', { exact: true }) as HTMLInputElement;
  }

  it('is one labelled input under six boxes, and focus moves into it', async () => {
    const { container } = render(<DonorSignInForm />);
    const field = await toCodeStep(container);

    expect(field).toHaveAttribute('autocomplete', 'one-time-code');
    expect(container.querySelectorAll('[data-otp-box]')).toHaveLength(6);
    expect(field).toHaveFocus();
  });

  it('while the code is checked: the wave runs and "Login" shows a spinner and "Checking…"', async () => {
    // A check that has not answered yet — answered at the end, because React
    // holds every later form action behind a pending one.
    let answer!: (state: Record<string, unknown>) => void;
    verifySignInCode.mockImplementationOnce(
      () => new Promise<Record<string, unknown>>((resolve) => (answer = resolve)),
    );
    const { container } = render(<DonorSignInForm />);
    const field = await toCodeStep(container);

    fireEvent.change(field, { target: { value: '471903' } });
    await act(async () => {
      fireEvent.submit(field.form!);
    });

    await waitFor(() =>
      expect(container.querySelector('[data-otp]')).toHaveAttribute('data-checking'),
    );
    const button = field.form!.querySelector('button[type="submit"]')!;
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveTextContent('Checking…');
    expect(button.querySelector('[data-slot="spinner"]')).not.toBeNull();
    // At full colour while busy, not the faded disabled look.
    expect(button).toHaveClass('aria-busy:disabled:opacity-100');

    await act(async () => answer({}));
    expect(container.querySelector('[data-otp]')).not.toHaveAttribute('data-checking');
  });

  it('a refused code: red boxes, the message and one shake; editing the code clears them', async () => {
    const animate = vi.fn();
    HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate'];
    try {
      verifySignInCode.mockResolvedValueOnce({
        sent: true,
        email: 'asha@example.com',
        error: 'That code is not correct.',
      });
      const { container } = render(<DonorSignInForm />);
      const field = await toCodeStep(container);

      fireEvent.change(field, { target: { value: '471903' } });
      await act(async () => {
        fireEvent.submit(field.form!);
      });

      await waitFor(() =>
        expect(screen.getByRole('alert')).toHaveTextContent('That code is not correct.'),
      );
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field).toHaveAttribute('aria-describedby', 'code-error');
      for (const box of container.querySelectorAll('[data-otp-box]')) {
        expect(box).toHaveClass('border-destructive');
      }
      expect(animate).toHaveBeenCalledTimes(1);
      // The code stays, to be corrected rather than retyped.
      expect(field.value).toBe('471903');

      fireEvent.change(field, { target: { value: '47190' } });
      expect(screen.queryByRole('alert')).toBeNull();
      expect(field).not.toHaveAttribute('aria-invalid');
      expect(animate).toHaveBeenCalledTimes(1);
    } finally {
      // @ts-expect-error -- removing the stub put on the prototype above
      delete HTMLElement.prototype.animate;
    }
  });
});
