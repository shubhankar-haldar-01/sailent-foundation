import { Injectable } from '@nestjs/common';

import type { RazorpayPayment } from './razorpay.client.js';

/**
 * What became of a captured payment for an order that is not a donation.
 *
 *   booked  — the handler completed what the payment was for (a booking).
 *   already — it was already complete (the browser got there first).
 *
 * A payment that cannot be honoured is not an outcome: the handler throws
 * `PaymentMismatchException` with the reason, which the webhook stores as
 * `needs_review` for a person (Admin → Payment exceptions).
 */
export type CapturedOrderOutcome = 'booked' | 'already';

/** What reconciliation learned about a handler's waiting orders. */
export interface OrderReconciliation {
  checked: number;
  booked: number;
  flagged: number;
  abandoned: number;
}

/**
 * A kind of Razorpay order that is not a donation — today, a paid event's
 * booking (`EventRegistrationsService`, owner 2026-11-27).
 */
export interface CapturedOrderHandler {
  /**
   * Complete what `payment` paid for, if `orderId` is one of this handler's
   * orders; `null` when it is not. `payment` was fetched from Razorpay by the
   * caller, never taken from a request body.
   */
  handleCaptured(orderId: string, payment: RazorpayPayment): Promise<CapturedOrderOutcome | null>;
  /** Check this handler's orders still waiting for a payment (reconciliation). */
  reconcileWaiting(now: Date): Promise<OrderReconciliation>;
}

/**
 * Where non-donation order handlers are registered.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHY A REGISTRY, NOT AN IMPORT. The webhook and reconciliation live here, in
 * the donations module; event bookings live in the events module, which
 * imports this one (for `RazorpayClient`). Calling the events module from here
 * directly would make the two import each other. Instead the events module
 * registers its handler when it starts, and this module asks whoever is
 * registered — the dependency still points one way.
 * ══════════════════════════════════════════════════════════════════════════
 */
@Injectable()
export class PaymentOrderHandlers {
  private readonly handlers: CapturedOrderHandler[] = [];

  register(handler: CapturedOrderHandler): void {
    if (!this.handlers.includes(handler)) this.handlers.push(handler);
  }

  /** The first handler that recognises the order decides; `null` if none does. */
  async handleCaptured(
    orderId: string,
    payment: RazorpayPayment,
  ): Promise<CapturedOrderOutcome | null> {
    for (const handler of this.handlers) {
      const outcome = await handler.handleCaptured(orderId, payment);
      if (outcome) return outcome;
    }
    return null;
  }

  async reconcileWaiting(now: Date): Promise<OrderReconciliation> {
    const total: OrderReconciliation = { checked: 0, booked: 0, flagged: 0, abandoned: 0 };
    for (const handler of this.handlers) {
      const result = await handler.reconcileWaiting(now);
      total.checked += result.checked;
      total.booked += result.booked;
      total.flagged += result.flagged;
      total.abandoned += result.abandoned;
    }
    return total;
  }
}
