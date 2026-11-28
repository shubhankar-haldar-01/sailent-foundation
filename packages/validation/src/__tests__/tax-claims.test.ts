import { describe, expect, it } from 'vitest';

import {
  form10BDDeadline,
  indianFinancialYearOf,
  offers80GFrom,
  pinCodeSchema,
  taxClaimSchema,
  taxDetailsOpen,
  yearLabel,
} from '../index.js';

/**
 * 80G claims (owner, 2026-11-27): what a claim must contain, which year a
 * donation belongs to, when the foundation can accept a claim, and until when.
 */

const CLAIM = {
  pan: 'abcde1234f',
  addressLine1: '14 Lake Road',
  city: 'Pune',
  state: 'Maharashtra',
  postalCode: '411001',
};

describe('taxClaimSchema', () => {
  it('accepts a complete claim and upper-cases the PAN', () => {
    const parsed = taxClaimSchema.parse(CLAIM);
    expect(parsed.pan).toBe('ABCDE1234F');
    expect(parsed.addressLine2).toBeUndefined();
  });

  it('treats an empty second address line as absent', () => {
    expect(taxClaimSchema.parse({ ...CLAIM, addressLine2: '  ' }).addressLine2).toBeUndefined();
  });

  it.each(['ABCD1234F', 'ABCDE12345', 'ABCDE1234', '12345ABCDE', ''])(
    'refuses the PAN %j',
    (pan) => {
      const result = taxClaimSchema.safeParse({ ...CLAIM, pan });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.path).toEqual(['pan']);
    },
  );

  it.each(['012345', '12345', '1234567', '41100A'])('refuses the PIN %j', (postalCode) => {
    const result = taxClaimSchema.safeParse({ ...CLAIM, postalCode });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['postalCode']);
  });

  it('refuses a state that is not an Indian State or Union Territory', () => {
    const result = taxClaimSchema.safeParse({ ...CLAIM, state: 'Atlantis' });
    expect(result.error?.issues[0]?.path).toEqual(['state']);
  });

  it.each(['addressLine1', 'city'] as const)('requires %s', (field) => {
    const result = taxClaimSchema.safeParse({ ...CLAIM, [field]: '' });
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });

  it('refuses anything else riding along with a PAN', () => {
    expect(taxClaimSchema.safeParse({ ...CLAIM, aadhaar: '123412341234' }).success).toBe(false);
  });

  it('keeps the PIN rule usable on its own', () => {
    expect(pinCodeSchema.safeParse('845401').success).toBe(true);
  });
});

describe('indianFinancialYearOf', () => {
  it('turns the year at midnight on 1 April in India, not in UTC', () => {
    // 00:30 IST on 1 April 2027 is 19:00 UTC on 31 March.
    expect(indianFinancialYearOf(new Date('2027-03-31T19:00:00Z'))).toBe(2027);
    // 23:59 IST on 31 March 2027.
    expect(indianFinancialYearOf(new Date('2027-03-31T18:29:00Z'))).toBe(2026);
    expect(indianFinancialYearOf(new Date('2026-11-27T06:00:00Z'))).toBe(2026);
  });

  it('labels a year as the forms write it', () => {
    expect(yearLabel(2026)).toBe('2026-27');
    expect(yearLabel(2099)).toBe('2099-00');
  });
});

describe('the Form 10BD deadline', () => {
  it('is the end of 31 May after the financial year, in India', () => {
    expect(form10BDDeadline(2026).toISOString()).toBe('2027-05-31T18:29:59.999Z');
  });

  it('is open until 23:59 IST on 31 May and closed at 00:00 IST on 1 June', () => {
    expect(taxDetailsOpen(2026, new Date('2027-05-31T18:29:00Z'))).toBe(true);
    expect(taxDetailsOpen(2026, new Date('2027-05-31T18:30:00Z'))).toBe(false);
  });
});

describe('offers80GFrom', () => {
  const registered = {
    section80G: 'AAATS1234F/80G/2022-23',
    section80GValidFromAY: null,
    section80GValidUntilAY: null,
  };

  it('needs an 80G number', () => {
    expect(offers80GFrom(null, 2026)).toBe(false);
    expect(offers80GFrom({ ...registered, section80G: null }, 2026)).toBe(false);
    expect(offers80GFrom({ ...registered, section80G: '   ' }, 2026)).toBe(false);
  });

  it('accepts the number alone when no validity is entered', () => {
    expect(offers80GFrom(registered, 2026)).toBe(true);
  });

  it('checks the assessment year (financial year + 1) against the validity', () => {
    const valid = {
      ...registered,
      section80GValidFromAY: '2022-23',
      section80GValidUntilAY: '2026-27',
    };
    // FY 2025-26 → AY 2026-27: the last year covered.
    expect(offers80GFrom(valid, 2025)).toBe(true);
    // FY 2026-27 → AY 2027-28: after the approval lapsed.
    expect(offers80GFrom(valid, 2026)).toBe(false);
    // FY 2020-21 → AY 2021-22: before it began.
    expect(offers80GFrom(valid, 2020)).toBe(false);
  });

  it('checks only the end that is entered', () => {
    expect(offers80GFrom({ ...registered, section80GValidUntilAY: '2030-31' }, 2026)).toBe(true);
    expect(offers80GFrom({ ...registered, section80GValidFromAY: '2028-29' }, 2026)).toBe(false);
  });
});
