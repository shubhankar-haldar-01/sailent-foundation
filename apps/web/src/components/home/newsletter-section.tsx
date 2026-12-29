'use client';

import * as React from 'react';
import { ArrowRight, Calendar, Check, FileText, Mail } from 'lucide-react';
import { Button, Label } from '@sailent/ui';
import { emailSchema } from '@sailent/validation';

import { subscribeToNewsletter } from '@/lib/communications/actions';
import { Honeypot } from '@/components/forms/honeypot';
import { PageShell } from '@/components/layout/page-shell';
import { useRevealResult } from '@/lib/ui/reveal-result';
import { SectionTitle } from '@/components/sections/section-title';

/**
 * Newsletter subscription section 100% matching the approved design.
 *
 * Balanced horizontal banner with:
 * - Left: Large radiating envelope circle badge, uppercase orange "STAY CONNECTED",
 *   bold "Join our newsletter" heading with orange accent, and 2-line description.
 * - Center-Right: High-contrast white input pill with blue-grey mail icon, email input,
 *   and bold brand-orange Subscribe pill button.
 * - Beneath Form: 2 compact benefits with two-line labels separated by a clean vertical divider:
 *   "Latest stories & updates", "Upcoming events".
 * - Far-Right: Rich origami paper airplane with 3D faceted folds, 3 celebration ray bursts,
 *   and a smooth dashed loop flight trail.
 * - Bottom-Left: Subtle botanical leaf watermark.
 *
 * THE DEEP VIOLET BAND (owner, 2026-12-01: "violet leads", with yellow and
 * orange): the hero's violet, so the home page opens and closes in the brand
 * colour. On it the type is white and light violet, the marks marigold, and
 * the form stays a white pill; its success and error lines sit on their own
 * tinted chips, so neither is coloured text on violet.
 *
 * 20% LOWER (owner, 2026-12-20, with a screenshot of the band on a laptop:
 * "make this section height 20 percent less"): 148px tall at 1440px where it
 * was 185, by spacing alone — the band's padding 24px top and bottom (40 on a
 * laptop, 36 on a tablet, 32 on a phone before), the stacked layout's gap 24px
 * (32 before), the line under the title 4px under it on 21px lines (6px, on
 * 22.75px lines), the benefits 12px under the form (16). No type, icon or
 * control is smaller.
 *
 * SHORTER ON A PHONE TOO (owner, the same day, with a screenshot of it on a
 * phone: "in mobile also its looking so tall that section"). From 360px the
 * form is one row, as on a laptop — the email field and, below 480px (this
 * site's `sm`), a round 44px Subscribe button showing only its arrow (the word
 * stays for screen readers) where the full-width button sat under the field —
 * and the two benefits are one row, on two lines each, with the divider
 * between them (they had no gap between them on a phone, so the first ran
 * into the second's icon). Below 500px the field has no envelope of its own
 * (the band's badge says it), so "Enter your email address" is never cut.
 * Below 360px the form stays stacked: the field would be too narrow beside
 * the button.
 */
