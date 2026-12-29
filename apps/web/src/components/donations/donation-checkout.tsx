'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  CreditCard,
  Gift,
  Landmark,
  Lock,
  Mail,
  Phone,
  ReceiptText,
  RotateCw,
  UserRound,
  Wifi,
  X,
  type LucideIcon,
} from 'lucide-react';

import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  FieldError,
  Input,
  Label,
  Spinner,
  cn,
  fieldErrorProps,
  formatCurrency,
} from '@sailent/ui';
import { emailSchema, phoneSchema } from '@sailent/validation';

import {
  EMPTY_TAX_CLAIM,
  TAX_CLAIM_FIELDS,
  TaxClaimFields,
  taxClaimErrors,
  taxClaimErrorsFromServer,
  taxClaimFieldError,
  taxClaimFieldId,
  type TaxClaimDraft,
  type TaxClaimErrors,
  type TaxClaimField,
} from '@/components/donations/tax-claim-fields';
import { attemptFor, attemptKey, type CheckoutAttempt } from '@/lib/payments/checkout-attempt';
import {
  forgetAttempt,
  saveAttempt,
  saveDonor,
  selectionKey,
  storedAttempt,
  storedDonor,
  verdictFor,
  type CheckoutDonorDetails,
} from '@/lib/payments/checkout-session';
import {
  loadRazorpayScript,
  openRazorpayCheckout,
  type CheckoutHandoff,
} from '@/lib/payments/razorpay-checkout';
import { MediaFrame } from '@/components/media/media-frame';
import type { MediaRef } from '@/lib/mock/types';
import { useRevealResult } from '@/lib/ui/reveal-result';

export interface CheckoutSelection {
  campaignSlug: string;
  campaignTitle: string;
  items: { campaignProductId: string; quantity: number }[];
  customAmount: number;
  /** For display only. The server recomputes the figure it will charge. */
  displayTotal: number;
  /**
   * DISPLAY ONLY, for the summary: each item's name, quantity and line total
   * (paise). Never sent — the request carries ids and quantities, and the
   * server prices them.
   */
  lines?: { name: string; quantity: number; amount: number }[];
  /** The campaign's photograph, for the summary. */
  campaignImage?: MediaRef;
}

type Stage =
  | { kind: 'form' }
  | { kind: 'checking' }
  | { kind: 'creating' }
  | { kind: 'paying' }
  | { kind: 'verifying' }
  | { kind: 'error'; message: string; retryable: boolean; reference?: string };

/**
 * Razorpay closed without a payment: the donor closed it, or it reported a
 * failure (`reason`, Razorpay's own words). Shown as "Your donation was not
 * completed" until the donor tries again, goes back to the form, or leaves.
 */
interface NotCompleted {
  reason?: string;
  reference?: string;
}

type FieldName = 'name' | 'email' | 'phone';
const FIELD_ORDER: FieldName[] = ['name', 'email', 'phone'];

/** One field's rule; the same rules run again on the server. */
function validateField(field: FieldName, value: string): string | null {
  const trimmed = value.trim();
  if (field === 'name') return trimmed.length < 2 ? 'Enter your name' : null;
  if (field === 'email') {
    const result = emailSchema.safeParse(trimmed);
    return result.success ? null : (result.error.issues[0]?.message ?? 'Enter a valid email');
  }
  const result = phoneSchema.safeParse(trimmed);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Enter a valid mobile number');
}

/** The donation's status on the server, or `unreachable`. */
async function donationStatus(reference: string): Promise<string | null | 'unreachable'> {
  try {
    const response = await fetch(`/api/bff/donations/${encodeURIComponent(reference)}`, {
      cache: 'no-store',
    });
    if (response.status === 404) return null;
    const payload = (await response.json()) as { success?: boolean; data?: { status?: string } };
    return payload.success && payload.data?.status ? payload.data.status : 'unreachable';
  } catch {
    return 'unreachable';
  }
}

/**
 * Donor details, then payment.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE TOTAL ON SCREEN IS NOT THE TOTAL THAT IS CHARGED.
 *
 * `displayTotal` exists so the donor can see what they are agreeing to. What
 * they are actually charged comes back from the server, which recomputed it
 * from database prices, and the amount shown after this point is the server's.
 * The two agree because both run the same `summariseDonation` — but if they
 * ever disagreed, the server's figure is the one that is right.
 *
 * NOTHING HERE DECIDES THE OUTCOME. Razorpay's success callback carries a
 * signature made with a secret this browser has never seen; it is posted back
 * for the server to verify. A donor who edits this code can change what they
 * see and nothing else.
 *
 * THE WEBHOOK IS THE SAFETY NET. If verification fails here — a dropped
 * connection, a closed laptop — the donation is still recorded when Razorpay
 * calls the server directly. That is why a failed verification says the payment
 * may still complete rather than declaring it lost.
 *
 * NEVER TWICE (Phase 3 of the UI feedback system, 2026-11-19). A second press
 * of Pay while one is under way is ignored. An earlier attempt for the same
 * basket, remembered by this tab (`checkout-session.ts`), is checked with the
 * server before anything is created: paid goes to the receipt, still open
 * reopens the same order, finished starts afresh. Closing Razorpay, or a
 * decline Razorpay reports, is "Your donation was not completed" (owner,
 * 2026-11-28) — information, not an error — and the donor's details stay for
 * "Retry payment securely", which is exactly Pay again.
 * ══════════════════════════════════════════════════════════════════════════
 */
/** "3 items and ₹1,500 of your choice", for the summary under the title. */
function giftLine(selection: CheckoutSelection): string {
  const count = selection.items.reduce((sum, item) => sum + item.quantity, 0);
  const items = count > 0 ? `${count} ${count === 1 ? 'item' : 'items'}` : null;
  const custom =
    selection.customAmount > 0 ? `${formatCurrency(selection.customAmount)} of your choice` : null;
  if (items && custom) return `${items} and ${custom}`;
  return items ?? 'An amount of your choice';
}

/*
  THE CHECKOUT IS A DIALOG (owner, 2026-11-27: "when the donor clicks Donate it
  opens a modal… modern, elegant and trustworthy"; AGENTS.md §11 item 30). The
  amount and items are chosen on the campaign's card; "Donate ₹…" opens this.
  One column, centred, about 560px on a laptop; a full-screen sheet on a phone,
  with the title and the gift pinned at the top and Pay pinned at the foot.

  RAZORPAY CANNOT BE USED UNDER A MODAL. Its payment window is an iframe on
  the page, and a modal dialog makes everything outside itself inert. So while
  Razorpay is open (and while the server confirms) the dialog steps aside, and
  it comes back on a cancel or a failure with every value still in place —
  which is why the fields are held here rather than read from the form. The
  PAN is held in memory only, never in the tab's storage (item 29).
*/
/**
 * The dialog's close buttons (the form and "not completed"): a light round
 * button that turns the brand tint, with a brand ×, under the pointer (owner,
 * 2026-12-02: "add hower color in this cross button").
 */
