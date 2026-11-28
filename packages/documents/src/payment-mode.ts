/**
 * The mode of payment a receipt prints (owner, 2026-11-23): the METHOD only.
 *
 * An Indian receipt states how the money came in; it used to say "Online ·
 * Razorpay" whatever the donor used. The capture records Razorpay's method,
 * and this turns it into words through a closed map. Never the bank or wallet
 * name, a UPI id, a UTR or card digits — none of that is the receipt's
 * business, and some of it identifies the donor's account.
 */
const LABELS: Record<string, string> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net banking',
  wallet: 'Wallet',
};

/** "UPI", "Card", "Net banking", "Wallet" — or "Online" for anything else. */
export function paymentModeLabel(method: string | null | undefined): string {
  return (method && LABELS[method]) || 'Online';
}
