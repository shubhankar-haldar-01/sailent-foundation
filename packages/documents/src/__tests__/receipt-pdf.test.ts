import { inflateSync } from 'node:zlib';

import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';

import {
  donorAddressLine,
  maskEmail,
  maskPan,
  maskPhone,
  organisationFromSettings,
  organisationFromSnapshot,
  type ReceiptPdfOrganisation,
} from '../organisation.js';
import { paymentModeLabel } from '../payment-mode.js';
import { receiptPdfInput, type StoredReceipt } from '../receipt-document.js';
import { renderReceiptPdf, type ReceiptPdfInput } from '../receipt-pdf.js';

const ORG: ReceiptPdfOrganisation = {
  name: 'Sailent Foundation',
  addressLine: null,
  email: null,
  phone: null,
  pan: null,
  section80G: null,
  section80GValidFromAY: null,
  section80GValidUntilAY: null,
  section12A: null,
};

const input = (overrides: Partial<ReceiptPdfInput> = {}): ReceiptPdfInput => ({
  copy: 'donor',
  receiptNumber: 'SFL-2026-000123',
  issuedAt: new Date('2026-11-18T20:45:00.000Z'),
  donor: { name: 'Asha Verma' },
  organisation: ORG,
  campaignTitle: 'School kits for Ward 12',
  programTitle: 'Education',
  amount: 251_050,
  lines: [
    {
      itemName: 'School kit',
      itemType: 'product',
      quantity: 3,
      unitPrice: 75_000,
      totalPrice: 225_000,
    },
    {
      itemName: 'Additional donation',
      itemType: 'custom',
      quantity: 1,
      unitPrice: 26_050,
      totalPrice: 26_050,
    },
  ],
  donationReference: 'DON-7K2MPQ4X',
  paymentReference: null,
  registrationNumber: null,
  verifyUrl: 'https://sailent.example/donation/DON-7K2MPQ4X',
  ...overrides,
});

/** Every string drawn in the PDF, as the hex pdf-lib writes it, upper-case. */
function drawnText(pdf: Buffer): string {
  const raw = pdf.toString('latin1');
  let text = '';
  for (const match of raw.matchAll(/stream\r?\n/g)) {
    const start = match.index + match[0].length;
    try {
      text += inflateSync(pdf.subarray(start, raw.indexOf('endstream', start))).toString('latin1');
    } catch {
      // An image or font stream, not page text.
    }
  }
  return text.toUpperCase();
}
/** How a string appears in `drawnText` (WinAnsi bytes as hex; • is 0x95). */
const hex = (value: string) =>
  Buffer.from(value.replace(/•/g, '\x95'), 'latin1').toString('hex').toUpperCase();
/**
 * A string drawn ON ITS OWN, as a label is. "PAN" also appears inside the tax
 * note's sentence, so a plain search for it would always succeed.
 */
const alone = (value: string) => `<${hex(value)}>`;

