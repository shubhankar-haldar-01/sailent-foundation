'use client';

import * as React from 'react';
import {
  ArrowRight,
  Check,
  Info,
  Mail,
  MessageSquare,
  Phone,
  User,
  type LucideIcon,
} from 'lucide-react';
import { Alert, Button, Card, cn, Input, Label, Textarea } from '@sailent/ui';
import { CONTACT_MESSAGE_MIN, emailSchema, phoneSchema } from '@sailent/validation';

import { HeroEyebrow } from '@/components/sections/hero-eyebrow';
import { submitContactMessage } from '@/lib/communications/actions';

import { Honeypot } from './honeypot';
import { useRevealResult } from '@/lib/ui/reveal-result';

/**
 * A field's leading icon, as in the sign-in card and the checkout: muted,
 * inside the field's left edge (18px here, in the standard 44px field). `top`
 * pins it to the first line of a tall field (the message box).
 */
function FieldIcon({ icon: Icon, top = false }: { icon: LucideIcon; top?: boolean }) {
  return (
    <Icon
      aria-hidden="true"
      className={cn(
        'text-muted-foreground pointer-events-none absolute left-3 size-[1.125rem]',
        top ? 'top-3' : 'top-1/2 -translate-y-1/2',
      )}
    />
  );
}

/**
 * The contact form (Phase 13: real).
 *
 * The message is STORED by the API before anything else and emailed to the
 * organisation's contact address; staff see it in Admin → Messages until they
 * mark it handled, so a provider outage cannot lose it. The browser checks the
 * fields first for quick feedback; the API checks them again.
 *
 * The right-hand card of the contact page (owner, 2026-12-01, from a reference
 * image; AGENTS.md §11 item 41): the badge, a heading and one line about what
 * the details are used for; the name; email and phone number side by side when
 * the CARD is wide enough (a container query); the message; a note for donors;
 * and a full-width Send. Fields are the standard 44px with a leading icon.
 * Beside the details card it takes that card's height, and the message box
 * takes the room; the "Message sent" card keeps its own height.
 *
 * Kept short and lifted (owner, the same day: "crads height make 20 percent
 * less … make the card more upfront"): tighter spacing, a three-line message
 * box that still grows, and the elevated shadow at rest.
 *
 * A PHONE NUMBER, NOT A SUBJECT (owner, 2026-12-01: "add Phone Number *
 * instead of this", of the "What is this about?" menu). Required: an Indian
 * mobile, checked here and again by the API with the shared `phoneSchema`,
 * and stored as its ten digits (migration 0042). The form sends no subject, so
 * the action files every new message as "general".
 */
