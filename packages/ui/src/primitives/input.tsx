import * as React from 'react';

import { CircleCheck } from 'lucide-react';

import { cn } from '../lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Renders the error styling and wires `aria-invalid`. */
  hasError?: boolean;
  /**
   * The value has been checked and is good: a teal border and a check mark.
   * Never the only signal — pair it with a message where it matters.
   */
  isValid?: boolean;
  /** A short fixed lead-in drawn inside the field, e.g. "₹" on amount fields. */
  prefix?: string;
}

/** The field's look, shared by Input and Textarea. */
function fieldClasses(hasError?: boolean, isValid?: boolean) {
  return [
    'bg-surface text-body w-full rounded-lg border px-3 py-2',
    'placeholder:text-muted-foreground',
    'duration-(--duration-fast) transition-[border-color,box-shadow]',
    'hover:border-foreground/40',
    // FOCUS: A BRAND BORDER AND A SOFT HALO (owner, 2026-12-02, with a
    // reference: "the border line of the input box design i want same"). The
    // 1px border turns `primary` (6.9:1 against the white field, so the change
    // is plain to see) and a 4px tint of it rings the field, in place of the
    // 2px outline. An error keeps its red border and a red halo; a valid field
    // keeps its teal.
    'focus-visible:outline-none focus-visible:ring-4',
    'disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:border-input',
    hasError
      ? 'border-destructive hover:border-destructive focus-visible:ring-destructive/15'
      : isValid
        ? 'border-success hover:border-success focus-visible:ring-success/15'
        : 'border-input focus-visible:border-primary focus-visible:ring-primary/15',
  ];
}

/**
 * Input. 44px high, 8px corners.
 *
 * States: default, hover (the border darkens), focus (brand ring), error
 * (`hasError`), valid (`isValid`), disabled. Helper and error text sit under
 * it in `FieldHint` / `FieldError`, never inside it.
 *
 * Note there is no placeholder-as-label affordance: placeholder text disappears
 * the moment the user types and is not read reliably by screen readers, so a
 * visible <Label> is always required (docs/design-system.md §5).
 */
/**
 * Whether a field is in error: `hasError`, or `aria-invalid` passed in (what
 * `fieldErrorProps` sets). Before 2026-12-02 only `hasError` drew the red
 * state, so a form that marked a field invalid for screen readers alone — the
 * checkout's — showed it in the brand colour.
 */
function inError(hasError: boolean | undefined, ariaInvalid: unknown): boolean {
  return Boolean(hasError) || ariaInvalid === true || ariaInvalid === 'true';
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, type = 'text', hasError: hasErrorProp, isValid, prefix, ...props },
  ref,
) {
  const hasError = inError(hasErrorProp, props['aria-invalid']);
  const field = (
    <input
      ref={ref}
      type={type}
      aria-invalid={hasError || undefined}
      className={cn(
        'flex h-11',
        fieldClasses(hasError, isValid),
        'file:text-body-sm file:border-0 file:bg-transparent file:font-medium',
        prefix && 'pl-8',
        isValid && !hasError && 'pr-10',
        className,
      )}
      {...props}
    />
  );
  if (!prefix && !(isValid && !hasError)) return field;
  return (
    <div className="relative w-full">
      {prefix ? (
        <span
          aria-hidden="true"
          className="text-muted-foreground text-body pointer-events-none absolute inset-y-0 left-3 flex items-center"
        >
          {prefix}
        </span>
      ) : null}
      {field}
      {isValid && !hasError ? (
        <CircleCheck
          aria-hidden="true"
          className="text-success pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2"
        />
      ) : null}
    </div>
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(function Textarea({ className, hasError: hasErrorProp, rows = 4, ...props }, ref) {
  const hasError = inError(hasErrorProp, props['aria-invalid']);
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={hasError || undefined}
      className={cn('flex min-h-24 resize-y', fieldClasses(hasError), className)}
      {...props}
    />
  );
});
