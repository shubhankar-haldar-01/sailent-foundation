import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';

import { settings, type DatabaseClient } from '@sailent/database';
import type { AuthenticatedActor } from '@sailent/types';
import type { z } from 'zod';

import { DATABASE } from '../database/database.module.js';
import { AuditService } from '../audit/audit.service.js';
import type { AuditContext } from '../catalog/programs.service.js';
import {
  ConflictException,
  NotFoundException,
  StaleEditException,
  ValidationException,
} from '../../common/exceptions.js';
import { EditFingerprintService } from '../../common/security/edit-fingerprint.service.js';
import { BOUNDED_LOCK_WAIT, isLockTimeout } from '../../common/utils/lock-timeout.js';
import {
  PUBLIC_SETTING_KEYS,
  SETTING_KEYS,
  settingValueSchemas,
  type PublicSettingKey,
  type SettingKey,
  type UpdateSettingsInput,
} from './dto/settings.dto.js';

type Tx = Parameters<Parameters<DatabaseClient['db']['transaction']>[0]>[0];

/** What the public site, receipts and the contact form read. */
export interface OrganisationSettings {
  organization_name: string;
  registration_details: z.output<typeof settingValueSchemas.registration_details>;
  organization_contact: z.output<typeof settingValueSchemas.organization_contact>;
  organization_social: z.output<typeof settingValueSchemas.organization_social>;
}

/**
 * What the admin form opens with, and what a save returns (2026-11-28): every
 * setting with its value, plus the fingerprint of each one's stored value,
 * which the next save sends back as `expectedFingerprints`.
 */
export type SettingsForEditing = Record<SettingKey, unknown> & {
  editFingerprints: Record<SettingKey, string>;
};

/** A save from a form opened before somebody else saved one of the settings it writes. */
const SAVED_SINCE_OPENED =
  'These settings have been saved since you opened them, by someone else or in another tab.';

/** A save that waited the full bound (`BOUNDED_LOCK_WAIT`) on another save of the settings. */
const BEING_SAVED = 'This is being saved by someone else right now. Try again in a moment.';

const EMPTY_PUBLIC_SETTINGS: OrganisationSettings = {
  organization_name: 'Sailent Foundation',
  registration_details: {
    registrationNumber: null,
    pan: null,
    section12A: null,
    section80G: null,
    section80GValidFromAY: null,
    section80GValidUntilAY: null,
    registeredAs: null,
    trustDeedNumber: null,
    registeredOn: null,
    csr1: null,
  },
  organization_contact: {
    email: null,
    pressEmail: null,
    phone: null,
    officeHours: null,
    address: { line1: null, line2: null, city: null, state: null, postalCode: null, country: null },
  },
  organization_social: [],
};

/**
 * Site settings.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHAT READS EACH ROW (as of Phase 13, 2026-10-07).
 *
 *   organization_name     — the public site (`GET /settings/public`: footer,
 *                           about page, structured data).
 *   registration_details  — the About page, and receipts: a receipt snapshots
 *                           `registrationNumber` when it is issued.
 *   organization_contact  — footer, contact page, structured data; contact-
 *                           form messages are emailed to its `email`.
 *   organization_social   — footer and contact page.
 *   donation_minimum_paise — NOTHING READS THIS. The donation flow does not
 *                           enforce it; the admin screen says so on the field.
 *   fcra_enabled          — NOTHING READS THIS either. The FCRA handling in
 *                           `donation-capture.service.ts` is hard-coded; this
 *                           is a legal question before it is an engineering one.
 *
 * The two unread rows are stored and returned honestly rather than quietly
 * dropped. Wiring them would change the donation flow (Phase 11), which
 * Phase 13 deliberately does not.
 *
 * Email still goes out under the sender in `RESEND_FROM_EMAIL` (the worker's
 * environment), and the worker
 * templates name the organisation in their own wording.
 * ══════════════════════════════════════════════════════════════════════════
 */
