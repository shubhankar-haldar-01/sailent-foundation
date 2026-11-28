---
name: Sailent Foundation
description: Donation platform for one-time gifts to specific campaigns. Editorial, not promotional.
colors:
  brand-green: "#1E7B24"
  brand-green-hover: "#18661D"
  brand-green-ink: "#155A19"
  brand-green-tint: "#F0FAF0"
  brand-green-dark-mode: "#5CC461"
  donate-orange: "#EB6A1F"
  donate-orange-hover: "#D45914"
  donate-orange-active: "#B3450E"
  orange-ink: "#B74500"
  success-teal: "#0F766E"
  success-teal-dark-mode: "#2DD4BF"
  destructive-red: "#B00C15"
  ink: "#111827"
  ink-muted: "#4B5563"
  page-ground: "#F9FAFB"
  surface-white: "#FFFFFF"
  muted-ground: "#F3F4F6"
  hairline: "#E5E7EB"
  hairline-strong: "#D1D5DB"
  control-border: "#6B7280"
typography:
  display-hero:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.4rem + 2.2vw, 3.125rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.028em"
  display:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1.5rem + 2.5vw, 3rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.4rem + 1.75vw, 2.375rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline-section:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.3rem + 1vw, 1.875rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title-sm:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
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
  caption:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  admin: "6px"
  control: "8px"
  card-sm: "12px"
  card-lg: "16px"
  pill: "9999px"
spacing:
  grid: "4px"
  section-y-mobile: "64px"
  section-y: "96px"
  container-page: "1440px"
  prose-measure: "680px"
components:
  button-primary:
    backgroundColor: "{colors.brand-green}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.control}"
    height: "44px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.brand-green-hover}"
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
    textColor: "{colors.brand-green}"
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
    backgroundColor: "{colors.brand-green-tint}"
    textColor: "{colors.brand-green-ink}"
    rounded: "{rounded.control}"
  badge:
    rounded: "{rounded.pill}"
    height: "24px"
  card:
    backgroundColor: "{colors.surface-white}"
    rounded: "{rounded.card-lg}"
  step-dot-current:
    backgroundColor: "{colors.brand-green}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.pill}"
    size: "28px"
---

<!-- Recorded 2026-11-23 from the built system. Sources of truth: packages/ui/src/styles/tokens.css (tokens), packages/ui/src/primitives (components), docs/design-system.md (prose) and AGENTS.md §11 (owner decisions, which win over this file). Values here are copied from those sources; where they change, they change there first. -->

# Design System: Sailent Foundation

## Overview

**Creative North Star: "The Documentary Page"**

The public site reads like a well-made magazine or a serious documentary photo essay rather than a product marketing page. Photographs of real work carry the emotional weight where a photograph belongs; the interface gets out of their way. Generous whitespace, a confident Inter type scale, plain grey neutrals and scarce colour: one brand green for everything that is "primary", and an orange kept for the act of giving. Where there is no photograph to show (the donor sign-in and sign-up pages, for example), the page does not fill the gap with illustration; type and one calm card do the work.

Two experiences share one system. The public site is generous (64–96px section rhythm, 8–16px corners, considered 200–300ms motion); the admin is dense and operational (16–24px rhythm, 6px corners, 100–150ms motion). Same family, same hue, same primitives: what changes is density, not identity.

Confirmed rejections (docs/design-system.md §1): gradient heroes, glassmorphism, everything-rounded card grids, scroll-triggered fade-ins, floating 3D shapes, emoji as iconography, stock photography of hands and sunsets, counters that animate upward, manufactured urgency.

**Key Characteristics:**
- Inter only, headings at 600 with slight negative tracking, tabular numbers for every amount.
- Brand green for every primary role; orange only on Donate and a page's one conversion action.
- Border first: hairline surfaces, shadows reserved for things that float.
- 8px corners on every control; pills only for tags, badges and avatars.
- Functional motion only, all of it off under reduced motion.

## Colors

Plain grey neutrals with one brand hue and one action hue, each with a single job (AGENTS.md §11 item 12). The canonical values in tokens.css are OKLCH; the hex values here are the owner-approved equivalents recorded in its comments.

