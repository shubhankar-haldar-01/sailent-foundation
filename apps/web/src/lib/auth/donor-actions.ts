'use server';

import { redirect } from 'next/navigation';

import { API_PREFIX } from '@sailent/config';

import { actionForwardingHeaders } from '@/lib/api/forwarding';

import { clearDonorSession, readDonorSession, writeDonorSession } from './donor-session';
import { sameSitePath } from '@/lib/security/return-path';

const API_BASE = process.env.API_URL ?? 'http://localhost:4000';

export interface DonorSignInState {
  error?: string;
  /** Set once a code has been sent, so the form shows the code field. */
  email?: string;
  sent?: boolean;
}

/**
 * An address, loosely checked and consistently normalised.
 *
 * Deliberately permissive: it trims, lower-cases and asks only for something
 * shaped like an address. A stricter rule here would reject valid addresses for
 * the sake of an error the API produces anyway — this exists so somebody who
 * typed their name in the box is told immediately rather than after a round
 * trip.
 *
 * The lower-casing matters beyond tidiness. The API normalises the same way and
 * the database's unique index is on `lower(btrim(email))`, so a capital first
 * letter from a phone keyboard must not become a second rate-limit bucket or a
 * lookup that misses the donor it belongs to.
 */
function normaliseEmail(raw: string): string | null {
  const value = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? value : null;
}

/**
 * Ask for a sign-in code.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THIS ALWAYS REPORTS SUCCESS, AND THAT IS THE POINT.
 *
 * The API answers identically whether or not the number belongs to a donor,
 * because anything else makes this a way to ask "has this person donated?" —
 * exactly the fact a donor expects us to keep. The UI must not undo that by
 * being more helpful: it moves to the code step either way.
 * ══════════════════════════════════════════════════════════════════════════
 */
export async function requestSignInCode(
  _previous: DonorSignInState,
  formData: FormData,
): Promise<DonorSignInState> {
  const email = normaliseEmail(String(formData.get('email') ?? ''));

  if (!email) {
    return { error: 'Enter the email address you gave with your donation.' };
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/${API_PREFIX}/auth/donor/otp/request`, {
      method: 'POST',
      // The real client, so the API's limits apply per person (Phase 11).
      headers: { 'Content-Type': 'application/json', ...(await actionForwardingHeaders()) },
      body: JSON.stringify({ email }),
      cache: 'no-store',
    });
  } catch {
    return { error: 'Could not reach the server. Try again in a moment.' };
  }

  /*
    A REFUSAL IS SAID, NOT DRESSED AS SUCCESS (2026-11-23).

    This used to ignore the answer and always report "a code is on its way".
    When the API refused — its limit is three requests per 15 minutes per
    client, and per address — the donor was told to watch their inbox for an
    email that was never sent, with no way to know why.

    Saying so reveals nothing about the address. Both limits count requests for
    ANY address, known or not (the API stores a code either way), and a server
    error does not depend on the address either: the API answers a known and
    an unknown address with the same 200, which is still the only thing that
    becomes "a code is on its way".
  */
  if (response.status === 429) {
    return { error: 'Too many codes requested. Wait a few minutes, then try again.' };
  }
  if (!response.ok) {
    return { error: 'We could not send a code just now. Try again in a moment.' };
  }

  // Note what is NOT returned: whether the address was known, and whether
  // anything was actually sent.
  return { sent: true, email };
}

/**
 * Where to send somebody after they sign in.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * AN OPEN REDIRECT IS THE CLASSIC BUG IN THIS THREE-LINE FEATURE, so the rule
 * is an ALLOW-LIST OF SHAPES rather than a list of things to reject.
 *
 * A path is accepted only if it starts with a single `/` and is not `//`. That
 * excludes every absolute URL (`https://evil.test`), every protocol-relative
 * one (`//evil.test`, which a browser treats as absolute), and anything with a
 * scheme. Rejecting known-bad prefixes instead would mean maintaining a list
 * against a parser that has more ways to express a host than anybody remembers.
 *
 * It matters here because the value arrives in a query string on a page that
 * asks for a one-time code: "sign in and you will be taken somewhere" is
 * exactly the shape of a credential-phishing link.
 * ══════════════════════════════════════════════════════════════════════════
 */
/** A same-site path to go to after signing in (lib/security/return-path.ts). */
function safeReturnPath(value: FormDataEntryValue | null): string {
  return sameSitePath(value) ?? '/dashboard';
}

/** Exchange the code for a session. */
export async function verifySignInCode(
  previous: DonorSignInState,
  formData: FormData,
): Promise<DonorSignInState> {
  const email = normaliseEmail(String(formData.get('email') ?? ''));
  const code = String(formData.get('code') ?? '').trim();

  if (!email) return { error: 'Enter your email address again.', sent: false };
  if (!/^\d{6}$/.test(code)) {
    return { ...previous, sent: true, email, error: 'The code is six digits.' };
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/${API_PREFIX}/auth/donor/otp/verify`, {
      method: 'POST',
      // The real client, so the API's limits apply per person (Phase 11).
      headers: { 'Content-Type': 'application/json', ...(await actionForwardingHeaders()) },
      body: JSON.stringify({ email, code }),
      cache: 'no-store',
    });
  } catch {
    return { ...previous, sent: true, email, error: 'Could not reach the server.' };
  }

  const body = (await response.json().catch(() => ({}))) as {
    data?: {
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
      actor: { id: string; permissions: string[]; name?: string | null };
    };
    error?: { message?: string };
  };

  if (!response.ok || !body.data) {
    return {
      sent: true,
      email,
      error: body.error?.message ?? 'That code is not correct.',
    };
  }

  await writeDonorSession({
    accessToken: body.data.accessToken,
    refreshToken: body.data.refreshToken,
    expiresAt: Date.now() + body.data.expiresIn * 1000,
    actor: body.data.actor,
  });

  redirect(safeReturnPath(formData.get('next')));
}

/**
 * Sign out.
 *
 * Revokes the session family server-side as well as dropping the cookie, so a
 * refresh token captured earlier stops working. Best effort on the API call —
 * the cookie goes regardless, because a failure there must not leave somebody
 * apparently signed in.
 *
 * Only the DONOR session is touched. Somebody who is also staff stays signed
 * into the admin, which is correct: they are different accounts.
 */
export async function signOutDonor(): Promise<void> {
  const session = await readDonorSession();

  if (session) {
    await fetch(`${API_BASE}/${API_PREFIX}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
      cache: 'no-store',
    }).catch(() => undefined);
  }

  await clearDonorSession();
  redirect('/sign-in');
}
