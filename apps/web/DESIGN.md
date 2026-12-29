---
name: Sailent Foundation
description: Donation platform for one-time gifts to specific campaigns. Editorial, not promotional.
colors:
  brand-violet: "#6A3CC4"
  brand-violet-hover: "#592BAB"
  brand-violet-ink: "#4A268D"
  brand-violet-tint: "#F8F5FF"
  brand-violet-deep: "#371D65"
  brand-violet-dark-mode: "#B397F9"
  marigold: "#FCBB20"
  marigold-tint: "#FFF5D4"
  marigold-ink: "#7E4F04"
  orange-tint: "#FFF0E4"
  donate-orange: "#EB6A1F"
  donate-orange-hover: "#D45914"
  donate-orange-active: "#B3450E"
  orange-ink: "#B74500"
  success-teal: "#0F766E"
  success-teal-dark-mode: "#2DD4BF"
  destructive-red: "#B00C15"
  ink: "#303030"
  ink-muted: "#525263"
  page-ground: "#FAF9FC"
  surface-white: "#FFFFFF"
  muted-ground: "#F3F3F7"
  hairline: "#E6E5EC"
  hairline-strong: "#D3D3DC"
  control-border: "#707080"
typography:
  display-hero:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.4rem + 2.2vw, 3.125rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.028em"
  display:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.5rem + 2.5vw, 3rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.4rem + 1.75vw, 2.375rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  section:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.625rem, 1.25rem + 1.25vw, 2.125rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title-sm:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  body-lg:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.65
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  body-sm:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
  control:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1.4
  caption:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  overline:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.08em"
rounded:
  admin: "6px"
  control: "8px"
  card-sm: "12px"
  card-lg: "16px"
  hero-band: "20px"
  pill: "9999px"
spacing:
  grid: "4px"
  section-y-mobile: "64px"
  section-y: "96px"
  container-page: "1440px"
  prose-measure: "680px"
components:
  button-primary:
    backgroundColor: "{colors.brand-violet}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.brand-violet-hover}"
  button-action:
    backgroundColor: "{colors.donate-orange}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-action-hover:
    backgroundColor: "{colors.donate-orange-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.brand-violet}"
    rounded: "{rounded.control}"
    height: "44px"
  button-lg:
    rounded: "{rounded.control}"
    height: "48px"
    padding: "0 24px"
  input:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "8px 12px"
  chip-amount-selected:
    backgroundColor: "{colors.brand-violet-tint}"
    textColor: "{colors.brand-violet-ink}"
    rounded: "{rounded.control}"
  badge:
    rounded: "{rounded.pill}"
    height: "24px"
  card:
    backgroundColor: "{colors.surface-white}"
    rounded: "{rounded.card-lg}"
  progress-fill:
    backgroundColor: "{colors.marigold}"
    rounded: "{rounded.pill}"
  step-dot-current:
    backgroundColor: "{colors.brand-violet}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.pill}"
    size: "28px"
---

<!-- Recorded 2026-11-23 from the built system; palette, heading face and elevation revised 2026-12-01 (AGENTS.md §11 item 45). Sources of truth: packages/ui/src/styles/tokens.css (tokens), packages/ui/src/primitives (components), docs/design-system.md (prose) and AGENTS.md §11 (owner decisions, which win over this file). Values here are copied from those sources; where they change, they change there first. -->

# Design System: Sailent Foundation

## Overview

**Creative North Star: "The Documentary Page"**

The public site reads like a well-made magazine or a serious documentary photo essay rather than a product marketing page. Photographs of real work carry the emotional weight where a photograph belongs; the interface gets out of their way. Generous whitespace, Bricolage Grotesque headings over Inter text, neutrals with a faint violet tint, and three colours with one job each: violet for everything that is "primary", marigold for highlights and progress, and an orange kept for the act of giving (owner, 2026-12-01: "violet leads"). Where there is no photograph to show (the donor sign-in and sign-up pages, for example), the page does not fill the gap with illustration; type and one calm card do the work.

Two experiences share one system. The public site is generous (64–96px section rhythm, 8–16px corners, considered 200–300ms motion); the admin is dense and operational (16–24px rhythm, 6px corners, 100–150ms motion). Same family, same hue, same primitives: what changes is density, not identity.

Confirmed rejections (docs/design-system.md §1): gradient heroes, glassmorphism, everything-rounded card grids, scroll-triggered fade-ins, floating 3D shapes, emoji as iconography, stock photography of hands and sunsets, counters that animate upward, manufactured urgency.

**Key Characteristics:**
- Bricolage Grotesque headings at 600 with negative tracking; Inter for text; tabular numbers for every amount.
- Brand violet for every primary role; marigold for progress and highlights; orange only on Donate and a page's one conversion action. Green only in the logo and success marks.
- Soft surfaces: cards at rest carry a faint violet-tinted shadow and a hairline; 12px corners.
- 8px corners on every control; pills only for tags, badges and avatars.
- Functional motion only, all of it off under reduced motion.

## Colors

