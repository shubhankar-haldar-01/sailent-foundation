import type { RegistrationDetails } from './communications.js';

/**
 * 80G claims on donations (owner, 2026-11-27).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * One set of rules for the API, the worker and the web app:
 *
 *  • WHICH YEAR a donation belongs to — the Indian financial year, April to
 *    March, IN INDIA TIME (a server in UTC would put a donation made at 00:30
 *    IST on 1 April in the year that has just ended).
 *  • WHETHER THE FOUNDATION CAN ACCEPT A CLAIM for that year — an 80G number
 *    is entered and, when its validity is entered too, the assessment year
 *    falls inside it. No claim is asked for, or accepted, otherwise.
 *  • UNTIL WHEN a PAN can be added to a donation — the Form 10BD deadline, 31
 *    May after the financial year ends, end of the day in India.
 * ══════════════════════════════════════════════════════════════════════════
 */

const IST_OFFSET_MS = 330 * 60_000;

/** The Indian financial year (its first calendar year) a moment falls in, in India time. */
export function indianFinancialYearOf(date: Date): number {
  const india = new Date(date.getTime() + IST_OFFSET_MS);
  // getUTCMonth() is zero-based: 3 is April.
  return india.getUTCMonth() >= 3 ? india.getUTCFullYear() : india.getUTCFullYear() - 1;
}

/** "2026-27" for 2026. The assessment year of FY 2026-27 is 2027-28. */
export function yearLabel(startYear: number): string {
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

/** The last moment a PAN can be added to a donation of financial year `fy`: 31 May of fy+1, 23:59:59.999 IST. */
export function form10BDDeadline(financialYear: number): Date {
  return new Date(Date.UTC(financialYear + 1, 4, 31, 23, 59, 59, 999) - IST_OFFSET_MS);
}

/** Whether a PAN can still be added to a donation of financial year `fy`. */
export function taxDetailsOpen(financialYear: number, now: Date = new Date()): boolean {
  return now.getTime() <= form10BDDeadline(financialYear).getTime();
}

/**
 * Whether the foundation can accept an 80G claim on a donation of financial
 * year `fy`, from its `registration_details` setting.
 *
 * An 80G number must be entered. When the approval's validity is entered as
 * assessment years ("2022-23" to "2026-27"), the donation's assessment year
 * (fy + 1) must fall inside it: a claim on a donation made after the approval
 * lapsed is a claim the foundation cannot support. A validity left blank is
 * not checked — the number alone is what Settings has always required.
 */
export function offers80GFrom(
  details:
    | Pick<RegistrationDetails, 'section80G' | 'section80GValidFromAY' | 'section80GValidUntilAY'>
    | null
    | undefined,
  financialYear: number,
): boolean {
  if (!details?.section80G?.trim()) return false;
  const assessmentYear = financialYear + 1;
  const from = details.section80GValidFromAY;
  const until = details.section80GValidUntilAY;
  if (from && assessmentYear < Number(from.slice(0, 4))) return false;
  if (until && assessmentYear > Number(until.slice(0, 4))) return false;
  return true;
}
