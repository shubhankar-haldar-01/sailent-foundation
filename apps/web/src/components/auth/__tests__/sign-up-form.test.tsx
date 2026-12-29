import * as React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DonorSignUpForm } from '../sign-up-form';

const requestSignUpCode = vi.fn();
const verifySignUpCode = vi.fn();

vi.mock('@/lib/auth/donor-actions', () => ({
  requestSignUpCode: (state: unknown, form: FormData) => requestSignUpCode(state, form),
  verifySignUpCode: (state: unknown, form: FormData) => verifySignUpCode(state, form),
}));

/*
  The sign-up form (owner, 2026-12-01): name, email and phone, then the code.
  What a visitor relies on: three labelled fields and no password; the field
  messages the server action returns; once a code is sent, the details held
  read-only with a way to change them, and the code field; and the details
  sent back, unchanged, with the code.
*/
describe('DonorSignUpForm', () => {
  beforeEach(() => {
    requestSignUpCode.mockReset();
    verifySignUpCode.mockReset();
  });

  function fill(name: string, email: string, phone: string) {
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: name } });
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: email } });
    fireEvent.change(screen.getByLabelText('Phone number'), { target: { value: phone } });
  }

  it('asks for a name, an email and a phone number, and no password', () => {
    render(<DonorSignUpForm />);

    expect(screen.getByLabelText('Full name')).toBeDefined();
    expect(screen.getByLabelText('Email address').getAttribute('type')).toBe('email');
    expect(screen.getByLabelText('Phone number').getAttribute('type')).toBe('tel');
    expect(document.querySelector('input[type="password"]')).toBeNull();
    expect(screen.queryByLabelText('OTP')).toBeNull();
    expect(screen.getByRole('button', { name: /send otp/i })).toBeDefined();
  });

  it('shows the field messages the action returns, and stays on the details', async () => {
    requestSignUpCode.mockResolvedValue({
      fieldErrors: { name: 'Enter your name.', phone: 'Enter your mobile number.' },
    });
    render(<DonorSignUpForm />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    });

    await waitFor(() => expect(screen.getByText('Enter your name.')).toBeDefined());
    expect(screen.getByText('Enter your mobile number.')).toBeDefined();
    expect(screen.getByLabelText('Full name').getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByLabelText('OTP')).toBeNull();
  });

  it('once a code is sent, folds the details into one line, asks for the code, and sends both back', async () => {
    const details = { name: 'Asha Verma', email: 'asha@example.com', phone: '9876543210' };
    requestSignUpCode.mockResolvedValue({ sent: true, details });
    verifySignUpCode.mockResolvedValue({ sent: true, details, error: 'That code is not correct.' });
    render(<DonorSignUpForm />);

    fill('Asha Verma', 'asha@example.com', '98765 43210');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    });

    const sent = requestSignUpCode.mock.calls[0]?.[1] as FormData;
    expect(sent.get('name')).toBe('Asha Verma');
    expect(sent.get('phone')).toBe('98765 43210');

    await waitFor(() => expect(screen.getByLabelText('OTP')).toBeDefined());
    // One line, so the step fits one screen (owner, 2026-12-01): no fields.
    expect(screen.getByRole('status').textContent).toContain('Code sent to asha@example.com');
    expect(screen.queryByLabelText('Full name')).toBeNull();
    expect(screen.queryByLabelText('Phone number')).toBeNull();
    expect(screen.getByRole('button', { name: 'Change details?' })).toBeDefined();
    // "Resend OTP" carries the details it was sent for.
    const resendForm = document.getElementById('sign-up-request') as HTMLFormElement;
    expect(new FormData(resendForm).get('phone')).toBe('9876543210');

    fireEvent.change(screen.getByLabelText('OTP'), { target: { value: '12 34 56' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    });

    const verified = verifySignUpCode.mock.calls[0]?.[1] as FormData;
    expect(verified.get('code')).toBe('123456');
    expect(verified.get('name')).toBe('Asha Verma');
    expect(verified.get('email')).toBe('asha@example.com');
    expect(verified.get('phone')).toBe('9876543210');
    await waitFor(() => expect(screen.getByText('That code is not correct.')).toBeDefined());

    // The code as six boxes since 2026-12-19 (owner: "the otp input box design
    // should be in box design"): a refusal turns them red and marks the field
    // invalid; editing the code clears the refusal.
    const field = screen.getByLabelText('OTP');
    expect(document.querySelectorAll('[data-otp-box]')).toHaveLength(6);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    for (const box of document.querySelectorAll('[data-otp-box]')) {
      expect(box.className).toContain('border-destructive');
    }
    fireEvent.change(field, { target: { value: '12345' } });
    expect(screen.queryByText('That code is not correct.')).toBeNull();
    expect(field.getAttribute('aria-invalid')).toBeNull();
  });

  it('"Change details?" opens the details again, as they were typed', async () => {
    requestSignUpCode.mockResolvedValue({
      sent: true,
      details: { name: 'Asha', email: 'asha@example.com', phone: '9876543210' },
    });
    render(<DonorSignUpForm />);
    fill('Asha', 'asha@example.com', '9876543210');
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /send otp/i }));
    });
    await waitFor(() => expect(screen.getByLabelText('OTP')).toBeDefined());

    fireEvent.click(screen.getByRole('button', { name: 'Change details?' }));

    expect(screen.queryByLabelText('OTP')).toBeNull();
    expect((screen.getByLabelText('Full name') as HTMLInputElement).value).toBe('Asha');
    expect((screen.getByLabelText('Phone number') as HTMLInputElement).value).toBe('9876543210');
  });
});
