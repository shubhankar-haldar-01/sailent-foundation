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
- **Green Tint** (brand-green-tint): selected backgrounds, tags and icon discs.

### Secondary
- **Donate Orange** (donate-orange): Donate, and the one primary conversion button on a page (for example Register for a paid event), always with a white label (3.18:1, the owner's recorded exception). Where orange must be text, it is orange-ink, never donate-orange on white.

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
- **Blog article glass** (`article-glass`, `apps/web/src/styles/globals.css`): the blog article's card alone carries a soft neutral shadow at rest, over the page's only colour glow (`article-glow`); an owner-chosen exception (AGENTS.md §11 item 32), not a pattern for other cards or pages.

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
A blog post is a glass card on a soft glow (owner, 2026-11-29: "make the card design more elegant and modern … nexus like design"; chose "Soft glow and glass card" — **this page's own exception** to the no-colour-wash rule and the Only-What-Floats Rule; never reuse it elsewhere without the owner): the article itself is a frosted card (`article-glass`: the surface at 78%, 66% in dark, over a 20px backdrop blur; a light hairline; 24px corners, 20px on a phone; a soft neutral shadow with a fine top highlight) centred at most 47.625rem wide, with 40px of padding from 768px, 32px from 640px and 20px on a phone; behind it, at the top of the page, two soft lights in the logo's colours (`article-glow`: brand green from the left, info blue from the right) fade into the ground within about 46rem, lower in dark mode; inside it the header, the photograph, the body and the end share one column (680px of text from 1024px), with nothing wider than the text and nothing after the card. The card turns solid without backdrop blur or under reduced transparency; in print the card and the glow are dropped. In order: the post's category small in green when it has one, the title at Headline (`text-h1`, up to 38px, 600, balanced) as the admin wrote it (no breadcrumb trail above it since 2026-11-29), the summary at 18px muted, one small muted line of record (the author's name in ink, the date and "N min read"; no initials disc), the photograph at the text's width (16:9, 12px corners, loaded first) with the media library's caption under it when it has one, the body, then "Filed under" for old tagged posts, the share bar (owner, 2026-11-29, from a reference image: a rounded panel on the sunken ground with 20px corners and a hairline; "Share this article" on the left; on the right round 44px white buttons with brand-green icons that fill green on hover — Facebook, X, WhatsApp as plain new-tab links to each network's share page, and Copy link (no LinkedIn); the words above the buttons on a phone; no network colours, scripts or counts), where the card and the page end — no "See open campaigns" link since 2026-11-29: there is no "Latest articles" list under an article (owner, 2026-11-29: "remove this section"). The body is styled by one class string, `ARTICLE_PROSE` (`lib/blog/article-prose.ts`), which the admin editor uses too, so the writer sees the page: paragraphs 24px apart, headings 24 / 20 / 18px, lists in the body's size and ink with muted tabular markers, a quote plain and upright at 20px in the body's weight behind a 2px `border-strong` rule (never italic, never coloured, not a pull-quote) with its speaker under it when the next line names one, images at column width with 12px corners written in rem, links per the Underlined Link Rule. No orange, no grey band, no counts, no motion beyond a hover colour. In print it is the article alone: paper margins, the title kept, ink even from dark mode, outside links followed by their address.

### Contact page (`app/(public)/contact/page.tsx`, AGENTS.md §11 item 41)
The owner's reference layout (2026-12-01) in the site's own dress. **The heading** is centred: one two-tone line at Display Large (`text-display-lg`, clamp 40–60px, 600, -0.03em; Display on a phone, where it is two lines), "Get in touch." in ink and "We're here to help." in the brand green (the second colour About's and Programs' section headings use), each sentence kept whole so the line breaks between them or not at all; under it one muted line at Body Large, balanced, up to 896px wide. 28px below, from 1024px, **two cards of one height** (surface white, hairline, 16px corners, **the elevated shadow at rest** — this page's own exception to the Only-What-Floats Rule, by the owner's word, as on the sign-in card), 24px apart, the form's a little wider (1 : 1.1); together they take 80% of the page width, centred, and never less than 52rem; about 612px tall at 1440px. **The details card** (20px padding, 10px between its panels): a soft panel (green tint at 60%, a faint green hairline, 12px corners) with the logo mark on a 48px white disc, the foundation's name at Title Small and the footer's line; then each detail in a panel of its own (hairline, 12px corners, 16px by 10px padding): a 40px green-tint disc with a 20px brand-green icon, a Caption label in muted ink and the detail at Body semibold, its note (office hours, the response caveat) at Body Small muted on the same line where there is room and under it where there is not; email and phone are brand-green semibold links with a 44px tap area and **no underline at rest** (owner, 2026-12-01; it appears under the pointer) — allowed here because each stands alone in its labelled panel, not inside running text, where the Underlined Link Rule still holds; then, last, "Follow the work" in a soft panel with 44px round buttons (white, brand-green icons, filling green on hover, as the share bar's). **The form card** (24px padding): the "Send a message" badge, "Tell us how we can help" at Title, one muted Body Small line; standard 44px fields with an 18px leading icon (name; email and phone number side by side when the card is at least 22rem wide; a three-line message box that grows to fill the card), 14px apart; a donor note in the soft panel with an info icon; and a large full-width primary "Send message" with an arrow. Below 1024px one column in the page's order: heading, form card, details card. The panels inside the details card, its icon discs and the resting shadow are this page's own, from the reference; not a pattern for other cards. No orange, glow, grid or upper-case labels.

### Privacy policy and terms of use (`components/sections/legal-page.tsx` `LegalCardsPage`, AGENTS.md §11 items 43 and 44)
The owner's reference (2026-12-01) in the site's dress, on the page ground with no hero band; the cards are 768px wide on a laptop (a fifth wider than the 640px reading width, owner, 2026-12-01: "card width 20 percent more"), full width on a phone or tablet. First a short intro card in the soft brand tint (`bg-accent/60`, a faint green hairline, 16px corners, 32px padding): a white pill badge naming the page (shield icon, "Privacy policy", 12px semibold brand green; no "Last updated" date, owner, 2026-12-01); the promise as a one-line h1 at Headline (`text-h1`), "We collect only what we need."; and one Body Large muted sentence, at most 576px wide. About 225px tall at 1440px. Then the draft notice. Then each numbered section in a standard card (hairline, 16px corners, no shadow, 32px padding; 24px on a phone), 16px apart: the heading at Title Small in brand green, paragraphs at Body muted, lists indented 16px with no markers, a labelled item's label semibold in ink. A brand-green heading is this page's own, from the reference; other headings stay ink (the Plain Heading Rule). The terms of use use the same layout (2026-12-01): "Terms of use" in the badge, "Simple, honest terms for giving." as the h1, fourteen section cards, and the draft notice until approved. The Donation policy keeps the plain template: the grey `PageHero` band and Headline section titles.

### Sign-in and sign-up (`components/auth/auth-shell.tsx`, AGENTS.md §11 item 27)
One screen, no scrolling (owner, 2026-12-01). From 1024px two columns, at most 992px wide, centred on one line with 64px between: on the left, left-aligned and with no logo, "Welcome to" in muted ink at 22px over "Sailent Foundation" in ink at 56px bold on two lines, and the tagline as three soft pills (green tint, a faint green hairline, a 6px brand-green dot, 15px medium dark-green text); on the right, the 460px card with the elevated shadow (the owner's chosen exception) and one line under it to the other page. Below 1024px the same pieces stack in one centred column: "Welcome to" at 17px, "Sailent Foundation" on one line (clamp 30–36px), the pills at 13px. Inside the card (20px padding, 32px sideways from 640px): the step indicator, a 22px heading and one 14px line, then 44px fields with a 20px leading icon 4px under their labels and 10px apart: sign-in asks for the email, then the code; sign-up asks for Full name, Email address and Phone number, then folds them into one sunken line ("Code sent to …" and "Change details?") above the code field. A full-width 44px primary button ("Send OTP", "Login", "Create account"); field messages in red under each field. No orange, photograph or illustration.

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