describe('renderReceiptPdf', () => {
  it('draws an ordinary gift on one A4 page, titled with the receipt number', async () => {
    const pdf = await PDFDocument.load(await renderReceiptPdf(input()));

    expect(pdf.getPageCount()).toBe(1);
    const { width, height } = pdf.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([595, 842]);
    expect(pdf.getTitle()).toBe('Donation receipt SFL-2026-000123');
  });

  it('gives the same bytes for the same receipt, so a retried email carries the same file', async () => {
    const first = await renderReceiptPdf(input());
    const second = await renderReceiptPdf(input());

    expect(Buffer.compare(first, second)).toBe(0);
  });

  it('prints the donor’s email and phone masked, never as given', async () => {
    const text = drawnText(
      await renderReceiptPdf(
        input({
          donor: {
            name: 'Asha Verma',
            email: 'asha.verma@example.org',
            phone: '+91 98765 43210',
            place: 'Pune, Maharashtra',
          },
          paymentReference: 'pay_TEST123',
        }),
      ),
    );

    expect(text).toContain(hex('ash•••••@example.org'));
    expect(text).toContain(hex('+91 •••••• 3210'));
    expect(text).toContain(hex('Pune, Maharashtra'));
    expect(text).toContain(hex('pay_TEST123'));
    expect(text).not.toContain(hex('asha.verma@'));
    expect(text).not.toContain(hex('98765'));
  });

  it('carries no contact details, address, PAN or payment id on the public copy, whatever is passed', async () => {
    const text = drawnText(
      await renderReceiptPdf(
        input({
          copy: 'public',
          donor: {
            name: 'Asha Verma',
            email: 'asha.verma@example.org',
            phone: '+91 98765 43210',
            place: 'Pune, Maharashtra',
            address: '14 Lake Road, Pune 411001, Maharashtra',
            pan: 'ABCDE1234F',
          },
          paymentReference: 'pay_TEST123',
        }),
      ),
    );

    expect(text).toContain(hex('Asha Verma'));
    expect(text).not.toContain(alone('PAN'));
    for (const absent of [
      'Email',
      'Phone',
      'Place',
      'Transaction ID',
      'pay_TEST123',
      '14 Lake Road',
      'ABCDE',
      'ash•••••',
    ]) {
      expect(text).not.toContain(hex(absent));
    }
  });

  it('prints the donor’s address and PAN on their own copy, the PAN masked even when given in full', async () => {
    const text = drawnText(
      await renderReceiptPdf(
        input({
          donor: {
            name: 'Asha Verma',
            address: '14 Lake Road, Pune 411001, Maharashtra',
            pan: 'ABCDE1234F',
          },
        }),
      ),
    );

    expect(text).toContain(hex('14 Lake Road, Pune 411001,'));
    expect(text).toContain(alone('PAN'));
    expect(text).toContain(hex('ABCDE••••F'));
    expect(text).not.toContain(hex('1234F'));
    // The address replaces the older "Place" row.
    expect(text).not.toContain(hex('Place'));
  });

  it('leaves out a PAN that is not one', async () => {
    const text = drawnText(
      await renderReceiptPdf(input({ donor: { name: 'Asha Verma', pan: 'not a pan' } })),
    );
    expect(text).not.toContain(alone('PAN'));
    expect(text).not.toContain(hex('not a pan'));
  });

  it('prints the mode of payment the receipt recorded', async () => {
    const text = drawnText(await renderReceiptPdf(input({ paymentMode: 'UPI' })));
    expect(text).toContain(hex('UPI · Razorpay'));
    expect(text).toContain(hex('UPI'));
  });

  it('draws a receipt from before the mode was recorded exactly as before', async () => {
    const legacy = await renderReceiptPdf(input());
    const nullMode = await renderReceiptPdf(input({ paymentMode: null }));

    expect(Buffer.compare(legacy, nullMode)).toBe(0);
    expect(drawnText(legacy)).toContain(hex('Online · Razorpay'));
  });

  it('fits a fully filled receipt for an ordinary gift on one page', async () => {
    const pdf = await PDFDocument.load(
      await renderReceiptPdf(
        input({
          organisation: {
            ...ORG,
            addressLine: '12 Gandhi Road, Meena Bazar, Motihari 845401, Bihar',
            email: 'help@example.org',
            phone: '+91 88514 40681',
            pan: 'AAATS1234F',
            section80G: 'AAATS1234FF20214',
            section80GValidFromAY: '2022-23',
            section80GValidUntilAY: '2026-27',
            section12A: 'AAATS1234FE20214',
          },
          registrationNumber: 'REG/2019/42',
          donor: {
            name: 'Asha Verma',
            email: 'asha.verma@example.org',
            phone: '+91 98765 43210',
            address:
              'Flat 4B, Lakeview Apartments, 14 Lake Road, Koregaon Park, Pune 411001, Maharashtra',
            pan: 'ABCDE1234F',
          },
          paymentReference: 'pay_TEST123',
          paymentMode: 'Net banking',
        }),
      ),
    );

    expect(pdf.getPageCount()).toBe(1);
  });

  it('shows the organisation’s registrations only when they were entered', async () => {
    const without = drawnText(await renderReceiptPdf(input()));
    expect(without).not.toContain(hex('ORGANISATION PAN'));
    expect(without).not.toContain(hex('80G REGISTRATION'));

    const withNumbers = drawnText(
      await renderReceiptPdf(
        input({
          organisation: { ...ORG, pan: 'AAATS1234F', section80G: 'AAATS1234FF20214' },
          registrationNumber: 'REG/2019/42',
        }),
      ),
    );
    expect(withNumbers).toContain(hex('AAATS1234F'));
    expect(withNumbers).toContain(hex('AAATS1234FF20214'));
    expect(withNumbers).toContain(hex('REG/2019/42'));
    expect(withNumbers).not.toContain(hex('12A REGISTRATION'));
  });

  describe('the 80G validity, as the approval order words it (owner, 2026-11-23)', () => {
    const withValidity = (from: string | null, until: string | null, number = 'AAATS1234FF20214') =>
      renderReceiptPdf(
        input({
          organisation: {
            ...ORG,
            section80G: number,
            section80GValidFromAY: from,
            section80GValidUntilAY: until,
          },
        }),
      ).then(drawnText);

    it('prints both assessment years beside the number', async () => {
      const text = await withValidity('2022-23', '2026-27');
      expect(text).toContain(hex('AAATS1234FF20214'));
      // Wrapped to the cell, so the words are checked.
      for (const part of ['Valid', 'AY', '2022-23', '2026-27']) expect(text).toContain(hex(part));
    });

    it('prints only the end when only the end was entered', async () => {
      const text = await withValidity(null, '2026-27');
      expect(text).toContain(hex('until'));
      expect(text).toContain(hex('2026-27'));
    });

    it('prints no validity when none was entered', async () => {
      const text = await withValidity(null, null);
      expect(text).not.toContain(hex('Valid'));
    });

    it('prints no validity without an 80G number to belong to', async () => {
      const text = drawnText(
        await renderReceiptPdf(
          input({
            organisation: {
              ...ORG,
              section80GValidFromAY: '2022-23',
              section80GValidUntilAY: '2026-27',
            },
          }),
        ),
      );
      expect(text).not.toContain(hex('2026-27'));
    });
  });

  it('says a receipt, never a certificate, and claims nothing that is not a record', async () => {
    const text = drawnText(await renderReceiptPdf(input()));

    // The note wraps, so its words are checked rather than the whole sentence.
    expect(text).toContain(hex('About this receipt'));
    for (const word of ['tax-exemption', '80G,', '10BE', '10BD']) {
      expect(text).toContain(hex(word));
    }
    // The case drawn, not lower case: the bytes are compared exactly.
    for (const claim of ['Non-corpus', 'Authorised signatory', 'charges', 'Corpus']) {
      expect(text).not.toContain(hex(claim));
    }
  });

  it('adds the verification QR only when there is a page to verify against', async () => {
    const withQr = await renderReceiptPdf(input());
    const withoutQr = await renderReceiptPdf(input({ verifyUrl: null }));

    expect(drawnText(withQr)).toContain(hex('Scan to verify'));
    expect(drawnText(withoutQr)).not.toContain(hex('Scan to verify'));
  });

  it('continues a long gift onto further pages rather than drawing past the footer', async () => {
    const lines = Array.from({ length: 40 }, (_, index) => ({
      itemName: `Ration kit ${index + 1}`,
      itemType: 'product',
      quantity: 1,
      unitPrice: 120_000,
      totalPrice: 120_000,
    }));

    const pdf = await PDFDocument.load(
      await renderReceiptPdf(input({ lines, amount: 40 * 120_000 })),
    );

    expect(pdf.getPageCount()).toBeGreaterThan(1);
  });

  it('draws names the standard fonts cannot, without failing', async () => {
    const pdf = await renderReceiptPdf(
      input({ donor: { name: 'आशा वर्मा' }, campaignTitle: 'स्कूल किट 🎒', lines: [] }),
    );

    expect((await PDFDocument.load(pdf)).getPageCount()).toBe(1);
  });
});

