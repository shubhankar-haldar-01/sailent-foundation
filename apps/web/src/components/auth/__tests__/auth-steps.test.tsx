import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AuthSteps } from '../auth-steps';

/**
 * The sign-in card's step indicator (owner's two-step card, 2026-11-23).
 *
 * What a screen reader is told is the point: a list of exactly the steps (the
 * connecting line is not an item), which one is current, and that an earlier
 * one is done — the check mark alone says nothing to someone who cannot see it.
 */
describe('AuthSteps', () => {
  it('is a named list of the steps, and nothing else', () => {
    render(<AuthSteps steps={['Email', 'OTP']} current={0} label="Sign-in steps" />);

    const list = screen.getByRole('list', { name: 'Sign-in steps' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('marks the step in progress as current', () => {
    render(<AuthSteps steps={['Email', 'OTP']} current={0} label="Sign-in steps" />);

    const [email, otp] = screen.getAllByRole('listitem');
    expect(email).toHaveAttribute('aria-current', 'step');
    expect(otp).not.toHaveAttribute('aria-current');
    expect(email).toHaveTextContent('1');
  });

  it('says an earlier step is done once the next is reached', () => {
    render(<AuthSteps steps={['Email', 'OTP']} current={1} label="Sign-in steps" />);

    const [email, otp] = screen.getAllByRole('listitem');
    expect(otp).toHaveAttribute('aria-current', 'step');
    expect(email).not.toHaveAttribute('aria-current');
    expect(email).toHaveTextContent('Email (done)');
  });
});
