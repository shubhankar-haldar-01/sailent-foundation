import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ContactForm } from '../contact-form';

const submitContactMessage = vi.fn();

vi.mock('@/lib/communications/actions', () => ({
  submitContactMessage: (form: FormData) => submitContactMessage(form),
}));

/*
  The contact form in the page's reference layout (owner, 2026-12-01; AGENTS.md
  §11 item 41). What the e2e suite and a visitor rely on: the four labelled
  fields, the browser-side checks before anything is sent, one `status` with
  "Message sent" afterwards, and the server's refusal as an alert with what
  was typed still in the fields.
*/
describe('ContactForm', () => {
  beforeEach(() => {
    submitContactMessage.mockReset();
  });

  function fill(values: { name?: string; email?: string; phone?: string; message?: string }) {
    if (values.name !== undefined)
      fireEvent.change(screen.getByLabelText(/Your name/), { target: { value: values.name } });
    if (values.email !== undefined)
      fireEvent.change(screen.getByLabelText(/Email/), { target: { value: values.email } });
    if (values.phone !== undefined)
      fireEvent.change(screen.getByLabelText(/Phone number/), { target: { value: values.phone } });
    if (values.message !== undefined)
      fireEvent.change(screen.getByLabelText(/Message/), { target: { value: values.message } });
  }

  it('is one titled form: name, email, subject, message, the donor note and Send message', () => {
    render(<ContactForm />);

    expect(screen.getByText('Send a message')).toBeDefined();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Tell us how we can help' }),
    ).toBeDefined();
    expect(screen.getByLabelText(/Your name/)).toBeDefined();
    expect(screen.getByLabelText(/Email/).getAttribute('type')).toBe('email');
    // A phone number where the subject menu was (owner, 2026-12-01).
    expect(screen.getByLabelText(/Phone number/).getAttribute('type')).toBe('tel');
    expect(screen.queryByText('What is this about?')).toBeNull();
    expect(screen.getByLabelText(/Message/).tagName).toBe('TEXTAREA');
    expect(
      screen.getByText('We use your name, email and phone number only to reply to this message.'),
    ).toBeDefined();
    expect(
      screen.getByText(
        'For anything about a specific donation, quote your donation reference and we can find it immediately.',
      ),
    ).toBeDefined();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeDefined();
  });

  it('names each missing field and sends nothing', () => {
    render(<ContactForm />);

    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    expect(screen.getByText('Enter your name')).toBeDefined();
    expect(screen.getByText('Enter your phone number')).toBeDefined();
    expect(screen.getByText('Please tell us a little more — at least a sentence')).toBeDefined();
    expect(screen.getByLabelText(/Your name/).getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText(/Email/).getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText(/Phone number/).getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByLabelText(/Message/).getAttribute('aria-invalid')).toBe('true');
    expect(submitContactMessage).not.toHaveBeenCalled();
  });

  it('refuses a number that is not an Indian mobile, and says what is wanted', () => {
    render(<ContactForm />);

    fill({
      name: 'Asha Verma',
      email: 'asha@example.com',
      phone: '12345',
      message: 'Asking about a CSR partnership for school kits.',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    expect(
      screen.getByText('Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9'),
    ).toBeDefined();
    expect(submitContactMessage).not.toHaveBeenCalled();
  });

  it('after sending, the form gives way to one status: "Message sent"', async () => {
    submitContactMessage.mockResolvedValue({ ok: true });
    render(<ContactForm />);

    fill({
      name: 'Asha Verma',
      email: 'asha@example.com',
      phone: '98765 43210',
      message: 'Asking about a CSR partnership for school kits.',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toContain('Message sent');
    });
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toContain('three working days');
    expect(screen.queryByRole('button', { name: 'Send message' })).toBeNull();

    const sent = submitContactMessage.mock.calls[0]?.[0] as FormData;
    expect(sent.get('name')).toBe('Asha Verma');
    expect(sent.get('email')).toBe('asha@example.com');
    expect(sent.get('phone')).toBe('98765 43210');
    // No subject is offered; the server action files the message as "general".
    expect(sent.get('subject')).toBeNull();
  });

  it("shows the server's refusal as an alert and keeps what was typed", async () => {
    submitContactMessage.mockResolvedValue({
      ok: false,
      error: 'Too many messages. Try again in a few minutes.',
    });
    render(<ContactForm />);

    fill({
      name: 'Asha Verma',
      email: 'asha@example.com',
      phone: '98765 43210',
      message: 'Asking about a CSR partnership for school kits.',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain(
        'Too many messages. Try again in a few minutes.',
      );
    });
    expect((screen.getByLabelText(/Your name/) as HTMLInputElement).value).toBe('Asha Verma');
    expect((screen.getByLabelText(/Message/) as HTMLTextAreaElement).value).toContain(
      'CSR partnership',
    );
    // The button comes back from "Sending…" so the visitor can try again.
    expect(await screen.findByRole('button', { name: 'Send message' })).toBeDefined();
  });
});