@Injectable()
export class SettingsService {
  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
    private readonly audit: AuditService,
    private readonly fingerprints: EditFingerprintService,
  ) {}

  /**
   * Every known setting, with its current value.
   *
   * Through the pool, unless a save passes its own transaction. With
   * `forUpdate` every row is locked as it is read, always in key order: two
   * saves then queue one behind the other, where locking in any other order
   * could leave each holding a row the other waits for.
   */
  async read(
    executor: DatabaseClient['db'] | Tx = this.database.db,
    { forUpdate = false }: { forUpdate?: boolean } = {},
  ): Promise<Record<SettingKey, unknown>> {
    const query = executor
      .select({ key: settings.key, value: settings.value })
      .from(settings)
      .where(inArray(settings.key, [...SETTING_KEYS]))
      .orderBy(asc(settings.key));
    const rows = forUpdate ? await query.for('update') : await query;

    const byKey = new Map(rows.map((row) => [row.key, row.value]));

    /*
      Missing rows are reported, not silently defaulted. A settings screen that
      invents a value for a row nobody seeded would show an administrator a
      number the application is not actually using.
    */
    const missing = SETTING_KEYS.filter((key) => !byKey.has(key));
    if (missing.length > 0) {
      throw new NotFoundException(
        `These settings are not present in the database: ${missing.join(', ')}. ` +
          'Seed reference data with `pnpm db:seed --reference`.',
      );
    }

    return Object.fromEntries(SETTING_KEYS.map((key) => [key, byKey.get(key)])) as Record<
      SettingKey,
      unknown
    >;
  }

  /** What the admin form opens with: every setting, and the fingerprint of each one. */
  async readForEditing(): Promise<SettingsForEditing> {
    const values = await this.read();
    return { ...values, editFingerprints: this.editFingerprintsOf(values) };
  }

  /**
   * THE fingerprint builder for settings (2026-11-28): used for the page that
   * opens the form and inside the save, always over values read from the
   * database, never over a request body, whose spelling and types can differ.
   *
   * One fingerprint PER KEY, over that key's stored value, rather than one for
   * the whole page: a save is compared only over the keys it writes, so a
   * change to the contact details does not refuse a save that writes only the
   * name. The admin form writes every section it shows, so for that form
   * Settings still counts as one page.
   */
  private editFingerprintsOf(values: Record<SettingKey, unknown>): Record<SettingKey, string> {
    return Object.fromEntries(
      SETTING_KEYS.map((key) => [key, this.fingerprints.of(`settings:${key}`, values[key])]),
    ) as Record<SettingKey, string>;
  }

  /**
   * The settings the public site may show, validated and with every field
   * present. Only rows that are BOTH in `PUBLIC_SETTING_KEYS` and flagged
   * `is_public` are read. A missing or malformed row reads as empty — the
   * public site must render (without that detail) rather than fail.
   */
  async publicSettings(): Promise<OrganisationSettings> {
    const rows = await this.database.db
      .select({ key: settings.key, value: settings.value })
      .from(settings)
      .where(and(inArray(settings.key, [...PUBLIC_SETTING_KEYS]), eq(settings.isPublic, true)));

    const result: OrganisationSettings = structuredClone(EMPTY_PUBLIC_SETTINGS);
    for (const row of rows) {
      const key = row.key as PublicSettingKey;
      const parsed = settingValueSchemas[key].safeParse(row.value);
      if (parsed.success) {
        (result as unknown as Record<string, unknown>)[key] = parsed.data;
      }
    }
    result.registration_details = {
      ...EMPTY_PUBLIC_SETTINGS.registration_details,
      ...result.registration_details,
    };
    return result;
  }

  /**
   * Update one or more settings.
   *
   * Each key is written in its own statement inside ONE transaction, so a
   * rejected value cannot leave half an edit applied — an organisation name
   * saved beside registration details that were refused would be the kind of
   * partial state nobody goes looking for.
   *
   * ══════════════════════════════════════════════════════════════════════════
   * A SAVE FROM A FORM OPENED BEFORE SOMEBODY ELSE SAVED IS REFUSED (owner,
   * 2026-11-28: "go ahead with all").
   *
   * The admin form sends every section when it saves, so a form opened earlier
   * and saved later used to put its older values back over a colleague's newer
   * save, the PAN, 80G and 12A numbers printed on receipts included. The form
   * now sends back the `editFingerprints` it was opened with, and they are
   * compared HERE, inside the save's transaction, against rows this
   * transaction has locked. A comparison made before the transaction could
   * pass, and a colleague's save then commit between it and the write; under
   * the lock nothing can change in between. A refused save rolls back:
   * nothing is written and nothing is audited.
   *
   * Only the keys this save writes are compared. A fingerprint sent for a key
   * it does not write is accepted and not compared: nothing of that key is
   * written, so nothing of it can be put back. A request without
   * `expectedFingerprints` (a script, an older page) is not compared at all.
   *
   * The fingerprints returned are those of what THIS save wrote, read inside
   * its own transaction. A re-read after the commit could already be somebody
   * else's save, and the form would adopt it while showing this person's
   * values.
   * ══════════════════════════════════════════════════════════════════════════
   */
  async update(
    input: UpdateSettingsInput,
    actor: AuthenticatedActor,
    context: AuditContext,
  ): Promise<SettingsForEditing> {
    const changes = SETTING_KEYS.filter((key) => input[key] !== undefined);
    if (changes.length === 0) {
      throw new ValidationException([{ code: 'nothing_to_update', message: 'Nothing to update.' }]);
    }

    const saved = await this.database.db
      .transaction(async (tx) => {
        // First, so a colleague's save in progress is waited on for a bounded time only.
        await tx.execute(BOUNDED_LOCK_WAIT);
        // What this save replaces, locked until it commits or rolls back.
        const before = await this.read(tx, { forUpdate: true });

        const expected = input.expectedFingerprints;
        if (expected) {
          const current = this.editFingerprintsOf(before);
          for (const key of changes) {
            const sent = expected[key];
            // The DTO makes the map name every key written; a key it lacks is
            // refused here too, never waved through.
            if (sent === undefined || !this.fingerprints.matches(sent, current[key])) {
              throw new StaleEditException(SAVED_SINCE_OPENED);
            }
          }
        }

        for (const key of changes) {
          const result = await tx
            .update(settings)
            .set({ value: input[key] as never, updatedBy: actor.id, updatedAt: new Date() })
            .where(eq(settings.key, key))
            .returning({ key: settings.key });

          // Every row was read and locked above, so this cannot match nothing —
          // but a settings write that silently matched nothing is worth refusing.
          if (result.length === 0) {
            throw new NotFoundException(`Setting ${key} does not exist.`);
          }
        }

        const after = await this.read(tx);
        return { before, after, editFingerprints: this.editFingerprintsOf(after) };
      })
      .catch((error: unknown) => {
        // A lock wait past the bound rolled the save back, so nothing was
        // written and it can simply be tried again. Anything else as it was.
        throw isLockTimeout(error) ? new ConflictException(BEING_SAVED) : error;
      });

    /*
      ONE audit row for the edit, holding only the keys that changed.

      Not one row per key: an administrator who changes the organisation name
      and the PAN together did one thing, and splitting it makes the log read
      as two unrelated edits a second apart.

      Both sides were read inside the save's transaction, under its locks, so
      they are exactly what this save replaced and what it wrote.
    */
    await this.audit.record({
      actorType: 'user',
      userId: actor.id,
      action: 'settings.update',
      entityType: 'settings',
      oldValues: Object.fromEntries(changes.map((key) => [key, saved.before[key]])),
      newValues: Object.fromEntries(changes.map((key) => [key, saved.after[key]])),
      reason: input.reason,
      // Statutory identifiers and the name on every receipt. Not routine.
      severity: 'warning',
      ...context,
    });

    return { ...saved.after, editFingerprints: saved.editFingerprints };
  }
}