export function NewsletterSection() {
  const inputId = React.useId();
  const [value, setValue] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const resultRef = useRevealResult(submitted);
  const [pending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = emailSchema.safeParse(value);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Enter a valid email address');
      return;
    }
    setError(null);
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const response = await subscribeToNewsletter(data);
      if (response.ok) {
        setSubmitted(true);
      } else {
        setError(response.fieldErrors?.email ?? response.error ?? 'That did not go through.');
      }
    });
  };

  return (
    <section aria-labelledby="newsletter-title" className="relative py-8 lg:py-10">
      <PageShell>
        <div className="bg-brand-900 shadow-elevated relative overflow-hidden rounded-[28px] px-6 py-6 sm:px-8 lg:px-12">
          {/* Subtle botanical watermark in bottom-left corner */}
          <div
            className="pointer-events-none absolute -bottom-6 -left-6 select-none text-white opacity-[0.07]"
            aria-hidden="true"
          >
            <svg width="200" height="150" viewBox="0 0 220 160" fill="currentColor">
              <path d="M0 160C30 100 90 60 170 30C120 90 60 140 0 160Z" />
              <path d="M40 160C80 110 140 80 220 70C170 115 100 150 40 160Z" opacity="0.75" />
              <path d="M10 160C50 130 90 105 150 95C110 125 60 150 10 160Z" opacity="0.5" />
            </svg>
          </div>

          <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8 xl:gap-12">
            {/* Left Area: Icon, Eyebrow, Heading, Description */}
            <div className="flex items-center gap-5 sm:gap-6 lg:col-span-6 xl:col-span-5">
              {/*
                Circular envelope icon with 3 radiating sun rays at 1 o'clock.
                Not below 360px (owner, 2026-12-20: "in mobile also its looking
                so tall"): there the text beside it ran to two lines of title and
                five of description; without it, the text has the band's width.
              */}
              <div className="relative shrink-0 max-[359px]:hidden">
                <span className="sm:size-18 text-highlight flex size-16 items-center justify-center rounded-full border border-white/15 bg-white/10">
                  <Mail className="size-8 stroke-[2.2] sm:size-9" aria-hidden="true" />
                </span>
                {/* 3 Radiating ray bursts at top-right */}
                <svg
                  className="text-highlight pointer-events-none absolute -right-2 -top-2 size-7"
                  viewBox="0 0 28 28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="8" y1="13" x2="3" y2="7" />
                  <line x1="16" y1="7" x2="16" y2="1" />
                  <line x1="23" y1="13" x2="27" y2="7" />
                </svg>
              </div>

              {/* Text content */}
              <div className="min-w-0 flex-1">
                <p className="text-overline tracking-(--text-overline--letter-spacing) text-highlight font-sans uppercase">
                  STAY CONNECTED
                </p>
                <SectionTitle id="newsletter-title" className="mt-0.5 text-white">
                  Join our newsletter
                </SectionTitle>
                <p className="text-brand-100 mt-1 max-w-[420px] text-xs leading-normal sm:text-sm">
                  Get the latest stories, updates and events delivered directly to your inbox. Be a
                  part of the change.
                </p>
              </div>
            </div>

            {/* Right Area: Subscription Form, Benefits, and Airplane */}
            <div className="relative lg:col-span-6 lg:pr-24 xl:col-span-7 xl:pr-28">
              {/* Form */}
              <form onSubmit={handleSubmit} noValidate className="relative">
                <Honeypot />
                <Label htmlFor={inputId} className="sr-only">
                  Email address
                </Label>
                <div className="border-border bg-surface flex flex-col gap-2 rounded-2xl border p-1.5 shadow-sm min-[360px]:flex-row min-[360px]:items-center min-[360px]:rounded-full">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5 px-3 py-1 min-[360px]:py-0">
                    {/* From 500px: below it the placeholder needs the room. */}
                    <Mail
                      className="text-muted-foreground hidden size-5 shrink-0 min-[500px]:block"
                      aria-hidden="true"
                    />
                    <input
                      id={inputId}
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="Enter your email address"
                      value={value}
                      required
                      disabled={pending}
                      aria-describedby={error ? `${inputId}-error` : undefined}
                      onChange={(event) => {
                        setValue(event.target.value);
                        if (error) {
                          setError(
                            emailSchema.safeParse(event.target.value).success ? null : error,
                          );
                        }
                      }}
                      className="text-foreground placeholder:text-muted-foreground w-full min-w-0 bg-transparent text-sm focus:outline-none"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={pending}
                    isLoading={pending}
                    loadingLabel="Subscribing"
                    size="md"
                    // From 360px to 479px (below `sm`) a round 44px button with only the arrow.
                    className="shrink-0 min-[360px]:max-sm:size-11 min-[360px]:max-sm:rounded-full min-[360px]:max-sm:px-0"
                  >
                    {/* While sending, the spinner takes the arrow's place: same width. */}
                    <span className="min-[360px]:max-sm:sr-only">Subscribe</span>
                    <ArrowRight className="size-4 stroke-[2.5]" aria-hidden="true" />
                  </Button>
                </div>

                {submitted ? (
                  <div
                    ref={resultRef}
                    role="status"
                    className="border-success/30 bg-success-subtle text-success mt-3 flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-medium"
                  >
                    <Check className="text-success size-4 shrink-0" aria-hidden="true" />
                    <span>Nearly done — check your inbox and confirm with the link we sent.</span>
                  </div>
                ) : null}

                {error ? (
                  <p
                    id={`${inputId}-error`}
                    role="alert"
                    className="bg-destructive-subtle text-destructive mt-3 rounded-xl px-4 py-2 text-xs font-medium"
                  >
                    {error}
                  </p>
                ) : null}
              </form>

              {/* Two compact benefits beneath the form */}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3 lg:gap-x-5">
                {/* Benefit 1 */}
                <div className="flex items-center gap-2.5">
                  <span className="size-7.5 text-highlight flex shrink-0 items-center justify-center rounded-full bg-white/10">
                    <FileText className="size-4 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold leading-tight text-white">
                    Latest stories
                    <br className="hidden min-[360px]:inline" /> &amp; updates
                  </span>
                </div>

                <div className="hidden h-7 w-px bg-white/20 min-[360px]:block" aria-hidden="true" />

                {/* Benefit 2 */}
                <div className="flex items-center gap-2.5">
                  <span className="size-7.5 text-highlight flex shrink-0 items-center justify-center rounded-full bg-white/10">
                    <Calendar className="size-4 stroke-[2.2]" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold leading-tight text-white">
                    Upcoming
                    <br className="hidden min-[360px]:inline" /> events
                  </span>
                </div>
              </div>

              {/* Decorative origami paper airplane and dashed flight trail on far right */}
              <div
                className="pointer-events-none absolute -right-2 top-1/2 hidden -translate-y-1/2 select-none lg:block xl:-right-4"
                aria-hidden="true"
              >
                <svg
                  width="130"
                  height="120"
                  viewBox="0 0 130 120"
                  fill="none"
                  className="text-highlight overflow-visible"
                >
                  {/* Dashed flight trail curve */}
                  <path
                    d="M10 105 C 35 110, 50 75, 28 60 C 12 48, 32 30, 75 48"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                    opacity="0.5"
                  />
                  {/* 3 Celebration / speed sparks at top-right of airplane */}
                  <line
                    x1="112"
                    y1="16"
                    x2="122"
                    y2="13"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <line
                    x1="118"
                    y1="25"
                    x2="128"
                    y2="28"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <line
                    x1="110"
                    y1="34"
                    x2="119"
                    y2="41"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {/* Origami Paper Airplane */}
                  <g transform="translate(62, 18) rotate(-10)">
                    <polygon points="50,22 0,0 28,26" fill="currentColor" />
                    <polygon points="50,22 14,32 28,26" fill="currentColor" opacity="0.8" />
                    <polygon points="50,22 0,0 14,32" fill="currentColor" opacity="0.65" />
                    <polygon points="28,26 14,32 22,42" fill="currentColor" opacity="0.9" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </PageShell>
    </section>
  );
}
