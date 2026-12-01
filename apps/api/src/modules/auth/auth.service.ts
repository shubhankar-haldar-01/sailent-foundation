import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { and, eq, gt, isNull, sql } from 'drizzle-orm';

import {
  donors,
  otpCodes,
  permissions as permissionsTable,
  rolePermissions,
  roles,
  sessions,
  userRoles,
  users,
  type DatabaseClient,
} from '@sailent/database';
import type { AuthenticatedActor, TokenAudience } from '@sailent/types';
import { normaliseEmail } from '@sailent/validation';

import { AppConfig } from '../../config/app.config.js';
import { AuditService } from '../audit/audit.service.js';
import { QUEUE_NAMES, QueueService } from '../queue/queue.service.js';
import { DATABASE } from '../database/database.module.js';
import { RedisService } from '../redis/redis.service.js';
import { sessionAvatarUrl } from '../me/avatar.js';
import { referenceCode } from '../../common/utils/reference.js';
import { BOUNDED_LOCK_WAIT, isLockTimeout } from '../../common/utils/lock-timeout.js';
import { claimOtpAttempt } from '../../common/security/otp-attempts.js';
import {
  claimLoginAttempt,
  completeLoginAttempt,
  refundLoginAttempt,
  type LoginAttemptClaim,
} from '../../common/security/login-attempts.js';
import {
  ConflictException,
  ForbiddenException,
  RateLimitException,
  ServiceUnavailableException,
  UnauthenticatedException,
} from '../../common/exceptions.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';
import { TotpService } from './totp.service.js';

/*
  One spelling of an address, used everywhere: `normaliseEmail` from
  @sailent/validation (Phase 12). People do not type their own email
  consistently — a capital from a phone keyboard, a space pasted from a contact
  card — and every one of those is the same mailbox. It agrees with the unique
  indexes on `lower(btrim(email))` (migrations `0011`, `0018`).
*/

/**
 * A pseudonymous handle for an address in an audit entry about an attempt that
 * matched no account: enough to see the same address failing repeatedly,
 * without writing the address itself into the log of somebody who never had an
 * account.
 */
function emailHandle(email: string): string {
  return createHash('sha256').update(normaliseEmail(email)).digest('hex').slice(0, 16);
}

/** Request context for audit entries: the trusted client address and user agent. */
export interface AuthRequestContext {
  ip?: string;
  userAgent?: string;
}

export interface IssuedSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  actor: AuthenticatedActor;
}

/**
 * Roles for which TOTP is mandatory (decision A8).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * SUPER_ADMIN IS NO LONGER IN THIS SET. STAFF SIGN IN WITH EMAIL + PASSWORD.
 *
 * The set named three of six roles originally — Super Admin, Admin and Finance
 * Manager carried a second factor while the Campaign, Volunteer and Content
 * managers did not. Phase 8 collapsed the six into one, which made a second
 * factor mandatory for every staff account as a side effect nobody chose.
 *
 * That side effect turned out to be a deadlock rather than a hardening. There
 * is NO TOTP ENROLMENT ROUTE anywhere in this application: `totpSecret` is
 * excluded by construction from every user DTO, the invite flow creates an
 * account with an unusable password and no way to set one, and the only writer
 * of the column is the development seed. So the only accounts that could sign
 * in were the seeded ones, whose secret is the RFC 6238 test vector and whose
 * password is printed in the documentation — and a real administrator could
 * not be created at all.
 *
 * Requiring a factor that cannot be enrolled is not security. It is an
 * outage with a security-shaped explanation.
 *
 * WHAT DEFENDS A STAFF ACCOUNT NOW, all pre-existing and all still in place:
 * Argon2id password hashing, five login attempts per minute per address
 * (shared across instances via Redis since the Phase 8 cleanup), account
 * lockout after five failures, uniform failure messages that do not reveal
 * whether an account exists, and re-authentication within a five-minute window
 * before any `@Sensitive()` operation.
 *
 * A CONSEQUENCE WORTH STATING: an account that HAS a secret enrolled — the six
 * seeded ones do — no longer has it verified, because `needsTotp` gates the
 * whole check. Those accounts are being retired; if a second factor is wanted
 * again later, the thing to build first is enrolment, and only then to put a
 * role back in this set.
 *
 * The retired keys stay: they cost nothing, TotpService and its RFC test
 * vectors remain intact, and a database restored from before Phase 8 still has
 * users holding them.
 * ══════════════════════════════════════════════════════════════════════════
 */
const TOTP_REQUIRED_ROLES = new Set(['ADMIN', 'FINANCE_MANAGER']);

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MINUTES = 15;
/**
 * How long a sign-in may wait for a lock that a try still being checked may
 * lift (see `claimLoginAttempt`). It never waits on a real lockout.
 */
const SIGN_IN_CLAIM_WAIT_MS = 5_000;
const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;

/** How long a re-authentication stays valid for sensitive operations (decision A9). */
const REAUTH_WINDOW_MINUTES = 5;

/**
 * Wrong password re-entries one signed-in session may make before it is
 * signed out, and the window they are counted in (2026-11-28).
 */
const MAX_REAUTH_FAILURES = 5;
const REAUTH_FAILURE_WINDOW_SECONDS = 15 * 60;

/**
 * Gives back re-entries, floored at nothing. One script, so two releases at
 * the same moment cannot both read the old value.
 */
const RELEASE_REAUTH_SCRIPT = `
local left = redis.call('DECRBY', KEYS[1], ARGV[1])
if left <= 0 then redis.call('DEL', KEYS[1]) end
return left
`;

/** The re-entry counter of one signed-in session: its token family, which survives a refresh. */
const reauthAttemptsKey = (family: string) => `reauth-fail:${family}`;

type Tx = Parameters<Parameters<DatabaseClient['db']['transaction']>[0]>[0];

