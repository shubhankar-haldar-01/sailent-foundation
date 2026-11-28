import { describe, expect, it } from 'vitest';

import type { AppConfig } from '../../config/app.config.js';
import {
  EditFingerprintService,
  canonicalJson,
  editFingerprintSchema,
} from './edit-fingerprint.service.js';

const KEY = Buffer.alloc(32, 5).toString('base64');
const withKey = (key?: string) =>
  new EditFingerprintService({ env: { FIELD_ENCRYPTION_KEY: key } } as unknown as AppConfig);

/** 2026-11-28: what an admin form was opened with, sealed. */
describe('EditFingerprintService', () => {
  const service = withKey(KEY);

  it('gives the same fingerprint for the same values in any key order', () => {
    const a = service.of('campaign:1', { title: 'A', goal: 5, nested: { x: 1, y: [1, 2] } });
    const b = service.of('campaign:1', { nested: { y: [1, 2], x: 1 }, goal: 5, title: 'A' });
    expect(a).toBe(b);
  });

  it('changes when any value changes, including the order of a list', () => {
    const base = service.of('campaign:1', { title: 'A', gallery: ['m1', 'm2'] });
    expect(service.of('campaign:1', { title: 'B', gallery: ['m1', 'm2'] })).not.toBe(base);
    expect(service.of('campaign:1', { title: 'A', gallery: ['m2', 'm1'] })).not.toBe(base);
    expect(service.of('campaign:1', { title: 'A', gallery: ['m1'] })).not.toBe(base);
  });

  it('tells null from an empty string, and a number from its text', () => {
    expect(service.of('s', { a: null })).not.toBe(service.of('s', { a: '' }));
    expect(service.of('s', { a: 5 })).not.toBe(service.of('s', { a: '5' }));
  });

  it('never matches across records', () => {
    expect(service.of('donor:1', { name: 'A' })).not.toBe(service.of('donor:2', { name: 'A' }));
  });

  it('is keyed: the same values under another key give another fingerprint', () => {
    const other = withKey(Buffer.alloc(32, 6).toString('base64'));
    expect(other.of('s', { a: 1 })).not.toBe(service.of('s', { a: 1 }));
    // ...and the same key, in another process, gives the same one.
    expect(withKey(KEY).of('s', { a: 1 })).toBe(service.of('s', { a: 1 }));
  });

  it('still works without a key, but only for this process', () => {
    const first = withKey(undefined);
    const second = withKey(undefined);
    expect(editFingerprintSchema.safeParse(first.of('s', { a: 1 })).success).toBe(true);
    expect(first.of('s', { a: 1 })).not.toBe(second.of('s', { a: 1 }));
  });

  it('produces exactly the shape the API accepts', () => {
    const fingerprint = service.of('settings', { organization_name: 'X' });
    expect(fingerprint).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(editFingerprintSchema.safeParse(fingerprint).success).toBe(true);
    expect(editFingerprintSchema.safeParse(`${fingerprint}=`).success).toBe(false);
    expect(editFingerprintSchema.safeParse('').success).toBe(false);
    expect(editFingerprintSchema.safeParse('x'.repeat(42)).success).toBe(false);
  });

  it('compares in constant time, and refuses anything of another length', () => {
    const fingerprint = service.of('s', { a: 1 });
    expect(service.matches(fingerprint, fingerprint)).toBe(true);
    expect(service.matches(service.of('s', { a: 2 }), fingerprint)).toBe(false);
    expect(service.matches(fingerprint.slice(1), fingerprint)).toBe(false);
  });

  it('never carries its key into a serialised copy', () => {
    expect(JSON.stringify(service)).not.toMatch(/key/i);
    expect(Object.keys(service)).not.toContain('key');
  });
});

describe('canonicalJson', () => {
  it('sorts keys at every depth and keeps array order', () => {
    expect(canonicalJson({ b: 1, a: { d: [3, 1], c: null } })).toBe(
      '{"a":{"c":null,"d":[3,1]},"b":1}',
    );
  });

  it('leaves undefined properties out, as JSON does', () => {
    expect(canonicalJson({ a: 1, b: undefined })).toBe(canonicalJson({ a: 1 }));
  });

  it('writes dates and bigints the same way every time', () => {
    const when = new Date('2026-11-28T10:00:00.000Z');
    expect(canonicalJson({ when, big: 12n })).toBe(
      '{"big":"12","when":"2026-11-28T10:00:00.000Z"}',
    );
  });
});