### Primary
- **Logo Green, Deepened** (brand-green): the logo's green darkened until it clears 4.5:1 both ways with white (5.4:1). Default buttons, links, active navigation and tabs, selected chips, badges, progress bars, the focus ring, the step indicator's current and done steps, the tagline bullets, and the whole admin. Hover steps to brand-green-hover; ink on a green tint uses brand-green-ink; dark mode lifts it to brand-green-dark-mode.
- **Green Tint** (brand-green-tint): selected backgrounds, tags, icon discs, and the soft numbered dots on `/sign-up`.

### Secondary
- **Donate Orange** (donate-orange): Donate, and the one primary conversion button on a page (for example "Donate now" on `/sign-up`, Register for a paid event), always with a white label (3.18:1, the owner's recorded exception). Where orange must be text, it is orange-ink, never donate-orange on white.

### Tertiary
- **Confirmation Teal** (success-teal): success states only, always with an icon. Deliberately not the brand green, so a selected state never reads as success.

### Neutral
- **Ink** (ink): body text and headings.
- **Muted Ink** (ink-muted): secondary text, leads, the "Welcome to" half of the auth display line.
- **Page Ground** (page-ground): the page background.
- **Surface White** (surface-white): cards and controls.
- **Muted Ground** (muted-ground): sunken areas, read-only fields.
- **Hairline** (hairline) / **Strong Hairline** (hairline-strong): card borders and dividers / hover borders and pending step dots.
- **Control Border** (control-border): input borders (4.8:1, above the 3:1 control minimum).
- **Destructive Red** (destructive-red), plus warning and info tokens in tokens.css: status only, always with an icon and a word.

### Named Rules
**The Two Jobs Rule.** Green is the brand and does every primary job; orange is the act of giving and appears only on Donate and one conversion button per page. If a second orange button appears on a screen, one of them is wrong.

**The Selected Is Not Success Rule.** Selected is brand border, green tint and a check; success is teal with its own icon. Never use the brand green to mean "done well".

**The Token-Only Rule.** Every colour in code is a token. Hard-coded hex is allowed only where CSS cannot reach (canvas, Razorpay's theme via `lib/brand-colours.ts`, third-party marks, the printed staff ID card).

## Typography

**Display Font:** Inter (with ui-sans-serif, system-ui, a metric-matched "Inter Fallback")
**Body Font:** Inter
**Label/Mono Font:** Inter for labels; ui-monospace only for code

**Character:** One family carrying the whole hierarchy through weight, size and tracking: 400 for text, 500 for labels, 600 for headings, buttons and figures. Nothing heavier is loaded.

### Hierarchy
- **Display Hero** (600, clamp 32–50px, 1.08): the home hero headline.
- **Display** (600, clamp 32–48px, 1.1): rare display headings.
- **Headline** (600, clamp 28–38px, 1.15): page titles.
- **Headline Section** (600, clamp 24–30px, 1.2): section titles inside a page; homepage band titles use the slightly smaller section size (clamp 22–26px).
- **Title / Title Small** (600, 24px / 20px): card and block titles.
- **Standfirst** (400, 20px, 1.5, muted): an article's summary, under its title (left-aligned, never clamped).
- **Body Large** (400, 18px, 1.65): leads and article body, in a 680px column. Inside an article body the author's headings step down Title (24px), Title Small (20px) and Body Large at 600 (18px) — not Headline Section, so a section and a sub-section never look alike on a phone.
- **Body** (400, 16px, 1.65): default text.
- **Body Small** (400, 14px, 1.6): secondary text, dense UI, the admin base.
- **Label** (500, 14px): form labels and controls.
- **Caption** (400, 13px, 1.5): meta and helper text.

### Named Rules
**The Sentence Case Rule.** Every fixed string (headings, labels, buttons, navigation) is sentence case. Admin-entered titles show as written.

**The Tabular Figures Rule.** Every amount, count, step number and table column uses tabular numbers.

**The Plain Heading Rule.** No highlighted words inside headings and no decorative rules beside them. A two-tone phrase in ink and muted ink (the auth welcome line) is the furthest a heading goes.

**The Underlined Link Rule.** A link inside running text is brand green and always underlined (1px at 0.18em, 2px on hover, no transition); bold inside a link keeps the link's green. Colour never marks a link on its own: the green sits only 2.5:1 from body ink.

## Layout

A 4px grid (Tailwind's scale). Public sections breathe on `section-y` (64px on phones, 96px from 768px); content sits in the page container (max 1440px, 16px gutters on phones) or the 680px reading measure. The admin compresses to 16–24px rhythm.

Mobile-first: base styles are the phone layout and breakpoints add. Cards go one, two, then three columns; forms stay single-column until fields pair naturally; tables become stacked labelled cards on phones. No horizontal page scroll at any width; only tables, diagrams and code scroll, each in its own container. Touch targets are at least 44×44px with 8px between them.

Task pages with one job (sign-in, sign-up) use a single centred column about 460px wide inside the page shell, with the task in one card and the alternative route as a line beneath it.

## Elevation & Depth

Border first. Surfaces are defined by hairlines and background shifts; a card at rest has a border and no shadow. Shadows are neutral (tinted only by the ink hue at very low alpha), never coloured.

### Shadow Vocabulary
- **Card** (`--shadow-card`): the faintest step, defined in tokens; standard cards (`card-standard`) set no shadow at rest.
- **Card hover** (`--shadow-card-hover`): a card that is itself a link or button lifts 2px with this shadow on hover, over 200ms.
- **Elevated** (`--shadow-elevated`): menus, dialogs, popovers, sticky bars: things that float. The auth card on `/sign-in` and `/sign-up` also carries it at rest; that is a single owner-chosen surface (AGENTS.md §11 item 27), not a pattern for other cards.

### Named Rules
**The Only-What-Floats Rule.** A shadow at rest means the element is above the page. A card in the page flow gets a hairline, and lifts only when it is clickable and hovered.

**The No Nesting Rule.** Never put a card inside a card.

## Shapes

Gently rounded, never soft-blob. Controls (buttons, inputs, selects, chips, small panels) take 8px corners; small cards and images 12px; large cards 16px; the admin tightens to 6px. Full pills are reserved for tags, badges, status pills, avatars, social circles and step dots. Borders are 1px hairlines; the step connector is a 2px rounded line.

## Components

### Buttons
Confident and plain: a solid fill, a semibold label, no gradient.
- **Shape:** 8px corners at every size.
- **Primary:** brand green fill, white label; the default for every main action.
- **Action:** orange fill, white label; Donate and one conversion button only.
- **Secondary / Outline / Ghost / Link:** brand outline for second actions; neutral outline for quiet actions (Login, Cancel, Back); no fill until hover for toolbars; brand text inline.
- **Sizes:** small 36px (44px hit area on touch), medium 44px, large 48px, icon 44×44 with an `aria-label`. Single-task forms (the sign-in card) use the large size, full width.
- **States:** hover darkens; press scales to 0.98 (off under reduced motion); one focus ring, 2px brand at 2px offset; loading keeps the label and width and shows the shared spinner.

### Chips
- **Style:** amount chips with 8px corners, tabular numbers, a border change on hover.
- **State:** selected is brand border, green tint and a check.

### Cards / Containers
- **Corner Style:** 12px small, 16px large.
- **Background:** surface white on the page ground.
- **Shadow Strategy:** see Elevation & Depth; none at rest.
- **Border:** 1px hairline.
- **Internal Padding:** 24px on phones, up to 40px on wide single-task cards.

### Inputs / Fields
- **Style:** white field, control-border stroke, 8px corners, 44px tall (48px in the sign-in card, with a 20px leading icon).
- **Focus:** brand border and ring.
- **Error / Disabled:** red border and ring with `aria-invalid` and a message under the field; valid is a teal border with a check; disabled and read-only are muted. A visible label always; placeholders are never labels.

### Navigation
White header bar; the active link in brand green with a 2px underline; a quiet outline "Login / Sign up"; translucent and blurred once the page scrolls, condensed but never hidden. Tabs mark the current item with a 2px brand underline and brand text. Below `lg`, a full-screen drawer with a compact Donate.

### Badges and Progress
Badges are one size: a 24px pill, 12px medium text, an icon and a word for every status. Progress is an 8px track with a brand fill (teal when the goal is reached), easing to its value over 500ms.

### Checkout Dialog (`components/donations/donation-checkout.tsx`, AGENTS.md §11 item 30)
The one place a modal carries a task on the public site: Donate on a campaign's card opens it. From 1024px it is two columns, up to 1024px wide with a 28rem side panel, 16px corners and the elevated shadow: the form on surface white on the left (title "Complete your donation", 48px fields with leading icons as in the sign-in card, the choices as plain checkbox rows (a 20px checkbox and a one-line label; the explanation appears only once ticked), then the full-width orange Pay pinned at the foot with one quiet lock line under it), and the gift on the sunken ground on the right: one white card with the campaign photograph as an 8:5 cover, the title, "Your gift" with a brand-green "Change" link, the lines in tabular figures and a large total under a hairline; then, directly under it, the donation card's assurances as one row of 32px pills in the brand-green tint (`primary-soft`, dark-green 12px semibold label, brand-green icon) — pills being the system's shape for tags. No paragraphs of notes anywhere: minimal is the brief. Below 1024px it is one column — centred from 640px, a full-screen sheet on a phone — with a compact summary under the title and Pay pinned at the foot. It arrives with `dialog-in` (fade and a 4px rise, 200ms) or `sheet-in` (slide up, 250ms) over an `overlay-in` scrim, and leaves at once; none of it under reduced motion.

### Article (`components/blog/article-view.tsx`, AGENTS.md §11 item 32)
A blog post reads as a well-set essay on one centred 680px column that every block shares: the title at Headline (no breadcrumb trail above it since 2026-11-29: the owner took the trail off the public website) as the admin wrote it with nothing above it, the Standfirst, one muted line of record (the author in ink, the date, "N min read" from two minutes; on a phone the author takes its own line), the photograph at the column's width (4:3, then 3:2 from 768px, 12px corners, loaded first), the body, then a hairline with "Filed under" for old tagged posts, Share (neutral outline) and a green "See open campaigns →", and last "Latest articles" as plain text rows under hairlines (full titles, dates, "All articles"). The body is styled by one class string, `ARTICLE_PROSE` (`lib/blog/article-prose.ts`), which the admin editor uses too, so the writer sees the page: paragraphs 24px apart, lists and quotes in the body's size and ink with muted tabular markers, a quote upright at 20px behind a 1px `border-strong` rule (never italic, never coloured), images at column width with 12px corners written in rem, links per the Underlined Link Rule. No orange, no cards or grey band, no counts, no eyebrow, no motion. In print it is the article alone: paper margins, the title kept, ink even from dark mode, outside links followed by their address.

### Step Indicator (signature, `components/auth/auth-steps.tsx`)
Numbered 28px dots joined by a 2px line. Current and done steps are solid brand green with a white tabular numeral (done shows a check); pending steps are a strong-hairline ring with a muted numeral. The connector fills half-way while the earlier step is in hand and fully once the next is reached, over 500ms; under reduced motion it swaps without the fill. It is an ordered list with `aria-current="step"`. Where a sequence describes steps the visitor has not started (the `/sign-up` explainer), the dots use the green tint with a brand numeral, not the solid fill that means "current or done".

## Do's and Don'ts

### Do:
- **Do** use brand green (#1E7B24) for every primary role and keep orange (#EB6A1F) to Donate and one conversion button per page.
- **Do** give every control 8px corners and keep pills for tags, badges, avatars and step dots.
- **Do** set headings in Inter 600 with slight negative tracking, in sentence case, with tabular numbers for figures.
- **Do** define surfaces with a 1px hairline first; add a shadow only for what floats or for a clickable card on hover.
- **Do** pair every status colour with an icon and a word, and keep success teal, never brand green.
- **Do** respect `prefers-reduced-motion` in every transition, and keep motion to confirming state changes.
- **Do** keep touch targets at least 44×44px and a visible 2px brand focus ring at 2px offset.

### Don't:
- **Don't** use orange for anything but giving, and never set #EB6A1F as text on white.
- **Don't** load or use a second typeface; Manrope and the Caveat script accent are retired.
- **Don't** use gradient heroes, glassmorphism, floating 3D shapes, emoji icons, stock photography, upward-counting numbers or scroll-triggered fade-ins.
- **Don't** render a statistic the database cannot produce; a stat with no value renders nothing.
- **Don't** put a card inside a card.
- **Don't** bring the photograph, illustration or leaves back to the sign-in and sign-up pages (AGENTS.md §11 item 27).
