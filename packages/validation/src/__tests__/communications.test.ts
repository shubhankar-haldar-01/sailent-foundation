import { describe, expect, it } from 'vitest';

import {
  CONTACT_SUBJECT_LABELS,
  contactSubmissionSchema,
  newsletterSubscribeSchema,
  organizationContactSchema,
  organizationSocialSchema,
  phoneHref,
  registrationDetailsSchema,
  staffPasswordSchema,
  staffTokenSchema,
} from '../index.js';

describe('contactSubmissionSchema', () => {
  const valid = {
    name: 'Asha',
    email: ' Asha@Example.org ',
    phone: '+91 98765 43210',
    subject: 'general',
    message: 'I would like to know more about your programmes.',
  };

  it('accepts a real message and normalises the address and the phone number', () => {
    const parsed = contactSubmissionSchema.parse(valid);
    expect(parsed.email).toBe('asha@example.org');
    expect(parsed.phone).toBe('9876543210');
  });

  // Owner, 2026-12-01: the contact form asks for a phone number ("Phone Number *").
  it('requires an Indian mobile number, with or without +91 or a leading 0', () => {
    for (const phone of ['9876543210', '09876543210', '919876543210', '98765-43210']) {
      const parsed = contactSubmissionSchema.safeParse({ ...valid, phone });
      expect(parsed.success, phone).toBe(true);
      if (parsed.success) expect(parsed.data.phone).toBe('9876543210');
    }
    const { phone: _phone, ...withoutPhone } = valid;
    expect(contactSubmissionSchema.safeParse(withoutPhone).success).toBe(false);
    for (const phone of ['', '12345', '5876543210', '98765432101', 'call me', '+1 415 555 0100']) {
      expect(contactSubmissionSchema.safeParse({ ...valid, phone }).success, phone).toBe(false);
    }
  });

  it('refuses an unknown subject, a short message and unknown fields', () => {
    expect(contactSubmissionSchema.safeParse({ ...valid, subject: 'refund' }).success).toBe(false);
    expect(contactSubmissionSchema.safeParse({ ...valid, message: 'hi' }).success).toBe(false);
    expect(contactSubmissionSchema.safeParse({ ...valid, admin: true }).success).toBe(false);
  });

  it('no longer accepts "volunteering" (programme removed 2026-11-22), though it keeps its label', () => {
    expect(contactSubmissionSchema.safeParse({ ...valid, subject: 'volunteering' }).success).toBe(
      false,
    );
    // Older stored messages still read properly in the inbox.
    expect(CONTACT_SUBJECT_LABELS.volunteering).toBe('Volunteering');
  });

  it('refuses a message over the limit', () => {
    expect(contactSubmissionSchema.safeParse({ ...valid, message: 'x'.repeat(5001) }).success).toBe(
      false,
    );
  });
});

describe('newsletterSubscribeSchema', () => {
  it('normalises the address and refuses anything else', () => {
    expect(newsletterSubscribeSchema.parse({ email: ' A@B.org' }).email).toBe('a@b.org');
    expect(newsletterSubscribeSchema.safeParse({ email: 'a@b.org', status: 'x' }).success).toBe(
      false,
    );
  });
});

describe('staffPasswordSchema', () => {
  it('requires 12 characters and refuses known defaults in any case', () => {
    expect(staffPasswordSchema.safeParse('short').success).toBe(false);
    expect(staffPasswordSchema.safeParse('DEVPASSWORD123!').success).toBe(false);
    expect(staffPasswordSchema.safeParse('a'.repeat(129)).success).toBe(false);
    expect(staffPasswordSchema.safeParse('correct horse battery').success).toBe(true);
  });
});

describe('staffTokenSchema', () => {
  it('accepts exactly a 43-character base64url token', () => {
    expect(staffTokenSchema.safeParse('A'.repeat(43)).success).toBe(true);
    expect(staffTokenSchema.safeParse('A'.repeat(42)).success).toBe(false);
    expect(staffTokenSchema.safeParse(`${'A'.repeat(42)}=`).success).toBe(false);
  });
});

