import { z } from 'zod';

/**
 * Indian States and Union Territories — all 28 States and 8 Union Territories
 * as recognised by the Government of India.
 *
 * Shared so the API can check an address it will report on Form 10BD against
 * the same list the forms offer (2026-11-27). The web app re-exports it from
 * `apps/web/src/lib/india-locations.ts`, alongside its city lists.
 */
export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

export type IndianState = (typeof INDIAN_STATES)[number];

export const indianStateSchema = z.enum(INDIAN_STATES, {
  errorMap: () => ({ message: 'Choose your state' }),
});

/** An Indian PIN code: six digits, never starting with 0. */
export const pinCodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, 'Enter a 6-digit PIN code, for example 845401');