export function ContactForm() {
  const ids = {
    name: React.useId(),
    email: React.useId(),
    phone: React.useId(),
    message: React.useId(),
  };
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);
  const resultRef = useRevealResult<HTMLDivElement>(submitted ? 'sent' : formError);
  const [pending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const next: Record<string, string> = {};

    if (!String(data.get('name') ?? '').trim()) next.name = 'Enter your name';
    const email = emailSchema.safeParse(data.get('email'));
    if (!email.success) next.email = email.error.issues[0]?.message ?? 'Enter a valid email';
    const typedPhone = String(data.get('phone') ?? '').trim();
    const phone = phoneSchema.safeParse(typedPhone);
    if (!typedPhone) next.phone = 'Enter your phone number';
    else if (!phone.success)
      next.phone = phone.error.issues[0]?.message ?? 'Enter a 10-digit mobile number';
    if (String(data.get('message') ?? '').trim().length < CONTACT_MESSAGE_MIN)
      next.message = 'Please tell us a little more — at least a sentence';

    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) return;

    startTransition(async () => {
      const result = await submitContactMessage(data);
      if (result.ok) {
        setSubmitted(true);
        return;
      }
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error ?? 'Your message was not sent. Try again.');
    });
  };

  if (submitted) {
    return (
      <Card className="border-success/30 bg-success-subtle self-start p-6 sm:p-8">
        <div ref={resultRef} role="status" className="rise-in flex items-start gap-3">
          <Check className="text-success mt-1 size-5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-h4 font-semibold">Message sent</h2>
            <p className="text-body-sm mt-1.5 max-w-prose">
              Thank you — we aim to reply within three working days, to the email address you gave.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card variant="elevated" className="@container flex flex-col p-5 sm:p-6">
      <HeroEyebrow label="Send a message" icon={MessageSquare} />
      <h2 className="text-h3 text-foreground mt-3 text-balance font-semibold">
        Tell us how we can help
      </h2>
      <p className="text-body-sm text-muted-foreground mt-1.5">
        We use your name, email and phone number only to reply to this message.
      </p>

      <form onSubmit={handleSubmit} noValidate className="relative mt-4 flex grow flex-col gap-3.5">
        <Honeypot />
        {formError ? (
          <Alert ref={resultRef} variant="destructive">
            {formError}
          </Alert>
        ) : null}

        <div>
          <Label htmlFor={ids.name} required>
            Your name
          </Label>
          <div className="relative mt-1.5">
            <FieldIcon icon={User} />
            <Input
              id={ids.name}
              name="name"
              autoComplete="name"
              hasError={!!errors.name}
              aria-describedby={errors.name ? `${ids.name}-error` : undefined}
              className="pl-10"
            />
          </div>
          {errors.name ? (
            <p id={`${ids.name}-error`} role="alert" className="text-caption text-destructive mt-1">
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="@[22rem]:grid-cols-2 grid gap-4">
          <div>
            <Label htmlFor={ids.email} required>
              Email
            </Label>
            <div className="relative mt-1.5">
              <FieldIcon icon={Mail} />
              <Input
                id={ids.email}
                name="email"
                type="email"
                autoComplete="email"
                hasError={!!errors.email}
                aria-describedby={errors.email ? `${ids.email}-error` : undefined}
                className="pl-10"
              />
            </div>
            {errors.email ? (
              <p
                id={`${ids.email}-error`}
                role="alert"
                className="text-caption text-destructive mt-1"
              >
                {errors.email}
              </p>
            ) : null}
          </div>

          <div>
            <Label htmlFor={ids.phone} required>
              Phone number
            </Label>
            <div className="relative mt-1.5">
              <FieldIcon icon={Phone} />
              <Input
                id={ids.phone}
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                hasError={!!errors.phone}
                aria-describedby={errors.phone ? `${ids.phone}-error` : undefined}
                className="pl-10"
              />
            </div>
            {errors.phone ? (
              <p
                id={`${ids.phone}-error`}
                role="alert"
                className="text-caption text-destructive mt-1"
              >
                {errors.phone}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex grow flex-col">
          <Label htmlFor={ids.message} required>
            Message
          </Label>
          <div className="relative mt-1.5 flex grow flex-col">
            <FieldIcon icon={MessageSquare} top />
            <Textarea
              id={ids.message}
              name="message"
              rows={3}
              hasError={!!errors.message}
              aria-describedby={errors.message ? `${ids.message}-error` : undefined}
              className="grow py-2.5 pl-10"
            />
          </div>
          {errors.message ? (
            <p
              id={`${ids.message}-error`}
              role="alert"
              className="text-caption text-destructive mt-1"
            >
              {errors.message}
            </p>
          ) : null}
        </div>

        <p className="bg-accent/60 border-primary/15 text-body-sm text-foreground flex items-start gap-3 rounded-xl border px-4 py-2.5">
          <Info aria-hidden="true" className="text-primary mt-0.5 size-5 shrink-0" />
          For anything about a specific donation, quote your donation reference and we can find it
          immediately.
        </p>

        <Button
          type="submit"
          size="lg"
          isLoading={pending}
          loadingText="Sending…"
          loadingLabel="Sending your message"
          className="w-full"
        >
          Send message
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </form>
    </Card>
  );
}
