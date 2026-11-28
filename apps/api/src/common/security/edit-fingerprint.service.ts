import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';

import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';

import { AppConfig } from '../../config/app.config.js';
import { decodeFieldKey } from './field-encryption.service.js';

/**
 * An edit fingerprint as it travels: HMAC-SHA256 in base64url without
 * padding, which is exactly 43 characters. Anything else is refused at the
 * edge as a validation error, before any service sees it.
 */
export const editFingerprintSchema = z
  .string()
  .regex(
    /^[A-Za-z0-9_-]{43}$/,
    'This page is out of date. Reload it, then make your changes again.',
  );

/** Separates the fingerprint key from every other use of the master key. */
const HKDF_INFO = 'sailent/edit-fingerprint/v1';

/**
 * JSON with every object's keys in sorted order, recursively, so the same
 * values always produce the same text whatever order they were assembled in.
 * Array order is kept: it is meaningful (a gallery's order is part of it).
 * `undefined` properties are left out, as JSON does; a Date becomes its ISO
 * string; a bigint its decimal digits.
 */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonical(value)) ?? 'null';
}

function canonical(value: unknown): unknown {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) return value.map((item) => canonical(item));
  if (typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const item = (value as Record<string, unknown>)[key];
      if (item !== undefined) sorted[key] = canonical(item);
    }
    return sorted;
  }
  return value;
}

/**
 * Fingerprints of what an admin form was opened with (2026-11-28).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * WHY A FINGERPRINT. Admin forms send every field when they save, so a form
 * opened earlier and saved later used to put the older values back over a
 * colleague's newer save. Now the page that opens a form also receives the
 * fingerprint of exactly the values it shows; the save sends it back, and the
 * service recomputes it from the row — locked, inside the save's own
 * transaction — and refuses the save (StaleEditException) if anything changed.
 *
 * It is computed from the CONTENT of the fields the form posts, not from a
 * version counter or `updated_at`. So nothing outside those fields can cause
 * a false refusal (a donation arriving updates the campaign's totals and
 * `updated_at`, which are not part of it), and every writer is detected by
 * construction, including a fix made by hand in the database. No column, so
 * no migration.
 *
 * WHY AN HMAC, NOT A PLAIN HASH. A donor's fingerprint covers their email,
 * phone and PAN. A plain hash would let anyone holding one confirm a guessed
 * value offline; keyed with a server secret it reveals nothing. The key is
 * derived (HKDF) from FIELD_ENCRYPTION_KEY, which production requires. Without
 * it (local development only) a random key is made at start-up: fingerprints
 * are then only good until the API restarts, and an open form saved after a
 * restart is refused once, with the usual "reload" message.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * HOW TO USE IT (every service the same way):
 * - Build the fingerprinted fields with ONE function per entity, from a
 *   database read of the same columns, both for the page (GET) and inside the
 *   save. Never from the request body: types and spelling must match exactly.
 * - The scope names the record ("campaign:<id>"), so a fingerprint of one
 *   record never matches another's.
 * - In the save: lock the row (SELECT … FOR UPDATE), recompute, compare with
 *   `matches`, refuse on a difference, write, then return the fingerprint of
 *   what THIS save wrote, read inside the same transaction — never a re-read
 *   after the commit, which could already be somebody else's.
 */
@Injectable()
export class EditFingerprintService {
  private readonly logger = new Logger(EditFingerprintService.name);
  private readonly key!: Buffer;

  constructor(config: AppConfig) {
    const master = decodeFieldKey(config.env.FIELD_ENCRYPTION_KEY);
    let key: Buffer;
    if (master) {
      key = Buffer.from(hkdfSync('sha256', master, Buffer.alloc(0), HKDF_INFO, 32));
    } else {
      key = randomBytes(32);
      this.logger.warn(
        'FIELD_ENCRYPTION_KEY is not set: edit fingerprints use a key made at start-up, so a form opened before a restart is refused once when saved.',
      );
    }
    // Off the enumerable surface, as in FieldEncryptionService: a serialised
    // service must not carry the key into a log.
    Object.defineProperty(this, 'key', { value: key, enumerable: false, writable: false });
  }

  /** The fingerprint of one record's editable fields. */
  of(scope: string, fields: unknown): string {
    return createHmac('sha256', this.key)
      .update(scope, 'utf8')
      .update('\u0000')
      .update(canonicalJson(fields), 'utf8')
      .digest('base64url');
  }

  /** Whether the fingerprint a form sent is the record's current one. Constant time. */
  matches(sent: string, current: string): boolean {
    const a = Buffer.from(sent, 'utf8');
    const b = Buffer.from(current, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
