import { sql, type SQL } from 'drizzle-orm';

import { BOUNDED_LOCK_WAIT } from '../utils/lock-timeout.js';

/** The least of a Drizzle database (or transaction) this needs. */
interface ExecutesSql {
  execute(query: SQL): Promise<{ rows?: unknown[] }>;
}

/** The least of a Drizzle database the claim needs: it runs in its own transaction. */
interface RunsTransactions extends ExecutesSql {
  transaction<T>(run: (tx: ExecutesSql) => Promise<T>): Promise<T>;
}

/** One claimed try at a staff password. */
export interface LoginAttemptClaim {
  /**
   * The account's count after this claim: every try counted since the last
   * successful sign-in, up to and including this one. A sign-in subtracts it
   * (see `completeLoginAttempt`).
   */
  ordinal: number;
  /** True when this claim reached the limit and set the lock itself. */
  lockedByThisClaim: boolean;
  /** The hash to check the password against, as it stood when the try was claimed. */
  passwordHash: string | null;
  /** The account's status when the try was claimed. */
  status: string;
}

export interface LoginAttemptLimits {
  /** Tries counted before the account locks. */
  max: number;
  /** How long a lock lasts. */
  lockoutMinutes: number;
  /**
   * How long a refused claim may wait for a lock that a try still being
   * checked may lift. 0, the default, refuses at once.
   */
  waitMs?: number;
}

/** How often a waiting claim tries again. */
const RETRY_MS = 100;

/**
 * A lock younger than this may belong to a try still being checked, which a
 * right password would lift. An older one is a real lockout.
 */
const FRESH_LOCK_SECONDS = 10;

/**
 * Claim one try at a staff password — atomically, BEFORE the password is
 * checked (2026-11-28).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHY ONE STATEMENT. Sign-in used to read `failed_login_count`, check the
 * password, then write back the count it had read plus one. Ten wrong
 * passwords sent at the same moment all read 0, all passed the lock check, all
 * had their password checked, and all wrote 1: the five-try lockout allowed
 * ten (or a hundred), and the lock never arrived. A late write could even
 * erase a lock another request had just set.
 *
 * This UPDATE counts the try and, on the fifth, sets the lock in the same
 * statement, and only while the account is not locked. Postgres serialises
 * the updates on the row: under READ COMMITTED a waiting UPDATE re-checks its
 * WHERE against the newest version of the row, so once the fifth claim has
 * set the lock, every other claim finds the account locked. However many
 * guesses arrive at once, at most five passwords are ever checked.
 *
 * Every expression reads only the target row. A FROM or a CTE that re-read
 * `users` would see the snapshot taken when the statement started, not the
 * newest version, and the count could be wrong again.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * The sequential rule is unchanged: the count survives an expired lock, so
 * after a lock ends one more wrong password locks again, until a right one
 * clears the count. A lock an administrator clears by hand (`locked_until =
 * NULL`) unlocks at once, whatever the count says.
 *
 * Every try in flight holds a place, right or wrong, because nobody knows
 * which it is until it has been checked. So a sixth sign-in that arrives
 * while five are still being checked finds the account locked. With `waitMs`
 * it waits a moment, because a lock that young may have been set by a right
 * password that is about to lift it: colleagues signing in to one shared
 * account at the same moment are not refused. A wait never checks a password;
 * it only claims again.
 *
 * Each claim is its own short transaction, committed at once so the next
 * claim sees it, with the bounded lock wait: a claim never waits more than
 * five seconds on another change to the account. Past that it throws
 * Postgres's lock timeout (`isLockTimeout`), and nothing has been counted.
 *
 * Null: the account is locked (or gone). Refuse without checking.
 */
export async function claimLoginAttempt(
  db: RunsTransactions,
  userId: string,
  limits: LoginAttemptLimits,
): Promise<LoginAttemptClaim | null> {
  const deadline = Date.now() + (limits.waitMs ?? 0);
  for (;;) {
    const claim = await db.transaction(async (tx) => {
      await tx.execute(BOUNDED_LOCK_WAIT);
      return claimOnce(tx, userId, limits);
    });
    if (claim) return claim;
    if (Date.now() >= deadline) return null;
    if (!(await lockMayLift(db, userId, limits.lockoutMinutes))) return null;
    await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
  }
}

