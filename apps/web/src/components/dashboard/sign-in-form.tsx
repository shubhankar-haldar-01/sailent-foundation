'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { ArrowRight, Mail } from 'lucide-react';

import { Button, Input, Label, cn } from '@sailent/ui';

import { AuthSteps } from '@/components/auth/auth-steps';
import { OtpInput } from '@/components/auth/otp-input';
import {
  requestSignInCode,
  verifySignInCode,
  type DonorSignInState,
} from '@/lib/auth/donor-actions';

/** How long "Resend OTP" (and "Send OTP" again) waits after a code is sent. */
const RESEND_SECONDS = 30;

/** The card's two steps, as the step indicator names them. */
const SIGN_IN_STEPS = ['Email', 'OTP'] as const;

/**
 * Donor sign-in: an email address and the one-time code sent to it, in one
 * card headed by the two steps — Email, then OTP — that fill as the donor
 * moves on (the owner's two-step card, 2026-11-23). The page's heading sits
 * under the steps, passed in as `header`.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * NO PASSWORD EXISTS (decision A8). Donors authenticate with a six-digit code
 * emailed to an address the foundation already holds: from a donation, an
 * event registration, or the sign-up form (since 2026-12-01).
 *
 * THE FIRST STEP ALWAYS ADVANCES. The API answers identically whether or not
 * the address belongs to anyone, because anything else would make this a way
 * to ask "has this person donated?". The form says only "if this address
 * matches…" either way.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Two forms, because there are two actions: the address form (also how a code
 * is re-sent) and the code form. The code form appears only once a code has
 * been sent (owner request, 2026-10-08), and focus moves into it. Both inputs
 * are controlled, so React's reset of a form after its action never wipes what
 * somebody typed.
 *
 * THE CODE IS SIX BOXES SINCE 2026-12-19 (owner: "the otp input box design
 * should be in box design and add animation when login button click after
 * fill the otp"; chose "Wave, shake on error"): `OtpInput`. While the code is
 * checked a soft brand wave runs across the boxes and "Login" shows a spinner
 * and "Checking…"; a refused code turns the boxes red and shakes the row once,
 * and the message shows under them until the code is edited. A good code
 * signs in and the page moves on (the action redirects), the wave running
 * until it does.
 */
