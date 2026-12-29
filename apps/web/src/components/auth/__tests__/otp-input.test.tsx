import * as React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OtpInput } from '../otp-input';

/*
  The six-box code field (owner, 2026-12-19: "the otp input box design should
  be in box design and add animation when login button click after fill the
  otp"; chose "Wave, shake on error"). One real input under six drawn boxes:
  what a donor and the tests rely on is that the field is still ONE labelled
  input that keeps digits only, and that the boxes show the code, the box being
  typed into, a refusal, and the check in progress.
*/

function Field(props: Partial<React.ComponentProps<typeof OtpInput>>) {
  const [value, setValue] = React.useState(props.value ?? '');
  return (
    <>
      <label htmlFor="code">OTP</label>
      <OtpInput
        id="code"
        name="code"
        {...props}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          props.onValueChange?.(next);
        }}
      />
    </>
  );
}

const boxes = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[data-otp-box]'));

let animate: ReturnType<typeof vi.fn>;
let reducedMotion = false;

beforeEach(() => {
  reducedMotion = false;
  animate = vi.fn();
  // jsdom has neither; the component checks for both.
  HTMLElement.prototype.animate = animate as unknown as HTMLElement['animate'];
  window.matchMedia = vi.fn((query: string) => ({
    matches: query.includes('reduce') && reducedMotion,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  // @ts-expect-error -- removing the stub put on the prototype above
  delete HTMLElement.prototype.animate;
});

describe('OtpInput', () => {
  it('is one labelled input for a numeric code, under six boxes hidden from assistive technology', () => {
    const { container } = render(<Field />);

    const field = screen.getByLabelText('OTP');
    expect(field.tagName).toBe('INPUT');
    expect(field).toHaveAttribute('name', 'code');
    expect(field).toHaveAttribute('inputmode', 'numeric');
    expect(field).toHaveAttribute('autocomplete', 'one-time-code');
    // No maxLength: it would cut "123 456" before the space is dropped.
    expect(field).not.toHaveAttribute('maxlength');
    expect(container.querySelectorAll('input')).toHaveLength(1);

    expect(boxes(container)).toHaveLength(6);
    expect(boxes(container)[0]!.parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('keeps digits only, at most six, and shows one in each box', () => {
    const onValueChange = vi.fn();
    const { container } = render(<Field onValueChange={onValueChange} />);
    const field = screen.getByLabelText('OTP') as HTMLInputElement;

    fireEvent.change(field, { target: { value: '47 1-9a03 88' } });

    expect(onValueChange).toHaveBeenLastCalledWith('471903');
    expect(field.value).toBe('471903');
    expect(boxes(container).map((box) => box.textContent)).toEqual(['4', '7', '1', '9', '0', '3']);
    expect(boxes(container).every((box) => box.hasAttribute('data-filled'))).toBe(true);
  });

  it('replaces the digits typed so far with a whole pasted code', () => {
    render(<Field value="12" />);
    const field = screen.getByLabelText('OTP') as HTMLInputElement;

    fireEvent.paste(field, { clipboardData: { getData: () => '654 321' } });

    expect(field.value).toBe('654321');
  });

  it('marks the box being typed into, with a caret, only while the field has focus', () => {
    const { container } = render(<Field value="47" />);
    const field = screen.getByLabelText('OTP');

    expect(boxes(container).some((box) => box.hasAttribute('data-active'))).toBe(false);

    fireEvent.focus(field);
    const active = boxes(container).findIndex((box) => box.hasAttribute('data-active'));
    expect(active).toBe(2);
    expect(boxes(container)[2]).toHaveClass('border-primary', 'ring-4', 'ring-primary/15');
    expect(boxes(container)[2]!.querySelector('.otp-caret')).not.toBeNull();

    fireEvent.blur(field);
    expect(boxes(container).some((box) => box.hasAttribute('data-active'))).toBe(false);
    expect(container.querySelector('.otp-caret')).toBeNull();
  });

  it('keeps the last box marked, without a caret, once all six are in', () => {
    const { container } = render(<Field value="471903" />);
    fireEvent.focus(screen.getByLabelText('OTP'));

    expect(boxes(container)[5]).toHaveAttribute('data-active');
    expect(container.querySelector('.otp-caret')).toBeNull();
  });

  it('shows a refusal: red boxes and aria-invalid on the field', () => {
    const { container } = render(<Field value="471903" invalid />);

    expect(screen.getByLabelText('OTP')).toHaveAttribute('aria-invalid', 'true');
    for (const box of boxes(container)) expect(box).toHaveClass('border-destructive');
  });

  it('runs the wave across the boxes while checking, 100ms apart, and holds the code still', () => {
    const { container } = render(<Field value="471903" checking />);

    expect(container.querySelector('[data-otp]')).toHaveAttribute('data-checking');
    boxes(container).forEach((box, index) => {
      expect(box).toHaveClass('otp-wave', 'motion-reduce:border-primary');
      expect(box.style.getPropertyValue('--otp-delay')).toBe(`${index * 100}ms`);
    });
    expect(screen.getByLabelText('OTP')).toHaveAttribute('readonly');
    // No box is "being typed into" while the code is checked.
    fireEvent.focus(screen.getByLabelText('OTP'));
    expect(boxes(container).some((box) => box.hasAttribute('data-active'))).toBe(false);
  });

  it('shakes the row once for each new refusal, and never without one', () => {
    const { container, rerender } = render(<Field value="471903" />);
    expect(animate).not.toHaveBeenCalled();

    const first = { error: 'That code is not correct.' };
    rerender(<Field value="471903" invalid shakeKey={first} />);
    expect(animate).toHaveBeenCalledTimes(1);
    expect(animate.mock.contexts[0]).toBe(container.querySelector('[data-otp]'));

    // The same refusal, drawn again: no second shake.
    rerender(<Field value="471903" invalid shakeKey={first} />);
    expect(animate).toHaveBeenCalledTimes(1);

    // A new refusal shakes again.
    rerender(<Field value="471903" invalid shakeKey={{ error: 'That code is not correct.' }} />);
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it('does not shake under reduced motion', () => {
    reducedMotion = true;
    const { rerender } = render(<Field value="471903" />);
    rerender(<Field value="471903" invalid shakeKey={{ error: 'No.' }} />);
    expect(animate).not.toHaveBeenCalled();
  });
});
