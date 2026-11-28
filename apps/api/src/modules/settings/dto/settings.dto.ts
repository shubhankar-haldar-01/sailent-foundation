import { ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

import {
  organizationContactSchema,
  organizationSocialSchema,
  registrationDetailsSchema,
} from '@sailent/validation';

import { editFingerprintSchema } from '../../../common/security/edit-fingerprint.service.js';

/**
 * The site settings, and what each is actually for.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE KEYS ARE A CLOSED SET.
 *
 * `settings` is a key/value table, so an update route that took an arbitrary
 * key would let anybody invent settings nothing reads — a table slowly filling
 * with rows that look meaningful and govern nothing. Every key below exists in
 * the seed, and adding one is a deliberate edit here plus a consumer.
 *
 * Each value is validated against its own shape rather than accepted as
 * whatever JSON arrives: the column is `jsonb`, so without this a number
 * setting could hold a string and the code reading it would fail far away from
 * the edit that caused it.
 * ══════════════════════════════════════════════════════════════════════════
 */
export const SETTING_KEYS = [
  'organization_name',
  'registration_details',
  'donation_minimum_paise',
  'fcra_enabled',
  // Phase 13 (migration 0023): what the public site shows.
  'organization_contact',
  'organization_social',
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

/**
 * Statutory identifiers. Shared with the web (`@sailent/validation`), so the
 * admin form and this route agree. `.strict()` so a typo becomes an error
 * rather than a field nothing reads. Null means "not supplied yet".
 */
export const settingValueSchemas = {
  organization_name: z
    .string()
    .trim()
    .min(1, 'The organisation name cannot be empty')
    .max(200)
    // It goes on receipts and in email. A name that is only whitespace would
    // produce a receipt from nobody.
    .refine((value) => value.trim().length > 0, 'The organisation name cannot be empty'),

  registration_details: registrationDetailsSchema,
  organization_contact: organizationContactSchema,
  organization_social: organizationSocialSchema,

  /*
    Paise, as an integer (decision A2). Money is never a float anywhere in this
    system, and a minimum expressed in rupees would be the one place it was.
  */
  donation_minimum_paise: z
    .number()
    .int('Must be a whole number of paise')
    .min(0, 'Cannot be negative')
    .max(10_000_000, 'A minimum above ₹1,00,000 would refuse almost every donation'),

  fcra_enabled: z.boolean(),
} as const;

/**
 * What the admin form was opened with (2026-11-28): the `editFingerprints`
 * that `GET /admin/settings` returned, one per setting, sent back unchanged.
 *
 * Optional, so a caller that predates fingerprints (a script, an older page)
 * saves exactly as before. Keyed by setting, and the keys are the same closed
 * set as the values: an unknown key is refused here.
 */
const expectedFingerprintsSchema = z.record(z.enum(SETTING_KEYS), editFingerprintSchema);

/** Said for a fingerprint missing from the map: to a person, the page that sent it is out of date. */
const PAGE_OUT_OF_DATE = 'This page is out of date. Reload it, then make your changes again.';

export const updateSettingsSchema = z
  .object({
    organization_name: settingValueSchemas.organization_name.optional(),
    registration_details: settingValueSchemas.registration_details.optional(),
    donation_minimum_paise: settingValueSchemas.donation_minimum_paise.optional(),
    fcra_enabled: settingValueSchemas.fcra_enabled.optional(),
    organization_contact: settingValueSchemas.organization_contact.optional(),
    organization_social: settingValueSchemas.organization_social.optional(),
    /** Recorded on the audit row. Who changed it is not the same as why. */
    reason: z.string().trim().min(3).max(500).optional(),
    expectedFingerprints: expectedFingerprintsSchema.optional(),
  })
  .strict()
  .refine((value) => SETTING_KEYS.some((key) => value[key] !== undefined), 'Nothing to update')
  /*
    A map that is sent must vouch for EVERY key the save writes. One that
    vouched for some keys and not others would let exactly the unvouched key
    put an older value back over a colleague's newer one, and the save would
    still look checked.
  */
  .superRefine((value, ctx) => {
    if (value.expectedFingerprints === undefined) return;
    for (const key of SETTING_KEYS) {
      if (value[key] !== undefined && value.expectedFingerprints[key] === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['expectedFingerprints', key],
          message: PAGE_OUT_OF_DATE,
        });
      }
    }
  });

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

/**
 * The settings the public site may read (`GET /settings/public`). A closed
 * list, checked against the row's `is_public` flag as well — both must agree.
 * `fcra_enabled` is not here.
 */
export const PUBLIC_SETTING_KEYS = [
  'organization_name',
  'registration_details',
  'organization_contact',
  'organization_social',
] as const satisfies readonly SettingKey[];
export type PublicSettingKey = (typeof PUBLIC_SETTING_KEYS)[number];

// ---------------------------------------------------------------------------
// Swagger shapes
// ---------------------------------------------------------------------------

/** The PATCH body as the API docs show it. `updateSettingsSchema` is what is enforced. */
export class UpdateSettingsDto {
  @ApiPropertyOptional({ example: 'Sailent Foundation' }) organization_name?: string;
  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    description:
      'Registration number, PAN, 12A, 80G and its validity, and the rest. Null: not issued yet.',
  })
  registration_details?: Record<string, unknown>;
  @ApiPropertyOptional({ example: 10000, description: 'Paise. Stored; nothing enforces it yet.' })
  donation_minimum_paise?: number;
  @ApiPropertyOptional({ description: 'Stored; nothing reads it.' }) fcra_enabled?: boolean;
  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: true,
    description: 'Email, press email, phone, office hours and address.',
  })
  organization_contact?: Record<string, unknown>;
  @ApiPropertyOptional({
    type: 'array',
    items: { type: 'object', properties: { label: { type: 'string' }, url: { type: 'string' } } },
  })
  organization_social?: { label: string; url: string }[];
  @ApiPropertyOptional({ description: 'Recorded on the audit row.' }) reason?: string;
  @ApiPropertyOptional({
    type: 'object',
    properties: Object.fromEntries(
      SETTING_KEYS.map((key) => [key, { type: 'string', pattern: '^[A-Za-z0-9_-]{43}$' } as const]),
    ),
    additionalProperties: false,
    description:
      'The editFingerprints the form was opened with (GET /admin/settings), sent back unchanged. ' +
      'Optional; when sent it must name every setting the save writes. A save from a form opened ' +
      'before somebody else saved one of those settings is refused with 409 STALE_EDIT, and nothing is written.',
  })
  expectedFingerprints?: Partial<Record<SettingKey, string>>;
}
