'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';

import {
  Alert,
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Skeleton,
  fieldErrorProps,
} from '@sailent/ui';
import { emailSchema } from '@sailent/validation';

import {
  TAX_CLAIM_FIELDS,
  TaxClaimFields,
  readTaxClaim,
  taxClaimErrors,
  taxClaimErrorsFromServer,
  taxClaimFieldError,
  taxClaimFieldId,
  type TaxClaimErrors,
  type TaxClaimField,
} from '@/components/donations/tax-claim-fields';
import { storedDonor } from '@/lib/payments/checkout-session';
import { useRevealResult } from '@/lib/ui/reveal-result';

interface DonationFacts {
  status: string;
  taxDetails: { recorded: boolean; canAdd: boolean; deadline: string } | null;
}

type View =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'unreachable' }
  | { kind: 'unpaid' }
  | { kind: 'recorded' }
  | { kind: 'unavailable'; deadline: string | null }
  | { kind: 'open'; deadline: string; receiptName: string | null; receiptNumber: string | null }
  | { kind: 'done' };

const DEADLINE_DATE = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  error?: { message?: string; details?: { field?: string; code?: string; message?: string }[] };
}

/**
 * "Claiming 80G? Add your PAN" — for a donation already paid (owner,
 * 2026-11-27), from its page or the link in the receipt email.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE LINK IS NOT ENOUGH. It travels in forwarded emails and in the QR code on
 * every receipt, so the donor also gives the email they donated with; the
 * server refuses anything else and locks the donation after five wrong ones.
 * Arriving straight from paying, this tab already knows it, so it is filled
 * in.
 *
 * RECORDED FOR FORM 10BD ONLY. The receipt already issued is not changed
 * (receipts freeze what they print) and nothing here shows a PAN back.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function TaxDetailsForm({ reference }: { reference: string }) {
  const [view, setView] = React.useState<View>({ kind: 'loading' });
  const [banner, setBanner] = React.useState<string | null>(null);
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [claimErrors, setClaimErrors] = React.useState<TaxClaimErrors>({});
  const [pending, setPending] = React.useState(false);
  const [email] = React.useState(() => storedDonor()?.email ?? '');
  const formRef = React.useRef<HTMLFormElement>(null);
  const resultRef = useRevealResult(view.kind === 'done' ? view : banner);

  const base = `/api/bff/donations/${encodeURIComponent(reference)}`;

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(base, { cache: 'no-store' });
        if (response.status === 404) return !cancelled && setView({ kind: 'missing' });
        const payload = (await response.json()) as ApiEnvelope<DonationFacts>;
        if (!payload.success || !payload.data) throw new Error('unreadable');
        const { status, taxDetails } = payload.data;
        if (status !== 'successful' || !taxDetails)
          return !cancelled && setView({ kind: 'unpaid' });
        if (taxDetails.recorded) return !cancelled && setView({ kind: 'recorded' });
        if (!taxDetails.canAdd) {
          return !cancelled && setView({ kind: 'unavailable', deadline: taxDetails.deadline });
        }
        // The name and number the receipt carries, to say whose PAN this is.
        const receipt = await fetch(`${base}/receipt`, { cache: 'no-store' })
          .then(
            (r) => r.json() as Promise<ApiEnvelope<{ donorName?: string; receiptNumber?: string }>>,
          )
          .catch(() => null);
        if (cancelled) return;
        setView({
          kind: 'open',
          deadline: taxDetails.deadline,
          receiptName: receipt?.data?.donorName ?? null,
          receiptNumber: receipt?.data?.receiptNumber ?? null,
        });
      } catch {
        if (!cancelled) setView({ kind: 'unreachable' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [base]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const givenEmail = String(form.get('email') ?? '').trim();
    const claim = readTaxClaim(form);

    const emailCheck = emailSchema.safeParse(givenEmail);
    const nextEmailError = emailCheck.success
      ? null
      : (emailCheck.error.issues[0]?.message ?? 'Enter a valid email address');
    const nextClaimErrors = taxClaimErrors(claim);
    setEmailError(nextEmailError);
    setClaimErrors(nextClaimErrors);
    const firstInvalid = nextEmailError
      ? 'email'
      : TAX_CLAIM_FIELDS.filter((field) => nextClaimErrors[field]).map(taxClaimFieldId)[0];
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#${firstInvalid}`)?.focus();
      return;
    }

    setPending(true);
    setBanner(null);
    try {
      const response = await fetch(`${base}/tax-details`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: givenEmail, claim }),
      });
      const payload = (await response.json().catch(() => ({}))) as ApiEnvelope<{
        recorded: boolean;
      }>;
      if (response.ok && payload.success) {
        setView({ kind: 'done' });
        return;
      }
      const details = payload.error?.details ?? [];
      // Recorded already — by an earlier press whose answer was lost, or before.
      if (response.status === 409 && details[0]?.code === 'already_recorded') {
        setView({ kind: 'recorded' });
        return;
      }
      const fromServer = taxClaimErrorsFromServer(details);
      setClaimErrors(fromServer);
      const emailDetail = details.find((detail) => detail.field === 'email');
      setEmailError(emailDetail?.message ?? null);
      setBanner(
        emailDetail
          ? 'Enter the email address you gave when you donated.'
          : Object.keys(fromServer).length > 0
            ? 'Check your PAN and address below.'
            : (details[0]?.message ??
              payload.error?.message ??
              'We couldn’t record your PAN. Please try again.'),
      );
    } catch {
      setBanner('We couldn’t reach our server. Please try again.');
    } finally {
      setPending(false);
    }
  }

  function onClaimBlur(field: TaxClaimField, value: string) {
    setClaimErrors((current) => ({
      ...current,
      [field]: taxClaimFieldError(field, value) ?? undefined,
    }));
  }

  function onClaimChange(field: TaxClaimField, value: string) {
    if (!claimErrors[field]) return;
    setClaimErrors((current) => ({
      ...current,
      [field]: taxClaimFieldError(field, value) ?? undefined,
    }));
  }

  const back = (
    <Button asChild variant="ghost" size="sm" className="-ml-2">
      <Link href={`/donation/${encodeURIComponent(reference)}`}>
        <ArrowLeft aria-hidden="true" />
        Back to your donation
      </Link>
    </Button>
  );

  if (view.kind === 'loading') {
    return (
      <Card className="space-y-4 p-6 md:p-8" aria-busy="true">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </Card>
    );
  }

  if (view.kind !== 'open') {
    const message: Record<Exclude<View['kind'], 'loading' | 'open'>, React.ReactNode> = {
      missing: 'We couldn’t find a donation with this reference. Check the link in your email.',
      unreachable: 'We couldn’t reach our server. Please refresh the page to try again.',
      unpaid: 'A PAN can be added once this donation has been paid.',
      recorded: (
        <>
          <strong>Your PAN is recorded for this donation.</strong> We’ll include it in our Form 10BD
          filing; your receipt stays as issued.
        </>
      ),
      unavailable:
        view.kind === 'unavailable' && view.deadline && Date.parse(view.deadline) < Date.now()
          ? `The deadline for adding a PAN to this donation (${DEADLINE_DATE.format(new Date(view.deadline))}) has passed. Please contact us.`
          : 'A PAN can’t be added to this donation here. If you think it should be, please contact us.',
      done: (
        <>
          <strong>Thank you — your PAN is recorded.</strong> We’ll include this donation in our
          annual Form 10BD filing, and the Income Tax Department then issues your Form 10BE. Your
          receipt stays as issued.
        </>
      ),
    };
    const success = view.kind === 'done' || view.kind === 'recorded';
    return (
      <Card className="p-6 md:p-8">
        {back}
        <h1 className="text-h3 mt-4 font-semibold">Add your PAN for 80G</h1>
        <div
          ref={view.kind === 'done' ? resultRef : undefined}
          role="status"
          className={`text-body-sm mt-4 flex items-start gap-2 rounded-lg border p-4 ${
            success
              ? 'border-success/30 bg-success-subtle text-foreground'
              : 'border-border bg-surface-sunken text-foreground'
          }`}
        >
          {success ? (
            <CheckCircle2 className="text-success mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : null}
          <p>{message[view.kind]}</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6 md:p-8">
      {back}
      <h1 className="text-h3 mt-4 font-semibold">Add your PAN for 80G</h1>
      <p className="text-body-sm text-muted-foreground mt-2">
        We report your PAN and address in our annual Form 10BD filing, so the Income Tax Department
        can issue your Form 10BE. Add them by{' '}
        <strong className="text-foreground">{DEADLINE_DATE.format(new Date(view.deadline))}</strong>
        . Your receipt
        {view.receiptNumber ? (
          <>
            {' '}
            (<span data-numeric="">{view.receiptNumber}</span>)
          </>
        ) : null}{' '}
        stays as issued.
      </p>
      {view.receiptName ? (
        <p className="text-body-sm mt-3">
          Name on your receipt: <strong>{view.receiptName}</strong>. If your PAN is in another name,
          please contact us instead.
        </p>
      ) : null}

      {banner ? (
        <Alert ref={resultRef} variant="destructive" role="alert" className="mt-5">
          <span>{banner}</span>
        </Alert>
      ) : null}

      <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email">
            Email you donated with
            <span className="text-destructive ml-0.5" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={pending}
            defaultValue={email}
            {...fieldErrorProps('email', emailError, 'email-hint')}
          />
          <p id="email-hint" className="text-caption text-muted-foreground">
            So we know it’s you. Your receipt was sent there.
          </p>
          <FieldError fieldId="email" error={emailError} />
        </div>

        <TaxClaimFields
          errors={claimErrors}
          disabled={pending}
          onFieldBlur={onClaimBlur}
          onFieldChange={onClaimChange}
        />

        <Button
          type="submit"
          variant="action"
          isLoading={pending}
          loadingText="Recording…"
          className="w-full sm:w-auto"
        >
          Record my PAN
        </Button>
      </form>
    </Card>
  );
}
