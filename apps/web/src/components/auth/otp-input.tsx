'use client';

import * as React from 'react';

import { cn } from '@sailent/ui';

export interface OtpInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'type' | 'maxLength' | 'size'
> {
  /** The digits typed so far (never more than `length`). */
  value: string;
  /** Receives the digits only: spaces, dashes and letters are dropped, extras cut. */
  onValueChange: (value: string) => void;
  /** How many digits the code has. */
  length?: number;
  /** The code was refused: red boxes, and `aria-invalid` on the field. */
  invalid?: boolean;
  /** The code is being checked: a wave runs across the boxes, and they hold still. */
  checking?: boolean;
  /**
   * Each new value shakes the row once — pass the refusal itself (its state
   * object), so a second refusal shakes again. `undefined` shakes nothing.
   */
  shakeKey?: unknown;
}

/** One quick shake, settling: what a refused code does (no remount, so focus stays). */
const SHAKE: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-7px)' },
  { transform: 'translateX(6px)' },
  { transform: 'translateX(-4px)' },
  { transform: 'translateX(2px)' },
  { transform: 'translateX(0)' },
];

/**
 * A one-time code as SIX BOXES (owner, 2026-12-19, with a screenshot of the
 * sign-in code field: "the otp input box design should be in box design and
 * add animation when login button click after fill the otp … make it minimal
 * and modern good looking"; chose sign-in and sign-up, and "Wave, shake on
 * error"). Used by `DonorSignInForm` and `DonorSignUpForm`.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * ONE REAL INPUT, SIX DRAWN BOXES (the pattern of shadcn's "Input OTP"). The
 * boxes are drawn from the value and hidden from assistive technology; over
 * them lies one ordinary text input — transparent, the size of the row — so
 * everything a code field must do still works without six inputs passing
 * focus between them: the label, a screen reader reading the code, the
 * phone's numeric keyboard, the code offered by iOS and Android from an email
 * (`autocomplete="one-time-code"`), pasting "123 456", the form posting
 * `code`, and the end-to-end tests' `getByLabel('OTP').fill()`.
 *
 * The caret always sits after the last digit (Backspace takes the last one
 * off); selecting the whole code is allowed, so typing replaces it. A pasted
 * full code replaces whatever was there.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * The boxes are the site's field: 8px corners, the field border, the surface;
 * the box being typed into takes the field's focus (the brand border and its
 * 4px halo, item 53) and a blinking brand caret; a typed digit settles in; a
 * refused code turns them red and shakes the row once; while the code is
 * checked a soft brand wave runs across them (`otp-wave`, `styles/globals.css`).
 * Under reduced motion nothing moves: the boxes simply take the brand tint
 * while checking, the caret holds still and the row does not shake.
 */
export const OtpInput = React.forwardRef<HTMLInputElement, OtpInputProps>(function OtpInput(
  {
    value,
    onValueChange,
    length = 6,
    invalid = false,
    checking = false,
    shakeKey,
    className,
    readOnly,
    onFocus,
    onBlur,
    onSelect,
    onPaste,
    ...input
  },
  ref,
) {
  const rowRef = React.useRef<HTMLDivElement>(null);
  const [focused, setFocused] = React.useState(false);

  // A refused code shakes the row once (Web Animations API: replays without a
  // remount, so the field keeps its focus). Not under reduced motion.
  React.useEffect(() => {
    if (shakeKey === undefined || shakeKey === null) return;
    const row = rowRef.current;
    // Neither exists in every environment (jsdom has no `animate`).
    if (!row || typeof row.animate !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    row.animate(SHAKE, { duration: 420, easing: 'cubic-bezier(0.36, 0.07, 0.19, 0.97)' });
  }, [shakeKey]);

  const digitsOnly = (text: string) => text.replace(/\D/g, '').slice(0, length);

  /** The caret lives after the last digit; a whole-code selection may stay. */
  const keepCaretAtEnd = (field: HTMLInputElement) => {
    const end = field.value.length;
    const { selectionStart, selectionEnd } = field;
    if (end > 0 && selectionStart === 0 && selectionEnd === end) return;
    if (selectionStart !== end || selectionEnd !== end) field.setSelectionRange(end, end);
  };

  const digits = value.slice(0, length).split('');
  /** The box being typed into: after the last digit, or the last box once full. */
  const active = focused && !checking ? Math.min(digits.length, length - 1) : -1;

  return (
    <div
      ref={rowRef}
      data-otp=""
      data-checking={checking || undefined}
      className={cn('group relative', className)}
    >
      <div
        aria-hidden="true"
        className="grid gap-1.5 sm:gap-2"
        style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }}
      >
        {Array.from({ length }, (_, index) => {
          const digit = digits[index];
          const isActive = index === active;
          return (
            <div
              key={index}
              data-otp-box=""
              data-active={isActive || undefined}
              data-filled={digit ? '' : undefined}
              className={cn(
                'bg-surface text-foreground relative grid h-12 place-items-center rounded-lg border',
                'text-xl font-semibold tabular-nums leading-none',
                'duration-(--duration-fast) transition-[border-color,box-shadow,background-color]',
                // The field's own border at rest, filled or not (as the email
                // field above), and its hover.
                invalid
                  ? 'border-destructive'
                  : isActive
                    ? 'border-primary'
                    : 'border-input group-hover:border-foreground/40',
                isActive && 'z-10 ring-4',
                isActive && (invalid ? 'ring-destructive/15' : 'ring-primary/15'),
                // While checking: the wave; held still and tinted under reduced motion.
                checking && 'otp-wave motion-reduce:border-primary motion-reduce:bg-primary/5',
              )}
              style={
                checking
                  ? ({ '--otp-delay': `${index * 100}ms` } as React.CSSProperties)
                  : undefined
              }
            >
              {digit ? (
                // Keyed by place and digit, so each newly typed digit settles in.
                <span key={`${index}-${digit}`} className="otp-pop">
                  {digit}
                </span>
              ) : isActive ? (
                <span className="otp-caret bg-primary h-6 w-0.5 rounded-full" />
              ) : null}
            </div>
          );
        })}
      </div>

      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        // Password managers: no badge or suggestion inside the boxes.
        data-1p-ignore=""
        data-lpignore="true"
        data-bwignore=""
        data-form-type="other"
        // No `maxLength`: it would cut a pasted "123 456" before the space is
        // dropped. The handler keeps the first six digits.
        value={value}
        readOnly={readOnly || checking}
        aria-invalid={invalid || undefined}
        onChange={(event) => onValueChange(digitsOnly(event.target.value))}
        onPaste={(event) => {
          onPaste?.(event);
          if (event.defaultPrevented) return;
          // A whole code pasted replaces what was there, rather than being
          // cut off after the digits already typed.
          const pasted = digitsOnly(event.clipboardData.getData('text'));
          if (pasted.length === length) {
            event.preventDefault();
            onValueChange(pasted);
          }
        }}
        onFocus={(event) => {
          setFocused(true);
          keepCaretAtEnd(event.currentTarget);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        onSelect={(event) => {
          keepCaretAtEnd(event.currentTarget);
          onSelect?.(event);
        }}
        className={cn(
          // Over the whole row, so a tap on any box lands in the field.
          'absolute inset-0 z-20 size-full cursor-text rounded-lg border-0 bg-transparent p-0',
          // Its own text, caret and selection are not drawn: the boxes are.
          // 16px, so iOS does not zoom the page when the field takes focus.
          'text-base text-transparent caret-transparent outline-none selection:bg-transparent',
          '[-webkit-text-fill-color:transparent] [transition:background-color_9999s]',
        )}
        {...input}
      />
    </div>
  );
});
