import { CalendarDays, MapPin, Users } from 'lucide-react';

import { CampaignProgress, StatusBadge, formatNumber } from '@sailent/ui';

import { MediaFrame } from '@/components/media/media-frame';
import type { Campaign } from '@/lib/mock/types';

/**
 * "13 Oct 2026" — the approved design's form. `formatDate`'s short style is
 * "13/10/26", which reads as a reference number and is ambiguous to anybody
 * used to month-first dates.
 */
const deadlineDate = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});

/**
 * The campaign header: the photograph, then what the campaign is.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * NOTHING IS WRITTEN ON THE PHOTOGRAPH.
 *
 * It used to carry a script slogan over a dark scrim. Whatever is set over a
 * picture is only as legible as the picture allows, it hides part of the one
 * thing a campaign team chose to show, and the title said it better anyway. The
 * photograph is now just the photograph, and every word sits below it on the
 * page's own background.
 *
 * It is `aria-hidden` with an empty alt for the same reason as before: the
 * title says what this is, and a second description of the same subject is an
 * interruption rather than an aid.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * ONLY FACTS THE RECORD HOLDS. Location and people in need render only when
 * the campaign carries them — an empty "0 people in need" is worse than a
 * shorter row (decision A14).
 *
 * NO "CAMPAIGN PERIOD". Campaigns are ongoing by default: they run until an
 * administrator pauses or completes them, and a start-to-end range read like
 * a grant window rather than an appeal. The one date a donor needs is a real
 * DEADLINE, so that is shown — and only when an active campaign has one:
 * "Ends 13 Oct 2026 · 7 days left" while it is open, "Closed 13 Oct 2026"
 * once it has passed (see `hasEnded` in @sailent/validation).
 */
export function CampaignHero({ campaign }: { campaign: Campaign }) {
  const deadline = campaign.status === 'active' ? deadlineFact(campaign) : null;
  const goal = campaign.progress?.goal ?? campaign.goalAmount;
  const raised = campaign.progress?.raised ?? campaign.amountRaised;

  // "Ranchi, Jharkhand" is set as the design sets it: the place on the first
  // line and the state under it, so it matches the value-over-label rhythm of
  // the other two facts.
  const [place, ...region] = (campaign.location ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    <section aria-labelledby="campaign-title">
      {/*
        1000:567 at every width — the square the campaign team asked for, cut
        to 70% of its height and then by 10% twice more, so it is 56.7% as
        tall as it is wide. `aspect-[1000/567]` overrides the frame's square
        ratio (`cn` merges the two, and the later one wins). `object-cover` in
        the frame crops the photo to fit rather than letterboxing it.
      */}
      <MediaFrame
        media={{ ...campaign.cover, alt: '' }}
        aspect="square"
        priority
        className="aspect-[1000/567] rounded-xl"
        sizes="(max-width: 1024px) 100vw, 1000px"
      />

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {/* The programme tag: the kit's brand badge (24px pill). */}
        <span className="bg-accent text-accent-foreground inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium">
          {campaign.category}
        </span>

        {/*
          THE STATUS, BUT ONLY WHEN IT IS NOT THE ORDINARY ONE. An active
          campaign says nothing; paused, completed and archived all say so,
          because somebody who finds the steppers disabled and no explanation
          assumes the page is broken rather than that the campaign has finished.
        */}
        {campaign.status !== 'active' ? <StatusBadge status={campaign.status} /> : null}
      </div>

      {/* Just the title (owner, 2026-11-29, "Story's first lines": the line that
          sat under it was the short description, no longer typed, and its
          replacement — the story's first lines — is told further down this
          page, so it is not repeated here). */}
      <h1 id="campaign-title" className="text-h1 mt-3 text-balance font-semibold leading-tight">
        {campaign.title}
      </h1>

      {/*
        RAISED VS GOAL, ON A PHONE AND TABLET ONLY (visual polish Phase 4).
        From `lg` the sticky donation card beside the photograph already
        shows it; below `lg` that card comes after the products, so the hero
        carries the progress itself.
      */}
      {goal > 0 ? (
        <CampaignProgress
          raised={raised}
          goal={goal}
          donorCount={campaign.donorCount}
          className="mt-4 max-w-xl lg:hidden"
        />
      ) : null}

      <ul className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8 xl:gap-x-0">
        {place ? (
          <Fact
            icon={MapPin}
            value={region.length > 0 ? `${place},` : place}
            label={region.length > 0 ? region.join(', ') : 'Location'}
          />
        ) : null}

        {campaign.beneficiaryTarget ? (
          <Fact
            icon={Users}
            value={`${formatNumber(campaign.beneficiaryTarget)}+`}
            label="People in need"
          />
        ) : null}

        {deadline ? (
          <Fact icon={CalendarDays} value={deadline.value} label={deadline.label} />
        ) : null}
      </ul>
    </section>
  );
}

/**
 * The deadline, as the header states it — or null for a campaign without one.
 *
 * `donation.state === 'ended'` is the shared rule's verdict that the end date
 * has passed; `daysLeft` is the API's count of the days still to go.
 */
function deadlineFact(campaign: Campaign): { value: string; label: string } | null {
  if (!campaign.endsAt) return null;
  const date = deadlineDate.format(new Date(campaign.endsAt));

  if (campaign.donation?.state === 'ended') {
    return { value: `Closed ${date}`, label: 'Donations closed' };
  }

  const days = campaign.daysLeft ?? 0;
  return {
    value: `Ends ${date}`,
    label: days <= 0 ? 'Last day to give' : days === 1 ? '1 day left' : `${days} days left`,
  };
}

/**
 * One fact: a muted icon, then the value over its label (no tinted disc,
 * visual polish Phase 4).
 *
 * The value is the bolder line — the number is what somebody scanning the row
 * is looking for. The rule between facts is a border on every fact but the
 * first, so a campaign missing one of the three does not leave a stray divider.
 * It appears only at `xl`, the first width where all three always fit on one
 * line; narrower, the row wraps, and a rule would start the second line.
 */
function Fact({
  icon: Icon,
  value,
  label,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  value: string;
  label: string;
}) {
  return (
    <li className="xl:border-border flex items-center gap-3 xl:pr-8 xl:[&:not(:first-child)]:border-l xl:[&:not(:first-child)]:pl-8">
      <Icon className="text-muted-foreground size-5 shrink-0" aria-hidden={true} />
      <span className="min-w-0">
        <span data-numeric="" className="text-body-sm block font-semibold">
          {value}
        </span>
        <span className="text-caption text-muted-foreground block">{label}</span>
      </span>
    </li>
  );
}
