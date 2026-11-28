import { sql } from 'drizzle-orm';

/**
 * A bound on how long a transaction waits for a row lock (2026-11-28).
 *
 * Run it as the FIRST statement of a transaction that takes row locks another
 * request may hold: `SET LOCAL` lasts until the transaction ends and never
 * leaks to the next user of the pooled connection. Past the limit Postgres
 * cancels the statement with SQLSTATE 55P03 (`lock_not_available`) and the
 * transaction rolls back, so nothing half-done is left behind. A request never
 * hangs because a colleague's save, or a suspension, is in progress.
 */
export const BOUNDED_LOCK_WAIT = sql`SET LOCAL lock_timeout = '5s'`;

/** True for Postgres's "could not obtain the lock in time" (SQLSTATE 55P03). */
export function isLockTimeout(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === '55P03'
  );
}