describe('organisationFromSettings', () => {
  it('takes only what was entered, and never a placeholder', () => {
    expect(organisationFromSettings([])).toEqual({ ...ORG });

    expect(
      organisationFromSettings([
        { key: 'organization_name', value: 'Sailent Foundation Trust' },
        {
          key: 'organization_contact',
          value: {
            email: 'help@example.org',
            phone: ' ',
            address: {
              line1: '12 Gandhi Road',
              city: 'Motihari',
              postalCode: '845401',
              state: 'Bihar',
            },
          },
        },
        { key: 'registration_details', value: { pan: 'AAATS1234F', section80G: null } },
      ]),
    ).toEqual({
      name: 'Sailent Foundation Trust',
      addressLine: '12 Gandhi Road, Motihari 845401, Bihar',
      email: 'help@example.org',
      phone: null,
      pan: 'AAATS1234F',
      section80G: null,
      section80GValidFromAY: null,
      section80GValidUntilAY: null,
      section12A: null,
    });
  });
});

describe('organisationFromSnapshot', () => {
  it('reads the snapshot a receipt stored, tolerantly', () => {
    expect(
      organisationFromSnapshot({
        name: 'Sailent Foundation Trust',
        pan: 'AAATS1234F',
        section80G: 'AAATS1234FF20214',
        section80GValidUntilAY: '2026-27',
        addressLine: 42,
      }),
    ).toEqual({
      ...ORG,
      name: 'Sailent Foundation Trust',
      pan: 'AAATS1234F',
      section80G: 'AAATS1234FF20214',
      section80GValidUntilAY: '2026-27',
    });
  });

  it('gives null for a receipt with no snapshot, so it is drawn live as before', () => {
    expect(organisationFromSnapshot(null)).toBeNull();
    expect(organisationFromSnapshot({})).toBeNull();
    expect(organisationFromSnapshot('text')).toBeNull();
  });
});

