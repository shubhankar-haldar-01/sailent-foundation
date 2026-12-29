'use client';

import * as React from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Headphones,
  Mail,
  MapPin,
  Phone,
  Ticket,
  Users,
  Sparkles,
} from 'lucide-react';
import { Card, cn } from '@sailent/ui';

import { FacebookGlyph, WhatsAppLogo } from '@/components/layout/social-icons';
import { MediaFrame } from '@/components/media/media-frame';
import type { SailentEvent } from '@/lib/mock/types';

import { eventWhen, type CardAction } from './events-query';

interface EventSummaryCardProps {
  event: SailentEvent;
  /** The programme's area; an event without a programme shows none. */
  categoryName?: string | null;
  /** The organisation's own contact details; a row is shown only for what it has. */
  supportEmail?: string | null;
  supportPhone?: string | null;
  /** A complete `tel:` link. */
  supportPhoneHref?: string | null;
  seatsLeft?: number | null;
  /** The shared rule's answer for this event (`cardAction`), as its card on /events gives. */
  availability: CardAction['kind'];
  /** The event page's canonical address, so the share links render the same on server and client. */
  shareUrl: string;
  /**
   * The event page: its header already shows the photo, the title, the date,
   * the time and the place (the campaign page's header, 2026-12-06), so the
   * card leaves them out and keeps what is its own — the fee, the activities,
   * whether one can register, help and sharing. The registration page, which
   * has no such header, shows the whole card.
   */
  compact?: boolean;
}

