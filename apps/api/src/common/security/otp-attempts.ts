import { sql, type SQL } from 'drizzle-orm';

/** The least of a Drizzle database (or transaction) this needs. */
interface ExecutesSql {
  execute(query: SQL): Promise<{ rows?: unknown[] }>;
}

/**
 * Claim one guess on a one-time code — atomically, BEFORE the guess is compared
 * (2026-11-27).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHY ONE STATEMENT. The old pattern read `attempts`, compared the code, then
 * wrote `attempts + 1` from what it had read. Ten wrong guesses sent at the
 * same moment all read 0, all passed the "fewer than five" check, all were
 * judged, and all wrote 1: a five-try limit that allowed ten (or a hundred).
 *
 * This UPDATE increments only while the code is unspent and under the limit,
 * and its row count is the answer. Postgres serialises the increments on the
 * row, so however many guesses arrive at once, at most `max` are ever
 * compared; the rest are refused before anyone looks at the code.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * A correct guess also spends an attempt — it consumes the code anyway.
 */
export async function claimOtpAttempt(
  db: ExecutesSql,
  otpId: string,
  max: number,
): Promise<boolean> {
  const claimed = await db.execute(sql`
    UPDATE otp_codes
       SET attempts = attempts + 1
     WHERE id = ${otpId}::uuid
       AND attempts < ${max}
       AND consumed_at IS NULL
    RETURNING id
  `);
  return (claimed.rows?.length ?? 0) > 0;
}
