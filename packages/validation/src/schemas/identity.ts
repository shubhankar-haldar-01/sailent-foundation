import { z } from 'zod';

import { indianStateSchema, pinCodeSchema } from '../domain/india.js';

/**
 * Donor tax identity (decision A7).
 *
 * Required for the annual Form 10BD statement. PAN is preferred; the
 * alternatives are what the statement accepts. The ID TYPE is stored
 * alongside the number so the export can declare it.
 *
 * Capture is OPTIONAL and the donor's choice (owner, 2026-11-27, replacing
 * "never at checkout"): checkout offers "I want to claim 80G tax relief", and
 * only a donor who turns it on is asked for a PAN and address
 * (`taxClaimSchema`). A donor who does not can add them after paying, on the
 * donation's page, until the Form 10BD deadline; or on their profile.
 */

export const taxIdTypeSchema = z.enum([
  'pan',
  'aadhaar',
  'passport',
  'driving_licence',
  'voter_id',
  'foreign_tin',
]);

export type TaxIdType = z.infer<typeof taxIdTypeSchema>;

/** PAN: five letters, four digits, one letter. */
export const panSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, 'Enter a valid PAN, for example ABCDE1234F');

export const taxIdSchema = z
  .object({
    type: taxIdTypeSchema,
    number: z.string().trim().min(1, 'Enter the identification number').max(64),
  })
  .superRefine((value, ctx) => {
    if (value.type === 'pan') {
      const result = panSchema.safeParse(value.number);
      if (!result.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['number'],
          message: result.error.issues[0]?.message ?? 'Enter a valid PAN',
        });
      }
    }
  });

/**
 * An 80G claim on ONE donation: the PAN and the postal address Form 10BD
 * reports (owner, 2026-11-27). Sent at checkout when the donor turns on "I
 * want to claim 80G tax relief", or after paying from the donation's page.
 *
 * Strict, so nothing else rides along with a PAN. The lengths match the donor
 * profile's address fields.
 */
export const taxClaimSchema = z
  .object({
    pan: panSchema,
    addressLine1: z
      .string()
      .trim()
      .min(3, 'Enter your address')
      .max(160, 'Keep the address under 160 characters'),
    addressLine2: z
      .string()
      .trim()
      .max(160, 'Keep the address under 160 characters')
      .optional()
      .transform((value) => (value ? value : undefined)),
    city: z
      .string()
      .trim()
      .min(2, 'Enter your city or town')
      .max(80, 'Keep the city under 80 characters'),
    state: indianStateSchema,
    postalCode: pinCodeSchema,
  })
  .strict();

export type TaxClaim = z.output<typeof taxClaimSchema>;
export type TaxClaimInput = z.input<typeof taxClaimSchema>;