async function claimOnce(
  db: ExecutesSql,
  userId: string,
  limits: LoginAttemptLimits,
): Promise<LoginAttemptClaim | null> {
  // SET expressions read the row as it was; RETURNING reads it as written.
  const claimed = await db.execute(sql`
    UPDATE users
       SET failed_login_count = failed_login_count + 1,
           locked_until = CASE
             WHEN failed_login_count + 1 >= ${limits.max}::int
               THEN now() + make_interval(mins => ${limits.lockoutMinutes}::int)
             ELSE NULL
           END
     WHERE id = ${userId}::uuid
       AND (locked_until IS NULL OR locked_until <= now())
    RETURNING failed_login_count AS ordinal,
              locked_until IS NOT NULL AS locked_by_this_claim,
              password_hash,
              status::text AS status
  `);
  const row = claimed.rows?.[0] as
    | {
        ordinal: number | string;
        locked_by_this_claim: boolean;
        password_hash: string | null;
        status: string;
      }
    | undefined;
  if (!row) return null;
  return {
    ordinal: Number(row.ordinal),
    lockedByThisClaim: row.locked_by_this_claim === true,
    passwordHash: row.password_hash,
    status: row.status,
  };
}

/** True when the lock is gone already, or young enough to belong to a try in flight. */
async function lockMayLift(
  db: ExecutesSql,
  userId: string,
  lockoutMinutes: number,
): Promise<boolean> {
  const result = await db.execute(sql`
    SELECT locked_until IS NULL
           OR locked_until <= now()
           OR locked_until > now() + make_interval(mins => ${lockoutMinutes}::int)
                                   - make_interval(secs => ${FRESH_LOCK_SECONDS}::int) AS may_lift
      FROM users
     WHERE id = ${userId}::uuid
  `);
  const row = result.rows?.[0] as { may_lift: boolean } | undefined;
  return row?.may_lift === true;
}

/**
 * A right password that signed in: the account's count drops by the claim's
 * ordinal, and the lock is cleared only if this claim set it.
 *
 * Subtracting the ordinal forgives every try counted up to and including this
 * one, which is today's "a successful sign-in resets the count". Tries claimed
 * AFTER it stay counted, so a right password never wipes out guesses being
 * made at the same moment. A lock is lifted only by the claim that set it:
 * the claim knows that exactly, where comparing timestamps would not
 * (Postgres keeps microseconds; a JavaScript Date keeps milliseconds).
 *
 * Also stamps the last sign-in. The password hash is never sent as a
 * parameter, because development logs query parameters.
 */
export async function completeLoginAttempt(
  db: ExecutesSql,
  userId: string,
  claim: LoginAttemptClaim,
  ip: string | null,
): Promise<void> {
  await db.execute(sql`
    UPDATE users
       SET failed_login_count = GREATEST(failed_login_count - ${claim.ordinal}::int, 0),
           last_login_at = now(),
           last_login_ip = ${ip}
           ${claim.lockedByThisClaim ? sql`, locked_until = NULL` : sql``}
     WHERE id = ${userId}::uuid
  `);
}

/**
 * A right password that did NOT sign in — the account is not active, or the
 * session could not be created: only this try is given back, and the lock
 * only if this claim set it. Earlier wrong tries stay counted, because nobody
 * signed in.
 */
export async function refundLoginAttempt(
  db: ExecutesSql,
  userId: string,
  claim: LoginAttemptClaim,
): Promise<void> {
  await db.execute(sql`
    UPDATE users
       SET failed_login_count = GREATEST(failed_login_count - 1, 0)
           ${claim.lockedByThisClaim ? sql`, locked_until = NULL` : sql``}
     WHERE id = ${userId}::uuid
  `);
}
