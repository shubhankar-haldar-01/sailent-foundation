'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { ArrowRight, Mail, Phone, User, type LucideIcon } from 'lucide-react';

import { Button, Input, Label } from '@sailent/ui';

import { AuthSteps } from '@/components/auth/auth-steps';
import { OtpInput } from '@/components/auth/otp-input';
import {
  requestSignUpCode,
  verifySignUpCode,
  type DonorSignUpState,
} from '@/lib/auth/donor-actions';

/** How long "Resend OTP" waits after a code is sent, as on sign-in. */
const RESEND_SECONDS = 30;

/** The card's two steps, as the step indicator names them. */
const SIGN_UP_STEPS = ['Details', 'OTP'] as const;

type FieldName = 'name' | 'email' | 'phone';

/** One labelled field with its leading icon and message, as in the sign-in card. */
function Field({
  id,
  label,
  icon: Icon,
  error,
  className,
  ...input
}: {
  id: FieldName;
  label: string;
  icon: LucideIcon;
  error?: string;
} & React.ComponentProps<typeof Input>) {
  return (
    <div className={className}>
      <Label htmlFor={id} className="text-foreground text-body-sm font-medium">
        {label}
      </Label>
      <div className="relative mt-1">
        <Icon
          aria-hidden="true"
          className="text-muted-foreground pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2"
          strokeWidth={1.7}
        />
        <Input
          id={id}
          name={id}
          hasError={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...input}
          className="text-body h-11 rounded-lg pl-11 pr-4"
        />
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-destructive text-caption mt-1.5">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Donor sign-up (owner, 2026-12-01: "complete the sign up page with field
 * name, email, phone"; AGENTS.md §11 item 27): the sign-in card's two steps,
 * Details then OTP.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE CODE PROVES THE MAILBOX, AND ONLY THEN IS THERE AN ACCOUNT. The first
 * step emails a 6-digit code; the second sends the three details back with
 * it, and the API opens the account and signs the person in.
 *
 * THE FIRST STEP SAYS NOTHING ABOUT WHO ALREADY HAS AN ACCOUNT (the owner's
 * choice). An address that has one is sent a sign-in code instead; the same
 * message shows either way, and that code signs its owner in, leaving the
 * account as it was.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Every input is controlled, so React's reset of a form after its action
 * never wipes what somebody typed. On the code step the three details fold
 * into one line, "Code sent to …", so the step fits one screen (owner,
 * 2026-12-01: "dont need to scroll"); "Change details?" opens them again.
 * For the same reason there is no privacy line in the card: the policy is
 * one link away in the site footer.
 *
 * The code is six boxes since 2026-12-19, as on sign-in (`OtpInput`; owner:
 * "the otp input box design should be in box design and add animation when
 * login button click after fill the otp"): a brand wave across them while the
 * code is checked, "Create account" with a spinner and "Checking…", and on a
 * refusal red boxes, one shake and the message, until the code is edited.
 */
export function DonorSignUpForm({ header }: { header?: React.ReactNode }) {
  const [requestState, requestAction, requesting] = useActionState<DonorSignUpState, FormData>(
    requestSignUpCode,
    {},
  );
  const [verifyState, verifyAction, verifying] = useActionState<DonorSignUpState, FormData>(
    verifySignUpCode,
    {},
  );

  const [values, setValues] = React.useState({ name: '', email: '', phone: '' });
  const [code, setCode] = React.useState('');
  const [editing, setEditing] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);
  /** The details the latest code was sent for; kept when a resend is refused. */
  const [sentFor, setSentFor] = React.useState<DonorSignUpState['details']>();
  /**
   * The code form's result as it stood when the latest code was sent, or when
   * the code was edited after a refusal: stale from then on.
   */
  const [staleVerify, setStaleVerify] = React.useState<DonorSignUpState | null>(null);

  const nameRef = React.useRef<HTMLInputElement>(null);
  const codeRef = React.useRef<HTMLInputElement>(null);
  const verifyRef = React.useRef(verifyState);
  const focusCodeRef = React.useRef(false);

  const onCodeStep = Boolean(sentFor) && !editing;

  React.useEffect(() => {
    verifyRef.current = verifyState;
  }, [verifyState]);

  // A code sent (or re-sent): hold the details, restart the wait, move to the code.
  React.useEffect(() => {
    setEditing(false);
    if (!requestState.sent || !requestState.details) return;
    setSentFor(requestState.details);
    setCode('');
    setStaleVerify(verifyRef.current);
    setCooldown(RESEND_SECONDS);
    focusCodeRef.current = true;
  }, [requestState]);

  React.useEffect(() => {
    if (!onCodeStep || !focusCodeRef.current) return;
    focusCodeRef.current = false;
    const field = codeRef.current;
    if (!field) return;
    field.focus({ preventScroll: true });
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    field.form?.scrollIntoView?.({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }, [onCodeStep, requestState]);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const changeDetails = () => {
    setEditing(true);
    setSentFor(undefined);
    setCooldown(0);
    setCode('');
    window.requestAnimationFrame(() => nameRef.current?.focus());
  };

  const set = (field: FieldName) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  const fieldErrors = editing ? undefined : requestState.fieldErrors;
  const requestError = editing ? undefined : requestState.error;
  const verifyError = verifyState !== staleVerify ? verifyState.error : undefined;

  return (
    <div>
      <AuthSteps steps={SIGN_UP_STEPS} current={onCodeStep ? 1 : 0} label="Sign-up steps" />
      {header ? <div className="mt-3">{header}</div> : null}

      <form id="sign-up-request" action={requestAction} noValidate className="mt-3 space-y-2.5">
        {onCodeStep && sentFor ? (
          <>
            {/* The details the code was sent for, carried by "Resend OTP". */}
            <input type="hidden" name="name" value={sentFor.name} />
            <input type="hidden" name="email" value={sentFor.email} />
            <input type="hidden" name="phone" value={sentFor.phone} />
            <div className="bg-muted/40 border-border flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg border px-3.5 py-2.5">
              <p role="status" className="text-muted-foreground text-body-sm leading-snug">
                Code sent to{' '}
                <strong className="text-foreground font-semibold [overflow-wrap:anywhere]">
                  {sentFor.email}
                </strong>
                . It expires in 10 minutes.
              </p>
              <button
                type="button"
                onClick={changeDetails}
                className="text-primary focus-visible:outline-ring text-caption rounded-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Change details?
              </button>
            </div>
          </>
        ) : (
          <>
            <Field
              ref={nameRef}
              id="name"
              label="Full name"
              icon={User}
              autoComplete="name"
              required
              value={values.name}
              onChange={set('name')}
              placeholder="Enter your full name"
              error={fieldErrors?.name}
            />
            <Field
              id="email"
              label="Email address"
              icon={Mail}
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={values.email}
              onChange={set('email')}
              placeholder="Enter your email address"
              error={fieldErrors?.email}
            />
            <Field
              id="phone"
              label="Phone number"
              icon={Phone}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={values.phone}
              onChange={set('phone')}
              placeholder="10-digit mobile number"
              error={fieldErrors?.phone}
            />
          </>
        )}

        {requestError ? (
          <p role="alert" className="text-destructive text-caption">
            {requestError}
          </p>
        ) : null}

        {onCodeStep ? null : (
          <Button
            type="submit"
            size="lg"
            disabled={requesting}
            className="mt-1 h-11 w-full text-base"
          >
            {requesting ? 'Sending…' : 'Send OTP'}
            <ArrowRight aria-hidden="true" />
          </Button>
        )}
      </form>

      {onCodeStep && sentFor ? (
        <form action={verifyAction} noValidate className="mt-3">
          <input type="hidden" name="name" value={sentFor.name} />
          <input type="hidden" name="email" value={sentFor.email} />
          <input type="hidden" name="phone" value={sentFor.phone} />

          <Label htmlFor="code" className="text-foreground text-body-sm font-medium">
            OTP
          </Label>
          <OtpInput
            ref={codeRef}
            id="code"
            name="code"
            required
            pattern="\d{6}"
            value={code}
            onValueChange={(digits) => {
              setCode(digits);
              // Editing after a refusal clears it: the boxes and the message.
              if (verifyError) setStaleVerify(verifyState);
            }}
            invalid={Boolean(verifyError)}
            checking={verifying}
            shakeKey={verifyError ? verifyState : undefined}
            aria-describedby={verifyError ? 'code-error' : undefined}
            className="mt-1"
          />
          {verifyError ? (
            <p id="code-error" role="alert" className="text-destructive text-caption mt-1.5">
              {verifyError}
            </p>
          ) : null}

          {/* While checking: a spinner and "Checking…", at full colour. */}
          <Button
            type="submit"
            size="lg"
            isLoading={verifying}
            loadingText="Checking…"
            loadingLabel=""
            className="mt-3 h-11 w-full text-base aria-busy:disabled:opacity-100"
          >
            Create account
            <ArrowRight aria-hidden="true" />
          </Button>
        </form>
      ) : null}

      {onCodeStep ? (
        <p className="text-muted-foreground text-caption mt-2 text-center">
          Didn&rsquo;t receive OTP?{' '}
          {cooldown > 0 ? (
            <span className="text-primary font-medium">Resend OTP in {cooldown}s</span>
          ) : (
            <button
              type="submit"
              form="sign-up-request"
              disabled={requesting}
              className="text-primary focus-visible:outline-ring rounded-sm font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
            >
              {requesting ? 'Sending…' : 'Resend OTP'}
            </button>
          )}
        </p>
      ) : null}
    </div>
  );
}