Violet-tinted neutrals with three hues, each with a single job (AGENTS.md §11 items 12 and 45). The canonical values in tokens.css are OKLCH; the hex values here are the owner-approved equivalents recorded in its comments.

### Primary
- **Brand Violet** (brand-violet): 6.9:1 with white. Default buttons, links, active navigation and tabs, selected chips, the focus ring, the step indicator's current and done steps, and the whole admin. Hover steps to brand-violet-hover; ink on a violet tint uses brand-violet-ink; dark mode lifts it to brand-violet-dark-mode.
- **Violet Tint** (brand-violet-tint): selected backgrounds, tags and icon discs.
- **Deep Violet** (brand-violet-deep): the home page's hero text panel and newsletter band, with white headings (13.8:1), light violet text and marigold marks; the same in dark mode.

### Secondary
- **Marigold** (marigold): progress bars, the `brand` badge, eyebrow pills and small marks. A marigold fill carries dark text; marigold text is marigold-ink (7:1 on white, 6.4:1 on marigold-tint), never the fill on white.
- **Donate Orange** (donate-orange): Donate, and the one primary conversion button on a page (for example Register for a paid event), always with a white label (3.18:1, the owner's recorded exception). Where orange must be text, it is orange-ink, never donate-orange on white. An icon may sit in orange-tint with orange-ink.

### Tertiary
- **Confirmation Teal** (success-teal): success states only, always with an icon. With the logo, the only green on the site.

### Neutral
- **Ink** (ink): body text and headings — #303030, a neutral charcoal, on the website and in the admin (owner, 2026-12-06; it was #181527, the violet-black `--neutral-900`); dark mode keeps its own light ink.
- **Muted Ink** (ink-muted): secondary text, leads, the "Welcome to" half of the auth display line.
- **Page Ground** (page-ground): the page background.
- **Surface White** (surface-white): cards and controls.
- **Muted Ground** (muted-ground): sunken areas, read-only fields.
- **Hairline** (hairline) / **Strong Hairline** (hairline-strong): card borders and dividers / hover borders and pending step dots.
- **Control Border** (control-border): input borders (4.8:1, above the 3:1 control minimum).
- **Destructive Red** (destructive-red), plus warning and info tokens in tokens.css: status only, always with an icon and a word.

### Named Rules
**The Three Jobs Rule.** Violet is the brand and does every primary job; marigold highlights (progress, badges, marks) and is never a button; orange is the act of giving and appears only on Donate and one conversion button per page. If a second orange button appears on a screen, one of them is wrong. A row of icon discs cycles violet, marigold and orange rather than inventing other colours.

**The Selected Is Not Success Rule.** Selected is brand border, violet tint and a check; success is teal with its own icon.

**The Token-Only Rule.** Every colour in code is a token. Hard-coded hex is allowed only where CSS cannot reach (canvas, Razorpay's theme via `lib/brand-colours.ts`, third-party marks, the printed staff ID card).

## Typography

**Display Font:** Poppins (owner, 2026-12-04: one face for the whole site, the admin included; it replaced Bricolage Grotesque headings over Inter). `next/font`, self-hosted, 400/500/600, `--font-body`; h1–h6 and `font-display` use the same face.
**Body Font:** Poppins
**Label/Mono Font:** Poppins for labels; ui-monospace only for code
**Product card weights:** "Poppins Card" (`font-product`) — the same Poppins at 700 and 800 only, under its own family name so the site's Poppins stays at 600, self-hosted from `public/fonts` (`globals.css`) — for the name, price and quantity of the campaign page's product cards (owner, 2026-12-04, matching a reference card): the name 700 at 18px, "N / M Donated" 500 at 14px in muted grey, the percentage 600 in violet, "PRICE" 500 at 12px in grey capitals (+0.04em), the price 800 at 20px in `brand-950` (ink in dark mode), the quantity 700 at 18px, the stepper's − and + violet at a 3px stroke. The one exception to the 600 ceiling below.

**Character:** One geometric face, Poppins, for everything: headings with slight negative tracking (−0.02em on h1/h2, −0.01em on h3), 400 for text, 500 for labels, navigation and chips, 400 for page titles, **600 for section titles (2026-12-06, with the hero's marigold stroke; below)** and 500 for smaller headings (2026-12-04: "A little lighter", then "Titles + menu" regular; 600 before), 600 for eyebrows, buttons, figures and card names. **Nothing is heavier than 600** (owner, 2026-12-02, "Calm and confident"; kept with Poppins on 2026-12-04): Poppins is loaded at 400, 500 and 600 only, so `font-bold` and heavier render at 600 — except the product cards' name, price and quantity ("Poppins Card", above). Poppins is about 12% wider than Inter: a date or figure is never truncated, and a fixed one-line label gets room for two.

### Hierarchy
- **Display Hero** (400, clamp 32–50px, 1.08): the home hero headline.
- **Display** (400, clamp 32–48px, 1.1): rare display headings.
- **Headline** (400, clamp 28–38px, 1.15): page titles.
- **Section title** (**600 since 2026-12-06**, clamp **18–28px** — 26–34px until the owner's phone reference of the same day, "too bold and the font size is little bigger" —, 1.15, −0.02em; `text-section`), **with the marigold hand-drawn stroke under its last word** (the last two when the last is shorter than four letters; the interior heroes' stroke, thinner: 2–2.5px), in the title ink (`--title-ink`, the ink, #303030 — 12:1 on the page ground; the foreground in dark mode; owner, 2026-12-06), no second colour, `pb-[0.2em]` so the stroke clears what follows: every section heading on the public site and the donor pages, homepage bands included — one size everywhere (2026-12-02; it replaced 30, 32, 34, 36, 38 and 44px at 600–900). `SectionTitle` sets it, directly or through `SectionHeading` and the homepage's `SectionHead` (owner, 2026-12-06: "Echo the hero", "Semibold 600"; AGENTS.md §11 item 60). It was 400 from 2026-12-04. The line under it is Body Small on a phone and a tablet and Body from 1024px (14 / 16px, `SECTION_LEAD_SIZE`; owner, 2026-12-06), so the title always reads as the larger.
- **Title / Title Small** (600, 24px / 20px): block titles. **Card titles** are 18px (Body Large size) to 20px at 600 in Bricolage. A heading at 14px or smaller (sidebar lists, small panels) is set in Inter 600, not Bricolage. **The footer's column headings are not small headings since 2026-12-20 (owner's reference; AGENTS.md §11 item 13):** Explore, Information and Contact us are 18px, 600, in the title ink, in both footers, each over a short marigold bar (on a desktop too since 2026-12-21).
- **Standfirst** (400, 20px, 1.5, muted): an article's summary, under its title (left-aligned, never clamped).
- **Body Large** (400, 18px, 1.65): leads and article body, in a 680px column. Inside an article body the author's headings step down Title (24px), Title Small (20px) and Body Large at 600 (18px) — not Headline Section, so a section and a sub-section never look alike on a phone.
- **Body** (400, 16px, 1.65): default text.
- **Body Small** (400, 14px, 1.6): secondary text, dense UI, the admin base.
- **Label** (500, 14px): form labels, navigation, chips; badges are 12px at 500.
- **Control** (600, 15px; `text-control`): a button's label from 640px (`Button` md) and links dressed as buttons. Never running text.
- **Caption** (400, 13px, 1.5): meta and helper text.
- **Overline** (600, 12px, +0.08em, capitals; `text-overline tracking-(--text-overline--letter-spacing) uppercase`): the one eyebrow and small capital label style — no other tracking, size or weight for capitals.

Off-scale sizes (13.5, 15 and 17px text, 10–11px labels) were snapped to these steps on 2026-12-02. Left as drawn: logo marks (the spotlight publications, payment marks), the printable event pass, the calendar date tiles, large figures, and the sign-in welcome lockup.

### Named Rules
**The Sentence Case Rule.** Every fixed string (headings, labels, buttons, navigation) is sentence case. Admin-entered titles show as written.

**The Tabular Figures Rule.** Every amount, count, step number and table column uses tabular numbers.

**The One Weight Rule.** Headings are 600 at every size; text is 400, labels 500, emphasis and controls 600. Never `font-bold`, `font-extrabold` or `font-black`: weight contrast comes from size and colour (muted grey for secondary text), not from heavier ink.

**Detail page header (owner, 2026-12-06; AGENTS.md §11 item 63).** Every detail page — campaign, programme, story, event, blog post — opens the same way (`components/sections/detail-header.tsx`): the title first with nothing above it (Poppins 600, the title ink, `clamp(18px, 5.4cqi, 32px)` of the column, lines filled, 1.25 apart on a phone and 1.1 from 1024px); the photograph across the column, inside the page's side margins with rounded corners at every width (owner, 2026-12-06; it was edge to edge on a phone), 1000:567, 2.2:1 from 1024px on a page without a side column; the facts under it, a muted 20px icon and the value (Body Small, 600) over its label (Caption, muted), the first at the left edge and the last at the right on a phone, a hairline between them from 1280px. **Four exceptions (only the campaign page keeps the title first):** the programme page opens with the photograph and its name is the h1 at the top of the About card, centred (2026-12-07); the story page, the event page and the blog article open with the photograph, then the title centred under it as the section title at `text-h2` (24–30px, 600, the marigold stroke), the facts centred under that, and a hairline across the page before the content (2026-12-08). A story's facts are its place and date (no reading time), one centred row on a phone too; an event's are its date, time and place, one centred block on a phone (one under another, icons in line) and one centred row from 640px. The blog article has no facts and no hairline: its card follows the title 32/40px down, the date a capsule inside it.

**The Plain Heading Rule.** No highlighted words inside headings and no decorative rules beside them. A two-tone phrase in ink and muted ink (the auth welcome line) is the furthest a heading goes. **One mark, by the owner's choice:** the marigold hand-drawn stroke under the last word of the interior heroes' headline (2026-12-05) and of every section title (2026-12-06, "Echo the hero"; AGENTS.md §11 items 59–60). It is the only one: no violet words, bars or rules beside a title. **One exception, from the owner's reference (2026-12-20; AGENTS.md §11 item 13):** the phone footer's three headings. "Contact us" is the title of a card, centred over a short straight marigold bar (40 × 3px, round ends), and its three details sit behind solid marks in marigold; the link columns' "Explore" and "Information" match it (18px, 600, the title ink) over the same bar at their start. The desktop footer's three headings have the same bar since 2026-12-21 (owner: "add yellow underline"). They are the footers' own, not a pattern for other titles.

**The Underlined Link Rule.** A link inside running text is brand violet and always underlined (1px at 0.18em, 2px on hover, no transition); bold inside a link keeps the link's colour. Colour never marks a link on its own.

## Layout

A 4px grid (Tailwind's scale). Public sections breathe on `section-y` (64px on phones, 96px from 768px); content sits in the page container (max 1440px, 16px gutters on phones) or the 680px reading measure. The admin compresses to 16–24px rhythm.

Mobile-first: base styles are the phone layout and breakpoints add. Cards go one, two, then three columns; forms stay single-column until fields pair naturally; tables become stacked labelled cards on phones. No horizontal page scroll at any width; only tables, diagrams and code scroll, each in its own container. Touch targets are at least 44×44px with 8px between them.

Task pages with one job (sign-in, sign-up) use a single centred column about 460px wide inside the page shell, with the task in one card and the alternative route as a line beneath it.

## Elevation & Depth

Soft surfaces (2026-12-01, item 45). A card has a hairline and, at rest, the faint layered card shadow, tinted by the violet ink hue at very low alpha; a clickable card lifts 3px on hover. Shadows are never saturated colour.

### Shadow Vocabulary
- **Card** (`--shadow-card`): `0 1px 2px` plus `0 6px 20px -6px`, violet-tinted at 5–10%; standard and interactive cards rest on it.
- **Card hover** (`--shadow-card-hover`): a card that is itself a link or button lifts 3px with this shadow on hover, over 200ms.
- **Elevated** (`--shadow-elevated`): menus, dialogs, popovers, sticky bars: things that float. The auth card on `/sign-in` and `/sign-up` also carries it at rest; that is a single owner-chosen surface (AGENTS.md §11 item 27), not a pattern for other cards.
- **Blog article glass** (`article-glass`, `apps/web/src/styles/globals.css`): the blog article's card alone carries a soft neutral shadow at rest, on the page's own ground (its colour glow, `article-glow`, was removed on 2026-12-07 at the owner's word: the page is #F9F9FC like every other); an owner-chosen exception (AGENTS.md §11 item 32), not a pattern for other cards or pages.

### Named Rules
**The Soft-Card Rule.** A card in the page flow rests on the card shadow and a hairline; only things that float (menus, dialogs, the auth and contact cards, the home page's bands) use the elevated shadow.

**The No Nesting Rule.** Never put a card inside a card.

## Shapes

Gently rounded, never soft-blob. Controls (buttons, inputs, selects, chips, small panels) take 8px corners; small cards and images 12px; large cards 16px; the admin tightens to 6px. Full pills are reserved for tags, badges, status pills, avatars, social circles and step dots. Borders are 1px hairlines; the step connector is a 2px rounded line.

## Components

### Buttons
Confident and plain: a solid fill, a semibold label, no gradient.
- **Shape:** 8px corners at every size.
- **Primary:** brand violet fill, white label; the default for every main action.
- **Action:** orange fill, white label; Donate and one conversion button only.
- **Secondary / Outline / Ghost / Link:** brand outline for second actions; neutral outline for quiet actions (Login, Cancel, Back); no fill until hover for toolbars; brand text inline. **Every bordered button with no fill fills from the left on hover** (owner, 2026-12-01: "animation should be left to right in button"): the brand colour grows from the left edge to the right over 300ms as a background (`sweep-fill`: `background-size` 0% → 100%, anchored left) while the label, icon and border turn to the brand; at once under reduced motion. Brand outline, neutral outline, the hand-made pill links and the round social and share buttons alike. Not selection controls (chips, tiles, filters, tabs): a brand fill there would read as selected.
- **Sizes:** small 36px (44px hit area on touch), medium 44px, large 48px, icon 44×44 with an `aria-label`. Single-task forms (the sign-in card) use the large size, full width.
- **States:** hover darkens; press scales to 0.98 (off under reduced motion); one focus ring, 2px brand at 2px offset; loading keeps the label and width and shows the shared spinner.

### Chips
- **Style:** amount chips with 8px corners, tabular numbers, a border change on hover.
- **State:** selected is brand border, violet tint and a check.

### Cards / Containers
- **Corner Style:** 12px small, 16px large.
- **Background:** surface white on the page ground.
- **Shadow Strategy:** see Elevation & Depth; none at rest.
- **Border:** 1px hairline.
- **Internal Padding:** 24px on phones, up to 40px on wide single-task cards.

### Inputs / Fields
- **Style:** white field, control-border stroke, 8px corners, 44px tall (48px in the sign-in card, with a 20px leading icon).
- **Focus:** the 1px border turns brand and a soft 4px halo of it (`ring-primary/15`) surrounds the field, in place of an outline (owner, 2026-12-02, with a reference). Inputs, text areas and selects alike.
- **Error / Disabled:** red border and a red halo whenever the field is in error — `hasError` or `aria-invalid` alone — with a message under the field; valid is a teal border with a check; disabled and read-only are muted. A visible label always; placeholders are never labels.
- **One-time code (`components/auth/otp-input.tsx`, sign-in and sign-up; owner, 2026-12-19, AGENTS.md §11 item 27):** six boxes in one row the width of the field above — each the field (control-border, 8px corners, surface), 48px tall, 6px apart (8px from 640px), the digit at 20px semibold. One real, transparent input lies over the row (label, numeric keyboard, `one-time-code` autofill, paste), so the boxes are drawing only. The box being typed into takes the focus border and halo and a blinking brand caret; a typed digit settles in (180ms). Refused: all six red, the row shakes once (420ms), the message under it, cleared by editing. Checking: a brand wave runs across them (each box lifts 3px and takes the brand border and a 9% tint in turn, 100ms apart, every 1.2s) while the button shows its spinner and "Checking…" at full colour. Reduced motion: no wave, shake, settle or blink — the boxes hold the tint while checking.

### Navigation
White header bar; the active link in brand violet with a 2px underline; a quiet outline "Login / Sign up"; translucent and blurred once the page scrolls, condensed but never hidden. Tabs mark the current item with a 2px brand underline and brand text. Below `lg`, a full-screen menu (owner, 2026-12-03): the pages in the heading face at H3 (24px, 600) on 56px hairline rows, each with a small arrow, the current page in violet; no "Contact us" (2026-12-04); the menu fits the visible height with no scroll — the page rows as the owner's reference — plain rows, the word at 18px and 600, no arrow, a full-width hairline under each, about 56px (44px at least on a short screen); at the foot, on a white strip with a hairline, Login / Sign up (or My account) as a soft pill with a violet icon on a white disc beside the three round outline social buttons (40px, the left-to-right fill), then Donate now, orange and full width. A 44px soft round close button. The rows rise in one after another as it opens (30ms apart; none under reduced motion).

### Badges and Progress
Badges are one size: a 24px pill, 12px medium text, an icon and a word for every status. Progress is an 8px track with a brand fill (teal when the goal is reached), easing to its value over 500ms.

### Home hero (`components/home/hero-section.tsx`, `hero-carousel.tsx`, AGENTS.md §11 item 55)
Campaigns only: one slide per campaign ticked "Show in the homepage hero" that is taking donations, in its slide order, five at most — several as slides, one as a single card, none as no hero at all (the page opens on the Featured campaigns band; its h1 is a visually hidden "Sailent Foundation"). No static slide and no label over the titles (owner, 2026-12-03). Each slide is one light card (the surface, a hairline, 20px corners, the elevated shadow; the dark surface in dark mode; 12–16px of padding): the campaign's cover framed with its own 16px corners and a clean edge, no fade, tint or overlay — the left half from 1024px, at least 32rem tall, on top below that (4:3, 7:5 from 768px) — and beside it, centred, the title in ink at Display Hero (Headline past 40 characters; an h2), the first lines of its story at Body Large in muted grey (three lines at most, 28rem wide), the orange "Donate to this campaign" (Button lg) beside a quiet violet text link "See all campaigns" (Control size, a 5% violet wash on hover), and a progress card (hairline, card shadow, 16px corners): an 8px marigold bar, the raised and goal figures with the percentage at Body Small, the donors from five up. Below 1024px the words follow the photo and the progress card sits at the foot. Slides share one grid cell, so the card is the tallest slide's height; a 500ms crossfade (none under reduced motion); they move on their own every three seconds (owner, 2026-12-03), held while a mouse is over the carousel or keyboard focus is in it, never under reduced motion. Under the card, centred: previous, a dot per slide (8px, the active one a 20px violet pill, each 28×44px to tap) and next, 44px round muted icon buttons that turn violet on hover. No visible play/pause button (owner, 2026-12-03): the pause control is the rails' keyboard-only one, a brand-outline pill over the photograph's top-left corner shown only when tabbed to (WCAG 2.2.2). A slide chosen by hand gets its full three seconds. No glow, no counters.

### Interior page hero (`components/sections/page-banner.tsx`, AGENTS.md §11 item 59)
Every interior page (Campaigns, Programs, Stories, Events, About, Team, Blog, Contact; not the homepage) opens on **one photo filling the hero, a black shade over its left side, with the words in white on it** (owner, 2026-12-05: "it should only the image in full width"; "Inside the margins"; then "add these black shade in corner"). **Hero**: inside the page width, 16–24px above it; `rounded-3xl` (`rounded-2xl` on a phone), `overflow-hidden`; min-height 17rem / 20rem from 640px / 26rem from 1024px / 28rem from 1280px; a flex row, the words centred vertically. **Photo** (one, `object-cover`, priority, `sizes="(min-width: 1400px) 1320px, 100vw"`): `absolute inset-0`, not faded or tinted, **under a black shade** (`data-banner-shade`, owner 2026-12-05: "add these black shade in corner"): from 640px `linear-gradient(90deg, rgb(0 0 0/.7) 0%, rgb(0 0 0/.5) 35%, rgb(0 0 0/.18) 62%, transparent 82%)` plus `radial-gradient(ellipse 60% 80% at 0% 100%, rgb(0 0 0/.35), transparent 70%)` for the bottom-left corner; on a phone, where the words run the full width, `.72 → .55 at 45% → .3 at 80% → .15`. While it loads, the hero is `oklch(0.3 0.03 290)`. **Words** — **40% of the hero at every width** (owner, 2026-12-05: "make them in 40 and text should less"; on a phone at least 152px), padding on the left 16px / 28px from 640px / 48px from 1024px / 56px from 1280px, all `text-white` with a light `text-shadow: 0 1px 2px rgb(0 0 0/.45), 0 2px 12px rgb(0 0 0/.3)`: the tag pill (solid `bg-highlight`, `text-highlight-foreground`, no shadow, capitals; 10px with a 12px icon below 1024px, the overline with a 16px icon from 1024px); the h1 **Poppins 700** (`font-product font-bold` — the one heavy heading on the site), **two white lines**, a marigold hand-drawn stroke (an SVG 0.18em tall) under the last word — **always two rows**: each line `whitespace-nowrap`, `clamp(0.75rem, 9.4cqi, 3rem)` of the column (about 12–14px on a phone, 20px at 640px, 30px at 1024px, 44px at 1440px), line-height 1.1 (1.08 from 640px); the sentence, white at 95%, 500 — **not shown below 640px**, 12px from 640px, 16px from 1024px, 18px from 1280px; the buttons (no text shadow) — `BANNER_BUTTON` pills, the main one violet, one outline (white surface), **always aligned**: on a phone 28px with 10px words and no icon, both the column's width, stacked 6px apart; from 640px 32px with 12px words and from 1024px 40px, stacked at one width (a `grid w-max`, so both take the wider one's width), their left edge on the headline's; from 1280px side by side, 48px; 44px to touch on a touch screen below 1024px. The shade keeps the white words readable on any photo. **The same view at every width.** Entrance: `rise-in` on the words in reading order; nothing moves under reduced motion. The photo is `aria-hidden`.

### Checkout Dialog (`components/donations/donation-checkout.tsx`, AGENTS.md §11 items 30 and 51)
The one place a modal carries a task on the public site: Donate on a campaign's card opens it. From 1024px it is two columns, up to 1024px wide with a 28rem side panel, 16px corners and the elevated shadow: the form on surface white on the left (title "Complete your donation" with one muted line under it, 48px fields with leading icons as in the sign-in card, focused with a brand border and a soft halo, the choices as plain checkbox rows — an 18px checkbox and a one-line label — then the full-width orange Pay pinned at the foot with one quiet lock line under it), and on the sunken ground on the right the owner's reference summary (AGENTS.md §11 item 51, 2026-12-02): one white card with 24px corners — an 80px photo with 16px corners beside a marigold "CAMPAIGN" eyebrow (Caption, bold, tracked), a brand-violet "Change" link and the title in the display face; a hairline; an inner bordered box (16px corners) headed "Donation summary" with the total, the lines in muted tabular figures under a hairline ("Donation amount" for the amount of the donor's choice), a dashed rule and "Total payable" at Body Large in the display face; then, inside the card, one row of 28px pills in the marigold tint (`highlight-soft`, 11px semibold ink, a 12px brand-violet icon) — pills being the system's shape for tags. No paragraphs of notes anywhere: minimal is the brief. Below 1024px it is one column — centred from 640px; on a phone a bottom sheet over the dimmed page (owner, 2026-12-03): a 24px rounded top edge with a hairline and a 40×4px handle in the strong border colour, as tall as its content up to 92% of the screen, rising in 420ms on the iOS sheet curve and sliding back down in 280ms; pulled down by the handle it asks before leaving — with a compact summary under the title and Pay pinned at the foot. It arrives with `dialog-in` (fade and a 4px rise, 200ms) or `sheet-in` (slide up, 250ms) over an `overlay-in` scrim, and leaves at once; none of it under reduced motion.

### Article (`components/blog/article-view.tsx`, AGENTS.md §11 item 32)
A blog post is a glass card — on a soft glow until 2026-12-07, on the page's own #F9F9FC ground since (owner: "it should be this color #F9F9FC on the blog detail page background") — (owner, 2026-11-29: "make the card design more elegant and modern … nexus like design"; chose "Soft glow and glass card" — **this page's own exception** to the no-colour-wash rule and the Soft-Card Rule; never reuse it elsewhere without the owner): the article itself is a frosted card (`article-glass`: the surface at 78%, 66% in dark, over a 20px backdrop blur; a light hairline; 24px corners, 20px on a phone; a soft neutral shadow with a fine top highlight) centred at most 47.625rem wide, with 40px of padding from 768px, 32px from 640px and 20px on a phone; behind it, at the top of the page, two soft lights (`article-glow`: the brand colour, violet since 2026-12-01, from the left, info blue from the right) fade into the ground within about 46rem, lower in dark mode; inside it the header, the photograph, the body and the end share one column (832px of text from 1024px — the card 914px, 20% wider since 2026-12-07; 680px of text before), with nothing wider than the text and nothing after the card. The card turns solid without backdrop blur or under reduced transparency; in print the card and the glow are dropped. In order: the post's category small in violet when it has one, the title at Headline (`text-h1`, up to 38px, 600, balanced) as the admin wrote it (no breadcrumb trail above it since 2026-11-29), the summary at 18px muted, one small muted line of record (since 2026-12-07 no author and no "N min read" — owner; the date is a capsule at the top of the card: the share bar's hairline and sunken ground, a violet calendar disc, "Published", a hairline divider, the date in ink; no initials disc), the photograph at the text's width (16:9, 12px corners, loaded first) with no caption under it (owner, 2026-12-07: no image caption on the public website; the media library keeps it), the body, then "Filed under" for old tagged posts, the share bar (owner, 2026-11-29, from a reference image: a rounded panel on the sunken ground with 20px corners and a hairline; "Share this article" on the left; on the right round 44px white buttons with brand-violet icons that fill violet on hover — Facebook, X, WhatsApp as plain new-tab links to each network's share page, and Copy link (no LinkedIn); the words above the buttons on a phone; no network colours, scripts or counts), where the card and the page end — no "See open campaigns" link since 2026-11-29: there is no "Latest articles" list under an article (owner, 2026-11-29: "remove this section"). The body is styled by one class string, `ARTICLE_PROSE` (`lib/blog/article-prose.ts`), which the admin editor uses too, so the writer sees the page: paragraphs 24px apart, headings 24 / 20 / 18px, semibold (since 2026-12-07), lists in the body's size and ink with muted tabular markers, a quote plain and upright at 20px in the body's weight behind a 2px `border-strong` rule (never italic, never coloured, not a pull-quote) with its speaker under it when the next line names one, images at column width with 12px corners written in rem, links per the Underlined Link Rule. No orange, no grey band, no counts, no motion beyond a hover colour. In print it is the article alone: paper margins, the title kept, ink even from dark mode, outside links followed by their address.

### Contact page (`app/(public)/contact/page.tsx`, AGENTS.md §11 item 41)
**Since 2026-12-05 the heading and its line are the interior page hero (above, AGENTS.md §11 item 59), with the same two-tone title; what follows describes the cards below it, which are unchanged.** The owner's reference layout (2026-12-01) in the site's own dress. **The heading** is centred: one two-tone line at Display Large (`text-display-lg`, clamp 40–60px, 600, -0.03em; Display on a phone, where it is two lines), "Get in touch." in ink and "We're here to help." in the brand violet (the second colour About's and Programs' section headings used until 2026-12-06), each sentence kept whole so the line breaks between them or not at all; under it one muted line at Body Large, balanced, up to 896px wide. 28px below, from 1024px, **two cards of one height** (surface white, hairline, 16px corners, **the elevated shadow at rest** — this page’s own exception to the Soft-Card Rule, by the owner's word, as on the sign-in card), 24px apart, the form's a little wider (1 : 1.1); together they take 80% of the page width, centred, and never less than 52rem; about 612px tall at 1440px. **The details card** (20px padding, 10px between its panels): a soft panel (violet tint at 60%, a faint violet hairline, 12px corners) with the logo mark on a 48px white disc, the foundation's name at Title Small and the footer's line; then each detail in a panel of its own (hairline, 12px corners, 16px by 10px padding): a 40px violet-tint disc with a 20px brand-violet icon, a Caption label in muted ink and the detail at Body semibold, its note (office hours, the response caveat) at Body Small muted on the same line where there is room and under it where there is not; email and phone are brand-violet semibold links with a 44px tap area and **no underline at rest** (owner, 2026-12-01; it appears under the pointer) — allowed here because each stands alone in its labelled panel, not inside running text, where the Underlined Link Rule still holds; then, last, "Follow the work" in a soft panel with 44px round buttons (white, brand-violet icons, filling violet on hover, as the share bar's). **The form card** (24px padding): the "Send a message" badge (a marigold eyebrow pill since 2026-12-01), "Tell us how we can help" at Title, one muted Body Small line; standard 44px fields with an 18px leading icon (name; email and phone number side by side when the card is at least 22rem wide; a three-line message box that grows to fill the card), 14px apart; a donor note in the soft panel with an info icon; and a large full-width primary "Send message" with an arrow. Below 1024px one column in the page's order: heading, form card, details card. The panels inside the details card, its icon discs and the resting shadow are this page's own, from the reference; not a pattern for other cards. No orange, glow, grid or upper-case labels.

### Privacy policy and terms of use (`components/sections/legal-page.tsx` `LegalCardsPage`, AGENTS.md §11 items 43 and 44)
The owner's reference (2026-12-01) in the site's dress, on the page ground with no hero band; the cards are 768px wide on a laptop (a fifth wider than the 640px reading width, owner, 2026-12-01: "card width 20 percent more"), full width on a phone or tablet. First a short intro card in the soft brand tint (`bg-accent/60`, a faint violet hairline, 16px corners, 32px padding): a white pill badge naming the page (shield icon, "Privacy policy", 12px semibold brand violet; no "Last updated" date, owner, 2026-12-01); the promise as a one-line h1 at Headline (`text-h1`), "We collect only what we need."; and one Body Large muted sentence, at most 576px wide. About 225px tall at 1440px. Then the draft notice. Then each numbered section in a standard card (hairline, 16px corners, no shadow, 32px padding; 24px on a phone), 16px apart: the heading at Title Small in brand violet, paragraphs at Body muted, lists indented 16px with no markers, a labelled item's label semibold in ink. A brand-violet heading is this page's own, from the reference; other headings stay ink (the Plain Heading Rule). The terms of use use the same layout (2026-12-01): "Terms of use" in the badge, "Simple, honest terms for giving." as the h1, fourteen section cards; approved, so no draft notice. There is no Donation policy page (removed by the owner on 2026-12-02), and with it the plain legal template; the privacy policy and terms of use are the only legal pages.

### Sign-in and sign-up (`components/auth/auth-shell.tsx`, AGENTS.md §11 item 27)
One screen, no scrolling (owner, 2026-12-01). From 1024px two columns, at most 992px wide, centred on one line with 64px between: on the left, left-aligned and with no logo, "Welcome to" in muted ink at 22px over "Sailent Foundation" in ink at 56px bold on two lines, and the tagline as three soft pills, one in each brand colour (violet, marigold, orange: each its tint, a faint hairline of its colour, a 6px dot and 15px medium text in its ink); "Sailent Foundation" in the heading face; on the right, the 460px card with the elevated shadow (the owner's chosen exception) and one line under it to the other page. Below 1024px the same pieces stack in one centred column: "Welcome to" at 17px, "Sailent Foundation" on one line (clamp 30–36px), the pills at 13px. Inside the card (20px padding, 32px sideways from 640px): the step indicator, a 22px heading and one 14px line, then 44px fields with a 20px leading icon 4px under their labels and 10px apart: sign-in asks for the email, then the code; sign-up asks for Full name, Email address and Phone number, then folds them into one sunken line ("Code sent to …" and "Change details?") above the code field. A full-width 44px primary button ("Send OTP", "Login", "Create account"); field messages in red under each field. No orange, photograph or illustration.

### Step Indicator (signature, `components/auth/auth-steps.tsx`)
Numbered 28px dots joined by a 2px line. Current and done steps are solid brand violet with a white tabular numeral (done shows a check); pending steps are a strong-hairline ring with a muted numeral. The connector fills half-way while the earlier step is in hand and fully once the next is reached, over 500ms; under reduced motion it swaps without the fill. It is an ordered list with `aria-current="step"`. Where a sequence describes steps the visitor has not started (the `/sign-up` explainer), the dots use the violet tint with a brand numeral, not the solid fill that means "current or done".

## Do's and Don'ts

### Do:
- **Do** use brand violet (#6A3CC4) for every primary role, marigold (#FCBB20) for progress and highlights, and keep orange (#EB6A1F) to Donate and one conversion button per page.
- **Do** give every control 8px corners and keep pills for tags, badges, avatars and step dots.
- **Do** set headings in Bricolage Grotesque 600 (Inter 600 at 14px and under) with slight negative tracking, in sentence case, with tabular numbers for figures.
- **Do** define surfaces with a 1px hairline first; add a shadow only for what floats or for a clickable card on hover.
- **Do** pair every status colour with an icon and a word, and keep success teal, never brand violet.
- **Do** respect `prefers-reduced-motion` in every transition, and keep motion to confirming state changes.
- **Do** keep touch targets at least 44×44px and a visible 2px brand focus ring at 2px offset.

### Don't:
- **Don't** use orange for anything but giving, and never set #EB6A1F as text on white.
- **Don't** load or use a third typeface: Bricolage Grotesque for headings, Inter for text (Manrope and the Caveat script accent are retired).
- **Don't** set anything heavier than 600, or an eyebrow in any style but the overline. (One exception, the owner's, 2026-12-05: the interior page hero's h1 at 700 and its tag pill; AGENTS.md §11 item 59.)
- **Don't** use gradient heroes, glassmorphism, floating 3D shapes, emoji icons, stock photography, upward-counting numbers or scroll-triggered fade-ins. (One owner-approved exception, 2026-12-05: the interior page hero's black shade over the left of its photo, so the white words read; AGENTS.md §11 item 59.)
- **Don't** render a statistic the database cannot produce; a stat with no value renders nothing.
- **Don't** put a card inside a card.
- **Don't** bring the photograph, illustration or leaves back to the sign-in and sign-up pages (AGENTS.md §11 item 27).
