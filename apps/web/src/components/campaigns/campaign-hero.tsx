import { CalendarDays, MapPin, Users } from 'lucide-react';

import { StatusBadge, formatNumber } from '@sailent/ui';

import {
  DetailFact,
  DetailFacts,
  DetailPhoto,
  DetailTitle,
} from '@/components/sections/detail-header';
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

  // "Ranchi, Jharkhand" is set as the design sets it: the place on the first
  // line and the state under it, so it matches the value-over-label rhythm of
  // the other two facts.
  const [place, ...region] = (campaign.location ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  return (
    // A size container, so the title can be sized to the column (`cqi`).
    <section aria-labelledby="campaign-title" className="@container">
      {/*
        THE TITLE BEFORE THE PHOTOGRAPH (owner, 2026-12-04: "heading should be
        before the campaign photo"): the title opens the page, the photograph
        follows, then the facts. NO PROGRAMME BADGE (owner, 2026-12-06, with a
        screenshot of the "Animal Welfare" pill above the title: "remove
        programm badge from the campaign details page"); the programme is still
        named in the page's links and on its own page.
      */}

      {/*
        THE STATUS, BUT ONLY WHEN IT IS NOT THE ORDINARY ONE. An active
        campaign says nothing; paused, completed and archived all say so,
        because somebody who finds the steppers disabled and no explanation
        assumes the page is broken rather than that the campaign has finished.
      */}
      {campaign.status !== 'active' ? (
        <div className="mb-3">
          <StatusBadge status={campaign.status} />
        </div>
      ) : null}

      {/* Just the title (owner, 2026-11-29, "Story's first lines": the line that
          sat under it was the short description, no longer typed, and its
          replacement — the story's first lines — is told further down this
          page, so it is not repeated here). THE SECTION TITLES' WEIGHT, ACROSS
          THE FULL WIDTH (owner, 2026-12-06: "use full width for the header also
          and use co header design same and dont use that yeelow touch"):
          Poppins 600 at −0.02em like `SectionTitle`, without its marigold
          stroke, each line taking every word that fits (`text-wrap`: the base
          styles balance every heading, which cut its lines to half the width).
          SIZED TO THE SCREEN ON A PHONE (owner, the same day, of the space left
          after "Keep the mobile health": "i want utilize that space for header
          also"): a fixed share of the column's width, so its lines stay as
          full on every phone. THAT SHARE IS THE OWNER'S REFERENCE (the same
          day, with a campaign title from another site on a phone: "too bold
          and the font size is little bigger … for refrence font boldness and
          size"): 5.4% of the column — 21.5px on the owner's 430px phone, the
          reference's own size; 20.5px at 412, 19.3px at 390 — the share at
          which "Keep the mobile health clinic running" (18.2em) fills its line.
          Never under 18px; 32px at most, from about 590px. The reference's
          stroke matches Poppins 600 at this size, so the weight stays.
          ON A LAPTOP, THE OWNER'S DESKTOP REFERENCE (the same day: "now do with
          desktop view also"): 32px and 600 — its capitals and stroke measure
          exactly as Poppins 600 at 32px — with its tighter lines, 1.1 from
          1024px (1.25 on a phone, as the phone reference). In the title ink,
          #303030, as the section titles (owner, the same day). */}
      <DetailTitle id="campaign-title">{campaign.title}</DetailTitle>

      {/*
        1000:567 at every width — the square the campaign team asked for, cut
        to 70% of its height and then by 10% twice more, so it is 56.7% as
        tall as it is wide. `aspect-[1000/567]` overrides the frame's square
        ratio (`cn` merges the two, and the later one wins). `object-cover` in
        the frame crops the photo to fit rather than letterboxing it.
      */}
      <DetailPhoto media={campaign.cover} decorative sizes="(max-width: 1024px) 100vw, 1000px" />

      {/*
        NO RAISED-VS-GOAL HERE (owner, 2026-12-04, with a screenshot of the
        phone's bar, "₹… raised of ₹… · 69% · 313 supporters": "remove from
        the mobile view"). It showed only below `lg`, where the donation card
        comes after the products; that card still shows the progress, and from
        `lg` it sits beside the photograph. (Visual polish Phase 4 had put it
        here.)
      */}

      {/* One row at every width (owner, 2026-12-04, of the phone's stacked
          location and people in need: "make it in single row"); a third fact
          that does not fit wraps under the first rather than squeezing. At
          least 12px apart on a phone (the corners spread them), so even
          "Bhopal, Madhya Pradesh" and "1,200+ People in need" share one line
          at 320px. ON A PHONE THE FACTS TAKE THE
          CORNERS (owner, 2026-12-06, of "6,000+ People in need": "in mobile
          view this text should be in the corner"): below 768px the place sits
          at the left and people in
          need at the right edge; a deadline that wraps starts the next line at
          the left. */}
      <DetailFacts data-campaign-facts="">
        {place ? (
          <DetailFact
            icon={MapPin}
            value={region.length > 0 ? `${place},` : place}
            label={region.length > 0 ? region.join(', ') : 'Location'}
          />
        ) : null}

        {campaign.beneficiaryTarget ? (
          <DetailFact
            icon={Users}
            value={`${formatNumber(campaign.beneficiaryTarget)}+`}
            label="People in need"
          />
        ) : null}

        {deadline ? (
          <DetailFact icon={CalendarDays} value={deadline.value} label={deadline.label} />
        ) : null}
      </DetailFacts>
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
