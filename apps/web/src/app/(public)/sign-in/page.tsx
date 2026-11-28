import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AuthShell } from '@/components/auth/auth-shell';
import { DonorSignInForm } from '@/components/dashboard/sign-in-form';
import { currentDonor } from '@/lib/auth/donor-session';
import { buildMetadata } from '@/lib/seo/metadata';
import { sameSitePath } from '@/lib/security/return-path';

export const metadata: Metadata = buildMetadata({
  title: 'Sign in',
  description: 'See your giving history, receipts and the campaigns you have funded.',
  path: '/sign-in',
  // A sign-in form has nothing to offer a search result, and indexing it only
  // creates a plausible-looking page for a phishing result to imitate.
  noIndex: true,
});

/**
 * Donor sign-in: the two-step card (owner, 2026-11-23), replacing the
 * photograph layout of 2026-10-08. The wording is the owner's, unchanged.
 *
 * Separate from `/admin/login`, and deliberately not linked to it. They are
 * different audiences with different credentials — staff sign in with a
 * password and, for privileged roles, a second factor; donors have neither and
 * never will (decision A8).
 */
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  /*
    `next` is echoed into the form and validated by the action before any
    redirect happens — it comes from a query string, so it is attacker-
    controlled, and "sign in and then be taken somewhere" is the shape of a
    phishing link. Only a path beginning with a single `/` survives.
  */
  const next = sameSitePath((await searchParams).next) ?? undefined;

  // Already signed in: send them where they were going rather than showing a
  // form that would immediately bounce.
  if (await currentDonor()) redirect(next ?? '/dashboard');

  return (
    <AuthShell
      footer={
        <>
          Don&rsquo;t have an account?{' '}
          <Link
            href="/sign-up"
            className="text-primary focus-visible:outline-ring rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Sign up
          </Link>
        </>
      }
    >
      <DonorSignInForm
        next={next}
        header={
          <>
            <h1 className="text-foreground text-[1.625rem] font-semibold leading-tight tracking-[-0.025em]">
              Login to continue
            </h1>
            <p className="text-muted-foreground mt-2 text-[0.9375rem] leading-relaxed">
              Enter your email address and OTP to access your account.
            </p>
          </>
        }
      />
    </AuthShell>
  );
}