export function EventSummaryCard({
  event,
  categoryName = null,
  supportEmail = null,
  supportPhone = null,
  supportPhoneHref = null,
  seatsLeft,
  availability,
  shareUrl,
  compact = false,
}: EventSummaryCardProps) {
  const [copied, setCopied] = React.useState(false);

  // One reading of when, shared with the page's header: a two-day event says so.
  const when = eventWhen(event);

  const venue = event.venueName || event.address || 'Venue to be confirmed';
  const locationSub = event.city || 'India';

  const handleCopy = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const getShareUrl = (platform: 'facebook' | 'whatsapp') => {
    const url = encodeURIComponent(shareUrl);
    const title = encodeURIComponent(`Register for ${event.title} with Sailent Foundation`);

    switch (platform) {
      case 'facebook':
        return `https://www.facebook.com/sharer/sharer.php?u=${url}`;
      case 'whatsapp':
        return `https://api.whatsapp.com/send?text=${title}%20${url}`;
    }
  };

  const STATUS: Record<
    CardAction['kind'],
    {
      label: string;
      text: string;
      containerClass: string;
      dotClass: string;
      labelClass: string;
      textClass: string;
    }
  > = {
    register: {
      label: 'Registration open',
      text: `${seatsLeft != null && seatsLeft > 0 ? `${seatsLeft} places left` : 'Places available'} · One registration reserves one seat.`,
      containerClass: 'border-success/80 bg-success-subtle',
      dotClass: 'bg-success',
      labelClass: 'text-success',
      textClass: 'text-success',
    },
    full: {
      label: 'Event full',
      text: 'Every place has been taken.',
      containerClass: 'border-warning/80 bg-warning-subtle/80',
      dotClass: 'bg-warning',
      labelClass: 'text-warning-foreground',
      textClass: 'text-warning-foreground',
    },
    closed: {
      label: 'Registration closed',
      text: 'Registration for this event is not open.',
      containerClass: 'border-destructive/80 bg-destructive-subtle/80',
      dotClass: 'bg-destructive',
      labelClass: 'text-destructive',
      textClass: 'text-destructive',
    },
    cancelled: {
      label: 'Cancelled',
      text: 'This event has been cancelled and will not take place.',
      containerClass: 'border-destructive/80 bg-destructive-subtle/80',
      dotClass: 'bg-destructive',
      labelClass: 'text-destructive',
      textClass: 'text-destructive',
    },
    finished: {
      label: 'Past event',
      text: 'This event has concluded. Please check other upcoming events.',
      containerClass: 'border-border bg-muted/80',
      dotClass: 'bg-muted-foreground',
      labelClass: 'text-foreground',
      textClass: 'text-muted-foreground',
    },
  };
  const status = STATUS[availability];
  const hasHelp = Boolean(supportEmail || (supportPhone && supportPhoneHref));

  return (
    <Card className="border-border/80 bg-surface overflow-hidden rounded-3xl border p-6 shadow-sm transition-shadow hover:shadow-md sm:p-7">
      {compact ? null : (
        <>
          {/* Event Thumbnail with Category Badge in Bottom Right */}
          <div className="border-border bg-background relative overflow-hidden rounded-2xl border">
            <MediaFrame
              media={event.cover}
              aspect="video"
              priority={false}
              className="aspect-[16/10] w-full object-cover"
            />
            {categoryName ? (
              <div className="absolute bottom-3 right-3">
                <span className="bg-primary text-primary-foreground inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold shadow-md">
                  <Users className="size-3.5 text-white" aria-hidden="true" />
                  {categoryName}
                </span>
              </div>
            ) : null}
          </div>

          {/* The title; no summary under it (owner, 2026-12-06: "remove the summary section from the events and also from the public website"; chose "Events only"). */}
          <div className="mt-5">
            <h3 className="font-display text-foreground text-xl font-medium leading-snug sm:text-2xl">
              {event.title}
            </h3>
          </div>
        </>
      )}

      {/* Details list with peach/orange rounded icon boxes */}
      <div className={cn('space-y-4 text-sm', !compact && 'border-border mt-6 border-t pt-5')}>
        {compact ? null : (
          <>
            {/* Date */}
            <div className="flex items-start gap-3.5">
              <div className="border-primary/70 bg-accent text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                <Calendar className="size-4.5 stroke-[2]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
                  DATE
                </p>
                <p className="text-foreground mt-0.5 text-sm font-semibold" data-numeric="">
                  {when.date}{' '}
                  <span className="text-muted-foreground font-normal">({when.day})</span>
                </p>
              </div>
            </div>

            {/* Time */}
            <div className="flex items-start gap-3.5">
              <div className="border-primary/70 bg-accent text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                <Clock className="size-4.5 stroke-[2]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
                  TIME
                </p>
                <p className="text-foreground mt-0.5 text-sm font-semibold" data-numeric="">
                  {when.time}
                </p>
              </div>
            </div>

            {/* Location */}
            <div className="flex items-start gap-3.5">
              <div className="border-primary/70 bg-accent text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
                <MapPin className="size-4.5 stroke-[2]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
                  LOCATION
                </p>
                <p className="text-foreground mt-0.5 text-sm font-semibold">
                  {venue}{' '}
                  {locationSub ? (
                    <span className="text-muted-foreground font-normal">({locationSub})</span>
                  ) : null}
                </p>
              </div>
            </div>
          </>
        )}

        {/* Fee / Pricing */}
        <div className="flex items-start gap-3.5">
          <div className="border-primary/70 bg-accent text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
            <Ticket className="size-4.5 stroke-[2]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
              REGISTRATION FEE
            </p>
            <p className="text-foreground mt-0.5 text-sm font-semibold">
              {event.isPaid && event.feeAmount ? (
                <span>
                  ₹{Math.round(event.feeAmount / 100)}{' '}
                  <span className="text-muted-foreground text-xs font-normal">
                    per person (Online payment)
                  </span>
                </span>
              ) : (
                <span>Free entry</span>
              )}
            </p>
          </div>
        </div>

        {/* Category */}
        {categoryName ? (
          <div className="flex items-start gap-3.5">
            <div className="border-primary/70 bg-accent text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
              <Users className="size-4.5 stroke-[2]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
                CATEGORY
              </p>
              <p className="text-foreground mt-0.5 text-sm font-semibold">{categoryName}</p>
            </div>
          </div>
        ) : null}

        {/* Activities / Functions */}
        {event.functions && event.functions.length > 0 ? (
          <div className="flex items-start gap-3.5">
            <div className="border-primary/70 bg-accent text-primary flex size-10 shrink-0 items-center justify-center rounded-xl border">
              <Sparkles className="size-4.5 stroke-[2]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-overline tracking-(--text-overline--letter-spacing) text-muted-foreground uppercase">
                ACTIVITIES / FUNCTIONS
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {event.functions.map((fn) => (
                  <span
                    key={fn}
                    className="bg-accent text-primary ring-primary/80 inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1"
                  >
                    {fn}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/*
        Registration Status section. On the event page (`compact`) only while
        registration is open — "N places left" beside the form; closed, full or
        past, the registration column already says so in its own card, and the
        page said it twice (2026-12-06).
      */}
      {compact && availability !== 'register' ? null : (
        <div
          className={cn(
            'sm:p-4.5 mt-6 rounded-2xl border p-4 transition-colors',
            status.containerClass,
          )}
        >
          <div className="flex items-center gap-2">
            <span
              className={cn('size-2.5 shrink-0 rounded-full', status.dotClass)}
              aria-hidden="true"
            />
            <span className={cn('text-sm font-semibold', status.labelClass)}>{status.label}</span>
          </div>
          <p className={cn('mt-1 text-xs sm:text-sm', status.textClass)}>{status.text}</p>
        </div>
      )}

      {/*
        Need help? & Share section. From `sm` two columns. ON A PHONE, IN THE
        SAME ROW (owner, 2026-12-07, with a screenshot of the two stacked:
        "in mobile view this should be in same row"): the two headings side by
        side, the email under them across the card, then the phone number with
        the share buttons at the right. The email (about 185px) and the three
        buttons (112px) do not fit one row of a 360–390px phone, so the buttons
        pair with the short phone number instead and the email is never cut
        off. The wrappers are `contents` on a phone, so the reading and focus
        order stay: help, email, phone, share heading, the buttons.
      */}
      <div
        className={cn(
          'border-border mt-6 grid gap-4 border-t pt-5',
          hasHelp
            ? 'grid-cols-1 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-4 max-sm:gap-y-1.5 sm:grid-cols-[1.1fr_0.9fr]'
            : 'grid-cols-1',
        )}
      >
        {/* Need Help */}
        {hasHelp ? (
          <div className="space-y-1.5 max-sm:contents max-sm:space-y-0">
            <div className="text-overline tracking-(--text-overline--letter-spacing) text-foreground flex items-center gap-1.5 uppercase max-sm:col-start-1 max-sm:row-start-1">
              <Headphones className="text-muted-foreground size-3.5" aria-hidden="true" />
              <span>Need help?</span>
            </div>
            <div className="text-muted-foreground text-caption mt-1.5 space-y-1.5 max-sm:contents max-sm:space-y-0">
              {supportEmail ? (
                <a
                  href={`mailto:${supportEmail}`}
                  className="hover:text-primary flex items-center gap-1.5 transition-colors max-sm:col-span-2 max-sm:col-start-1 max-sm:row-start-2 max-sm:mt-1"
                >
                  <Mail className="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{supportEmail}</span>
                </a>
              ) : null}
              {supportPhone && supportPhoneHref ? (
                <a
                  href={supportPhoneHref}
                  className="hover:text-primary flex items-center gap-1.5 transition-colors max-sm:col-start-1 max-sm:row-start-3"
                >
                  <Phone className="text-muted-foreground size-3.5 shrink-0" aria-hidden="true" />
                  <span>{supportPhone}</span>
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Share this event */}
        <div className={cn(hasHelp && 'sm:border-border max-sm:contents sm:border-l sm:pl-4')}>
          <h4
            className={cn(
              'text-overline tracking-(--text-overline--letter-spacing) text-foreground uppercase',
              hasHelp && 'max-sm:col-start-2 max-sm:row-start-1 max-sm:text-right',
            )}
          >
            Share this event
          </h4>
          <div
            className={cn(
              'mt-2 flex items-center gap-2',
              hasHelp && 'max-sm:col-start-2 max-sm:row-start-3 max-sm:mt-0 max-sm:justify-end',
            )}
          >
            {/*
              The networks' real marks, white on their own colours (owner,
              2026-12-07, with a screenshot of the two: "fix these icons from
              event detail page its not looking real one"). They were a
              circled "f" inside the blue circle and WhatsApp's handset
              without its speech bubble, both small; now the site's own
              drawings of the logos (`social-icons.tsx`), as on the campaign
              card and the blog's share bar. Facebook's blue is its current
              #0866FF.
            */}
            <a
              href={getShareUrl('facebook')}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on Facebook"
              className="shadow-xs flex size-8 items-center justify-center rounded-full bg-[#0866FF] text-white transition-transform hover:scale-105 hover:bg-[#0759DB]"
            >
              <FacebookGlyph className="size-4" />
            </a>

            <a
              href={getShareUrl('whatsapp')}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Share on WhatsApp"
              className="shadow-xs flex size-8 items-center justify-center rounded-full bg-[#25D366] text-white transition-transform hover:scale-105 hover:bg-[#1EBE5B]"
            >
              <WhatsAppLogo className="size-[1.125rem]" />
            </a>

            {/* Copy link */}
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy link"
              className="shadow-xs border-border bg-muted text-muted-foreground hover:border-primary hover:text-primary flex size-8 items-center justify-center rounded-full border transition-transform hover:scale-105"
            >
              {copied ? (
                <Check className="text-success size-3.5" aria-hidden="true" />
              ) : (
                <Copy className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
          {copied ? (
            <p
              className={cn(
                'text-success mt-1 text-xs font-semibold',
                hasHelp && 'max-sm:col-start-2 max-sm:row-start-4 max-sm:mt-0 max-sm:text-right',
              )}
            >
              Copied to clipboard!
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