describe('receiptPdfInput', () => {
  const stored: StoredReceipt = {
    receiptNumber: 'SFL-2026-000123',
    issuedAt: new Date('2026-11-18T20:45:00.000Z'),
    donorName: 'Asha Verma',
    donorEmail: 'asha.verma@example.org',
    campaignTitle: 'School kits',
    programTitle: 'Education',
    amount: 100_000,
    lineItems: [
      {
        itemName: 'School kit',
        itemType: 'product',
        quantity: 1,
        unitPrice: 100_000,
        totalPrice: 100_000,
      },
    ],
    paymentReference: 'pay_TEST123',
    registrationNumber: 'REG/2019/42',
    organisationSnapshot: { name: 'Sailent Foundation (as issued)', pan: 'AAATS1234F' },
    donorAddress: '14 Lake Road, Pune 411001, Maharashtra',
    donorPhoneMasked: '+91 •••••• 3210',
    donorPanMasked: 'ABCDE••••F',
    paymentMode: 'UPI',
    donationReference: 'DON-7K2MPQ4X',
  };
  const live: ReceiptPdfOrganisation = { ...ORG, name: 'Sailent Foundation (renamed later)' };

  it('draws a snapshot receipt from its own columns only, whatever the settings say now', () => {
    const result = receiptPdfInput('donor', stored, {
      verifyUrl: null,
      liveOrganisation: live,
      legacyDonor: { email: 'new@example.org', place: 'Mumbai' },
    });

    expect(result.organisation.name).toBe('Sailent Foundation (as issued)');
    expect(result.donor).toEqual({
      name: 'Asha Verma',
      email: 'asha.verma@example.org',
      phone: '+91 •••••• 3210',
      address: '14 Lake Road, Pune 411001, Maharashtra',
      pan: 'ABCDE••••F',
    });
    expect(result.paymentMode).toBe('UPI');
  });

  it('draws a receipt from before snapshots from the live settings, as before', () => {
    const legacy: StoredReceipt = {
      ...stored,
      organisationSnapshot: null,
      donorAddress: null,
      donorPhoneMasked: null,
      donorPanMasked: null,
      paymentMode: null,
    };
    const result = receiptPdfInput('donor', legacy, {
      verifyUrl: null,
      liveOrganisation: live,
      legacyDonor: { email: 'asha.verma@example.org', phone: '+91 98765 43210', place: 'Pune' },
    });

    expect(result.organisation.name).toBe('Sailent Foundation (renamed later)');
    expect(result.donor).toEqual({
      name: 'Asha Verma',
      email: 'asha.verma@example.org',
      phone: '+91 98765 43210',
      place: 'Pune',
    });
    expect(result.paymentMode).toBeNull();
  });
});

describe('maskPan', () => {
  it.each([
    ['ABCDE1234F', 'ABCDE••••F'],
    [' abcde1234f ', 'ABCDE••••F'],
    ['ABCDE••••F', 'ABCDE••••F'],
    ['ABCDE12345', null],
    ['', null],
    [null, null],
  ])('maskPan(%s) → %s', (value, masked) => {
    expect(maskPan(value)).toBe(masked);
  });
});

describe('paymentModeLabel', () => {
  it.each([
    ['upi', 'UPI'],
    ['card', 'Card'],
    ['netbanking', 'Net banking'],
    ['wallet', 'Wallet'],
    ['emandate', 'Online'],
    [null, 'Online'],
  ])('paymentModeLabel(%s) → %s', (method, label) => {
    expect(paymentModeLabel(method)).toBe(label);
  });
});

describe('donorAddressLine', () => {
  it('writes the address as one line, leaving out what is empty', () => {
    expect(
      donorAddressLine({
        line1: '14 Lake Road',
        line2: ' ',
        city: 'Pune',
        postalCode: '411001',
        state: 'Maharashtra',
      }),
    ).toBe('14 Lake Road, Pune 411001, Maharashtra');
    expect(donorAddressLine({})).toBeNull();
  });
});

describe('masking', () => {
  it.each([
    ['shubhankarroy974@gmail.com', 'shu•••••@gmail.com'],
    ['asha@example.org', 'a•••••@example.org'],
    ['not-an-address', '•••••'],
  ])('maskEmail(%s) → %s', (email, masked) => {
    expect(maskEmail(email)).toBe(masked);
  });

  it.each([
    ['+91 98765 44321', '+91 •••••• 4321'],
    ['919876544321', '+91 •••••• 4321'],
    ['020 4000 1234', '•••••• 1234'],
    ['12', '••••••'],
  ])('maskPhone(%s) → %s', (phone, masked) => {
    expect(maskPhone(phone)).toBe(masked);
  });
});