const CLOSE_BUTTON =
  'text-muted-foreground hover:bg-primary/10 hover:text-primary active:bg-primary/15 -mr-2 -mt-1 shrink-0 rounded-full transition-colors';

/**
 * The two links in "By donating, you agree to …" (owner, 2026-12-02). Each
 * name stays on one line, so a phone breaks the sentence before "Privacy
 * policy", never inside it. NO UNDERLINE, at rest or under the pointer
 * (owner, the same day: "remove the underline on hover for both"): the
 * pointer darkens the violet instead, and the keyboard focus ring stays.
 */
const CONSENT_LINK =
  'text-primary hover:text-primary-hover focus-visible:outline-ring whitespace-nowrap rounded-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2';

export function DonationCheckout({
  selection,
  open,
  onOpenChange,
  offers80G = false,
  returnFocusTo,
  onChangeGift,
}: {
  selection: CheckoutSelection;
  /** The dialog is wanted on screen (it steps aside on its own while Razorpay is open). */
  open: boolean;
  /** "Change", ✕, Escape or the backdrop: back to the card, the basket kept. */
  onOpenChange: (open: boolean) => void;
  /**
   * The foundation can accept an 80G claim now (its 80G number is entered in
   * Settings and valid for this year): offer "I want to claim 80G tax relief".
   */
  offers80G?: boolean;
  /**
   * The control that opened the dialog, for when nothing was focused when it
   * opened — Safari does not focus a button on click. Focus returns there on
   * close.
   */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
  /**
   * "Change" has closed the dialog: the caller may take the donor to where the
   * gift is chosen (from the phone's Donate bar, the card further up the page)
   * and return true; otherwise focus goes back as on any close.
   */
  onChangeGift?: () => boolean;
}) {
  const router = useRouter();
  const [stage, setStage] = React.useState<Stage>({ kind: 'form' });
  // An error at the form is brought into view and focused.
  const resultRef = useRevealResult(stage.kind === 'error' ? stage : null);
  /*
    "Your donation was not completed" (owner, 2026-11-28, after a reference):
    the checkout becomes this screen when Razorpay is closed or reports a
    failure. It stays while "Retry payment securely" checks and reopens the
    same order; any other error goes back to the form with its own message.
  */
  const [notCompleted, setNotCompleted] = React.useState<NotCompleted | null>(null);
  const showNotCompleted = notCompleted !== null && stage.kind !== 'error';
  // Its heading is focused when it arrives: here when the dialog stayed open,
  // in `onOpenAutoFocus` when the dialog comes back from Razorpay.
  const notCompletedHeading = useRevealResult<HTMLHeadingElement>(notCompleted);
  // A field to focus once the form is back on screen ("Change your details").
  const focusOnForm = React.useRef<string | null>(null);
  const [details, setDetails] = React.useState<Record<FieldName, string>>({
    name: '',
    email: '',
    phone: '',
  });
  const [errors, setErrors] = React.useState<Partial<Record<FieldName, string>>>({});
  const [isAnonymous, setIsAnonymous] = React.useState(false);
  /*
    "I want to claim 80G tax relief" (owner, 2026-11-27). Off unless the donor
    turns it on, and never remembered: the PAN and address exist only in this
    component until they are sent, and never reach this tab's storage.
  */
  const [claim80G, setClaim80G] = React.useState(false);
  const [claim, setClaim] = React.useState(EMPTY_TAX_CLAIM);
  const [claimErrors, setClaimErrors] = React.useState<TaxClaimErrors>({});
  /*
    The current attempt: the donation and order already created for this exact
    request, reused when the donor tries again (Phase 11, `checkout-attempt.ts`),
    and remembered by this tab (`checkout-session.ts`).
  */
  const attemptRef = React.useRef<CheckoutAttempt | null>(null);
  const submitting = React.useRef(false);
  // The control that opened the dialog, to give focus back to when it closes.
  const returnFocus = React.useRef<HTMLElement | null>(null);
  /*
    "Wait, your support can still help" (owner, 2026-11-28, after a reference):
    ✕, Escape or the backdrop ask before the checkout closes. "Change" does not
    ask — it goes back to the card to change the gift, not away from giving.
  */
  const [confirmingLeave, setConfirmingLeave] = React.useState(false);
  const leaving = React.useRef(false);
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const formRef = React.useRef<HTMLFormElement>(null);
  /** Closed by "Change", so the caller can take the donor back to the gift. */
  const changing = React.useRef(false);
  const basket = React.useMemo(() => selectionKey(selection), [selection]);

  // Back on the form from "Your donation was not completed": the cursor goes
  // to the first field, or to the mistake a retry found.
  React.useEffect(() => {
    if (showNotCompleted || !focusOnForm.current) return;
    const input = formRef.current?.querySelector<HTMLElement>(`#${focusOnForm.current}`);
    focusOnForm.current = null;
    input?.scrollIntoView?.({ block: 'center' });
    input?.focus({ preventScroll: true });
  }, [showNotCompleted]);

  const busy =
    stage.kind === 'checking' ||
    stage.kind === 'creating' ||
    stage.kind === 'paying' ||
    stage.kind === 'verifying';
  // Razorpay's window, then the server's confirmation, have the screen.
  const handedOff = stage.kind === 'paying' || stage.kind === 'verifying';

  /*
    THE PHONE'S BOTTOM SHEET CAN BE PULLED DOWN BY ITS HANDLE (owner,
    2026-12-03: the checkout "like modal" on a phone). Dragged more than 96px,
    it asks before leaving, as ✕, Escape and the backdrop do; less, it settles
    back. Moved with `translate`, which composes with the arrival's
    `transform` rather than fighting it. The handle is decoration for
    assistive technology: ✕ is the way out it announces.
  */
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ startY: number; distance: number } | null>(null);
  const onHandlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (busy) return;
    drag.current = { startY: event.clientY, distance: 0 };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onHandlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const sheet = sheetRef.current;
    if (!drag.current || !sheet) return;
    drag.current.distance = Math.max(0, event.clientY - drag.current.startY);
    sheet.style.transition = 'none';
    sheet.style.translate = `0 ${drag.current.distance}px`;
  };
  const onHandlePointerEnd = () => {
    const sheet = sheetRef.current;
    const pulled = drag.current?.distance ?? 0;
    drag.current = null;
    if (!sheet) return;
    sheet.style.transition = 'translate 300ms cubic-bezier(0.32, 0.72, 0, 1)';
    sheet.style.translate = '';
    if (pulled > 96) askToLeave();
  };

  /** Paid or being confirmed: show the result, and never take a second payment. */
  const showResult = React.useCallback(
    (reference: string) => {
      router.replace(`/donation/${reference}`);
    },
    [router],
  );

  // On arrival: restore what this tab remembers, and settle an earlier attempt.
  React.useEffect(() => {
    let cancelled = false;
    const donor = storedDonor();
    if (donor) {
      // Only into empty fields: never over something typed in this visit.
      setDetails((current) => ({
        name: current.name || donor.name,
        email: current.email || donor.email,
        phone: current.phone || donor.phone,
      }));
      setIsAnonymous(donor.anonymous);
    }
    const earlier = storedAttempt(basket);
    if (!earlier?.handoff?.reference) return;
    const reference = earlier.handoff.reference;
    void donationStatus(reference).then((status) => {
      if (cancelled || status === 'unreachable') return;
      const verdict = verdictFor(status);
      if (verdict === 'show-result') {
        if (status === 'successful') forgetAttempt();
        showResult(reference);
      } else if (verdict === 'reopen') {
        attemptRef.current = earlier;
      } else {
        forgetAttempt();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [basket, showResult]);

  /*
    A field is checked when it is LEFT only once something has been typed in
    it. The dialog puts the cursor in "Full name" as it opens; leaving that
    untouched to turn on a switch is not a mistake, and an error appearing
    there would move the switch from under the pointer. Pay checks everything.
  */
  const typed = React.useRef(new Set<string>());

  function onFieldBlur(field: FieldName, value: string) {
    if (!typed.current.has(field) && !value.trim()) return;
    setErrors((current) => ({ ...current, [field]: validateField(field, value) ?? undefined }));
  }

  function onFieldChange(field: FieldName, value: string) {
    typed.current.add(field);
    setDetails((current) => ({ ...current, [field]: value }));
    // Corrected live once shown, so the donor sees the moment it is right.
    if (!errors[field]) return;
    setErrors((current) => ({ ...current, [field]: validateField(field, value) ?? undefined }));
  }

  function onClaimBlur(field: TaxClaimField, value: string) {
    if (!typed.current.has(`claim-${field}`) && !value.trim()) return;
    setClaimErrors((current) => ({
      ...current,
      [field]: taxClaimFieldError(field, value) ?? undefined,
    }));
  }

  function onClaimChange(field: TaxClaimField, value: string) {
    typed.current.add(`claim-${field}`);
    setClaim((current) => ({ ...current, [field]: value }));
    if (!claimErrors[field]) return;
    setClaimErrors((current) => ({
      ...current,
      [field]: taxClaimFieldError(field, value) ?? undefined,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // A second press before the first has finished does nothing.
    if (submitting.current) return;
    // Pay on the form is a fresh go: no earlier "not completed" screen to keep.
    setNotCompleted(null);
    void submit();
  }

  /** "Retry payment securely": exactly Pay, with what the donor typed. */
  function retryPayment() {
    if (submitting.current) return;
    void submit();
  }

  /** "Change your details": the form again, every value (the PAN too) kept. */
  function changeDetails() {
    focusOnForm.current = FIELD_ORDER[0]!;
    setNotCompleted(null);
  }

  /** Pay, from the form or from "Retry payment securely". */
  async function submit() {
    if (submitting.current) return;

    const donor = {
      name: details.name.trim(),
      email: details.email.trim(),
      phone: details.phone.trim(),
      anonymous: isAnonymous,
    };

    /**
     * Client-side validation is a COURTESY, and the same rules run on the
     * server. It exists so a typo is caught before a network round trip, not
     * because anything here is trusted.
     */
    const next: Partial<Record<FieldName, string>> = {};
    for (const field of FIELD_ORDER) {
      const error = validateField(field, donor[field]);
      if (error) next[field] = error;
    }
    setErrors(next);

    const typedClaim: TaxClaimDraft | undefined =
      offers80G && claim80G
        ? {
            pan: claim.pan.trim().toUpperCase(),
            addressLine1: claim.addressLine1.trim(),
            city: claim.city.trim(),
            state: claim.state.trim(),
            postalCode: claim.postalCode.trim(),
          }
        : undefined;
    const nextClaim = typedClaim ? taxClaimErrors(typedClaim) : {};
    setClaimErrors(nextClaim);

    const firstInvalid =
      FIELD_ORDER.find((field) => next[field]) ??
      TAX_CLAIM_FIELDS.filter((field) => nextClaim[field]).map(taxClaimFieldId)[0];
    if (firstInvalid) {
      if (showNotCompleted) {
        // A retry with something to correct: back to the form, at the mistake.
        focusOnForm.current = firstInvalid;
        setNotCompleted(null);
        return;
      }
      const input = formRef.current?.querySelector<HTMLElement>(`#${firstInvalid}`);
      input?.scrollIntoView?.({ block: 'center' });
      input?.focus({ preventScroll: true });
      return;
    }

    submitting.current = true;
    try {
      await pay(donor, typedClaim);
    } finally {
      submitting.current = false;
    }
  }

  async function pay(donor: CheckoutDonorDetails, claim?: TaxClaimDraft) {
    // The donor's contact only: an 80G claim is never kept in this tab.
    saveDonor(donor);

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStage({
        kind: 'error',
        message: 'You’re offline. Check your connection, then try again. Nothing has been charged.',
        retryable: true,
      });
      return;
    }

    const requestBody = {
      campaignSlug: selection.campaignSlug,
      items: selection.items,
      // Omitted rather than sent as zero, so a pure product donation is
      // typed `product` and not `hybrid`.
      ...(selection.customAmount > 0 ? { customAmount: selection.customAmount } : {}),
      donor,
      // Beside `donor`, not inside it, so the saved donor details never carry it.
      ...(claim ? { taxClaim: claim } : {}),
    };
    // Remembered by this tab, so keyed on the claim's digest, never the claim.
    const key = await attemptKey(requestBody);
    const attempt = attemptFor(attemptRef.current, key);
    attemptRef.current = attempt;

    // An earlier attempt for this request: ask the server what became of it first.
    if (attempt.handoff?.reference) {
      setStage({ kind: 'checking' });
      const status = await donationStatus(attempt.handoff.reference);
      if (status === 'unreachable') {
        setStage({
          kind: 'error',
          message: 'We could not reach our server. Nothing new has been charged.',
          retryable: true,
          reference: attempt.handoff.reference,
        });
        return;
      }
      const verdict = verdictFor(status);
      if (verdict === 'show-result') {
        showResult(attempt.handoff.reference);
        return;
      }
      if (verdict === 'start-afresh') {
        forgetAttempt();
        attemptRef.current = attemptFor(null, key);
        return pay(donor, claim);
      }
    }

    setStage({ kind: 'creating' });

    // The same request as last time reopens its order rather than creating a
    // second donation for it; otherwise the donation is created now.
    if (!attempt.handoff) {
      try {
        const response = await fetch('/api/bff/donations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': attempt.idempotencyKey,
          },
          body: JSON.stringify(requestBody),
        });

        const payload = (await response.json()) as {
          success: boolean;
          data?: CheckoutHandoff;
          error?: { message: string; details?: { field?: string; message?: string }[] };
        };

        if (!response.ok || !payload.success || !payload.data) {
          // A refused PAN or address is shown under its field too, the
          // values kept; the banner says what happened.
          const fromServer = taxClaimErrorsFromServer(payload.error?.details);
          if (Object.keys(fromServer).length > 0) {
            setClaimErrors(fromServer);
            setStage({
              kind: 'error',
              message: 'Check your PAN and address below. Nothing has been charged.',
              retryable: true,
            });
            return;
          }
          const detail = payload.error?.details?.[0]?.message;
          setStage({
            kind: 'error',
            message: detail ?? payload.error?.message ?? 'We could not start this donation.',
            retryable: true,
          });
          return;
        }

        attempt.handoff = payload.data;
        saveAttempt(basket, attempt);
      } catch {
        setStage({
          kind: 'error',
          message: 'We could not reach our server. Nothing has been charged.',
          retryable: true,
        });
        return;
      }
    }
    const handoff: CheckoutHandoff = attempt.handoff;

    try {
      await loadRazorpayScript();
    } catch {
      setStage({
        kind: 'error',
        message: 'The payment window could not load. Nothing has been charged.',
        retryable: true,
        reference: handoff.reference,
      });
      return;
    }

    setStage({ kind: 'paying' });
    const outcome = await openRazorpayCheckout(handoff);

    /*
      Closing the payment window is a normal thing to do, and is not an error;
      nor is a decline the donor can retry. Both are "Your donation was not
      completed" (owner, 2026-11-28), a decline with Razorpay's own words.
    */
    if (outcome.kind === 'dismissed' || outcome.kind === 'failed') {
      setNotCompleted({
        reason: outcome.kind === 'failed' ? outcome.reason : undefined,
        reference: handoff.reference,
      });
      setStage({ kind: 'form' });
      return;
    }

    setStage({ kind: 'verifying' });

    try {
      await fetch(`/api/bff/donations/${handoff.donationId}/verify-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(outcome.result),
      });
    } catch {
      // Unreachable: the status page asks again, and the webhook records it.
    }
    /**
     * Whatever verification said, the status page decides what to show. A
     * failed verification may still be a taken payment that Razorpay's
     * webhook records a moment later; calling it failed here would be a
     * guess, and the wrong guess makes somebody pay twice.
     */
    if (handoff.reference) router.push(`/donation/${handoff.reference}`);
  }

  const payLabel = `Pay ${formatCurrency(selection.displayTotal)}`;
  const busyLabel =
    stage.kind === 'checking'
      ? 'Checking…'
      : stage.kind === 'creating'
        ? 'Preparing your donation…'
        : stage.kind === 'paying'
          ? 'Waiting for payment…'
          : 'Confirming your payment…';
  const fieldEvents = (field: FieldName) => ({
    value: details[field],
    onBlur: (event: React.FocusEvent<HTMLInputElement>) =>
      onFieldBlur(field, event.currentTarget.value),
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      onFieldChange(field, event.currentTarget.value),
  });

  /** Closing is the donor's choice, except while a donation is being started. */
  function requestClose(next: boolean) {
    if (!next && busy) return;
    // Opened again from the card, the checkout starts at the form.
    if (!next) setNotCompleted(null);
    onOpenChange(next);
  }
  /** ✕, Escape or the backdrop: ask first. Never while a donation is being started. */
  function askToLeave() {
    if (busy) return;
    leaving.current = false;
    setConfirmingLeave(true);
  }
  function leaveCheckout() {
    leaving.current = true;
    setConfirmingLeave(false);
    requestClose(false);
  }
  const holdWhileBusy = (event: Event) => {
    if (busy) event.preventDefault();
  };

  const total = formatCurrency(selection.displayTotal);
  const changeButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={busy}
      onClick={() => {
        changing.current = true;
        requestClose(false);
      }}
      className="shrink-0"
    >
      Change
    </Button>
  );

  return (
    <>
      {stage.kind === 'verifying' ? (
        /*
          Full screen while the SERVER confirms. Nothing can be pressed, and
          the donor is told not to leave: the result is on its way.
        */
        <div
          role="status"
          aria-live="polite"
          className="bg-background/95 z-(--z-overlay) fixed inset-0 grid place-items-center p-6 backdrop-blur-sm"
        >
          <div className="max-w-sm text-center">
            <Spinner className="text-primary mx-auto size-8" />
            <p className="text-h3 mt-4 font-semibold">Confirming your payment…</p>
            <p className="text-body-sm text-muted-foreground mt-2">
              This usually takes a few seconds. Please don’t close or refresh this page.
            </p>
          </div>
        </div>
      ) : null}

      <Dialog
        open={open && !handedOff}
        onOpenChange={(next) => (next ? requestClose(true) : askToLeave())}
      >
        <DialogContent
          ref={sheetRef}
          showClose={false}
          // The dimmed page fades out as a phone's sheet goes down — not when
          // the checkout steps aside for Razorpay (see `sheet-out` in tokens.css).
          overlayClassName={cn(
            'overlay-in',
            !handedOff && 'max-sm:data-[state=closed]:overlay-out',
          )}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // "Change": the caller may take the donor back to the gift.
            if (changing.current) {
              changing.current = false;
              if (onChangeGift?.()) return;
            }
            // Stepping aside for Razorpay is not the donor leaving: no focus move.
            if (!handedOff) returnFocus.current?.focus();
          }}
          onEscapeKeyDown={holdWhileBusy}
          onInteractOutside={holdWhileBusy}
          onOpenAutoFocus={(event) => {
            /*
              Remember where the donor was — the card's Donate button — so
              closing puts them back there. Radix returns focus to a
              DialogTrigger, and this dialog has none: it is opened by the card.
              Not when it comes back from Razorpay, which leaves focus nowhere.
            */
            const active = document.activeElement;
            if (active instanceof HTMLElement && active !== document.body) {
              returnFocus.current = active;
            } else if (returnFocusTo?.current) {
              // Safari: the click did not focus the button; the card says which it was.
              returnFocus.current = returnFocusTo.current;
            }
            event.preventDefault();
            // Back from Razorpay without a payment: the screen's heading, so
            // it is read first.
            if (showNotCompleted) {
              notCompletedHeading.current?.focus();
              return;
            }
            /*
              ON A TOUCH SCREEN, NO FIELD IS FOCUSED (owner, 2026-12-04, with a
              screenshot of the keyboard up the moment the sheet opened: "jab
              tak input click ka na kare keyboard open na ho" — not until a
              field is tapped). A focused field brings up the keyboard, which
              covers half the sheet before the donor has read it. Focus goes
              to the dialog itself, so a screen reader still starts inside it
              and hears its title. With a mouse or keyboard, the first field
              still to fill, not the close button.
            */
            if (isTouchScreen()) {
              sheetRef.current?.focus({ preventScroll: true });
              return;
            }
            const first = FIELD_ORDER.find((field) => !details[field]) ?? 'name';
            formRef.current?.querySelector<HTMLInputElement>(`#${first}`)?.focus();
          }}
          className={cn(
            'gap-0 p-0 outline-none',
            /*
              On a phone, a BOTTOM SHEET over the dimmed page (owner,
              2026-12-03: "open the form smoothly … like modal"): its rounded
              top edge and a handle, as tall as what it holds and never more
              than 92% of the screen, so the page always shows above it; it
              rises in and, closing, goes back down. A centred card from
              `sm`, two columns from `lg`, as before.
            */
            'max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[92dvh] max-sm:rounded-t-[1.5rem]',
            // A hairline along its top edge, which keeps it apart from the dimmed page in dark mode.
            'max-sm:border-border max-sm:border-t',
            'sheet-in sm:dialog-in',
            !handedOff && 'max-sm:data-[state=closed]:sheet-out',
            'sm:max-h-[min(92dvh,56rem)] sm:max-w-[35rem] sm:rounded-2xl',
            // From a laptop: the form beside the gift (owner's reference, 2026-11-27).
            // "Compact summary" (owner, 2026-12-02): the summary column is narrower
            // now that it holds no large photograph.
            // 28rem: room for the summary card's three pills on one line.
            'lg:grid lg:max-w-[min(64rem,calc(100vw-2rem))] lg:grid-cols-[minmax(0,1fr)_28rem]',
            // The form scrolls its own middle; the "not completed" screen is
            // one column that scrolls as a whole below a laptop.
            showNotCompleted
              ? 'overflow-y-auto overscroll-contain lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden'
              : 'overflow-hidden',
            'sm:border-border shadow-(--shadow-elevated)',
          )}
        >
          {/* The sheet's handle, a phone only: pull it down to leave. */}
          <div
            aria-hidden="true"
            data-sheet-handle=""
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerEnd}
            onPointerCancel={onHandlePointerEnd}
            className="flex h-7 shrink-0 touch-none items-center justify-center sm:hidden"
          >
            <span className="bg-border-strong h-1 w-10 rounded-full" />
          </div>

          {showNotCompleted && notCompleted ? (
            <PaymentNotCompleted
              selection={selection}
              donorName={details.name.trim()}
              outcome={notCompleted}
              busy={busy}
              busyLabel={busyLabel}
              headingRef={notCompletedHeading}
              closeButtonRef={closeButtonRef}
              onClose={askToLeave}
              onRetry={retryPayment}
              onChangeDetails={changeDetails}
            />
          ) : null}

          {/* For assistive technology: what this dialog is for, in one sentence. */}
          {showNotCompleted ? null : (
            <DialogDescription className="sr-only">
              A one-time donation of {total} to {selection.campaignTitle}: {giftLine(selection)}.
            </DialogDescription>
          )}

          {/*
            ── The form ─────────────────────────────────────────────────────
            Not mounted while "not completed" shows: every value lives in
            this component's state (the PAN in memory only), so it comes back
            as it was.
          */}
          {showNotCompleted ? null : (
            /*
              ON A PHONE THE WHOLE FORM SCROLLS AS ONE (2026-12-04): the title,
              the gift and the fields together, with Pay held at the foot
              (`sticky`). With only the fields scrolling between a pinned top
              and foot, the keyboard — half the screen — left them no room at
              all (the owner's screenshot: "Full name" and then Pay). The
              scroll padding keeps a focused field clear of Pay. From `sm` the
              title and gift stay pinned and the fields scroll, as before.
            */
            <div className="flex min-h-0 flex-1 flex-col max-sm:scroll-pb-44 max-sm:overflow-y-auto max-sm:overscroll-contain lg:max-h-[min(92dvh,56rem)]">
              {/*
                COMPACT SUMMARY (owner, 2026-12-02: "does not look good and
                modern?"; chose "Compact summary"). The line about the details
                sits under the title, not a gap away; the close button is a
                light round one rather than a grey square.
              */}
              <div className="flex shrink-0 items-start gap-3 px-5 pb-1 pt-3 sm:px-8 sm:pt-7">
                <div className="min-w-0 flex-1">
                  <DialogTitle className="text-h3 font-normal">Complete your donation</DialogTitle>
                  <p className="text-body-sm text-muted-foreground mt-1">
                    We&rsquo;ll email your receipt. No account needed.
                  </p>
                </div>
                <Button
                  ref={closeButtonRef}
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={busy}
                  onClick={askToLeave}
                  // A violet hover (owner, 2026-12-02: "add hower color in this cross button").
                  className={CLOSE_BUTTON}
                  aria-label="Close"
                >
                  <X aria-hidden="true" />
                </Button>
              </div>

              {/* Below a laptop the gift sits here, compact; beside the form from `lg`. */}
              <div className="border-border shrink-0 border-b px-5 pb-4 pt-4 sm:px-8 lg:hidden">
                <div className="border-border flex items-center gap-3 rounded-xl border p-3">
                  <CampaignThumb selection={selection} className="size-12" />
                  <div className="min-w-0 flex-1">
                    <p className="text-body-sm line-clamp-1 font-medium">
                      {selection.campaignTitle}
                    </p>
                    <p className="text-caption text-muted-foreground">
                      <span data-numeric="" className="text-foreground font-semibold tabular-nums">
                        {total}
                      </span>{' '}
                      · One-time
                    </p>
                  </div>
                  {changeButton}
                </div>
              </div>

              <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="flex min-h-0 flex-1 flex-col max-sm:flex-none"
                noValidate
              >
                {/* The details: the only part that scrolls. */}
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 pt-5 max-sm:flex-none max-sm:overflow-visible sm:px-8">
                  {stage.kind === 'error' ? (
                    <Alert ref={resultRef} variant="destructive" role="alert" className="mb-5">
                      <span>{stage.message}</span>
                      {stage.reference ? (
                        <span className="text-caption mt-1 block">
                          Reference{' '}
                          <span data-numeric="" className="font-semibold">
                            {stage.reference}
                          </span>
                          . Your details are still here; you can try again.
                        </span>
                      ) : null}
                    </Alert>
                  ) : null}

                  <div className="space-y-4">
                    <Field id="name" label="Full name" error={errors.name} required>
                      <IconInput
                        icon={UserRound}
                        id="name"
                        name="name"
                        autoComplete="name"
                        required
                        disabled={busy}
                        {...fieldEvents('name')}
                        {...fieldErrorProps('name', errors.name)}
                      />
                    </Field>

                    {/* No notes under the fields: the line under the title says why. */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="email" label="Email" error={errors.email} required>
                        <IconInput
                          icon={Mail}
                          id="email"
                          name="email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          required
                          disabled={busy}
                          {...fieldEvents('email')}
                          {...fieldErrorProps('email', errors.email)}
                        />
                      </Field>

                      <Field id="phone" label="Mobile number" error={errors.phone} required>
                        <IconInput
                          icon={Phone}
                          id="phone"
                          name="phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          placeholder="10-digit number"
                          required
                          disabled={busy}
                          {...fieldEvents('phone')}
                          {...fieldErrorProps('phone', errors.phone)}
                        />
                      </Field>
                    </div>

                    {/*
                    The two choices, as plain as the owner's reference
                    (2026-11-27): a checkbox and a one-line label each, no box
                    around them. What a choice does is said when it is ticked —
                    the moment it matters — and the PAN fields open there too.
                  */}
                    <div className="space-y-3.5 pt-1">
                      <Choice
                        id="anonymous"
                        checked={isAnonymous}
                        onCheckedChange={setIsAnonymous}
                        disabled={busy}
                        label="Give anonymously"
                      />

                      {/*
                      THE 80G CLAIM, ONLY WHEN THE DONOR CHOOSES IT (owner,
                      2026-11-27, replacing "no tax-id field at checkout").
                      Offered only while the foundation's 80G registration is
                      entered and valid for this year. Off by default: most
                      donors never see a PAN field. When on, PAN and address
                      are required — what Form 10BD reports — sent beside the
                      donor's details, never stored in this tab.
                    */}
                      {offers80G ? (
                        <Choice
                          id="claim-80g"
                          checked={claim80G}
                          onCheckedChange={(checked) => {
                            setClaim80G(checked);
                            if (!checked) {
                              setClaimErrors({});
                              return;
                            }
                            // Bring the new fields into view; the cursor stays on the box.
                            requestAnimationFrame(() => {
                              const reduce = window.matchMedia?.(
                                '(prefers-reduced-motion: reduce)',
                              ).matches;
                              document.getElementById(taxClaimFieldId('pan'))?.scrollIntoView?.({
                                block: 'nearest',
                                behavior: reduce ? 'auto' : 'smooth',
                              });
                            });
                          }}
                          disabled={busy}
                          label="Claim 80G tax relief"
                          more={
                            claim80G ? (
                              <div className="mt-4 space-y-4">
                                <TaxClaimFields
                                  values={claim}
                                  errors={claimErrors}
                                  disabled={busy}
                                  onFieldBlur={onClaimBlur}
                                  onFieldChange={onClaimChange}
                                />
                                {/* Careful wording: relief comes through Form 10BE, after
                                  the annual filing — never from the receipt. Moved here
                                  from under the checkbox (2026-12-02). */}
                                <div className="space-y-1">
                                  <p className="text-caption text-muted-foreground">
                                    We report your PAN in our Form 10BD filing; you then receive
                                    Form 10BE.
                                  </p>
                                  <p className="text-caption text-muted-foreground flex items-start gap-1.5">
                                    <Lock
                                      className="text-success mt-0.5 size-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                    Your PAN is stored encrypted and shows only masked on your
                                    receipt.
                                  </p>
                                </div>
                              </div>
                            ) : null
                          }
                        />
                      ) : null}
                    </div>

                    {/*
                    NO REFUND WORDING. There is no published refund or cancellation
                    policy yet (DEVELOPMENT_STATUS.md §6), and Phase 9 keeps refund
                    terms off the site until there is (e2e/phase-9.spec.ts).
                  */}
                  </div>
                </div>

                {/* Pay, pinned at the foot, and one quiet line on what keeps it safe. */}
                <div className="border-border bg-surface shrink-0 border-t px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 max-sm:sticky max-sm:bottom-0 sm:px-8 sm:pb-6">
                  <Button
                    type="submit"
                    size="lg"
                    variant="action"
                    fullWidth
                    isLoading={busy}
                    loadingText={busyLabel}
                    loadingLabel={busyLabel}
                    className="h-13 text-base"
                  >
                    {payLabel}
                  </Button>
                  <p className="text-caption text-muted-foreground mt-3 flex items-center justify-center gap-1.5 text-center">
                    <Lock className="size-3.5 shrink-0" aria-hidden="true" />
                    {/* One line only (owner, 2026-12-02, of "We never see your card details.": "remove this"). */}
                    <span>Secured by Razorpay</span>
                  </p>
                  {/*
                  The site's own terms and privacy policy (owner, 2026-11-27).
                  In a new tab, so the dialog and what was typed stay put.
                  Violet and semibold with no underline (owner, 2026-12-02:
                  "remove the underlone ... and also make the color voilet";
                  then "remove the underline on hover for both"): the weight,
                  not the colour alone, sets them apart from the grey sentence.
                */}
                  <p className="text-caption text-muted-foreground mt-1.5 text-center">
                    By donating, you agree to our{' '}
                    <Link href="/terms" target="_blank" rel="noopener" className={CONSENT_LINK}>
                      Terms of use
                      <span className="sr-only"> (opens in a new tab)</span>
                    </Link>{' '}
                    and{' '}
                    <Link
                      href="/privacy-policy"
                      target="_blank"
                      rel="noopener"
                      className={CONSENT_LINK}
                    >
                      Privacy policy
                      <span className="sr-only"> (opens in a new tab)</span>
                    </Link>
                    .
                  </p>
                </div>
              </form>
            </div>
          )}

          {/*
            ── The gift, beside the form from `lg` ─────────────────────────
            THE OWNER'S REFERENCE (2026-12-02: "instead of gift it should same
            like the first image donation amount and also copy the first image
            design"): one card — a rounded photograph beside a small "Campaign"
            label and the title; a rule; an inner box, "Donation summary" with
            the total, each line ("Donation amount" for the amount of the
            donor's choice), a dashed rule and "Total payable"; then three pills.
            Adapted, as the checkout always was: sentence case; no "Platform
            support" line (the site charges no fee); no "Verified campaign"
            pill (no record backs it); 80G only while a claim can be made; and
            "Change", which the reference lacks, kept beside the label.
          */}
          {showNotCompleted ? null : (
            <aside
              aria-label="Your donation"
              className="border-border bg-surface-sunken hidden flex-col border-l p-6 lg:flex"
            >
              <div className="border-border bg-surface rounded-3xl border p-5 shadow-sm">
                <div className="flex items-center gap-4">
                  <CampaignThumb selection={selection} className="size-20 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-overline tracking-(--text-overline--letter-spacing) text-highlight-ink uppercase">
                        Campaign
                      </p>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        disabled={busy}
                        onClick={() => requestClose(false)}
                        className="text-caption h-auto px-0 font-semibold"
                      >
                        Change
                      </Button>
                    </div>
                    <p className="font-display text-body mt-0.5 line-clamp-3 font-semibold leading-snug">
                      {selection.campaignTitle}
                    </p>
                  </div>
                </div>

                <hr className="border-border my-4" />

                <div className="border-border rounded-2xl border p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-body font-medium">Donation summary</h3>
                    <p data-numeric="" className="text-body font-semibold tabular-nums">
                      {total}
                    </p>
                  </div>
                  <dl className="text-body-sm text-muted-foreground border-border mt-3 space-y-1.5 border-t pt-3">
                    {(selection.lines ?? []).map((line) => (
                      <div key={line.name} className="flex items-start justify-between gap-3">
                        <dt className="min-w-0">
                          {line.name}
                          <span className="tabular-nums"> × {line.quantity}</span>
                        </dt>
                        <dd data-numeric="" className="tabular-nums">
                          {formatCurrency(line.amount)}
                        </dd>
                      </div>
                    ))}
                    {selection.customAmount > 0 ? (
                      <div className="flex items-start justify-between gap-3">
                        <dt>Donation amount</dt>
                        <dd data-numeric="" className="tabular-nums">
                          {formatCurrency(selection.customAmount)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  <div className="border-border mt-3 flex items-baseline justify-between gap-3 border-t border-dashed pt-3">
                    <p className="text-body font-semibold">Total payable</p>
                    <p
                      data-numeric=""
                      className="font-display text-body-lg font-semibold tabular-nums"
                    >
                      {total}
                    </p>
                  </div>
                </div>

                {/* One line of pills: short labels ("Razorpay" is named under Pay). */}
                <ul aria-label="Why give here" className="mt-4 flex flex-wrap gap-1.5">
                  <Assurance icon={Lock}>Secure payment</Assurance>
                  <Assurance icon={ReceiptText}>Email receipt</Assurance>
                  {offers80G ? <Assurance icon={Gift}>80G tax relief</Assurance> : null}
                </ul>
              </div>
            </aside>
          )}
        </DialogContent>
      </Dialog>

      {/*
        LEAVING? (owner, 2026-11-28: "i want this type of alert when user click
        payment donation cross button", with a reference.) A small card over the
        checkout: the campaign's own photograph, one plain sentence of
        encouragement, and the two ways out. Adapted from the reference as the
        checkout itself was (item 30): sentence case, the Donate orange rather
        than amber for staying, no gradient glow. Staying is the default — it
        has the focus, and Escape or the backdrop mean "stay" here.
      */}
      <Dialog
        open={open && !handedOff && confirmingLeave}
        onOpenChange={(next) => {
          if (!next) setConfirmingLeave(false);
        }}
      >
        <DialogContent
          role="alertdialog"
          showClose={false}
          overlayClassName="overlay-in"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // Staying: back to the ✕ that asked. Leaving: the checkout puts the
            // donor back on the card's Donate button itself.
            if (!leaving.current) closeButtonRef.current?.focus();
          }}
          className={cn(
            'dialog-in items-center gap-0 text-center',
            // A centred card at every width — never the phone's full-screen sheet.
            'inset-auto left-1/2 top-1/2 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2',
            'max-w-[25rem] sm:max-w-[25rem]',
            'border-border rounded-2xl border sm:rounded-2xl',
            'px-6 pb-6 pt-8 sm:px-8 sm:pb-8 sm:pt-10',
            'shadow-(--shadow-elevated)',
          )}
        >
          <CampaignPortrait selection={selection} />
          <DialogTitle className="text-h3 mt-6 text-balance font-normal tracking-tight">
            Wait, your support can still help
          </DialogTitle>
          <DialogDescription className="text-body text-muted-foreground mt-3 text-pretty">
            You are one step away from supporting this campaign. Even a small contribution can
            create real impact.
          </DialogDescription>
          <div className="mt-8 flex w-full flex-col gap-3">
            <Button
              type="button"
              variant="action"
              size="lg"
              className="w-full"
              onClick={() => setConfirmingLeave(false)}
            >
              Continue donation
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={leaveCheckout}
            >
              Leave checkout
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * The campaign's photograph as a portrait in a circle, for the leave
 * confirmation: a hairline ring on white, the avatar shape the system keeps
 * for people and portraits. Decorative — the sentence beside it says what it is.
 */
function CampaignPortrait({ selection }: { selection: CheckoutSelection }) {
  return (
    <div className="border-border bg-surface shrink-0 rounded-full border p-1.5">
      <MediaFrame
        media={{ ...(selection.campaignImage ?? { seed: selection.campaignSlug }), alt: '' }}
        aspect="square"
        sizes="128px"
        className="size-24 rounded-full sm:size-28"
      />
    </div>
  );
}

/** The campaign's photograph, or its drawn placeholder. */
function CampaignThumb({
  selection,
  className,
}: {
  selection: CheckoutSelection;
  className?: string;
}) {
  return (
    <MediaFrame
      media={selection.campaignImage ?? { seed: selection.campaignSlug, alt: '' }}
      aspect="square"
      sizes="80px"
      className={cn('shrink-0 rounded-lg', className)}
    />
  );
}

/**
 * "Your donation was not completed" (owner, 2026-11-28: "when user close the
 * razorpay payment gateway page i want show this type page", with another
 * charity's page as the reference, aligned to this site).
 *
 * Inside the checkout, in place of the form: the status, then "Retry payment
 * securely" (the one orange action: Pay again, same order) and "Go to home";
 * beside it from `lg`, on the sunken panel, the campaign, what to try, and
 * where to get help. One column below `lg`, the status first. Adapted from the
 * reference deliberately: sentence case, no eyebrow labels over the cards,
 * "Contact us" (in a new tab, so the checkout and its values stay) rather than
 * a WhatsApp number the site does not have, and "Change your details" so a
 * retry never traps the donor away from the form.
 */
function PaymentNotCompleted({
  selection,
  donorName,
  outcome,
  busy,
  busyLabel,
  headingRef,
  closeButtonRef,
  onClose,
  onRetry,
  onChangeDetails,
}: {
  selection: CheckoutSelection;
  /** The name the donor typed, trimmed. */
  donorName: string;
  outcome: NotCompleted;
  /** A retry is being checked or started. */
  busy: boolean;
  busyLabel: string;
  headingRef: React.Ref<HTMLHeadingElement>;
  closeButtonRef: React.Ref<HTMLButtonElement>;
  /** ✕: asks first, as it does on the form. */
  onClose: () => void;
  onRetry: () => void;
  onChangeDetails: () => void;
}) {
  const what =
    'your payment could not be completed due to cancellation, a network issue or a bank decline.';
  return (
    <>
      {/* The status and ✕, pinned while the sheet scrolls on a phone. */}
      <div className="bg-surface sticky top-0 z-10 flex shrink-0 items-center justify-between gap-3 px-5 pb-1 pt-5 sm:px-8 sm:pt-7 lg:static lg:col-start-1 lg:row-start-1">
        <Badge variant="warning">
          <CircleAlert aria-hidden="true" />
          Payment not completed
        </Badge>
        <Button
          ref={closeButtonRef}
          type="button"
          variant="ghost"
          size="icon"
          disabled={busy}
          onClick={onClose}
          className={CLOSE_BUTTON}
          aria-label="Close"
        >
          <X aria-hidden="true" />
        </Button>
      </div>

      <div className="px-5 pb-8 pt-6 sm:px-8 lg:col-start-1 lg:row-start-2 lg:overflow-y-auto lg:pb-10 lg:pt-8">
        {/* Information, not an error: announced politely, as the cancel notice was. */}
        <div role="status">
          <span className="bg-warning-subtle text-warning-foreground grid size-14 place-items-center rounded-full">
            <CreditCard className="size-6" aria-hidden="true" />
          </span>
          {/* Focused on arrival (`onOpenAutoFocus`), so it is read first. */}
          <DialogTitle
            ref={headingRef}
            tabIndex={-1}
            className="text-h2 mt-5 text-balance font-normal outline-none"
          >
            Your donation was not completed
          </DialogTitle>
          <DialogDescription className="text-body text-muted-foreground mt-3 text-pretty">
            {donorName
              ? `Hi ${donorName}, ${what}`
              : `${what.charAt(0).toUpperCase()}${what.slice(1)}`}
          </DialogDescription>
          {outcome.reason ? (
            <p className="text-body-sm text-muted-foreground mt-2">
              Razorpay said: {outcome.reason}
            </p>
          ) : null}
          {outcome.reference ? (
            <p className="text-caption text-muted-foreground mt-3">
              Reference{' '}
              <span data-numeric="" className="text-foreground font-medium tabular-nums">
                {outcome.reference}
              </span>
            </p>
          ) : null}
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {/* Exactly Pay: the same checks, the same order, Razorpay again. */}
          <Button
            type="button"
            variant="action"
            size="lg"
            isLoading={busy}
            loadingText={busyLabel}
            loadingLabel={busyLabel}
            onClick={onRetry}
          >
            Retry payment securely
            <ArrowRight aria-hidden="true" />
          </Button>
          {busy ? (
            // Nothing to leave for while a retry is being started.
            <Button type="button" variant="outline" size="lg" disabled>
              Go to home
            </Button>
          ) : (
            <Button asChild variant="outline" size="lg">
              <Link href="/">Go to home</Link>
            </Button>
          )}
        </div>
        {/* Quiet, and lined up with the buttons above: a text button. */}
        <Button
          type="button"
          variant="link"
          disabled={busy}
          onClick={onChangeDetails}
          className="text-muted-foreground hover:text-foreground mt-2 h-11 w-full px-0 sm:w-auto"
        >
          Change your details
        </Button>
      </div>

      {/*
        What to try, and where to ask: white cards on the sunken panel beside
        the status from `lg` (as the gift card is on the form), under it below.
      */}
      <div className="border-border bg-surface-sunken flex grow flex-col gap-4 border-t px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 sm:px-8 sm:pb-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[min(92dvh,56rem)] lg:overflow-y-auto lg:border-l lg:border-t-0 lg:p-6">
        <div className="border-border bg-surface hidden items-center gap-4 rounded-xl border p-4 lg:flex">
          <CampaignThumb selection={selection} className="size-16" />
          <div className="min-w-0 flex-1">
            <p className="text-body-sm line-clamp-2 font-semibold leading-snug">
              {selection.campaignTitle}
            </p>
            <p className="text-caption text-muted-foreground mt-1">
              <span data-numeric="" className="text-foreground font-semibold tabular-nums">
                {formatCurrency(selection.displayTotal)}
              </span>{' '}
              · One-time
            </p>
          </div>
        </div>

        <div className="border-border bg-surface rounded-xl border p-5">
          <h3 className="text-body font-medium">What can you do now?</h3>
          <ul className="mt-4 space-y-3">
            <NextStep icon={RotateCw}>Try again with UPI, card or net banking.</NextStep>
            <NextStep icon={Wifi}>Check your internet connection before retrying.</NextStep>
            <NextStep icon={Landmark}>
              If your bank declined it, use a different payment method.
            </NextStep>
          </ul>
        </div>

        <div className="border-border bg-surface flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl border p-5">
          <div>
            <h3 className="text-body font-medium">Need help?</h3>
            <p className="text-body-sm text-muted-foreground mt-0.5">Our team can assist you.</p>
          </div>
          {/* In a new tab, so the checkout and what was typed stay put. */}
          <Button asChild variant="secondary">
            <Link href="/contact" target="_blank" rel="noopener noreferrer">
              Contact us
              <ArrowUpRight aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}

/** One thing to try, its icon in a green-tint disc. */
function NextStep({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <li className="text-body-sm flex items-center gap-3">
      <span className="bg-primary-soft text-primary grid size-9 shrink-0 place-items-center rounded-full">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

/**
 * One assurance, as a soft pill in the card (the owner's reference,
 * 2026-12-02): a warm tint, a brand icon and a short bold label. A fact, not a
 * control — nothing changes on hover.
 */
function Assurance({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <li className="bg-highlight-soft text-foreground inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[0.6875rem] font-semibold">
      <Icon className="text-primary size-3 shrink-0" aria-hidden="true" />
      {children}
    </li>
  );
}

/**
 * One choice: a checkbox and a one-line label — the whole label is the target
 * — and, once ticked, one line saying exactly what it does and anything it
 * opens (the 80G fields). Nothing to read until it is chosen.
 */
function Choice({
  id,
  checked,
  onCheckedChange,
  disabled,
  label,
  more,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  /** What ticking opens below the row (the 80G fields). */
  more?: React.ReactNode;
}) {
  /*
    ONE ROW: the box and its label, nothing under it (owner, 2026-12-02, with a
    reference: "the text of mine checkbox should same in single row and
    minimal"). The explanation lines that appeared when ticked are gone; the
    80G one now sits with the PAN fields it explains.
  */
  return (
    <div>
      <div className="flex items-center gap-3">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(value) => onCheckedChange(value === true)}
          disabled={disabled}
        />
        <Label htmlFor={id} className="text-body-sm cursor-pointer font-normal leading-snug">
          {label}
        </Label>
      </div>
      {checked ? more : null}
    </div>
  );
}

/** An input with a leading icon, 48px tall, like the sign-in card's. */
function IconInput({
  icon: Icon,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { icon: typeof Mail }) {
  return (
    <div className="relative">
      <Icon
        className="text-muted-foreground pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2"
        aria-hidden="true"
      />
      <Input className={cn('h-12 pl-11', className)} {...props} />
    </div>
  );
}

function Field({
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
      {/* Linked to the input (`fieldErrorProps`), so it is read with the field. */}
      <FieldError fieldId={id} error={error} />
    </div>
  );
}

/** A phone or tablet: its main pointer is a finger, and a focused field brings up its keyboard. */
function isTouchScreen() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
}
