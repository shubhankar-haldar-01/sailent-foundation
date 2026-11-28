'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';

import { FieldError, Input, Label, cn, fieldErrorProps } from '@sailent/ui';
import { INDIAN_STATES, taxClaimSchema } from '@sailent/validation';

/**
 * The PAN and postal address of an 80G claim (owner, 2026-11-27) — what Form
 * 10BD reports for a donation. Shared by the checkout ("I want to claim 80G
 * tax relief") and the donation's claim page, with the shared rules.
 *
 * The inputs are named `claim-<field>` and read back with `readTaxClaim`.
 * Nothing here stores anything: the values live in the form until it is sent.
 */

export type TaxClaimField = 'pan' | 'addressLine1' | 'city' | 'state' | 'postalCode';
export type TaxClaimErrors = Partial<Record<TaxClaimField, string>>;

/** On-screen order, for focusing the first field that is wrong. */
export const TAX_CLAIM_FIELDS: TaxClaimField[] = [
  'pan',
  'addressLine1',
  'city',
  'state',
  'postalCode',
];

export const taxClaimFieldId = (field: TaxClaimField) => `claim-${field}`;

/** A claim as typed: strings, not yet checked. The API checks it again. */
export interface TaxClaimDraft {
  pan: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
}

/** The claim as typed, from the form. The PAN is upper-cased; the rest is trimmed. */
export function readTaxClaim(form: FormData): TaxClaimDraft {
  const value = (field: TaxClaimField) => String(form.get(taxClaimFieldId(field)) ?? '').trim();
  return {
    pan: value('pan').toUpperCase(),
    addressLine1: value('addressLine1'),
    city: value('city'),
    state: value('state'),
    postalCode: value('postalCode'),
  };
}

/** One field's rule — the same schema the API applies. */
export function taxClaimFieldError(field: TaxClaimField, value: string): string | null {
  const result = taxClaimSchema.shape[field].safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Check this');
}

/** Every field's error at once, keyed by field. */
export function taxClaimErrors(claim: TaxClaimDraft): TaxClaimErrors {
  const result = taxClaimSchema.safeParse(claim);
  if (result.success) return {};
  const errors: TaxClaimErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as TaxClaimField | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

/**
 * Server refusals of a claim (`taxClaim.pan`, `claim.postalCode`, …) as field
 * errors, so they appear under the field the donor has to fix.
 */
export function taxClaimErrorsFromServer(
  details: { field?: string; message?: string }[] | undefined,
): TaxClaimErrors {
  const errors: TaxClaimErrors = {};
  for (const detail of details ?? []) {
    const match = /^(?:taxClaim|claim)\.(\w+)$/.exec(detail.field ?? '');
    const field = match?.[1] as TaxClaimField | undefined;
    if (field && TAX_CLAIM_FIELDS.includes(field) && !errors[field]) {
      errors[field] = detail.message ?? 'Check this';
    }
  }
  return errors;
}

/** An empty claim, for a form that holds the values itself. */
export const EMPTY_TAX_CLAIM: TaxClaimDraft = {
  pan: '',
  addressLine1: '',
  city: '',
  state: '',
  postalCode: '',
};

export function TaxClaimFields({
  values,
  errors,
  disabled,
  onFieldBlur,
  onFieldChange,
}: {
  /**
   * The values, when the parent holds them (the checkout dialog, which keeps
   * them while Razorpay is open). Without it the fields keep their own values
   * and are read back with `readTaxClaim`.
   */
  values?: TaxClaimDraft;
  errors: TaxClaimErrors;
  disabled?: boolean;
  /** Called with the field's current value when it loses focus. */
  onFieldBlur?: (field: TaxClaimField, value: string) => void;
  /** Called with the field's current value as it changes. */
  onFieldChange?: (field: TaxClaimField, value: string) => void;
}) {
  const events = (field: TaxClaimField) => ({
    ...(values ? { value: values[field] } : {}),
    onBlur: (event: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) =>
      onFieldBlur?.(field, event.currentTarget.value),
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      onFieldChange?.(field, event.currentTarget.value),
  });
  const id = taxClaimFieldId;

  return (
    <div className="space-y-5">
      <ClaimField
        id={id('pan')}
        label="PAN"
        required
        error={errors.pan}
        hint="As on your PAN card, for example ABCDE1234F."
      >
        <Input
          id={id('pan')}
          name={id('pan')}
          required
          disabled={disabled}
          maxLength={10}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="uppercase"
          {...events('pan')}
          {...fieldErrorProps(id('pan'), errors.pan, `${id('pan')}-hint`)}
        />
      </ClaimField>

      {/* One address line (owner, 2026-11-27: no "Address line 2"). */}
      <ClaimField
        id={id('addressLine1')}
        label="Address"
        required
        error={errors.addressLine1}
        hint="House, street and area."
      >
        <Input
          id={id('addressLine1')}
          name={id('addressLine1')}
          required
          disabled={disabled}
          autoComplete="street-address"
          {...events('addressLine1')}
          {...fieldErrorProps(
            id('addressLine1'),
            errors.addressLine1,
            `${id('addressLine1')}-hint`,
          )}
        />
      </ClaimField>

      <div className="grid gap-5 sm:grid-cols-2">
        <ClaimField id={id('city')} label="City or town" required error={errors.city}>
          <Input
            id={id('city')}
            name={id('city')}
            required
            disabled={disabled}
            autoComplete="address-level2"
            {...events('city')}
            {...fieldErrorProps(id('city'), errors.city)}
          />
        </ClaimField>

        <ClaimField id={id('state')} label="State" required error={errors.state}>
          {/* A native select: the phone's own picker, and browser autofill. */}
          <div className="relative">
            <select
              id={id('state')}
              name={id('state')}
              required
              disabled={disabled}
              {...(values ? {} : { defaultValue: '' })}
              autoComplete="address-level1"
              className={cn(
                'bg-surface text-body h-11 w-full cursor-pointer appearance-none rounded-lg border px-3 pr-9',
                'duration-(--duration-fast) transition-[border-color,box-shadow,outline-color]',
                'hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-0',
                'disabled:bg-muted disabled:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-70',
                errors.state
                  ? 'border-destructive focus-visible:outline-destructive'
                  : 'border-input focus-visible:border-primary focus-visible:outline-primary',
              )}
              {...events('state')}
              {...fieldErrorProps(id('state'), errors.state)}
            >
              <option value="" disabled>
                Select state
              </option>
              {INDIAN_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2"
            />
          </div>
        </ClaimField>
      </div>

      <ClaimField id={id('postalCode')} label="PIN code" required error={errors.postalCode}>
        <Input
          id={id('postalCode')}
          name={id('postalCode')}
          required
          disabled={disabled}
          inputMode="numeric"
          maxLength={6}
          autoComplete="postal-code"
          className="sm:max-w-40"
          {...events('postalCode')}
          {...fieldErrorProps(id('postalCode'), errors.postalCode)}
        />
      </ClaimField>
    </div>
  );
}

function ClaimField({
  id,
  label,
  error,
  hint,
  required,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span className="text-destructive ml-0.5" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-caption text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <FieldError fieldId={id} error={error} />
    </div>
  );
}