export function DonorSignInForm({ next, header }: { next?: string; header?: React.ReactNode }) {
  const [requestState, requestAction, requesting] = useActionState<DonorSignInState, FormData>(
    requestSignInCode,
    {},
  );
  const [verifyState, verifyAction, verifying] = useActionState<DonorSignInState, FormData>(
    verifySignInCode,
    {},
  );

  const [email, setEmail] = React.useState('');
  const [code, setCode] = React.useState('');
  /** "Use a different email?" — back to the address field. */
  const [changingEmail, setChangingEmail] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);
  /** A message from this component itself (an empty field), before any request. */
  const [localError, setLocalError] = React.useState<string | null>(null);
  /**
   * The code form's result as it stood when the latest code was sent, or when
   * the code was edited after a refusal — stale from then on.
   */
  const [staleVerify, setStaleVerify] = React.useState<DonorSignInState | null>(null);

  const emailRef = React.useRef<HTMLInputElement>(null);
  const codeRef = React.useRef<HTMLInputElement>(null);
  const verifyRef = React.useRef(verifyState);
  /** Set when a code has just been sent: focus the code field once it is on screen. */
  const focusCodeRef = React.useRef(false);

  /*
    The address the last code went to. Kept when a later "Resend OTP" is
    refused (too many requests), so the code step — and the code already
    emailed, valid for 10 minutes — stays usable instead of vanishing. Cleared
    only when the donor chooses a different address.
  */
  const [lastSentTo, setLastSentTo] = React.useState<string | undefined>();
  const sentTo = requestState.sent ? requestState.email : lastSentTo;
  const onCodeStep = Boolean(sentTo) && !changingEmail;
  /** The address the code form signs in with: the one a code went to, or the one being typed. */
  const signInEmail = onCodeStep ? (sentTo ?? '') : email;

  // Declared before the effect below, so it has the latest result when that runs.
  React.useEffect(() => {
    verifyRef.current = verifyState;
  }, [verifyState]);

  // Every answer from the address form: leave "changing" mode. A code sent
  // (or re-sent): hold the address, restart the wait, clear the old code and
  // its message, and move to the code field.
  React.useEffect(() => {
    setChangingEmail(false);
    if (!requestState.sent || !requestState.email || requestState.error) return;
    setLastSentTo(requestState.email);
    setEmail(requestState.email);
    setCode('');
    setLocalError(null);
    setStaleVerify(verifyRef.current);
    setCooldown(RESEND_SECONDS);
    focusCodeRef.current = true;
  }, [requestState]);

  // The code field exists only on the code step, so focus it once that renders —
  // and bring its whole form into view, "Login" included: focusing alone scrolls
  // only as far as the field, which left the button under the fold on a laptop.
  React.useEffect(() => {
    if (!onCodeStep || !focusCodeRef.current) return;
    focusCodeRef.current = false;
    const field = codeRef.current;
    if (!field) return;
    field.focus({ preventScroll: true });
    // Both guarded: neither exists in every browser (nor in jsdom).
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    field.form?.scrollIntoView?.({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }, [onCodeStep, requestState]);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const chooseDifferentEmail = () => {
    setChangingEmail(true);
    setLastSentTo(undefined);
    setCooldown(0);
    setCode('');
    setLocalError(null);
    // Once the field is editable again.
    window.requestAnimationFrame(() => emailRef.current?.focus());
  };

  /** The code form needs an address; say so here rather than after a round trip. */
  const checkBeforeLogin = (event: React.FormEvent<HTMLFormElement>) => {
    if (!signInEmail.trim()) {
      event.preventDefault();
      setLocalError('Enter your email address first, then the code we send to it.');
      emailRef.current?.focus();
    } else {
      setLocalError(null);
    }
  };

  const requestError = changingEmail ? undefined : requestState.error;
  const verifyError = verifyState !== staleVerify ? verifyState.error : undefined;

  return (
    <div>
      <AuthSteps steps={SIGN_IN_STEPS} current={onCodeStep ? 1 : 0} label="Sign-in steps" />
      {header ? <div className="mt-3">{header}</div> : null}

      <form id="sign-in-request" action={requestAction} noValidate className="mt-3">
        <div className="flex items-baseline justify-between gap-4">
          <Label htmlFor="email" className="text-foreground text-body-sm font-medium">
            Email address
          </Label>
          {onCodeStep ? (
            <button
              type="button"
              onClick={chooseDifferentEmail}
              className="text-primary focus-visible:outline-ring text-caption rounded-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Use a different email?
            </button>
          ) : null}
        </div>
        <div className="relative mt-1">
          <Mail
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2"
            strokeWidth={1.7}
          />
          <Input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            readOnly={onCodeStep}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email address"
            hasError={Boolean(requestError || localError)}
            aria-describedby={
              requestError || localError ? 'email-error' : onCodeStep ? 'email-sent' : undefined
            }
            className={cn(
              'text-body h-11 rounded-lg pl-11 pr-4',
              onCodeStep && 'bg-muted/40 text-foreground/80',
            )}
          />
        </div>

        {requestError || localError ? (
          <p id="email-error" role="alert" className="text-destructive text-caption mt-1.5">
            {requestError ?? localError}
          </p>
        ) : null}
        {onCodeStep && !requestError ? (
          <p
            id="email-sent"
            role="status"
            className="text-muted-foreground text-body-sm mt-2 leading-relaxed"
          >
            If <strong className="text-foreground font-semibold">{sentTo}</strong> has an account, a{' '}
            <span className="whitespace-nowrap">6-digit</span> code is on its way. It expires in 10
            minutes.
          </p>
        ) : null}

        {/* Once a code is out, "Resend OTP" below does this job; the button would
            only push the code field down. */}
        {onCodeStep ? null : (
          <Button
            type="submit"
            size="lg"
            disabled={requesting}
            className="mt-3 h-11 w-full text-base"
          >
            {requesting ? 'Sending…' : 'Send OTP'}
            <ArrowRight aria-hidden="true" />
          </Button>
        )}
      </form>

      {/* The code step: shown once a code has been sent. */}
      {onCodeStep ? (
        <>
          {/* The step indicator above now says "OTP"; no divider is needed to announce it. */}
          <form action={verifyAction} onSubmit={checkBeforeLogin} noValidate className="mt-3">
            <input type="hidden" name="email" value={signInEmail} />
            {/*
          Where to go once the code is accepted — e.g. straight back to the event
          someone was trying to register for. The action validates the shape of
          this before redirecting; it arrives from a query string and is therefore
          attacker-controlled. See `safeReturnPath`.
        */}
            {next ? <input type="hidden" name="next" value={next} /> : null}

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

            {/* While checking: a spinner and "Checking…", at full colour (the
                width is held; a second press cannot submit twice). */}
            <Button
              type="submit"
              size="lg"
              isLoading={verifying}
              loadingText="Checking…"
              loadingLabel=""
              className="mt-3 h-11 w-full text-base aria-busy:disabled:opacity-100"
            >
              Login
              <ArrowRight aria-hidden="true" />
            </Button>
          </form>
        </>
      ) : null}

      {onCodeStep ? (
        <p className="text-muted-foreground text-caption mt-2 text-center">
          Didn&rsquo;t receive OTP?{' '}
          {cooldown > 0 ? (
            <span className="text-primary font-medium">Resend OTP in {cooldown}s</span>
          ) : (
            <button
              type="submit"
              form="sign-in-request"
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
