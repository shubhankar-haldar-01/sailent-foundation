import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AuthShell } from '@/components/auth/auth-shell';
import { DonorSignUpForm } from '@/components/auth/sign-up-form';
import { currentDonor } from '@/lib/auth/donor-session';
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Sign up',
  description: 'Create your Sailent Foundation account with your name, email and phone number.',
  path: '/sign-up',
  noIndex: true,
});

/**
 * Sign up (owner, 2026-12-01: "complete the sign up page with field name,
 * email, phone"; AGENTS.md §11 item 27).
 *
 * It replaces the page that explained there was no separate sign-up (owner,
 * 2026-10-08). An account is now opened here too, as well as by a first
 * donation (an event registration opens none): name, email and phone, then a
 * 6-digit code emailed to that address (`DonorSignUpForm`,
 * `POST /auth/donor/signup/*`).
 */
export default async function SignUpPage() {
  // Somebody already signed in has an account.
  if (await currentDonor()) redirect('/dashboard');

  return (
    <AuthShell
      footer={
        <>
          Already have an account?{' '}
          <Link
            href="/sign-in"
            className="text-primary focus-visible:outline-ring rounded-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Login
          </Link>
        </>
      }
    >
      <DonorSignUpForm
        header={
          <>
            <h1 className="text-foreground text-[1.375rem] font-semibold leading-tight tracking-[-0.025em]">
              Create your account
            </h1>
            <p className="text-muted-foreground mt-1 text-[0.875rem] leading-relaxed">
              We will email you a 6-digit code to confirm your address.
            </p>
          </>
        }
      />
    </AuthShell>
  );
}