describe('organisation settings', () => {
  it('turns blank fields into null rather than empty strings', () => {
    const parsed = organizationContactSchema.parse({
      email: '',
      pressEmail: null,
      phone: '',
      officeHours: '',
      address: { line1: ' 1 Main Road ', line2: '', city: 'Pune' },
    });
    expect(parsed).toMatchObject({
      email: null,
      phone: null,
      officeHours: null,
      address: { line1: '1 Main Road', line2: null, city: 'Pune', state: null },
    });
  });

  it('refuses a bad email or phone', () => {
    const base = { address: {} };
    expect(organizationContactSchema.safeParse({ ...base, email: 'nope' }).success).toBe(false);
    expect(organizationContactSchema.safeParse({ ...base, phone: 'call me' }).success).toBe(false);
  });

  it('allows only https links to known networks', () => {
    expect(
      organizationSocialSchema.safeParse([{ label: 'Facebook', url: 'https://facebook.com/x' }])
        .success,
    ).toBe(true);
    expect(
      organizationSocialSchema.safeParse([{ label: 'Facebook', url: 'http://facebook.com/x' }])
        .success,
    ).toBe(false);
    expect(
      organizationSocialSchema.safeParse([{ label: 'Myspace', url: 'https://myspace.com/x' }])
        .success,
    ).toBe(false);
    expect(
      organizationSocialSchema.safeParse([{ label: 'X', url: 'javascript:alert(1)' }]).success,
    ).toBe(false);
  });

  it('keeps a pre-Phase-13 registration row valid', () => {
    expect(
      registrationDetailsSchema.safeParse({
        registrationNumber: null,
        pan: null,
        section12A: null,
        section80G: null,
      }).success,
    ).toBe(true);
  });

  describe('80G validity, in assessment years (owner, 2026-11-23)', () => {
    const base = {
      registrationNumber: null,
      pan: null,
      section12A: null,
      section80G: 'AAATS1234AF20214',
    };

    it('accepts a validity written as on the approval order', () => {
      const parsed = registrationDetailsSchema.safeParse({
        ...base,
        section80GValidFromAY: '2022-23',
        section80GValidUntilAY: '2026-27',
      });
      expect(parsed.success).toBe(true);
    });

    it('accepts the turn of the century', () => {
      expect(
        registrationDetailsSchema.safeParse({
          ...base,
          section80GValidFromAY: '2099-00',
          section80GValidUntilAY: '2099-00',
        }).success,
      ).toBe(true);
    });

    it.each([
      ['a date', '2022-04-01'],
      ['years that do not follow', '2022-24'],
      ['a single year', '2022'],
    ])('refuses %s', (_label, value) => {
      const parsed = registrationDetailsSchema.safeParse({ ...base, section80GValidFromAY: value });
      expect(parsed.success).toBe(false);
    });

    it('refuses a validity that ends before it starts', () => {
      const parsed = registrationDetailsSchema.safeParse({
        ...base,
        section80GValidFromAY: '2026-27',
        section80GValidUntilAY: '2022-23',
      });
      expect(parsed.success).toBe(false);
      expect(parsed.error?.issues[0]?.path).toEqual(['section80GValidUntilAY']);
    });

    it('refuses a validity without the 80G number it belongs to', () => {
      const parsed = registrationDetailsSchema.safeParse({
        ...base,
        section80G: null,
        section80GValidUntilAY: '2026-27',
      });
      expect(parsed.success).toBe(false);
      expect(parsed.error?.issues[0]?.path).toEqual(['section80G']);
    });
  });

  it('derives a tel: link from a displayed number', () => {
    expect(phoneHref('+91 98765 43210')).toBe('+919876543210');
    expect(phoneHref('020 (2567) 1234')).toBe('02025671234');
  });
});
