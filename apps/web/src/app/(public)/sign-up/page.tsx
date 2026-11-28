import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight } from 'lucide-react';

import { Button } from '@sailent/ui';

import { AuthShell } from '@/components/auth/auth-shell';
import { currentDonor } from '@/lib/auth/donor-session';
import { buildMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Sign up',
  description: 'How a Sailent Foundation account is created: with your first donation.',
  path: '/sign-up',
  noIndex: true,
});

const WAYS = [
  {
    title: 'Make a donation',
    body: 'Your account is created with your first donation, under the email address you give with it.',
  },
  {
    title: 'No password',
    body: 'Each time, we email a 6-digit code to that address. There is nothing to set or remember.',
  },
] as const;

/**
 * "Sign up", told straight (owner decision, 2026-10-08).
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THERE IS NO SEPARATE SIGN-UP, AND THIS PAGE SAYS SO. An account is opened by
 * a donation (decision A8; volunteering was removed on 2026-11-22), and sign-in codes are
 * only ever emailed to an address the foundation already holds — which is what
 * stops the form being used to send mail to strangers. A "create account" form
 * here would collect an address and then never send it anything. Instead the
 * page explains, and offers the way in.
 * ══════════════════════════════════════════════════════════════════════════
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
      <h1 className="text-foreground text-[1.625rem] font-semibold leading-tight tracking-[-0.025em]">
        Create your account
      </h1>
      <p className="text-muted-foreground mt-2 text-[0.9375rem] leading-relaxed">
        Your account starts with your first donation — there is no separate sign-up form.
      </p>

      {/*
        The same numbered dots as the sign-in card's steps, joined top to
        bottom: first a donation, then a code each time. In a soft green tint,
        not the solid green that means "done or current" in the sign-in steps:
        a visitor here has not done step 1 yet. The list numbers the items for
        a screen reader, so the drawn numbers are hidden from it.
      */}
      <ol className="mt-7">
        {WAYS.map(({ title, body }, index) => (
          <li key={title} className="flex gap-3.5">
            <span className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className="bg-primary-soft text-primary border-primary/25 grid size-7 shrink-0 place-items-center rounded-full border text-[0.8125rem] font-semibold tabular-nums"
              >
                {index + 1}
              </span>
              {index < WAYS.length - 1 ? (
                <span aria-hidden="true" className="bg-border my-1.5 w-0.5 flex-1 rounded-full" />
              ) : null}
            </span>
            <span className={index < WAYS.length - 1 ? 'pb-5' : undefined}>
              <span className="text-foreground block pt-0.5 text-[0.9375rem] font-semibold">
                {title}
              </span>
              <span className="text-muted-foreground mt-1 block text-[0.875rem] leading-relaxed">
                {body}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <Button asChild size="lg" variant="action" className="mt-7 h-12 w-full text-base">
        <Link href="/donate">
          Donate now
          <ArrowRight aria-hidden="true" />
        </Link>
      </Button>
    </AuthShell>
  );
}