/** Said when a sign-in or refresh waited the full bound on a change to the same account. */
const ACCOUNT_BUSY = 'This account is being updated. Try again in a moment.';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly passwords: PasswordService,
    private readonly tokens: TokenService,
    private readonly totp: TotpService,
    private readonly config: AppConfig,
    private readonly queue: QueueService,
    private readonly audit: AuditService,
    private readonly redis: RedisService,
  ) {}

  // -------------------------------------------------------------------------
  // Staff: email + password (+ TOTP for privileged roles)
  // -------------------------------------------------------------------------

  async loginStaff(input: {
    email: string;
    password: string;
    totpCode?: string;
    ip?: string;
    userAgent?: string;
  }): Promise<IssuedSession> {
    const email = normaliseEmail(input.email);
    const context = { ipAddress: input.ip, userAgent: input.userAgent };
    const [user] = await this.database.db
      .select()
      .from(users)
      .where(sql`lower(btrim(${users.email})) = ${email}`)
      .limit(1);

    /**
     * Uniform failure. An unknown email and a wrong password produce the SAME
     * error, because distinguishing them turns the login endpoint into a
     * staff-account enumeration oracle.
     *
     * The password is still verified against a dummy hash when no user exists,
     * so the response time does not leak the answer either.
     */
    if (!user) {
      await this.passwords.verify(
        '$argon2id$v=19$m=65536,t=3,p=4$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
        input.password,
      );
      await this.audit.record({
        action: 'auth.staff.login_failed',
        entityType: 'auth',
        actorType: 'user',
        newValues: { reason: 'unknown_account', emailHandle: emailHandle(email) },
        severity: 'warning',
        ...context,
      });
      throw new UnauthenticatedException('Those details do not match an account.');
    }

    /*
      CLAIM, THEN CHECK (2026-11-28).

      A try is counted BEFORE the password is checked, in one statement that
      sets the lock on the fifth (see `claimLoginAttempt`). The old order —
      read the count, check the password, write the count back — let ten
      guesses sent at once all be checked, and the lock never arrived.

      A refused claim is answered without checking the password at all.
    */
    let claim: LoginAttemptClaim | null;
    try {
      claim = await claimLoginAttempt(this.database.db, user.id, {
        max: MAX_FAILED_LOGINS,
        lockoutMinutes: LOCKOUT_MINUTES,
        waitMs: SIGN_IN_CLAIM_WAIT_MS,
      });
    } catch (error) {
      // Nothing was counted: the claim's own transaction rolled back.
      if (isLockTimeout(error)) throw new ServiceUnavailableException(ACCOUNT_BUSY);
      throw error;
    }

    if (!claim) {
      await this.audit.record({
        action: 'auth.staff.login_failed',
        entityType: 'user',
        entityId: user.id,
        userId: user.id,
        newValues: { reason: 'locked' },
        severity: 'warning',
        ...context,
      });
      throw new RateLimitException('Too many failed attempts. Try again in a few minutes.');
    }

    // Against the hash the claim read: the session below is only created if
    // the account still has that hash.
    const valid = await this.passwords.verify(claim.passwordHash, input.password);

    if (!valid) {
      // The try stays counted. If it was the one that reached the limit, the
      // account is now locked.
      if (claim.lockedByThisClaim) await this.recordLockout(user.id, claim.ordinal, context);
      await this.audit.record({
        action: 'auth.staff.login_failed',
        entityType: 'user',
        entityId: user.id,
        userId: user.id,
        newValues: { reason: 'wrong_password' },
        severity: 'warning',
        ...context,
      });
      throw new UnauthenticatedException('Those details do not match an account.');
    }

    /*
      ONLY THE RIGHT PASSWORD LEARNS THAT AN ACCOUNT IS NOT ACTIVE (2026-11-28).

      A suspended or not-yet-activated account used to answer "not active" to
      any password, so a single request told a stranger that the address
      belongs to staff. A wrong password now gets the same answer as an
      unknown address (above); this is reached only with the right one. The
      try is given back: it was not a guess.
    */
    if (claim.status !== 'active') {
      await this.giveBackLoginAttempt(user.id, claim);
      await this.audit.record({
        action: 'auth.staff.login_failed',
        entityType: 'user',
        entityId: user.id,
        userId: user.id,
        newValues: { reason: 'inactive' },
        severity: 'warning',
        ...context,
      });
      throw new ForbiddenException('This account is not active. Contact an administrator.');
    }

    const permissions = await this.resolvePermissions(user.id);
    const roleKeys = await this.resolveRoleKeys(user.id);

    /**
     * TOTP is MANDATORY for privileged roles. A Finance Manager who has not
     * enrolled cannot log in — not "is warned", cannot. This role can move
     * money out, and a password alone is not sufficient for that.
     */
    const needsTotp = roleKeys.some((key) => TOTP_REQUIRED_ROLES.has(key));

    if (needsTotp) {
      // The password was right, so a refusal for a missing factor gives the
      // try back.
      if (!user.totpEnabled || !user.totpSecret) {
        await this.giveBackLoginAttempt(user.id, claim);
        throw new ForbiddenException(
          'Two-factor authentication must be enrolled before this account can sign in. Contact an administrator.',
        );
      }

      if (!input.totpCode) {
        await this.giveBackLoginAttempt(user.id, claim);
        throw new UnauthenticatedException('Enter the 6-digit code from your authenticator app.');
      }

      if (!this.totp.verify(user.totpSecret, input.totpCode)) {
        // A wrong second factor keeps the try counted — otherwise the code
        // space could be brute-forced once a password is known.
        if (claim.lockedByThisClaim) await this.recordLockout(user.id, claim.ordinal, context);
        throw new UnauthenticatedException('That code is not correct.');
      }
    }

    const outcome = await this.startStaffSession(user.id, claim, permissions, input);

    if (outcome === 'inactive') {
      // Suspended while the password was being checked.
      await this.audit.record({
        action: 'auth.staff.login_failed',
        entityType: 'user',
        entityId: user.id,
        userId: user.id,
        newValues: { reason: 'inactive' },
        severity: 'warning',
        ...context,
      });
      throw new ForbiddenException('This account is not active. Contact an administrator.');
    }

    if (outcome === 'password_changed') {
      // Reset while the old password was being checked. The old password is
      // now simply wrong, and the try stays counted like any wrong one.
      if (claim.lockedByThisClaim) await this.recordLockout(user.id, claim.ordinal, context);
      await this.audit.record({
        action: 'auth.staff.login_failed',
        entityType: 'user',
        entityId: user.id,
        userId: user.id,
        newValues: { reason: 'password_changed' },
        severity: 'warning',
        ...context,
      });
      throw new UnauthenticatedException('Those details do not match an account.');
    }

    await this.audit.record({
      action: 'auth.staff.login_succeeded',
      entityType: 'user',
      entityId: user.id,
      userId: user.id,
      ...context,
    });

    return outcome;
  }

  /**
   * Start a staff session, TAKING TURNS ON THE ACCOUNT (2026-11-28).
   *
   * ══════════════════════════════════════════════════════════════════════════
   * The account row is locked (FOR NO KEY UPDATE) while this transaction
   * checks that the account is still active and still has the password hash
   * that was just verified, gives the try back, and creates the session.
   *
   * Suspension and password reset change that same row FIRST, in the same
   * transaction as their sweep of the sessions table, so they take turns with
   * a sign-in. Either the sign-in goes first and commits its session before
   * the sweep runs (a later statement, which then sees the session and ends
   * it), or the change goes first and the sign-in, waiting on the row, finds
   * the account changed and creates nothing. Without the lock, a suspension
   * that committed during the ~100 ms password check left a live session
   * behind, and a reset left one opened with the OLD password.
   *
   * FOR NO KEY UPDATE, not FOR SHARE: two sign-ins holding FOR SHARE would
   * deadlock when each then updates the row. The session's foreign key takes
   * only FOR KEY SHARE, which does not conflict with an UPDATE of the status
   * or the password — which is why it never serialised anything on its own.
   * ══════════════════════════════════════════════════════════════════════════
   *
   * The wait is bounded (`BOUNDED_LOCK_WAIT`). Past it the sign-in is refused
   * with a 503, which can simply be tried again, and the try is given back.
   */
  private async startStaffSession(
    userId: string,
    claim: LoginAttemptClaim,
    permissions: string[],
    input: { ip?: string; userAgent?: string },
  ): Promise<IssuedSession | 'inactive' | 'password_changed'> {
    try {
      return await this.database.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);
        const [current] = await tx
          .select({ status: users.status, passwordHash: users.passwordHash })
          .from(users)
          .where(eq(users.id, userId))
          .for('no key update');

        if (current?.status !== 'active') {
          // The password was right: the try is given back.
          await refundLoginAttempt(tx, userId, claim);
          return 'inactive' as const;
        }
        // Compared here, never sent to the database as a parameter.
        if (current.passwordHash !== claim.passwordHash) return 'password_changed' as const;

        await completeLoginAttempt(tx, userId, claim, input.ip ?? null);
        return this.issueSession(
          {
            subject: userId,
            audience: 'staff',
            permissions,
            ip: input.ip,
            userAgent: input.userAgent,
          },
          tx,
        );
      });
    } catch (error) {
      // Rolled back, so the try is still counted — and the password was right.
      await this.giveBackLoginAttempt(userId, claim);
      if (isLockTimeout(error)) throw new ServiceUnavailableException(ACCOUNT_BUSY);
      throw error;
    }
  }

  /**
   * Gives back the try of a right password that did not become a session,
   * with the same bounded wait. Never throws: at worst the try stays counted.
   */
  private async giveBackLoginAttempt(userId: string, claim: LoginAttemptClaim): Promise<void> {
    try {
      await this.database.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);
        await refundLoginAttempt(tx, userId, claim);
      });
    } catch (error) {
      this.logger.warn(
        `A sign-in try could not be given back: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /** The audit entry for an account that this try has just locked. */
  private async recordLockout(
    userId: string,
    failedAttempts: number,
    context: { ipAddress?: string; userAgent?: string },
  ): Promise<void> {
    await this.audit.record({
      action: 'auth.staff.locked',
      entityType: 'user',
      entityId: userId,
      userId,
      newValues: { failedAttempts, lockedForMinutes: LOCKOUT_MINUTES },
      severity: 'critical',
      ...context,
    });
  }

  // -------------------------------------------------------------------------
  // Donors: email OTP. No password exists (decision A8).
  // -------------------------------------------------------------------------

  /**
   * Request a one-time code.
   *
   * ALWAYS succeeds from the caller's point of view, whether or not the address
   * belongs to a known donor. Anything else makes this a donor-enumeration
   * oracle — a way to discover who has given, which is exactly the information
   * a donor expects to be private.
   *
   * The address is NORMALISED once, here, and everything downstream uses the
   * normalised form: the rate-limit lookup, the stored `identifier`, and the
   * donor lookup on verify. `Asha@Example.com ` and `asha@example.com` are one
   * mailbox and must not be two rate-limit buckets or two codes.
   */
  async requestOtp(input: { email: string; ip?: string }): Promise<{ sent: true }> {
    const identifier = normaliseEmail(input.email);

    const recent = await this.database.db
      .select({ count: sql<number>`count(*)::int` })
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.identifier, identifier),
          gt(otpCodes.createdAt, new Date(Date.now() - 15 * 60_000)),
        ),
      );

    if ((recent[0]?.count ?? 0) >= 3) {
      throw new RateLimitException('Too many codes requested. Try again in a few minutes.');
    }

    const code = String(randomInt(100_000, 1_000_000));

    await this.database.db.insert(otpCodes).values({
      identifier,
      purpose: 'donor_login',
      // Hashed, never stored in plaintext.
      codeHash: createHash('sha256').update(code).digest('hex'),
      expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60_000),
      ipAddress: input.ip ?? null,
    });

    await this.deliverOtp(identifier, code);

    /**
     * SMS delivery is still not wired — it needs a DLT-registered sender ID and
     * approved templates under Indian telecom regulation, which has a lead time
     * (Phase 0 open question 3: the vendor is undecided).
     *
     * In development the code is logged so the flow is testable.
     *
     * ══════════════════════════════════════════════════════════════════════
     * GATED ON THE PARSED FLAG, not on `process.env`.
     *
     * This previously read `process.env.FEATURE_MOCK_DATA !== 'false'`, which
     * looks equivalent and is not: the schema also accepts `0`, and `'0'` is
     * not the string `'false'`. A production deployment configured with
     * `FEATURE_MOCK_DATA=0` booted cleanly and then logged every donor's
     * plaintext sign-in code to the application log.
     *
     * `mockDataEnabled` is the PARSED boolean, and it also refuses to be true
     * in production whatever the flag says.
     * ══════════════════════════════════════════════════════════════════════
     */
    if (this.config.mockDataEnabled) {
      this.logger.warn(`[dev] OTP for ${identifier}: ${code}`);
    }

    return { sent: true };
  }

  /**
   * Get the code to the account holder.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * SENDS ONLY TO AN ADDRESS WE ALREADY HOLD — ON A DONOR RECORD.
   *
   * The caller supplies the address, so the obvious risk is using this endpoint
   * to mail a code — or just mail anything — to an arbitrary inbox. The lookup
   * below is what prevents it: an address we have no record of gets nothing.
   *
   * DONORS ONLY (2026-11-22). Phase 12 also sent codes to an address held
   * only on a live volunteer record. The volunteer programme was removed (the
   * field work is done by staff), and with it that fallback: the `volunteers`
   * table is kept, unused, and an address found only there now gets nothing —
   * with the same response as an address we have never seen.
   *
   * SILENT WHEN THERE IS NO DONOR, for the same reason `requestOtp` is: it
   * answers identically either way, and that is what stops this being a way to
   * discover who has given. An address with no donor simply has nothing to
   * send to.
   *
   * FAILING TO ENQUEUE DOES NOT FAIL THE REQUEST. The code is already written
   * and the caller has already been told to expect one; throwing here would
   * tell them the number was known, which is the one thing this flow will not
   * say. It is logged instead.
   * ══════════════════════════════════════════════════════════════════════════
   */
  private async deliverOtp(email: string, code: string): Promise<void> {
    const recipient = await this.signInRecipient(email);
    if (!recipient) return;

    const { name } = recipient;

    try {
      await this.queue.enqueue(
        QUEUE_NAMES.EMAIL,
        'donor.login_code',
        { email: recipient.email, name, code, ttlMinutes: OTP_TTL_MINUTES },
        {
          /*
            This payload IS a credential, so it does not get the default
            retention of a day completed and a week failed. It is dropped the
            moment it is delivered, and a failure is kept only long enough to
            outlive the code itself.
          */
          removeOnComplete: true,
          removeOnFail: { age: OTP_TTL_MINUTES * 60 },
        },
      );
    } catch (error) {
      // No code, no address, no phone number in this line.
      this.logger.error(
        `Could not enqueue a donor sign-in code: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }
  }

  /**
   * Who a sign-in code may be sent to: a donor account at this address. Null
   * when we hold none, and the caller then sends nothing (and says nothing
   * different).
   */
  private async signInRecipient(
    email: string,
  ): Promise<{ email: string; name: string | null } | null> {
    const [donor] = await this.database.db
      .select({ email: donors.email, firstName: donors.firstName, lastName: donors.lastName })
      .from(donors)
      .where(sql`lower(btrim(${donors.email})) = ${email}`)
      .limit(1);

    if (donor?.email) {
      return {
        email: donor.email,
        name: [donor.firstName, donor.lastName].filter(Boolean).join(' ').trim() || null,
      };
    }

    return null;
  }

  /**
   * Check a presented code against the newest live one for this address and
   * purpose, and burn it. Throws exactly as sign-in always has: "expired" when
   * there is no live code, "not correct" for a wrong one, and a rate limit once
   * the attempts are spent. Shared by sign-in and sign-up (2026-12-01).
   */
  private async consumeDonorCode(
    identifier: string,
    purpose: 'donor_login' | 'donor_signup',
    code: string,
    context: { ipAddress?: string; userAgent?: string },
  ): Promise<void> {
    const [record] = await this.database.db
      .select()
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.identifier, identifier),
          eq(otpCodes.purpose, purpose),
          isNull(otpCodes.consumedAt),
          gt(otpCodes.expiresAt, new Date()),
        ),
      )
      .orderBy(sql`${otpCodes.createdAt} DESC`)
      .limit(1);

    const failed = (reason: string) =>
      this.audit.record({
        action: 'auth.donor.otp_failed',
        entityType: 'auth',
        actorType: 'donor',
        newValues: {
          reason,
          emailHandle: emailHandle(identifier),
          // Sign-in entries read as they always have; a sign-up code says so.
          ...(purpose === 'donor_signup' ? { purpose } : {}),
        },
        severity: 'warning',
        ...context,
      });

    if (!record) {
      await failed('no_live_code');
      throw new UnauthenticatedException('That code has expired. Request a new one.');
    }

    // The guess is claimed atomically BEFORE it is compared, so parallel
    // guesses cannot exceed the limit (`claimOtpAttempt`, 2026-11-27).
    if (
      record.attempts >= OTP_MAX_ATTEMPTS ||
      !(await claimOtpAttempt(this.database.db, record.id, OTP_MAX_ATTEMPTS))
    ) {
      await failed('too_many_attempts');
      throw new RateLimitException('Too many attempts on this code. Request a new one.');
    }

    // Constant-time: both sides are SHA-256 hex digests of equal length.
    const presented = Buffer.from(createHash('sha256').update(code).digest('hex'));
    const matches =
      presented.length === record.codeHash.length &&
      timingSafeEqual(presented, Buffer.from(record.codeHash));

    if (!matches) {
      // Already counted by the claim above.
      await failed('wrong_code');
      throw new UnauthenticatedException('That code is not correct.');
    }

    // Burn the code immediately — single use, whatever happens next.
    await this.database.db
      .update(otpCodes)
      .set({ consumedAt: new Date() })
      .where(eq(otpCodes.id, record.id));
  }

  async verifyOtp(input: {
    email: string;
    code: string;
    ip?: string;
    userAgent?: string;
  }): Promise<IssuedSession> {
    const identifier = normaliseEmail(input.email);

    const context = { ipAddress: input.ip, userAgent: input.userAgent };
    await this.consumeDonorCode(identifier, 'donor_login', input.code, context);

    const [donor] = await this.database.db
      // The two name columns come back with the id, so the display name
      // returned below costs no additional query. Nothing else is selected:
      // this row is being read to answer "does this account exist", and
      // widening it further would put more of a donor's record into a code
      // path that only needs a yes.
      .select({
        id: donors.id,
        firstName: donors.firstName,
        lastName: donors.lastName,
        avatarUrl: donors.avatarUrl,
      })
      .from(donors)
      .where(sql`lower(btrim(${donors.email})) = ${identifier}`)
      .limit(1);

    /**
     * NO ACCOUNT YET? CREATE ONE.
     *
     * ══════════════════════════════════════════════════════════════════════
     * This used to refuse: "we have no donations recorded for this email
     * address. An account is created by your first donation." The reasoning
     * was decision A8 — giving once IS the registration, so no empty account
     * can be created by somebody who has never given.
     *
     * Phase 8 makes that reasoning wrong. A volunteer applies without donating
     * and then needs to see their assignments, their hours and their
     * certificate. Under the old rule they could not sign in at all, and the
     * error told them to make a donation — which is close to the worst thing
     * to say to somebody offering their time.
     *
     * So `donors` is now the GENERAL PUBLIC ACCOUNT. One person, one row, and
     * whether they have donated, volunteered, both or neither is a property of
     * what is attached to it rather than a precondition for having it.
     *
     * The anti-abuse property A8 was protecting still holds, because it never
     * came from this branch: an account is only created after a code sent to
     * that address has been received and entered correctly. Somebody who can
     * do that owns the mailbox, and a row keyed to a mailbox they own is not
     * an abuse vector — it is the definition of an account.
     *
     * SINCE 2026-11-22 THIS BRANCH IS NEARLY UNREACHABLE. The volunteer
     * programme it was written for is gone, and `deliverOtp` now sends codes
     * only to an address already on a donor row — which this lookup would
     * have found. Restoring the pre-Phase-8 refusal is an owner decision
     * (DEVELOPMENT_STATUS.md), so the branch is left as it is.
     * ══════════════════════════════════════════════════════════════════════
     *
     * `donorCode` is NOT NULL on the table and is generated the same way the
     * donation path generates it. It reads DNR- for everybody, including
     * somebody who has only ever volunteered, and that is a cosmetic oddity
     * rather than a correctness problem: the Form 10BD export is driven by
     * DONATIONS, not by the existence of a code, so an account with no giving
     * history contributes nothing to the filing.
     */
    const account =
      donor ??
      (
        await this.database.db
          .insert(donors)
          .values({
            donorCode: `DNR-${new Date().getFullYear()}-${referenceCode('', 6).replace('-', '')}`,
            email: identifier,
            // The local part of the address, which is a better greeting than
            // "there" and is replaced the moment they fill in their profile.
            firstName: identifier.split('@')[0]?.slice(0, 120) || 'Friend',
            // NOT NULL on the table, and this account has no phone yet. The
            // empty string is the honest placeholder: the profile form asks
            // for a real one, and nothing sends to it meanwhile.
            phone: '',
          })
          .returning({
            id: donors.id,
            firstName: donors.firstName,
            lastName: donors.lastName,
            avatarUrl: donors.avatarUrl,
          })
      )[0];

    if (!account) {
      throw new UnauthenticatedException('Could not open an account for that address.');
    }

    const session = await this.issueSession({
      subject: account.id,
      audience: 'donor',
      permissions: [],
      // The donor row is already loaded to check the account exists, so this
      // name costs no additional query.
      name: [account.firstName, account.lastName].filter(Boolean).join(' ').trim() || null,
      // A URL only: the session travels in a cookie, so never an inline image,
      // and nothing the profile itself would refuse to serve (`me/avatar.ts`).
      avatarUrl: sessionAvatarUrl(account.avatarUrl),
      ip: input.ip,
      userAgent: input.userAgent,
    });

    await this.audit.record({
      action: donor ? 'auth.donor.otp_verified' : 'auth.donor.account_created',
      entityType: 'donor',
      entityId: account.id,
      actorType: 'donor',
      userId: account.id,
      ...context,
    });

    return session;
  }

  // -------------------------------------------------------------------------
  // Donors: sign-up (owner, 2026-12-01). Name, email and phone, then a code.
  // -------------------------------------------------------------------------

  /**
   * Email a code to somebody signing up.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * THE ONE DONOR ROUTE THAT MAILS AN ADDRESS WE DO NOT YET HOLD.
   *
   * Sign-in (`requestOtp`) sends only to an address on a donor record. Signing
   * up has to reach a new one, as event registration already does, so the
   * guards are these:
   *
   *   • THE SAME LIMITS AS SIGN-IN: three codes per address per 15 minutes
   *     (counted across every purpose, so sign-up and sign-in share the bucket),
   *     and the route's own per-client throttle.
   *   • NOTHING THE VISITOR TYPED REACHES A STRANGER'S INBOX. A new address gets
   *     a fixed message with no name in it: otherwise the form would let anyone
   *     put words of their choosing ("Hi <your bank> …") into an email from the
   *     foundation to any address.
   *   • THE SAME ANSWER WHETHER OR NOT THE ADDRESS HAS AN ACCOUNT (the owner's
   *     choice, 2026-12-01). An address that already has one gets a SIGN-IN
   *     code instead, and the next step signs them in; nothing about the
   *     response says which happened.
   *
   * Nothing is stored about the would-be account until the code comes back:
   * the name and phone travel again with the code (`verifySignUp`), and
   * proving the mailbox is what makes them worth keeping.
   * ══════════════════════════════════════════════════════════════════════════
   */
  async requestSignUpCode(input: { email: string; ip?: string }): Promise<{ sent: true }> {
    const identifier = normaliseEmail(input.email);

    const recent = await this.database.db
      .select({ count: sql<number>`count(*)::int` })
      .from(otpCodes)
      .where(
        and(
          eq(otpCodes.identifier, identifier),
          gt(otpCodes.createdAt, new Date(Date.now() - 15 * 60_000)),
        ),
      );
    if ((recent[0]?.count ?? 0) >= 3) {
      throw new RateLimitException('Too many codes requested. Try again in a few minutes.');
    }

    const code = String(randomInt(100_000, 1_000_000));
    await this.database.db.insert(otpCodes).values({
      identifier,
      purpose: 'donor_signup',
      codeHash: createHash('sha256').update(code).digest('hex'),
      expiresAt: new Date(Date.now() + OTP_TTL_MINUTES * 60_000),
      ipAddress: input.ip ?? null,
    });

    // An existing account is greeted by the name on it, in the sign-in wording;
    // a new address gets the sign-up wording and no name at all (see above).
    const existing = await this.signInRecipient(identifier);
    try {
      await this.queue.enqueue(
        QUEUE_NAMES.EMAIL,
        'donor.login_code',
        {
          email: existing?.email ?? identifier,
          name: existing?.name ?? null,
          code,
          ttlMinutes: OTP_TTL_MINUTES,
          purpose: existing ? 'login' : 'sign_up',
        },
        { removeOnComplete: true, removeOnFail: { age: OTP_TTL_MINUTES * 60 } },
      );
    } catch (error) {
      // As for sign-in: the caller is told to expect a code either way.
      this.logger.error(
        `Could not enqueue a donor sign-up code: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }

    // Development only, as for sign-in (`mockDataEnabled` is never true in production).
    if (this.config.mockDataEnabled) {
      this.logger.warn(`[dev] sign-up OTP for ${identifier}: ${code}`);
    }

    return { sent: true };
  }

  /**
   * Exchange a sign-up code for an account and a session.
   *
   * The code proves the mailbox; only then is an account created, with the
   * name and phone the visitor gave. An address that ALREADY has an account is
   * signed into it and the account is left exactly as it was — the rule
   * checkout keeps (Phase 12): a form must never rewrite somebody's record.
   */
  async verifySignUp(input: {
    name: string;
    email: string;
    phone: string;
    code: string;
    ip?: string;
    userAgent?: string;
  }): Promise<IssuedSession> {
    const identifier = normaliseEmail(input.email);
    const context = { ipAddress: input.ip, userAgent: input.userAgent };

    await this.consumeDonorCode(identifier, 'donor_signup', input.code, context);

    const columns = {
      id: donors.id,
      firstName: donors.firstName,
      lastName: donors.lastName,
      avatarUrl: donors.avatarUrl,
    };
    const findAccount = async () =>
      (
        await this.database.db
          .select(columns)
          .from(donors)
          .where(sql`lower(btrim(${donors.email})) = ${identifier}`)
          .limit(1)
      )[0];

    const existing = await findAccount();
    let account = existing;
    if (!account) {
      const [firstName, ...rest] = input.name.trim().split(/\s+/);
      const [created] = await this.database.db
        .insert(donors)
        .values({
          donorCode: `DNR-${new Date().getFullYear()}-${referenceCode('', 6).replace('-', '')}`,
          firstName: (firstName ?? input.name).slice(0, 120),
          lastName: rest.join(' ').slice(0, 120) || null,
          email: identifier,
          // Ten bare digits: `signUpVerifySchema` normalised it with `phoneSchema`.
          phone: input.phone,
          source: 'signup',
        })
        // Two sign-ups for one address at once: the unique index on
        // lower(btrim(email)) (migration 0011) keeps one; the other joins it.
        .onConflictDoNothing()
        .returning(columns);
      account = created ?? (await findAccount());
    }
    if (!account) {
      throw new UnauthenticatedException('Could not open an account for that address.');
    }

    const session = await this.issueSession({
      subject: account.id,
      audience: 'donor',
      permissions: [],
      name: [account.firstName, account.lastName].filter(Boolean).join(' ').trim() || null,
      avatarUrl: sessionAvatarUrl(account.avatarUrl),
      ip: input.ip,
      userAgent: input.userAgent,
    });

    await this.audit.record({
      action: existing ? 'auth.donor.otp_verified' : 'auth.donor.account_created',
      entityType: 'donor',
      entityId: account.id,
      actorType: 'donor',
      userId: account.id,
      newValues: { via: 'sign_up' },
      ...context,
    });

    return session;
  }

  // -------------------------------------------------------------------------
  // Sessions
  // -------------------------------------------------------------------------

  private async issueSession(
    input: {
      subject: string;
      audience: TokenAudience;
      permissions: string[];
      /**
       * A display name, returned with the session so the client need not ask.
       *
       * ══════════════════════════════════════════════════════════════════════
       * IT IS HERE TO REMOVE AN API CALL FROM EVERY PAGE VIEW.
       *
       * The web header shows a signed-in donor's initials. It was fetching `/me`
       * to get them — one authenticated round trip per page, on every public
       * page, for two letters in a 40px circle. Returning the name with the
       * session it already belongs to costs nothing and removes that entirely.
       *
       * It is a DISPLAY NAME and nothing more. No email, no phone, no id beyond
       * the subject already here: a name is the least sensitive thing on the
       * record, and it is going into a cookie that already holds both tokens.
       * ══════════════════════════════════════════════════════════════════════
       */
      name?: string | null;
      avatarUrl?: string | null;
      ip?: string;
      userAgent?: string;
    },
    /** A staff sign-in passes its transaction, which holds the account row (`startStaffSession`). */
    executor: DatabaseClient['db'] | Tx = this.database.db,
  ): Promise<IssuedSession> {
    const refresh = this.tokens.issueRefreshToken();
    const expiresAt = new Date(Date.now() + this.tokens.refreshTtlMs(input.audience));

    const [session] = await executor
      .insert(sessions)
      .values({
        userId: input.audience === 'staff' ? input.subject : null,
        donorId: input.audience === 'donor' ? input.subject : null,
        audience: input.audience,
        tokenFamily: refresh.family,
        tokenHash: refresh.hash,
        expiresAt,
        ipAddress: input.ip ?? null,
        userAgent: input.userAgent ?? null,
      })
      .returning({ id: sessions.id });

    if (!session) throw new ConflictException('Could not start a session.');

    const accessToken = this.tokens.issueAccessToken({
      subject: input.subject,
      audience: input.audience,
      sessionId: session.id,
    });

    return {
      accessToken,
      refreshToken: refresh.token,
      expiresIn: this.tokens.accessTtlSeconds(),
      actor: {
        id: input.subject,
        audience: input.audience,
        permissions: input.permissions,
        sessionId: session.id,
        ...(input.name ? { name: input.name } : {}),
        ...(input.avatarUrl ? { avatarUrl: input.avatarUrl } : {}),
      },
    };
  }

  /**
   * Rotate a refresh token.
   *
   * REUSE DETECTION: presenting a token that has already been rotated means
   * either a stolen token or a race. Either way the entire family is revoked,
   * which logs the legitimate user out too — deliberately. A forced re-login is
   * a small cost; leaving a thief with a working session is not.
   */
  async refresh(input: {
    refreshToken: string;
    ip?: string;
    userAgent?: string;
  }): Promise<IssuedSession> {
    const hash = this.tokens.hashRefreshToken(input.refreshToken);

    const [session] = await this.database.db
      .select()
      .from(sessions)
      .where(eq(sessions.tokenHash, hash))
      .limit(1);

    if (!session) throw new UnauthenticatedException('That session is no longer valid.');

    const subject = session.userId ?? session.donorId;
    const reuse = async () => {
      this.logger.error(
        { sessionId: session.id, family: session.tokenFamily },
        'Refresh token reuse detected — revoking the whole family',
      );
      await this.revokeFamily(session.tokenFamily, 'reuse_detected');
      await this.audit.record({
        action: 'auth.refresh_reuse_detected',
        entityType: 'session',
        entityId: session.id,
        actorType: session.audience === 'staff' ? 'user' : 'donor',
        ...(subject ? { userId: subject } : {}),
        newValues: { audience: session.audience },
        severity: 'critical',
        ipAddress: input.ip,
        userAgent: input.userAgent,
      });
      return new UnauthenticatedException('That session is no longer valid.');
    };

    if (session.revokedAt) throw await reuse();

    if (session.expiresAt < new Date()) {
      throw new UnauthenticatedException('That session has expired.');
    }

    if (!subject) throw new UnauthenticatedException('That session is no longer valid.');

    // Permissions are resolved PER REFRESH, not carried forward, so a role
    // change takes effect without waiting for the user to log out.
    const permissions = session.audience === 'staff' ? await this.resolvePermissions(subject) : [];

    const rotated = this.tokens.rotateRefreshToken(session.tokenFamily);
    const expiresAt = new Date(Date.now() + this.tokens.refreshTtlMs(session.audience));

    /**
     * ATOMIC ROTATION (Phase 12).
     *
     * The old token is CLAIMED with a conditional update — `revoked_at IS NULL`
     * in the WHERE, and the row count decides. It used to be read, checked and
     * then updated, so two requests presenting the same token at the same
     * moment could both see it live and both be issued a new session: a
     * stolen-and-replayed token raced the real one and won a session of its
     * own. Now exactly one request can claim it; the other finds nothing to
     * claim, which is a replay by definition, and the family is revoked.
     *
     * The claim and the new session are one transaction, so a failure in
     * between cannot leave the family with no live token.
     *
     * THE ACCOUNT COMES FIRST (2026-11-28). For a staff session, the first
     * statement holds the account row (FOR SHARE) and requires it to be
     * active. Suspension and password reset UPDATE that row before their sweep
     * of the sessions table, so the two take turns: either this rotation
     * commits first and the sweep (a later statement) sees the new session and
     * ends it, or the change commits first and this finds the account inactive
     * and ends the family. Before, a rotation in flight at that moment
     * committed a successor the sweep could not see, and it could be renewed
     * without end.
     *
     * FOR SHARE, because it conflicts with those UPDATEs; FOR KEY SHARE (all
     * the sessions foreign key takes) does not. And FIRST, before the claim,
     * so every path locks the account and then sessions, in that order: with
     * the claim first, a rotation and a suspension could each hold the row
     * the other waits for, and deadlock. Donor sessions have no account row.
     */
    let next: { id: string } | 'inactive' | null;
    try {
      next = await this.database.db.transaction(async (tx) => {
        await tx.execute(BOUNDED_LOCK_WAIT);

        if (session.userId) {
          const [account] = await tx
            .select({ id: users.id })
            .from(users)
            .where(and(eq(users.id, session.userId), eq(users.status, 'active')))
            .for('share');
          if (!account) return 'inactive' as const;
        }

        const claimed = await tx
          .update(sessions)
          .set({ revokedAt: new Date(), revokedReason: 'rotated' })
          .where(and(eq(sessions.id, session.id), isNull(sessions.revokedAt)))
          .returning({ id: sessions.id });

        if (claimed.length === 0) return null;

        const [inserted] = await tx
          .insert(sessions)
          .values({
            userId: session.userId,
            donorId: session.donorId,
            audience: session.audience,
            tokenFamily: session.tokenFamily,
            tokenHash: rotated.hash,
            expiresAt,
            ipAddress: input.ip ?? null,
            userAgent: input.userAgent ?? null,
            // Carried across rotation. Refreshing a token is not itself a
            // re-authentication, but neither does it undo one — the five-minute
            // window still runs from the moment the password was actually re-entered.
            reauthenticatedAt: session.reauthenticatedAt,
          })
          .returning({ id: sessions.id });

        if (!inserted) throw new ConflictException('Could not refresh the session.');
        return inserted;
      });
    } catch (error) {
      // 503, which the web client treats as "try again", not as "signed out".
      if (isLockTimeout(error)) throw new ServiceUnavailableException(ACCOUNT_BUSY);
      throw error;
    }

    // Suspended, deactivated or still only invited: this session ends here,
    // with every other token in its family.
    if (next === 'inactive') {
      await this.revokeFamily(session.tokenFamily, 'account_inactive');
      throw new UnauthenticatedException('That session is no longer valid.');
    }

    // Somebody else claimed this token first: a replay.
    if (!next) throw await reuse();

    return {
      accessToken: this.tokens.issueAccessToken({
        subject,
        audience: session.audience,
        sessionId: next.id,
      }),
      refreshToken: rotated.token,
      expiresIn: this.tokens.accessTtlSeconds(),
      actor: {
        id: subject,
        audience: session.audience,
        permissions,
        sessionId: next.id,
      },
    };
  }

  async logout(refreshToken: string, context: AuthRequestContext = {}): Promise<void> {
    const hash = this.tokens.hashRefreshToken(refreshToken);
    const [session] = await this.database.db
      .select({
        id: sessions.id,
        family: sessions.tokenFamily,
        audience: sessions.audience,
        userId: sessions.userId,
        donorId: sessions.donorId,
      })
      .from(sessions)
      .where(eq(sessions.tokenHash, hash))
      .limit(1);

    if (!session) return;

    await this.revokeFamily(session.family, 'logout');
    const subject = session.userId ?? session.donorId;
    await this.audit.record({
      action: 'auth.logout',
      entityType: 'session',
      entityId: session.id,
      actorType: session.audience === 'staff' ? 'user' : 'donor',
      ...(subject ? { userId: subject } : {}),
      ipAddress: context.ip,
      userAgent: context.userAgent,
    });
  }

  /**
   * End every live session in a token family: sign-out, reuse detection, and
   * an account found inactive at refresh.
   *
   * REPEATED UNTIL NOTHING IS LIVE (2026-11-28). One sweep cannot see a
   * session that a rotation in flight is about to commit: the UPDATE waits on
   * the old row the rotation holds, finds it already rotated, skips it, and
   * never sees the successor, which belongs to a later snapshot. The next pass
   * starts after that rotation committed, so it can. Escaping three passes
   * would take three rotations in a row, each begun with a brand-new token in
   * the milliseconds between two passes; the bound is a margin, not a guess.
   */
  private async revokeFamily(family: string, reason: string): Promise<void> {
    for (let pass = 0; pass < 3; pass += 1) {
      await this.database.db
        .update(sessions)
        .set({ revokedAt: new Date(), revokedReason: reason })
        .where(and(eq(sessions.tokenFamily, family), isNull(sessions.revokedAt)));

      const [live] = await this.database.db
        .select({ id: sessions.id })
        .from(sessions)
        .where(and(eq(sessions.tokenFamily, family), isNull(sessions.revokedAt)))
        .limit(1);
      if (!live) return;
    }
  }

  // -------------------------------------------------------------------------
  // Re-authentication for sensitive operations (decision A9)
  // -------------------------------------------------------------------------

  /**
   * Re-confirm the signed-in staff member's identity.
   *
   * Sensitive operations — role changes, donor exports, document visibility
   * — require this within the last five minutes. The threat it addresses is a
   * borrowed or hijacked session rather than a stolen password: whoever is at
   * the keyboard must prove they are still the account holder before moving
   * money or granting themselves permissions.
   *
   * The password is re-verified against the SAME account as the session. A
   * stamp is written only on success, so a failed attempt never extends an
   * existing window.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * ITS OWN LIMIT, PER SIGNED-IN SESSION (2026-11-28).
   *
   * Five wrong re-entries within fifteen minutes sign the session out. Each
   * try is claimed before the password is checked (one Redis INCR), so ten
   * sent at once still have only five checked, as at sign-in.
   *
   * It used to share the sign-in counter, with the same stale read-then-write.
   * It deliberately does not follow the sign-in LOCK now: if it did, a
   * stranger guessing at the sign-in page could stop a signed-in administrator
   * from suspending an account or changing a role in an emergency. Nor does a
   * right re-entry clear the sign-in count any more; the two are separate.
   *
   * Counted per token family, which survives a refresh, so refreshing does
   * not reset it. If Redis is unreachable the re-entry is not counted (the
   * route's five-a-minute limit per address still applies), as with the 80G
   * attempt counter: a cache outage must not block every sensitive action.
   * ══════════════════════════════════════════════════════════════════════════
   */
  async reauthenticate(input: {
    actor: AuthenticatedActor;
    password: string;
    totpCode?: string;
    ip?: string;
    userAgent?: string;
  }): Promise<{ reauthenticatedAt: Date; validForSeconds: number }> {
    const context = { ipAddress: input.ip, userAgent: input.userAgent };
    if (input.actor.audience !== 'staff') {
      throw new ForbiddenException('Only staff accounts can re-authenticate.');
    }

    const [user] = await this.database.db
      .select()
      .from(users)
      .where(eq(users.id, input.actor.id))
      .limit(1);

    if (!user || user.status !== 'active') {
      throw new UnauthenticatedException('That session is no longer valid.');
    }

    const [session] = await this.database.db
      .select({ family: sessions.tokenFamily })
      .from(sessions)
      .where(and(eq(sessions.id, input.actor.sessionId), isNull(sessions.revokedAt)))
      .limit(1);
    if (!session) throw new UnauthenticatedException('That session is no longer valid.');

    const attempt = await this.claimReauthAttempt(session.family);
    if (attempt !== null && attempt > MAX_REAUTH_FAILURES) {
      // Refused without checking: five tries are already counted or in flight.
      await this.audit.record({
        action: 'auth.staff.reauth_failed',
        entityType: 'user',
        entityId: user.id,
        userId: user.id,
        newValues: { reason: 'too_many_attempts' },
        severity: 'warning',
        ...context,
      });
      throw new RateLimitException('Too many failed attempts. Try again in a few minutes.');
    }

    const valid = await this.passwords.verify(user.passwordHash, input.password);
    if (!valid) {
      await this.audit.record({
        action: 'auth.staff.reauth_failed',
        entityType: 'user',
        entityId: user.id,
        userId: user.id,
        severity: 'warning',
        ...context,
      });
      await this.signOutAtReauthLimit(session.family, attempt, user.id, context);
      throw new UnauthenticatedException('That password is not correct.');
    }

    // The same second factor the account logs in with is required again. A
    // re-auth weaker than the original login would be a downgrade attack.
    const roleKeys = await this.resolveRoleKeys(user.id);
    if (roleKeys.some((key) => TOTP_REQUIRED_ROLES.has(key))) {
      if (!user.totpEnabled || !user.totpSecret || !input.totpCode) {
        // The password was right: only this try is given back.
        await this.releaseReauthAttempt(session.family, attempt === null ? null : 1);
        throw new UnauthenticatedException('Enter the 6-digit code from your authenticator app.');
      }
      if (!this.totp.verify(user.totpSecret, input.totpCode)) {
        await this.signOutAtReauthLimit(session.family, attempt, user.id, context);
        throw new UnauthenticatedException('That code is not correct.');
      }
    }

    await this.releaseReauthAttempt(session.family, attempt);

    const now = new Date();
    await this.database.db
      .update(sessions)
      .set({ reauthenticatedAt: now })
      .where(eq(sessions.id, input.actor.sessionId));

    await this.audit.record({
      action: 'auth.staff.reauth_succeeded',
      entityType: 'user',
      entityId: user.id,
      userId: user.id,
      ...context,
    });

    return { reauthenticatedAt: now, validForSeconds: REAUTH_WINDOW_MINUTES * 60 };
  }

  /**
   * Claim one re-entry for a signed-in session, before it is checked: its
   * number in the current window, or null when the counter is unreachable.
   *
   * SET NX gives a new window its expiry and INCR counts, in one MULTI, so a
   * counter can never be left without an expiry.
   */
  private async claimReauthAttempt(family: string): Promise<number | null> {
    const key = reauthAttemptsKey(family);
    try {
      const results = await this.redis
        .getClient()
        .multi()
        .set(key, '0', 'EX', REAUTH_FAILURE_WINDOW_SECONDS, 'NX')
        .incr(key)
        .exec();
      const [error, count] = results?.[1] ?? [null, null];
      if (error || typeof count !== 'number') throw error ?? new Error('no count returned');
      return count;
    } catch (error) {
      this.logger.warn(
        `Re-authentication attempt counter unavailable: ${error instanceof Error ? error.message : 'unknown'}`,
      );
      return null;
    }
  }

  /**
   * Give back re-entries. A right re-entry passes its own number, which
   * forgives every try up to and including it — as a sign-in does — while
   * tries claimed after it stay counted. Null: nothing was claimed.
   */
  private async releaseReauthAttempt(family: string, by: number | null): Promise<void> {
    if (by === null) return;
    try {
      await this.redis
        .getClient()
        .eval(RELEASE_REAUTH_SCRIPT, 1, reauthAttemptsKey(family), String(by));
    } catch (error) {
      this.logger.warn(
        `Re-authentication attempt counter unavailable: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /** The fifth wrong re-entry signs the whole session out. */
  private async signOutAtReauthLimit(
    family: string,
    attempt: number | null,
    userId: string,
    context: { ipAddress?: string; userAgent?: string },
  ): Promise<void> {
    if (attempt === null || attempt < MAX_REAUTH_FAILURES) return;

    await this.revokeFamily(family, 'reauth_failed');
    await this.audit.record({
      action: 'auth.staff.reauth_locked',
      entityType: 'user',
      entityId: userId,
      userId,
      newValues: { failedAttempts: attempt, withinMinutes: REAUTH_FAILURE_WINDOW_SECONDS / 60 },
      severity: 'critical',
      ...context,
    });
    throw new UnauthenticatedException(
      'That is not correct, and it was the fifth wrong try, so you have been signed out. Sign in again to continue.',
    );
  }

  /** True when this session re-authenticated inside the sensitive-operation window. */
  hasFreshReauth(actor: AuthenticatedActor | null): boolean {
    if (!actor?.reauthenticatedAt) return false;
    const age = Date.now() - new Date(actor.reauthenticatedAt).getTime();
    return age >= 0 && age <= REAUTH_WINDOW_MINUTES * 60_000;
  }

  // -------------------------------------------------------------------------
  // Actor resolution — used by the guards on every request
  // -------------------------------------------------------------------------

  async resolveActor(
    accessToken: string,
    audience: TokenAudience,
  ): Promise<AuthenticatedActor | null> {
    const claims = this.tokens.verifyAccessToken(accessToken, audience);
    if (!claims) return null;

    // The session must still exist and be live. A revoked session invalidates
    // its access token immediately rather than at expiry, which is what makes
    // "remove this person's access now" actually mean now.
    const [session] = await this.database.db
      .select({
        id: sessions.id,
        revokedAt: sessions.revokedAt,
        reauthenticatedAt: sessions.reauthenticatedAt,
        accountStatus: users.status,
      })
      .from(sessions)
      .leftJoin(users, eq(users.id, sessions.userId))
      .where(eq(sessions.id, claims.sid))
      .limit(1);

    if (!session || session.revokedAt) return null;

    /*
      A STAFF SESSION WORKS ONLY WHILE ITS ACCOUNT IS ACTIVE (2026-11-28).

      Suspension and password reset end the account's sessions, and sign-in
      and refresh take turns with them on the account row. This is the safety
      net under both: a session that ever survived, or an account whose status
      was changed directly in the database, stops working on its next request.
      It costs a join on the lookup every request already makes. Donor
      sessions have no account row and are not affected.
    */
    if (claims.aud === 'staff' && session.accountStatus !== 'active') return null;

    /*
      PERMISSIONS COME FROM THE DATABASE, NOT THE TOKEN.

      Same reasoning as `reauthenticatedAt` below, and it took the single-role
      migration to force the issue: with one role holding all 94 permissions,
      the list no longer fitted in a cookie. But the size was only how we found
      out. A permission baked in at login survives its own revocation for the
      life of the token, which means "remove this person's access" does not
      mean now — and that is the one guarantee an admin panel has to keep.

      Donors have none, and asking would be a pointless query on the hottest
      path in the app: every signed-in page view resolves a donor actor.
    */
    const permissions = claims.aud === 'staff' ? await this.resolvePermissions(claims.sub) : [];

    return {
      id: claims.sub,
      audience: claims.aud,
      permissions,
      sessionId: claims.sid,
      // From the SESSION ROW, never from the token. A claim baked in at login
      // could not be revoked, and could be replayed for the life of the token.
      reauthenticatedAt: session.reauthenticatedAt,
    };
  }

  /** Effective permissions are the UNION across every role the user holds. */
  async resolvePermissions(userId: string): Promise<string[]> {
    const rows = await this.database.db
      .selectDistinct({ key: permissionsTable.key })
      .from(userRoles)
      .innerJoin(rolePermissions, eq(rolePermissions.roleId, userRoles.roleId))
      .innerJoin(permissionsTable, eq(permissionsTable.id, rolePermissions.permissionId))
      .where(eq(userRoles.userId, userId));

    return rows.map((row) => row.key);
  }

  async resolveRoleKeys(userId: string): Promise<string[]> {
    const rows = await this.database.db
      .select({ key: roles.key })
      .from(userRoles)
      .innerJoin(roles, eq(roles.id, userRoles.roleId))
      .where(eq(userRoles.userId, userId));

    return rows.map((row) => row.key);
  }

  /** Deny by default: an absent actor, or one without the permission, is refused. */
  hasPermission(actor: AuthenticatedActor | null, permission: string): boolean {
    return actor?.permissions.includes(permission) ?? false;
  }

  matchesAudience(actor: AuthenticatedActor | null, required: TokenAudience): boolean {
    return actor !== null && actor.audience === required;
  }
}
