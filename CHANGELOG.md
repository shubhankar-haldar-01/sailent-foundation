# CHANGELOG

A chronological development history built from the git history, the migration journal (`packages/database/drizzle/meta/_journal.json`), the phase documents in `docs/` and the work recorded in this project's development sessions. Nothing here is invented.

**Dating notes:**
- The phase documents 0, 1 and 2 are dated 2026-09-19. The other phase documents carry no date; their migrations' journal timestamps are used instead. The timestamps for `0017`–`0022` were hand-assigned and may not be exact.
- The first commit (`2ba2b43`, 2026-09-26) contains all work up to Phase 10.12, so individual dates before it cannot be confirmed from git. Later commits (from 2026-10-04) are dated from git.

Newest first.

---

## 2026-12-21 — The marigold bar under the desktop footer's headings (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `components/layout/site-footer.tsx`: Explore, Information and Contact us each sit over the phone footer's short marigold bar (`HeadingBar`, 40 × 3px, now exported from `mobile-footer.tsx`), 8px under the heading at its start and 20px above the rows. | Owner, 2026-12-21, with a screenshot of the three headings: "add yellow underline". | Desktop and tablet footer; the rows start 11px lower, still level across the three columns. Type, columns, links and the phone footer are unchanged. `AGENTS.md` §11 item 13 and DESIGN.md's Plain Heading Rule exception updated. |

Tests: `site-footer.test.tsx` now expects a bar right after each of the three headings (it expected none). Layout tests 11/11; `tsc`, eslint and prettier clean. Checked on the dev site at 768, 1024 and 1440px and in dark mode.

## 2026-12-20 — The newsletter band shorter on a phone: the form in one row (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `components/home/newsletter-section.tsx`, below 480px (this site's `sm`, 30rem — not Tailwind's 640): **from 360px the form is one row** — the email field and a **round 44px Subscribe button showing only its arrow** (the word "Subscribe" is `sr-only` there, so the button's name is unchanged), where a full-width button sat under the field; from 480px the "Subscribe →" button as before. **The two benefits are one row** from 360px, each on two lines ("Latest stories / & updates", "Upcoming / events") with the divider between them and 16px apart — on a phone they had no horizontal gap, so the first ran into the second's icon. **The field's own envelope is hidden below 500px**, so the placeholder "Enter your email address" (174px) always fits (it was cut by 2px at 320px and up to 14px at 480–493px before; 16px of room or more now). **Below 360px** the envelope badge is hidden, so the text takes the band's width (the title was two lines and the description five), and the form stays stacked. | Owner, 2026-12-20, with a screenshot of the band on a phone: "in mobile also its looking so tall that section". | The band on a phone, against that morning: 375–430px 386 → **273px (−29%)**; 360px **291**; 320px 445 → **351 (−21%)**; 480–500px 283. Laptops unchanged from the previous entry (148px at 1440). The words, the form and its behaviour are unchanged: at 390px a tap on the arrow with "not-an-email" showed "Enter a valid email address" and sent nothing (dev site). `e2e/admin-cms.spec.ts`'s newsletter sign-up runs on desktop only, where the button keeps its word. `AGENTS.md` §11 item 45 updated. |

Tests: `newsletter-section.test.tsx` 3/3; web unit 1358/1358 (158 files); `tsc`, eslint and prettier clean. Measured on the dev site at 320, 340, 360, 375, 390, 414, 430, 479, 480, 494, 500 and 640px: no sideways scroll; the placeholder fits at every width.

## 2026-12-20 — The home page's newsletter band 20% lower (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `components/home/newsletter-section.tsx`: the violet band's padding is 24px top and bottom at every width (32 on a phone, 36 from 640px, 40 from 1024px before); the gap between the text and the form when they are stacked 24px (32); the line under "Join our newsletter" 4px under it on 21px lines (6px, 22.75px lines); the two benefits 12px under the form (16). | Owner, 2026-12-20, with a screenshot of the band on a laptop: "make this section height 20 percent less". | The band, measured on the dev site: 1440px 185 → **148px (−20%)**; 1280px 207 → 167 (−19%); 1024px 204 → 165 (−19%); 768px 307 → 265 (−14%); 390px 386 → 351 (−9%); 320px 445 → 408 (−8%). On phones and tablets the text, the form and the benefits are stacked, so their own height sets most of it. No type, icon or control is smaller; the words, the form and its behaviour are unchanged; the space around the band is unchanged. `AGENTS.md` §11 item 45 updated. |

Tests: `components/home/__tests__/newsletter-section.test.tsx` 3/3 (no test measures the band); web unit 1358/1358 (158 files); `tsc`, eslint and prettier clean. Screenshots at 320, 390, 768, 1024, 1280 and 1440px and in dark mode: no sideways scroll; the paper plane and its trail stay inside the band.

## 2026-12-20 — The desktop footer in the type and placement of the owner's reference (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `components/layout/site-footer.tsx` (from 768px), measured against the owner's reference at about 1460px and changed only where they differed: **the three headings** (Explore, Information, Contact us) as the phone footer's — 18px, 600, the title ink (`FOOTER_HEADING`, now exported from `mobile-footer.tsx`) on a 24px line, 20px above the links — where they were 14px, 500; no bar. **The link rows** 32px apart (30 before). **The columns** from 1024px in the reference's proportions, `lg:grid-cols-[4fr_2.4fr_2.4fr_3.2fr]` with the link columns in the footer's own grid (`lg:contents`): at 1440px Explore, Information and Contact us start 33.3%, 54.3% and 75.3% of the way across (reference 33.6, 54.8, 75.9; before 34.2, 50.9, 68.3). **The contact rows** as the link rows (24px each, 8px apart), so the address, phone and email sit level with the first three links (they were 3px higher and 30–33px apart). **The brand column**: 28px between the logo and the mission line (12 before), the line up to 416px wide on 24px lines, so two lines from 1440px (three before; it needs 405px for its first). **The address in one line** (`footerAddressLine`, shared with the phone footer): "Meena Bazar, Motihari, Bihar, India", two balanced lines where the column is narrow (1024px). | Owner, 2026-12-20, with a screenshot of another organisation's footer beside ours: "the first image have to analise and make sure our footer have the same kindl of font apprance like boldness weight etc only and also align ment placement of the text dont copy the dsign". | Desktop and tablet footer only. Unchanged: the 14px text, the colours, the outline contact icons, the tagline, the 40px social buttons, the legal row, every link and landmark. Not taken from the reference: its cream ground, its marigold icons, the bars under its headings, its payment row. From 768px to 1023px the layout is as before (brand beside the two link columns, Contact us below). `AGENTS.md` §11 item 13 updated; DESIGN.md's note on 14px headings no longer names the footer. |

Tests: new `components/layout/__tests__/site-footer.test.tsx` (3: the headings as the phone footer's without the bar; the grid's proportions, `lg:contents`, the rows' 24px and 8px; the address in one line with the `tel:`/`mailto:` links). Web unit 1358/1358 (158 files); `tsc`, eslint and prettier clean. Measured on the dev site at 768, 1024, 1280, 1440, 1467 and 1920px and in dark mode: no sideways scroll; headings 18px/600 at every width; the contact rows level with the links (both 78px down at every width from 1024px). The same design-hook false positive as the phone footer's test, ignored for this test file only.

## 2026-12-20 — The phone footer's address in one line (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| In the phone footer's Contact us card (`components/layout/mobile-footer.tsx`), the address is **one line**: the first line, city, state and country joined by commas — "Meena Bazar, Motihari, Bihar, India" — where it was the first line over "Motihari, Bihar, India". It takes 237px; it fits on one line from 360px and, on the narrowest phones (320–340px), wraps into two balanced lines (`text-balance`: "Meena Bazar," over "Motihari, Bihar, India", not a lone "India"). A part not set leaves no stray comma. | Owner, 2026-12-20: "for this text Meena Bazar Motihari, Bihar, India make them in single row". | Phone footer only: the desktop footer still shows the address on two lines. Same parts as before (line 2 and the postal code were not shown, and still are not). `AGENTS.md` §11 item 13 updated. |

Tests: `components/layout/__tests__/mobile-footer.test.tsx` — the card test now expects the address as one run of text ("Main Road, Patna, Bihar, India", no child lines, balanced); the details test adds an address with only city and state ("Patna, Bihar"). 3/3; web unit 1355/1355 (157 files); `tsc`, eslint and prettier clean. Measured on the dev site at 320, 340, 360, 375, 390, 414, 430, 640 and 767px: one line from 360px, two below; no sideways scroll.

## 2026-12-20 — The phone footer's Explore and Information headings bold, over the marigold bar (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| In the phone footer (`components/layout/mobile-footer.tsx`, below 768px), the two link columns' headings, **Explore** and **Information**, are set as the Contact us card's title: 18px, **600** (the heaviest weight the site loads), in the title ink — they were 14px, 500, in the foreground — each over the same short **marigold bar** (40 × 3px, round ends) at its start, with the links 10px further down than before. One heading style and one bar for all three of the phone footer's headings (`FOOTER_HEADING`, `HeadingBar`); the card's bar is centred. | Owner, 2026-12-20, with a screenshot of the two columns and a reference: "Explore , Information make bold and also add that yellow underline … the seconf image is the refrenece you can see the text boldness". | Phone footer only; the desktop footer's headings stay plain. The links, their order and the columns' names ("Explore", "Information" navigation landmarks) are unchanged. At 320px "Information" is 104px in a 120px column. `AGENTS.md` §11 item 13 updated (an exception to item 54's 500 for small headings, here only); DESIGN.md's Plain Heading Rule exception widened to the three headings. |

Tests: `components/layout/__tests__/mobile-footer.test.tsx` — new "heads both link columns as the card is headed" (title ink, `text-body-lg`, semibold, not centred; the bar right after each heading, at its start; the links after it); the card test now finds its bar by `data-footer-heading-bar`. 3/3; web unit 1355/1355 (157 files); `tsc`, eslint and prettier clean. Checked on the dev site at 320, 360, 390, 430, 640 and 767px and in dark mode: no sideways scroll.

## 2026-12-20 — The phone footer's Contact us as a card, to the owner's reference (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| In the phone footer (`components/layout/mobile-footer.tsx`, below 768px), the Contact us block is a **card**: the site's resting card (`card-standard` — the surface, the card hairline, the card shadow — 16px corners, 20px by 24px padding) in place of the hairline above a plain block; **"Contact us" centred** in the title ink at 18px, 600 (was 14px, 500, left), over a **short marigold bar** (40 × 3px, round ends); then the address, the phone and the email, 16px apart, each behind its solid mark **in marigold** (was grey; the marks a little larger: the pin 16px tall, the handset 15px, the envelope 16px wide). The rows start at the card's padding, as in the reference; from 640px, where the card is wide, they are one block centred under the title. With no details set, "Send us a message" is centred in the card. | Owner, 2026-12-20, with a screenshot of the phone footer and a reference card: "the first image atched is our mobile fotter view design and the second image design i want it kindly make it". | Phone footer only: the desktop footer and the phone's Explore and Information headings stay plain. The words, links and landmarks are unchanged ("Contact us", the organisation's own details, `tel:` and `mailto:` links, the region named "Contact us"). Not taken from the reference: its heading ("Get In Touch"), its "Address:" label and its WhatsApp mark (nothing records that the number takes WhatsApp). The bar is a recorded exception to DESIGN.md's Plain Heading Rule; `AGENTS.md` §11 item 13 updated. |

Tests: new `components/layout/__tests__/mobile-footer.test.tsx` (2: the card, the centred title, the marigold bar right under it, three marigold marks and the `tel:`/`mailto:` links; a missing detail leaves no row, and with none the card offers the contact form). Web unit 1354/1354 (157 files); `tsc` and eslint clean; prettier clean on the changed files. Checked on the dev site at 320, 360, 390, 430, 640 and 767px and in dark mode: no sideways scroll; the email stays on one line at 320px. End to end (isolated copy, `shell` + `journeys`, all four projects): 241 passed, 28 skipped, 35 failed, none from this change (most fail on desktop and tablet too, where the phone footer is not shown): 8 the owner's white-on-orange Donate exception (3.17:1), 8 "All categories" (§9 row 70), 8 the homepage cause tiles and 4 "Staff sign-in" (stale tests, recorded), 4 the events journey (§9 row 73: its event's date has passed in `sailent_e2e`), 1 the campaign hero's `lg:hidden` percentage on desktop, 2 the 320px sideways scroll (§9 rows 69 and 71). A temporary check in the copy (deleted) found no axe violation inside the footer and no footer element past the screen's edge at 393 and 320px on four pages, and the card drawn with the E2E organisation's details. A design-hook false positive (the test's `next/image` stand-in read as a broken image) is ignored for that test file only (`.impeccable/config.json`).

## 2026-12-19 — The one-time code as six boxes, with a wave while checking and a shake on a refusal (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| New `components/auth/otp-input.tsx` (`OtpInput`): the six-digit code as **six boxes** in one row the width of the email field — each the site's field (control border, 8px corners, surface, 48px tall; 6px apart, 8px from 640px; the digit 20px semibold) — drawn from the value over **one real, transparent input** (`id="code"`, `name="code"`, label "OTP", `inputmode="numeric"`, `autocomplete="one-time-code"`, digits only, at most six, a pasted whole code replacing what was typed, the caret kept after the last digit; password-manager badges off). The box being typed into takes the focus border and halo with a blinking brand caret; a typed digit settles in. **Checking:** a brand wave runs across the boxes (`otp-wave`: each lifts 3px and takes the brand border and a 9% tint in turn, 100ms apart, every 1.2s; the field read-only meanwhile). **Refused:** the six boxes red, the row shakes once (Web Animations API, 420ms; replays on each new refusal without a remount), the message under them; **editing the code clears the refusal** (the boxes and the message). Under reduced motion no wave, shake, settle or blink — the boxes hold the brand tint while checking. Used by `DonorSignInForm` and `DonorSignUpForm` in place of the single field with the shield icon; their "Login" / "Create account" buttons now use the button's own loading mode (`isLoading`: the spinner and "Checking…", the width held) at full colour while busy. `styles/globals.css`: the `otp-wave`, `otp-pop` and `otp-caret` utilities | Owner, 2026-12-19, with a screenshot of the sign-in code field: "the otp input box design should be in box design and add animation when login button click after fill the otp you can take refernece from the internet make it minimal and modern good looking"; chose "Sign-in and sign-up" (the event registration form keeps its own small code field) and "Wave, shake on error". The pattern is the one shadcn's "Input OTP" made common: one input under drawn slots | `AGENTS.md` §11 item 27 and `apps/web/DESIGN.md` (Inputs / Fields) updated. The auth flow is unchanged: the same actions, the same `code` posted, a good code redirects as before; nothing is auto-submitted. The code step stays inside a 1280×720 window on both pages (`dashboard.spec.ts`). Checked in an isolated copy against the E2E stack (no email sent), sign-in and sign-up, at 1440, 1024, 768, 390, 360 and 320px and in dark mode: the row exactly the button's width at each (394 / 394 / 394 / 316 / 286 / 246px), boxes 59 / 48 / 43 / 36px wide, every state as described, no sideways scroll |

Tests: new `components/auth/__tests__/otp-input.test.tsx` (9: one labelled numeric input under six hidden boxes; digits only, at most six; a pasted code replaces; the active box and caret only with focus; the last box once full; red and `aria-invalid` when refused; the wave in 100ms steps while checking, read-only, no active box; one shake per new refusal; none under reduced motion). `sign-in-form.test.tsx` — the verify action is now mocked per test; new: the six boxes and the focus; "Checking…" with the spinner and the wave while the check is pending; a refused code shows red boxes, the message and one shake, keeps the digits, and editing clears it (6/6). `sign-up-form.test.tsx` — the refusal turns the boxes red and editing clears it (4/4). Web unit tests **1352/1352** (156 files); `tsc`, eslint and prettier clean. `e2e/dashboard.spec.ts` "asking for a code reveals nothing…" now also checks the six equal boxes in one row on the email field's edges, no sideways scroll, typing fills them, and a wrong code is refused in red with the digits kept: **102 passed, 6 skipped** (by design) on all four projects. The dev site could not be used for the code step after three test requests: its own limit (three codes per client per 15 minutes) refused further ones — the limit working. The isolated copy was reinstalled (its packages had been removed by the system's temp-folder clean-up) with `--no-frozen-lockfile`, because of §9 row 68.

## 2026-12-08 — "More stories" in the site's section heading (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The "More stories" band at the foot of a story (`app/(public)/stories/[slug]/page.tsx`) is headed by `SectionHeading`, as "Campaigns supporting this program": the section title (Poppins 600, the title ink, `text-section` — 18px on a phone to 26px at 1440px — with the marigold stroke under "stories"), its line under it at the section-lead size, and "View all stories" in the section heading's link style at the right (under the line on a phone). It replaces a hand-made heading at 400 (24/30px) and its own link. The line's words and the link's target are unchanged | Owner, 2026-12-08: "for this header More stories in stories detail page use that header design" | `AGENTS.md` §11 item 63 updated. Checked on the dev site at 320, 390, 768 and 1440px (and 1440 dark): 600, stroked, the title ink; no sideways scroll |

Tests: `app/(public)/stories/[slug]/__tests__/page.test.tsx` — new "heads 'More stories' with the site's section heading": 4/4; `tsc`, eslint and prettier clean. No end-to-end test refers to the band.

## 2026-12-08 — The blog article's header as the story page's: the photo first, the title centred under it (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/blog/<slug>` (`components/blog/article-view.tsx`, also `/dev/article`) opens with the photograph (`DetailPhoto`, no margin of its own: 24px under the site header, 32px from 1024px). The title follows it, **centred**: `SectionTitle` (Poppins 600, title ink, the marigold stroke under the last word) at `text-h2`, 24px on a phone to 30px, 32/40px under the photo, at most 48rem wide; still the page's one h1 (`DetailTitle` is no longer used here). Then the card, 32px under the title (40px from 768px), unchanged: the date capsule, the summary, the body and the share bar. **No hairline** between title and card (the story and event pages draw one before their content; here the card's edge is the line) and no facts row. A post without a photograph opens with its title, with no gap kept for the photo | Owner, 2026-12-08: "do it with blog detail page now", after the story and event pages | **The fourth exception to `AGENTS.md` §11 item 63** — only the campaign page keeps its title above the photo; item 63 and `apps/web/DESIGN.md` updated. Checked on the dev site, all five posts at 320px (one has no photograph) and the school-kit post at 390, 768, 1024 and 1440px (and 1440 dark): one h1, centred to the pixel, 24 / 24.7 / 28.5 / 30 / 30px at 600; the longest titles in four lines at 320px; no sideways scroll |

Tests: `article-view.test.tsx` — "with nothing above it" becomes "with only the photograph above it"; the header test now expects the figure first (its frame `mt-0`), then the h1 centred (`text-h2`, `text-center`, `max-w-[48rem]`, stroked); new "opens with its title when the post has no photograph": blog tests 32/32; `e2e/blog-article.spec.ts` — the layout check expects the title centred on the page (centred text, at most 768px wide, above the card) and the photograph centred, wider than the text, above the title. `tsc`, eslint and prettier clean. Playwright, isolated copy, `blog-article.spec.ts` + `journeys.spec.ts` (blog, site-wide quality, accessibility, print, share) × 4 projects: **116 passed, 47 skipped (by design: widths set once, on desktop), 13 failed** — **all of `blog-article.spec.ts` passes**, the layout check at 320/390/768/1024/1440 for both the seeded post (no photograph) and the sample article included. Of the 13: 8 are the known axe `color-contrast` on the orange Donate / "Support this work" buttons (`/campaigns/school-kits-jharkhand`, `/stories/sunita-finished-school`), 1 the known "homepage has no horizontal scroll" on mobile-xs (§9 row 71), and 4 were "journey: homepage → blog" looking for the author's name on the page — **removed on 2026-12-07 by the owner; that day's change did not bring this test up to it** (a miss of 2026-12-07, not of this change). `e2e/journeys.spec.ts` updated: no author or "Written by" in the article, and the structured data's author is exactly "End-to-end Staff" (a real person, never "Admin"); **re-run 4/4 passed**.

## 2026-12-08 — The event page's header as the story page's: the photo first, the name centred under it (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/events/<slug>` (`components/events/event-registration-hero.tsx`) opens with the photograph (`DetailPhoto`, no margin of its own; the section's top padding now 24px, 32px from 1024px, as the story page — the title had been 24/32/40px down). The event's name follows it, **centred**: `SectionTitle` (Poppins 600, title ink, the marigold stroke under the last word) at `text-h2`, 24px on a phone to 30px, 32/40px under the photo, at most 48rem wide; still the page's h1 (`#event-title`; `DetailTitle` is no longer used here). Then the date, time and place **centred**: below 640px one centred block (`w-fit`, one fact under another, the icons in line — centred rows of their own zigzagged at 320px), from 640px one centred row (the shared row's corners overridden up to 767px); from 1280px the last fact drops its padding so the row is exactly centred. Then a hairline across the page (`data-event-rule`, `aria-hidden`), and "About this event", the registration and the side card as before | Owner, 2026-12-08: "now the event page event name in event detail page should be same design like stories detail page" | **The third exception to `AGENTS.md` §11 item 63**, after the programme and story pages; item 63 and `apps/web/DESIGN.md` updated. Checked on the dev site, all four events at 320px and Champaran Mahosutsav at 390, 640, 700, 767, 768, 1024 and 1440px (and 1440 dark): one h1, centred, 24 / 24.7 / 28.5 / 30 / 30px at 600; the facts' block or row centred to the pixel, the icons in one line on a phone; no sideways scroll |

Tests: new `components/events/__tests__/event-registration-hero.test.tsx` (2) — the photograph first with no margin, the name after it as the h1 `#event-title`, centred and stroked, the section 24/32px down; the three facts centred (a block on a phone, a row from 640px, never the corners); the hairline. It caught the 640–767px corners before they shipped. Event component tests 44/44; `tsc`, eslint and prettier clean. Playwright, isolated copy, `events.spec.ts` + `journeys.spec.ts -g "event|site-wide quality"` × 4 projects: **79 passed, 5 failed**. Four were "journey: homepage → events" looking for "DATE" and "LOCATION" labels that **the 2026-12-06 event header had already removed** (a miss of that day's change, not of this one: the test was not brought up to it) — **`e2e/journeys.spec.ts` updated** to the page as it is: the h1, then the facts row with three items, the date and the seeded city "Pune, Maharashtra"; **re-run 4/4 passed**. The fifth is the known "homepage has no horizontal scroll" on mobile-xs (`DEVELOPMENT_STATUS.md` §9 row 71). "every page has exactly one h1", "events has no horizontal scroll" and the whole of `events.spec.ts` pass on every project.

## 2026-12-08 — The story's chapter titles semibold (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The story page's four chapter titles — "The challenge", "What we did", "The journey", "The outcome" (`app/(public)/stories/[slug]/page.tsx`) — go from 400 to **600** (`font-semibold`), the weight of the programme page's "The challenge" and "Our approach" since 2026-12-07. Size unchanged: 20px, 24px from 640px | Owner, 2026-12-08: "The challenge, What we did, The journey, The outcome should be little bolder these text like pregramm detal page headers text" | `AGENTS.md` §11 item 63 updated. Checked on the dev site at 390 and 1440px: all four at 600 (20px / 24px), no sideways scroll |

Tests: `app/(public)/stories/[slug]/__tests__/page.test.tsx` — new "sets the chapter titles semibold, as the programme page's": 3/3; `tsc`, eslint and prettier clean.

## 2026-12-08 — No reading time on a story (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The story page's "N min read · Reading time" fact is removed with the `readingMinutes` estimate that made it (`app/(public)/stories/[slug]/page.tsx`); the facts under the title are the place and the "Published" date. On a phone they are 20px apart (32px from 640px), so the longest pair, "Bastar, Chhattisgarh" and "26 October 2026", shares one centred row at 320px | Owner, 2026-12-08: "remove this 5 min read Reading time" | `AGENTS.md` §11 item 63 and `apps/web/DESIGN.md` updated. The blog's own reading time (`lib/blog/reading-time.ts`, used by the blog cards and the admin editor) is untouched. Checked on the dev site, all four stories at 320, 390, 768 and 1440px: two facts, one row, centred to the pixel, no "min read" anywhere on the page, no sideways scroll |

Tests: `app/(public)/stories/[slug]/__tests__/page.test.tsx` — the facts are the place and the date only, no "min read" or "Reading time" on the page, 20px apart on a phone: 2/2; `tsc`, eslint and prettier clean.

## 2026-12-08 — The story page's header as the programme page's: the photo first, the title centred under it (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/stories/<slug>` (`app/(public)/stories/[slug]/page.tsx`) opens with the photograph (`DetailPhoto`, no margin of its own: 24px under the site header, 32px from 1024px). The title follows it, **centred**, as the programme name is: `SectionTitle` (Poppins 600, title ink, the marigold stroke under the last word) at `text-h2` — 24px on a phone, 30px from 1024px — 32/40px under the photo, at most 48rem wide; it is still the page's h1 (`DetailTitle` is no longer used here). Then the facts (place, "Published" date, reading time), **centred at every width** — on a phone in two centred rows, where the campaign page's corners had left "5 min read" alone at the left under a centred title; from 1280px the last fact drops its padding so the row is exactly centred. Then a hairline across the page (`data-story-rule`, `aria-hidden`), and the story 40/48px under it (was 48/56px under the facts). `loading.tsx` follows the new shape | Owner, 2026-12-08: "same header pacement i want in stories detail page", after the programme page's of 2026-12-07; asked whether to put the story in a card as well, chose "Under photo, no card" | **The second exception to `AGENTS.md` §11 item 63**, after the programme page; item 63 and `apps/web/DESIGN.md` updated. The chapters, the related campaign box, the gallery and "More stories" are unchanged. Checked on the dev site at 320, 390, 768, 1024 and 1440px (and 1440 dark): one h1, centred, 24 / 24.7 / 28.5 / 30 / 30px at 600; the facts' rows centred to the pixel; all four stories' titles in two lines at 320px; no sideways scroll |

Tests: new `app/(public)/stories/[slug]/__tests__/page.test.tsx` (2) — the photograph first with no margin, the title after it as the one h1, centred, stroked; the facts centred (not in the corners) with place, date and reading time; the hairline, then the chapters. Web unit tests **1335/1335** (154 files); `tsc`, eslint and prettier clean. Playwright, isolated copy, `journeys.spec.ts -g "site-wide quality|stor"` × 4 projects: **55 passed, 5 failed** — "story detail has no horizontal scroll", "every page has exactly one h1", "every page has a unique title and a canonical URL" and the stories journey pass on every project. The failures are known: `/stories/sunita-finished-school`'s axe audit on all four projects, one `color-contrast` node each — the orange "Support this work" button, white on `#EB6A1F` at 3.17:1 (the owner's accepted Donate-orange exception; confirmed on the dev site: no other violation), and "homepage has no horizontal scroll" on mobile-xs (`DEVELOPMENT_STATUS.md` §9 row 71). The copy first failed to build: its packages' `dist` folders were empty while stale `*.tsbuildinfo` files kept `tsc` from writing them again; deleting those files in the copy (never the repository) fixed it.

## 2026-12-07 — The programme card's three titles a step bolder (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| In the programme page's About card (`components/programs/program-about-section.tsx`): "About this program" 400 → **500** (`font-medium`, 24px), "The challenge" and "Our approach" 500 → **600** (`font-semibold`, 20px). Sizes unchanged | Owner, 2026-12-07, with a screenshot of the card: "the titles About this program, The challenge, Our approach should be little bolder the programme detailas page" | One step each, within the site's Poppins 400/500/600. The programme's name above them (600, the marigold stroke, centred; 24.7px at 390px, 30px at 1440px) keeps the lead. `AGENTS.md` §11 item 38 updated. Checked on the dev site (`/programs/disaster-relief`) at 390 and 1440px: the weights as above, Poppins 500 and 600 loaded, no sideways scroll |

Tests: `program-detail.test.tsx` — the card test now checks the three titles' size and weight: programme tests 40/40; `tsc`, eslint and prettier clean.

## 2026-12-07 — The programme page without its title above the photo; the card's name is the h1 (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `ProgramDetailHero` draws the photograph alone: the h1 above it (`DetailTitle`) is removed, and the photo takes its place with no margin of its own (`mt-0`), 24px under the site header (32px from 1024px). The name at the top of the About card (`program-about-section.tsx`) becomes the page's **h1** (`#program-title`, was a `<p>`). The card is now always drawn — with the name alone when the record has no description, challenge or approach (it used to be left out) — so the page always has its one h1. `SectionTitle`'s note on `as="p"` back to its original | Owner, 2026-12-07, with a screenshot of "Healthcare" over its photo: "remove the name from the top of the that image" — the same day they had chosen to keep it there as well as in the card | **The programme page becomes the one exception to `AGENTS.md` §11 item 63** (every detail page opening with its title above the photo); items 38 and 63 updated. Checked on the dev site at 320, 390, 768, 1024 and 1440px: one h1, "Healthcare", in the card; the photo 24 / 32px under the header; no sideways scroll |

Tests: `program-detail.test.tsx` — the header tests rewritten for the photograph alone (no heading, no text, no link or button, no top margin); the card test now expects the name as the h1 before "About this program", "The challenge" and "Our approach"; "is left out altogether when the record has none of the three" becomes "keeps the name, the page's h1, when the record has none of the three": programme and section tests 67/67; `tsc`, eslint and prettier clean. Playwright, isolated copy, `journeys.spec.ts -g "program detail page|site-wide quality|programs listing"` × 4 projects: **59 passed, 9 failed** — "homepage → programs" (the h1 "Education", "About this program"), "every page has exactly one h1" and "program detail has no horizontal scroll" pass on every project. The 9 failures are not on the programme page: 8 are the recorded stale "All categories" tests on /programs (the listing has no such button), and 1 is **"homepage has no horizontal scroll" on mobile-xs (320px)** — failing 3 of 3 on a re-run, not on the known list, not reproduced on the dev site (`sailent_dev`, which shows the hero; the E2E database shows the featured campaigns rail first). Not investigated; recorded in `DEVELOPMENT_STATUS.md` §9.

## 2026-12-07 — The programme's name at the top of its About card (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The programme page's About card (`components/programs/program-about-section.tsx`) opens with the programme's name, centred: the site's section title (`SectionTitle`, Poppins 600, title ink, the marigold stroke under the last word) at `text-h2` — 24px on a phone to 30px from 1024px, so it leads "About this program" (24px at 400) at every width — then a hairline across the card, then "About this program", "The challenge" and "Our approach" as before. The name is a `<p>`, not a heading, since the page's h1 is already the name. The page title above the photo stays. `SectionTitle`'s note on `as="p"` now allows this use | Owner, 2026-12-07, with a screenshot of the card: "i want that program name in that card center top with proper good design"; asked whether to move the title or keep both, chose "Keep both" | `AGENTS.md` §11 item 38 updated. Checked on the dev site at 320, 390, 768, 1024 and 1440px, light and dark: the name centred to the pixel, the longest name ("Women Empowerment") in two centred lines at 320px inside the card, no sideways scroll on any of the six programmes |

Tests: `program-detail.test.tsx` — new "opens the card with the programme name, centred, above a hairline" (the name first, centred, stroked, a paragraph; the headings still "About this program", "The challenge", "Our approach"; the hairline before the parts): programme and section tests 67/67; `tsc`, eslint and prettier clean. `e2e/journeys.spec.ts` still finds the "About this program" heading; the end-to-end suite was not re-run.

## 2026-12-07 — The programme page without "Explore campaigns" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The outline "Explore campaigns ↓" button under the programme's photograph (`components/programs/program-detail-hero.tsx`) is removed, with the header's `hasCampaigns` prop (`app/(public)/programs/[slug]/page.tsx` no longer passes it). The header is now the title and the photograph only; the campaigns section below keeps its `#campaigns` anchor | Owner, 2026-12-07, with a screenshot of the button: "remove this button from the programm detail page" | `AGENTS.md` §11 items 38 and 63 updated. Checked on the dev site (`/programs/education`): no link or button in the header at 390 and 1440px, "About this program" 32px / 48px under the photo, no sideways scroll |

Tests: `program-detail.test.tsx` — the header test now expects no "Explore campaigns" and no link or button at all; the no-campaigns case no longer passes `hasCampaigns`: programme component tests 39/39; `tsc`, eslint and prettier clean. No end-to-end test referred to the button; the end-to-end suite was not re-run.

## 2026-12-07 — The blog article on the site's own background: no glow (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The blog article's violet-and-blue glow at the top of the page (`article-glow`: an `aria-hidden` element in `article-view.tsx` and its utility in `styles/globals.css`) is removed; the page shows the site's own ground, `--background`, as every other page. The frosted card (`article-glass`) stays | Owner, 2026-12-07, after asking "blog detail page background color is diffrent than other page am i right?": "it should be this color #F9F9FC on the blog detail page background" | Ends item 32's colour-wash exception (the card's shadow remains its one exception). Sampled beside the title at 1280px: the blog article, a story and an event page all draw `#F9F9FC` in light and `#0D0C13` in dark — the site's token is `oklch(0.984 0.004 290)`, which the browser draws as `#F9F9FC` |

Tests: `article-view.test.tsx` — "puts one glow behind the card" rewritten to "draws no glow: the page is on its own ground, as every other page"; `e2e/blog-article.spec.ts` — the layout check expects no glow (the print check already expected none): 41 passed, 47 skipped (isolated copy); blog unit tests 31/31; `tsc`, eslint and prettier clean.

## 2026-12-07 — The blog article card 20% wider (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The article card goes from at most 762px (`max-w-[47.625rem]`) to **914px** (`max-w-[57.125rem]`), so its text column from 680px to **832px** from 1024px; the admin blog form (`blog-form.tsx`) and the `/dev/article?view=editor` preview go from 46.625rem to **56.125rem**, so the editor still breaks lines exactly where readers' do. Below 1024px the card takes the page's width as before | Owner, 2026-12-07, with a screenshot of the card: "make the blog content card 20 percent increases width" | Replaces the 680px measure of `AGENTS.md` §11 item 32. At 18px a line now holds about 90 characters (about 75 before). Checked on the dev site: 914 / 832px at 1024, 1280 and 1440px; 720px and 358px cards at 768 and 390px, unchanged; no sideways scroll |

Tests: `article-view.test.tsx` (the frame's `max-w-[57.125rem]`); `e2e/blog-article.spec.ts` — 832px of text and a 914px card from 1024px, and the editor's text 832px like the page's — with `admin-blog-editor.spec.ts`: 50 passed, 50 skipped (isolated copy); blog unit tests 37/37; `tsc`, eslint and prettier clean.

## 2026-12-07 — Blog posts written in the reference's structure; article headings semibold (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| **Content (local `sailent_dev` only):** the four short posts — the Mahashivratri cows post, the Republic Day post, the 2026 resolutions post and "Stories of Hope" — rewritten from one heading and a paragraph or two into the reference's structure: an opening with the key words in bold, short one-idea lines, section headings (`#`, rendered as h2 at 24px), one smaller "why" heading (`##`, h3 at 20px), a bulleted and a numbered list, and a closing line linking to the campaigns (`/campaigns`, or the post's programme). Every fact is one the post already stated (the 300+ cows, the shelter's care, Haryana, the districts' nutrition/healthcare/education work, rural schools in Jharkhand, transport, kits and tutoring); nothing new is claimed (`AGENTS.md` §12), and the reference's own story was not copied. Titles and summaries unchanged, and each opening line written not to repeat its summary (the card shows the summary first); "How a school kit keeps a child in class all year" was already in this form | Owner, 2026-12-07, with a screenshot of another site's article: "write the blogs content like this type you can see the content design where should be bold where should be small" | The posts are not in the seed or any file — they exist only in the local database (ids `a1111111-…` to `a4444444-…`). Old content backed up in the session scratchpad (`backups/blog-content-before-rewrite-*.csv`); the final text of the four is `blog-posts-rewritten.md` there, ready to enter through Admin → Blog wherever these posts exist. **Production not touched**; posts there are edited through Admin → Blog |
| **Design:** an article's headings are semibold (`ARTICLE_PROSE`, shared with the admin editor) | At 500 since item 54 (2026-12-04), a 20px heading over 18px text barely read as a heading; the reference's headings are bold, as the site's section titles have been since 2026-12-06 (item 60) | Every article and the admin editor; sizes unchanged (24 / 20 / 18px) |

Tests: `article-prose.test.ts` — new "sets the author's headings semibold, above the 18px text"; blog, markdown and editor tests 108/108 (+1); prettier and eslint clean.

## 2026-12-07 — The blog article's date as a capsule in the card (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The date leaves the facts row under the photograph (which is gone) and opens the article card as a capsule (`[data-article-date]` in `article-view.tsx`): a rounded pill with the share bar's hairline and sunken ground, a violet calendar disc, "Published", a hairline divider and the date in ink (`<time datetime>`), on one line — 12px text and tighter spacing under 360px so it fits a 320px phone's card. No capsule for a post with no publication date | Owner, 2026-12-07, with a screenshot of the card: "add these info - 29 November 2026 Published in this card with capsule design and it look good and design also" | `DetailFact`/`DetailFacts` are no longer used by the article. Checked on the dev site at 320, 390 and 1280px, light and dark: one line, 38px tall, no sideways scroll |

Tests: `article-view.test.tsx` — "puts the date in a capsule at the top of the card — no author, no reading time", "shows no date capsule for a post with no publication date", and the card-structure test now expects no facts row and the capsule before the summary; `e2e/blog-article.spec.ts` — the layout check measures the capsule (on the text's left edge, above the body, no wider than the text) and the facts test checks the capsule (first in the card, round, one line, `Published <date>`, no author or reading time): 41 passed, 47 skipped (isolated copy); blog unit tests 31/31; `tsc`, eslint and prettier clean.

## 2026-12-07 — The blog article shows its date only: no author, no reading time (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The facts row under a blog article's photograph (`article-view.tsx`) keeps "Published" and the date; "Written by" with the author's name and "N min read · Reading time" are removed. A post with no publication date shows no facts row | Owner, 2026-12-07: "dont want this Development Admin Written by and 1 min read Reading time in blog details page" | The article's structured data for search engines (`blogPostingSchema`) still names the author, hidden from view. The blog listing's cards are unchanged. `lib/blog/reading-time` stays (the admin editor uses it) |

Tests: `article-view.test.tsx` — "gives the author, the date and the reading time as the facts…" rewritten to "gives the date as the one fact under the photograph — no author, no reading time", plus "shows no facts row for a post with no publication date"; `e2e/blog-article.spec.ts` — the facts test now expects the date alone and no "Written by", "Reading time" or "min read" in the header: 41 passed, 47 skipped (isolated copy); blog unit tests 31/31; `tsc`, eslint and prettier clean. Checked on the dev site: no "Written by", "min read" or "Reading time" on `/blog/stories-of-hope-education-creating-brighter-futures`.

## 2026-12-07 — No image captions on the public website (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The blog article no longer shows the featured photograph's caption (`article-view.tsx`), and `MediaFigure` (`media-frame.tsx`; a story page's gallery) no longer shows a caption under a photograph. Those were the only two public places an image caption appeared: a campaign's and an event's gallery carry captions in their data but never showed them, and the `figcaption`s in article and campaign bodies are quote attributions ("— Name"), not image captions | Owner, 2026-12-07, after asking where "A student at an outdoor class near Ranchi." came from (the photo's caption in the media library): "it should be not show in public website of the image caption" | The media library's Caption box and the featured-image picker's "Caption (optional)" stay, and stored captions are kept; the API still returns `featuredImageCaption`, unused. Checked on the dev site: neither post using that photo shows the line |

Tests: `article-view.test.tsx` — "shows the library caption under the photograph only when there is one" rewritten to the new rule, "shows no caption under the photograph, even when the library holds one"; new `media-figure.test.tsx`; blog, media and story tests 37/37; `tsc`, eslint and prettier clean.

## 2026-12-07 — The event card's share icons as the real logos (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The event side card's Facebook and WhatsApp buttons (`event-summary-card.tsx`) draw the site's own logo marks (`FacebookGlyph`, `WhatsAppLogo` in `social-icons.tsx`, as on the campaign card and the blog's share bar), white on the networks' colours — Facebook's current blue `#0866FF` (was `#1877F2`), WhatsApp's `#25D366`. They were hand-drawn here: Facebook's circled "f" inside the blue circle, and WhatsApp's handset without its speech bubble, both at 14px | Owner, 2026-12-07, with a screenshot of the two: "fix these icons from event detail page its not looking real one" | Same size (32px circles), links and labels; the copy-link button unchanged. Checked on the dev site at 390 (light and dark) and 1280px |

Tests: events unit tests 42/42; `tsc`, eslint and prettier clean.

## 2026-12-07 — The event form's terms and privacy links: same window, no underline (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| On the event registration form, "I agree to the Terms of use and Privacy policy of Sailent Foundation." — both links lose `target="_blank"` and the underline; they are violet and semibold like the checkout's (`CONSENT_LINK` in `event-registration-flow.tsx`) | Owner, 2026-12-07, with a screenshot of the line: "make sure it should be same windo and also remove the under line" | Following a link leaves the form: checked on the dev site, a name typed before clicking "Terms of use" is empty after Back. The checkout dialog's links (`donation-checkout.tsx`) still open in a new tab, so a donation in progress is not lost |

Tests: `event-registration-ready.test.tsx` — new "open the terms and the privacy policy in the same window, not underlined"; events unit tests 42/42; `tsc`, eslint and prettier clean. Checked on the dev site at 390px: no `target`, `text-decoration: none`, "Terms of use" opens `/terms` in the same tab.

## 2026-12-07 — No "What it means" on stories (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| **Website:** the story page's quote card ("What it means" in italics, "— Sailent Foundation", the blue leaves) is removed from the side column (`app/(public)/stories/[slug]/page.tsx`; its `BlueLeaves` and `siteConfig` imports with it). The reading time and the meta description / structured-data line count the four sections the page shows (challenge, what we did, journey, outcome), no longer `impact` | Owner, 2026-12-07, with a screenshot of the card: "remove this"; asked whether the admin box should go too, chose "Card and admin box" | The side column holds the related campaign (or "Support this program") only |
| **Admin:** the story form has no "What it means" box; `storyFields` sends no `impact`, so a save leaves a stored one as it was (never wiped) | The same | `success_stories.impact` stays, unused; the API still accepts and stores the field |
| **API:** `publishBlockers` no longer counts `impact` as the story — a story with only "What it means" is refused publication (field `challenge`), as a summary-only one has been since 2026-12-06 | Otherwise such a story would publish as an empty page | `stories.service.ts` |
| **A missed test from 2026-12-06:** `e2e/admin-stories.spec.ts` still filled the story form's Summary box, removed that day, so four of its tests timed out. They now fill "The challenge" (the story, which is what makes a draft publishable since then) and the first asserts that neither the Summary nor the "What it means" box is there | Found running that spec for this change | — |

Tests: API `stories.spec.ts` 36/36 — new "refuses to publish a story that has only \"What it means\"" and "keeps a stored \"What it means\" when a save does not send one"; web `story-fields.test.ts` — no `impact` sent from a new story, an edit, or an old tab that still posts it; web unit 1328/1328 (152 files); `e2e/admin-stories.spec.ts` (isolated copy): the five tests from "creates a draft…" on 5/5 on desktop (one project by design). **Its first test, "opens the stories list", fails and is NOT caused by this change:** it expects the admin heading "Success stories" and a "Draft a story" link, while the page (committed in `8996520`, visual polish Phase 4B–C) says "Impact stories" and "Draft story" — and its own breadcrumb still says "Success stories". Already a known issue (`DEVELOPMENT_STATUS.md` §9 row 38); left as it is. Verified on the dev site: `/stories/sunita-finished-school` ("A New Beginning for Meera") shows no quote at 390 and 1280px. `tsc` (web, api), eslint and prettier clean.

## 2026-12-07 — "Account active" kept inside its card on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The signed-in box on an event's registration form ("Signed in as …", the email, "Account active"; `event-registration-flow.tsx`) is a three-column grid whose text column can shrink (`minmax(0,1fr)`), so the pill stays inside the card. **On a phone the pill stays at the right of the name's row**, a little more compact (11px, the icon box 32px); the name wraps there if it must, and the email takes its own line under both, never cut. Only where the card is under 15rem inside (a 320px phone, `@container`) does the pill drop under the text. From 640px it is the one row it always was | Owner, 2026-12-07, with a screenshot of the pill past the card's edge: "in mobile view its out of the cards fix it". The name-and-email group could not shrink, so the pill ran out of the card at every phone width (by 90px at 390px). A first fix that put the pill under the text on every phone was turned down the same day: "last design was good but only issue was the text Account active capsule over the card you should do in that card only in mobile view" | A phone card is 274px inside at 390px; the name line (~200px), the pill (~100–120px) and the icon cannot share one line at full length, hence the wrap. Checked in the isolated copy as the signed-in E2E donor, and with a long name and email swapped in, at 320, 360, 390, 430, 640, 768 and 1280px: the pill inside the card (beside the name from 360px), the email never cut, no sideways scroll |

Tests: events unit tests 41/41; `tsc`, eslint and prettier clean. The checks above were a throwaway spec in the isolated copy, not added to the suite: the signed-in donor tests share the API's 100-requests-a-minute budget (`dashboard.spec.ts`), and another signed-in page visit per project risks it.

## 2026-12-07 — "Need help?" and "Share this event" in one row on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| In the event side card (`event-summary-card.tsx`; the event page and the registration page), below 640px: "Need help?" and "Share this event" side by side, the email under them across the card, the phone number with the Facebook / WhatsApp / copy-link buttons at the right. A grid on a phone with the two blocks' wrappers as `display: contents`, so the DOM — reading and tab order — is unchanged; from 640px the two-column layout is as before | Owner, 2026-12-07, with a screenshot of the two stacked: "in mobile view this should be in same row" | The email (183px) and the three buttons (112px) do not fit one row of a 360–390px phone, so the buttons pair with the phone number; checked at 320, 360, 390 and 430px: headings in one row, email not truncated, no sideways scroll. `AGENTS.md` §11 item 63 |

Tests: `event-detail.test.tsx` — new "keeps help before sharing in reading and tab order, however it is laid out"; web unit 1325/1325 (152 files); `tsc`, eslint and prettier clean. No browser test: the E2E database has no organisation email or phone, so the card shows no "Need help?" there.

## 2026-12-07 — No "Share this campaign" on the thank-you page (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The donation thank-you page's "Share this campaign" button is removed from the Payment summary (`donation-success.tsx`: the `ShareCampaign` component, its native share / copy-link code and the `Share2` icon); the summary ends with "Download receipt (PDF)" and the Razorpay line | Owner, 2026-12-07, with a screenshot of the button: "remove this button" | Supersedes that part of `AGENTS.md` §11 item 15. The round WhatsApp / Facebook / Instagram share buttons on a campaign's donation card (`campaign-share.tsx`) are unchanged |

Tests: `donation-success.test.tsx` — the two tests of the button's sharing (native share; copying the link) went with it, replaced by "offers no way to share the campaign"; the donation components' unit tests 96/96; `tsc`, eslint and prettier clean.

## 2026-12-07 — The thank-you page runs across on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| **The header:** on a phone the tick and the "Payment successful" pill share the top row, and "Thank you, …!" with its sentence takes the card's whole width under them | The pill sat beside the thanks and squeezed it to a word or two a line (owner, 2026-12-07, with screenshots: "all the detail are in potrait i want it in landsacpe mode or something like square type in mobile view") | `donation-success.tsx`, below 640px only |
| **The amount and the date side by side**, the date on two lines at the right; the amount in words under both. A large amount on a narrow phone (₹1,00,000 and up at 360px) puts the date on its own line, still at the right | The same | — |
| **The details in two columns** in each group (Status · Payment method, Donation reference · Receipt number, Donor name · Received by, the registration numbers in pairs); the campaign and the donation type across both. A group under 17.5rem (a 320px phone) keeps one column; on a phone the reference numbers drop their extra letter-spacing so a 16-character 80G number fits a column at 360px. The card's side padding is 20px on a phone (was 24px) | The same | The receipt card at 390px is 1,008px tall instead of 1,547px |

Unchanged from 640px: the tablet and laptop layouts are pixel-identical before and after at 768, 1024 and 1280px, so the laptop fit of `AGENTS.md` §11 item 15 is untouched. Tests: `e2e/payment-outcomes.spec.ts` — new "on a phone the thank-you page runs across, and keeps one column at 320px"; the file 40/40 across desktop, tablet, mobile and mobile-xs (isolated copy); `src/components/donations` unit tests 97/97; `tsc` and eslint clean.

## 2026-12-06 — No cancelling one's own event registration (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| **Website:** the "Cancel my registration" button (and its "Yes, cancel my place" step) is removed from the event page's registration area (`event-registration-flow.tsx`), the registration panel (`event-registration-panel.tsx`, with its "cancelling frees your place" line) and Dashboard → Your events; the component `cancel-registration-button.tsx` and the donor action `cancelEventRegistration` are deleted. The lines that promised it: "Your place is free, and you can cancel it at any time" → "Your place is free."; for a full event "Places may/sometimes open … if someone cancels" → "Every place has been taken." | Owner, 2026-12-06, with a screenshot of the button: "user cannot cancel the registration so kinldy remove the button and the rights from the public website" | /events/&lt;slug&gt;, /events/&lt;slug&gt;/register, /dashboard/events; `AGENTS.md` §11 item 64 (new) |
| **API: the right itself is gone** — no `DELETE /events/:id/registration` (route, `cancelMine`, `cancelRegistrationSchema` removed); a donor calling it gets 404 and keeps the place. A registration ends only when staff cancel the event. Rows cancelled before stay as they are: labelled "You cancelled", refused at the gate, free to register again | "And the rights" | `apps/api/src/modules/events/*` |

Tests: API `events.spec.ts` — new "gives a donor no way to cancel their registration" (404, the seat kept, the registration not cancelled); the four tests of the cancel route's own behaviour (a freed seat reopening a full event, not reopening one closed by hand, refused after attendance, the race with the gate) removed with it; re-registering after a cancellation and the gate refusing a cancelled pass kept, the cancelled row now written directly (`markCancelled`, as the route wrote it); **64/64**. Web: the dashboard browser test now checks there is no cancel on the dashboard or the event page; unit **1325/1325**; E2E `dashboard` + `events` (isolated copy, fresh web + API build) **126 passed**, 6 skipped. tsc (web, api), eslint, Prettier clean. `docs/api-architecture.md` and `docs/phase-9.md` note the change.

## 2026-12-06 — The event page, fixed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| **"About this event"**: the event's description — required in the admin form, never shown on the page — now opens the left column above registration (`SectionHeading`, paragraphs at the section-lead size); left out when empty and in print | With the summary gone the page carried no words about the event at all; the left column was one small box beside a tall card | `/events/<slug>` |
| **The side card is compact on the event page** (`EventSummaryCard compact`): no photo, title, date, time or place — the header above shows all five — so it holds the fee, the activities, help and sharing; its status shows only while registration is open ("N places left"), as the registration column states closed, full or past itself (it said "Registration closed" twice). The registration page keeps the full card | It repeated the header: the photo and the title twice, the facts twice | `/events/<slug>` |
| **An event over two or more days** reads as its range — "29–30 Nov 2026" with "Sun – Mon" under it, the time "10:00 am – 8:00 pm" with "Start – end" — in the header and the side card alike (new `eventWhen` in `events-query.ts`); a one-day event keeps its date, weekday, times and length ("4 hours") | Champaran Mahosutsav (29 Nov 10:00 – 30 Nov 20:00) read "10:00 am – 8:00 pm" over "34 hours" | `/events/<slug>`, `/events/<slug>/register` |

Owner, 2026-12-06: "kindly fix the event details page". Tests: new `event-detail.test.tsx` (6: one-day and two-day `eventWhen`, no end; the full card and the compact card; no repeated "closed"). Checked a one-day and a two-day event at 390 and 1440: one title, one photo, the range for the two-day one, "About this event", no sideways scroll. Web **1325/1325**; tsc, eslint, Prettier clean; E2E `events.spec.ts` (isolated copy, fresh build) **24 passed**. `AGENTS.md` §11 item 63.

## 2026-12-06 — Six campaign cards per page on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/campaigns`: below 768px the grid shows **6 cards per page** — 6, then 12, 18… — and each "View More" adds six; from 768px it stays 8 per page. New `MOBILE_PAGE_SIZE` (`listing-query.ts`). The page still fetches `8 × page` (the server cannot see the screen) and hides the cards past `6 × page` on a phone (`max-md:hidden`), so none is ever skipped; "View More" shows on a phone whenever the page holds more than it shows there, even where a laptop has reached the end; the status line counts what each screen shows ("Showing 6 of 10" on a phone, "Showing 8 of 10" from 768px) | Owner, 2026-12-06: "in campaign mobile add only 6 camaign card ecept 8 in mobile view in every page it should 6" | /campaigns on a phone; `AGENTS.md` §11 item 1 |
| The homepage's "Discover causes that inspire you" grid already hid its 7th and 8th cards on a phone; it now uses the same constant, and its spoken count follows the screen too | The same | / |

Checked on the dev site at 390, 767, 768 and 1440 (`/campaigns`, `?status=all`, `?status=all&page=2`, the homepage): 6 visible with "View More" below 768px, 8 from 768px, page 2 all 10 at both, the count matching what shows. Web **1319/1319**; tsc, eslint, Prettier clean.

## 2026-12-06 — Detail photos inside the margins on a phone, as on a laptop (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `DetailPhoto` (`detail-header.tsx`): the photograph under every detail title sits inside the page's side margins with rounded corners at every width — 16px of space each side on a phone, 24px on a tablet, 40px on a laptop — instead of running edge to edge, square-cornered, below 768px | Owner, 2026-12-06, with a screenshot of the Bastar campaign photo on a phone: "in mobile view all the pages banner image design are not like desktop view the both side should free space desktop view like" | Campaign, programme, story, event and blog pages; reverses the campaign page's edge-to-edge phone photo of 2026-12-05 (`AGENTS.md` §11 items 22 and 63); DESIGN.md |

Measured on all five at 320, 390, 768 and 1440: the photo's edges on the page margins (16 / 16 / 24 / 40px), aligned with the title, rounded, no sideways scroll. The blog unit and browser tests now assert the margins (blog E2E 41 passed); web **1319/1319**; tsc, eslint, Prettier clean.

## 2026-12-06 — No tagline for programmes (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `program-detail-hero.tsx`: no line under the photo — neither the tagline nor the short description that stood in when there was none; "Explore campaigns" follows the photo | Owner, 2026-12-06, of Education's line ("Helping children stay in school…"): "remove the tagline from the programm and also mak sure this input box removed from the admin oage also and seed file also" | Every programme page; `AGENTS.md` §11 items 38 and 63 |
| The seed writes no tagline for any of the seven programmes (`packages/database/src/seed/index.ts`); the column stays (stored taglines kept, unused). The programme card no longer falls back to the tagline when a programme has no short description; the /programs search (`programs-query.ts`) and the development search fixtures no longer read it | "And seed file also"; no page shows a tagline | /programs |
| Admin: **the programme form never had a tagline field** — the line came only from the seed — so there was no box to remove. Its "Short description" is a different field (the cards on /programs, link previews) and stays | "Make sure this input box removed from the admin page" | — |

Tests: the programme hero shows neither text; the card shows no tagline; search does not match on one. Checked all seven programme pages and /programs on the dev site: no tagline or short description under the photo, no tagline on a card. Web **1319/1319**; tsc (web, database), eslint, Prettier clean.

## 2026-12-06 — Every detail page opens with the campaign page's header (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| New `components/sections/detail-header.tsx`: `DetailTitle` (Poppins 600, title ink, `clamp(18px, 5.4cqi, 32px)`, lines filled, 1.25 / 1.1 from 1024px), `DetailPhoto` (the column's full width, edge to edge on a phone, 16px corners from 768px, 1000:567; `wide` = 2.2:1 from 1024px; `decorative` for the campaign's `alt=""`), `DetailFacts` / `DetailFact` (value over label, corners on a phone). The campaign page (`campaign-hero.tsx`) now builds its header from them (unchanged to the eye) | Owner, 2026-12-06: "just like campaign details page design like header fonts size and placement like use whole widht etc same should be in every detail page"; chose **programme, story, event and blog** pages and **"Remove them"** for the labels above the titles | `AGENTS.md` §11 item 63 (new; items 32 and 38 annotated); DESIGN.md "Detail page header" |
| **Programme page**: no "Program" badge; the title (was 34–48px at 400), the photo across the page (was beside the words from 1024px), then the programme's line and "Explore campaigns" | The same | `/programs/<slug>` |
| **Story page**: no category tag; the title (was 34–48px at 400); the photo right under it, edge to edge on a phone; place, "Published" date and reading time as facts under the photo (were a dotted line above it); the soft blurred shape behind the header removed. The chapter icons still follow the story's area | The same | `/stories/<slug>` |
| **Event page**: no "Home › Events" trail (it also broke the no-visible-breadcrumb rule), one-colour title (the second half was violet), the photo across the page (was framed beside the words with a glow and a "Sailent Event" pill), date / time / place as facts (was a bordered card); the grey band gone; the page, its registration area and the "more events" strip in the site's page container (were 1280px, 112px margins at 1440 against 40px elsewhere) | The same | `/events/<slug>` |
| **Blog post**: no category above the title; the title, the photo (with its caption) and the author / date / reading time as facts now sit above the glass card at the page's width; the card keeps the summary, the article and its end at 680px of text. The header stays inside `<article data-print="article">`, so printing is as before | The same | `/blog/<slug>` |

Measured on all five at 390, 768, 1024 and 1440: one title style (19.3px on a 390 phone, 32px from 768px except the campaign's narrower column at 1024; 600; #303030; filled lines), nothing above it, the photo edge to edge on a phone and the column's width above, the facts under it, no sideways scroll. Unit: the programme hero, campaign hero and article view tests follow the new header (no badge, semibold title, photo after it, facts list, the card holding the summary/body/end); web **1318/1318**; tsc, eslint, Prettier clean. E2E (isolated copy, fresh build, four projects): `blog-article.spec.ts` follows the new layout (the body and end share the 680px column; the title, the photo — edge to edge on a phone — and the facts span the page; the facts list; the card, then nothing, after the header) and, with `anchors.spec.ts`, **48 passed**. In the wider run (`events`, `journeys`, `anchors`, `campaign`, `blog-article`) every other failure is a known earlier one (the campaign page's donation card and axe checks, the journeys set); `anchors` "moving focus into the stuck site header" failed once under load and passes alone.

**A print fix found by the print test:** printing a blog post from dark mode set the ink back to the old violet-black (`--neutral-900`) while light mode printed #303030, and the title, whose ink is resolved at the page's root, would have printed in dark mode's pale grey. `--ink: #303030` is now the light theme's ink token (`--foreground: var(--ink)`), and the print rule for an article in dark mode sets `--foreground` and `--title-ink` to it. The print test now checks the title's ink too.

## 2026-12-06 — No summary for stories either, and none in site search (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Admin: the story form's **Summary** field is removed (`story-form.tsx`); the save sends no `excerpt` (an empty one would wipe a stored summary on every save) | Owner, 2026-12-06: "do this for stories now", after events lost theirs | Admin → Stories; `AGENTS.md` §11 item 62 |
| API: a story publishes on its story — at least one of the sections its page shows (challenge, what we did, journey, outcome, what it means) or the older single body (`publishBlockers`, field `challenge`); a summary alone no longer counts. Before, it needed a summary or the body — and the form has no body field, so every new story would have been unpublishable once the summary went. The `excerpt` column and the DTO stay | The page shows no summary, so a summary is nothing to read | `apps/api/src/modules/stories/stories.service.ts` |
| Website: no summary on the story cards (both kinds), the featured story, the homepage's stories, the story page under its title, or the campaign page's "Stories from the ground" card (its quotation and "— name" went with it); reading time counts the sections only; meta description and structured data are the first lines of the sections (`campaignStorySummary`), else "Read “<title>”, a story from Sailent Foundation." | "And also from the public website" | /stories, the homepage, every story page, every campaign's stories |
| **Site search** (`/search`, the API's `search.service.ts`): no line under a story or an event result, and no match on either's summary — a story is found by its title and place, an event by its title, venue and city. (Missed in the events change earlier the same day: search still showed and matched event summaries.) The development fixtures' search does the same | No page shows either summary | /search |

Tests: API — stories 34/34 (new: a summary alone does not publish, with `challenge` named; a story with no summary publishes on its story; the draft fixture now carries a section), the search and campaign summary file 10/10. Web — new `story-fields.test.ts` (no `excerpt` sent on create, update, or from an old tab: 3), the story card and featured story tests now assert no summary; **1318/1318**. Checked on /stories, the homepage, a campaign, a story page and /search ("meera", "camp") at 390 and 1280: no stored summary shown, the description from the story's own words, no sideways scroll. tsc (web, api), eslint, Prettier clean.

## 2026-12-06 — No summary for events, in the admin or on the website (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Admin: the event form's required **Summary** field is removed (`event-form.tsx`); the save (`eventBody` in `lib/admin/actions.ts`) sends no summary at all — an empty one would have wiped the stored value on every save; the edit page's "Add a summary" publish blocker is gone | Owner, 2026-12-06, with a screenshot of an admin Summary box: "remove the summary section from the events and also from the public website"; asked which (the screenshot was the story form's), chose **"Events only"** | Admin → Events; `AGENTS.md` §11 item 62 (new) |
| API: `assertPublishable` no longer requires a summary; the DTO still accepts one and the `events.summary` column stays (stored summaries kept, unused) | Without it, a new event could not be published | `apps/api/src/modules/events/events.service.ts` |
| Website: no summary on the event card, the listing card, the "next event" feature, the event page's and registration page's summary card; the registration hero's paragraph is gone, with its stand-in sentence ("Join us in making our community greener…", shown for any event whose summary was under 26 characters). The events search no longer matches on the summary. Meta description and structured data: the first lines of the event's description (`eventDescriptionLine`, `campaignStorySummary` over its paragraphs), else "Join <title>, an event by Sailent Foundation." | "And also from the public website" | /events, the homepage's events, every event page and registration page |

Tests: API — a new event with no summary is created and published (with the two neighbouring publication rules: 3 passed). Web — the event form has no Summary; an update sends no summary, nor one posted by an old tab; search does not match on the summary; **1315/1315**. Checked on /events, the homepage, and two event pages and their registration pages at 390 and 1280: no summary, no stand-in sentence, the description from the event's own text, no sideways scroll. tsc (web, api), eslint, Prettier clean — except a lint error already in the committed `apps/api/test/events.spec.ts` (line 65, `contentToken` unused), not from this change.

## 2026-12-06 — No programme badge on the campaign page (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-hero.tsx`: the programme pill above the campaign title ("Animal Welfare", "Healthcare"…) is removed; the title opens the page (24px under the header on a phone, 32px on a laptop). The status pill still shows above the title when a campaign is paused, completed or archived | Owner, 2026-12-06, with a screenshot of the "Animal Welfare" pill: "remove programm badge from the campaign details page" | Every campaign page; `AGENTS.md` §11 item 22 |

Tests: a campaign hero unit test (no programme name above the title for an active or a completed campaign; the title first; the status pill for a completed one). Checked at 390 and 1440. Campaign tests 81/81; tsc, eslint, Prettier clean.

## 2026-12-06 — The ink is #303030, on the website and in the admin (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `--foreground` (`packages/ui` tokens) is **#303030** in light mode (was `--neutral-900`, #181527, a violet-black): every text that used it — body text, every heading, card text, labels and fields — on the website and in the admin (which does not override it). `--title-ink` now follows it. `BRAND_COLOURS.text` mirrors it for the canvas event pass, Razorpay's theme and the crash page. Dark mode, the muted ink and the inverse bands (`--surface-inverse`) are unchanged | Owner, 2026-12-06, after the titles were set in #303030, of the colour they had used: "before the header and co header used that color in where where there should this color code #303030"; chose **"Website and admin"** over "Whole public site" and "Headings only" | All light-mode text; `AGENTS.md` §11 item 61 (new); DESIGN.md (`ink`) |

Checked: on /, /about, a campaign, /contact, /sign-in and the admin sign-in, body, h1, h2, label and field render #303030 in light mode, no element is left in #181527, and dark mode is as before. 12:1 on the page ground; 12.6:1 under white where it is a fill. Web **1311/1311**, ui **18/18**; tsc, Prettier clean.

## 2026-12-06 — Section titles and the campaign title in #303030 (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| New token `--title-ink` (`packages/ui` tokens; `text-title-ink`): **#303030** in light mode, the ordinary foreground in dark mode (charcoal would vanish on the dark page). `SECTION_TITLE_CLASS` and the campaign title use it; the 15 `text-foreground` classes on section titles are gone, so the ink comes from one place; a title on a violet band keeps its white | Owner, 2026-12-06: "#303030 use this color code for the header and co header" | All 23 section titles and the campaign title; `AGENTS.md` §11 item 60; DESIGN.md |

Checked on /, /about, /programs, a programme, a campaign, /events and /team: in light mode every title renders #303030 (12:1 on the page ground), the newsletter title white; in dark mode every title is the light foreground. Unit tests pin the ink and the band override. Web **1311/1311**; tsc, eslint, Prettier clean.

## 2026-12-06 — The line under a section title: smaller, one size everywhere (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| New `SECTION_LEAD_SIZE` (`section-title.tsx`): the line under a section title is **14px on a phone and a tablet, 16px from 1024px** (`text-body-sm lg:text-body`). Used by `SectionHeading`, the homepage's `SectionHead`, and the 17 hand-set lines under a title (About ×5, Events ×2 and its loading screen, testimonials, spotlight, community band, the unused home bands ×3, "Who we are" / "What we do"), which had been 16px, 14→16px from 640px, or 14px at every width. The body text right under a title in About's story and the "What we do" list and link follow it, so a card is one size. The newsletter band's own 12–14px line is unchanged | Owner, 2026-12-06, with "Stories from the ground" and its line on a phone (18px over 16px): "the co header content are look same size font it should lesser size make them as small it needed and it should look good in mobile and desktop or any device" | Every section on the public site: 18 over 14px on a phone, 21 over 14 at 768, 23 over 16 at 1024, 26 over 16 at 1440; `AGENTS.md` §11 item 60; DESIGN.md |

Checked on /, /about, a programme, a campaign, /events and /team at 320, 390, 768, 1024 and 1440: every line under a title at 14px below 1024px and 16px from it, no sideways scroll. A unit test for the lead size. Web **1311/1311**; tsc, eslint, Prettier clean.

## 2026-12-06 — The campaign title on a laptop, to the owner's desktop reference (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Measured the desktop reference (a 2× screenshot): capitals 45px tall with an 8px stroke, so 32px CSS at the weight of Poppins 600 (500 gives 7px, 700 11px), lines about 1.1 apart. The campaign title already reaches 32px and 600 on a laptop (30px at 1024, where 5.4cqi keeps "…clinic running" on the first line); its lines now sit **1.1 apart from 1024px** (`lg:leading-[1.1]`; 1.25 below, as the phone reference) | Owner, 2026-12-06, with the same campaign title from another site on a desktop: "now do with desktop view also here is the refrence" | Campaign pages from 1024px; `AGENTS.md` §11 item 60 |

Checked beside the reference at 2× with the reference's own words (one size, one stroke, one line spacing; ours a little narrower, Poppins being narrower than the reference's face, and in our darker ink). Campaign tests 80/80; tsc, eslint, Prettier clean.

## 2026-12-06 — Section titles and the campaign title at the owner's reference size (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The campaign title is `clamp(1.125rem, 5.4cqi, 2rem)` of its column (was 8.7cqi, 26–38px): **21.5px on the owner's 430px phone — the reference's own size** — 20.5px at 412, 19.3px at 390, 32px at most on a laptop; at that share "Keep the mobile health clinic running" (18.2em) fills its first line (98%) from 360 to 430px. Weight stays **600**: set at the reference's pixel size, the reference's stroke (5px on 23px capitals) is exactly Poppins 600's (500 measures 3px) | Owner, 2026-12-06, with a campaign title from another site on a phone: "the co header and the header is too bold and the font size is little bigger fix it — for refrence font boldness and size i atched a mobile view image". Measured against the owner's own screenshot of our title on the same phone (about 430px at 1.53×), the reference is 0.72× our size | Every campaign page; `AGENTS.md` §11 item 60 |
| `--text-section` (`packages/ui` tokens) is `clamp(1.125rem, 0.95rem + 0.75vw, 1.75rem)` — **18px on a phone, 21 at 768, 23 at 1024, 26 at 1440, 28 at most** (was 26–34px), one step under the campaign title; the section stroke is 2–2.5px (was 2.5–3) | The same | All 23 section titles; `AGENTS.md` §11 items 54 and 60; DESIGN.md |

Checked: the title beside the reference at the owner's scale (one size, one stroke); the Bastar title's lines at 320–1440; all 92 section titles on /, /about, /programs, a programme, a campaign, /events and /team at 320, 390, 768 and 1440 — the stroke inside its title, nothing overflowing. Web **1310/1310**; tsc, eslint, Prettier clean.

## 2026-12-06 — The campaign title fills the phone's width (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-hero.tsx`: the title is sized to its column on a phone — `clamp(1.625rem, 8.7cqi, 2.375rem)` of the hero section (now an `@container`), so it grows with the screen and keeps the line breaks of a 360px phone, where "Keep the mobile health" fills its line: 28.5px at 360, 31px at 390, 33px at 412, 35px at 430, 38px (the headline size, as before) from about 470px, 26px at 320. And each line takes every word that fits (`text-wrap`): the base styles still balanced every heading, so dropping `text-balance` had not been enough, and `text-pretty` had held "Skills for a" to 42% of the line. A last line may now hold one word | Owner, 2026-12-06, with a screenshot of the space after "Keep the mobile health" on a phone: "there is a space you can see i want utilize that space for header also" | Every campaign page; `AGENTS.md` §11 item 60 |

Measured on all eight campaigns at 320, 360, 390, 412, 430, 600, 768, 1024 and 1440: the Bastar title fills 99% and 98% of its two lines from 360 to 430px; every first line holds every word that fits; no sideways scroll. Justifying the lines was measured and rejected (gaps of up to 7.5em, "Nutrition ……… for"). Campaign tests 80/80; tsc, eslint, Prettier clean.

## 2026-12-06 — The campaign title: semibold, full width, no stroke (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-hero.tsx`: the campaign's h1 is Poppins **600** (was 400) at its own size (`text-h1`), like the section titles but **without the marigold stroke**, and **fills each line** (`text-pretty` in place of `text-balance`, which had split it into two half-width lines — at 768px it used 400px of 720) | Owner, 2026-12-06, with a screenshot of the Bastar campaign on a phone: "use full width for the header also and use co header design same and dont use that yeelow touch" | Every campaign page; `AGENTS.md` §11 item 60 |

Tests: a campaign hero unit test (semibold, `text-pretty`, not balanced, no stroke). Checked on all eight campaigns at 320, 390, 430, 768, 1024 and 1440: the first line fills the width, no last word alone, no sideways scroll. Campaign tests 80/80; tsc, eslint, Prettier clean.

## 2026-12-06 — The campaign facts in the corners on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-hero.tsx`: below 768px (where the photo runs edge to edge) the facts row under the photo spreads to the corners — the place at the left, "N+ People in need" at the right edge (`max-md:justify-between`); a deadline that wraps starts the next line at the left. The least gap on a phone is 12px (was 24px), so "Bhopal, Madhya Pradesh" and "1,200+ People in need" share one line at 320px (in Poppins they had wrapped). From 768px unchanged | Owner, 2026-12-06, with a screenshot of the Bastar campaign on a phone: "in mobile view this text should be in the corner — 6,000+ People in need" | Every campaign page on a phone |

Tests: a campaign hero unit test for the corners. Measured on all eight campaigns at 320, 360, 390, 430, 640 and 767px: the place flush left, people in need flush right on the same line, no sideways scroll; 768 and 1024px as before. Campaign tests 79/79; tsc, eslint, Prettier clean.

## 2026-12-06 — Section titles: semibold with the hero's marigold stroke (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| New `components/sections/section-title.tsx` (`SectionTitle`) and `components/sections/highlight-stroke.tsx` (`HighlightStroke`, `StrokedText`): every section title is Poppins **600** (was 400) at `text-section`, ink letters, with **the interior heroes' marigold hand-drawn stroke under its last word** (the last two when the last is shorter than four letters), 2.5–3px, and `pb-[0.2em]` so the stroke clears what follows. `SectionHeading` and the homepage's `SectionHead` use it; the 17 hand-set titles (About ×6, homepage bands, events, programs, team, focus areas, the loading placeholder) are now `SectionTitle`. The hero (`page-banner.tsx`) draws its stroke with the same `HighlightStroke` (output unchanged) | Owner, 2026-12-06: "the section heading should be look good and modern becuse curently its basic and not looking like its not bold … make them moodern adn align with website design also"; chose **"Echo the hero"** and **"Semibold 600"** | 23 section titles across the public site; `AGENTS.md` §11 item 60 (new) and item 54 (superseded for section titles); DESIGN.md |
| About's and Programs' violet last words, and the short violet bars under "Voices of hope and change" and "In the spotlight", removed | The stroke is the one accent | — |

Tests: new `section-title.test.tsx` (6): semibold h2 that reads as its words, the stroke under the last word, the last two when it is short, a one-word title, the caller's colour and spacing, and `SectionHeading`/`SectionHead` using it. Measured on /, /about, /programs, /programs/healthcare, a campaign, /events and /team at 390, 768, 1024 and 1440 (23 titles each): all 600, the stroke inside its title, at least 5px clear of what follows, nothing overflowing; looked at in light and dark mode and on the violet newsletter band. Web **1308/1308**; tsc, eslint, Prettier clean. E2E (isolated copy, fresh build, all four projects): `journeys`, `phase-9`, `page-banners`, `events` and `campaign` — 315 passed, 39 failed, 38 skipped by design. None of the failures involves a section title: `journeys` fails only its known earlier set (the homepage campaign journey and grid, the programs listing (§9 #70), axe on the campaign and story detail pages, the 320px homepage scroll (§9 #69)); `campaign` fails on the donation card ("Other ways to support" now shows only for a campaign without products, the sticky card, the jump between the ways to give) and its axe check. Every axe finding on the campaign, story, About and home pages is the known one: white on the Donate orange at 3.17:1, the owner's exception. No heading is flagged.

## 2026-12-06 — No line under "Campaigns supporting this program" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `program-campaigns-section.tsx`: the line "Support ongoing campaigns that directly contribute to our <programme> program." under the section's title is removed; the title, "View all campaigns" and the cards are unchanged | Owner, 2026-12-06: "remove this - Support ongoing campaigns that directly contribute to our Healthcare program" | Every programme page |

Tests: the programme test asserts the line is gone. Checked on all seven programme pages at 390 and 1440px. Programme tests 38/38; tsc, eslint, Prettier clean.

## 2026-12-06 — Meaningful copy on every programme page (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Six programmes (Healthcare, Child Welfare, Women Empowerment, Disaster Relief, Animal Welfare, Environment) get real copy in the voice of the owner's own Education copy (commit `a1aa996`): the line under the title (`tagline`) is now one full sentence about what the programme does and for whom (it was a slogan such as "Basic care, close to home"); "About this program" (`description`) says what the programme is (it read "Demo programme content. Replaced with the organisation's own copy before launch."); "The challenge" and "Our approach" (`problem`, `approach`) lose their "Demo content." prefix and are rewritten as plain sentences, and Disaster Relief, which had neither, now has both. No figures and no places (decision A14); every statement follows the programme's existing record (its short description and activities). Education is unchanged | Owner, 2026-12-06: "every programm summary should be meaning full" | `/programs/<slug>` for all seven programmes |
| `packages/database/src/seed/index.ts`: each programme's words (tagline, short description, description, problem, approach) sit together on its entry in `programSeeds`; `programEditorial` keeps the icon, activities and figures. A fresh database gets the new copy. A re-seed of an existing database still updates `problem` and `approach` only, as before (the tagline and description stay insert-only, so an editor's change is not overwritten) | One place for a programme's words | — |
| **Local databases updated directly** (`sailent_dev`: 6 rows; `sailent_e2e`: 7 rows, Education included, whose description was still the placeholder there), in one transaction each, after a `pg_dump` of the `programs` table. **Production not touched** (`AGENTS.md` §8): there the copy has to be entered through Admin → Programs, and the tagline has no field in that form | The seed does not overwrite the tagline or description of an existing row | — |

Checks: the API returns the new copy for all seven programmes; every programme page at 390 and 1440px shows all four texts, no "Demo content" or placeholder line, and no sideways scroll. Database package tests **180/180**; `@sailent/database` tsc, eslint and Prettier clean. No test pinned the old copy.

## 2026-12-06 — No list of places on the programme page (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `program-detail-hero.tsx`: the line of districts under the programme's tagline ("Bastar, Chhattisgarh · Ranchi, Jharkhand", with a map pin) is removed. The districts stay in the programme's record and in Admin; the page does not show them | Owner, 2026-12-06, with a screenshot of the line: "i dont want mention these data here in program details page its not necesarry" | `AGENTS.md` §11 item 38 (which had approved the line, 2026-11-29) |

Tests: the programme hero test now asserts that no places are shown. Checked on all six programme pages at 390 and 1440px: no list of places, no map pin, no sideways scroll. Programme tests 38/38; tsc, eslint, Prettier clean.

## 2026-12-06 — Dropdowns close properly on a touch screen (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `packages/ui` `SelectContent`: on touch and pen, a tap outside an open menu now closes it on the tap's **click** instead of its first touch, and that click is swallowed. Before, the first touch closed the menu and gave the page back its pointer events, so the same tap's click landed on whatever was under the finger: on the menu's own button it **opened the menu again** (it could not be closed by tapping it), and on a link it **followed the link**. A mouse still closes on press; keyboard unchanged. `Select` now keeps the open state (controlled or not, as before) so the content can close the menu | Owner, 2026-12-06, with a screenshot of the Campaigns status menu on a phone: "fix this dropdown close is not working propely in mobile view" | Every select on the site (the Campaigns status menu, the Events date filter, the admin and profile forms) |

Tests: `campaign-status-menu.test.tsx` (6): tapping the open menu's button closes it and it stays closed; a tap outside closes it without following the link tapped; a tapped option is still picked; the next tap after a dismissal goes through; a mouse press outside and Escape still close it, focus back on the button. The three touch tests fail against the previous `select.tsx` and pass with the fix. New `e2e/select-touch.spec.ts`: the same on the phone and tablet projects with real touch input (the status menu and the Events date filter), and the mouse toggle on the pointer projects. Checked by hand on an emulated Pixel 5 and iPhone 13 (WebKit) and with a mouse and keyboard at 1280px. Web **1302/1302**; tsc (web, ui), eslint, Prettier clean. E2E (isolated copy, fresh build, all four projects): `select-touch` 10 passed, 10 skipped by design; `events`, `donations`, `payment-outcomes` and `journeys` 283 passed, 25 failed, all in `journeys` and all the known earlier failures (the homepage campaign journey and grid, the programs listing (§9 #70), axe on the campaign and story detail pages, the 320px homepage scroll (§9 #69)).

## 2026-12-05 — Smaller, aligned buttons in the interior heroes (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `BANNER_BUTTON` on a phone: 28px tall with 10px words (were 32px, 11px), no icon, both the column's width, stacked 6px apart, their edges on the headline's; 44px to touch on a touch screen | Owner, 2026-12-05, with a screenshot of the Campaigns hero on a phone: "the buttons are little higher size means bigger make the smaller and also make sure the design of the button should be align" | `AGENTS.md` §11 item 59, DESIGN.md |
| The button group is a one-column grid until 1280px (`sm:w-max`, so both buttons take the wider one's width), side by side from 1280px. Between 540 and 1279px they had wrapped onto two rows at two different widths | "Should be align" | Tablet and small-laptop heroes stack their two buttons at one width |

Tests: the hero unit test asserts the phone size and the grid; the E2E spec asserts at every width that the first button starts at the headline's left edge and that the two share a width when stacked and a row from 1280px. Measured on all eight pages at 320, 390, 430, 540, 640, 768, 1024, 1280 and 1440: aligned, nothing cut off, no sideways scroll. Web **1296/1296**; tsc, eslint, Prettier clean. E2E (isolated copy, fresh build): `page-banners` and `phase-9` on all four projects, 66 passed, 0 failed, 6 skipped by design (the admin tests run on desktop only).

## 2026-12-05 — The interior heroes' headline always in two rows (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: each of the headline's two lines is kept on one row (`whitespace-nowrap`) and sized to the 40% column at every width (`clamp(0.75rem, 9.4cqi, 3rem)`, which fits the longest line), so the headline is always two rows; on a phone it had wrapped to three or four at 17px. On a phone it is now about 12px (13px at 430px); from 640px unchanged. The hyphen helper is no longer needed and is removed | Owner, 2026-12-05, with a screenshot of the Campaigns headline in four rows on a phone: "this text from the hero section should be in two rows only complete" | `AGENTS.md` §11 item 59, DESIGN.md; on a phone the headline is now close to the buttons' size, which a wider phone column would ease |

Tests: a hero unit test for two rows; the E2E spec back to two rows at every width. Measured on all eight pages at 320, 360, 390, 430, 540, 640, 768, 1024 and 1440: exactly two rows, the text inside its column, no sideways scroll. Web **1296/1296**; tsc, eslint, Prettier clean. E2E (isolated copy, fresh build): `page-banners` and `phase-9` on all four projects, 66 passed, 0 failed, 6 skipped by design (the admin tests run on desktop only).

## 2026-12-05 — The interior heroes' words over 40% of the photo, less text on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: the words' column is 40% of the hero at every width (it was 86% on a phone, 64% from 640px, 52% from 1024px, 46% from 1280px); on a phone it is never under 152px, so a button's label still fits at 320px (there it is 53%, 46% at 360px, 42% at 390px, 40% from 430px). From 640px the headline is `9.4cqi` of that column, so each of its two lines stays one line (about 20px at 640px, 30px at 1024px, 44px at 1440px); on a phone it is 17px and each line may wrap between words; a hyphenated word ("Long-term") is never split | Owner, 2026-12-05: "its cover the hero section image almost 70 percent wide so make them in 40 and text should less" | `AGENTS.md` §11 item 59, DESIGN.md |
| Less text on a phone: the sentence under the headline is not shown below 640px; on a phone the two buttons are the column's width, one under the other, 32px tall with 11px words and no icon. From 640px the sentence is 12px, 16px from 1024px, 18px from 1280px; buttons 32px below 1024px, 40px from 1024px, 48px from 1280px | "Text should less" | — |
| Programs' tag is "Lasting work" (was "Work that lasts") | It took two lines in a 152px column | — |

Tests: hero unit tests for the 40% column, the hidden sentence, the buttons and the hyphenated word. Measured on all eight pages at 320, 360, 390, 430, 540, 640, 768, 1024, 1280 and 1440: the words reach at most 42% across the hero from 390px (51% at 320px, where the column keeps its 152px), each headline line on one line from 640px, the tag on one line, no button cut off, no sideways scroll. Web **1296/1296**; tsc, eslint, Prettier clean. `e2e/page-banners.spec.ts` now checks the 40% share, the hidden sentence on a phone, and allows the headline to wrap below 640px. E2E (isolated copy, fresh build): `page-banners` and `phase-9` on all four projects, 66 passed, 0 failed, 6 skipped by design (the admin tests run on desktop only).

## 2026-12-05 — Smaller words and buttons in the interior heroes on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`, below 1024px: the words keep to 86% of the hero on a phone (64% from 640px; they ran the full width) and the headline to `7.6cqi` of that column, 15–26px — about 21px on a 390px phone where it was 30px, its longest line reaching about two-thirds across; the sentence 12px (13px from 640px); the tag 10px up to 1023px; spacing tightened; the hero about 224–250px tall on a phone | Owner, 2026-12-05, with a screenshot of the Campaigns hero on a phone: "text are to big and wide for mobile view make them little and also the button on the hero section" | `AGENTS.md` §11 item 59, DESIGN.md; desktop sizes unchanged |
| `BANNER_BUTTON`: 32px tall with 11px words and 12px icons on a phone (were 36px, 12px), 36px with 12px words from 640 to 1023px (were 44px, 14px); a 44px touch area on a touch screen below 1024px | Same | — |

Tests: a hero unit test for the phone sizes. Measured on all eight pages at 320, 360, 390, 430, 540, 640, 768, 1024 and 1440: each headline line on one line, the longest reaching at most 64% across the hero below 1024px, the tag on one line, no button cut off, no sideways scroll; seen at 320, 390 and 768. Web **1295/1295**; tsc, eslint, Prettier clean. E2E (isolated copy, fresh build): `page-banners` and `phase-9` on all four projects, 66 passed, 0 failed, 6 skipped by design (the admin tests run on desktop only).

## 2026-12-05 — A black shade on the left of every interior hero photo (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: a black shade (`data-banner-shade`) over the photo, under the words: from 640px a left-to-right gradient, 70% black at the left, 50% at 35%, 18% at 62%, none by 82%, plus a softer dark corner at the bottom left; on a phone, where the words run the full width, 72% → 55% → 30% → 15%. The photo itself is not faded or tinted; its right side stays bright. The letters' own shadow is lightened to match | Owner, 2026-12-05, with a screenshot of a shaded hero: "add these black shade in corner like this campaign on every hero section image except homepage" (reversing that day's "No shade at all") | `AGENTS.md` §11 item 59, DESIGN.md (an owner-approved exception to "no gradient heroes"); the homepage hero is unchanged |

Tests: the hero unit test asserts the shade over the photo and under the words, darkest at the left, none while loading; the E2E spec asserts it covers the photo on every page and width. tsc, eslint, Prettier clean. Seen on all eight pages at 1440 and 390: the white words read on every standard photo. Web **1295/1295**. Axe on the hero of /campaigns, /programs, /events, /about and /contact, light and dark: no violations. E2E (isolated copy, fresh build): `page-banners` and `phase-9` on all four projects, 66 passed, 0 failed, 6 skipped by design (the admin tests run on desktop only).

## 2026-12-05 — The interior heroes: the photo fills the hero, the words in white on it (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: one photo fills the whole hero (inside the page margins, rounded corners), as it is — no fade, tint, shade or gradient; the words sit on its left side in white: a solid marigold tag pill, the h1 in two white lines (Poppins 700) with a marigold stroke under the last word, one white sentence, the violet button and a white outline button. The letters carry a light text shadow of their own. The hero is 17rem tall at least on a phone, up to 28rem from 1280px; while the photo loads it is a dark violet-grey | Owner, 2026-12-05, with a screenshot of the hero: "remove the white background from hero section it should only the image in full width"; chose "No shade at all" (of: a soft dark shade / no shade / photo only) and "Inside the margins" (of: inside the margins / edge to edge) | `AGENTS.md` §11 item 59, DESIGN.md |
| The second headline line is white, not marigold, with the marigold kept for the stroke under the last word | Marigold letters did not hold on the bright photos (Programs' path, Events' van) | Text stays readable on all eight standard photos; on a busy part of a photo the small sentence is the weakest line, which a shade would fix if the owner wants one |
| On a phone the words take the hero's full width over the photo, and the buttons sit side by side where they fit (no longer full width and stacked) | The photo is behind the words now, so they no longer share the width with it | — |

Tests: the hero unit tests assert the photo filling the hero with nothing over it, white words with a text shadow, the dark ground while loading; the E2E spec asserts the photo matching the hero's box on every page and width, white h1, no mask. Web **1295/1295**; tsc, eslint, Prettier clean. Seen on all eight pages at 1440 and 390. E2E (isolated copy, fresh build): `page-banners` and `phase-9` on all four projects, 66 passed, 0 failed, 6 skipped by design (the admin tests run on desktop only).

## 2026-12-05 — The interior heroes without a background: the words on the page (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: the hero has no ground of its own. The cream (40% since earlier that day), the two soft marigold shapes and the card's outline are removed; the words sit on the page, their left edge in line with the content under the hero (the 16–56px inset is gone); the photo's left edge fades into the page. The tag pill keeps its own small marigold ground; the headline, sentence, buttons and photo are unchanged | Owner, 2026-12-05, with a screenshot of the cream: "remove this whole background color for hero section images only text apear on the hero section image" | `AGENTS.md` §11 item 59, DESIGN.md |

Tests: a new unit test asserts no background colour, no soft shapes, no outline and no left inset. Web hero tests pass; tsc, eslint, Prettier clean. Measured on all eight pages at 320, 390, 768, 1024 and 1440: transparent ground, the words' edge on the content edge, no word on the photo, each headline line on one line, no sideways scroll. Axe on /campaigns, /about and /contact, light and dark: no violations.

## 2026-12-05 — The interior heroes' card on a lighter cream (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: the card's ground is the marigold tint at 40% with the page showing through (`color-mix(in oklch, var(--highlight-soft) 40%, transparent)`); it was the tint mixed 60% into the surface. The soft shapes, the tag pill and everything on the card are unchanged | Owner, 2026-12-05, with a screenshot of the card: "make the background little bit more transprarent" | `AGENTS.md` §11 item 59, DESIGN.md; a lighter card, so text contrast only rises |

Web hero, page and blog tests pass; tsc, eslint, Prettier clean. Seen at 1440 and 390, light and dark, beside the earlier ground.

## 2026-12-05 — The interior heroes keep the desktop view on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: the card no longer stacks below 1024px. At every width the words are on the left (60% on a phone, 54% from 640px, 46% from 1024px, 44% from 1280px) and the one photo fills the right side from top to foot, its left edge fading into the cream. The second, stacked copy of the photo and its loading placeholder are gone (one image in the page instead of two) | Owner, 2026-12-05: "except the homepage hero section every hero section should look same view like desktop in mobile view also" | `AGENTS.md` §11 item 59, DESIGN.md |
| Sizes step down with the width instead: the headline follows its column (`9.4cqi`: about 14px at 320px, 18px at 390px, 21px at 430px), so its two lines stay two lines; the tag is 10px with a 12px icon; the sentence 13px; the buttons 36px tall (44px to touch), 12px, without their icon, the column's width, one under the other | So the desktop composition fits a 320–430px card | The hero is about 260–290px tall on a phone (it was 590–650px) |
| Tags shortened so each stays on one line at 320px: "Give together", "From the field", "Come join us", "Write to us" (were "Together for change", "Voices from the field", "Join us in person", "We'd love to hear from you"); Events' button is "Upcoming events" (was "See upcoming events") | The phone column is 145–200px wide | Draft wording, open to the owner's changes |
| /campaigns: the search bar overlaps the card's foot from 1024px only; below that it sits 12px under the card | On a phone the card's foot now holds a button, not the photo | — |

Tests: the hero unit test asserts one photo, never hidden or stacked, and the words' column; the E2E spec asserts the photo beside the words and filling the card's side at every width. Web **1295/1295**; tsc, eslint, Prettier clean. Measured on the developer site, all eight pages at 320, 360, 390, 430, 540, 640, 768, 1024, 1280 and 1440: one photo beside the words, no sideways scroll, each headline line and the tag on one line, no word or button on the photo or cut off; seen light and dark. E2E (isolated copy, fresh build): `page-banners`, `journeys`, `phase-9` and `campaign` on all four projects — 288 passed, 42 failed, 38 skipped; every hero test passes on desktop, tablet, phone and 320px (the photo beside the words and filling the card's side at every width, the headline at 700 with each line on one line, nothing on the photo, no sideways scroll, axe, the admin flow); the 42 failures are the known ones, none in the hero spec: 25 in `journeys` (as in the entries below) and 17 in `campaign`, all on the campaign DETAIL page, which this change does not touch ("Other ways to support" and the custom amount field expected beside the products, §9 row 37; its axe contrast nodes).

## 2026-12-05 — No heart doodles in the interior heroes (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: the two outlined orange hearts on dashed trails, drawn between the words and the photo from 1024px, are removed from every interior hero (the `Doodles` component is deleted). The card, tag pill, headline with its marigold stroke, sentence, buttons and fading photo are unchanged | Owner, 2026-12-05, with a screenshot of a heart and its trail: "remove these design from every hero sections images" | `AGENTS.md` §11 item 59 and DESIGN.md updated; orange now appears nowhere in these heroes |

Tests: the hero unit test now asserts there is no doodle, no orange mark and no dashed stroke in the card; the E2E spec asserts none on any page. Web **1295/1295**; tsc, eslint, Prettier clean. Seen on all eight pages at 1440. E2E (isolated copy, fresh build): `page-banners` and `phase-9` on all four projects, 66 passed, 0 failed, 6 skipped by design (the admin tests run on desktop only).

## 2026-12-05 — Programs: the line under "Explore our programs" removed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `programs/page.tsx`: the sentence "Focused initiatives that create real and lasting change in communities." under the "Explore our programs" heading is gone; the search and count follow the heading directly | Owner, 2026-12-05: "remove this text" | The heading and the listing are unchanged |
| The same section starts 32px under the hero card (40px from 768px) instead of 8px, and "Explore programs" lands with the heading clear of the sticky header (`scroll-mt-24`) | The new hero is a card with no space of its own under it, so the heading sat against it | Programs only; the other pages already had this space |

tsc, eslint, Prettier clean; seen at 1440 and 390. No test named the sentence.

## 2026-12-05 — The interior hero as the owner's reference: a warm card, a heavy headline, the photo fading in (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx` rebuilt as one cream card (24px corners): a tag pill in capitals with an icon; the h1 in two lines, **Poppins 700**, ink then violet with a marigold hand-drawn stroke under its last word, sized to its column so each line stays on one line down to 320px; one sentence; two pill buttons (main violet, one outline; full width and stacked on a phone); the photo filling the right 56% and fading into the cream at its left edge from 1024px, or across the card's foot fading up below that; two orange heart doodles on dashed trails from 1024px | Owner, 2026-12-05, with a reference banner: "except the hompage hero section i want the hero section design like type so kindly implimentd"; chose "Bold like the reference" and "Site colours" (of: bold / semi-bold / regular; site colours / the reference's navy and orange) | `AGENTS.md` §11 item 59 rewritten; item 54 gains its one exception (the hero h1 at 700, the tag pill); DESIGN.md |
| It overrides, by the owner's choice: the same day's "image should be raw" (the photo fades again, as the reference draws it) and the plain "Editorial split"; item 54's "nothing heavier than 600" and single eyebrow style, for these eight heroes only. Orange stays the colour of giving: it draws the hearts, never text or the main button | Named before acting (`CLAUDE.md` §3) | The homepage hero and every other heading are unchanged |
| Each page: its tag, two-line title and two buttons (Campaigns "Explore campaigns" · "How we work"; Programs "Explore programs" · "See campaigns"; Stories "Read the stories" · "Our programs"; Events "See upcoming events" · "Get in touch"; About "See our programs" · "Meet our team"; Team "Meet our team" · "About us"; Blog "Read the latest" · "Stories of change"; Contact "Send a message" · "Email us"). New in-page targets: `#campaigns-list`, `#stories-list`, `#articles`, `#contact-form` | The reference's two buttons | Draft wording, open to the owner's changes |

Tests: `page-banner.test.tsx` rewritten (8: the two-line h1 as one name, heavy with the stroke under the last word, the tag, no facts list, the photo per layout with its fade, decoration, loading, the buttons' class); the blog hero test follows. Web **1295/1295**; tsc, eslint, Prettier clean. Measured on the developer site, all eight pages at 320, 360, 390, 430, 768, 1024, 1100, 1200, 1280, 1366, 1440 and 1920: no sideways scroll, each headline line on one line, no word or button on the photo, the two buttons in one row from 640px, and every doodle stroke at least 45px from any word or button; seen light and dark. `e2e/page-banners.spec.ts` rewritten for it. E2E (isolated copy, fresh build): `page-banners`, `journeys` and `phase-9` on all four projects — 245 passed, 25 failed, 30 skipped; every hero test passes (the headline at 700 with each line on one line, one photo with no word or button on it, side by side from 1024px and stacked below, the doodles, axe, no sideways scroll, the admin choose → show → clear flow); the 25 failures are the known ones in `journeys` (homepage grid and homepage → campaign, axe `color-contrast` on a campaign and a story page, the 320px homepage scroll §9 #69, the two programs-listing tests §9 #70), none from this change.

## 2026-12-05 — The interior hero: one photo, a minimal summary (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: one photo beside the words (4:3; 3:2 across the content width when stacked below 1024px) instead of the two staggered ones; the words are the h1, **one short sentence** and the page's action — the facts list is gone (with the Events count that streamed into it, the About registrations line and the Blog/Stories/Programs/Team counts) | Owner, 2026-12-05: "instead of two image it should be one also make minal the sumarry of hero section" | `AGENTS.md` §11 item 59, DESIGN.md |
| One-sentence summaries: Campaigns "Find a cause you care about and help fund it today."; Programs "Long-running work in communities, each funded through campaigns."; Stories "Stories from the people and places our programs serve."; Events "Field days, drives and open sessions you can join."; About "We help communities remove the practical obstacles to school, health and work."; Team "Meet the people who make the work happen, day after day."; Blog "News, updates and perspectives from our work in the field."; Contact "We answer every message within three working days." | "Make minimal the summary" | Draft wording, open to the owner's changes |
| One photo per page: `MAX_BANNER_PHOTOS` = 1 (API, picker, save action; "A page's hero shows one photo."); the card says "Photo chosen." or "No photo yet: the page shows its standard photo."; one standard photo per page, each different (Blog moved off a classroom photo that looked like Stories') | A second photo would show nowhere | The database CHECK still allows four; no migration |

Tests: `page-banner.test.tsx` rewritten (5); the Team page, blog hero, loader, form, save-action and API specs updated for one photo and no facts. Web **1292/1292**; API `page-banners` 15/15; tsc (web, API), eslint, Prettier clean. Checked on the developer site at 320, 390, 1024 and 1440. `e2e/page-banners.spec.ts` updated (one raw photo, no list, the words never over the photo, side by side from 1024px, stacked below).

## 2026-12-05 — The interior hero redesigned: "Editorial split" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx` rebuilt: on the plain page, the words on the left (the visible h1, one line about the page, the page's own action, its facts under a hairline) and two raw photos on the right (4:5, 16px corners, the second 48px lower), from 1024px; below that the words first, then the photos side by side (square on a phone, 4:3 from 640px). `rise-in` entrance in reading order | Owner, 2026-12-05: "except the hompage hero section re designed the all hero section design make them modern and legenat that shows about that page … make sure the design should be good on mobile view also"; chose "Editorial split" of three previewed layouts | `AGENTS.md` §11 item 59 rewritten; DESIGN.md |
| Before it, the same day: the band of raw photos with no words (owner: "now remove the text from the hero section images and that background color image should be raw"). The split keeps both of that request's rules — no words on a photo, the photos raw (no wash, fade, tint, filter or frame) | — | The raw band was never committed |
| Each page's action: About "See our programs", Programs "Explore programs" (to the list), Events "See upcoming events" (to `#upcoming`, new id on the section), Team "Meet our team", Contact "Email us" (only with an address in Settings). Facts: Programs gains its count; Stories gains "Published with consent" (the database refuses a story without consent); Contact gains "Partnerships and documents"; the rest as before | "That shows about that page" | — |

Tests: `page-banner.test.tsx` rewritten (8: the visible h1 and lead, action before the facts, facts, streamed fact, raw photos with no words and the stagger, one photo, decorative photos, loading frames); Team page and blog hero tests back to a visible h1 with their facts and actions. Web **1296/1296**; tsc, eslint, Prettier clean. `e2e/page-banners.spec.ts` rewritten (the words never overlap a photo; side by side from 1024px, stacked below; raw photos; the h1 two lines at most from 640px; no sideways scroll; axe); journeys and phase-9 back to a visible h1 and "Meet our team". Checked on the developer site at 320, 390, 768, 1024 and 1440, light and dark.

## 2026-12-05 — No round photo frames in the banners (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `page-banner.tsx`: the third and fourth photos in round frames (marigold ring left, violet right) are removed on the wide layout, and the round photo over the seam of the phone strip too. A banner shows two photos: the left edge and the right edge (one photo still fills both) | Owner, 2026-12-05, with a screenshot of a framed photo: "remove this circle from all the hero section image" | `AGENTS.md` §11 item 59 updated |
| Two photos per page: `MAX_BANNER_PHOTOS` = 2 in `@sailent/database` (the API refuses a third) and the web (the picker stops at two; the save action refuses a third). The card says "Choose 2: the first shows on the left, the second on the right". The standard photos are two per page. The database CHECK still allows four (looser, no migration; `0046` is not edited) | A third or fourth photo would no longer show anywhere | — |

Tests: the banner's photo tests rewritten (two at the edges, no round frame, nothing past two); the loader, the form, the save action, the API spec and the E2E admin flow updated for two. Web banner, admin and page tests 552/552; API `page-banners` 15/15; tsc (web, API), eslint, Prettier clean. Checked on the developer site at 1440 and 390 (About, Events, Contact): no circles, one h1, no sideways scroll. E2E not re-run.

## 2026-12-05 — The photo banner on every interior page, with Admin → Page banners (uncommitted; migration `0046`, NOT applied to production)

| Change | Reason | Impact |
|---|---|---|
| New `components/sections/page-banner.tsx`: a cream ground; from 768px the first photo at the left edge and the second at the right, each fading to transparent toward the centre and the foot (CSS masks); the third and fourth in round frames (marigold ring left, violet right) from 1024px; one photo shows at both edges. In the middle, never over a photo: the h1 (title size, 400), a marigold rule with a violet heart, a pill of two facts (one row only where both fit on one line each), the lead, and the page's own actions. On a phone: the words, then a strip of the photos fading upward, the third framed over the seam. Photos `alt=""` in an `aria-hidden` layer | Owner, 2026-12-05, with a desktop and a phone reference: "i want this type desigin my whole website hero section image"; chose "All pages except Home", "Admin uploads per page", "Facts we can show" | `AGENTS.md` §11 item 59; supersedes the banner parts of items 1, 14, 25 and 41 |
| /campaigns, /programs, /stories, /events, /about, /team, /blog and /contact open with it (homepage unchanged). `CampaignsHero` deleted (now `CampaignsBanner`); `BlogHero` rebuilt on it, so the blog's headline is a visible h1 instead of words painted into the artwork with a hidden copy; Team's banner moved from the client directory to the page, so /team keeps its h1 when nobody is listed; Contact's heading moved into it, the cards unchanged; Events' count streams into the pill; `loading.tsx` for /campaigns and /events draws the banner with the photos' place kept | Same | `InteriorHero` stays for the programme detail page |
| The pill holds only facts the site backs: Campaigns "Every campaign has a program" · "Email receipt per gift"; Programs "Measured over years" · "Funded through campaigns"; Stories the published count · "From our programs"; Events the upcoming count (else "Field days and open sessions") · "Published weeks ahead"; About the 12A/80G registrations Settings records (else "Education and health" · "Livelihoods and welfare"); Team the head count · "Leadership on the About page"; Blog the article count · "Updates from our programs"; Contact "Reply in three working days" · "Donations and receipts" | Owner chose "Facts we can show" | Draft wording, open to the owner's changes |
| **Migration `0046_page_banners`** (hand-written, journal idx 46): table `page_banner_images` (page from a fixed list of eight, `media_id` → media RESTRICT, `display_order` 0–3 unique per page, unique page+media, RLS on). Applied to local `sailent_dev` (snapshot taken first) and `sailent_e2e` | Admin uploads per page | **Not applied to production** — apply with `0042`–`0045` before the code (`DEPLOYMENT.md` §6b) |
| API module `page-banners`: public `GET /page-banners` (url and size of public images, `Cache-Control: public, max-age=60`); `GET /admin/page-banners` (`page.read`); `PUT /admin/page-banners/:page` (`page.update`; at most four, each once, public library images that exist; one transaction in the media lock order, then the page's own advisory lock; audited as `page_banner.update`). `findMediaUsages` counts a banner ("A photo in the banner of the “About” page"), so the image cannot be deleted or made private while shown | Same | New API spec `page-banners.spec.ts` (15): who may read and write (signed out, no permission, `page.read` only, a donor), the order, clearing, unknown pages, more than four, repeats, bad bodies, missing and private images, the media library's refusal |
| Admin → Page banners (`/admin/page-banners`, in the sidebar under Content): one card per page, each saving on its own, a reader sees the photos without the picker. The campaign form's gallery picker moved to the shared `components/admin/media-gallery-picker.tsx` (optional cap), and the two copies of the library upload became `lib/admin/upload-media-file.ts` | Same | Campaign form tests unchanged and passing |
| Without uploads, or with the API unreachable, each page shows four of the site's own scenes (`lib/content/page-banners.ts`), none with words in the picture (the old "EVENTS", "STORIES", "OUR TEAM" banner images are not used) | Same | The site never breaks for want of banner photos |

Unit tests: new `page-banner.test.tsx` (13), `page-banners.test.ts` (loader, 6), `team/__tests__/page.test.tsx` (3), `media-gallery-picker.test.tsx` (4), `page-banners-form.test.tsx` (2), `save-page-banner.test.ts` (5); the team directory's three editorial-hero tests rewritten for the banner (the directory is the people only); the blog hero test rewritten (a visible h1). Web **1301/1301** (148 files); API `page-banners` 15/15, `database`/`media`/`media-usage` 93/94 (the one failure, "leaves the statutory registration numbers unset", fails on the developer database because Admin → Settings holds a real PAN; not this change); tsc (web, API), eslint, Prettier clean. Checked on the developer site at 320, 390, 768, 1024, 1280 and 1440, light and dark: one h1 per page, no sideways scroll, no fact wrapping or cut off.

E2E (isolated copy, fresh build, `sailent_e2e` prepared with `0046`): new `e2e/page-banners.spec.ts` **54 passed** on all four projects (one h1 in the banner, the rule and facts, decorative photos, no sideways scroll, no wrapped fact, axe on /campaigns, /contact and /about, edge photos vs phone strip, the homepage without it; the admin choose → show → clear flow on desktop; 6 skipped by design: the admin tests run on desktop only). With `journeys`, `phase-9` and `admin-media`: 253 passed, 26 failed, none in the banner spec and none from this change: the homepage campaigns grid and homepage → campaign journeys, axe `color-contrast` (one node) on a campaign and a story page, the 320px homepage scroll (§9 #69), the admin upload that expects storage to be unconfigured, and the two "programs listing" tests that look for an "All categories" menu the committed toolbar no longer has (§9 #70).

## 2026-12-05 — Campaign photo edge to edge on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-hero.tsx`: below 768px the campaign photograph reaches past the 16px side margin to both edges of the screen, with square corners (`max-md:-mx-4`, `w-[calc(100%+2rem)]`, `rounded-none`), keeping its 1000:567 shape | Owner, 2026-12-05: "in mobile of camapign page hero section should be the same wide image hero section" | 320px wide at 320, 390 at 390 (it was 288 and 358); from 768px unchanged (framed, 16px corners); no sideways scroll; `AGENTS.md` §11 item 22 |

Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — Phone menu rows as the owner's reference (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `site-header.tsx`: each page row is a plain row — `text-body-lg` (18px) at 600, no arrow — over a hairline the screen's full width (the list reaches past the 16/24px side margin, the words in line with the logo); rows 56px at most, shrinking to 44px on a short screen | Owner, 2026-12-04, with a reference menu ("Explore Campaign", "Monthly Campaign", …): "here is the ref for what i needed in our hmaburger content text design with layout foont weight abnd all same" | Checked at 393×662, 393×761, 375×548 and 320×568: no scroll, 18px/600, lines 0 to the screen's edge, no arrows; the reference's font (it looks like DM Sans) not taken — the site stays Poppins (item 54) unless the owner asks; `AGENTS.md` §11 item 56 |

Menu tests updated (plain rows, 18px/600, no arrow, a hairline per row). Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — Titles and the phone menu in regular weight (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Page titles and section headings at 400: h1 and h2 (base layer), and every h1/h2/`Heading`/dialog title set at a title size (24px and up) — 89 weights in 56 files by script, `DialogTitle`, `AlertDialogTitle`; the phone menu's page links at 400. Smaller headings (form sections, card titles at h3) stay 500; card names, FAQ questions, buttons, figures 600; prices 700; the printable event pass as drawn | Owner, 2026-12-04: "font are so weightet and bold make it normal and good"; chose "Titles + menu" | Checked on the developer site: the campaign title, "Recent supporters", "FAQs" and the home page's h2s at 400; product and supporter names, FAQ questions and Donate at 600; the price 700; the menu links 400 (`AGENTS.md` §11 items 54, 56; `DESIGN.md`) |

Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — Phone menu: no band below it; lighter links (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `site-header.tsx`: the menu is `fixed inset-0` again (not `top-0 h-dvh`); the page rows may grow to 88px (were capped at 56px) and their words to 26px; the links at 500 (were 600), tracking −0.02em | Owner, 2026-12-04, with a screenshot from Chrome on an iPhone showing a band of page under the menu and a gap above its foot: "kindly remove the buttom space also the text of the page are so boldest make it good modern elegant" | The menu covers the screen and its list reaches the foot (8px gap) at 393×662, 393×761, 375×548 and 320×568 (35px at 393×852, where the rows reach their 88px); no scroll at any; `AGENTS.md` §11 item 56. The "1 Issue" badge on the owner's phone did not reproduce in Chrome or WebKit (no badge, clean console): most likely held over from an earlier reload; it is development-only |

Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — Phone menu in one view; no "Contact us" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `site-header.tsx`: the menu is `h-dvh`; the page rows share the height between the header and the foot (each 44–56px, words `clamp(18px, 4dvh − 4px, 24px)`); the Login / Contact us panel and the separate "Follow us" row are gone — the foot has Login / Sign up (or My account) as a pill beside the round social buttons (40px, `touch-target`), then Donate now. `utilityRow`, `UtilityIcon` and the `Mail`/`ChevronRight` imports removed | Owner, 2026-12-04, with a screenshot of the menu running under Chrome's toolbar on an iPhone: "kindly make all the content in same view dont want the scroll also remove the contact us button" | Fits without scrolling at 393×662, 375×548, 360×640, 390×844, 430×740 and 320×568 (checked on the developer site); "Contact us" stays in the footer and on /contact; `AGENTS.md` §11 item 56 |

Tests: the menu tests updated (no "Contact us"; Login and the social list in the pinned foot; the row's height-scaled size). Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — Campaign title above the photo; headings a little lighter (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-hero.tsx`: the programme tag and the title come first, then the photograph, then the facts | Owner, 2026-12-04, with a screenshot of the title: "heading should be before the campaign photo" | `AGENTS.md` §11 item 22 |
| Headings 600 → 500 across the app: the base h1–h6 weight (`tokens.css`), `SectionHeading`, `DialogTitle`, `AlertDialogTitle`, `CardTitle`, `DrawerTitle`, and every heading tag that set its own `font-semibold`/`font-bold` (252 in 127 files, public, donor and admin, by a script that reads each JSX start tag to its end); the printable event pass's title kept as drawn. The product card: the name 700 → 600 (the site's Poppins), the price 800 → 700 ("Poppins Card"), the quantity 700 → 600. Buttons, figures, eyebrows, labels and body text unchanged | Owner, 2026-12-04: "the boldness little high in whole website example - title , product name etc"; chose "A little lighter" | Checked on the developer site: the campaign title, section titles and home headings render at 500, product names 600, prices 700, buttons 600, text 400; `AGENTS.md` §11 item 54, `DESIGN.md` |

Tests: the product card test and one snapshot (the campaign card title's weight, the only difference) updated. Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — The products on the same panel and cards too (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `donation-builder.tsx`: the products' panel is `SectionPanel` (it gains the faint grid), keeping its tighter padding (12/16/20px) so the cards keep their room; `campaign-product-card.tsx`: the card takes `PANEL_CARD` (the diagonal surface-to-warm gradient, the hairline, the small shadow) instead of its own similar classes | Owner, 2026-12-04, with a dark-mode screenshot of the products panel: "make the same for here also" | All three campaign panels — products, supporters, FAQs — are one component and one card style. Price and stepper still side by side at 390, 768, 1024, 1280, 1440 and 1920; axe finds nothing in the panel (`AGENTS.md` §11 item 22) |

Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — FAQs on the same panel and cards as "Recent supporters" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| New `components/campaigns/section-panel.tsx`: `SectionPanel` (the panel with its faint grid and marigold glow) and `PANEL_CARD` (the card class). `recent-donors.tsx` and `campaign-faqs.tsx` both use them, so the FAQs gained the grid, and their question cards the surface-to-warm gradient and small shadow of a supporter's card; the gap under the FAQ title is 16px, as under the supporters' | Owner, 2026-12-04, with a dark-mode screenshot of the two sections: "the Recent supporters crads … design should be in faq section also same" | The two panels are now one design and cannot drift apart. Checked at 1440 (dark) and 390 (light): the same grid and glow layers, the same card gradient, shadow and corners in both; axe finds nothing in either (`AGENTS.md` §11 item 58) |

Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — Campaign section links across the whole width, bolder (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-section-nav.tsx`: the links share the row in equal parts (`flex-1`, never narrower than their label), labels centred, in ink at 600 (was muted grey at 500), 16px from `sm`; the current one violet with a 3px underline the width of its part, on a 3px grey track (the nav's bottom border) | Owner, 2026-12-04, with a screenshot of the links bunched at the left: "kindly use the whole width for the pages make sure it should bolder and dark highlited" | Fits without scrolling at 320, 390, 768 and 1440 (four links, on campaigns with and without products); axe finds nothing in the row; `AGENTS.md` §11 item 22 |

Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — The product cards inside one parent panel (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `donation-builder.tsx`: the product grid sits in one panel — the surface, a hairline, 24px corners, a soft shadow and a marigold corner glow, as "Recent supporters" and the FAQs — with 12–20px of padding and 12px between cards | Owner, 2026-12-04, with a screenshot of the cards loose on the page: "products cards shpud be under the parrent card make the design good and align with design" | The three campaign sections now read as one family (`AGENTS.md` §11 item 22) |
| `campaign-product-card.tsx` is a size container: under 24rem a card takes a 32% picture (38% otherwise, no longer by screen width), a 36px stepper with 32px buttons (40px otherwise) and 8px between price and stepper; "Most needed" no longer wraps | Inside the panel the cards are about 26px narrower, and at 390, 768 and 1280px the stepper had dropped under the price and the badge had broken onto two lines | Price and stepper side by side at 390, 768, 1024, 1280, 1440 and 1920 (checked); only on a 320px phone does the stepper go under the price. Nothing scrolls sideways; axe finds nothing in the panel |

Web 1268/1268; tsc, eslint, Prettier clean.

## 2026-12-04 — Donation card: the donors and percentage line in ink (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-donation-summary.tsx`: the line under the bar ("313 donors", "69% complete") is ink instead of muted grey, its words at 500 and both numbers at 600 (the percentage's number now has its own semibold span, as the donor count did) | Owner, 2026-12-04, with a screenshot of the line: "make the text color bold because its not highlited" | Reads as part of the figures; within the 600 ceiling (item 54). Checked at 390 in light and dark: the only contrast finding in the card is the known orange Donate button; `AGENTS.md` §11 item 50 |

Donation and campaign component tests 169/169; eslint, Prettier clean.

## 2026-12-04 — Donation card: "N% complete" at the bar's other end (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-donation-summary.tsx`: under the bar, "313 donors" stays at the left and "69% complete" moves to the right end (`justify-between`, `ml-auto` when there is no donor count); the "·" between them is gone | Owner, 2026-12-04, with a screenshot of "313 donors · 69% complete": "this text should be in the another corner of the status bar - 69% complete" | Checked at 320, 390 and 1440, and on a second campaign: the percentage ends exactly at the bar's right end, the donors start at its left, one line; `AGENTS.md` §11 item 50 |

Web 1268/1268; eslint, Prettier clean.

## 2026-12-04 — Smaller "capsules"; raised and goal on one row (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| "Recent supporters": the switch 54 → 46px (36px halves, 44px to touch on touch screens), a supporter card 68 → 62px (40px disc, 3px ring, tighter name and time lines, 16px corners, 10px gaps), the amount pill 32px. FAQs: a question bar 68 → 56px (32px chevron disc, 12px vertical padding, 16px corners, 10px gaps), the answer's padding a little less | Owner, 2026-12-04: "the capsule size of the recent supporters and faq section are little bigger kindly make the proper and good siz" | `AGENTS.md` §11 items 57 and 58 |
| The donation card's figures: "₹… raised of ₹… goal" on one row at every width (`campaign-donation-summary.tsx`, `CampaignProgressBlock` is a size container; the figure `clamp(18px, 20.5cqi − 40px, heading size)`, the words `clamp(12px, 4.8cqi, 14px)`, a real space between the two) | Owner, 2026-12-04, with a screenshot of the card: "this is should be in single row … in any device" | One row at 320, 360, 375, 390, 414, 768, 1024, 1280 and 1440 (checked: the figure 18px at 320, about 25px on phones, 30px on a desktop; nothing overflows); `AGENTS.md` §11 item 50 |

Web 1268/1268; tsc, eslint, Prettier clean. Supporters and FAQs measured and checked with axe at 390 and 1440 (nothing found).

## 2026-12-04 — Campaign FAQs in the reference design (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-faqs.tsx`: one panel (as "Recent supporters") with a marigold corner glow; a card per question on the warm surface, the chevron in a marigold-tint disc; the open question's header a deep violet bar with a white question and the chevron in a marigold disc, the answer on white; a pointer tints a closed card marigold. The trigger's classes are separate `cn()` arguments | Owner, 2026-12-04, with a reference FAQ: "faq section design i want this make sure the design should align" | `AGENTS.md` §11 item 58; replaces the 2026-11-29 single list with hairlines. The first build joined class strings with `+`, and Prettier's Tailwind plugin trims the space at each string's end, gluing two classes into one that matched nothing (the open bar showed white on white) — caught on the developer site |

Tests: new `campaign-faqs.test.tsx` (3: a card per question in one panel; one open at a time with the violet bar's and disc's classes each a separate token; nothing without questions). Web 1268/1268; tsc, eslint, Prettier clean. Checked on the developer site at 1440 and 390 (light, dark) with one question open and another under the pointer: axe finds nothing in the section, no errors. E2E not re-run for this change (its specs only find the "FAQs" heading, which is unchanged).

## 2026-12-04 — "Recent supporters" in the reference design; two 320px fixes (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `recent-donors.tsx` rebuilt to the owner's reference: one panel with a faint grid and a marigold corner glow; a full-width pill switch with the chosen side a violet gradient pill; each supporter on their own card with a one-letter disc in one of three tones, the name and the time, and the amount in a white pill | Owner, 2026-12-04, with a reference list ("Donors"): "the second image design impliment same in our website also" | `AGENTS.md` §11 item 57. The site's words kept ("Recent supporters", the time under each name, whole rupees) |
| At 320px the home page was 326px wide and the hero's "Donate to this campaign" was cut by its card — both from Poppins' width: the impact stats' "Communities" could not fit beside its icon in half the row, and the hero button was wider than the slide's text column. Below 380px a stat's icon now sits above its figure and label (`impact-stats.tsx`), and the hero button has 16px sides and the text column no inner padding (`hero-section.tsx`) | Found while checking the e2e's intermittent 320px "no horizontal scroll" failures | The public scan now covers 320px too: nothing scrolls sideways or is cut on any public route at 320, 390, 768, 1024 or 1440 |
| `e2e/campaign.spec.ts` "phone Donate bar": scrolls past the card (to FAQs) before expecting the bar, since the card now comes first and can be on screen as the page opens | The card-first order (entry below) | Same assertions: hidden over the card, shown past it, opens the checkout, "Change" brings the card back |

Tests: new `recent-donors.test.tsx` (4: the site's words in one panel; a card per supporter with a one-letter disc and the amount pill, paise only when present; the switch re-sorts with a violet pill; nothing when nobody has given). Web 1265/1265; tsc, eslint, Prettier clean. Supporters panel checked on the developer site at 390 (light, dark) and 1440: sort works, axe finds nothing in it, no errors. E2E (isolated; campaign, journeys, shell; four projects): 291 passed, 45 failed, 36 skipped — the "phone Donate bar" test passes on tablet and both phones; every failure is one that failed before these changes (the four `campaign.spec` tests, "N / M Donated", the programs listing filters, the cause tile count, the orange button's contrast — one node on each axe page — and "Staff sign-in", each ×4; §9 #69's 320px event row ×1). The intermittent 320px "no horizontal scroll" failures on the home and story pages did not recur.

## 2026-12-04 — Campaign page on a phone: the donation card before the products (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `donation-builder.tsx`: below 1024px, on a campaign with products, the in-page donation card now comes first and the product cards after it; both sit inside a `#give` wrapper (the products section keeps its screen-reader heading and its `ref` for the "Support with products" jump). The card is built once (`renderInlineCard`) and placed before the products, or — without products — after "Choose an amount" as before | Owner, 2026-12-04, with a screenshot of the products above the card: "the place of the donation card should be first then product card replace the place" | On a phone or tablet the ask comes first; "Donate now" links land on the card; from 1024px nothing changes (the card is in the side column) |

tsc, eslint, Prettier clean. Checked on the developer site at 390, 768 and 1440: card above the products below 1024px; `#give` lands with the card in view; "Support with products" scrolls to the products; the Donate bar appears once the card is scrolled past; a campaign without products still has "Choose an amount" first; no errors.

## 2026-12-04 — Campaign page on a phone: no raised-vs-goal bar in the header (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-hero.tsx`: the `CampaignProgress` under the title ("₹… raised of ₹…", the percentage, "N supporters"), shown only below 1024px, is gone | Owner, 2026-12-04, with screenshots of the phone's campaign page and that bar: "the second image content want remove from the mobile view" | Below 1024px the header is photo, tag, title, then location and people in need; the progress is in the donation card further down. From 1024px nothing changes (the bar was never shown there) |

Test: `campaign-hero.test.tsx` +1 (no raised bar in the header). Campaign component tests 65/65; tsc, eslint, Prettier clean. Checked at 390 through the network address the owner's phone uses: no bar in the header, the donation card still shows the progress, no console errors.

## 2026-12-04 — Campaign page: no visible "Choose how you want to help" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `donation-builder.tsx`: the products section's title is no longer drawn; it stays as a screen-reader-only h2 (`sr-only`, `id="choose-products"`), so the section (`#give`) keeps its name, and the product grid's top margin went with it. `SectionHeading` is no longer used there | Owner, 2026-12-04: "remove this text Choose how you want to help" (the sentence under it was removed earlier the same day) | The product cards follow the section links directly |

Donation and campaign component tests 161/161; tsc, eslint, Prettier clean; checked on the developer site at 1440 and 390 (`school-kits-jharkhand`): no visible title, the heading present for screen readers, the section still labelled by it.

## 2026-12-04 — Poppins for the whole website (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `app/layout.tsx`: one `next/font` Poppins at 400/500/600 as `--font-body` (latin preloaded; latin-ext, with the ₹, on demand) replaces Inter and Bricolage Grotesque; `--font-display` is the same face (`tokens.css`), so headings, text, buttons, forms and the admin are all Poppins. 'Poppins Fallback' (Arial with Poppins' metrics) replaces 'Inter Fallback' in `globals.css`. Heading tracking −0.02em (h1, h2), −0.01em (h3) | Owner, 2026-12-04: "kindly apply for whole website"; chose "Everything", "Current weights" and "Admin too" | One typeface everywhere, at the same weights as before (400 text, 500 labels, 600 headings, buttons, figures); `font-bold` still renders at 600 |
| The product cards' 700/800 are now "Poppins Card" (`font-product`): the same Poppins files under their own family name, 700 and 800 only, in `public/fonts` with `@font-face` in `globals.css` (latin and latin-ext); used on the name, price and quantity only. The card's second `next/font` Poppins is gone | Registered as another `next/font` "Poppins", its 700/800 joined the site's family and every `font-bold` (156 uses, most in the admin) would have rendered 700 instead of 600 | The site stays capped at 600; the cards keep the reference's weights |
| Wider-face fixes: an event's Date and Time are as wide as their text and never truncated, the location takes the rest (`event-registration-hero.tsx`: "29 Nov 20…" at 1024px); a story tile's programme name may take two lines (`stories-strip.tsx`: "Women Empowerm…" at 1440px). The admin identity card's canvas text is Poppins 600 (it named Inter), and its wrapper names `--font-body` (it named the long-gone `--font-manrope`) | Found by a scan of every public route at 390/768/1024/1440 for sideways scroll, cut-off one-line text and the header wrapping | Nothing cut off or scrolling sideways on any public route at any of the four widths |

Tests: web 1260/1260 (the product card test updated for "Poppins Card"), UI 18/18; tsc, eslint, Prettier clean. On the developer site: Poppins at 400/500/600 in "Poppins", 700/800 only in "Poppins Card"; home, about, campaign and header checked visually. Admin (isolated copy, signed-in staff): Poppins on eleven admin pages; at 1280px every table fits; at 1024px with the sidebar open the Events, Team, Campaigns and Donations tables scroll inside their box to reach the last column (the page itself does not scroll; Campaigns and Donations were wider than the box in Inter too). E2E (shell, campaign, donations, events; four projects): 179 passed, 21 failed, 12 skipped — the 21 are the same as before the change (the four `campaign.spec` tests ×4, "Staff sign-in" ×4, and §9 #69's 320px event row).

## 2026-12-04 — Product cards in the reference card's font and weights (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Poppins loaded with `next/font` (`app/layout.tsx`: 500–800, `latin` + `latin-ext` for the ₹, not preloaded), a `--font-product` token (`tokens.css`) and `font-product`; `cn()` now knows the project's font families (`display`, `product`, `script`) so a family never collides with a weight | Owner, 2026-12-04, with a reference product card ("40 KG Wood", "Funeral Kit"): "i want the same font and design like font size boldnes"; chose "Same font as reference" | A third face, on the product cards only |
| `campaign-product-card.tsx`: the name 700, "N / M Donated" 500 grey, the percentage 600 violet (was ink), "PRICE" 500 grey capitals (+0.04em), the price 800 in `brand-950` (ink in dark mode), the quantity 700 at 18px, the stepper's − and + at a 3px stroke | The same | The cards match the reference; the one exception to the 600 ceiling (`AGENTS.md` §11 item 54) |

Tests: new `campaign-product-card.test.tsx` (the face, weights and colours); `cn.test.ts` +1 (families keep their weights). Web 1260/1260, UI 18/18; tsc, eslint, Prettier clean. Checked on the developer site at 1440 and 390, light and dark (`school-kits-jharkhand`): Poppins loaded at 500–800, its ₹ in the price.

## 2026-12-04 — Campaign page: no sentence under "Choose how you want to help" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `donation-builder.tsx`: the lead "Select the items you want to support. Your contribution will help us provide immediate relief to those in need." is gone; the heading stays (it names the products section, `#give`) | Owner, 2026-12-04, with a screenshot: "remove this text"; chose "Only the sentence" | The product cards follow the heading directly, on every width |

Donation and campaign component tests 160/160; tsc, eslint, Prettier clean; checked on the developer site at 1440 and 390 (`school-kits-jharkhand`).

## 2026-12-04 — Campaign header: the facts in one row on a phone (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaign-hero.tsx`: the location and "People in need" (and the deadline, when there is one) are a wrapping row at every width, 24px apart on a phone and 32px from 640px; they were a column below 640px | Owner, 2026-12-04, with a screenshot of "Pune, Maharashtra" over "300+ People in need": "make it in single row" | Both facts share one line on every campaign at 390 and 320px (checked on the developer site, all 8 campaigns, no sideways scroll); a third fact that does not fit wraps under them |

Campaign component tests 64/64; eslint, Prettier clean.

## 2026-12-04 — Phone checkout: no keyboard until a field is tapped (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| On a touch screen (`pointer: coarse`) the checkout no longer focuses the first field as it opens; the dialog itself takes focus (no outline), so a screen reader still starts inside it. With a mouse or keyboard the cursor still goes to the first empty field | Owner, 2026-12-04, with a screenshot of the keyboard up the moment the sheet opened: "when i click the donation button the modal open but its focued on the input i dont want it … jab tak input click ka na kare keyboard open na ho" | The sheet opens whole, keyboard down |
| Below 640px the form scrolls as one — title, gift and fields together — with Pay held at the foot (`sticky`) and scroll padding to keep a focused field clear of it; the handle sits centred in a 28px strip | The same screenshot: with the title and gift pinned above and Pay below, the keyboard left the fields no room ("Full name", then Pay) | A tapped field scrolls into view above Pay; from 640px the layout is unchanged |

Tests: checkout +2 (no field focused on a touch screen, the first field with a mouse; the phone form scrolls as one with Pay sticky). `e2e/donations.spec.ts` "opens the checkout as a dialog": the dialog is focused on touch projects, the first field otherwise. Web 1259/1259; tsc, eslint clean. Checked on the developer site at 390 with touch: focus on the dialog at opening; at a 400px-tall screen (the keyboard), Full name, Email and Mobile number each scrolled into view above Pay. E2E (isolated; `donations`, `payment-outcomes`, `campaign`, all four projects): 124 passed, 16 failed, 8 skipped — every donation and payment-outcome test passed, the dialog test included on all four; the 16 are the four `campaign.spec` tests already failing before this change ("Other ways to support", the custom amount field, "offers both ways", the orange button's contrast) on each project.

## 2026-12-03 — Phone: the Donate bar opens the checkout, as a bottom sheet (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The phone's Donate bar (`mobile-donate-bar.tsx`) opens the checkout at once, named "Donate ₹…", whenever the card's own Donate would accept the gift (`canContinue`); "Change" in the checkout then scrolls back to the card with focus on its first amount (`bringCardIntoView`, `onChangeGift`). With nothing the card would accept, it still goes to the card | Owner, 2026-12-03: "in mobile view when we ckick it should opent the form smothly for the info for donation like modal"; chose "Open the form" | One tap from anywhere on a campaign page to the details form; the amount is still chosen only on the card (`AGENTS.md` §11 items 22 and 30) |
| Below 640px the checkout is a bottom sheet instead of a full-screen page: over the dimmed page, a rounded top with a hairline and a handle, as tall as its content up to 92% of the screen; it rises in 420ms on the iOS sheet curve (`sheet-in`, was 250ms) and slides down in 280ms on closing (`sheet-out`, `overlay-out`, new in `tokens.css`) — not when stepping aside for Razorpay. Pulling the handle down more than 96px asks before leaving, as ✕ does | The same; chose "Bottom sheet" over a smoother full-screen page | Reads as a modal on a phone; the gap above Pay is gone. From 640px the centred card and two-column dialog are unchanged and still leave at once |

Tests: checkout +3 (the sheet's shape, handle and closing slide; a short pull settles, a long one asks; "Change" hands the donor to the caller or back to the opener); the bar +1 (opens the checkout, no scroll), and its scrolling test kept for the no-gift case; `e2e/campaign.spec.ts` "phone Donate bar" now opens the checkout from the bar and comes back with "Change". Web 1257/1257; tsc, eslint clean. Checked on the developer site at 390 (light and dark): bar → sheet (734px tall, 110px of page above), "Change" → card in view with focus on ₹500, handle pull → "Wait, your support can still help", leaving slides down with focus back on the bar; reduced motion: no slide; 768: the centred card, no handle. E2E (isolated copy, `campaign`, `shell` and `dashboard` specs, all four projects): 207 passed, 27 failed, 18 skipped on the first run. Six of the failures were this change's — "keeps the donation card in the page" and "gives a campaign without products the same donation card", on tablet and both phones — because the bar's button now has the card's name ("Donate ₹500"); their lookups now look inside the card, with the same assertions (and the same done for "Donate ₹750" in "takes any amount"), and pass on all four projects with the new "phone Donate bar" test (11 passed). The other 21 are not this change: "Other ways to support" (×4), the custom amount label in "offers both ways" (×4), the orange button's contrast in the campaign axe check (×4), "Staff sign-in" (×4), and a new finding, the home page 3px too wide at 320px from one upcoming event row (`DEVELOPMENT_STATUS.md` §9 #69). The copy was installed with `--no-frozen-lockfile`: the committed lockfile does not match `package.json` (§9 #68).

## 2026-12-03 — The phone menu redesigned (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The full-screen menu below 1024px (`site-header.tsx`): the pages in the heading face at 24px on 56px hairline rows with arrows, the current page in violet; Login / Sign up (or My account) and Contact us in one soft panel with matching outline icons on white discs; "Follow us" and the footer's round outline social buttons; Donate now pinned to the foot; a soft round close button; a staggered rise on opening (none under reduced motion). The old solid envelope and solid social marks are gone from the menu | Owner, 2026-12-03, with a screenshot of the menu: "fix this design of the mobile view its not looking good and modern and elegant you can take refrence of the internet and proceed". It replaces the owner's menu design of 2026-10-07 | The menu now has a clear order: pages, then account and contact, then social links, with Donate always in reach. Its behaviour (dialog, focus, Escape, scroll lock) and its links are unchanged (`AGENTS.md` §11 item 56) |

New `components/layout/__tests__/site-header-menu.test.tsx` (5: the pages in order with the current one marked; Login / Contact us in one panel, My account when signed in; the social row and none without links; Donate pinned and to `/campaigns`; focus on Close menu, which closes it). Web 1253/1253; tsc, eslint clean. Checked on the developer site at 390 (light, dark), 375×667 (it scrolls under the pinned Donate) and 768; keyboard focus ring checked. E2E not re-run: the `shell` and `dashboard` specs' menu checks (open, Escape, scroll lock, the Login / My account and Donate links) are covered by names and roles that did not change.

## 2026-12-03 — Home hero: the slides move on their own again, with no visible button (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `HeroCarousel` advances every three seconds (`SLIDE_INTERVAL_MS`; six at first, then three at the owner's word the same day: "make it in 3 second"). No visible play/pause button: the WCAG 2.2.2 control is the rails' keyboard-only `RailPauseToggle` ("Pause campaign slides"), first in the carousel, shown over the photograph's corner only when tabbed to. Held while a mouse or pen is over the carousel or keyboard focus is in it (a click's focus does not hold it); waits while the tab is hidden or the hero is out of view; never moves by itself under reduced motion (no toggle then). The arrows and dots restart the three seconds. Automatic moves are not announced | Owner, 2026-12-03, with a screenshot of the hero: "why the slides is not working for the homepage heros ection it should be automaticly slides" — reversing the manual-only slides of the same morning, while keeping the visible button off ("remove this") | The hero moves like the Featured campaigns rail, on the same terms (`AGENTS.md` §11 items 3 and 55). Nothing in the database or API changed |

`hero-carousel.test.tsx` rewritten (9: hidden slides inert; moves every three seconds and wraps, unannounced; the keyboard-only pause control stops and restarts it; a mouse holds it; keyboard focus holds it; reduced motion: no movement and no control, arrows still work; arrows and dots with wrapping and the announcement; a slide chosen by hand gets its full three seconds; the fade). Web 1248/1248; tsc, eslint clean. On the developer site (two ticked campaigns): moved after six seconds at 1440 and 390, and after about 2.7 seconds from load once set to three; held seven seconds under the mouse; went on when it left; the pause control appeared on Tab in light and dark and paused on Enter; no console errors.

## 2026-12-03 — Home hero: no play/pause button; slides move by hand only (uncommitted, since reversed)

| Change | Reason | Impact |
|---|---|---|
| The hero's play/pause button is gone, and with it auto-play: a slide changes only with the previous/next arrows or a dot. The timer, the hold under pointer and focus, and the reduced-motion pause went too (the fade is now off by CSS under reduced motion) | Owner, 2026-12-03, with a screenshot of the button: "remove this play pause button from homepage hero section"; chose manual slides over keeping auto-play without a way to stop it (WCAG 2.2.2) | Nothing in the hero moves on its own. The other pause buttons on the home page (Featured campaigns rail, publications, testimonials) are untouched |

`hero-carousel.test.tsx` rewritten (4: hidden slides inert; no play/pause button and no movement after a minute; arrows and dots with wrapping and the announcement; the fade and its reduced-motion opt-out). Web 1243/1243; tsc, eslint clean. On the developer site: untouched for 7 seconds the slide stayed; Next moved it; only previous, dots and next under the card.

## 2026-12-03 — Home hero: the ticked campaigns only — no static slide, no label (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The foundation's hard-coded first slide is gone: the children's photograph, "Every child deserves a brighter future", "Donate now", "See our work" and its featured-campaign card, with `public/images/hero-banner-desktop.webp` and `hero-banner-mobile.webp` (deleted; nothing else used them). It was never in the database. The hero is now the ticked campaigns only: several as slides, one as a single card without controls, none as no hero at all | Owner, 2026-12-03: "remove the slide one becuse its in not the campaign i guess its static data so remove it from the databse also" | With nothing ticked the home page opens on the Featured campaigns band. The page's h1 is a visually hidden "Sailent Foundation", always present; slide titles are h2. `heroCampaign()` (the old slide's card) removed with its tests |
| No "Featured campaign" label above the slide titles | Owner, the same day: "why you mention text on the hero section of homepage campaign" | The title opens each slide |
| `e2e/journeys.spec.ts` "giving starts from the campaigns": the home check now requires at least one "Donate now" and that EVERY one goes to the campaigns list or a campaign's own donation panel (`/campaigns/<slug>#give`); it had taken the first one, which was the removed slide's button to `/campaigns` | The hero's general "Donate now" went with the slide; the campaign cards' own "Donate now" buttons remain | Stricter than before (every link, not the first); the `/donate` redirect check unchanged. The home page now has no general "Donate now" to the campaigns list |

Tests: hero rewritten (11: no hero and the hidden title with nothing ticked or open; nothing static left; one card without controls; slides in order, closed passed over, five at most; a slide's content with no label; donors from five up; long titles; no violet, no fade). Web 1246/1246; lint 15/15, tsc clean. **The real flow in the isolated copy:** nothing ticked → no hero, h1 "Sailent Foundation"; two ticked → exactly two campaign slides in order, no label or foundation text; unticked → no hero. Browser specs journeys, shell, anchors, admin-staff, admin-featured: 138 passed, 15 failed before the test change above (the new failure was that test; it then passed on desktop and mobile), the rest from the known list — and two of the known failures (axe on `/` and the public shell's) now pass, their orange button having gone with the slide. Seen on the developer site (two ticked by the owner: "Greener Communities", order 1, and "mountain"): two slides, no label.

## 2026-12-03 — Home hero: slides, several campaigns chosen on each campaign (uncommitted; migration `0045`, not applied to production)

| Change | Reason | Impact |
|---|---|---|
| The hero is slides (`HeroCarousel`): the foundation's slide first (the page's h1), then one slide per campaign ticked "Show in the homepage hero" that is taking donations, in its **slide order**, five at most. Auto-advance every 6s, holding under the pointer or focus; pause/play, previous, dots and next under the card; paused from the start and without the fade under reduced motion; APG carousel semantics | Owner, 2026-12-03: "also admin csn select multiple cmapign for the hero section and that will show in slides type"; chose the foundation first, a slide number on each campaign, auto-play with controls | With nothing ticked (or all ticked campaigns closed) the foundation's slide alone, no controls. All slides share one grid cell, so nothing below moves; on a phone the progress card sits at the foot of a shorter slide |
| Campaign form: "Slide order" appears once the tick is on (cleared when it is off); the admin list's badge reads "Hero slide · N". API: `heroOrder` (0–9999, written, fingerprinted); **any number of hero campaigns** — the one-hero clearing, its audit entries and race handling removed; public `hero=true` ordered by `hero_order` (NULLs last), then newest | Several campaigns, one place to order them | Migration `0045`: drops `0044`'s one-hero unique index, adds `campaigns.hero_order` and a partial index; applied locally (`sailent_dev`, `sailent_e2e`), **not to production** — `0043`, `0044`, `0045` together, before the code |

Tests: new `hero-carousel.test.tsx` (7: first slide shown, the rest hidden and inert; auto-advance and wrap; pause/play; holding under pointer and focus; next/previous/dots with the announcement; nothing announced when it moves by itself; reduced motion), hero rewritten for slides (13), campaign form (3, slide order), API `campaign-edits.spec.ts` hero block rewritten (6: several at once with no other campaign touched; unticked; wrong kinds refused; public order; drafts never shown; `hero=false` refused) — 57/57, public API 51, catalog 63, the developer database's campaigns unchanged after. Web 1251/1251, validation 355, ui 17; lint and typecheck 15/15. Seen on the developer site ("mountain" ticked: two slides) at 1440 and 390 and dark — no sideways scroll, axe: the known orange button only. **The real flow in the isolated copy:** two campaigns ticked with slide orders 2 and 1 → slides Foundation, the order-1 campaign, the order-2 campaign; it moved on by itself after six seconds; Next worked; unticking both left the foundation's slide alone. Browser specs journeys, shell, anchors, admin-staff, admin-featured: 135 passed, 18 failed, all from the known list.

## 2026-12-03 — Home hero: no violet, no fade — a light card with the photograph framed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The hero's deep violet stage is now the light surface (white with a hairline; the dark surface in dark mode): ink headline, grey line, violet overline and "See our work", the orange Donate, a bordered progress card | Owner, 2026-12-03: "remove that voilet design on the homepage hero section design"; chose "Light" | AGENTS.md §11 item 45's violet hero panel removed (the newsletter band keeps its violet); item 55 rewritten |
| The photograph is framed, not blended: its own 16px corners and a clean edge inside the card, no fade, tint or overlay — the left half from 1024px (at least 32rem tall), on top below it, with the words on the plain surface | Owner, the same day: "dont want color on that hero image"; chose "The fade over the photo" to go | The CSS masks of 2026-12-02's "Cinematic blend" are gone; the 60px headline now starts at 1440px so it keeps two lines in the half-width column. The foundation photograph stays cropped from the left (1.09:1 at 1440) |

Tests: hero 12 (a light card, no violet classes, no mask or gradient on the photograph; the headline's ink class beside its size, still guarding `cn()`). Web 1243/1243; tsc and eslint clean. Seen at 1440, 1280, 1024, 768 and 390 and in dark mode, in both modes — the spotlight on the developer's own ticked campaign ("mountain"), the foundation's hero in the isolated copy — no sideways scroll, the card inside; axe: the known orange button only. Browser specs journeys, shell, anchors: 124 passed, 18 failed, all from the known list.

## 2026-12-03 — Home hero: chosen on the campaign itself, not in Settings (uncommitted; migration `0044`, not applied to production)

| Change | Reason | Impact |
|---|---|---|
| **"Show in the homepage hero"**: a checkbox in each campaign's edit form ("Homepage" box). While the ticked campaign is taking donations the hero spotlights it; nothing ticked, or it closed: the foundation's hero. The admin campaigns list marks it "Homepage hero" | Owner, 2026-12-03: "instead of the chose the campaign for hero in setting page should be in the individual campaign only in campaign page"; chose "One tick on the campaign" | Replaces the same day's Settings switch and campaign list: Admin → Settings has no Homepage section again, the `homepage_hero` setting and its schema are gone (the settings code is as committed), and `GET /settings/public` is as before |
| Migration `0044`: `campaigns.is_hero` (false everywhere), a partial unique index allowing one live hero, and the `homepage_hero` settings row deleted. API: `isHero` on the campaign form (written, fingerprinted, audited); ticking it clears any other campaign in the same save, with an audit entry there; two racing saves → 409 "try again"; public `GET /campaigns?hero=true` (within the public statuses) | One at a time, enforced in the save and by the database; an older form of the previous hero cannot take it back (its fingerprint changed) | Hand-written; applied to local `sailent_dev` (verified: column, index, row gone) and to `sailent_e2e`; **not applied to production** — `0043` and `0044` go together, before the code |

Tests: API `campaign-edits.spec.ts` (+6: one hero, taken in the same save and audited; an older form refused; unticked leaves none; a non-boolean refused; public `hero=true` finds it only while public; `hero=false` refused) — 57/57, and the developer database's campaigns (statuses and hero) unchanged after; settings 35, CMS 45, catalog 63, public API 51, campaign summary 10 (per file). Web 1242/1242 (hero rewritten for the tick, 41 with the pick rule; campaign form +3), validation 355, ui 17; lint and typecheck 15/15. **The real flow in the isolated copy:** ticking "Greener Communities" put it in the hero and the list badge on it; ticking "Empower Women Livelihoods" moved the hero there and cleared the first campaign's tick on its own page; unticking brought back the foundation's hero (axe: the known orange button only). Browser specs journeys, shell, anchors, admin-staff, admin-featured: 135 passed, 18 failed, all from the known list.

## 2026-12-03 — Home hero: the administrator chooses the campaign (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Admin → Settings → Homepage: **"Campaign in the hero"** — Automatic (the first featured campaign taking donations) or any active campaign; under it, "Shown in the hero now: …", and a warning when the chosen campaign is not taking donations and is being passed over. The switch is now "Spotlight a campaign in the hero" | Owner, 2026-12-03: "hero section of the campaig in home page should be difrent camapign which admain can select" | Replaces the morning's rule that the campaign was never stored (AGENTS.md §11 item 55 rewritten) |
| `homepage_hero` gains an optional `campaignId` (no migration: the row is JSON, and 0043's value stays valid). The API refuses an id that names no published campaign (422, "Choose a published campaign for the hero."), and `GET /settings/public` serves the chosen campaign's current **slug**, never its id, only while it is publicly visible | An id, because slugs can change; the slug on the public side, so an unpublished campaign's address is never given out | The home page loads the chosen campaign's own data by that slug; `heroCampaign(campaigns, chosen)` shows it while it is taking donations and otherwise falls back to Automatic — the same rule on the Settings screen |

Tests: `homepage-hero.test.ts` (7), `heroCampaign` (+4), hero (+4: the choice spotlit, on the card when off, passed over when paused/ended/at goal, the foundation's hero when nothing is open), settings form (rewritten, 7: switch, "auto" or the chosen id sent, the status lines, the refusal under the list), API `settings.spec.ts` (+2: an unknown campaign refused and nothing saved; a chosen campaign served by slug, not id) — API settings 39/39 and CMS 45/45 per file, the local settings unchanged after. Web 1251/1251, validation 362/362, ui 17/17; lint and typecheck 15/15. **The real flow in the isolated copy:** Automatic showed "Educate Rural Children"; choosing "Empower Women Livelihoods" put it in the hero (1440 and 390; Donate to `/campaigns/women-livelihoods-ranchi#give`; axe: the known orange button only); back to Automatic and off restored the foundation's hero. Browser specs journeys, shell, anchors, admin-staff: 135 passed, 17 failed, all from the known list.

## 2026-12-03 — Home hero: a campaign spotlight, switched in Admin → Settings (uncommitted; migration `0043`, not applied to production)

| Change | Reason | Impact |
|---|---|---|
| Admin → Settings → **Homepage**: one switch, "Spotlight a featured campaign in the hero", with a line naming the campaign it would show now (or saying there is none). Stored as the new public setting `homepage_hero` (`{ showCampaign }`), saved and audited with the rest of Settings | Owner, 2026-12-03: "what i wanted to showcase the cmapaign image in hero section and also that option should be enable from admin portal"; chose a Settings switch and "Campaign spotlight" | Migration `0043` inserts the row, off (hand-written; applied to local `sailent_dev`; **not applied to production** — apply it before deploying the API, or Admin → Settings refuses to open). Shared `homepageHeroSchema` (`packages/validation`); API key list, value schema, public list and Swagger; seed row |
| Switch on: the hero spotlights the first featured campaign taking donations — its cover in the dissolving frame, "Featured campaign", its title as the h1 (a size down past 40 characters), its short description, **"Donate to this campaign"** to `/campaigns/<slug>#give` beside "See all campaigns", and its progress. Off, or with no such campaign: the foundation's hero, unchanged | The same campaign as the hero's card; chosen with "Feature on the homepage" and the featured order, never stored, so it cannot point at a closed campaign | `HeroSection` takes `spotlight`; one rule, `heroCampaign()` in `lib/featured-campaigns.ts`, for the hero and the Settings screen. The one exception to item 39 (owner's choice). Hero card donors from five up, as item 50 |
| `cn()` (`packages/ui/src/lib/cn.ts`) taught the sizes it did not know: `display-hero`, `section`, `control` (added 2026-12-02 without declaring it — my omission), `2xs` | Seen in the spotlight: `cn()` took `text-display-hero` for a colour and dropped `text-white`, so the headline was dark ink on violet | Also restores colours that 2026-12-02's typography pass had let `cn()` drop where `text-control` met a colour class (buttons and links passed `text-control` through `cn`/`Button`). New `cn.test.ts` reads every `--text-*` size from tokens.css, so an undeclared size now fails a test |

Tests: new `homepage-hero.test.ts` (4), `cn.test.ts` (17), settings-form (+4: off/on, what is sent, the named campaign or none), hero (+5 spotlight, the white headline guarded); API `settings.spec.ts` (+2: the value's shape refused, a save served publicly and refused without `settings.update`) and the key lists in it and `cms-communications.spec.ts`. Web 1240/1240, validation 359/359, ui 17/17; lint and typecheck 15/15. API settings specs pass (run per file: two files that both write settings can race on the "changes nothing" check when run together — not changed). **The real flow, in the isolated copy:** Admin → Settings named the campaign, the switch on put it in the hero (1440, 390, dark; headline white; axe: only the known orange button), off brought the foundation's hero back. Browser specs journeys, shell, anchors and admin-staff: 134 passed, 18 failed — the known nine per device, none new.

## 2026-12-02 — Home hero, "Cinematic blend" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The hero is one deep violet stage: the photograph dissolves into the violet (CSS mask, rightward from 1024px, downward below), the headline grows to 60px from 1280px, "Donate now" gains a quiet "See our work" (`/programs`), and a white "Featured campaign" card shows the first featured campaign taking donations with its real progress, raised and goal, donors, and "Give to this campaign" | Owner, 2026-12-02: "make this homepage hero section good and modern elegant looking … reasearch it from the internet"; chose "Cinematic blend" of three directions. Research (agency roundups, fundraising-platform guidance): show a real appeal's progress and the giving action in the hero | `HeroSection` takes the featured campaigns (`page.tsx` and the composed-sections renderer pass them); no card when none is open. The photo stays cropped to its left ~1.4:1 (the banner's right third has the old headline drawn in) |

New `hero-section.test.tsx` (5: the headline and both links; the first donation-taking campaign with its recorded figures and one link; no card when none is open or none at all; "1 donor" and nothing before the first). Web 1231/1231; tsc, eslint, Prettier clean. Seen at 390, 768, 1024, 1280 and 1440px and in dark mode: two-line headline from 1024px, the card inside the stage, no sideways scroll, the photo frame at most 1.40:1. Axe contrast on `/`: only the known orange button. **Browser tests (isolated copy, fresh build):** journeys, shell and anchors, desktop + mobile — 124 passed, 18 failed, the same nine per device that failed before this change (orange-button contrast on four pages; "N / M Donated", the cause tiles, "All categories" twice, "Staff sign-in"); anchors all pass. `.impeccable/config.json`: the design hook's `broken-image` ignored for the test's `next/image` stub only.

## 2026-12-02 — Event pass: the seal kept inside its box (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The pass's QR box follows its own width (`@container`, `@min-[12rem]`): narrow, the QR on top and the seal beside "VALID ENTRY" under it; wider, the QR and the seal side by side as before. "VALID ENTRY" never wraps | Owner, 2026-12-02, with a screenshot: "fix this alignment of this VERIFIED SAILENT PASS VALID ENTRY" — beside the details the box is ~180px, the QR and seal need 194px, so the seal ran off the edge | Registration screen on a laptop: stacked. Phone (full width) and print: unchanged. Checked at 640, 720 and 1100px and in print media |

Event tests 33/33; tsc, eslint clean. Found while doing it: the contact form's `@[22rem]:grid-cols-2` is Tailwind v3 syntax that v4 never generates, so email and phone never sit side by side (`DEVELOPMENT_STATUS.md` §9 #67; not changed).

## 2026-12-02 — Typography: "Calm and confident" across the public site and donor pages (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Nothing heavier than 600: `font-bold`, `font-extrabold`, `font-black` replaced by `font-semibold` (295 classes, 85 files) | Owner, 2026-12-02: "where it should be bold or light … modern and elegant"; chose "Calm and confident" (public site and donor pages) | On Inter text no visible change (only 400/500/600 are loaded, so 700–900 already rendered at 600 — measured). On Bricolage headings, which had been 600, 700, 800 or 900 for the same role, every heading is now 600. Logo marks (spotlight publications, payment marks) kept as drawn |
| One section-title size: `--text-section` retuned to 26–34px and used for every public and donor section heading; `SectionHeading`'s `size` prop removed | The same kind of heading was 30, 32, 34, 36, 38 or 44px from page to page | Homepage bands, About, campaign and program pages, events, programs, team. The admin does not use the token |
| One eyebrow: 49 small-capital labels moved to the overline (12px, 600, +0.08em) | Seven styles (11–14px, 500–800, 0.04–0.2em tracking) | Home, About, stories, events, donor pages, checkout, product cards |
| Sizes snapped to the scale: 13.5 → 14px, 15px text → 16, 17px card titles → 18, 10–11px labels → 12, 13px → `text-caption`; sign-in and sign-up inputs 15 → 16px (no iOS focus zoom), labels 14px at 500; a `text-control` step (15px) named for button labels | 161 off-scale sizes on the public site (impeccable type scan) | 65 remain, all deliberate: the design-preview page, the event pass, logo marks, date tiles, large figures, the sign-in welcome lockup, the checkout pills |
| Headings of 14px and under in Inter (footer columns, blog sidebar, small panels); paragraphs, list items and quotes wrap `pretty` | Bricolage is a display face; at 14px it read fussy beside Inter labels | Footer, blog sidebar, receipt, registration panels |
| `DESIGN.md`: the frontmatter and Do's said headings were Inter and a Don't forbade a second typeface — corrected to Bricolage headings; Section title, Control and Overline roles; The One Weight Rule | Contradicted item 45 since 2026-12-01 | `AGENTS.md` §11 item 54 |

Web 1226/1226 (10 snapshots updated: the button's `sm:text-control` and the campaign card's title and caption tokens, nothing else); tsc (web, ui), eslint, Prettier clean. Checked at 390, 768, 1024 and 1440px: no page scrolls sideways, no heading overflows (the blog's screen-reader-only h1 flagged, as before). **Browser tests (isolated copy, fresh build, 2026-12-02):** anchors, blog-article, campaign, dashboard, donations, events, journeys, payment-outcomes, phase-9 and shell, desktop + mobile — 283 passed, 27 failed, 35 skipped. Each failure was read: 10 are axe `color-contrast` on the orange action button (white on #EB6A1F, 3.17:1, at 12pt and 10.5pt, sizes and weights unchanged by this pass); 15 look for things already gone ("Other ways to support" and its custom amount, "N / M Donated", "All categories", the cause-tile count, the admin sign-in heading "Staff sign-in", which reads "Sailent Foundation" since `8996520`); 1 (the dashboard's axe check, desktop) passed when run again. The signed-in donor dashboard seen at 1440 and 390: no sideways scroll.

## 2026-12-02 — Checkout: "We never see your card details." removed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The line under Pay reads "Secured by Razorpay" alone (its second sentence, shown from 640px, removed) | Owner, 2026-12-02: "We never see your card details. remove this" | One line at every width. A new test checks the line and that "card details" does not appear; donation tests 91/91; tsc, eslint clean; seen at 1440 and 390 |

## 2026-12-02 — Checkout summary: the owner's reference card (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The checkout's summary (from 1024px) rebuilt to the owner's reference: one card with an 80px photo, a marigold "CAMPAIGN" eyebrow, "Change" and the title; an inner "Donation summary" box with the total, the lines, **"Donation amount"** and, under a dashed rule, **"Total payable"**; the assurances as one row of small marigold-tint pills inside the card. The side panel is 28rem (was 24rem), the dialog up to 64rem | Owner, 2026-12-02, with a reference card: "instead of gift it should same like the first image donation amount and also copy the first iamge design impliment" | "Your gift", "Amount of your choice", "Total / One-time donation" and the icon tiles are gone. Not copied: the reference's "Platform support" fee line (no fee is charged) and "Verified campaign" badge (no record behind it). Below 1024px unchanged |

Two tests updated to the new labels and the pill row (they also check that no fee line or "verified" claim appears); donation tests 90/90, web 1225/1225; tsc and eslint clean. Seen at 2× pixel density: 1440 light and dark, 1280 and 1024 light — one pill row, nothing overflowing.

## 2026-12-02 — Checkout options: one row each (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| "Give anonymously" and "Claim 80G tax relief" are a box and a label only, ticked or not; the explanation lines under them removed; "We report your PAN in our Form 10BD filing; you then receive Form 10BE." moved under the PAN fields that ticking 80G opens | Owner, 2026-12-02, with a reference: "the text of mine checkbox should same in single row and minimal" | The note that a receipt still shows an anonymous donor's name is no longer on the checkout. Two tests changed to the new rows; donation tests 90/90, web 1225/1225 |

## 2026-12-02 — Field focus: brand border and a soft halo (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `Input`, `Textarea`, `Select`: focus is a brand 1px border and a 4px `primary/15` halo (was a 2px outline); error red, valid teal, the same way | Owner, 2026-12-02, with a reference of a focused field: "the border line of the input box design i want same" | Every text field and select, public and admin |
| A field with `aria-invalid` alone is drawn in its error state (`inError`) | Found while checking it: the checkout's invalid email showed violet, because only `hasError` drew red | The checkout's and other `fieldErrorProps` forms' invalid fields are now red |

Web 1225/1225 (+1 for `aria-invalid`; the error-ring test and one snapshot updated for the new classes); tsc, eslint, Prettier clean. Seen at 2× pixel density: the checkout's name field (light, dark), an invalid email, the contact form's message box.

## 2026-12-02 — Checkout close button: violet hover (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The dialog's close buttons (form and "not completed") share `CLOSE_BUTTON`: a soft violet circle (`primary/10`) and a violet × under the pointer | Owner, 2026-12-02, with a screenshot of the ×: "add hower color in this cross button" | Seen at 2× pixel density, light and dark |

Donation tests pass; tsc, eslint, Prettier clean.

## 2026-12-02 — Checkboxes thinner and smaller (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `Checkbox`: 18px (was 20px), a 1px outline (was 1.5px), a 12px tick at a heavier stroke | Owner, 2026-12-02, sending the reference again with a screenshot from a retina screen, where the 1.5px outline drew three device pixels thick | Matches the reference's thin box; checked at 2× pixel density, light and dark |

Donation tests pass; tsc, eslint, Prettier clean.

## 2026-12-02 — Minimal checkboxes (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `Checkbox`: 4px corners, a 1.5px light outline (new token `--control-border-soft`, the lightest grey at 3:1 or more), brand on hover, a bold white tick on the brand fill; the checkout's own size/corner override removed | Owner, 2026-12-02, with a reference: "the box of tick is minimal and looking good i want same" | The checkout's two options. Seen unchecked and checked at 1440 (light, dark) and 390px |

Web tests pass; tsc, eslint, Prettier clean.

## 2026-12-02 — Checkout: the icon row made small and minimal (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The assurance tiles lose their white boxes: a 28px tinted circle (14px icon) over a one-line muted label each | Owner, 2026-12-02, with a screenshot of the tiles: "make it small and minimal and clean its too big" | About half the height; the same three facts and colours. Seen at 1440 in light and dark |

Donation tests pass; tsc, eslint, Prettier clean.

## 2026-12-02 — Checkout: the assurances as a row of icon tiles (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Under the summary, three small tiles in one row — violet shield "Secure payment", orange receipt "Email receipt", marigold gift "80G tax relief" (only when offered; two across otherwise) — in place of the ticked list | Owner, 2026-12-02, with a screenshot of the list: "instead of this can you use some kind of icons in same row that look modern and elegant" | Each label on two balanced lines so the tiles read alike. Seen at 1440 in light and dark |

Donation tests pass (the compact-summary test now checks the tiles, their icons and the row width); tsc, eslint, Prettier clean.

## 2026-12-02 — Checkout dialog: "Compact summary" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Summary: a 56px photo beside the title (was an 8:5 cover), the gift and total, and a ticked list ("Secure payment via Razorpay", "Receipt by email", "80G tax relief" when offered) instead of pills; 24rem column, dialog up to 60rem. Form: "We'll email your receipt. No account needed." under the title; light round close button; no notes under Email and Mobile; "Secured by Razorpay. We never see your card details." | Owner, 2026-12-02: "does not look good and modern? the design you can take refrence from the internet best design"; chose "Compact summary" | One clear path from review to Pay, as checkout guidance advises; about 520px tall at 1440×900, the whole dialog on screen. Payment logic untouched |

Checkout tests 14/14 (+2: the compact summary and ticked list; the line under the title and no field notes); web 1224/1224; tsc, eslint, Prettier clean. Seen at 1440 (light and dark) and 390px with the dialog open, no payment started. Browser tests: `donations.spec.ts` and `payment-outcomes.spec.ts`, desktop and mobile, 40/40.

## 2026-12-02 — Payment marks colourful again, no hover effect (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The donation card's payment marks in their own colours at all times; the grey `quiet` tone (and its colour-on-hover) removed from `PaymentLogos` | Owner, 2026-12-02, with a screenshot of the coloured row: "kindly remove the hower from this it should be look like same clourful" | Razorpay, UPI, Visa, Mastercard and RuPay as before the redesign; one line at 1440 and 390px; nothing changes under the pointer |

Donation tests pass; tsc, eslint, Prettier clean.

## 2026-12-02 — Donation card redesigned: "Clean and focused" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| One large "raised" figure with "of ₹… goal", the bar and "N donors · N% complete"; amounts as a 3-across (or 2-across) grid of 44px chips with no repeated figure; "Total amount" only with products; 48px Donate; "Secure payment via Razorpay" over grey payment marks (`PaymentLogos tone="quiet"`); "Share"; two assurances (80G, email receipt); no dividers but one; title kept for screen readers | Owner, 2026-12-02: "doest it look good and modern? the design you can take refrence from the internet best design"; chose "Clean and focused" | The chosen amount appeared four times, there were four headings and three rules, the coloured marks out-shouted everything but Donate, and "secure" was said twice. Same information, calmer. Not shorter, despite the option's estimate: the roomier grid, the 48px Donate and the padding take back the space saved (545px tall at 1440px for an amount-only campaign, about as before); it still fits a laptop window |

Web 1222/1222; tsc, eslint, Prettier clean. Seen at 1440 and 390px: an amount-only campaign, a product campaign, a basket with items, and dark mode. Browser tests: the three that found the card by its title now find `[data-donation-card]`; the payment marks are grey but not faded (faded, they failed the contrast check); what still fails predates this change (`DEVELOPMENT_STATUS.md`).

## 2026-12-02 — Donation card: WhatsApp, Facebook and Instagram share buttons (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The "Share campaign" pill replaced by "Share this campaign" and three round buttons — WhatsApp, Facebook, Instagram (`campaign-share.tsx`); `ShareButton` removed | Owner, 2026-12-02, with a screenshot: "instead of the Share campaign it should be the icon for share cmapign whatsapp, facebook, insta" | WhatsApp and Facebook open their own share pages with the campaign's public address; Instagram, which has no share link, opens the phone's share sheet, or copies the link and says to paste it into Instagram |

Tests: new `campaign-share.test.tsx` (9: order and labels, links and new tab, encoding, Instagram on a computer, on a phone, a closed sheet, no sheet, a blocked clipboard, the card's public address); web 1222/1222; tsc, eslint, Prettier clean. Seen on the campaign page at 1440 and 390px: one line, under the payment methods.

## 2026-12-02 — Checkout: violet consent links, no underline (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| "By donating, you agree to our Terms of use and Privacy policy": both links violet (`text-primary`) and semibold, no underline at rest (underlined on hover), each kept on one line (`CONSENT_LINK`, `donation-checkout.tsx`) | Owner, 2026-12-02, with a screenshot: "kindly remove the underlone of the term of use and privacy policy and also make the color voilet" | The weight, not the colour alone, sets the links apart from the grey line. Seen in the open checkout at 1440 and 390px. **Then, the same day ("remove the underline on hover for both"):** no underline on hover either; the pointer darkens the violet (`hover:text-primary-hover`) |

Donation tests 79/79; tsc, eslint, Prettier clean.

## 2026-12-02 — Donation policy page removed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `app/(public)/donation-policy/` (page and test) deleted; `/donation-policy` → `/terms` (permanent redirect); removed from the footer's legal row (`legalNav`), the sitemap, the terms' §3 ("What we can accept … set out in our donation policy") and the donation success page ("Read our donation policy"); the plain `LegalPage` template, used by nothing else, removed | Owner, 2026-12-02: "remove this page donation-policy" | Legal pages: privacy policy and terms of use. The terms (§3–§5) still cover giving, receipts and 80G; the page's FCRA and restricted-gift lines are on no page now |

Web 1213/1213 (the page's 3 tests went with it; the terms test now checks there is no donation-policy link); tsc, eslint, Prettier clean. Checked on the dev server: the redirect (308 → `/terms`), the footer's legal row at 1440 and 390px, the sitemap.

## 2026-12-01 — Upload edge cases tested; four fixed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Page check: an empty file is refused; a photograph with no declared type is judged by its extension (none: left to the server); a name that is only ".mp4" reads as having no extension, as on the server (`extensionOf`) | Owner, 2026-12-01: "now test all the edge cases" — the page must never refuse what the server takes, nor pass what it refuses | A real JPG from an app that sends no type is no longer wrongly refused |
| Video: a QuickTime MOV renamed `.mp4` (`ftyp` brand `qt  `) is refused | It passed the first-bytes check and does not play in every browser | — |
| Tests: page check +18, video upload +17, component behaviour +9 (`upload-edge-cases.test.tsx`), API media +2 (10 MB + 1 byte → 413; empty → 422), browser `e2e/admin-upload-specs.spec.ts` 25 on every upload form | Edge cases, at every layer | Web 1216/1216; API media/storage 71; browser 50/50 (25 × 2) in the isolated copy |

Found, not changed: `e2e/admin-media.spec.ts` "refuses an upload clearly when storage is not configured" fails — outside production the API now stores uploads on local disk (`StorageService.isConfigured`, commit `c0c8c25`), so the 503 it expects never comes (`DEVELOPMENT_STATUS.md` §9 #66).

## 2026-12-01 — Admin uploads say their formats, size limit and best dimensions (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `lib/admin/upload-specs.ts` and `UploadSpecNote`: under every admin upload, the formats, the limit and the best size for where the file is shown (landscape 1920 × 1080 / product 1200 × 900 / portrait 1200 × 1500 / video 1920 × 1080, under 2 min); a refused file is said in the browser before it is sent | Owner, 2026-12-01: "kindly mention the size and the type of format also you decide the size and format that will good fit" | Media library, cover picker (story, programme, blog, event, product), campaign cover, gallery and video, team photo. A dropped file of the wrong type is now said, not silently ignored |
| Campaign video: MP4 or WebM only (was MP4, WebM, OGG, MOV, or any `video/*`), checked by the file's first bytes; stored extension follows the content | The two formats that play in every current browser; the content was not inspected | MOV and OGG uploads are refused with a line on exporting as MP4 |
| Team photo field accepts JPG, PNG or WebP (was any image type, which the server then refused) | Matches the server | — |

Tests: new `upload-specs.test.ts` (20, including a check against the API's limits), video upload 13 (6 new refusals), product form +3, campaign form +2, team form +3; web 1172/1172; tsc, eslint, Prettier clean. Not seen in a browser: the admin needs a staff sign-in.

## 2026-12-01 — Stories page: no disc or leaf spray beside the featured story (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The pale disc and the outlined leaf spray behind the featured story's text (shown from 1408px) removed from `featured-story.tsx`; the unused `OutlineLeaves` drawing removed from `stories-decor.tsx` | Owner, 2026-12-01, with a screenshot of them: "remove this from the stories page" | The panel is the badge, title, summary, place and date, and "Read full story" only. Seen at 1440 and 1536px |

Story tests 6/6; tsc, eslint, Prettier clean.

## 2026-12-01 — "View all / View more campaigns" and the pause control get the hover fill (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `sweep-fill` on the home page's "View all campaigns" pill, `ViewMoreLink` ("View more campaigns", home and campaigns page) and `RailPauseToggle` (the rails' keyboard-only pause control, now a brand-outline pill when shown). `hover:brightness-95` removed from the pills; the arrow inherits the label colour | Owner, 2026-12-01: "View more campaigns and Pause featured campaigns / View all campaigns — these button have the same animation" | Left-to-right brand fill, white label and arrow, on each. Hovered in the browser (the pause control after tabbing to it) |

Web 1138/1138; tsc, eslint, Prettier clean.

## 2026-12-01 — The hover fill runs left to right (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `sweep-fill` anchored left (`background-position: left center`): the brand fill now grows from the left edge to the right | Owner, 2026-12-01: "animation should be left to right in button" | Every button with the sweep; nothing else changes. Seen mid-sweep in the browser |

## 2026-12-01 — Every unfilled bordered button fills from the right on hover (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| New `sweep-fill` utility (`tokens.css`); `Button` `secondary` and `outline` use it; 27 hand-made buttons too (About ×4, "Read full story", "Share campaign", footer ×2 and contact social buttons, blog share buttons, donor dashboard ×9, event pass, admin upload ×5 and gate ×2) | Owner, 2026-12-01, with screenshots of "Explore our programs" and "Meet all team members": "all the background are not colored have the same hover effect like doantion button" | The same right-to-left brand fill, white label and icon, on every unfilled bordered button. Selection controls (chips, tiles, filters, tabs) keep their own hover. Three snapshots updated |

Found by loading the public pages at 1440 and 390px and listing every bordered link or button with no fill; the donor dashboard and admin, which need a sign-in, from the source. Each public one hovered in the browser: filled 100%, label and icons white. Web 1138/1138; tsc, eslint, Prettier clean.

## 2026-12-01 — Brand outline buttons fill from the right on hover (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `Button` `secondary`: on hover the brand colour sweeps in from the right edge to the left (300ms, `background-size` on a right-anchored background image) and the label turns white; instant under reduced motion. The campaign card's `CTA_MOTION` now transitions `background-size`, `color` and `border-color` too | Owner, 2026-12-01, with a screenshot of "Donate now": "background change from right to left on every this kind of button" | Every brand-outline button (about 65 places, public and admin). Two snapshots updated for the classes |

Web 1138/1138; tsc, eslint, Prettier clean; axe on `/` and `/campaigns`: only the known orange Donate label. Seen mid-sweep and filled in light and dark at 1440px.

## 2026-12-01 — Admin dashboard: a campaign stopped at its goal is not counted as open (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `campaigns.open` on `GET /admin/dashboard` excludes active campaigns stopped at their goal; new `campaigns.stoppedAtGoal`; a "needs attention" line for them | Owner, 2026-12-01: "change this also" | The dashboard's "Campaigns open for donations" matches the public Active list |

Tests: `donations.spec.ts` 93/93 (1 new), web 1138/1138.

## 2026-12-01 — A campaign stopped at its goal now says so; foreign-payment line softened (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `goalStopReached` and `GOAL_MET_REASON` in `@sailent/validation`; `donationAvailability` gains a `goal` argument and a `goal-met` state. The API's campaign detail and list (which now carries `stopAtGoal`), the `status=open`/`closed` filters and the programmes' open-campaign counts all use it; the checkout's refusal calls the same function (same condition, same words) | Owner, 2026-12-01: "you foundout a bug fix it". A campaign set to stop at its goal said "Goal reached — This campaign is still accepting donations" and offered Donate, while the checkout refused | Its page shows "This campaign has reached its goal" (green banner, progress kept, "See open campaigns") instead of the donation card; its card has no Donate button; it is listed under Closed, not Active; programmes do not count it as open |
| Donation policy: "A payment made from a foreign card or account is marked as international in our records for our finance team to review." (no promise to return it) | Owner, same day: "we are not return any donationa fater donation kindly re write and make soften" | — |

Tests: validation 355 (5 new), web 1138 (3 new), API `public-api.spec` + `donations.spec` 143 (5 new: detail state, open/closed lists, the list field, the checkout refusal with no payment order). The admin dashboard's count followed the same day (entry above).

## 2026-12-01 — Donation policy: four statements rewritten to what the platform does (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| "What we cannot accept": give only with an Indian UPI ID, card, netbanking account or wallet; a foreign payment is marked as international and the donor is contacted to return it (was "disabled at checkout") | Owner, 2026-12-01: "yes you can rewrite the statmenet that you point out". The checkout blocks no foreign instrument | The returning of a foreign payment is a commitment the text now makes |
| "How funds are allocated": the page says when a goal is reached; a campaign may stay open; one set to stop at its goal refuses further gifts before payment (was "the campaign page states in advance what happens to additional funds") | No page states that; `stopAtGoal` refuses before the Razorpay order | — |
| "Restricted gifts": a gift goes to the chosen campaign and items, no further restriction (was "restricted to a program or a district") | There is no restricted-gift option | — |
| "Receipts and 80G": PAN and postal address, the donation's name matching the PAN, at checkout or later from the donation's page (was "PAN or another accepted identification number") | Checkout and the claim page take a PAN only | Date now 1 December 2026 |

Found, not fixed: a stop-at-goal campaign that has reached its goal still shows "This campaign is still accepting donations". Donation policy tests 3/3.

## 2026-12-01 — Account line, "Last updated" promise and Donation policy notice corrected (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Privacy policy "Your account": "…or with your first donation" (event registration removed); same in `apps/web/PRODUCT.md`, AGENTS.md §11 items 27/43 and the `/sign-up` comment | Owner, 2026-12-01: "kindy correct these 1, 2,3 points". A guest event registration creates no account | The policy says only what the platform does |
| Privacy policy §11 and terms §12: "The new version will be posted on this page." (no "revised 'Last updated' date") | Same; the pages show no date since earlier that day | No promise the pages do not keep |
| Donation policy approved: no draft notice (`LegalPage` `approved` prop); its date stays | Same | Four of its statements are not made true by the platform; reported to the owner (`DEVELOPMENT_STATUS.md` §9 #65) |

Tests: privacy 9/9, terms 6/6 (both now check the whole page), new Donation policy 2/2.

## 2026-12-01 — Palette and type: violet leads, marigold highlights, Bricolage Grotesque headings (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Brand colour green → violet (`--brand-*`, `--brand-600` #6A3CC4); marigold highlight tokens; orange soft/ink tokens; violet-tinted neutrals; dark theme on violet-black | Owner, 2026-12-01: "only green color use the most my prefernce is yellow, voilet, orange … make the website looking good user trusthworthy"; chose "Violet leads" | Every primary role (buttons, links, tabs, focus, admin) is violet; Donate stays orange; green only in the logo and success marks (`AGENTS.md` §11 item 45) |
| Headings in Bricolage Grotesque, body in Inter (`app/layout.tsx`) | Owner chose "Distinct heading font" | h1–h6 and `font-display` change face site-wide; the admin keeps Inter |
| 12px corners, a soft violet-tinted card shadow at rest, 3px hover lift | "the cards edges fonts you hava analise" | Cards read as lifted surfaces rather than flat outlines |
| Progress bars, the `brand` badge and eyebrow pills marigold; home hero text panel and newsletter band deep violet; icon rows cycle violet / marigold / orange; campaigns banner and "Active" badge off mint | Bring the three chosen colours into the page | Snapshots updated for the colour classes; `lib/brand-colours.ts` mirrors the new values |

Web unit 1132/1132; tsc, eslint clean; axe on 13 pages (light) and 7 (dark): only the known orange Donate label. Isolated e2e not run.

## 2026-12-01 — Privacy policy and terms: no "Last updated" date (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The "Last updated 1 December 2026" line removed from both pages' intro card; `LegalCardsPage` no longer takes `updated` | Owner, 2026-12-01, with a screenshot of the line: "remove this from both page" | Each intro card is the page name, the heading and one sentence. The plain template (Donation policy) keeps its date |

Open: privacy policy §11 and terms §12 still say an update will carry "a revised 'Last updated' date"; both texts are approved, so the owner was asked before changing them. Page tests 15/15; tsc, eslint and Prettier clean; axe clean.

## 2026-12-01 — Privacy policy and terms: cards a fifth wider (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `LegalCardsPage` at most 53rem wide: the intro and section cards are 768px on a laptop, against 640px | Owner, 2026-12-01: "the privacy policy and term of use page card width 20 percent more" | Both pages; phones and tablets unchanged (full width). Lines of text are longer |

Measured at 1440, 1024, 768 and 390px: 768 / 768 / 720 / 358px, no sideways scroll. Page tests 15/15; tsc and Prettier clean; axe clean.

## 2026-12-01 — Footer: "Blog" in the Information column (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `footerNav` (`lib/site-config.ts`): Information is About us, Blog, Contact us, Privacy policy | Owner, 2026-12-01, with a screenshot of the column: "add blogs button link here make sure the order should after about page" | Desktop and phone footers. Labelled "Blog", as in the header's navigation |

tsc, eslint and Prettier clean; seen at 390 and 1440px. AGENTS.md §11 item 13 amended.

## 2026-12-01 — Terms of use approved; draft notice removed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/terms` shows no "Draft" notice (`LegalCardsPage`'s `approved`) | Owner, 2026-12-01, with a screenshot of the notice on the terms: "remove this" | Recorded as the owner's approval of the terms text (AGENTS.md §11 item 44). The Donation policy keeps its notice |

The terms' tests 6/6 (one now checks there is no draft notice); tsc, eslint and Prettier clean.

## 2026-12-01 — Terms of use rewritten to the owner's structure, in the privacy policy's design (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/terms` follows terms the owner supplied from a peer NGO: an intro card and fourteen numbered sections, each in its own card (`LegalCardsPage`) | Owner, 2026-12-01: "i want it also kindly tweak the content it should align with our website … the design should be like privacy policy page" | Replaces the six-section draft of 2026-09-19, whose event-waitlist promise was false |
| The wording is this site's, checked against the code | Terms state what this platform does | Out: other NGOs and NGO partners, campaign submissions, volunteers, suggested amounts, WhatsApp, logistics, analytics, the source organisation's name and contacts |
| "Your 80G certificate" → "Your 80G claim"; the receipt is not an 80G certificate; Form 10BE follows the annual Form 10BD filing | AGENTS.md §10; matches the Donation policy | No tax-exempt claim, no tax advice |
| §7 Refunds and failed payments: the owner's own terms, plus "If you pay for an event and we cannot give you a place, we refund that payment" | §10's "no refund terms until the owner provides them" is met; the paid-event refund is what the platform does (item 35) | Refunds are still made by staff in the Razorpay dashboard |
| `WriteToUs` in `legal-page.tsx`: the "write to … at … or use the contact page" line, shared by the privacy policy and the terms | One source for who to write to (Admin → Settings) | The privacy policy's text is unchanged (9/9) |

Still marked "Draft" until the owner approves it. New `terms/__tests__/page.test.tsx` 6/6; web 1132/1132 (133 files); tsc, eslint and Prettier clean; axe on `/terms`, `/privacy-policy` and `/donation-policy`: no violations; seen at 390 and 1440px. No isolated Playwright run for this content change. AGENTS.md §10 (refund rule) and §11 item 44; SECURITY.md (Razorpay refund page); `DESIGN.md`.

## 2026-12-01 — Sign-in and sign-up: no logo; a designed welcome (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The round logo mark removed from both pages; "Welcome to" small and grey, "Sailent Foundation" large and bold (two lines from 1024px), the tagline as three soft green pills with dots (`AuthWelcome` in `auth-shell.tsx`) | Owner, 2026-12-01: "remove the logo from the both page design this text"; chose "Big heading + 3 pills" | Reverses the logo added that morning. Both pages still fit one laptop screen; on phones the welcome is shorter, so sign-up fits a 390×844 screen in production with room to spare |

Web 1126/1126; tsc, eslint and Prettier clean; axe on `/sign-in` and `/sign-up`: no violations; seen at 390 and 1440px and in dark mode. No isolated Playwright run for this change (the fit checks were re-measured on the dev server).

## 2026-12-01 — Sign-in and sign-up fit one screen (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| From 1024px the welcome (logo mark, "Welcome to Sailent Foundation", tagline) stands beside the card; below that it stays above it, smaller (`auth-shell.tsx`) | Owner, 2026-12-01: "both login and signup screen should be in same screen dont need to scroll" | Stacked, sign-up was 981px tall; it is now about 500px. Named before acting: AGENTS.md §11 item 27 had the welcome above the card |
| Tighter spacing: 44px fields (were 48px), a 22px heading, smaller gaps and paddings (sign-in and sign-up forms and pages) | Same | — |
| Sign-up's code step folds the three details into one line, "Code sent to …" with "Change details?" | Same | The step is no taller than the first |
| The privacy line inside the sign-up card removed | Same; the site footer links the policy | — |
| E2E: `/sign-in` and `/sign-up` each "fit a 1280×720 window at both steps, without scrolling" (`dashboard.spec.ts`, desktop) | So it stays true | — |

Measured on the dev server, with the development banner: both pages, both steps, fit 1280×720, 1366×657 and 1440×789; sign-up at 1024×640 is 15px over only because of the banner. Phones: sign-in fits every size checked in production; sign-up fits 390×844 in production and scrolls a little on smaller phones. Web 1126/1126; typecheck, lint and Prettier clean. E2E (isolated copy): `dashboard.spec.ts` signed out, four projects, 50 passed and 6 skipped (the fit checks run on desktop only); signed in, desktop, 13/13.

**Local data repaired the same day.** The full API test run at about 12:26 IST had left test values in the local `sailent_dev` organisation settings (contact, social links, registration details). They were written back from the audit log's values of just before that run (the PAN from the owner's own About page) and the site showed them again within its five-minute cache. See `DEVELOPMENT_STATUS.md` §5.

## 2026-12-01 — Sign-up form (name, email, phone); the logo on sign-in and sign-up (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/sign-up` is a real form: Full name, Email address, Phone number, then a 6-digit emailed code (`components/auth/sign-up-form.tsx`, steps "Details" then "OTP") | Owner, 2026-12-01: "complete the sign up page with field name, email , phone"; chose "Email code first" | Replaces the page that explained there was no separate sign-up (2026-10-08). No password |
| API: `POST /auth/donor/signup/request` and `POST /auth/donor/signup/verify` (`AuthService.requestSignUpCode`, `verifySignUp`; schemas in `auth.dto.ts`) | The account is opened only once the code proves the mailbox | Purpose `donor_signup`; the sign-in code's limits and protections; `source = 'signup'`. No migration |
| An address that already has an account gets the same answer and a sign-in code, and is signed in with its record unchanged | Owner chose "Same screen, sign in": the form does not reveal who is a donor | — |
| A new address gets fixed email wording with no name (worker: `purpose: 'sign_up'`, subject "Your Sailent Foundation sign-up code", send-log label "Sign-up code") | Nothing a visitor types reaches an inbox that has not been confirmed | — |
| Sign-in's code check moved into `consumeDonorCode`, shared with sign-up | One implementation of the attempt limit and single use | Sign-in behaves as before (auth 19/19, account security 35/35) |
| The logo mark on a 64px white disc above "Welcome to Sailent Foundation" on sign-in and sign-up (`auth-shell.tsx`) | Owner: "Welcome to Sailent Foundation redesigned with logo"; chose "Logo mark on top" | Reverses the 2026-11-23 "no logo block" (AGENTS.md §11 item 27) |
| Sign-in: "If … has an account, a 6-digit code is on its way" (was "matches a donation"); "Enter the email address of your account" | Accounts now come from sign-up as well as donations and event registrations | — |
| Privacy policy, "Your account": "an account is opened when you sign up with your name, email address and mobile number, or with your first donation or event registration" | Approved by the owner the same day | Still approved; no draft notice |

Tests: API `signup.spec.ts` 10/10 (new), `auth.spec.ts` 19/19, `account-security.spec.ts` 35/35; worker 103/103 (one new: the sign-up email); web 1126/1126 (132 files; new `sign-up-form.test.tsx` 4/4, privacy policy 9/9); typecheck and lint across the repository 15/15 each; Prettier clean. E2E (isolated copy, fresh build): `dashboard.spec.ts` signed out, four projects, 48/48 (a new end-to-end sign-up that lands signed in on the dashboard, and an accessibility check of `/sign-up`); signed in, desktop, 13/13. axe on `/sign-in` and `/sign-up`: no violations. Seen at 390 and 1440px and in dark mode.

## 2026-12-01 — Privacy policy approved; draft notice removed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The privacy policy shows no "Draft" notice (`LegalCardsPage`'s new `approved` option, set on `/privacy-policy`) | Owner, 2026-12-01, with a screenshot of the notice: "remove this approve the privacy policy content" | The section cards follow the intro card. Terms of use and Donation policy keep their notice (not approved) |

The policy's tests 9/9 (one new: no draft notice); web 1122/1122; tsc, eslint and Prettier clean; axe: no violations. AGENTS.md §11 item 43 and the `SECURITY.md` checklist record the approval.

## 2026-12-01 — Privacy policy: two lines removed; no underline on its links (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Section 1's "Past volunteer applications" and section 4's "Hosting, database, file-storage and error-monitoring providers" removed | Owner, 2026-12-01: "remove this" | The records and the providers remain; the policy no longer names them |
| The policy's links ("contact page", and the email when one is entered) are brand green and semibold with no underline at rest; underlined under the pointer (`LEGAL_LINK`) | Owner: "remove the under line of contact page" | Semibold keeps them from being marked by colour alone |

The policy's tests 8/8 (they now check both removals and the link's style); web 1121/1121; tsc, eslint and Prettier clean; axe on `/privacy-policy`: no violations.

## 2026-12-01 — Privacy policy: a shorter intro card (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The intro card is a badge row ("Privacy policy", "Last updated 1 December 2026"), a one-line h1 "We collect only what we need.", and one sentence | Owner, 2026-12-01, with a screenshot of the card: "kindly fix this design and the content is to much" | The card is about 225px tall at 1440px, against about 425px; the four-line heading, "Here is exactly how it works." and the separate name line are gone. What the long heading listed is in sections 1 and 2 |
| The badge names the page (it said "Privacy-first giving"); the date sits beside it | One name for the page, said once | `LegalCardsPage` no longer takes a `badge`; `intro` is one sentence |

The policy's tests 8/8; web 1121/1121; tsc, eslint and Prettier clean; axe: no violations; seen at 320, 390, 768 and 1440px. AGENTS.md §11 item 43 and `DESIGN.md` amended.

## 2026-12-01 — Privacy policy: the owner's card design (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/privacy-policy` uses a new `LegalCardsPage` layout: an intro card (badge "Privacy-first giving", the promise as the h1, two sentences, "Privacy policy · Last updated"), the draft notice, then each of the eleven sections in its own card with a brand-green heading | Owner, 2026-12-01, with a reference image: "like this design" | Replaces the single card of the same day. No grey hero band on this page |
| The reference adapted: green for its purple and amber, sentence case for its Title Case, Inter, no grid or wash, no resting shadow; lists indented without bullets as in the reference | The site's brand and rules (`DESIGN.md`) | The wording is unchanged (AGENTS.md §11 item 43): still no 80G certificate promise, no refund terms |
| `LegalPage` (Terms, Donation policy) unchanged in look; its `card` option removed (unused); the draft notice and section rendering shared by both layouts | One template, two layouts | — |

Web 1121/1121 (131 files; the policy's tests now check the intro card and the eleven section cards, 8/8); tsc, eslint and Prettier clean; axe on `/privacy-policy`, `/terms` and `/donation-policy`: no violations; seen at 390, 768 and 1440px and in dark mode. No isolated Playwright run.

## 2026-12-01 — Privacy policy: the content in a card (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The policy's "Last updated" line and its eleven sections sit in one standard card; the draft notice stays above it (`LegalPage`'s new `card` option, on for `/privacy-policy`) | Owner, 2026-12-01: "in privacy policy page content wrap in card" | Surface white, hairline, 16px corners, no shadow; 24px padding on a phone, 40px from 1024px. Terms and Donation policy are unchanged (no card) |

Web 1120/1120 (131 files; one new test for the card); tsc, eslint and Prettier clean; axe on `/privacy-policy` and `/terms`: no violations; seen at 390, 768 and 1440px and in dark mode.

## 2026-12-01 — Footer: "Privacy policy" in the Information column (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `footerNav` (`lib/site-config.ts`): Information is About us, Contact us, Privacy policy | Owner, 2026-12-01, with a screenshot of the column: "in footer here add that privacy policy page link" | Desktop and phone footers. The legal row under the footer still lists Privacy policy, Terms of use and Donation policy, so the link appears twice in the footer |

tsc, eslint and Prettier clean; seen on the dev server at 390 and 1440px. AGENTS.md §11 item 13 amended.

## 2026-12-01 — The privacy policy rewritten to the owner's structure (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/privacy-policy` follows a policy the owner supplied from a peer NGO: an opening promise and eleven numbered sections | Owner, 2026-12-01: "this is the content a ngo use i want use that kindly tweak the contetnt if needed then keep it in privacy policy page" | Replaces the eight-section draft of 2026-09-19 |
| The wording is this site's, each statement checked against the code | A privacy policy states what this platform does | Out: other NGOs' campaign requests, a platform support amount, SMS and WhatsApp, logistics, analytics and marketing cookies. In: emailed sign-in codes, event passes, the contact form's mobile number, the newsletter, profile photographs, past volunteer applications |
| "send your 80G certificate" → "record your 80G claim"; no refund wording | AGENTS.md §10: a receipt is not an 80G certificate; no refund terms on the site | — |
| No retention period stated | The old page's eight years, three years, fourteen months and thirty days were never the organisation's | Decide them before launch |
| "Cookies and analytics" says there are none beyond sign-in and the saved theme | The old page said analytics load after consent; no analytics exist | Closes `DEVELOPMENT_STATUS.md` §9 #25 |
| Who to write to: the email in Admin → Settings, else the contact page | Never a demo or another organisation's address | Locally no email is entered, so it points to the contact page |
| `LegalPage`: labelled list items, rich paragraphs, paragraphs after a list | The policy's "Donor details: …" lines and its email link | Terms and Donation policy unchanged |

Still marked "Draft": the organisation approves the final wording, with legal advice. New `privacy-policy/__tests__/page.test.tsx` 6/6; web 1119/1119 (131 files); tsc, eslint and Prettier clean; axe on the dev server: no violations.

## 2026-12-01 — The FAQ page removed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/faq` removed: `app/(public)/faq/page.tsx` and its loader `lib/content/faqs.ts` deleted | Owner, 2026-12-01: "dont want that faq page remove"; chose "Public page only" | `/faq` redirects permanently to `/contact` (`next.config.ts`); out of the sitemap |
| The footer's "FAQ" link removed (`lib/site-config.ts`; desktop and phone footers) | It opened the removed page | Information is About us and Contact us |
| "View all FAQs" removed from a campaign's FAQ heading (`campaign-faqs.tsx`) | Same | A campaign's own FAQs stay on its page |
| Admin → FAQs kept, with a notice that its questions are not shown on the website; its wording no longer mentions `/faq` | The owner kept the screen; staff must not expect an answer written there to appear | The `faqs` table, the API (`GET /faqs`, `admin/faqs`) and the `faq.*` permissions are unchanged |
| E2E: `/faq` opens the contact page and no page links to it (`admin-cms.spec.ts`); the FAQ entries removed from the sweeps in `journeys.spec.ts`; the FAQ category test removed from `anchors.spec.ts` | Tests of a page that no longer exists | — |

Web 1113/1113 (130 files); tsc, eslint and Prettier clean. On the dev server: `GET /faq` → 308 `/contact`; no link to `/faq` on `/`, `/contact`, `/campaigns`, `/about` or a campaign page; the sitemap does not list it; a campaign page still has its own FAQ section. E2E (isolated copy, fresh build): `admin-cms.spec.ts` desktop 11 passed, 2 failed (both new FAQ tests pass; the two failures are the known admin-wording ones); `journeys.spec.ts` quality, accessibility, contact and the h1/title sweeps on all four projects 72 passed, 12 failed (all twelve are the white-on-orange Donate button's contrast, 3.17:1, on `/`, a campaign and a story — the owner's recorded exception; `/contact` has no violation); `anchors.spec.ts` 6 passed, 1 skipped, 1 failed then passed on re-run; `campaign.spec.ts` and `shell.spec.ts` desktop 26 passed, 7 failed (three contrast checks; "Staff sign-in", known; three campaign tests that look for "Other ways to support" in the donation card, which this change does not touch).

## 2026-12-01 — Contact page: no underline on the email and phone number (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The email and the phone number in the details card are brand green and semibold with no underline at rest; it appears under the pointer (`VALUE_LINK` in `app/(public)/contact/page.tsx`) | Owner, 2026-12-01: "remove the underline from the email and mobile" | They stand alone in their labelled panels, so links inside running text keep their underline (`DESIGN.md`, Underlined Link Rule) |

The same WCAG checks the e2e suite runs (axe, wcag2a/2aa/21a/21aa), run against the dev server at 1280, 390 and 320px: no violations. eslint and Prettier clean. The isolated Playwright run was not repeated for this one-class change.

## 2026-12-01 — Contact form asks for a phone number; migration `0042`; narrower cards, no FAQ line (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The contact form has a required **Phone number** where it had the "What is this about?" menu (`contact-form.tsx`) | Owner, 2026-12-01: "add Phone Number * instead of this"; chose "Indian mobile" | An Indian mobile, with or without +91 or a leading 0 (the shared `phoneSchema`), checked in the browser and by the API |
| Migration **`0042_contact_message_phone`**: `contact_messages.phone varchar(10)`, nullable, CHECK `^[6-9][0-9]{9}$`; journal entry; `schema/communications.ts` | The number has to be stored | Written by hand (AGENTS.md §5). Applied to local `sailent_dev` and, by `db:prepare-e2e`, `sailent_e2e`. **Not applied to production** (`DEPLOYMENT.md` §6b) |
| `contactSubmissionSchema` requires `phone`; `submitContact` stores the ten digits; the web action sends it | Same | A message without a phone number, or with one that is not an Indian mobile, is a 422 and nothing is stored |
| The staff notification email shows "Phone:"; Admin → Messages shows it as a `tel:` link | Staff can ring back | Messages received before today have no number and show none |
| New messages are filed as "General question" | The form no longer offers a subject | The `subject` column and older messages are unchanged |
| "We use your name, email and phone number only to reply to this message." | The line must say what is collected | — |
| The line "Looking for something specific? See the frequently asked questions." removed from the details card | Owner: "remove this" | The card ends with "Follow the work" |
| The two cards together take 80% of the page width from 1024px, centred, never under 52rem | Owner: "20 percent less width of both card" | 1088px against 1360px at 1440px wide; the full 20% from about 1120px wide |

Tests: validation 350/350 (the schema's new phone cases); API `cms-communications.spec.ts` 45/45 (three new: no phone or a bad one is refused and nothing stored, the database refuses a malformed number, staff see the number); worker 102/102 (the email carries the number, and leaves the line out of an older message); web 1113/1113. Typecheck and lint clean across the repository (15/15 tasks each); Prettier clean. E2E (isolated copy, fresh build, `db:prepare-e2e`): `journeys.spec.ts -g contact` 12/12 on all four projects; the one-h1 and unique-title sweeps 2/2; `admin-cms.spec.ts` on desktop 10 passed, 2 failed — the contact form test passes (phone typed, stored, shown to staff), and the two failures are the known ones against changed admin wording (`DEVELOPMENT_STATUS.md` §9 row 38), not from this change. `database.spec.ts` 30/31 locally: "leaves the statutory registration numbers unset" fails because the local `sailent_dev` holds registration details the owner entered in Admin → Settings.

**Open, for the owner:** apply `0042` to production before deploying; the privacy policy does not yet say what the contact form collects.

## 2026-12-01 — Contact page: a stronger heading, shorter cards, lifted (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The heading is one two-tone line at the large display size: "Get in touch." in ink, "We're here to help." in the brand green; under it "For donations, receipts, partnerships or documents. We answer within three working days." | Owner, 2026-12-01, on seeing the reference layout: "the header text design … should be more something" | Up to 60px (48px before); two lines on a phone |
| Both cards about a fifth shorter: tighter panels, a detail and its note on one line where there is room, the address on one line, 44px fields (48px before), a three-line message box that still grows | "the crads height make 20 percent less in height" | 606px against 760px at 1440px wide; 715px against about 870px at 1024px |
| Both cards carry the elevated shadow at rest (`Card variant="elevated"`) and start 25px higher | "make the card more upfront" | This page's own exception to the Only-What-Floats Rule, as on the sign-in card |

At 1440px the heading and both cards now end at about 910px (1090px before). Web 1112/1112 (130 files), tsc, eslint and Prettier clean. E2E (isolated copy, fresh build): `journeys.spec.ts -g contact` 12/12 on all four projects (layout, no horizontal scroll, axe); the one-h1 and unique-title sweeps 2/2 and the `admin-cms.spec.ts` contact-form test 1/1 on desktop. Checked by eye at 320, 390, 768, 1024, 1280 and 1440px and in dark mode.

## 2026-12-01 — The contact page in the owner's reference layout (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/contact` rebuilt to a reference image: a centred heading, then a details card beside the form card, both one height (`app/(public)/contact/page.tsx`) | Owner, 2026-12-01, with a screenshot of a peer's contact page: "i want of the contatc page design layout like this" | Replaces the "Split" layout of 2026-11-30 and the two-card variant below |
| Details card: the foundation's name with the logo mark in a soft panel; each detail (Registered office, Phone, Email, Response time) in its own panel with a round green-tint icon; "Follow the work" in a soft panel with round social buttons; one line to the FAQ | The reference's left card | Panels inside a card and icon discs are this page's own exception (AGENTS.md §11 item 41) |
| Form card (`contact-form.tsx`): "Send a message" badge, "Tell us how we can help", the privacy line; 48px fields with leading icons; email and subject side by side; a donor note panel; full-width "Send message →" | The reference's right card | Fields, checks and `submitContactMessage` unchanged |
| The site's brand kept: green where the reference is purple and amber, Inter, sentence case, hairline cards, no glow or shadow | As the owner's earlier references were adapted (items 30, 32) | No orange on the page |
| Not taken: the reference's "Phone number" field and LinkedIn button | The form and API hold no phone number (a schema decision); LinkedIn was removed site-wide (item 13) | — |
| The inside pages' badge moved to `components/sections/hero-eyebrow.tsx` (`HeroEyebrow`); `interior-hero.tsx` imports it | The client form needs the badge without importing the hero | The heroes render the same (`interior-hero.test.tsx` 10/10) |
| The old lead is split: "We answer within three working days." under the heading, the donation-reference sentence in the form's note | The reference's note panel | Headings "Send us a message" and "Where to find us" are gone |

Web 1112/1112 (130 files), tsc, eslint and Prettier clean. E2E (isolated copy, fresh build): `journeys.spec.ts -g contact` 12/12 on all four projects (layout, no horizontal scroll, axe); `admin-cms.spec.ts` contact-form test 1/1; About, Events and programme page checks 6/6 on desktop. Checked by eye at 320, 390, 768, 1024, 1280 and 1440px, in dark mode, with field errors and after sending. The logo mark's file has a white ground, so its disc is white in both themes.

## 2026-12-01 — Contact page: the heading and details in a card too (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| From 1024px the heading and the organisation's details share one card, matching the form's card (`app/(public)/contact/page.tsx`) | Owner, 2026-12-01, with a screenshot of the left column: "kindly add these into card also" | Two standard cards side by side, 24px apart (32px from 1280px), the same height |
| Below 1024px the heading stays on the page and the details are a card of their own under the form | The page's order (heading, form, details) is kept for reading and tabbing | — |
| The details' rows set label beside value by the card's width (a container query), not the screen's | The left card is too narrow for both at 1024px | Label over value on a phone and at 1024px |

Web 1112/1112, tsc, eslint and Prettier clean. Checked by eye at 320, 390, 768, 1024, 1280 and 1440px and in dark mode; the two halves of the left card meet with no gap, and both cards share their top and bottom edges at 1024, 1280 and 1440px. E2E: see `DEVELOPMENT_STATUS.md` §2.

## 2026-11-30 — The contact page redesigned: "Split" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/contact` is the heading and the organisation's details beside the message form (`app/(public)/contact/page.tsx`) | Owner, 2026-11-30: "make the contact page modern and elegant … align with the website design"; chose "Split" from three layouts | The form is on the first screen from 1024px; on a phone the order is heading, form, details (the form used to come last, after about 1,300px) |
| The inside pages' badge and heading (`HeroEyebrow`, exported from `interior-hero.tsx`) replace the tinted `PageHero` band | The page now reads like About, Programs, Events and Stories (AGENTS.md §11 items 25, 38) | No tinted band, colour wash, icon tiles or shadow at rest |
| The details are a ruled list (Email, Phone and hours, Registered office, Response time), then "Follow the work" as 44px social circles and one line to the FAQ | They were a loose icon list, a sunken card and text links | The address is two lines; email and phone have a 44px tap area |
| The drawn "Illustrative map" removed | Owner chose "Remove it": it was a picture standing in for a map | No `MediaFrame` on the page |
| `contact-form.tsx`: name and email side by side when the card is at least 32rem wide; the shared destructive `Alert` for a refusal; the shared loading button; "Message sent" as a titled status; the card takes the left column's height | Part of the redesign | Fields, checks, wording and the server action are unchanged |
| New `components/forms/__tests__/contact-form.test.tsx` (4) and an e2e test in `journeys.spec.ts` ("contact puts the form first…") | The form had no unit test | — |

Web 1112/1112 (130 files), tsc, eslint and Prettier clean. E2E (isolated copy, fresh build): `journeys.spec.ts -g contact` 12/12 on all four projects (layout, no horizontal scroll, axe); `admin-cms.spec.ts` "the contact form stores the message and staff can find it" 1/1. Checked by eye at 320, 390, 768, 1024 and 1440px, in dark mode, with errors and with keyboard focus. AGENTS.md §11 item 41 and `apps/web/DESIGN.md` ("Contact page") record the design.

## 2026-11-30 — About page: no PAN, 12A, 80G or CSR-1 numbers (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The About page's "Check us before you give" list no longer shows the PAN, Section 12A, Section 80G or CSR-1 registration | Owner, 2026-11-30: "remove these from everywhere of public pages", with a screenshot of the four rows | The list is the registered name, type, registration number, date of registration and office |
| Kept, by the owner's choice the same day | The donor's receipt screen after paying and the receipt PDF still print the PAN, 80G, 12A and registration numbers (AGENTS.md §11 items 15, 16; a donor needs them for an 80G claim); the About hero's "12A registration · 80G registration" facts and the event pass's "Section 12A & 80G Registered NGO" name the registrations without numbers | — |
| Admin → Settings' "Statutory registration" note says where each number now appears | It said the About page showed them | — |
| `e2e/journeys.spec.ts` "about carries the identifiers…" now checks that the four rows are absent and "Registered name" is shown | It required the 12A and 80G rows | — |

The numbers stay in Admin → Settings and in `GET /settings/public`, which checkout's 80G offer and the receipt screen read; only the About page stopped showing them. E2E `journeys.spec.ts -g about` 16/16 on all four projects (isolated copy). Web 1108/1108, tsc, eslint and Prettier clean. The served `/about` contains none of the four labels or their values.

## 2026-11-30 — No LinkedIn link anywhere on the site (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `toOrganisation` (`apps/web/src/lib/content/organisation.ts`) leaves LinkedIn out of the organisation's social links, whatever Admin → Settings holds | Owner, 2026-11-30: "remove the linkedin icon link button", then chose "Everywhere on the site" | No LinkedIn in the desktop footer, the phone footer, the header's phone menu, the contact page's "Follow the work" list or the structured data's social profiles. The saved setting is not changed. |
| LinkedIn removed from the development demo links (`lib/demo-org.ts`) | The demo should match the approved footer | The footer shows Facebook, Instagram, YouTube |
| Three tests in `lib/__tests__/organisation.test.ts` | A saved LinkedIn link, the demo links, and LinkedIn as the only saved link (empty, with no demo fallback) | — |

Web 1108/1108, tsc, eslint and Prettier clean. The served home, contact and about pages contain no "linkedin". The footer was checked at 390, 768, 1024 and 1440px.

## 2026-11-21 — Visual polish Phase 5: quality bar

| Change | Reason | Impact |
|---|---|---|
| Featured rail: no `scroll-smooth` and no card entrance animation | Chrome recorded no Largest Contentful Paint on the homepage (Lighthouse performance 0) | Home performance 95 |
| Logos with `sizes="220px"`; hero images `fetchpriority=high`; header logo not high priority | Logos downloaded at 3840px; the hero competed for bandwidth | Campaign page performance 84 → 97 |
| Admin dashboard grid columns `min-w-0` | Sideways scroll at 360px | — |
| Story cards in the campaign strip: decorative image alt | Lighthouse "redundant alt" | — |
| Snapshot tests for the key components (22) | Brief, Phase 5 | Unintended visual changes fail review |
| `docs/design-system.md` rewritten; acceptance table in `docs/design-audit/README.md` | Brief, Phase 5 | — |

Lighthouse (mobile): home 95/96/100/100, campaign 97/96/100/100, donate 97/100/100/100 (performance/accessibility/best practices/SEO), CLS 0. Web 611/611. e2e (desktop, mobile, 320 px) 409 passed, 51 failed, identical to the Phase 4 run: no new failure (the remaining ones predate the visual polish work, plus the desktop home axe check on the Donate orange).

## 2026-11-21 — Visual polish Phase 4, batches B and C: the rest of the site

| Change | Reason | Impact |
|---|---|---|
| Home hero: photograph cropped to its own side + live-text headline, one line, one orange "Donate now" | Owner's choice; brief | The baked-in orange headline is gone from view; text follows tokens and dark mode |
| "Why give here" trust section on home, from Admin → Settings records only | Owner: recorded facts only (`AGENTS.md` §10) | Registration / 80G / 12A items appear only when set |
| One brand tone for every cause; cause tiles neutral with a brand selected state; mint/pastel washes on listings, stories, events and dashboard mapped to the brand tint | Brief (no colour discs); §11 item 1 colours only | One accent hue per page |
| Sentence case across public pages, dashboard and admin (fixed copy only) | Brief, Phase 4 | e2e and unit test strings updated to match |
| Articles: 680px column, 18px body; story timeline and quote card neutral | Brief, Phase 4 | Blog posts and stories |
| Impact strip, dashboard stat discs and "Your impact" card on neutral/brand tokens; greeting without the highlighted name | Brief, Phase 4 | — |

Tests: web 589/589; e2e 409 passed, 51 failed; the two new ones are the desktop home axe checks on the hero's orange Donate button (owner's 3.17:1 exception).

## 2026-11-21 — Visual polish Phase 4, batch A: the donation journey

| Change | Reason | Impact |
|---|---|---|
| Campaign hero: plain facts with muted icons (no discs); raised vs goal in the hero below `lg` | Brief, Phase 4 | Phones see the progress before the products |
| Phone Donate bar, shown only while the in-page donation card is off screen; its button brings the card back | Brief, Phase 4 (sticky Donate on mobile) | Never covers the card or a focused field (`AGENTS.md` §11 item 22) |
| "Our goal" is one stat block: goal, raised, donors, people helped, with the brand bar | Brief, Phase 4 | Replaces the "Our goal" and "Your impact" cards; only recorded figures |
| Placeholder and duplicate campaign text hidden (admin form labels; support text repeating the story) | Brief, Phase 4 (the "mountain" bug) | `components/campaigns/campaign-copy.ts` |
| Sentence case on the campaign page, donation card, checkout and "Donate now" site-wide | Brief, Phase 4 | e2e text updated to match |
| Checkout summary is a standard border-first card; the custom-amount panel is neutral | Brief, Phase 4 | — |

Tests: web 589/589 (8 new); e2e 411 passed, 49 failed (Phase 3: 406/52), none new; 2 new e2e for the phone bar.

## 2026-11-21 — Visual polish Phase 3: component polish

| Change | Reason | Impact |
|---|---|---|
| Button: 8px corners at every size; sm 36px (44px hit area on touch), md 44px, lg 48px; press scales to 0.98; new neutral `outline` variant; one focus ring | Owner chose 8px (supersedes that part of `AGENTS.md` §11 item 7) | Every button on the site; Login is now a quiet outline button |
| Input, Select, Textarea: hover, brand focus, red ring on error, new teal valid state with a check, `₹` prefix | Brief, Phase 3 | The donation builder's "Other amount" uses the prefix |
| Badges one 24px pill size; progress 8px brand bar easing over 500ms; tabs with a brand underline; accordion `list` variant with 250ms open/close | Brief, Phase 3 | FAQs (campaign and /faq) are one card with divided rows |
| Cards border-first: no shadow at rest; only clickable cards lift | Brief, Phase 3 | Campaign "About" cards lose their pastel icon tiles |
| Campaign card simplified: whole card a link, one quiet "Donate Now", one programme tag, plain figures, brand bar, a smaller status pill | Owner (`AGENTS.md` §11 item 2) | /campaigns, home and programme pages |
| Header: active link underlined in the brand, translucent blur when scrolled; phone menu's Donate in the action orange | Brief, Phase 3 | — |
| Footer simplified (desktop and phone): no bars, no script, no botanical corners, neutral social circles, quiet tagline; links and structure unchanged | Owner (`AGENTS.md` §11 item 13) | — |
| Section headers: brand eyebrow, no decorative rules or highlighted words | Brief, Phase 3 | Home, About, programmes, campaigns |
| Amount chips: brand border, tint and a check when selected; the total and figures in the text colour, bars in the brand | Brief, Phase 3 | Campaign donation card, product cards |
| `/dev/ui-states`: a component gallery, light and dark side by side | Owner's review | — |

Tests: web 581/581 (Button sizes and variants, Input prefix and states, the accordion list, the simplified card). E2E (isolated copy, desktop/mobile/320): 406 passed, 52 failed (Phase 2: 393/61); no new code failure. Contrast failures left are the Donate orange (owner's exception).

## 2026-11-21 — Visual polish Phase 2: green brand, Inter only, colours on tokens

| Change | Reason | Impact |
|---|---|---|
| `primary` is the brand green `#1E7B24`; new `action` token and `Button variant="action"` (orange `#EB6A1F`) on Donate and conversion buttons only | Owner's colour roles (`AGENTS.md` §11 item 12) | Login, nav, tabs, badges, progress, links and admin turn green; Donate stays orange |
| Plain grey neutrals; success is teal; dark theme from direction 2; neutral shadows; `surface-inverse` for always-dark grounds | Owner's Phase 1 choice | No peach borders or orange-tinted shadows |
| Inter only (400/500/600); Manrope and Caveat retired | Owner: type B | Fewer font files; headings 600 with negative tracking |
| One focus ring, `::selection`, thin scrollbar, anchored sections clear the sticky header | Brief, Phase 2 | Base layer in `tokens.css` |
| Hard-coded colours mapped to tokens: hex 606 → 91, palette classes 1,327 → 3, `rgb()` 52 → 2 | Brief, Phase 2 | Dark mode and any later palette change reach every page; the remainder is listed in `docs/design-audit/README.md` |

Tests: web 574/574, including the new token contrast test (light and dark) and the Button colour-role test. E2E (isolated copy, desktop/mobile/320): 393 passed, 61 failed, against 380 and 77 before. Every remaining failure was already failing; 21 accessibility checks now pass. Also fixed: the dashboard loading skeleton's role, and the checkout "no tax id" test, which the FAQ default had broken.

## 2026-11-21 — Visual polish: audit, owner decisions, two design directions

| Change | Reason | Impact |
|---|---|---|
| Visual audit report and style inventories (`docs/design-audit/`, `4e10f47`) | Phase 0 of the visual polish brief | 34 font sizes, 606 hard-coded colours, orange used for every role, invented press and quotes, all recorded |
| Press marks and testimonial quotes hidden on the home page (`lib/content/hidden-sections.ts`) | Owner: they are invented (`AGENTS.md` §10) | Components kept, to be switched back on with real, consented quotes; `AGENTS.md` §11 items 3 and 6 |
| `AGENTS.md` §11 item 12 reversed: orange only for Donate and one primary conversion CTA per page | Owner | Owner chose direction 2: logo green `#1E7B24`, Inter only, success a distinct teal with an icon. Donate orange to be picked from three. Applied in Phase 2; nothing changes visually until then |
| `/dev/design`: two directions (logo blue with Manrope headings; logo green with Inter only), light and dark, with contrast checks | Phase 1: the owner chooses before any token changes | Development only (404 in production); no change to live pages |

Tests: web 538/538; isolated copy: no sideways scroll on `/dev/design` at 320–1440 px; the home e2e asserts the press and testimonial sections are gone.

## 2026-11-28 — The owner's decisions on the gate and the event pages (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The gate admits only from **two hours before the start until the end of the day the event ends** (India time), for a published event that is not cancelled or completed. One rule, `gateWindow` (`packages/validation`): verify-pass answers `gate_closed` with the reason, check-in refuses with 409, the desk and the check-in scanner say it before anyone scans, the hub's card says when scanning opens | Owner's choice. A pass could be admitted a week early or a month late, and a test scan counted as a real admission the attendance sheet could not undo | `AGENTS.md` §11 item 36. Nothing is stamped outside the window; the lookup still shows whose pass it is |
| No programme on any public event page: no card chip, title pill, photo badge or "Category" row; the /events search no longer matches programme names | Owner: the field left the event form, so a label nobody can edit is hidden. The stored programme is kept | §11 item 33 |
| `text-2xs` defined as a theme size, 12px / 1.35 | The gate screens used it, but it was never defined, so their small print rendered at 16px | §11 item 34; `docs/design-system.md` |
| The permission catalogue's note on "sensitive" and the attendee list's comment corrected | Owner: no password re-check for attendee lists (the gate reads them every 5 s). The notes claimed a re-check that never existed | §11 item 37; `SECURITY.md` |
| One admin role kept; a "Gate staff" role is to come before helpers scan | Owner's choice | §11 item 37; nothing built |
| Safari: Escape on the donation checkout returns focus to Donate | Safari does not focus a clicked button, so the dialog had nothing to return to; found by the WebKit e2e run | §11 item 30 |
| The desk's guest-list chips count people | The tabs and header counted people, the chips bookings ("All" with the cancelled ones) | §11 item 34 |
| e2e: the sign-in probe uses a fresh unknown address per project and run | One fixed address met its own 3-codes-per-15-minutes limit on the fourth project | — |
| From the independent review: while the gate is shut the desk's Admit and Check In are disabled with the reason; a failed check-in shows on the guest list; the chips read All · Pending · Checked in and list everyone they count; the check-in scanner's badge follows the window; the window wording names another year; the notice is the house Banner (red for cancelled) and announces the opening; after the window a lookup still says who was admitted | 11 confirmed findings (1 refuted, its useful part done anyway) | §11 items 34, 36 |
| Three hub tests pinned to their fixture's day | They depended on the real date and would have failed from 2 December 2026 | — |
| `text-display-xs` (check-in scanner) replaced by defined sizes; `sm:text-display-sm` (testimonials heading, never effective) removed; a guard test for undefined custom text sizes | The same silent fallback as `text-2xs` | Testimonials heading unchanged; §9 #58 |
| /events loading skeleton without the programme chip; e2e guard for no programme on events | Review | §11 item 33 |

After the review fixes: web 855 (103 files), validation 328, full API 1,016 passed / 2 known failures; Playwright gate + events on 4 projects 36/36.

Tests: typecheck and lint 15/15; web 846; validation 327 (+7 `gateWindow`); API events 66/66 (+4 for the window). Full API run: 1,013 passed and 4 failed — the 2 known ones, plus a blog search (400) and the impact donor count, which pass alone (92/92) and failed only with all suites running at once. Playwright in the isolated copy (gate, donations, dashboard, events, journeys and phase-9 × 4 projects): 371 passed, 25 failed (exactly the known set), 24 skipped. The Safari focus test and the 320px sign-in probe now pass; `gate.spec` passes 12/12 with the window.

## 2026-11-27 — The gate: correct numbers, screens that keep up, and the rules under simultaneous actions (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Gate hub: **Events active** = today's and upcoming (published, not cancelled or completed, not over before 00:00 IST); **People booked** and **Admitted** counted in people on those events; per-card "admitted / booked" and "pending entry" from the same numbers; "Earlier events" list; "Today" badge instead of "Live" on every event | Owner: "check the data … is correct or mismatch"; chose "today and upcoming". It counted three finished events, "Total admitted" read a field the list never sent (always 0), and admitted counted bookings against registered people | `AGENTS.md` §11 item 34 |
| API: the events list and an event's counts return `admitted` (people), the SQL twin of `isPassAdmitted` | The hub had no admitted figure to show | Same rule as the gate's own per-pass verdict |
| Hub re-reads every 10 s (`GateHubLive`, JSON through the BFF); the scanner asks every 5 s for bookings changed since its last answer (`useGateCatchUp`, `updatedSince` on the registrations list, 15 s overlap, through the BFF — not a server action, which would queue a check-in behind it). One scheduler for both (`useVisiblePoll`) | Owner: "make sure this data update frequently because of the scan process"; chose 10 s / 5 s | Other gates' admissions and cancellations reach every desk: list, counters, and the lookup card ("already admitted" / "cancelled"). Visible tab only, no overlap, backoff, "Offline" shown; stops and says why when signed out or refused |
| The hub does not use `router.refresh()`; a failed read keeps the last numbers ("Reconnecting…"), a failed first read says so instead of 0 / 0 / 0 | Found by the review of this work: in Next 16 a failed refresh becomes a full-page load — on dropped venue Wi-Fi, the browser's offline page | e2e: reads aborted for 20 s, the hub stays, then recovers by itself |
| The check-in action revalidates nothing; the desk reads its starting time once | Any revalidation inside an action re-renders the calling page: each admission re-read the event and the guest list and restarted the desk's catch-up, so a busy desk never caught up | Fewer API calls per admission against the venue's shared limit |
| Both scanners survive a request that never comes back: "No connection: … NOT admitted. Try again.", and the camera keeps reading | A rejected action left the desk "busy" until a reload (also at HEAD) | The failed admission is shown under the card, not only heard |
| Cancelling a booking locks it (after the event, the order `register` uses) and re-checks it; the attendance sheet locks its rows in id order | Cancel vs scan could turn "admitted" into "cancelled" and free a seat in use; a sheet could overwrite a scan's time | Forced-race tests prove both fail without the locks |
| One-time codes: a try is claimed atomically before the code is compared (event registration, donor sign-in, email change) | Parallel wrong guesses all read the same count and went past five | Ten parallel guesses count as five |
| Paid events: each order is recorded (`event_payment_orders`, migrations **0040** and **0041**, RLS); Razorpay's webhook or reconciliation books the place from it through `register()`; refused → `needs_review`, listed under Payment exceptions → "Event payments to refund" | Event payments are captured at once; a closed browser, or an event that filled while paying, took the money with no place | Owner: "Book it, else flag for refund" — no automatic refunds. `AGENTS.md` §11 item 35. **Not applied to production** (`DEPLOYMENT.md` §6b) |
| A browser completing a paid booking the webhook already made gets that booking (valid checkout signature, same person and event) | It was told "already registered", or "full" for the last seat, after paying | Forged signatures and other people still refused |
| A guest needs a verified email to open a paid order; the order then vouches for them | Orders were opened for any address; a slow payer was refused after paying | 15-minute window unchanged for free bookings |
| `POST /events/:id/order` reads the signed-in donor's session itself | `@Public()` resolves no caller: every donor's order was a guest's, and the new verification would have refused donors | Found by the existing paid-event test |
| Scanner status time rendered after start, not by the server | Safari prints "PM" where Node prints "pm": the hydration mismatch re-rendered the desk and wiped a pass typed in the first moment (found by e2e on WebKit) | — |
| Migration **0041** enables RLS on `event_payment_orders` | 0040 left it out (`AGENTS.md` §5); `database.spec` caught it | Without it, guests' contact details on orders would be readable through Supabase's public data API |

Tests: API — events (13 paid-event tests, 11 new; 10 gate concurrency), auth and me (parallel code guesses), donations (simultaneous captures: distinct receipt numbers, none skipped), database (table inventory). Web — `gate-hub`, `gate` (merge, lookup catch-up), `gate-actions`, `gate-hub-live`, `use-gate-catch-up`, `gate-kiosk-view` (+2: a request that never comes back). e2e `gate.spec.ts` (new): two staff sessions admitting one pass at once; another desk and the hub catching up; the hub surviving failed reads — 12/12 on desktop, tablet (WebKit), mobile and 320px.

## 2026-11-27 — The blog article page: "Quiet Essay" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/blog/[slug]` is one centred 680px column: "Home › Blog", the title as written (no label above it), a 20px standfirst, one line of record (author · date · "N min read" from 2 minutes), the photograph at the column's width (4:3, then 3:2), the body, a hairline with "Filed under", Share and "See open campaigns →", then "Latest articles" as text rows | Owner: "find out the best minimal and good looking blog content design … implement". Researched (39 article pages measured), three directions judged by three judges; the plan was approved with the owner's choices: a quiet green link at the end, the photo at text width (`AGENTS.md` §11 item 32) | Text starts ~200px higher; the page is ~2,250px instead of 2,826px at 1440; no grey band of cards |
| One body style, `ARTICLE_PROSE` (`lib/blog/article-prose.ts`), used by the page AND the admin editor; `renderMarkdown` now emits bare elements | The editor and the page had drifted (two copies of the styles) | The writer sees what readers see: 18px / 1.65, headings 24 / 20 / 18px, lists and quotes in the body's voice, a 1px quote rule (no green bar, no italic), green always-underlined links; the blog form is 46.625rem so lines break alike |
| Links in an article open in the same tab | WCAG G201: a new window without warning disorients | Back still works; `noopener` kept |
| Share: the platform's share sheet, else copy with the "Link copied" pill, else the link to copy by hand (`lib/feedback/share-link.ts`) | One quiet share, the house feedback pattern (§11 item 19) | A dismissed share sheet no longer counts as an error |
| The hero photograph loads first (`priority`, a `sizes` for 680px) | It was lazy and fetched a 640px file for a 1,360px slot | Faster largest paint, sharper photo |
| Print: the article alone, with paper margins, the title kept, ink and white paper even from dark mode, outside links followed by their address | A printed article lost its title (the global print rule hides every `<header>`) | The event pass still prints edge to edge |
| The article's links and buttons carry the header's offset as their scroll margin | WCAG 2.4.11: a control focused from the keyboard under the sticky header stayed hidden | This page only. A site-wide `html` `scroll-padding-top` was tried first and reverted after the independent review: it was added to the campaign sections' and FAQ categories' own `scroll-mt-*` (they landed ~80px lower) and moved the page 430px a press when focus entered the header. `tokens.css` keeps its old rule (only its comment changes) |
| The record line keeps its spaces outside the hidden "·" | Found by the review: screen readers heard "26 January 20263 min read" | Read as "26 January 2026 3 min read" |
| Inline code chips: padding sliced, not cloned, where they wrap | Cloned padding pushed a wrapped chip up to 5px past the column at 306, 364 and 390px | No overflow from 300 to 440px |
| `Breadcrumbs`: `endsAtParent` (blog only) and a 44×44 hit area on touch screens | The article's trail ends at the blog; touch targets | Every other trail unchanged |
| Development preview `/dev/article` (`?variant=short|bare`, `?view=editor`); a blog-shaped loading skeleton | Design review and the page-vs-editor parity check | 404 in production |

Tests: web 96 files / 793 (new: `reading-time`, `article-prose`, `article-view`, `share-article`, `breadcrumbs`; extended: `markdown`, the editor round-trip corpus with the full sample article). Playwright in the isolated copy, desktop / tablet (WebKit, newly installed) / mobile / 320px: the new `blog-article.spec` and `anchors.spec` with `admin-blog-editor.spec` 56 passed, 48 skipped (single-project checks; the keyboard checks skip WebKit, whose default Tab order skips buttons and links), 0 failed; the blog journey and the real post's axe audit (now on a real post) 8/8. An independent review (4 reviewers, each finding checked by a skeptic) confirmed 8 findings — the site-wide scroll-padding's two regressions, the record line, and five test gaps (an anchor check that measured `<body>`, next-read checks that never ran on the seeded data, no photograph-width or column-overflow check) — all fixed above or in the tests. The wider run of `journeys`, `shell` and `admin-blog` had 39 failures, none from this change: the owner's white-on-orange Donate exception, the admin avatar's 4.27:1 initials, tests already stale at HEAD ("Write a post", the "All categories" button, "Staff sign-in"), the campaign hero's phone-only percentage, and the Women Empowerment card count.

## 2026-11-27 — Admin: no "Programme (Category)" on the event form (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The "Programme (Category)" section removed from the admin event form, which serves both "New event" and an event's edit page | Owner: "remove this section from the event page in admin section", then "from add event page" | A new event belongs to no programme |
| Saving an event no longer sends `programId` | Without the field, the action would have sent `programId: null`, which the API stores, clearing an existing event's programme on every save | An event that already has a programme keeps it; nothing stored changes |
| The two pages no longer fetch the programme list, and their descriptions drop "thematic program association" / "program linkage" | Nothing uses them now | One API call fewer per page |
| Recorded as `AGENTS.md` §11 item 33 | An owner decision, like the blog's removed fields (item 26) | Older events with a programme still show it publicly (four places); whether they should is open with the owner |

Tests: web 751/751 (+3 in `lib/admin/__tests__/event-fields.test.ts`: an update sends no `programId`, nor does a new event, and a stale tab's `programId` is ignored; `event-form.test.tsx` asserts the field is gone); typecheck, lint and Prettier clean; Playwright in the isolated copy: a throwaway event linked to a programme, saved through the form — 200, "Event saved", programme unchanged, then deleted; `events.spec` desktop and mobile 10/10; screenshots at 1440, 1024, 768 and 390.

## 2026-11-27 — Event registration: "Confirm Registration" waits for the form (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| "Confirm Registration" on `/events/<slug>/register` is disabled (muted, not orange) until the activity (when offered), every attendee's name, an OTP-verified email, a valid mobile number and "I agree to the Terms…" are all done | Owner: "make the confirm registration button disabled until all the required input boxes and the I agree on terms and conditions [are done]" (`AGENTS.md` §11 item 31) | The only form on the site whose submit waits; recorded as an exception in `docs/ui-feedback.md` |
| One line under the disabled button says what is left ("Still needed: your full name, … and agreeing to the Terms of use and Privacy policy."), announced politely and set as the button's description | A greyed-out button must say why | Screen-reader users hear the same list |
| The mobile number is checked with the site's shared rule (`phoneSchema`) and sent as its ten digits | A saved "+91 98765 43210" would otherwise have kept the button disabled, and the API's check refuses spaces inside the number | Fixes a saved "+91 …" number that the API would have refused |

Tests: web 748/748 (+5 in `event-registration-ready.test.tsx`: starts disabled and says why; enables only when complete, disables again on unticking; a guest needs the OTP; two passes need both names; "+91" accepted); typecheck, lint and Prettier clean; Playwright in the isolated copy, desktop and mobile: `dashboard.spec` "a donor registers…" 2/2, `events.spec` 10/10; screenshots at 1440 and 390.

## 2026-11-27 — Campaign cards without status or programme badges (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The status pill and the programme tag removed from every campaign card's photograph; only the save heart stays | Owner: "remove the status and programme badge from the campaign cards" (`AGENTS.md` §11 item 2) | A closed campaign still says so through its button ("See what happened" / "View campaign") |
| The card's figures edge to edge: Raised left, Goal centred, Donors in the right-hand corner | Owner: "Donors is not in the corner like Raised" | Matches "N% complete" / "N% to go" under the bar |

Tests: web 743/743 (snapshot updated; card tests rewritten for the new rule); e2e "homepage campaigns grid" 4 passed, 2 failed for a pre-existing data reason (two Women Empowerment campaigns in the E2E database).

## 2026-11-27 — The checkout opens as a dialog (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| "Donate ₹…" on a campaign's card opens the details-and-pay step as a dialog (one column on a laptop, a full-screen sheet on a phone) instead of replacing the card | Owner: "modal design … modern, elegant and trustworthy" (`AGENTS.md` §11 item 30) | The basket stays on the card behind it; "Change" closes it |
| The dialog steps aside while Razorpay is open and returns on a cancel or failure with every value kept | Razorpay's window cannot be used under a modal | The PAN is kept in memory only, as before |
| Focus returns to the Donate button on close; a field is checked on blur only once typed in | Found while verifying | Keyboard users keep their place; no false "Enter your name" |
| `dialog-in` / `sheet-in` / `overlay-in` motion; `DialogContent` takes `overlayClassName` | The Dialog's animation classes had nothing behind them | Off under reduced motion |
| From a laptop, two columns after the owner's reference: the form (icons in the fields, checkboxes) beside the gift (campaign photo, each line and the total, "Change", the card's assurances) | Owner: "it looks premium and good, I want something like that" | No tip, opt-in, terms line or unbacked badges; the Donate orange and sentence case kept |
| The options, Pay and the side panel made minimal: two short checkbox rows, one lock line under Pay, the long notes and tiles replaced by one quiet assurance line | Owner: "minimal and modern looking elegant … don't want this kind of summary" | The 80G Form 10BE wording kept on the option's own line |
| The side panel redesigned as one gift card (photo cover, title, "Your gift" with a Change link, lines, a large total) with the assurances as a short icon list beneath | Owner: "make it modern and elegant" | Same facts, no new claims |
| "Email me news about Sailent Foundation’s work" (unticked; the existing newsletter, double opt-in, only after a successful payment) and "By donating, you agree to our Terms of use and Privacy policy." | Owner: "add this also" (from the reference) | DPDP-style consent: never pre-ticked; the receipt is sent regardless |
| The three options as plain checkbox rows, each explanation shown once ticked | Owner: "use this design, minimal and modern" (a reference) | Less to read at rest; the scope of each choice still said when chosen |
| The newsletter box removed | Owner: "remove this" | Checkout signs no one up to anything; the terms line stays |
| The assurances as one row of pills under the gift card; the dialog up to 1024px wide with a 28rem side panel so they fit | Owner: "set them in a single row like this" | Same three facts; brand-green tint |

Tests: web 739/739; Playwright `donations.spec` + `payment-outcomes.spec`, desktop and mobile, 38/38 (also the first run of the 80G e2e tests).

## 2026-11-27 — 80G claims: the PAN at checkout when the donor chooses, and after paying (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Checkout: an optional "I want to claim 80G tax relief" switch; turned on, PAN and address (one line, city, state, PIN — "Address line 2" removed by the owner the same day) are required | Owner: "while payment asking the PAN if you are claiming 80G" — replaces "never at checkout" (`AGENTS.md` §11 item 29) | Shown only while an 80G number is entered and its validity (AY), if entered, covers the year; off by default |
| The claim is stored **on the donation**, encrypted (migration `0039`), never on the donor's account | Checkout is unauthenticated and must not change an existing account; no PAN-existence oracle; a donation is what Form 10BD reports | The receipt prints the claim's masked PAN and address; nothing echoes or stores the PAN in the browser |
| After paying: "Claiming 80G? Add your PAN" on the thank-you page and in the receipt email → `/donation/<ref>/claim-80g` | The gap: guests were never asked | Needs the link **and** the donation's email; write-once; until 31 May after the year; recorded for Form 10BD only — the receipt is not changed |
| Form 10BD readiness counts a donation's own PAN or the donor profile's | `tax_id_captured` was never written, so "ready" was always 0 | — |
| Idempotency fingerprint keyed (HMAC); log and audit redaction extended | A request body may now carry a PAN | Redis prefix `idem:donation:v2:` |

Tests: config 49, validation 320, documents 43, worker 101, web 735, API 987 passed, 9 skipped, 2 failed (both known, `DEVELOPMENT_STATUS.md` §2). Playwright not run: no browsers installed on this machine. Migration `0039` is not applied to production.

## 2026-11-23 — Admin: deleting a product is direct (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| "Delete this product" has no "Why is this being deleted?" field: Delete → confirmation dialog → done | Owner: "it should be direct delete, there should be no reason need" | The audit entry still records who and when; a reason is no longer asked for |
| `POST /admin/products/:id/archive` no longer asks for a recent password (`@Sensitive()` removed) and no longer requires a reason | Owner's choice (the password prompt has no field on this page, `DEVELOPMENT_STATUS.md` §5.0) | Needs `product.archive` only; still refused while a live campaign offers the product, still reversible, still audited as `critical` (`AGENTS.md` §11 item 28) |

Tests: web 711/711 (3 new for the panel); API 959 passed, 9 skipped, 2 failed — the known `database.spec` Settings failure and a `donations.spec` receipt test that collides with another spec's organisation phone in the full run (`DEVELOPMENT_STATUS.md` §2); neither involves products.

## 2026-11-23 — Donation receipts to the Indian NGO standard (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| Receipts freeze what they print at issue (migration `0038`): the organisation block (name, address, contacts, PAN, 80G with validity, 12A), the donor's address, masked phone and **masked PAN**, and the mode of payment | Owner: receipts must carry the mandatory Indian details. Organisation details were read live, so editing Settings changed receipts already sent | A Settings change affects new receipts only; receipts issued before `0038` render from live settings as before |
| **80G validity in assessment years** ("Valid AY 2022-23 to AY 2026-27") beside the 80G number, from two new Admin → Settings fields | The standard prints the 80G number with its validity; worded as the approval order (Form 10AC / 10AD) words it | Shown only when entered; refused if reversed or without an 80G number |
| **Donor PAN** back on the profile (optional, never pre-filled, removable, format-checked by `PATCH /me`) and printed **masked** (`ABCDE••••F`) on the donor's own copies only | Needed for Form 10BD and commonly printed on receipts (owner); the field had been removed on 2026-10-21 | Never on the public-link PDF or `/donation/<ref>`; the database refuses a full PAN on a receipt; an unreadable PAN never fails a capture |
| **Mode of payment**: UPI / Card / Net banking / Wallet / Online instead of "Online · Razorpay" everywhere | The standard states the mode; the method was stored but unused | No bank or wallet name, UPI id, UTR or card digits |
| Signed-in donors download their **own copy** (`GET /me/donations/:id/receipt/pdf`): payment id, address, masked PAN — as emailed | The dashboard button downloaded the public, name-only copy | The success page keeps the public copy |
| Dashboard receipt page matches the PDF: organisation from the receipt (was a hard-coded name), PAN / 80G with validity / 12A / registration no., amount in words, payment mode, address, masked PAN, computer-generated note, link to add a PAN | Parity with the PDF | — |
| **Fixed:** `receipts.registration_number` varchar(64→120) | Settings accept 120 characters; a longer number failed the capture insert | — |
| **Fixed:** retrying a donation confirmation from the send log | The retry carried no receipt number and failed | The worker reads it from the donation's receipt; no receipt → skipped |

Kept by the owner: the computer-generated note (no signatory). Out of scope: the Form 10BD export (next task) and corpus/specific donation type (a question for the CA). Tests: validation 296, documents 43 (+ public-copy refusal, masking, validity, legacy byte-identical, one-page fit), worker 94, web 708, API 959 passed / 9 skipped / **1 failed — `database.spec` "leaves the statutory registration numbers unset", which fails because the owner's local Settings hold an organisation PAN** (local data, not this change). Typecheck and lint clean (15/15). `0038` applied to `sailent_dev` only. Not run: Playwright, production build; the signed-in receipt page and profile PAN field were not opened in a browser (donor sign-in needs an emailed code).

## 2026-11-23 — Donor receipt page: "Download receipt (PDF)" replaces "Print or save as PDF" (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The receipt page's button downloads the receipt PDF (the owner's receipt design, §11 item 16, through `/api/bff/donations/<reference>/receipt/pdf`) instead of printing the page | Owner: the printed copy was "not full". The page's own comment said no PDF generator existed; one has since 19 Nov, and printing the web view could only give part of it (no address, no amount in words, no QR) | The donor gets the same complete receipt as the donation page and the email (download copy: name only, no payment id) |
| `DownloadReceiptButton` (`components/donations/download-receipt-button.tsx`) shared by the success page and the receipt page; `PrintButton` deleted (no other user) | One download path, one loading state and toast | Success page unchanged |
| The phone-only "My account" card above dashboard pages is `print:hidden` | Print renders at phone width (A4 is about 794px, below `lg`), so the card printed above every dashboard page and pushed the receipt across pages | Browser print of the page is the page alone |

Tests: web 699/699 (new `download-receipt-button.test.tsx`: fetches this donation's PDF and saves it as `Donation-receipt-<number>.pdf`, saves nothing on failure; the receipt page test asserts the PDF button and no print button); typecheck and lint clean. Browser (dev server): on the success page for a demo donation the shared button downloaded a 39 KB PDF. The signed-in receipt page itself was not opened in a browser: there was no way to sign in as a donor without sending a real code (minting one directly in the database was refused by the session's permission check).

## 2026-11-23 — Donor receipt page: item names were blank (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/dashboard/donations/[id]/receipt` names each line again ("School kit × 2", "Additional donation") | Owner noticed an empty Items row. The API returns the receipt's stored lines unchanged (`receipts.line_items`: `itemName`, `itemType`, …); the web type `DonorReceipt` declared `name`, so the page printed `undefined` — blank — for every line of every receipt since it was built | Display only: no receipt or API change (receipts are immutable). The PDF and emailed receipts were never affected (`receiptLinesFrom` reads `itemName`) |

Tests: web 696/696; new `dashboard/donations/[id]/receipt/__tests__/receipt-page.test.tsx` renders the page from a snapshot with the stored keys (fails against the previous page); typecheck now refuses `item.name`. Locally all 3 stored receipt lines use `itemName`. Not checked in the browser (needs a donor session).

## 2026-11-23 — Donor sign-in: a refused code request is said, not hidden (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `requestSignInCode` reads the API's answer: 429 → "Too many codes requested. Wait a few minutes, then try again."; any other failure → "We could not send a code just now…"; only a 200 moves on to "a code is on its way" | Owner: "implement the mail so OTP should be sent". Email was working (Resend configured, worker running, codes sent 18 Nov); the owner's request had been refused by the API's limit (3 per 15 minutes per client), used up by the agent's test runs from the same machine, and the page said "on its way" anyway | No enumeration: both limits apply to any address, and a known and an unknown address still get the same 200 |
| A refused "Resend OTP" keeps the code step (the code already emailed stays usable); "Use a different email?" abandons it | Falling back to the email step hid a code that was still valid | — |
| The code-step scroll guards `matchMedia` and `scrollIntoView` | A browser (or jsdom) without them would throw on the code step | Found by the new form test |

Verified on the dev server (2026-11-23 02:25): a code requested for the owner's donor address was queued and recorded `sent` by the worker through Resend. Tests: web 695/695 (new: three action cases in `donor-actions.test.ts`, three form cases in `components/dashboard/__tests__/sign-in-form.test.tsx`); typecheck and lint clean. The refusal was not reproduced in the browser, to leave the owner the localhost allowance.

## 2026-11-23 — Donor sign-in and sign-up: the two-step card (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| `/sign-in` and `/sign-up` lose the photograph panel (girl, leaves, waves, quote card) and the logo block; one centred column instead: "Welcome to / Sailent Foundation" as a two-tone display phrase, the tagline, one card, and the other page's link under it | Owner: "remove the image and make the login page modern and elegant"; kept the welcome line and tagline; no photo or illustration; both pages | `components/auth/auth-shell.tsx` rewritten; `AGENTS.md` §11 item 27 records the design |
| A step indicator heads the sign-in card (`components/auth/auth-steps.tsx`): 1 Email — line — 2 OTP; the line fills and step 1 shows a check once a code is sent | The owner chose the "two-step card" from three layouts on the design skill's decision page | Screen readers get a list of the two steps with the current one and "(done)" |
| The sign-in form: the steps and the page heading on top, 48px controls with 8px corners, no "Enter OTP" divider, and after "Send OTP" the code form is scrolled into view with focus in the code field | The "Login" button fell under the fold at 1440×900 on the code step | "Login" on screen after sending at 390/768/1024/1440, light and dark |
| `/sign-up`'s two points as a numbered sequence in a soft green tint (not the solid green that means "done" in the sign-in steps); "Donate now" stays the one orange | Finish review | One meaning per mark across both pages |
| Wording unchanged | The owner's copy; the e2e specs read it | — |

Tests: web 689/689 (new `components/auth/__tests__/auth-steps.test.tsx`, 3); typecheck and lint clean; the design detector reports nothing. Dev server: the e2e sign-in checks scripted against it (16, all pass: heading, labels, no password field, code step and focus, steps state, wrong-code alert, "Use a different email?"); axe finds only the dev "Development preview" banner outside a landmark and the accepted Donate-orange contrast. Independent finish review: fix (two items), then both scored resolved — ship. Design process files: `apps/web/PRODUCT.md`, `apps/web/.impeccable/surfaces/…auth-shell….md` (direction), sketches and review captures under `apps/web/.impeccable/`.

## 2026-11-23 — Homepage: "Why give here" section removed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The "Why give here — Giving you can check" section is gone from the homepage (both the CMS-composed and the fallback order), and `components/home/trust-section.tsx` is deleted | Owner: "remove this section from the homepage" | The page ends with the newsletter, then the footer. The campaign page's trust strip under the donation card (`campaign-trust.tsx`) is unchanged. `AGENTS.md` §11 item 23 updated |

Tests: web 686/686 (no test referred to the section); typecheck and lint clean. Dev server at 390/768/1024/1440: the section absent (server HTML and rendered page), newsletter last, no sideways scroll. **Found, not caused by this change:** the running `next dev` (started 2026-11-21 21:18) server-renders an old campaign card — the heart's `text-wash-rose-ink` class and "Complete", from before `8996520` — while the browser runs the current code, so every homepage load logs a hydration mismatch; restarting `next dev` should clear it.

## 2026-11-22 — Blog featured image: the shared upload section; device uploads now stay chosen (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The blog form's featured image is the shared upload section (`CoverImagePicker`: choose from the library, upload from the device), boxed like the product's, replacing the select-only thumbnail grid (`MediaPicker`, which stays on the campaign cover and gallery panels) | Owner: "the same image upload section" as products | An image can be uploaded while writing; the post still stores a media ID (the picker submits nothing itself, `name={null}`; the form keeps the id), so the library's delete protection is unchanged; a private image is never recorded |
| The blog form is one column, capped at 48rem: title, summary, featured image, article | With tags and SEO gone the side column held only the image, ~200px at 1024px | Editor 766px wide at 1440 (was ~708), 660px at 1024 (was ~427) — close to the published 680px column |
| The edit page loads 100 library images (was 12), plus the post's own featured image when that page misses it | The old picker said "No image chosen" for a post whose image was outside its 12 (locally, "Stories of Hope") | The real current image, alt text and size are shown |
| **Fixed in `CoverImagePicker`: an upload from the device (or from the dialog) was replaced at once by the form's starting value** — the picker re-synced its selection to its `value` whenever its option list changed, and an upload adds to that list | Found while reusing the picker here; reproduced in a test | The file was stored but the form submitted the old image or none: on products, and when editing a programme, event or story that already had a cover. It now follows `value` only when the value changes |

Tests: web 686/686 — new `blog-form-featured-image.test.tsx` (6: the section; only the media id is submitted; the current image shown; a device upload recorded by id; removing clears it; a private image never recorded) and two upload tests in `product-form.test.tsx` (both fail against the previous picker); typecheck and lint clean. Dev server: blog edit and new pages at 390/768/1024/1440 — the section, buttons on one row from 768, no sideways scroll; on "Stories of Hope" chose another library image → saved → `featured_media_id` changed and the public article showed it → chose the original back and saved (local data as it was).

## 2026-11-22 — Product image upload in the admin (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| A "Product image" section on the admin product page and the new-product page: the shared `CoverImagePicker` (choose from the media library, or upload from the device), boxed like the campaign's "Hero cover image", saved with "Save product" | Owner: "the same upload section" as the campaign; the `image` column and the API field existed, but no admin screen could set them | The image shows on the product's card on every campaign offering it; without one, the card falls back to a bundled `public/images/product-<slug>` file or the placeholder, as before |
| The API accepts a product image only if it is a public media-library image (the campaign-cover rule), checked on create and when it changes | Before, any string up to 1,000 characters was accepted | No typed-in links to other sites; sniffed, EXIF-stripped uploads only |
| The media library counts product images as uses | Deleting an image a product shows would have left a broken card | "In use: product image"; delete refused |
| `CoverImagePicker` draws its own label only when given one | The product section has its own heading | Programme, event and story forms unchanged |
| `CoverImagePicker`'s two buttons share one row at equal width (a container query; capped at 28rem), stacked full width only where they cannot fit (a phone); labels shortened to "Choose from library" and "Upload from device" | Owner: the buttons should be in one row and aligned; in the product form's 428px column the old labels (466px together) wrapped | Same row at 768/1024/1440 on the product, new-product and programme pages; also on the event and story forms, which share the picker |
| The chosen-image card: the pixel size wraps as a whole under its badge; on a phone the name truncates inside the card | "5312 × 2819" broke from its "px"; at 390px a long name widened the product page (419px) | No sideways scroll at 390px; the product page's grid is also `grid-cols-1` below `lg` |

Tests: API `catalog.spec.ts` + `media.spec.ts` 87/87 (six new: an outside link refused on update and on create, a private image refused, a library image accepted and `null` clears it, an untouched pre-rule value still saves, the library refuses to delete an image a product shows); web 678/678 (new `product-form.test.tsx`, 4; `product-image.test.ts`, 4); typecheck and lint clean (web, API). Dev server: the section at 390/768/1024/1440 with no sideways scroll, empty and with an image chosen; the two buttons on one row from 768px; chose a library image on a live product, saved, saw it on the public campaign page's product card, removed it again (local data back as it was). The device upload was not exercised in the browser (it is the shared picker's, as on programmes).

## 2026-11-22 — Admin blog form: featured-image picker fixed; URL, tags and SEO fields removed (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| A library image that fails to load becomes a same-size "Missing" tile (icon, tooltip and accessible name "file missing: …") that cannot be chosen; a chosen one says its file is missing and can still be removed | The seeded demo rows have no file, but the API builds `/uploads/<key>` for every public row, so the picker's URL filter let them through; the broken image's alt text ran down the blog editor's sidebar one word per line | Applies wherever `MediaPicker` is used (campaign cover, campaign gallery; the blog featured image until it moved to the upload section later the same day) |
| Each tile is a fixed 4:3 box that clips; an image that failed before hydration is caught on mount, not only by `onError` | A server-rendered image can fail before React attaches its listener | No tile can stretch its row |
| Columns follow the picker's container (3 below 20rem, 5 above), not the viewport | Five columns in the blog form's side column made 33px thumbnails at 1024px | 61px at 1024px; unchanged at 390, 768 and 1440px |
| The blog form's URL (slug) field is removed | Owner | A new post's URL is made from its title by the API; saving never changes an existing post's URL (retitling included). The address still shows in the admin list and behind "View live" |
| The blog form's Tags, SEO title, SEO description and Canonical URL fields are removed; the save action now sends `tags` and the SEO fields only when a form has them | Owner: not needed on the editor page | The side column is the featured image alone. A save keeps any tags or SEO values a post already holds (sending `tags: []` / `null` would have wiped them); the public page falls back to the title, the summary and its own address. Stored values can no longer be edited in the admin |

Tests: web 670/670 (four new in `media-pickers.test.tsx`; three in the new `lib/admin/__tests__/blog-fields.test.ts`: a save from the form sends no slug, tags or SEO fields); API `blog.spec.ts` 45/45 (new: retitling a published post without a slug keeps its URL; a save that omits tags and SEO fields keeps them); typecheck and lint clean; Prettier clean on the changed files. Browser (dev server) at 390/768/1024/1440: every picker tile the same size, the demo row shown as "Missing" and disabled; no URL, tags or SEO fields on Write article or on an existing post, no sideways scroll. No data, API code or seed change.

## 2026-11-22 — Blog editor: Tiptap over Markdown (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The admin blog article is written in a rich-text editor (Tiptap 3.33.0): toolbar, selection menu, shortcuts, Markdown as you type, link and Media-library image dialogs, word count | Owner: a modern, easy editor | Posts look while writing as they will when published |
| Still stored as Markdown; the public renderer unchanged | The renderer (React elements, never HTML) is the XSS boundary | No database, API or server-action change; existing posts open as they are |
| Editor schema = the renderer's dialect; hand-written Markdown writer; posts loaded from the renderer's own elements | An edit-and-save must not change what readers see | Round-trip test; tables, code blocks, nested lists and unsafe URLs cannot enter |
| Enter leaves a quote at its end (splits it in the middle, unquotes an empty one); Shift+Enter starts a new paragraph or list item | A quote is one paragraph on the page, and the page has no line breaks; the browser check found Enter did nothing in a quote | The writer is never stuck in a quote |
| The toolbar sticks under the admin header and is solid; the editor uses the public page's own spacing, list, quote and link styles; ⌘K opens the link dialog without also opening Quick jump | Found in the browser check (390px: the header covered the toolbar) | What you see while writing is the page |

Tests: web 663/663; new `e2e/admin-blog-editor.spec.ts` 7 passed, 2 skipped (desktop, mobile, mobile-xs); typecheck, lint and Prettier clean. Browser, production build (desktop and Pixel 5): write → save → reopen identical → publish → the public page shows the same; paste from Word; an existing post down to 320px. Known limitation: on Chrome for Android, Shift+Enter from a hardware keyboard types a space. **Found, not changed:** a protected action such as publishing says "Confirm your password to continue" with no password field; the only prompt is on Admin → Reports after a refused export (`DEVELOPMENT_STATUS.md` §5.0).

## 2026-11-22 — Team page: editorial, typography-led hero (not pushed)

| Change | Reason | Impact |
|---|---|---|
| `InteriorHero` `editorial` variant on /team: "Our people", "The people behind every possibility.", the brief's lead, "Meet our team" to the grid, the live head count | Owner's brief: premium, editorial, human | Typography carries the hero; no panel, gradient or glass |
| No portraits in the hero | The brief allows only genuine team photographs | Add them when real photos are in Admin → Team |
| Cards: the name in plain type under the portrait; no label, no glass | Brief: no glassmorphism; owner: name only | Calmer grid |
| Entrance: CSS word-by-word rise, off under reduced motion; Motion not installed | Text visible from first paint; no new dependency | — |

Kept: the approved brand (green, Inter), search only. Tests: web 632/632; `phase-9` 8/8. Lighthouse (production build): Team 96 / 100 / 100 / 100, LCP 2.18 s, CLS 0 — and About 98, Programs 96, Stories 98, Events 98, every LCP under 2.5 s, CLS 0.

## 2026-11-22 — Inside-page heroes: live text, no titles baked into images (not pushed)

| Change | Reason | Impact |
|---|---|---|
| About and Programs: `split` hero (words beside a photograph) | Owner: baked titles fail screen readers, translation and phone crops; photos will change often, so words stay off the photo | Real h1 and breadcrumb; About facts only from Admin → Settings |
| Stories and Events: compact header with a live count; the newest story / next event leads | The hero is the content, and updates itself | Events: "Register" only while registration is open; the listing is unchanged |
| Team: banner removed; the team panel is the page header | The faces already say "team" | h1 "Our team" |
| `InteriorHero`, `HeroStat`, `NextEventFeature`; old hero components and the `/dev/heroes` preview removed | One hero system for the inside pages | `AGENTS.md` §11 items 14 and 25 |
| "Featured story" pill colours | 4.37:1 contrast (AA needs 4.5:1) | Passes |

Tests: web 630/630; full e2e (desktop, mobile, mobile-xs) 411 passed / 48 failed — no new failures, three fixed (the corrected Team test).

## 2026-11-22 — /team: compact name-only cards, search kept, no filters; admin department optional (not pushed)

| Change | Reason | Impact |
|---|---|---|
| `/team` card: portrait with the name on a frosted label; 2–6 across, about 210px wide at 1440 | Owner: every staff member has the same role ("Team"); a modern card, not that big | Compact, level rows |
| `/team` header redesigned as one panel: "Meet the team" badge, heading, intro, a row of team faces with the head count, and the search under a hairline | Owner: the section did not say it was the team | Clear at a glance |
| `/team` department filters removed; search kept, names only | Owner: filters sorted by something the page never showed; keep the search bar | Empty search says so, with "Clear search"; "Show more people" beyond twelve |
| Admin team form: optional **Department** and **Responsibilities** (not public); staff designation stays "Team" | The form had no department field and overwrote it with "Team" on every save, and wrote a generated bio | No migration |

Tests: web 620/620.

## 2026-11-22 — The /team directory redesigned (not pushed)

| Change | Reason | Impact |
|---|---|---|
| Member card: portrait, name, and role (designation + department; generic "Team" replaced by the department) — no boxed frame, no "Team" pill | Owner: more elegant and modern | Each card says what the person does |
| Grid 2 / 3 / 4 across, 8 at a time, "Show more people (n)" | Six tiny cards across at 1440; one full-screen card per row on a phone | Larger portraits on a laptop; a phone shows two across |
| Filters with counts, sentence case, 8px, empty departments hidden; labelled search; live result count | Filters could lead to an empty page; the search had no label | WCAG: axe clean at 390, 1024 (dark) and 1440 |
| Initials when a member has no photograph | The card showed another member's portrait instead | — |

Tests: web 614/614.

## 2026-11-22 — The volunteer programme removed; the data kept (`eca6a0a`)

| Change | Reason | Impact |
|---|---|---|
| Deleted `/volunteer`, `/verify/[code]`, `/dashboard/volunteering`, `/admin/volunteers` and `/admin/volunteers/[id]`, with their components and server actions | Owner: "that volunteer task should team staff also do" | Those addresses answer 404; nothing links to them (header "Get involved" became a plain Events link; footer Information is About us, FAQ, Contact us) |
| API `volunteers` module deleted (apply, admin, my-volunteering, certificates); the dashboard's pending count, the volunteers report and CSV dataset, the public active-volunteer and hours figures, and the event DTO's `requiresVolunteers` / `volunteerSlots` removed | Same | `GET /admin/reports/volunteers` is 404; exporting `volunteers` is 422 |
| **Sign-in codes only to donor addresses** (`auth.service.ts` `signInRecipient`) | The Phase 12 fallback to a live volunteer record existed only for volunteers | An address held only on a volunteer record gets no code and the same answer as a stranger (new integration test) |
| Worker volunteer email processor deleted; the five `volunteer.*` templates dropped from the registry and the seed; the admin template list shows only templates still sent | Same | Existing template rows stay in the database, unlisted |
| The contact form no longer offers "Volunteering" (`CONTACT_FORM_SUBJECTS`); stored messages keep the label | The database constraint and old messages still carry it | — |
| FAQ section "Volunteering" retired: not shown on `/faq`; admin lists such rows under "Retired section" | Existing rows (the seed has one) stay editable and deletable | — |
| Copy: home "Volunteers" figure, newsletter "Volunteer opportunities", who-we-are, events CTA ("Want to do more?" → `/campaigns`), sign-in and sign-up wording, privacy policy and terms, campaign FAQ default (§11 item 21), image alt texts | Same | Privacy-policy retention wording for past applicants needs a legal read (`DEVELOPMENT_STATUS.md`) |
| `@sailent/ui` `VolunteerCard` and `@sailent/validation` `domain/volunteer.ts` deleted | Nothing used them any more | — |
| **Kept:** the six volunteer tables and enums, the event volunteer columns, `event_registrations.volunteer_id`, the contact-subject constraint, permission rows, template rows, the seed's demo volunteers | Owner: keep the data, remove the code | No migration. Dropping the tables is a later owner decision (`AGENTS.md` §11 item 24) |

Tests: validation 289/289, web 611/611, worker 91/91, API 937 passed / 9 skipped; typecheck, lint and Prettier clean. E2E (desktop, mobile, mobile-xs): the same 51 pre-existing failures as the previous run, none new; new 404 and no-link checks pass. Two stale e2e heading assertions corrected (`DEVELOPMENT_STATUS.md`).

## 2026-11-22 — Team in the header navigation (`eca6a0a`)

| Change | Reason | Impact |
|---|---|---|
| "Team" (`/team`) added to the primary navigation after About | Owner | Desktop bar and phone menu; fits on one line at 1024 px (`AGENTS.md` §11 item 5) |

## 2026-11-21 — "In the spotlight" and the testimonials back on the home page (`eca6a0a`)

| Change | Reason | Impact |
|---|---|---|
| `SHOW_PRESS_MENTIONS` and `SHOW_TESTIMONIALS` set to true; the sections show their placeholder press marks and quotes | Owner: dummy data for now, real data later | Must be replaced (or switched off) before launch (`AGENTS.md` §11 item 3) |
| Testimonials rail without `scroll-smooth` | Same as the featured rail: smooth-scrolling snap stops Chrome recording the page's LCP | Home performance kept |

## 2026-11-21 — Minimal assurance strip on the donation card (uncommitted)

| Change | Reason | Impact |
|---|---|---|
| The strip under the donation card is one row of three small tinted icons with short labels: "Tax relief (80G)", "Secure payments", "Email receipt"; no sentences, no panel band | Owner: it looked messy with too much text | About half the height. The 80G sentence stays in every campaign's FAQ; "Trusted NGO / Verified and transparent" replaced by a fact (`AGENTS.md` §11 item 20) |

Checked in the isolated copy at 390, 1024 and 1440: the card still fits a laptop screen whole (`campaign.spec`), no sideways scroll at 320–1280. Web 530/530.

## 2026-11-21 — Four default campaign FAQs removed

| Change | Reason | Impact |
|---|---|---|
| Removed "Can I give every month?", "How much is still needed, and until when can I give?", "Where does this campaign work, and who does it help?" and "What does a donation to <campaign> pay for?" | Owner | Each campaign now ends with five general defaults: what Sailent Foundation is, used well, causes, tax relief, other ways to help (`AGENTS.md` §11 item 21) |

Tests: the default-FAQ tests rewritten for the five (web 530/530), including a check that the removed questions do not return.

## 2026-11-21 — General FAQs on every campaign, modelled on a peer's list

| Change | Reason | Impact |
|---|---|---|
| After each campaign's own and campaign-specific FAQs, six general ones: what Sailent Foundation is, giving every month, how a donation is shown to be used well, the causes you can support, tax relief, other ways to help | Owner gave a peer's FAQ list as the model | Rewritten to records only: one-time gifts, the approved Form 10BE line, live programmes and causes, real pages. Left out: "most trusted", "100% transparent", "verified NGOs", monthly pitch, "80G certification", partnerships (`AGENTS.md` §10, §11 item 21) |

Tests: 4 new unit tests (web 534/534), including a check that none of the left-out claims appears. Isolated copy: all ten FAQs on `school-kits-jharkhand`; `campaign.spec` unchanged (4 known failures).

## 2026-11-21 — Related FAQs on every campaign

| Change | Reason | Impact |
|---|---|---|
| Every campaign page shows its own FAQs, then up to three **related defaults built from its record** (`campaign-default-faqs.ts`): what it pays for, where it works and who it helps, how much is still needed and until when | Owner: campaigns made in admin had no FAQs and the seeded ones shared two generic questions | Facts only, live (a price or end date change shows at once); a default is dropped when an admin FAQ covers its topic; `AGENTS.md` §11 item 21 |

Tests: 5 new unit tests (web 530/530). Isolated copy: the FAQ section on an active and a completed campaign at 390 and 1280; `campaign.spec` and `donations.spec` unchanged (the 4 known campaign-page failures, same axe counts).

## 2026-11-21 — Next.js 16 (fixes the save stuck on "Saving…")

| Change | Reason | Impact |
|---|---|---|
| **`next` 15.5.29 → 16.4.6**; `@types/react(-dom)` 19.3; `@next/eslint-plugin-next` 16.4.6 | A server-action save could stay on "Saving…" for ever under server load on 15.5.29 (investigation below) | Web only. Builds use Turbopack, Next 16's default |
| `revalidateTag(tag)` → **`updateTag(tag)`** in the admin actions (13 calls) | Next 16 requires a cache profile; `updateTag` keeps the immediate, read-your-writes behaviour | An edit shows on the public page at once, as before |
| `middleware.ts` → **`proxy.ts`** (`export function proxy`) | Next 16 renamed it; it always runs on Node now | Session refresh and route protection unchanged (`proxy.test.ts`, `dashboard.spec`) |
| `<html data-scroll-behavior="smooth">` | Next 16 no longer suspends smooth scrolling on page changes by itself | A new page still starts at the top at once |
| **Inter's fallback face defined in `globals.css`**, next/font's own off for Inter | Turbopack builds stopped generating it for Inter | Text before Inter loads is metric-matched again; no shift when it swaps in |
| **Hero impact ticker wraps below 360 px** | It overflowed a 320 px screen by 3 px (also on 15) | WCAG reflow at 320 px; unchanged from 360 px up |
| **`e2e/save-under-load.spec.ts`**, with a donor of its own in `global-setup.ts` | Regression test: fails on 15.5.29 every run, passes on 16 | — |
| Docs: `AGENTS.md`, `ARCHITECTURE.md`, `SECURITY.md`, `DEPLOYMENT.md` §4, `docs/ui-feedback.md` §9 | Next 16, the proxy, `.next/dev`, page-weight measurement | — |

Tests: web 525/525, validation 317/317, typecheck and lint 15/15. Full e2e in an isolated copy: 380 passed / 77 failed on 16 against 376 / 80 on 15.5.29, same failures apart from one known flaky contrast check; four fixed. Screenshots of six pages at four widths: no visual change.

## 2026-11-21 — Investigation: a save stuck on "Saving…" under server load (no code changed)

| Finding | Evidence | Next |
|---|---|---|
| A server-action save can stay on "Saving…" forever while the server is busy, although it succeeded (HTTP 200, `{"ok":true}`) | Throwaway probe in the isolated copy: about half the donor profile saves stuck under staff load on Next 15.5.29, 16 of 16 fine without load; same on `23b08da` | — |
| The browser wedges while applying the page re-rendered into the action's response, when it streams in with gaps | Responses identical in stuck and finished runs; with no re-rendered tree, 6 of 6 fine under load; streamed metadata off did not help | — |
| Framework, not this code: Next 15.5.29 (newest 15.5, React canary 2025-08-18) | Next 16.4.6 (React canary 2026-10-02): 32 of 32 fine under the same and heavier load | Owner: upgrade to Next 16 or accept for now (`DEVELOPMENT_STATUS.md`) |

## 2026-11-20 — UI feedback system, Phase 5: the quality pass

| Change | Reason | Impact |
|---|---|---|
| **Grep proof, and the leftovers it found fixed:** the kit's confirmation dialog and `LoadingState` drew their own spinner (the dialog's ignored reduced motion); they use `Spinner`. The team page's "Team member created" banner is a toast on arrival, and the `created` flag is dropped from the address so a reload does not repeat it | Brief: one pattern per situation | `alert/confirm/prompt`, `Loader2`, `animate-spin` outside `Spinner`, and save banners: none left (`DEVELOPMENT_STATUS.md` has the output) |
| **No full-page spinner for a first load:** the root `app/loading.tsx` (pages without their own) is a skeleton, a heading and paragraphs, after 300 ms | Brief | — |
| **44×44 px tap areas** without changing any look: a `touch-target` utility (`tokens.css`, an invisible layer centred on the control) on the toast's × and action, the banner's dismiss, the amount chips and the "One-Time Donation / Support with Products" switch, the steppers and the remove button in the donation card and on the product cards, and the small buttons in `EmptyState`, `AdminListEmpty` and `CampaignClosedCard` | Brief and `docs/design-system.md` | Before/after screenshots of the campaign page match (anti-aliasing only) |
| **Loading buttons keep their width exactly:** while busy the spinner takes the place of the button's own icon (`aria-busy:[&>svg…]:hidden`); the newsletter's Subscribe keeps its label and swaps its arrow for the spinner instead of becoming "Subscribing..." | Brief: no layout shift | Measured at 360 and 1280: every loading button within 0.5 px |
| **Never a raw error on screen:** the admin error page no longer prints the error's name and message (it shows what to do and the reference); photo and upload errors go through the new `errorText`, which keeps the API's own words and turns "Failed to fetch" into "Check your connection and try again" | Brief: no stack traces or raw server messages | — |
| **Wording:** "Checked in successfully" → "Checked in at …", "Email verified successfully!" → "Email verified.", "Pass Downloaded!" → "Pass downloaded", "Copied!" → "Copied", the payment-exceptions empty line; the dashboard's copy button now announces "Copied" | Brief: sentence case, no "successfully", no "!" | — |
| `docs/ui-feedback.md`: the tap-area utility, the loading-button rule, `errorText`, reduced motion, the orange-contrast exception | Brief: the documentation item | — |

Checks (2026-11-20): web ✅ 525/525, validation ✅ 317/317, `pnpm typecheck` ✅ (15/15 tasks), `pnpm lint` ✅ (15/15), Prettier ✅ on every changed file. axe (WCAG 2.0–2.2 A/AA) on the states page, an ended and an open campaign and the 404 page at 360, 768 and 1280: no sideways scroll, no layout shift (CLS 0), and the only finding is white on the brand orange (owner decision, §5.6). Bundle: the largest First Load JS increase over HEAD is +5 kB gzipped (campaign, donation and two admin editor pages); the shared bundle is unchanged at 103 kB. End-to-end (isolated copy): the admin list empty, an admin save toast, the editor's leave dialog and the donor profile toast checked at 360, 768 and 1280 in a throwaway spec (all pass); the ten-spec run's failures all predate this work (`DEVELOPMENT_STATUS.md`).

## 2026-11-20 — UI feedback system, Phase 4: the screens

| Change | Reason | Impact |
|---|---|---|
| **Admin saves answer with a toast** naming what was saved ("Campaign saved", "Invitation sent", "File deleted"), not a "Saved." banner. `FormStatus` takes a `success` title (`null` where the form shows its own outcome, as the password confirmation does); one toast per save, even where a form shows the result twice. **Errors stay a banner** at the form, revealed and focused | Owner decision A; `AGENTS.md` §11 item 18 | Every admin form at once, through `form-shell.tsx`; no page scroll on success any more |
| **Admin Save buttons show the kit's loading state** (spinner, "Saving…" or `pendingText`, width held, disabled) | Brief | 40 buttons, through `SubmitButton` |
| Donor **profile, preferences and photo**, the **team** form and the **donor correction** form: success is a toast ("Profile saved", "Preferences saved", "Photo updated", "Team member saved", "Record corrected"); their errors keep the revealed banner. The email-change buttons show "Sending…" / "Confirming…" and take one press | Same rule | "Team member profile saved successfully!" wording gone |
| **Admin pages have a loading skeleton** (`app/admin/(workspace)/loading.tsx`): header, filters and table rows inside the shell, after 300 ms | Brief | — |
| **Top progress bar** mounted site-wide (links to other pages; not `/api/…` downloads), and a **maintenance banner** shown when `NEXT_PUBLIC_MAINTENANCE_MESSAGE` is set (dismissible per message) | Brief | Build-time value; not yet a Docker build argument (`docs/environment.md`) |
| **One spinner**: the 15 files with their own `Loader2`/`RefreshCw` + `animate-spin` use `Spinner` (still under reduced motion); gate desk wording "Admitting…" etc. | Brief | `grep animate-spin` finds nothing in `apps/web/src` |
| **A campaign not taking donations shows why, in place of the donation card** (`CampaignClosedCard`): "This campaign has ended" / "Donations are paused for now", **See open campaigns**, and its progress. No amount chips, no Donate button, no amount field, no "Donate" section link; no reason invented for a pause | Owner, 2026-11-19 (item 1); `AGENTS.md` §11 item 20 | `donations.spec.ts` › "a completed campaign offers no way to pay" passes again (desktop, phone, 320px) |
| **80G tile reworded**: "Tax relief (80G)" / "Relief is claimed through Form 10BE, issued after our annual Form 10BD filing." | Owner, 2026-11-19 (item 2); §10 forbids the old "Get tax deduction on your donation" | The donation card is about 60 px taller; it still fits a 1280×800 laptop whole (`campaign.spec.ts`) |
| **"Goal reached"** banner on an open campaign whose raised figure has reached its goal (from the record) | Brief | — |
| **Share Campaign** confirms with the "Campaign link copied" pill, or shows the link when the clipboard is blocked | Brief | — |
| **Admin list empties** (campaigns, donors, events, programmes, team, staff, audit log): "No campaigns match" with **Clear filters** when a search or filter emptied the list, "No campaigns yet" when there is nothing (`AdminListEmpty`) | One message for two situations misled | — |
| **Unsaved-changes guard** on the campaign, event, blog and story editors (`useEditorGuard`): "Leave without saving?" on in-site links, the browser's prompt on closing the tab; cleared by a successful save | Brief | Fields set only by script (pickers) do not mark the form; typed fields do |
| **Delete asks first** for a contact message and a campaign progress update (`ConfirmationDialog`, the button names the action) | Owner decision F | Archive of campaigns, programmes and events already asked |

Tests: web ✅ 521/521 (new: 5 for a campaign not taking donations, 10 for the progress bar, maintenance banner, editor guard, list empties and delete confirmation; the `FormStatus` test now checks one toast per save, none for `success={null}`, and the error banner's reveal; `event-form.test.tsx` gained the router mock the guard needs). Typecheck, lint and Prettier ✅ on every changed file. **End-to-end** (isolated copy, Chrome): `donations`, `campaign` and `payment-outcomes` specs on desktop, mobile and 320px: 75 passed, 3 skipped, 12 failed; the 12 are four `campaign.spec.ts` tests that fail the same at HEAD. A wider run (ten specs) and the HEAD comparison are in `DEVELOPMENT_STATUS.md`: every failure there is pre-existing or WebKit-only.

Not changed, with reasons (`DEVELOPMENT_STATUS.md`): the public campaign list and the donor dashboard already had designed empty and error states; there is no "PAN missing" banner because the donor profile has no PAN field to fill in; the reports export stays a plain download link (it must follow the password re-confirmation redirect), so it has no loading toast.

## 2026-11-19 — UI feedback system, Phase 3: the payment flow

| Change | Reason | Impact |
|---|---|---|
| **Never two donations for one basket.** A second press of Pay while one is under way does nothing (a guard, before React re-renders). The checkout attempt is remembered by the tab (`lib/payments/checkout-session.ts`, session storage), and an earlier attempt is checked with the server first: paid or being confirmed goes **straight to its result** (refresh, Back, a duplicated tab), still open **reopens the same order**, failed or cancelled starts afresh | The attempt lived only in memory, so a refresh or Back lost it and the next Pay made a second donation | Storage unavailable: works as before, in memory |
| **Closing Razorpay is "Payment cancelled. Your donation wasn't made."**, information, not an error, with the details kept | It used to reset silently | — |
| **A failed payment shows its reason and the donation reference**, with the details kept for Try again | — | No refund wording (§10) |
| **"Don't close or refresh this page"** while Razorpay is open, and a **full-screen "Confirming your payment…"** while the server verifies | Brief | The status page still decides the outcome |
| **Field checks when a field is left**, corrected live, linked to the input (`aria-describedby`, `aria-invalid`); on Pay with mistakes, **focus moves to the first** | Errors appeared only on submit, unlinked | — |
| **Your details are kept for this visit** and filled in again (session storage) | "Try again keeps the entered details" | — |
| **Offline:** the offline banner is now site-wide (`AppProviders`); Pay says so and sends nothing; the status page **asks again as soon as the connection returns**, even after its wait had run out | Brief | — |
| **Success page:** "Download receipt" shows "Preparing receipt…" and a toast either way (with Try again); Share confirms with the "Copied" pill. **The last browser dialog (`window.prompt`) is gone** | Brief | — |
| Doubled icons removed from the checkout's alerts (the `Alert` draws its own) | Seen in the end-to-end screenshot | — |

Tests: web ✅ 504/504 (new: 10 for the payment flow, 2 for the status page, 4 for the checkout session; the success-page download test replaced by three covering loading, success, failure and no receipt, and the copy test now checks the pill). Taking out the double-submit guard, or the reconnect listener, fails its test. **End-to-end** (`e2e/payment-outcomes.spec.ts`, a stand-in for Razorpay's script, no Razorpay account or money): ✅ 10/10, success, pending, failure, cancellation and double-click, on desktop and phone. `e2e/donations.spec.ts`: 18/20; the 2 failures are pre-existing (below). Typecheck and lint ✅.

Found, not changed (owner decisions, `DEVELOPMENT_STATUS.md`): a completed campaign still shows a disabled Donate button (`donations.spec.ts` › "a completed campaign offers no way to pay" fails; committed code, untouched today); the campaign page's trust strip says "80G Tax Benefit: Get tax deduction on your donation" (`campaign-trust.tsx`), a tax claim §10 forbids until the owner provides one.

## 2026-11-19 — UI feedback system, Phase 2: the rules

| Change | Reason | Impact |
|---|---|---|
| **`docs/ui-feedback.md`**: the building blocks and where each lives; **which pattern, when** (the brief's table, adjusted to the owner's decisions); payments; words; timing and placement; accessibility; code examples; what is not used on this platform; the checks Phase 5 must pass | Owner's brief, Phase 2 | The reference for Phase 4 and every later screen |
| **AGENTS.md §11 item 19**: UI feedback follows that document, and a case it does not cover goes to the owner. **Item 18** amended: a success that leaves the form on screen becomes a toast as each screen moves over; errors at a form and confirmations that replace the form keep the reveal | Permanent rules belong in AGENTS.md | — |
| Archive is a **confirmation**, not an Undo: an archived campaign can only return as a draft (`lifecycle.ts`), so an Undo would not restore what was there. Pause ⇄ resume is the reversible case | Verified against the lifecycle | — |

Baseline for Phase 5's checks (2026-11-19): 1 browser dialog (`window.prompt` in `donation-success.tsx`), 15 files with ad-hoc spinners (35 `animate-spin`). No code changed in this phase.

## 2026-11-19 — UI feedback system, Phase 1: the building blocks

The owner approved the Phase 0 audit and its recommendations (2026-11-19): success messages become toasts while server errors keep an inline banner with reveal; no refund features or refund wording (§10); no PAN at checkout and no "80G validity" banner; no "Email again"; the kit's own toast is extended (no new library); confirmation instead of undo where the lifecycle cannot undo; the status page's polling stays as documented. Nothing is rolled out to screens yet; that is Phase 4.

| Change | Where | Notes |
|---|---|---|
| **Toasts**: one `toast` API callable from anywhere (`success`, `error`, `warning`, `info`, `loading` → `update`, `undo`, `copied`), white card with an icon in a soft circle, title, one optional line, an action, a close button and a countdown bar; bottom right (desktop) or bottom centre (phone); three at most, newest on top; 4s / 6s / errors stay; hover or focus pauses; Esc closes; `role="alert"` for errors. A development warning flags "successfully", "!" and "Error:" | `packages/ui/src/primitives/toast.tsx` | Replaces the kit's unused context toast; `ToastProvider` (already mounted) and `useToast` keep their names |
| **Button** `isLoading` now always disables (no double submit), takes `loadingText`, and holds its width while loading via a client-only child, so `Button` stays usable in server components | `primitives/button.tsx`, `button-width-lock.tsx` | |
| **Spinner** (the one spinner); **skeleton variants** (`SkeletonText`, `SkeletonAvatar`, `SkeletonCard`, `SkeletonTableRow`); every skeleton appears only after 300ms and pulses by brightness, so custom fills keep their colour | `primitives/spinner.tsx`, `skeleton.tsx`, `styles/tokens.css` | Existing skeletons get the delay too |
| **Banner** (lasting conditions, dismissal remembered), **FieldError** + `fieldErrorProps`, **ErrorBoundary** (one section), **OfflineBanner**; `StatusBadge` gains the real donation statuses (`successful` shown as "Paid", `cancelled`); layer tokens `--z-sticky/overlay/banner/toast` | `packages/ui/src/patterns/`, `ngo/status-badge.tsx` | |
| **Error mapper** `friendlyError`: API codes, network and offline → a short title and what to do next; a 5xx never shows its text; the API's human 4xx messages are kept | `apps/web/src/lib/feedback/error-messages.ts` | |
| **`useAsyncAction`** (loading → success or error toast with Try again; ignores a second run in flight; reads `{ ok, error }`), **`useUnsavedChangesGuard`** (tab close, and in-site links with a "Leave without saving?" dialog; not the Back button, documented), **`TopProgressBar`** | `apps/web/src/lib/feedback/`, `components/feedback/` | |
| **`/dev/ui-states`**: every block live, for review; 404 when `APP_ENV=production`, not indexed | `app/dev/ui-states/page.tsx` | |

Tests: web ✅ 486/486 (28 new: the mapper, `useAsyncAction`, toasts, Button loading, the confirmation dialog, skeletons, Banner, OfflineBanner, ErrorBoundary, the unsaved-changes guard). Typecheck and lint ✅. `/dev/ui-states` checked in Chrome at 1280 and 390px with no console errors.

## 2026-11-19 — After a save, the page goes to the message

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **`useRevealResult`** (`apps/web/src/lib/ui/reveal-result.ts`): when a save's result appears, scroll it into view (only if it is not already fully visible; instant for reduced motion) and move focus onto it (`tabindex="-1"`, so it is not a Tab stop). Only after the person has pressed, clicked or submitted on the page, so a message present on load never takes focus | Owner's request: after saving anything, the view should be on the message (AGENTS.md §11 item 18) | A keyboard or screen-reader user is taken to the result as well | — |
| **Applied site-wide:** `FormStatus` (every admin form that uses it, 23 files); and the forms with their own messages: team member, staff password, donor correction, contact, newsletter (footer, home, blog, confirm/unsubscribe), volunteer application, event registration (form and flow) and cancellation, donor profile (and email change), donor settings, profile photo, stay connected, and a failed payment at checkout. The team form's own scroll-to-top-or-form logic was replaced by it (its scroll to top after a redirect from create stays). `Alert` (`@sailent/ui`) now declares the `ref` React 19 already passes through | One behaviour for every save | Not applied to sign-in forms, per-field errors, live validation notices or inline results next to the button pressed | — |

Tests: web ✅ 458/458 (5 new: no reveal on page load; scroll and focus after acting; focus without scrolling when already in view; instant scroll for reduced motion; `FormStatus` reveals "Saved." and errors on every save, including a repeated result. Taking the hook out of `FormStatus` fails it). Checked in Chrome: saving Admin → Settings from 2,318px down the page brought "Saved." into view, focused. Typecheck and lint ✅.

## 2026-11-19 — Admin settings: no password re-confirmation

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **Saving Admin → Settings no longer asks for the password** (`PATCH /admin/settings` is not `@Sensitive()`; the page's re-auth panel and its description were removed; `settings.update` is no longer flagged sensitive in the permission catalogue) | Owner's request (2026-11-19); AGENTS.md §11 item 17 | Needs `settings.update`, and every change is still audited. Other sensitive actions are unchanged. The catalogue flag is display-only (the roles screen); a database seeded before this shows it until the seed is re-run | — |
| **Tests follow the new rule** (`test/settings.spec.ts`): a fresh login saves and the change is audited; a staff member holding only `settings.read` is refused 403 and nothing changes. The old "requires a fresh re-authentication" test was replaced, not skipped. Putting `@Sensitive()` back fails the new test | CLAUDE.md §5: refusal paths stay tested | — | — |
| The page no longer calls the audit log "immutable" | `SECURITY.md` records it as not tamper-proof | — | — |

Tests: API settings, RBAC and CMS ✅ 91/91; web ✅ 453/453; database ✅ 180/180; typecheck and lint 12/12.

## 2026-11-19 — Donation receipt PDF: the owner's design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **The receipt PDF in the owner's layout** (`packages/documents/src/receipt-pdf.ts`; AGENTS.md §11 item 16): organisation header, registrations strip, amount panel, donor and payment boxes, the gift's table, the tax note beside a computer-generated note, a thank-you band with a verification QR, and a footer on every page. Brand colours (orange band, navy band) instead of the mock's blue-green | Owner's design | Same for the emailed and the downloaded copy, which differ only in what each may carry | — |
| **What each copy carries (owner's choices):** the emailed copy has the payment id and the donor's email and phone **masked** (`maskEmail`, `maskPhone`, applied inside the PDF whatever the caller passes) and city/state; the downloaded copy has the donor's name only. No donor PAN, signature, 80G validity, "non-corpus", fee lines, UTR or UPI id | §10 and the reference-as-capability rule | The organisation's address, contacts, PAN, 80G and 12A come from Admin → Settings (`organisationFromSettings`), only when entered | — |
| **"Scan to verify this receipt"**: a QR code of the donation's page, on both copies. The API now reads `APP_PUBLIC_URL` (refused in production unless public https), added to `.env.example`, the API's Cloud Run template and DEPLOYMENT.md | Owner's choice | Production must set `APP_PUBLIC_URL` on the API (the Cloud Run template uses `${SITE_URL}`) | — |

Tests: documents ✅ 17/17 (masking, only-entered registrations, no contacts or payment id on the public copy, no non-record claims, QR only with a URL, pagination, determinism); worker ✅ 91/91 (the emailed copy holds the masked email and the payment id, never the raw email); API donations and config ✅ 82/82 (the download holds no email or phone; `APP_PUBLIC_URL` refused in production when http or localhost); web ✅ 453/453; validation ✅ 317/317; config ✅ 49/49. Typecheck and lint 15/15; `pnpm check:deploy` 46/46. The QR decodes to the donation's page from a 100 dpi render (html5-qrcode, the gate's own decoder); the real local receipt `SFL-2026-003176` downloaded through the site.

## 2026-11-19 — Donation success page: the owner's design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **The donation success page in the owner's layout** (`components/donations/donation-success.tsx`; AGENTS.md §11 item 15): a receipt card (tick, "Thank you, {name}!", "Payment successful", the amount in figures and in words, date and time in IST, then payment, donation, and donor-and-organisation details) beside a payment summary, the tax note and help. Two columns from `lg`, one below. The waiting, failed and missing states keep their narrow column | Owner's design (2026-11-19) | Brand colours and fonts, not the mock's: orange "Download receipt (PDF)", blue outline "Back to the campaign", soft blue "See other campaigns" | — |
| **Left out by the owner's choice:** payment id, UTR, UPI id, donor PAN and donor email (the page opens for anyone with its link), fee lines and SSL/PCI claims (not records), and "Email again". The organisation's PAN, 80G, 12A and registration numbers show only when entered in Admin → Settings, never demo values (`getOrganisationRecords`) | AGENTS.md §10 and the reference-as-capability rule | — | — |
| **"Download receipt (PDF)"**: `GET /donations/:reference/receipt/pdf` (public, 10 per minute, `no-store`) serves the emailed receipt without the payment id; only the current receipt (not a superseded one); the BFF passes `Content-Disposition` through | Owner's choice | Same file each time (deterministic) | — |
| **"Share this campaign"** shares the campaign's link (share sheet, or copied), never the page's | Owner's choice: the page's link is private to the donor | — | — |
| **Fits one laptop screen** from `lg`, with no scrolling: tighter page padding, the detail groups side by side, the programme under the campaign, the Razorpay line in the summary card, a narrower summary column (360px) and compact note cards. Content ends at 692px under a 132px header (1180–1920px wide) and at 733px on 1024×768 | Owner's request ("I don't want to scroll") | Phones still stack and scroll | — |
| **New package `@sailent/documents`**: the receipt PDF, the PDF drawing helpers and the logo, moved out of the worker so the API can draw the same receipt. `rupeesInWords` moved to `@sailent/validation` (the page needs it in the browser, without pdf-lib) | One receipt drawn by one piece of code | Worker and API depend on it; the Dockerfiles need no change (`pnpm check:deploy` 46/46) | — |

Tests: web ✅ 453/453 (8 new); API donations ✅ 62/62 (2 new; leaking the payment id into the PDF fails one), and the full API run 978 passed, 9 skipped with 3 cross-suite races (`public-api`, `media`, `rbac`), each passing alone; worker ✅ 91/91; documents ✅ 5/5; validation ✅ 317/317. Typecheck and lint 15/15, Prettier clean. Checked against the real local donation `DON-TX7B7Z8D` at 390, 768, 1024 and 1440px (no horizontal overflow, no page errors), and the PDF downloaded through the BFF with its filename.

## 2026-11-19 — Donation receipt email and PDF receipt

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **A professional thank-you and receipt email** (`processors/donation-confirmation-email.ts`): the logo (inline), DONATION RECEIVED, "Thank you, {first name}!", the amount in a summary card with a "View your donation" button, the lines of the gift and the total, the receipt details (receipt number, received from, date and time in IST, payment method, payment reference, donation reference), the approved "not a tax-exemption certificate" note, and "Need help?" with the contacts from Admin → Settings | Owner's request: a market-standard email. The old body was plain, and the stored template replaced it entirely | Same subject as before (still from the template). Works at phone width | — |
| **The receipt as a PDF attachment** (`lib/receipt-pdf.ts`): one A4 page, drawn from the receipt's own frozen snapshot: organisation and contacts, the registration number when one is set, "Received with thanks from", the amount in figures and in words (Indian grouping, `lib/amount-in-words.ts`), the details, each line with quantity and unit price, the total, the same tax note, and the receipt number on every page. A long gift continues onto further pages. Deterministic, so a retried email carries the same file | Owner's choice. A guest donor has no account, and this email is their only copy | `Donation-receipt-<receipt number>.pdf`. If the PDF cannot be made, the email still carries every detail | — |
| **An administrator's edited template appears as "A note from our team"**, and only when its body differs from the shipped wording (`isCustomised` in `lib/templates.ts`). The event confirmation uses the same rule now, instead of "version above 1" | Owner's choice. Reverts and test runs raise the version without anyone writing a word | The shipped defaults are exported from `@sailent/database` (`NOTIFICATION_TEMPLATE_SEED`) | — |
| **Shared building blocks**: `lib/email-parts.ts` (email pieces) and `lib/pdf-kit.ts` (PDF drawing), used by both confirmations | Both emails look the same and stay that way | The event pass PDF is byte-identical before and after (checked). Amounts with paise now show two decimals (₹2,510.50) | — |
| **The API test suite no longer leaves its template edits behind** (`test/notifications.spec.ts`): the templates are put back through the API after the block | The suite runs against the development database: the donation receipt's live body was a test fragment ("Hello {{donorName}}" and a bare table), and `volunteer.approved`'s subject was "Edited 6c013c51" | The two local templates were restored to the shipped wording through the admin API (v107 and v316, noted in their history) | — |

Tests: worker ✅ 113/113 (38 new: 5 for the processor, 7 for the email body, 5 for the PDF, 17 for amounts in words, 4 for `isCustomised`); `notifications.spec.ts` ✅ 32/32, with every template's content hash identical before and after a run. Going back to the version rule fails the "does not repeat the shipped wording" test. Typecheck, lint and Prettier clean. The email was checked at 640 and 390px, and the PDF for one page and for 30 lines (3 pages).

## 2026-11-19 — Security audit: fixes

From a full application security audit. Each fix has a regression test that fails when the fix is taken out (checked for every row).

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **The campaign video upload checks who is calling** (`uploadCampaignVideo` in `apps/web/src/lib/admin/actions.ts`): the caller must hold `campaign.create` or `campaign.update`, **as the API reports it** (`staffHolds()` → `GET auth/me`), before anything is written. Failure messages no longer include file-system paths | **High.** The only admin server action that does its work on the web server instead of through the API had no check at all. A server action is a public endpoint and the staff cookie is unsigned JSON that the middleware only checks for presence. Proven against a production build: a POST with a forged cookie wrote a file to `public/uploads/videos/` (up to 100 MB per call) | Staff with campaign permissions upload as before. The same forged request is now refused and writes nothing (re-proven on a rebuilt production build). Every other server action was checked: all of them go through the API first | — |
| **Dependencies:** `next` 15.5.25 → **15.5.29** (critical: remote code execution in the image optimiser; a Server Actions DoS); overrides `body-parser@1` 1.20.8 → **1.20.9**, `multer` 2.4.0 → **2.5.0**, `qs` 6.16.0 → **6.16.2** | Critical and high advisories with patch releases | Patch versions only. `pnpm audit --prod`: 0 critical, 2 high (`drizzle-orm`, `zod`: majors, owner decision), 3 moderate. Full suites, typecheck, lint and a production build pass | — |
| **Rate limits on the public event routes** (`event-registrations.controller.ts`): code requests 5, code checks 10, payment orders 10, guest registrations 10, each per client per 15 minutes | **Medium.** Without them, one client could send codes to any number of addresses and try codes without limit | Normal use is far below the limits | — |
| **No open redirect after donor sign-in** (`lib/security/return-path.ts`): the return path is resolved as a URL and kept only if it stays on this site | **Medium.** `/\evil.example` passed the old prefix check, and browsers read it as `//evil.example` | Sign-in returns to the same pages as before | — |
| **Oversized or unreadable request bodies get 413/415, not 500** (`AllExceptionsFilter`) | **Low.** The body parser's refusals were treated as crashes: logged as unhandled and sent to error tracking, so anyone could flood error tracking | A 413 or 415 in the usual error envelope. The 100 kB JSON limit, which bounds the zod advisory, is now covered by a test | — |
| **Upload forms are capped, not just their files** (`storage/upload-limits.ts`, on the avatar, media and document uploads): a few fields of at most 16 KB each | **Low.** Multer allowed any number of 1 MB text fields, all held in memory, on a route any donor can reach | The longest real field (a 2,000-character document description) fits | — |
| **The BFF proxy reads request bodies with a 10 MB ceiling** (`lib/api/bounded-body.ts`) | **Low.** `arrayBuffer()` had no limit. Next.js truncates bodies at 10 MB where the middleware runs, but the middleware skips paths ending in a file extension, which the proxy still accepts | Over 10 MB: 413 instead of a silently truncated upload | — |

Found and **not changed** (owner decisions, listed in `DEVELOPMENT_STATUS.md` §2): the site's CSP blocks every campaign video (YouTube, Vimeo and direct files); the 100 MB Server Actions body limit; the campaign video upload cannot work in production (Next.js does not serve files added after the build, and Cloud Run's disk is per instance); the `drizzle-orm`, `zod` and Nest 11 upgrades.

Tests: API ✅ 979 passed, 9 skipped (one cross-suite race in `public-api.spec.ts` passed on re-run); web ✅ 445/445; worker ✅ 75/75; validation ✅ 300/300; config ✅ 49/49; database ✅ 180/180. Typecheck and lint 13/13; production build passes on Next.js 15.5.29.

## 2026-11-19 — Registration email: passes only in the PDF

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **The "Your entry passes" section is removed from the email body**: the booking reference line, each pass with its inline QR code, and the "Show each QR code…" note. The opening says the passes are attached as a PDF, and "Before you go" starts with "Show each person's QR code from the attached PDF at the entrance". The QR images are no longer attached separately | Owner's request: the passes are in the attached PDF | Attachments are now the logo (inline) and the PDF. If the PDF cannot be made, the email falls back to listing the passes with their QR codes, as a guest without an account has no other copy | — |

Tests: worker suite 75/75. Covered: the section is absent when the PDF is attached, it is present only when the PDF fails (forced in a test), and turning the section on again fails 3 tests. One real email was sent through Resend and accepted.

## 2026-11-19 — Registration email: PDF passes and a professional layout

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **The passes as a PDF attachment** (`apps/worker/src/lib/pass-pdf.ts`, `pdf-lib` 1.17.1): one page per person, in the same layout, colours and wording as the website's downloadable pass. The QR code is vector, ₹ is drawn as a shape, and the output is deterministic, so a retried email carries the same file | Owner's request: the original pass as a PDF | `Entry-pass(es)-SF-EVT-….pdf`, about 43 KB for two passes. Standard PDF fonts: characters they lack (e.g. Devanagari) are left out of the drawn text; the email shows them | — |
| **A professional confirmation email** (`processors/event-registration-email.ts`): the logo (inline), BOOKING CONFIRMED, an event details card with a button, each pass with its QR code (stacked on phones), a payment summary (line item, total, method, reference, date), "Before you go" and "Need help?" | Owner's request: a market-standard email | The stored template still sets the subject. Its body appears, as "A note from the organisers", only once an administrator has edited it (version > 1); the seeded wording would repeat the layout | — |
| **Only recorded details**: the help section and the PDF footer show the contact email and phone from Admin → Settings, and nothing when none is set | The website pass prints a placeholder support line | — | — |

Left out of the PDF on purpose: "Section 12A & 80G Registered NGO" (AGENTS.md §10: no tax claims until the owner provides them; settings hold none), and the attendee's email or phone (a pass is shown at a gate and printed).

Tests: 4 for the PDF (pages, size, identical bytes when regenerated, unsupported characters, long titles), 6 for the email body (section order, free booking, uneven amount, contacts, escaping, administrator's note), 1 for the layout logo, and 3 for the confirmation against the local database (logo, QR and PDF attachments; payment summary; edited template). Breaking the PDF attachment or the template rule fails them. Checked: the email for the local booking at 640 and 390px; both PDF pages rendered; the gate kiosk read a QR code cut from the PDF; one real email with the PDF sent through Resend and accepted. Worker suite 72/72.

## 2026-11-19 — Registration email: entry passes and payment

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **Every registration confirmation now ends with the booking details** (`event-notifications.processor.ts`): each person's name, pass number and **QR code**, shown in the email and attached as a PNG; and, for a paid booking, **Payment received** with the amount actually paid, the Razorpay payment reference and the date (IST) | The email only said "your place is confirmed": no pass, so a guest without an account had no copy of it, and no payment information | Free bookings get their passes and no payment section. The saved template's wording stays on top; the details are added after it, so an edited template cannot drop them | — |
| **Attachments in the mail module** (`lib/email.ts`): base64 content with an optional content id for inline images, counted in the retry-safety key | Needed for the QR codes | `qrcode` 1.5.4 added to the worker (the version the website uses; nothing new downloaded) | — |

The pass numbers come from `passesOf`, the same function the gate checks with, and the QR codes encode them exactly. The payment lines are the booking's own `paid_amount` and `payment_id`, never recomputed.

Tests: 3 for attachments (including the request the real SDK sends) and 2 for the email against the local database: a paid group booking (both passes, QR images byte-identical to the pass numbers, ₹ amount, reference, date) and a free booking (pass, no payment). Leaving the details out fails both. Checked: the email built for the local booking at 640 and 390px; the gate kiosk read the QR image taken from the email; one real email sent through Resend and accepted. Worker suite 60/60.

## 2026-11-18 — Gate desk: Auto-Admit result and the Admitted list

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **A pass this desk has just admitted shows "ADMITTED"** on a green card | After a fresh admission the card was turned into the "already admitted" state, so it read ALREADY ADMITTED about the person just let in | "Already admitted" now appears only for someone admitted earlier or at another desk | — |
| **A pass held in front of the camera is looked up once** (`createRepeatScanGuard`, `lib/admin/camera.ts`), in the kiosk and on the check-in page. Repeat reads are ignored while it stays in view; it counts as new after 4 seconds out of view. A different pass is never held back | The camera reads a pass many times a second. About 1.2 seconds after Auto-Admit it was looked up again, came back "already admitted", and played the alert sound | Typing a pass in is unaffected | — |
| **The Admitted tab lists everyone admitted to the event**, newest first, with the time in IST (`admittedEntries`, `lib/admin/gate.ts`) | It listed only this desk's check-ins since the page opened, so a reload showed "Admitted (0)" while the header counted people in | It agrees with the header; other desks' admissions appear on reload. The tab's small text uses `text-xs` (it used the undefined `text-2xs`) | — |

Tests: 3 for the list, 3 for the repeat guard, 4 for the kiosk (fresh admission shows ADMITTED; an earlier admission still shows ALREADY ADMITTED; a held pass is looked up once while a different pass still is; the Admitted tab on load). Breaking each fix fails its test. Checked in Chrome with the local data, read-only: the tab showed 2 on load; with Auto-Admit on, a pass held up for 8 seconds made one lookup; no records changed. Web suite 428/428.

## 2026-11-18 — Gate desk: leaving the scanner no longer crashes

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **Every scanner stop goes through one helper** (`createScannerStopper`, `lib/admin/camera.ts`) in the kiosk and the check-in page. A stop already under way is shared, and nothing is thrown | Leaving the gate desk ("Exit Desk") asked html5-qrcode to stop twice: the camera effect's cleanup, then the unmount cleanup. The second request threw synchronously ("Cannot transition to a new state, already under transition"); the `.catch()` never saw it, and the next page showed "Something went wrong" | Exit Desk opens the attendee list normally | — |
| **A camera that finishes starting after the page was left is switched off** | Leaving while the camera was still starting left it running in the background | — | — |

Tests: 4 for the helper (against a scanner that throws like html5-qrcode), and 2 for the kiosk: leaving while the camera stops must not throw, and must stop once; leaving while it starts must switch it off. Putting back the old cleanup fails the first with the user's exact error; removing the switch-off fails the second. Checked in Chrome: Exit Desk with the camera running and while it was starting, both landing on the attendee list with no error and the camera off. Web suite 418/418.

## 2026-11-18 — Event pass: barcode removed

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **The decorative barcode is removed from the event pass**: from the on-screen pass (`components/events/event-entry-pass.tsx`) and from the downloaded image (`download-pass.ts`). The pass ID stays under the QR code, slightly larger, captioned "Pass ID • Non-Transferable" (it said "Security Scan Code", which would now name nothing) | Owner's request. It was not a real barcode symbology, so nothing could scan it; the QR code is what the gate reads | Layout otherwise unchanged. Checked before and after at 390, 768, 1024 and 1440px and in the downloaded image: no overflow; the pass is about 31–34px shorter below 1024px, and the same height above | — |

## 2026-11-18 — Phone testing over https

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **`pnpm dev:https`** (`scripts/dev-https.mjs`) serves `https://<laptop address>:3443` in front of the dev server, with a certificate for this computer's network addresses signed by a local authority made on first run. It also serves the authority's certificate at `/dev-https-ca.crt` for phones to trust. Files are in `.dev-https/`, now git-ignored | A phone on `http://<laptop>:3000` is not a secure page, so the browser gives it no camera and the gate scanner cannot work there | Development only; `pnpm dev` and `http://localhost:3000` are unchanged. Steps in `DEPLOYMENT.md` §3, "Testing on a phone" | — |
| **iPhone set-up:** a plain-http setup page (`http://<laptop address>:3080`) with the certificate download and the iPhone steps. The script logs phone visits and certificate refusals. A refused camera on an iPhone now points to Settings → Safari → Camera | iPhone Safari refuses an untrusted certificate, so it could not open the https address to fetch the certificate. Tapping past the warning does not unlock the camera there | The phone must trust the certificate once | — |

Checked: the certificate covers `localhost`, `127.0.0.1` and the current network address, and verifies against the local authority. Pages load over strict https. In phone-sized Chrome with a simulated camera showing a QR pass, signing in worked and the gate read the pass (secure page, no errors), both when the certificate is trusted and when the warning is tapped through.

## 2026-11-18 — Gate scanner camera fixed

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **The camera is allowed on the two scanner pages** (`/admin/gate/:id`, `/admin/events/:id/check-in`): `Permissions-Policy` sends `camera=(self)` there; every other page keeps `camera=()` (`lib/security/permissions-policy.ts`, `next.config.ts`) | The site-wide `camera=()` (Phase 11/12) made every browser refuse the camera on the gate scanners, on every device | The scanner works on a secure page (https, or `localhost` on the computer) | — |
| **The camera area is on screen while the camera starts** (both scanners) | It was `display:none` until start finished; html5-qrcode measured 0×0, threw ("minimum size of 'config.qrbox' … 50px") and never started reading, so the preview showed but no pass was read | Checked in Chrome with a QR pass as the camera image: read on both pages after, not before | — |
| **Camera failures say why** (`lib/admin/camera.ts`): not a secure page, permission refused, no camera, camera busy | One generic line for every cause | A phone on `http://<laptop IP>:3000` is told it needs https | — |

Tests: 4 for the messages, 2 for the scanner policy (including that `next.config` sends it only on the scanner routes, after the site-wide header), 2 for the kiosk (the camera area is visible when the camera starts — it fails with the old behaviour — and the refusal message). Web suite 411/411.

## 2026-11-18 — Email through Resend

Owner's decision: Resend replaces Brevo as the email provider. The sending code, the startup checks and the deploy templates changed; what each email says and when it is sent did not, except where noted.

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **One mail module, `apps/worker/src/lib/email.ts`** (replacing `lib/brevo.ts`), with the official SDK `resend@6.35.0` (pinned). One client per process. It checks the recipient's address before sending, sends HTML and plain text, and never throws: `not_configured`, `rejected` (permanent) or `unreachable` (retried by the queue) | Owner's choice of provider | Every email the worker sends: sign-in, email-change and event registration codes; donation confirmation and receipt; event registration and cancellation; the four volunteer emails; contact-form notice; newsletter confirmation; staff invitation and password reset | — |
| **A retry cannot send twice.** Each send carries an idempotency key derived from the message itself (Resend keeps keys for 24 hours). A rate-limited send waits once and tries again | A retried job whose answer was lost sent the email again | — | — |
| **One branded, phone-friendly layout** (`lib/email-layout.ts`) around every email, including administrators' stored templates. Code and receipt emails get an inbox preview line, which never contains the code | The bodies were bare blocks of HTML | Wording and stored templates unchanged | — |
| **Receipt email:** the date is in India's time zone, shown in the HTML version too, plus the payment reference recorded on the receipt | The server runs in UTC, so a gift after midnight IST was dated the day before; the HTML version had no date | — | — |
| **Contact-form notices reply to the visitor.** **The send log labels event registration codes as such** (they were recorded as "Sign-in code") | Staff replies went to our own address; wrong label | — | — |
| **Startup checks (`workerEnvSchema`):** `RESEND_API_KEY` (`re_…`), `RESEND_FROM_EMAIL` (`Name <address>` or an address), `RESEND_REPLY_TO`. Setting only one of the key and the sender is refused everywhere. **Production requires both** and refuses an `@resend.dev` sender. The API's unused `BREVO_*` settings are removed | Fail at deploy, not at the first sign-in | **Production behaviour change:** the worker no longer starts without email (it was optional) | — |
| **Deploy:** the worker template reads `RESEND_API_KEY` from the secret `sailent-resend-api-key`. The API template no longer receives any email key. `check:deploy` checks both. `DEPLOYMENT.md` §7 has the setup steps | Least privilege: only the worker sends | Human steps: verify the domain, create the key and the secret | — |

Tests: 21 for the mail module and layout (`email.spec.ts`, including the real SDK with `fetch` stubbed); 3 for code emails and 4 for receipt emails, against the local database (no email sent); 8 for the startup checks (`packages/config`); 1 for contact replies; 2 API tests for an expired donor sign-in code, and for an event registration code that is expired or reused; 1 deploy check. The existing tests moved to Resend's response format.

Not done, and left for the owner: an acknowledgement email to people who use the contact form, and a payment-failure email. Both would be new behaviour; see `DEVELOPMENT_STATUS.md`.

## 2026-11-18 — Admin date and time picker: every minute

| Change | Reason | Impact | Migration |
|---|---|---|---|
| The minute menu in `components/admin/date-time-picker.tsx` lists 00–59, not 00, 05 … 55 | A time such as 10:59 could not be chosen, and a saved time such as 10:07 showed "00" in the minute menu while the header read 10:07 | Event start, end and registration-close times can be set to any minute. Tests: 3 new in `date-time-picker.test.tsx` (each fails against the old list); checked in a browser at 390px | — |

## 2026-11-18 — Event passes and gate check-in: defects fixed

The event pass and gate scanner feature (itself uncommitted) was tested against the real API and local database. These defects were found and fixed:

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **Group bookings admitted per person.** Each pass in `event_registrations.attendees` carries its own `checkedInAt`. `POST /admin/events/:id/check-in` admits one pass; `passNumber` is required when a booking has more than one. The booking becomes `attended` at its first arrival. The attendance sheet stamps every pass (`attended`) or clears them (`no_show`) | Check-in marked the whole booking, so passes 2–4 of a group were turned away as "already checked in" | Kiosk and check-in page list each person with their own Admit / Check In; admission counts are per person | — |
| **Only a pass number can be valid by itself.** `verify-pass` looks up a pass number, registration id or a link carrying one **exactly**; anything else is a staff search by name, email or phone, answered `matchedBy: 'search'`, with LIKE wildcards escaped. Several matches return `multiple_matches` and a list to choose from. Auto-Admit acts only on `matchedBy: 'pass'`, and never on a booking the operator picked from that list | A QR code carrying `%%`, or a name shared by two people, came back **valid** for an arbitrary attendee, and Auto-Admit checked them in | Typed names still work for staff, but always need a person to confirm | — |
| **One admission per pass under concurrency.** Check-in locks the registration row (`SELECT … FOR UPDATE`) for the whole decision; only a fresh admission is audited, and the audit row no longer copies the attendee's name | Six simultaneous scans of one pass gave two admissions and two audit rows | — | — |
| **A cancelled event refuses entry**: `event_cancelled` from verify, 409 from check-in | Passes for a cancelled event still verified and checked in | — | — |
| **One payment, one booking.** Registration refuses a Razorpay payment id that already paid for another booking (409); a unique index covers the race | The same payment details, sent again under another email, issued another set of passes | — | `0037` |
| **Kiosk guest list loads.** `/admin/gate/[id]` fetches every page at the API's 100-per-page limit | It asked for `limit: 200`, the API refused it (maximum 100), the error was swallowed and the list was always empty | Cancelled bookings are shown as cancelled, without a Check In button | — |
| Shared pass rules in `@sailent/validation`: `passNumberFor`, `passesOf`, `isPassAdmitted`, `parsePassCode`, `passQueryFromScan`. "Already admitted" times are given in IST | Four hand-written copies of the pass-number format; server-locale times | — | — |
| **`AGENTS.md` §10 updated (owner decisions):** registration is open without an account (email confirmed by one-time code); a booking holds up to four passes; gate check-in is allowed before the event starts, while the attendance sheet stays closed until the start. §11 item 14's signed-out wording now matches | §10 still said one seat and a donor session, which the code no longer does | Documentation only; no code change | — |

Tests: 7 new API integration tests (`events.spec.ts` "gate passes" and the payment-reuse test), 8 validation unit tests, 4 kiosk component tests (`gate-kiosk-view.test.tsx`). Mutation-checked: removing the row lock, the wildcard escaping, the `matchedBy` guard on Auto-Admit or the guard on a picked booking each fails its test. Checked in a browser against the dev servers at 1440 and 390px (manual entry; the camera cannot run headless). The new per-person rows use defined text sizes; the gate files' other `text-2xs` uses are left as they were (see `DEVELOPMENT_STATUS.md`).

## 2026-10-21 — Pre-push review, last pass (not pushed)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Homepage: the featured band's heading is "Make a Real Difference" again, in the redesigned band | `6e7fa25` changed it to "Real Needs. Lasting Change. Transforming Lives Together." with no recorded owner decision | — | — |
| Events: the "Want to get involved?" panel (→ `/volunteer`) and "Past events" (the latest three; "View all past events" lists all, through the `past=all` the query already parsed) are back under the listing, from the owner's 17 October brief; a past event's link reads "View Details", as that entry decided. New E2E test for both, on the seed's own past event | Owner: restore what the brief required | — | — |
| `docs/api-architecture.md`: `/me/impact` is what a donor's giving bought; the Updates page's `/me/updates` (published impact updates from funded campaigns, paginated) gets its own row | The doc described `/me/impact` as the updates | — | — |
| Client-address forwarding, security review: the web refuses to read the address from either of its own internal headers, whatever `CLIENT_IP_HEADER` says; tests that a browser's forged internal headers and forged `x-forwarded-for` entries are ignored | A misconfiguration could otherwise have let a visitor choose the address the API believes | — | — |
| E2E: on WebKit the featured-rail keyboard test moves with Option+Shift+Tab, the key Safari uses to reach buttons and links | Safari's plain Tab skips them unless the user turns that on; same assertions | — | — |

## 2026-10-21 — Pre-push cleanup: unsupported content out, account navigation, contrast (not pushed)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **Content that was not a record, removed** (each in its feature commit): the story page's per-campaign figures ("60+ Patients daily", "1,200+ Kits delivered" …, and "100% Direct aid / Verified NGO / 80G Tax exempt") — the campaign's recorded raised amount, goal and (from five) donor count instead; About's "6+ States / 20+ Districts / 100+ Communities" and the presence map's nine fixed state pins (the map draws the API's regions only); the homepage spotlight section, whose press names were invented (the section and its test are gone); the hero's "100% Tax Exemption Under 80G" and "Verified Transparency"; the checkout's "80G Eligible" badge and both "non-refundable" statements (back to the reviewed wording: a receipt by email, 80G relief through Form 10BE); two invented testimonials that reused other people's portraits, the 5/5 stars and the locations added to the four fixtures; About's "Registered as: Public Charitable Trust" default — the identifiers list only what Admin → Settings holds again, with the demo notice ("each is a dummy value marked DEMO") back; the events banner's description, which called an illustrative composite authentic; and the design-system notes (`design-system/sailent-foundation/MASTER.md`, `pages/donation-flow.md`, `pages/donor-dashboard.md`), which prescribed a refund notice, an "exempt from tax under Section 80G" declaration, "80G receipts" and a PDF download, "12A + 80G registered", and the white button label | Owner, 2026-10-21: remove unsupported content and do not invent replacements (`AGENTS.md` §10, §12 item 2) | The homepage keeps its order with the spotlight gone; the identifiers block reads "Our registration details are being added" when nothing is entered | — |
| **Account navigation below 1024px**: the "My Account" card links Dashboard, Payments, Saved Campaigns, Profile, Settings, Updates, Events and Volunteering (the desktop rail's pages and order) and marks the current one with `aria-current`; "Campaigns Supported" is now "Saved Campaigns", the page it opens. New E2E test: every account page is linked at every width | Owner: Settings, Updates, Events and Volunteering had no link on phones and tablets | — | — |
| **Event registration**: the form no longer asks for an email address nothing used; it names the account address the confirmation goes to (the API queues `event.registration.confirmed` to it). The "+91" prefix no longer looks like a menu | Owner | — | — |
| **Restored, as the requirements say**: the homepage community call-to-action (`AGENTS.md` §11 item 6 — no record of a request to remove it); the blog's category chips (`docs/phase-10.7.md`: "featured lead post, category chips, search, pagination"), with pagination keeping the category or tag and the "featured" lead only on the unfiltered first page; the carousels stop for good when touched, scrolled or keyed, as before (`6e7fa25` had them resume after 3.5 s, which WCAG 2.2.2 does not allow for a sighted touch user with no visible pause control) | Requirements and decisions already on record | — | — |
| **Contrast (WCAG AA)**: filled orange keeps `#EB6A1F` with a navy label (owner, 2026-10-21; `AGENTS.md` §11 item 12), hover `#F07A33`, pressed `#EB6A1F`; orange text uses `--cta-ink`, never `#EB6A1F`; the event pages' grey labels, the payment status chips (green, amber, red), the registration form's greys and the story and blog dates were darkened | Owner: accessible text and status colours, keeping the orange | The axe probe over 24 pages found 13 low-contrast nodes after the fills changed, all of them greys, and they were then fixed | — |
| **Fixed**: the campaign search box lost what was typed before hydration (now uncontrolled, as the programs search), and a native submit no longer adds `&status=active`; the events empty state no longer says past events are listed below | Product defects found by the E2E failures | — | — |
| **Rate limits per client for server-rendered calls** (new commit): `donorFetch` and `adminFetch` send the client's address with `INTERNAL_API_SECRET`, as the BFF and the sign-in actions already did, so a donor's or editor's pages count against that client's limits instead of one bucket for the web server's own address. Unit tests for the forwarding with and without the secret and address. The E2E stack gives each Playwright project its own documentation-range address (test-only secret and header in `playwright.config.ts`) | Production behaved as one client for every signed-in page; the E2E projects ran into each other's 429s | Limits unchanged (`apps/api/test/rate-limit.spec.ts`); with the variables unset nothing is sent, as before | — |
| **E2E tests (new commit)**: the blog article test is scoped to the article with the post's h1 (the related-post cards are articles too); the campaign status menu is opened once hydrated; every assertion kept | Test mismatches found by the investigation | — | — |

## 2026-10-21 — Pre-push review: fixes folded into the feature commits (not pushed)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| **Receipts are issued only at capture again** (decision A6). `GET /me/donations/:id` and `/receipt` no longer issue a missing receipt; `ReceiptsService.issue` and `MeModule` are as on `origin/main` (no early return, no `DonationsModule` import), and the donor service's "nothing here writes money" comment is back. New tests in `test/me.spec.ts` ("reading a donation writes nothing"): a successful donation without a receipt is served with none and its receipt route answers 404, under six concurrent reads too; a pending donation has none; another donor gets 404 and nothing is issued | Only the capture transaction makes a donation successful, and it issues the receipt in the same transaction, so the read-time path served only seed or hand-made rows — and it dated the receipt and chose its financial-year book by the time of the read, without the payment reference | The donation page's receipt card no longer polls for a receipt (six `router.refresh()` calls, built for the read-time issuing, which also ran the E2E stack into the API's rate limit): it offers the receipt, says none has been issued, or says the payment is not confirmed. The payments table links a receipt only where one exists | — |
| **Profile photo limits** (`apps/api/src/modules/me/avatar.ts`): `PATCH /me` no longer accepts `avatarUrl`; without object storage, production refuses an upload (503) and elsewhere a photo is stored inline only up to 256 KB; every read serves the stored value only if it is an http(s) URL of at most 2,048 characters or an inline JPEG/PNG/WebP within the cap; the session token never carries an inline image. Ten new tests ("the profile photo"): no session or a staff token → 401; no file or an empty one, a script named `.png`, an SVG → 422; over 5 MB → 413; over the inline cap → 422; production without storage → 503 with nothing changed; `PATCH /me` with a 10 KB URL → 422; five unsafe stored values served as `null`; one donor's photo leaves another's alone; with an object store, only the URL is stored | Any string up to the request limit could be stored and then sent in every profile response and every session cookie | Uploads through the dashboard work as before | — |
| **Events pages** (events commit): the event page and `/events/<slug>/register` show what the shared rule says — cancelled, finished, closed (with the deadline when it has passed) and full, as the event panel they replaced did — instead of a form the API refuses; no nested `<main>`; the registration page has an h1; the event page's breadcrumb ends at the event, not "Register"; the hidden "Register to attend" and "Register my place" strings (test leftovers) are gone; the terms link goes to `/privacy-policy`; the form's placeholders are neutral. No invented data: no "Karnataka" after every city, no "Environment" or "Community Support" category for an event without a programme, no "Demo event summary.", no made-up contact email or phone (only what the organisation entered, with a real `tel:` link), no `/images/event-<slug>.webp` guess; share links use the canonical address, so they no longer render as `#` | The review found the redesigned pages offered registration for cancelled and past events, and printed invented values | — | — |
| **Footers** (layout commit): the desktop and phone footers no longer fall back to the demo address, phone and email (`lib/demo-org.ts` supplies those in development only); with nothing configured they offer the contact form | Production would have published a made-up address and phone number | — | — |
| **Donor dashboard** (dashboard commit): the payments, saved and profile pages keep their h1 below 1024px (read out, not drawn); the banner reads "Dashboard, <name>" (no space before the comma); a supported campaign with no goal shows no progress bar instead of an invented 55%; the progress bar has a name; the two "Donate" links go to `/campaigns/<slug>#give` (they pointed at a route that does not exist) | Accessibility and correctness | — | — |
| **Homepage** (home commit): the testimonial star rating has `role="img"`, so its label is allowed (`aria-prohibited-attr`) | Accessibility | — | — |
| **E2E tests brought up to the redesigned pages**: the events card's "Register Now" goes to `/events/<slug>/register`; "journey: homepage → events" checks the event's h1, its date and place and the registration form; the donor registration test registers on the registration page (terms ticked, "Confirm Registration", "Registration Confirmed!"); the overview and sign-out tests expect the "Dashboard, <name>" banner | The tests described the pages before their redesigns | — | — |

## 2026-10-21 — Local history rewritten into twelve feature commits (not pushed)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| The four unpushed local commits (`9b2305a` "working on user dashboard", `6e7fa25` "added box shadow and effect and ui changes", `1bdb355` "ui fixing", `518a3c2` "working on about page") and the uncommitted work of 2026-10-08 to 2026-10-21 replaced by twelve commits on `main`, one per feature, in dependency order: UI primitives, header and footer, campaigns, donor dashboard (`0024`), stories (`0025`), programmes, About and the retired `/team` pages, homepage, blog, admin donations, events, documentation. Every commit typechecks on its own. The entries below marked "(uncommitted)" from 2026-10-08 to 2026-10-17 are now in those commits. Backups: `refs/backup/2026-10-21/pre-rewrite-main` (= `518a3c2`) and `refs/backup/2026-10-21/working-tree` (the whole working tree as it was, without ignored files or secrets) | Owner, 2026-10-21: rewrite the four unpushed commits into accurate, logical commits before Member Management starts; push nothing | `origin/main` (`5b63b32`) is unchanged; local `main` is twelve commits ahead of it. Nothing is pushed | `0024`, `0025` (local only) |
| Left out of the history: the 172 third-party files under `.agents/skills/` that `1bdb355` committed (they stay on disk, untracked), the three `.pyc` files from `518a3c2`, and the five PNGs `518a3c2` added (`Children Deserve a Brighter Future.png`, `Every Child, A Brighter Future-desktop.png`, `about-hero.png`, `hero-banner-desktop.png`, `hero-banner-mobile.png`), which the working tree had already deleted | Owner: no tool files, `.pyc` files or unapproved images in commits | All of them remain in the backup refs | — |
| Kept: the donor Settings page and form and the Updates page, which `9b2305a` deleted, unchanged; their entries in the account navigation; the settings action revalidates `/dashboard/settings` again (`9b2305a` had pointed it at the profile page); `e2e/dashboard.spec.ts` keeps its settings test and its redirect checks for both pages | Owner: preserve Settings and the newsletter preferences unless a verified replacement exists (none does); review the Updates deletion separately | A donor reaches both pages from the desktop account rail. Below 1024px the account card offers only Dashboard, Payments, Saved and Profile, so Settings and Updates (and Events and Volunteering) are not linked there — an open question for the owner (`DEVELOPMENT_STATUS.md` §5.5) | — |
| Not committed: the homepage relabel of the active-volunteer count from "Volunteers" to "Members" (`lib/content/impact.ts`, 2026-10-21). The working tree is set back to the committed "Volunteers"; the relabel is in the working-tree backup | Owner: the figure counts active volunteers, so "Members" misdescribes it | The homepage still reads "Volunteers" | — |
| Held back, left uncommitted in the working tree: the photography re-applied on 2026-10-17 after the 16 October undo (27 replaced images, 23 deleted numbered images, 53 new images — 63 untracked images in all with the ten unused ones below — `lib/content/source.ts`, `lib/media/public-asset.ts`, the gallery mapping in `lib/content/campaigns.ts`, the image paths in `components/dashboard/donations-table.tsx` and two in `dashboard/saved/page.tsx`); the seed's explicit story cover paths (one points at a held-back image); the ten unused images (`events-hero-*` variants, `story-meera.webp`, `story-ramesh.webp`); and the components nothing renders: `components/events/events-cta.tsx`, `past-event-card.tsx` and `more-events-strip.tsx`, and `components/dashboard/dashboard-mobile-header.tsx`, `dashboard-mobile-nav.tsx` and `dashboard-mobile-context.tsx` (the dashboard layout uses the site header at every width). `event-registration-panel.tsx`, `event-registration-form.tsx` and `components/stories/stories-cta.tsx`, which the redesigns stopped using, stay as they are on `origin/main` | The 16 October undo is the recorded decision (entry below); the re-application is neither recorded nor approved. Unused files are not committed | Committed code refers only to committed images; a story without a stored cover still picks up `public/images/story-<slug>.webp` | — |
| Committed although it had no entry here: the blog redesign (`components/blog/blog-hero.tsx`, `blog-sidebar.tsx`, the post card, `blog-hero-banner-v2.webp`; 2026-10-14 to 16); About's Our Team photographs; the programmes hero photograph (2026-10-17); on `/events`, the panoramic `events-hero-elder.webp` banner in place of the 17 October banner, with the "Want to get involved?" panel and "Past events" taken off the page (2026-10-17); the registration page `/events/[slug]/register` and one seat per registration in the API, form and action (2026-10-17/18); and the four old commits' work — the payments list, donation detail and receipts, the profile photo (`0024`), the admin donations table, the homepage spotlight section and hero banners, and the button and card primitives | Recorded so the history matches the code | `AGENTS.md` §10 and §11 item 14 now describe these; open questions are in `DEVELOPMENT_STATUS.md` §5 and §9 | — |
| Tests: in `e2e/phase-9.spec.ts` the `/team` directory test is replaced by "About's Our Team is the public team directory" (the section, its heading and a member card on `/about`; `/team` answers 404). In `e2e/journeys.spec.ts`, "journey: homepage → events" now expects the panoramic banner's h1 "Events"; it still expected the 17 October headline, which the page no longer has | The `/team` pages are retired (owner); the page's h1 changed with its banner | — | — |

## 2026-10-17 — Events page redesigned to the owner's reference

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `app/(public)/events/page.tsx` rewritten; new `components/events/`: `events-hero.tsx` (visible breadcrumb, "EVENTS" eyebrow, "Come together. / Make a difference.", lead, the approved `campaigns-hero-education` photograph — full-bleed with an elliptical left edge from `lg`, 16:9 on a phone, 21:9 on a tablet; no decoration), `event-toolbar.tsx` (search box + "All Dates" month menu, the design system's Radix `Select`; a GET form first, a client navigation second), `event-listing-card.tsx` (cover, IST date block, programme chip, title, summary, place, IST time range, places left, and the action), `view-more-events.tsx` (outlined orange pill; spinner, no repeat clicks and a `data-pending` dim while the next page loads), `events-cta.tsx` ("Want to get involved?" → `/volunteer`), `past-event-card.tsx` (compact row; "View Details", not "View highlights"), `events-skeletons.tsx`, and `events-query.ts` (URL state, IST months, search, paging, `cardAction`). `loading.tsx` shows the real banner over a card skeleton | Owner: the events page brief with a reference image | Search (every word must appear in title, summary, place or programme), the month menu (only months with events; an unknown month falls back to All Dates) and "View More" (six at a time, one list sliced, so no repeats) all live in the URL (`q`, `date`, `page`, `past=all`) and are server-rendered — shareable and back-button-safe. A card's action is the shared `registrationAvailability` rule: "Register Now" while a place is open; "Fully booked", "Registration closed" (closed by hand or past the deadline) or "Event cancelled" otherwise — the old card's "Waitlist only" is gone from this page (there is no waitlist). Inline error state with a retry link; empty and no-match states. Not taken from the reference: its event names, dates, places, categories and "Limited Spaces" / "Registration Opens Soon" states (no such data or rule — the places left are shown as a count instead), and "View highlights". `EventCard` is unchanged for the programme and volunteer pages | — |
| `apps/api` `content.service.ts` `listEvents`: the public list now also returns `registrationDeadline` (already public on the detail endpoint); `test/events.spec.ts` gains "lists the registration deadline publicly, and never the joining link" | The cards need the cut-off to apply the shared rule — an event can be open and past its deadline | Additive; no schema change; `meetingUrl` still withheld | — |
| Tests: `components/events/__tests__/events-query.test.ts` (24); `e2e/events.spec.ts` (paging without repeats, month alone and with search, lifting either filter, each card state, no-match — each project writes and removes its own eight events, publishing one through the admin page so the cached list is revalidated); `e2e/journeys.spec.ts` "an event shows its details…" expects the new headline | `AGENTS.md` §7 | — | — |

## 2026-10-17 — Donor dashboard (phone): the welcome banner above the "My Account" card

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `components/dashboard/my-account-nav-card.tsx`: new `MyAccountNavSlot`, the layout's phone-only slot for the card, which renders nothing on `/dashboard`. `app/(dashboard)/layout.tsx` uses it in place of the inline `<div className="mb-5 lg:hidden"><MyAccountNavCard /></div>`. `app/(dashboard)/dashboard/page.tsx` renders `<MyAccountNavCard className="lg:hidden" />` straight after `<DashboardHero>` | Owner, with a screenshot of the phone dashboard (card above banner): "kindly replace the position the section" | On a phone or tablet the dashboard home reads: welcome banner, My Account card, then the stat cards (20px apart, as before). Changed in the markup, not with CSS `order`, so screen-reader and Tab order match the screen. The other dashboard pages are unchanged — they hide their own headings below `lg`, so the card is still first there. Desktop unchanged (the card is `lg:hidden`; the sidebar is the desktop navigation) | — |

## 2026-10-16 — Mobile footer: the copyright row becomes a centred band

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `components/layout/mobile-footer.tsx`: the bottom row (left-aligned "© 2026 Sailent Foundation." with Back to top beside it, then the legal links with orange "|" separators) replaced by a full-width band — `-mx-5 -mb-6`, a 1px `#E8E8E8` top rule, `#FEF8EF` fill (`surface-warm` in dark mode), `px-3 pt-[13px] pb-[15px]` — with "Copyright © {year} **Sailent Foundation**. All Rights Reserved." centred (13px/20px `#666666`, the name semibold `#5F48A2`, "All Rights Reserved." kept unbroken) and the three legal links centred under it, 14px apart, no separators. Back to top moved to the right of the "People, Purpose, Possibilities" line, in a three-column grid that keeps the script centred; 36px below 360px, 44px above | Owner, with screenshots of the current row and a reference band (the message repeated last time's "contact us" wording; both images are the copyright row) | Measured at the reference's scale (≈1.67×): rule, line rows (49 vs 49, 100 vs 101 comp px) and band height (80 vs 81 px) match. One line at 390px; at 375 and below the notice breaks before "All Rights Reserved.". Kept ours: the three legal links in our order (the reference has two), the year from the server. The purple is the reference's, as the headings' `#19013E` and the amber bars are; contrast 6.8:1 (name) and 5.4:1 (text) on the band | — |

## 2026-10-16 — Mobile footer: Contact Us as a card, and the link columns re-scaled

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `components/layout/mobile-footer.tsx`: Contact Us becomes a card — 18px radius, 1px `#EDEDEB` border, `#FFFEFD` fill, `0 6px 18px rgb(0 0 0 / 5%)` shadow, `px-5 pt-[22px] pb-6` — with an `h2` "Contact Us" (16px bold `#19013E`) and a 34×3px `#E9A944` bar, both centred; the address, phone and email rows each with a solid `#E9A944` mark in a 14px column (a pin and an envelope drawn locally; the icon set's handset, filled), the text 13px on 19px lines in `#555555`, 20px between rows. The peach circle badges are gone. The three duplicated placeholder branches are folded into `addressLines` / `phone` / `email` values (same placeholders). `Mail` and `MapPin` imports dropped | Owner, with the reference card: "i want the same design for the contact us like that second image" | Measured at the reference's scale, the card's heading, bar, rows, text start and padding match within 2 comp px. Kept ours: the heading "Contact Us" (the reference says "Get In Touch"), the real details, no "Address:" prefix, and a handset rather than the reference's WhatsApp mark, since the row is a `tel:` link | — |
| Same file, Explore and Information **re-scaled**: 16px headings (were 18), 34×3px bars (were 40×4), 13px links on a 28px rhythm (were 15 on 33), equal columns 40px apart (were 3fr/2fr with a 360px switch) | Correction. The earlier entry sized them assuming the owner's image was 1.41× a phone; the owner's screenshots are all ≈1.67× (the same reference bar, 56×5 comp px, appears in both images), so they were about 18% too large | Re-measured against the owner's Explore/Information image: heading height, bar, link pitch and the second column's offset (324 comp px) match within 1–3 comp px | — |

## 2026-10-16 — Footer: "Donate Now" button removed, desktop and phone

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `components/layout/site-footer.tsx` and `components/layout/mobile-footer.tsx`: the orange "Donate Now" button under Contact Us removed, with the `Button`, `Heart` and `ChevronRight` imports it alone used; header comments updated. `lib/site-config.ts`: the `footerNav` note about the removed "Donate" link no longer says the button sits beside it. `AGENTS.md` §11 item 13: no Donate Now button in the footer | Owner: "remove donate now button from the footer" | The footer ends Contact Us with the email, then the script flourish (phone) or the flourish column (desktop). The site's donate actions are the pages' own buttons (17 on the homepage at desktop width, 15 at 390) and the phone menu's Donate Now; the desktop header bar has none. One white-on-`#EB6A1F` axe `color-contrast` node fewer on every page | — |

## 2026-10-16 — Mobile footer: brand, mission and social links centred to the owner's comp

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `components/layout/mobile-footer.tsx`: the brand block is centred — the lockup (mark, name, tagline; unchanged) in the middle, the mission line centred at 13px on 20px lines in `#555555`, max 20rem, and the social links centred as 38px white circles with a 1px `#E8E8E8` border, a soft `0 4px 10px rgb(0 0 0 / 6%)` shadow and `#303030` marks 16px (dark mode: surface fill, border token, `slate-200` marks, no shadow). Spacing set from the comp: lockup → text 20px, text → buttons 16px, buttons 10px apart. `components/layout/social-icons.tsx`: new `FacebookGlyph` and `LinkedInGlyph` — the project's own "f" and "in" cut-outs, filled, view box trimmed to the glyph — and a `SOCIAL_ICONS_GLYPH` map (bare f / in, solid YouTube, Instagram outline). The desktop footer keeps `SOCIAL_ICONS` | Owner, with a screenshot of the current mobile footer and a reference: "the second image content you can see in center i want exact like that" | Measured at the comp's scale (≈1.67× a 390px phone, the same as the owner's own screenshot): text glyph height and line pitch, button diameter, button pitch and icon extent match within 1 comp px; lockup → text 48 vs 49, text → buttons 51 vs 51. Kept ours, not the comp's: the logo and name, the mission wording and its sentence case (the comp sets its line in Title Case), and the four networks the organisation has (Facebook, Instagram, LinkedIn, YouTube — the comp shows Twitter instead of YouTube). The comp's cream grid background is not adopted | — |

## 2026-10-16 — Mobile footer: Explore and Information redesigned to the owner's comp

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `components/layout/mobile-footer.tsx`: the two collapsible `<details>` groups replaced by two always-open columns side by side, each a `nav` named by its `h2` — bold 18px display heading in `#19013E`, a 40×4px rounded `#E9A944` bar, then the links at 15px in `#555555` on a 33px rhythm (each link a 33px-tall target). The first column is the wider (3fr/2fr), as the design draws it; below 360px the two are equal so "Information" fits. Dark mode: white heading, `slate-400` links. Colours and sizes sampled from the owner's image (550px wide ≈ 1.41× a 390px phone). `ChevronDown` import dropped. `AGENTS.md` §11 item 13 records the layout | Owner, with an image of the two columns: "in mobile view of my footer use this design for explore and information" | The links are unchanged (Programs, Campaigns, Stories, Events / About Us, Volunteer, FAQ, Contact Us — §11 item 13): the comp's own labels ("Explore Campaign", "Monthly Campaign", "Blogs", "Privacy Policy"…) are its content, not ours. Desktop footer untouched. The "Contact Us" heading under the columns keeps its earlier style | — |

## 2026-10-16 — Header: the Resources dropdown replaced by a plain "Blog" link

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `lib/site-config.ts` `primaryNav`: the "Resources" group (desktop dropdown with Blog; phone group with Stories and Blog) replaced by a top-level `{ label: 'Blog', href: '/blog' }`; the nav's header comment updated. `components/layout/site-header.tsx`: a comment that cited the phone group's Stories row brought up to date (no code change). `AGENTS.md` §11 item 5 now says no Resources dropdown | Owner, with a screenshot of the one-item dropdown: "remove the resources dropdown and only keep the single blog page button" | The header reads Home, About, Programs, Campaigns, Stories, Get Involved ▾, Blog on a desktop and in the phone menu. Blog is marked current on `/blog` and on an article. Get Involved is the only menu left | — |

## 2026-10-16 — Header: FAQ taken out of the navbar

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `lib/site-config.ts` `primaryNav`: the "FAQ — Common questions" item removed from the Resources dropdown (`children`) and from the phone menu's Resources group (`mobileChildren`). Only those two lines; the file's other uncommitted changes (footer columns, "Our team") belong to earlier work and are untouched. `AGENTS.md` §11 item 5 records the decision | Owner, with a screenshot of the dropdown item: "remove this page from the navbar" | The desktop Resources dropdown now lists Blog only; the phone menu's group lists Stories and Blog. `/faq` still exists and is still linked from the footer's Information column (`AGENTS.md` §11 item 13) and from the campaign page's "View All FAQs" | — |

## 2026-10-16 — Campaign page: "More in <programme>" removed

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `app/(public)/campaigns/[slug]/page.tsx` no longer renders the "More in <programme>" band after the FAQs (up to three other campaigns from the same programme, as cards). Its `Section` and `CampaignCard` imports and the `relatedCampaigns` list are gone. The programme's campaigns are still fetched, because the stories strip uses them to prefer that programme's stories when a campaign has none of its own. `components/campaigns/campaign-card.tsx`: header comment no longer names the "More in" card | Owner: "remove the section after the faq section in campaign program details page". The programme detail page has no FAQ section; on the campaign detail page this band is the only thing after the FAQs | A campaign page ends at its FAQs (or at Stories / Recent Supporters when it has no FAQs), then the footer. Before, it showed on campaigns sharing a programme, e.g. `skills-training-second-cohort` and `women-livelihoods-ranchi` ("More in Women Empowerment"). Programme pages still list their campaigns | — |

## 2026-10-16 — Campaign page: "The Difference Your Support Can Make" removed

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `app/(public)/campaigns/[slug]/page.tsx` no longer renders `<CampaignImpact />` and the section links lose their "Impact" entry; `e2e/campaign.spec.ts` "lays the sections out in the approved order" drops that heading. The component (`components/campaigns/campaign-impact.tsx`) and its unit test are left in place, unused by any page, so the block can be put back with one line if wanted | Owner, with a screenshot of the block: "remove this section from campaign details page". (The same block was removed and then restored earlier today, see the entries below; this is a fresh, explicit instruction) | A campaign page runs photograph, section links, the ways of giving, About, Stories, Recent Supporters, FAQs — on every campaign, with or without products | — |

## 2026-10-16 — Campaign page: one design for every campaign, with or without products

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `app/(public)/campaigns/[slug]/page.tsx` renders the `DonationBuilder` for **every** campaign. The `hasProducts` branch that gave a campaign without products a page of its own — the same two columns, but with the progress-only `CampaignStatusCard` ("Support This Campaign", a Donate link away to `/donate`) in the side column — is removed, and `components/campaigns/campaign-status-card.tsx` is deleted. The section links always open with the ask: "Products" when the campaign lists items, otherwise "Donate". | Owner: a campaign opened from the homepage (the featured four, all with products) and one opened from `/campaigns` (the first cards there have none) looked like two different pages — "take the first design for every campaign details" | Every campaign page now has the "Your Donation" card (progress, amount presets, total, Donate, Secure & Safe Payment, Share Campaign, assurances) beside the content — sticky on a desktop, in the page on a phone — and takes a preset or typed amount on the spot. Without products the main column shows the "Choose an amount" panel where the product grid would be, and the card has no "One-Time Donation / Support with Products" switch. Paused and finished campaigns get the builder's existing notice with the controls disabled. No new way to pay: the API already accepted an amount-only donation for these campaigns (`allowCustomAmount`, database default `true`, true for all nine seeded campaigns), which is what `/donate` used for them | — |
| `components/donations/donation-builder.tsx`: without products, the "Choose an amount" panel carries `id="give"` and `scroll-mt-32`, and is where the page returns to from the checkout, so every `/campaigns/…#give` link on the site (cards, programme pages, receipts) still lands on the ask. `campaign-donation-summary.tsx`: the empty-basket hint reads "Pick an amount below." when there are no products to choose. `donation-layout.ts`: comment brought up to date | The `#give` anchor used to be on the status card | — | — |
| `e2e/campaign.spec.ts`: new test "gives a campaign without products the same donation card and anchor" on `/campaigns/animal-care-pune#give` — no product grid or switch, the amount panel in view, "Donate" first in the section links, the card open on "Donate ₹500", no "Support This Campaign" | `AGENTS.md` §7: user flows get a Playwright test | — | — |

## 2026-10-16 — The photography work of 16 October undone

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Everything in the entry marked UNDONE below reversed: the 51 deleted images restored from the last commit, the 24 replaced ones (campaign, programme and story covers, testimonial portraits, `about-story-hills.webp`, `community-*.webp`, the event cover) restored to their committed versions, the 11 new photographs removed, and the code that pointed at them put back (`lib/mock/home.ts`, `lib/content/events.ts`, `lib/mock/stories.ts`, `components/dashboard/donations-table.tsx` as committed; the `toFixtureStory` helper taken out of `lib/content/stories.ts` and the two fallback paths in `dashboard/saved/page.tsx`, with that week's other work in those two files kept). The campaign page's Impact section had already been restored (entry above) | Owner: undo entry 2 completely | The site shows the images it had at the last commit. Lost: `blog-hero-banner.png`, an unused untracked source file that work deleted before the safety stash was made; `blog-hero-banner-v2.webp` (the banner in use) is unaffected. Left as found: a 3-line change in `lib/media/public-asset.ts` (a second `public` root lookup) that no entry claims | — |

## 2026-10-16 — Campaign detail page: "The Difference Your Support Can Make" restored

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `app/(public)/campaigns/[slug]/page.tsx` and `e2e/campaign.spec.ts` put back as committed: the `CampaignImpact` section and its "Impact" entry in the page's section navigation return (another session had removed them earlier today, see the photography entry below) | Owner: "only revert the last changes made on the campaign page" | A campaign's page shows the Impact section again; the listing page's changes of 2026-10-15 are untouched | — |

## 2026-10-16 — [UNDONE the same day, see the entry above] High-definition documentary photography generated & mapped site-wide

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Replaced low-resolution thumbnails and placeholder crops across the entire site with authentic, high-resolution documentary photography in WebP format (1376x768 for landscape/video cards and hero collages, 400x400 for square portraits and avatars). All 9 campaigns (`campaign-school-kits-jharkhand.webp`, `campaign-mobile-health-clinic-bastar.webp`, `campaign-flood-relief-balasore.webp`, `campaign-skills-training-second-cohort.webp`, `campaign-tailoring-training-centre.webp`, `campaign-child-nutrition-gaya.webp`, `campaign-animal-care-pune.webp`, `campaign-women-livelihoods-ranchi.webp`, `campaign-greener-communities-bhopal.webp`), 7 programs (`program-education.webp`, `program-healthcare.webp`, `program-women-empowerment.webp`, `program-child-welfare.webp`, `program-environment.webp`, `program-disaster-relief.webp`, `program-animal-welfare.webp`), and 4 story covers now load high-definition photography. | User request: "just like you genarte images for the stories kindly genearte iamges for all the image in website replace them" | Clean, vibrant visual presentation across homepage rails/grids, `/campaigns`, `/programs`, `/stories`, and `/about`. | — |
| Testimonials and team portraits: added `public/images/team-testimonial-4.webp` and mapped `photoUrl` in `apps/web/src/lib/mock/home.ts` so every testimonial card displays a real, crisp portrait. Replaced `about-story-hills.webp` with high-resolution photography of schoolchildren overlooking hills at sunrise. | Complete eradication of missing or low-res portrait fallbacks in the testimonial carousel and About page collage. | Every testimonial in the autoplay rail renders with an authentic, crisp portrait. | — |
| Fixture media resolution in `apps/web/src/lib/content/stories.ts` and `apps/web/src/lib/content/events.ts`: added `toFixtureStory` and `toFixtureEvent` helpers to consistently resolve `cover.url` using `toMedia`, ensuring fallback data correctly links to `/images/*.webp`. | Ensures mock and fallback fixtures resolve public WebP assets even when API database covers are not provided. | Prevents SVG placeholder fallbacks from rendering during local preview or offline operation. | — |
| **Purged unused and obsolete images:** removed raw duplicate PNGs (`Children Deserve a Brighter Future.png`, `Every Child, A Brighter Future-desktop.png`, `blog-hero-banner.png`, `about-hero.png`, `hero-banner-desktop.png`, `hero-banner-mobile.png`), legacy numbered fallbacks (`02_` through `20_`), decommissioned partner marks and icons (`22_` through `33_` and `partners/`), orphaned crops (`join_comunity.webp`, `03_hero_overlay_leaves.webp`), and duplicate supporter portraits. Updated `donations-table.tsx` and `saved/page.tsx` fallback paths to named campaign assets. | User request: "ok now delete the old images which are not used anymore" | Reduces public asset footprint by over 29MB; leaves 46 essential WebP photographs + README with zero broken image links. | — |
| `app/(public)/campaigns/[slug]/page.tsx`: removed "The Difference Your Support Can Make" section (`<CampaignImpact />`) and its "Impact" anchor link from the sticky campaign section navigation (`sections`). Updated `e2e/campaign.spec.ts` section ordering expectations. | User request: "remove this section from campaign page inside" | Campaign detail page flows smoothly from Stories and Recent Supporters directly into FAQs without the redundant outcome tiles and gift calculation block. | — |

## 2026-10-16 — Story detail page matched 100% to the owner's design; stories gain a pull quote (uncommitted; migration `0025` local only)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `app/(public)/stories/[slug]/page.tsx` rewritten to 100% match the owner's design mockup: breadcrumb (`Home > Stories > A Healthier Tomorrow for Ramesh`); `HEALTHCARE` category badge on an orange pill (`bg-[#FFF0E6] text-[#EB6A1F] border border-[#FFDFC6]`); Manrope extra-bold title in deep navy (`#102A43`); summary lead; meta row with location, full date ("30 September 2026") and reading time ("5 min read"); high-resolution hero photo (16:9 / 2.2:1) with a frosted white floating quote card on the bottom-left (`“Now I can work, spend time with my family and look forward to the future.” — Ramesh`); four timeline chapters with circular discs joined by a dashed vertical line — 1. The challenge (`HeartPulse` on peach disc), 2. What we did (`Stethoscope` on blue disc), 3. The journey (`Users` on peach disc), 4. The outcome (`TrendingUp` on blue disc); sticky sidebar with Related Campaign (`Keep the mobile health clinic running in Bastar`, van photograph, description, pill-shaped "Support this work →" button, and three statistics: `60+ Patients daily`, `15+ Villages covered`, `100% Donations in action` with icons on the dividing line) and "What it means" highlighted sky-blue quote card attributed to Sailent Foundation with decorative blue leaves; full-width ice-blue "More stories" section featuring three horizontal cards (`A New Beginning for Sita`, `From Struggle to Self-Reliance`, `Clean Water, Healthier Families`) with thumbnail, title, excerpt, date, and "Read Story →" | Owner supplied reference design of the story detail page and requested a 100% exact match | Fully responsive on desktop (1440px), tablet (768px), and mobile (375px) | — |
| **Stories gain a pull quote**: migration `0025_story_pull_quote.sql` adds `success_stories.pull_quote` (text, nullable); Drizzle schema, API DTO (`pullQuote`, 300 chars), `writableFields`, the public detail allowlist, the admin form ("Quote", under Summary), the admin types and action, the web `Story` type and mapping. Shown on the photograph only when an editor fills it, attributed to the subject's name (never on an anonymised story, since its name is withheld). API test added: served once published, `null` when there is none. The seed gives the demo stories quotes matching the design | The design's quote on the photograph had no field behind it; the owner chose to add one rather than leave the card out | Applied to `sailent_dev` and `sailent_e2e` locally. **Not applied to production** — a human runs it (`AGENTS.md` §8) | `0025` |
| `components/stories/story-card.tsx`: `variant="compact"` — the "More stories" card: clean white card with border and shadow, inset thumbnail on the left (4:3), title and excerpt on the right, and bottom row with calendar date and "Read Story →" | Matches the design's bottom cards | Listing's row card is unchanged | — |

## 2026-10-15 — Donor dashboard: "Together we create brighter futures." card removed

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Visible breadcrumbs removed from the Stories hero (`stories-hero.tsx`: the breadcrumb is now `sr-only`, still the page's one `BreadcrumbList`; grid rows `auto 1fr` so the highlights stay under the text) and the Blog hero ("Home > Blog" was painted into the banner: erased from the artwork, saved as `public/images/blog-hero-banner-v2.webp` — renamed so cached copies of the old file are not served — and the two invisible click areas over it removed from `blog-hero.tsx`; its `sr-only` breadcrumb and structured data stay) | Owner: "remove this" | Nothing visible; screen readers and search engines still get the breadcrumb. The unused source `blog-hero-banner.png` still shows the old breadcrumb | — |
| `/campaigns`: choosing a cause no longer looks like a reload. The results' Suspense boundary is no longer keyed on the query, so a new cause, status or search keeps the tiles and cards on screen until the new results replace them in place (it used to swap both for a skeleton for ~0.5s). New `components/campaigns/link-pending-mark.tsx` (`useLinkStatus`): the tapped tile gets a ring and lifts at once, and the cards dim to 50% while loading (`group-has-[[data-pending]]`). The skeleton remains for the first arrival | Owner: "when I select any option the page is reloading" | Never a full document load (measured); URLs, back button and no-JS behaviour unchanged | — |
| `components/campaigns/cause-filters.tsx`: the tick (✓) before the selected cause's name removed | Owner request | The selected tile is still marked by its coloured border, bold label and `aria-pressed`/`aria-current` | — |
| `components/campaigns/view-more-link.tsx`: "View More Campaigns" restyled to the homepage "View All Campaigns" design — mint pill (`wash-mint`), dark green label, soft green glow, 48px; the side rules with leaves removed. Arrow still points down on `/campaigns` (loads more below) and right on the homepage | Owner: make it the same design as "View All Campaigns" | Both places it appears (`/campaigns`, the homepage campaign showcase) | — |
| `app/(dashboard)/dashboard/profile/page.tsx` and `saved/page.tsx`: the header's top-right decoration on each — peach shape, orange rays, green leaves (`HeaderIllustration`, `SavedHeaderIllustration`) — removed, with the now-unused `LeafSprig` import | Owner: "remove this also from the user dashboard" | Headings and intro text unchanged | — |
| `app/(dashboard)/dashboard/donations/page.tsx` (Payments): the header's top-right decoration — peach circle, three orange rays and a green leaf sprig — removed, with its `LeafSprig` import | Owner: "remove this also from the payment page" | The heading and intro text are unchanged | — |
| `components/dashboard/dashboard-sidebar.tsx`: the `InspirationCard` (peach card with rays and leaf sprigs, "Together / we create / brighter / futures.") removed from under the sidebar, with its now-unused `LeafSprig`/`Rays` import. `dashboard-mobile-nav.tsx`: the same card removed from the phone menu drawer | Owner: "remove this section from user dashboard" | The sidebar ends at Logout; the phone drawer ends at Logout. The card was `aria-hidden`, so nothing changes for screen readers. `LeafSprig` and `Rays` stay in `components/about/decor.tsx` (still used by the saved, donations and dashboard-hero views) | — |

## 2026-10-15 — Stories listing matched to the owner's redesign; leaner footer; no sideways scroll

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `components/stories/featured-story.tsx`, `story-card.tsx`, `story-filters.tsx` refined on top of another tool's uncommitted redesign of 2026-10-14 (kept): lead story 310px tall at 1440 (design 309; was 386); photograph 53% with the category on an orange pill; cream panel with a lighter "Featured Story" badge, 30px title, 15px summary, a larger where/when row and a 54px "Read Full Story"; the panel's peach disc and `OutlineLeaves` spray from 1408px (narrower, they would touch the summary). Supporting cards 242px tall (design ~241): photograph 53% (50% at 1280–1439px), white category badge with the category's ink, 21px title, 15px summary, "Read Story" with a 32px pale-orange arrow, the whole card one link. Pills 44px, 14px labels. Cool blue-grey outline and shadow, as on the programme cards | Owner supplied a reference image of the Stories section and asked for a close match | Same data, links, filters and "View More Stories" behaviour | — |
| **New `components/stories/story-category-icon.tsx`**: the design's glyphs — an open book (Education), a solid heart with a white pulse (Healthcare), solid figures (Women Empowerment, Child Welfare); any other category falls back to `CategoryIcon` | The design's icons; the site-wide `CategoryIcon` mapping is left alone because the campaign cards' icons are an approved design (`AGENTS.md` §11 item 2) | Filters, the lead story's pill and the cards' badges | — |
| `StoryMeta`: each item draws its own hairline and the row is clipped, so when a narrow card wraps the date under the place no divider dangles | At 1280px the 2-up cards wrap that row | Lead story and cards | — |
| `app/(public)/stories/page.tsx`: supporting cards two across from 1280px (was 1024px); single column of row cards below | At 1024px two cards side by side left 170px for the text | — | — |
| Contrast: the "Featured Story" badge background lightened to `cta/8` (4.64:1 for its text; `cta/15` was 4.29:1); card badges are white with the category's ink — 4.75–6.50:1 for every category tone, where blue, amber and mint inks fall under 4.5:1 on their own wash | axe flagged 4.29:1 and 4.36:1 on this page | — | — |
| `lib/site-config.ts` `footerNav`: two columns — **Explore** (Programs, Campaigns, Stories, Events) and **Information** (About Us, Volunteer, FAQ, Contact Us), 8 links (was 16). Removed: "Our Impact" (it broke `AGENTS.md` §11 item 5), "Transparency" (`/about#transparency` — no such anchor), "Careers" and "Partner With Us" (no pages; both opened Contact), the seven area links (campaign filters, two for areas no programme has: "Food Security", "Livelihood"), "Donate" (the Donate Now button is beside it), "Your Account" (the header has Login / Sign Up). `site-footer.tsx`: brand column wider, links in two columns. Contact block and legal row unchanged | Owner: "remove the unnecessary page link from footer", with a competitor's footer as the reference; asked how lean, chose **two columns, like the reference** | Desktop and phone footers (both read `footerNav`). `AGENTS.md` §11 item 13 records the set | — |
| `site-footer.tsx`: `overflow-clip` on the footer | Its corner leaves sat 24px outside it and gave **every page** a 24px sideways scroll (recorded 2026-10-14 as known) | `scrollWidth` equals the viewport on every page measured | — |
| `app/admin/(workspace)/team/[id]/edit/page.tsx`: the unused `Link` import removed | An uncommitted edit of 2026-10-15 22:01 removed the page's only `Link` ("View the public page", with the "Our Team" link removals) and left the import, which failed `lint`, `typecheck` and `next build` | Admin team edit page unchanged otherwise | — |

## 2026-10-14 — Stories hero matched to the owner's redesign

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `components/stories/stories-hero.tsx` rewritten: one cream card (`bg-surface-warm`, 28px corners, 64px padding on a desktop) with, on the left, the "STORIES" eyebrow and orange rule, "Real people." / "Real change." (Manrope 800, up to 70px, the second line `--cta-bright`), the lead, three highlights on 72px `wash-coral` discs (Real people · Stories from the ground · Hope that inspires change, with their one-line notes), and the breadcrumb at the foot; on the right one photograph (`campaigns-hero-education.webp`, 8:7, 44% of the card, set 8px from the card's edge). The collage, its frames and all leaf and ray decorations are gone. On a phone: eyebrow, headline, lead, the photograph full-width at 4:3, the highlights as rows, then the breadcrumb. Highlights sit three across on a tablet and from 1408px; as rows at 1024–1407px, where the text column beside the photograph is narrow | Owner supplied a redesign of the hero (desktop and phone panels) and asked for a close match | The `h1` reads "Real people. Real change." (was "One person, one program, one thing that changed"); the three promises' wording changed to the design's. The photograph is a 2:1 source shown at 8:7, so it is scaled up about 1.6× on a desktop; the design shows the same photograph | — |
| `app/(public)/stories/page.tsx`: the breadcrumb under the hero removed (it is in the hero's card now, so the page has one breadcrumb and one `BreadcrumbList`); the listing's top padding grows to 32–40px | Design puts the breadcrumb inside the card | Listing, filters, lead story and cards unchanged | — |

Known: "Real change." (`#EB6A1F`) on the cream card measures 2.97:1 — a hair under the 3:1 WCAG AA threshold for large text (it is 3.03:1 on the blue-grey page, where the programs heading sits). axe flags it on `/stories`, which is not in the Playwright axe list. The breadcrumb keeps the site's chevron separator; the design draws a slash.

## 2026-10-14 — Programs toolbar: "Sort by" and "Clear filters" removed

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `program-toolbar.tsx`: the panel is now the "All categories" menu, the search box and the count — nothing else. On a phone the menu and the count share the first row and the search takes the second | Owner: "remove this also" (the Sort by control and the Clear filters link) | The way back is in the controls: "All categories" in the menu, and emptying the search box. The empty state keeps its "View all programs" link | — |
| `programs-query.ts`: `sort`, `PROGRAM_SORTS`, `parseSort` and the campaign/name orders removed with the control (`?sort=` is ignored again). A search still ranks the closest answers first (`searchRank`: name over area over tagline over description); without one, the CMS's order | No control reaches them; dead code with tests is worse than none | 4 unit tests removed (27 remain in the file) | — |
| `programs-menu.tsx`: the caption and leading-icon props went with the sort control; it is the orange category menu only | — | — | — |
| `e2e/journeys.spec.ts` › "programs listing": the "Sort by" test removed; the category test goes back through "All categories" instead of "Clear filters" | — | — | — |

## 2026-10-14 — Programs page: "Support our programs" panel removed

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `programs/page.tsx` no longer renders the closing "Support our programs" panel (eyebrow, heading, paragraph, Donate Now, two tilted photographs with leaf decorations); `components/programs/support-programs.tsx` deleted, nothing else used it. The listing section's bottom padding grows to 64–96px so the grid does not sit on the footer | Owner: "remove this section" | The programs page ends with the grid and "View More Programs", then the footer. `components/programs/decor.tsx` keeps its drawings (`auth-shell.tsx` and `dashboard/side-cards.tsx` still use some) | — |

## 2026-10-14 — Programs toolbar: "Sort by" replaces the area chips

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `program-toolbar.tsx`: the panel is now "All categories" menu · search · "Sort by" menu · count · "Clear filters" — the chips and "More filters" are gone. 72px panel, 48px controls, the orange button about 200px wide, the sort control 240px with a small "Sort by" caption over the value (the first cut was 90px with 56px controls; the owner found it too tall). One row from `lg`; below, the search takes its own row, then the sort menu, then the count and "Clear filters" | Owner supplied a second toolbar mockup ("make the bar like this design") | Every area is reached through the "All categories" menu alone | — |
| `programs-query.ts`: `sort` in the query (`?sort=`; `PROGRAM_SORTS`: `relevant` (default, left out of URLs), `campaigns`, `name`; anything else is the default). "Most relevant" is the CMS's order, or — with a search — `searchRank` (name 4, area 3, tagline 2, description 1, summed per word; 0 is no match). "Most campaigns" is `activeCampaignCount` descending; "Name A–Z" is `localeCompare`. All stable, so ties keep the CMS's order. The area, search and sort each keep the other two; "Clear filters" drops all three; "View More" keeps all three | Sorting had to be over something every programme really has | 7 new unit tests (31 in the file) | — |
| `programs-menu.tsx`: a `caption` (the two-line trigger), the sort-arrows leading icon, and entries without an icon; "All categories" keeps its grid icon | The sort menu | — | — |
| `e2e/journeys.spec.ts` › "programs listing": the chip tests become menu tests; a "Sort by" test (Most campaigns puts Women Empowerment first; Name A–Z puts Animal Welfare first; the area keeps the order) | The chips are gone | — | — |

Deliberate: the sort options are the three above, chosen by the agent as the only orders the data supports without inventing anything; the mockup shows only "Most relevant".

## 2026-10-14 — Programs listing: toolbar and compact cards, matched to the owner's mockup

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `programs/page.tsx`: the listing's introduction is now "OUR PROGRAMS" / "Explore **our programs**" (Manrope 800, up to 58px, orange second half) / "Focused initiatives that create real and lasting change in communities." It replaces the "Long-term work, not one-off projects" block added earlier the same day (the hero still carries that). Grid: one column to `lg`, two from `lg`, three from `xl`, 16px gaps. The empty state says "No programs match" with a "View all programs" link when a search or area is in force | Owner supplied a mockup of the section and asked for an exact match | The listing heading changes; "Explore Our Programs" in the hero still lands on it | — |
| **New `program-toolbar.tsx`** (server): one white panel with the "All categories" menu (every area, labelled by the area in force), the search box, chips for the first three areas, a "More filters" menu for the rest, the count of matching programmes (`role="status"`, with the scope and search for screen readers) and "Clear filters". Areas come from the programmes (`programAreaOptions`); only how many are chips is fixed. Single row from `xl`; below `lg` the chips scroll sideways in their own row | Mockup. Asked what "More filters" should hold, the owner chose **the remaining categories** | Replaces the pill row (`program-filters.tsx`, deleted). Every control is a link or a GET form to a listing URL, so area, search and page all live in the URL and the page stays server-rendered | — |
| **New `programs-menu.tsx`** (client, Radix `DropdownMenu` from `@sailent/ui`): menu entries are links with `aria-current`; the trigger is the filled orange button or the outlined "More filters" | The menus need scripting; the chips and search do not | — | — |
| **New `program-search.tsx`** (client): a real GET form (`?q=`), intercepted to navigate without a reload; keeps the area, drops the page; emptying the box lifts the search. The input is **uncontrolled** (`defaultValue`, re-keyed on the URL's `q`): a controlled one wiped text typed before hydration, so on the WebKit tablet Enter searched for nothing — the same failure the campaigns search has on that project | The API has no programme search (`ContentService.listPrograms` ignores `q`), so matching is in `programsView` | Typing before the page has hydrated now works | — |
| `programs-query.ts`: `q` in `ProgramsQuery`, `programsHref` and `parseProgramsQuery` (trimmed, capped at 200); `matchesSearch` (every word, any order, over name, area, tagline and short description); `programAreaOptions` (area + its first programme's icon); `programsView` applies the search inside the area. A search that matches nothing is an empty page, unlike a stale area, which still falls back to everything | Search | 8 new unit tests; the existing 16 updated for the `q` field | — |
| `program-card.tsx`: compact row — the photograph on the left (44% of the inner width, at most 192px, as tall as the card, 16:9 on top below `sm`), then a 40px icon disc, Manrope 800 18px name, 14px description (three lines at most), and the count beside a 34px arrow disc. 12px corners, 14px padding | Mockup: "the current cards are oversized" | Card 220px tall at 1440 (was 477). The single stretched link, hover lift, focus ring and "Ongoing program" wording are unchanged. The journey test's `a → ancestor::div` check still finds the count | — |
| `program-icon.tsx`: `programTone` returns `{disc, ink}`; `accentIcon()` exported for the chips and menus; Disaster Relief and Environment green, Animal Welfare amber (were soft orange) | Mockup's icon colours | Programme cards and the toolbar | — |
| `view-more-programs.tsx`: the shared `Button variant="secondary"` (blue outline, white fill), 52px, centred, no sprig | Mockup | — | — |
| `e2e/journeys.spec.ts` › "programs listing": rewritten for the toolbar (chip → `Clear filters`; "More filters" and "All categories" menus; search by "clinic", kept through a chip, lifted by emptying the box). "View More" test unchanged | The pill row is gone | — | — |

Deliberate differences from the mockup: descriptions, counts and photographs are the programmes' real ones (the mockup's copy is shorter, so some descriptions clamp at three lines with an ellipsis); Women Empowerment keeps its data-driven briefcase icon (the mockup draws people); the eyebrow uses the AA orange ink (`text-primary`).

## 2026-10-14 — Filled orange is #EB6A1F everywhere; #C5531A retired

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `packages/ui/src/styles/tokens.css`: `--primary` is `var(--cta)` (#EB6A1F) in light and dark mode (was #C5531A); `--primary-hover` #D45914 (was #B3450E light, a lighter shade dark); `--primary-active` and `--cta-active` #B3450E (were #9E3905 and #C5531A). Comments rewritten | Owner: replace the darker Donate Now orange with the hero's brighter one "whole website where the first button color used". Asked about the label, the owner chose **white, exactly as shown**, over navy | Every `bg-primary` / `border-primary` fill, about 100 uses: the header's Login / Sign Up, Donate buttons, active pills, badges, back-to-top, admin buttons. No page or theme scanned still paints #C5531A. Orange text (`text-primary` → #B74500) and the campaign card's navy-label Donate Now are unchanged | — |
| `packages/ui/src/primitives/button.tsx`: the primary variant's shadow is tinted #EB6A1F (was #C5531A); comment updated | Follows the fill | Visual only | — |
| `AGENTS.md` §11 item 12 records the decision; `design-system/sailent-foundation/MASTER.md` §3.2 and §6.1 updated | Permanent design decision | — | — |

**Accessibility:** white on #EB6A1F is 3.18:1, below WCAG AA's 4.5:1 for button-size text (#C5531A gave 4.54:1). axe `color-contrast` (WCAG 2.1 AA tags) now flags these fills: 26 elements on `/`, 13 on `/about`, 10 on `/campaigns` and `/donate`, 5 on `/programs`, 3 on `/sign-in` (1440px, light). Some, such as the About hero's buttons, were already white on #EB6A1F before this change. The Playwright axe checks (`shell`, `journeys`, `campaign`, `dashboard`, `phase-9` specs) are expected to fail on these until the owner decides otherwise; they were not changed.

## 2026-10-14 — Programs listing: introduction, pills and cards matched to the owner's mockup

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `programs/page.tsx`: the listing opens with a visible introduction: an "OUR PROGRAMS" eyebrow led by an orange rule, the two-tone heading "Long-term work, / not one-off projects" (Manrope 800, up to 53px, `--cta-bright` second line), and the paragraph. It replaces the visually hidden "All programs" `h2`. The pills sit 28px below it, the grid 24px below them | Owner supplied a mockup and asked for an exact match. Asked whether to repeat the hero's copy, the owner chose to **add it and keep the hero** | The hero's eyebrow, heading and paragraph now appear twice on `/programs` (hero `h1`, listing `h2`). "Explore Our Programs" (`#programs-list`) lands on the new heading | — |
| `program-filters.tsx`: pills 48px tall from `lg` (44px below), 26px side padding, 12px gaps at every width, a cool blue-grey outline (`accent-100`), and no shadow on the active pill | Mockup | Pill row about 1305px wide at 1440px; wraps to two rows at 1024px; scrolls sideways below `lg` as before | — |
| `program-card.tsx`: 12px corners, a cool blue-grey outline and shadow (no longer the shared warm `card-interactive`), `9/5` photograph (was `12/7`), a 64px icon disc on a 2px white ring centred on the photo's lower edge with a 32px icon, Manrope 800 24px name, 17px description at 1.375 line height, a hairline above the footer, a regular-weight count, and a 44px arrow disc with a 20px arrow. `program-icon.tsx`: the orange disc tint uses `--cta` at 12% (was `--primary`) | Mockup | Card is 477px tall at 1440px (mockup: 475). The hover lift, focus ring, single link and "Ongoing program" wording are unchanged | — |
| `program-card.test.tsx`: stubs `@/lib/fonts` (`next/font` cannot run under Vitest); no assertion changed | The card now imports `headingExtraBold` | — | — |

Deliberate differences from the mockup: the eyebrow text uses the orange text ink (`text-primary` → #B74500) instead of the mockup's brighter orange, because 16px #EB6A1F text fails WCAG AA. The photographs are the programmes' real covers. (The active pill was #C5531A here at first; it became #EB6A1F with the site-wide change above.)

## 2026-10-08 — Campaign card: smaller, evenly aligned figures

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `campaign-card.tsx`: Donors / Raised / Goal in three equal columns (two when the donor count is hidden), each figure centred, dividers between; the tinted disc hugs its icon (22px around a 12px icon; was 30px around 14px), values 12–13px (were 14–15), labels 11px. Loading skeleton matched | Owner: "make little small and align properly", then "decrease the icon height and remove the right and left padding of the icon" — the content-sized columns left uneven spacing between the figures | Every campaign card (listing, homepage bands, programme pages, related campaigns). Replaces the "sized to content, edge to edge" spacing from earlier the same day. ₹10,00,000 fits at the narrowest card measured (80px column at 1024px) | — |

## 2026-10-08 — Login card: text kept off the photograph; fits the screen after "Send OTP"

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `AuthShell`: the welcome panel keeps its proportions (`aspect-[770/840]`) and the form column centres in it. The panel's peach shapes stretch with its height, so a panel only as tall as the short form squashed the greeting's ground and the text ran onto the photograph | Owner: the welcome text overlapped the photograph | Card height is now set by the panel (622px at 1470px wide) and does not jump when the code step opens | — |
| `sign-in-form.tsx`: "Send OTP" is hidden once a code is sent ("Resend OTP" below does that job); tighter code-step spacing. `/sign-in` and `/sign-up`: one-line intro, smaller heading | Owner: the card grew past the screen after "Send OTP" | Whole card visible on a 1470×735 window in both states (dev preview banner aside) | — |

## 2026-10-08 — Login: the OTP step appears after "Send OTP"; footer link targets

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `sign-in-form.tsx`: the "Enter OTP" divider, the OTP field and the Login button render only once a code has been sent; focus then moves to the OTP field. "Use a different email?" hides them again until the next send | Owner request | Before sending, the card shows only the email field, Send OTP and Sign Up. `dashboard.spec.ts` now also asserts the OTP field and Login button are absent before sending | — |
| `site-footer.tsx`: each link in the footer's link lists is a 24px-high target (`min-h-6`), rows 2px apart (was 16px text 6px apart) | WCAG 2.2 target size (2.5.8): the links had 23.2px of clear space, flagged by axe whenever sub-pixel positions fell badly (seen on `/sign-in` after sending a code) | Footer lists about 4px taller per row; every page | — |

## 2026-10-08 — Login and Sign Up card made smaller

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `AuthShell`: card capped at 66rem (was 88.5rem); the welcome panel's fixed `min-h-[52rem]` removed, so the form sets the height; tighter padding; smaller brand lockup. `/sign-in`, `/sign-up` and `sign-in-form.tsx`: smaller heading, text and spacing; fields and buttons 44px (`h-11`, was 56px). The panel's tagline may shrink to 11px so it stays on its peach ground at 1024px | Owner: the card was too big and not visible without scrolling | Card 917px → 636px tall; the whole card shows on a 1470×830 window. Layout, wording and behaviour unchanged; touch targets stay ≥ 44px | — |

## 2026-10-08 — Header: Login / Sign Up replaces Donate

| Change | Reason | Impact | Migration |
|---|---|---|---|
| The header bar's Donate pill is now a "Login / Sign Up" pill (`site-header.tsx`), linking to `/sign-in`, from `sm` up. A signed-in donor sees their initials badge instead (new `signedIn` prop, set by the public and dashboard layouts). Between 1024 and 1279px the pill drops its icon and some padding so the brand name is not cut off | Owner request. Owner decision: one button to sign-in, because a donor account is created by the first donation and there is no separate sign-up | Donate stays in the hero, campaign cards, closing blocks and as the first button in the phone menu. `docs/information-architecture.md` updated | — |
| Phone menu: a "Login / Sign Up" row ("My account" when signed in) above Search | Owner decision: add login to the menu; Donate stays in the menu | — | — |
| Tests: `dashboard.spec.ts` — signed out, the header offers Login / Sign Up (bar or menu) and no Donate in the bar; signed in, the header shows the account badge and no login | Refusal and state paths | — | — |

## 2026-10-08 — Stories page redesigned to the owner's design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `/stories` rebuilt (`components/stories/`): hero with title, lead, three promises and a three-photo collage (`stories-hero.tsx`); breadcrumb; category pills (`story-filters.tsx`); a featured story with photo and peach panel (`featured-story.tsx`); a three-column card grid; "View More Stories"; a "Support more stories like these" band with two framed photos (`stories-cta.tsx`). Decorations in `stories-decor.tsx` | Owner's Stories page design ("exact 100 percent" match), measured against the design at its own width (1130px) | Stories listing only; header and footer unchanged | — |
| Everything is live data. The lead is the newest story in the current view (owner decision). Pills are the categories published stories are filed under, in programme order. "View More Stories" adds six more on the same page as a plain link (`?count=`), keeping the filter (owner decision); `?category=` filters. Empty states for no stories and for a category with none. A story with no cover keeps the featured card at its designed height (the placeholder fills the frame instead of sizing it) | Brief: no hard-coded stories or categories | — | — |
| API: `GET /stories` takes `?category=` (case-insensitive, max 80 chars) and each row carries `category` — the story's own, else its programme's (owner decision), via `coalesce` in `content.service.ts`. Four new tests in `apps/api/test/stories.spec.ts` | The design files each story under a category | Additive; existing callers unaffected | — |
| `StoryCard` redesigned (category chip with its icon on the photo, two-line summary, place and date, arrow). Used on `/stories`, story detail, programme detail and `/impact` | Design | Healthcare chips blue and Disaster Relief amber on story cards (palette pairs); other categories keep `categoryTone`. The Education book stays outlined (filled, it becomes a block). The arrow hides on cards narrower than 19rem so place and date stay on one line | — |
| Story covers: `public/images/story-sunita-finished-school.webp`, `story-a-healthier-season-for-ramesh.webp`, `story-from-training-to-a-shop-of-her-own.webp`, copies of existing site photos | Owner decision: use the matching photos already in `public/images` | Replaced automatically when a cover is uploaded in Admin → Stories | — |
| Leaf decorations drawn whole: the top leaf of every sprig on the page (hero, featured story, closing band) was cut off by its SVG box (`viewBox` started at 0; the top leaf rises to y = −22). Boxes now start above it, and each placement is rescaled so every other leaf keeps its size and position | Owner: "every leaf the top is not complete" | `/stories` only | — |
| Known differences from the design: it shows nine stories and seven categories; the local data has three published stories in three categories, so only those appear and "View More" is hidden. The CTA photos are the closest available (children walking arm in arm, hands planting). Navy button labels follow the owner's colour decision | Data and owner decisions | — | — |

## 2026-10-09 — Fix: signed-in donors (and staff) logged out ~15 minutes into a visit

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Sessions are refreshed in the middleware (`apps/web/src/middleware.ts`, now `runtime: 'nodejs'` and matching every route except static files), two minutes before the 15-minute access token expires; the new cookie goes to the browser and into the request being rendered. A refresh the API refuses clears the cookie (and `/dashboard` / `/admin` then redirect to sign-in); an unreachable or failing API leaves the session alone | Owner: "after login, pages like the homepage or a campaign log me out". Cause: the refresh ran during a page render, which cannot write cookies — the API rotated the token, the new one was lost, and the next use of the spent token revoked the session as a replay (confirmed in local `sessions` / `audit_logs`) | Donor and staff sessions now last their full 30 / 7 days of activity. No API, database or schema change | — |
| `lib/auth/session-refresh.ts` (new): the audiences' cookie names and lifetimes, the cookie attributes, `parseSession`, and `refreshIfDue` — one refresh per token for requests that arrive together, its result kept 60 s for late ones still carrying the old cookie (web server memory only — the API's reuse detection is unchanged), keyed by the token's SHA-256, at most 5,000 entries; display name kept across refreshes | Concurrent requests must not replay a spent token | Per process (see `SECURITY.md`, refresh-token row) | — |
| `lib/auth/token-store.ts`: a page render never rotates a token — where cookies cannot be saved it uses the token while valid and never calls the API; route handlers and server actions keep their fallback refresh. Shares cookie options and parsing with the middleware | The root cause | — | — |
| Tests: `session-refresh.test.ts` (23), `token-store.test.ts` (4), `middleware.test.ts` (rewritten, 23: refresh on public pages and the dashboard; expired / revoked / replayed / forged refresh tokens and a garbled cookie clear the session without looping; API down, failing or rate-limiting keeps it; donor and staff never refresh each other). `e2e/dashboard.spec.ts`'s sign-out test first makes the stored session look expired and browses `/`, `/campaigns`, `/dashboard` — still signed in on every page, and the first response's `Set-Cookie` carries a rotated token (checked in the header, not the cookie jar: the production build marks the cookie `Secure`, which WebKit will not store over the suite's plain `http://localhost`) | CLAUDE.md §5 refusal paths | All 48 signed-in donor tests pass on the four projects | — |

## 2026-10-08 — Donor dashboard redesigned to the owner's design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `/dashboard` rebuilt in three columns from `xl`: account sidebar (avatar, name, email; Dashboard, Payments, Profile, Settings; a rule; Saved, Events, Volunteering, Updates; Logout in red; a "Together we create brighter futures." card), the welcome banner, three figures, Recent Payments and Campaigns You've Supported in the centre, and My Profile, Your Impact, Explore More Campaigns (and What you funded, when there are items) on the right. One `Panel` shape for every card | Owner's dashboard design | Donor account area only: `app/(dashboard)/layout.tsx`, `dashboard/page.tsx`, `components/dashboard/*`. The public header and footer, admin and the other account pages are unchanged (the profile page's `<dl>` markup was corrected, see below). Dark mode supported | — |
| The banner has no photograph: cream ground, peach shapes, leaves and orange strokes, "Good to see you again, / {first name} 👋". The `<h1>` carries both lines, so it is announced as the greeting with the name | Owner: remove the girl image | — | — |
| All figures are the donor's own (decision A14): Total Donations (with the donation count), Campaigns Supported, Items Provided. The design's "Lives Impacted 25+" and "12% from last month" have no data behind them and are not shown | A14 | — | — |
| Recent Payments: a table from `md` (Date, Transaction ID, Campaign, Amount, Status, Receipt — the receipt icon opens the receipt when one exists, "—" otherwise), one card per payment below `md`. Campaigns You've Supported: six most recent from `me/campaigns`, with thumbnail, category chip, last donation date, the donor's own amount and View; "Showing 6 of N" when there are more; "View All Campaigns" goes to the public listing | Design | `/dashboard/campaigns` is removed (owner: no separate page); it is gone from the nav and from `e2e/dashboard.spec.ts`'s protected list | — |
| My Profile shows phone, location (city, state) and "Member since" (the account's `createdAt`, which the API already sent and `DonorProfile` now types) — each only when present; Edit opens the existing profile page. Avatars are initials: no photograph is held | Design; no hard-coded personal data | — | — |
| New states: `dashboard/loading.tsx` (skeletons matching the layout) and `(dashboard)/error.tsx` ("Something went wrong… Try Again", inside the shell). Empty states say "No payments yet" / "You haven't supported a campaign yet." with Explore Campaigns | Brief | — | — |
| Phone: the sidebar becomes an identity row with a sideways-scrolling nav at the top, Logout at the foot; sections in the brief's order; no sideways page scrolling at 320–480px | Brief | Logout button is now labelled "Logout" (`e2e/dashboard.spec.ts` accepts either name) | — |
| On a desktop (from 1280px) the whole dashboard fits the screen without scrolling (owner request): every panel tightened, and Recent Payments / Campaigns You've Supported show as many rows as the window's height allows — 2 at 1467×803 (the owner's screen), 3 from ~915px tall, 4 from ~1030px, 5 from ~1145px (`components/dashboard/fit.ts`, thresholds measured). Transaction IDs show in full on one line; campaign names wrap to two lines. Phones and tablets keep every row and scroll normally | Owner: "there should be no scroll" | Content ends at 790px in an 803px window; checked at 1440×900, 1470×956, 1536×960, 1680×1050, 1920×1080, 1920×1200, 2560×1440. Nav rows are 40px with a mouse, 44px on touch screens. The global footer still follows below | — |
| Right-hand cards re-matched to the owner's card design: My Profile (17px title, 58px avatar, solid phone / pin / calendar icons, "Member since Oct 2024", Indian mobiles shown as "+91 98765 43210" — other numbers exactly as stored), Your Impact (solid green leaf, narrow four-line text, a sprout-in-soil illustration with the sun), Explore More Campaigns (peach rise with pointed leaves, more room under the button). Artwork in `components/dashboard/decor.tsx`; `formatPhone` unit-tested | Owner: "exact 100 percent" | The column still fits the owner's screen (ends at 749px, 793px with a location row). Unchanged by design: initials instead of a photo (none is stored), the button's navy label (AGENTS.md §11 contrast rule), and no Location row when the donor has no city | — |
| `dashboard/profile/page.tsx`: each `<dl>` row is one `<div>` holding only its `<dt>`/`<dd>` (the hint moved inside the `<dd>`) | axe `definition-list` failed on the page before this work | Markup only | — |

## 2026-10-08 — White header on a tinted page

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Light `--background` is now `oklch(0.958 0.016 245)` (about #e9f3fb) instead of `--neutral-50` (about #f6fbff); the header bar is `bg-surface` (pure white, opaque) instead of `bg-background/95` | Owner decision: the header and the pages were the same colour and did not read as different surfaces | Every public and dashboard page in light mode; white cards and panels now stand out from the page. Dark mode is unchanged. `--surface-tint` stepped down to `oklch(0.94 0.028 250)` so the tinted bands (Who We Are, the Programs breadcrumb band, campaign sections) still read as bands. `--muted`/`--surface-sunken` (`--neutral-100`) are now a touch lighter than the page; they are used inside cards, where that is fine | — |
| Two contrast fixes the darker page needed: light `--info-action` (small blue links, "View All …") is `oklch(0.515 0.155 250)`, a step below `--accent-600`, which measured 4.43:1 on the tinted page and 4.19:1 on the band; "View More Programs" is a solid peach (`--cta-50`) instead of 10% orange, which turned grey over the tinted page (4.34:1) | WCAG AA | Every blue text link and info button, light mode only (white on the button is higher-contrast than before). axe clean on /, /programs, /stories, /campaigns, a campaign page, /about, /sign-in and /donate | — |

## 2026-10-08 — Login page redesigned to the owner's design; a Sign Up explanation page

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `/sign-in` rebuilt as a two-panel card (`components/auth/auth-shell.tsx`): a welcome panel ("Welcome to Sailent Foundation", tagline, the homepage banner's schoolgirl — the owner's photo choice — leaves, and an "Education today for a brighter tomorrow." card) beside the form panel (brand lockup, "Login to Continue", email + Send OTP, Enter OTP divider, OTP + Login, "Resend OTP in 30s", OR, "Don't have an account? Sign Up") | Owner's login design | Sign-in only; the flow is unchanged (email code, decision A8). The welcome panel is sized in container units so it keeps its proportions from 1024px up; below `lg` the form stands alone. The form comes first in the source for keyboard and screen-reader users | — |
| Both steps on one screen (`components/dashboard/sign-in-form.tsx`): both fields usable from the start; after a code is sent the address is held, focus moves to the OTP field, "Use a different email?" appears, and "Resend OTP" waits 30 seconds | Design | The status line still says only "if this address matches a donation or a volunteer application…" | — |
| Unit tests for the sign-in actions' refusal paths (`lib/auth/__tests__/donor-actions.test.ts`, 9 tests): a non-address, a malformed or missing code, a wrong or expired code, an unreachable server, and redirects that would leave the site | Auth change rule (CLAUDE.md §5) | The actions themselves are unchanged | — |
| New `/sign-up` (noindex): explains that an account starts with a donation or a volunteer application and that there is no password, with Donate Now and Volunteer with Us, and "Already have an account? Login" | Owner decision: "Sign Up" explains rather than adding self-registration (codes are only ever emailed to addresses already held) | No server change | — |
| `lib/fonts.ts`: the scoped Manrope 800 now shared by the programs hero and the sign-in/sign-up headings | Designs set these headings heavier | Only those pages load it | — |
| `e2e/dashboard.spec.ts`: the three signed-out sign-in checks follow the new wording (heading, "Send OTP", OTP field) with the same intent, and now also follow Sign Up to `/sign-up` | Design change | — | — |

## 2026-10-08 — Programs page redesigned to the owner's design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `/programs` rebuilt: two-column hero (photo in an organic outline with peach shape, rays, hand-drawn leaf and green sprig; three principles; the design's small "Stronger communities, brighter futures" card over the photo was removed at the owner's request), breadcrumb band, area pills, a three-column grid of programme cards, "View More Programs", and a "Support our programs" panel with a photo collage | Owner's Programs page design and brief | Programs listing only. The global header and footer are unchanged | — |
| All data is live: programmes, their areas, covers and open-campaign counts come from the API in CMS display order. The pills are the areas the programmes have; the grid shows six at a time, and "View More Programs" appears only while more remain. Area and page are URL parameters (`?category=…&page=…`, `components/programs/programs-query.ts`), server-rendered with no client script. Unknown areas or page numbers fall back safely; canonical stays `/programs` | Brief: no hard-coded programmes, counts or areas; works for 0 to 20+ programmes | `Program.category` is now mapped from the API (it was dropped). Fixture fallback uses the programme name | — |
| New program card (`program-card.tsx`): photo, an area-coloured icon on a white ring over the photo's edge, Manrope 600 title, description, campaign count, arrow. The whole card is one link, with a focus ring round the card | Design | Program-card icon colours follow the design (Education, Disaster Relief and Animal Welfare orange; Healthcare blue; Women Empowerment purple; Environment green; Child Welfare pink). Campaign cards keep their own category colours | — |
| `public/images/program-child-welfare.webp`, a copy of the Child Welfare campaign's own photo (`campaign-child-nutrition-gaya.webp`) | Child Welfare was the only programme without a photo, and its card showed the generated placeholder | Replaced automatically when a cover is uploaded in Admin → Programs | — |
| Tests: `programs-query.test.ts` (0, 1, 3, 6, 7 and 23 programmes; area matching; fallbacks) and `program-card.test.tsx`; a `programs listing` block in `e2e/journeys.spec.ts` (pill narrows the grid; View More adds the rest) | Brief | — | — |
| Hero re-matched to the owner's banner reference: ExtraBold heading (Manrope 800, loaded only by `programs-hero.tsx`, so other pages' fonts are unchanged); navy body text; the design's principle labels and icons (leafy stem, three people, heart); a pale sun with three thick rays, a taller peach shape, larger orange leaf and broad sage sprig (whole, in clear space just right of the photo so it neither covers the photo nor is cut off — owner requests; the photo takes 82% of its column to make that room, and the sprig's drawing box was enlarged so no leaf is clipped); the photo outline traced from the design; a wider frame so the girl appears at about the design's scale. Between 1024 and 1440px the copy wraps narrower and the left-hand decorations sit closer, so they never cross the text | Owner: "exact 100 percent" match of the hero | /programs only. The "Stronger communities" card stays removed (owner's earlier request). The design's taller crop of the photo is not available: the supplied photo is a 625×314 crop, so the girl is shown slightly larger than in the design | — |

## 2026-10-08 — Campaign card redesigned to the owner's card design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `campaign-card.tsx`: photo rounded on all corners; filled status pill; category pill with its icon; 18px Manrope title; Donors / Raised / Goal stacked and centred with dividers and tinted discs; orange progress bar; taller layout | Owner's card design (replaces the approved card in `AGENTS.md` §11 item 2, updated to match) | Used on `/campaigns`, the homepage bands, programme pages and related campaigns. Donor count still hidden below five (two columns then); figures size to the card (`@container`) | — |
| Figures sized to their content and spread edge to edge: Donors aligns with the title and bar on the left, Goal with the bar on the right, dividers centred between | Owner follow-up: less side space around Donors and Goal | Same on every card width (288–358 px measured) | — |
| New `--wash-coral` / `--wash-coral-ink` tint pair (light and dark) in `tokens.css` | The design's red-orange Donors and Goal marks sit between the rose and amber tints | No raw colours in the component | — |
| Kept: the category pill's 60% wash (full wash puts the blue and gold inks at 4.36:1 and 4.24:1), Education's closed-book icon (shared with the approved cause tiles), the navy Donate label | Contrast and the approved cause tiles | — | — |

## 2026-10-07 — Dark mode; search icon removed from the header bar

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `ThemeProvider` follows the device setting (`defaultTheme="system"`, `enableSystem`); a visitor's choice is remembered (next-themes, `localStorage` `theme`) | Owner decision: follow device setting | Dark devices get the dark theme on first visit, with no flash (next-themes sets the class before paint) | — |
| `components/layout/theme-toggle.tsx`: `ThemeToggle` (icon button, `aria-pressed`) in the public header at every width (on a phone beside the menu button, at its size and navy — owner request) and in the admin header; `ThemeToggleRow` (`role="switch"`) as a "Dark mode" row in the phone menu | Owner decision: header + phone menu; public site and admin | The phone header bar gains the moon/sun button; the phone menu is one row taller than the approved panels | — |
| Dark-mode fixes: the admin's own light grounds (`[data-surface='admin']`) no longer override the dark theme (`.dark [data-surface='admin']`; light text on white panels was 1.09:1 on every admin screen); `--warning-foreground` is a light amber in `.dark` (was dark on the dark subtle ground, 1.37:1); `/campaigns` search button label navy in dark only; account badge uses `text-success-foreground`; payment marks sit on a white chip in dark; About script accents get a light dark-mode ink; the `/campaigns` banner's four text colours get dark-mode values (≥ 7:1; light banner unchanged) | Found by an axe + screenshot pass in dark mode | No change to the light theme | — |
| Search icon removed from the header bar at every width | Owner request | Search stays in the phone menu and at `/search` | — |
| About, "Check us before you give": the Donate Now button is hidden on phones (below `sm`) | Owner request | On a phone the section's one action is "Ask us anything"; tablet and desktop unchanged | — |

## 2026-10-07 — Brand primary colour #EB6A1F; desktop About sections and phone header bar to the owner's mockups

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Primary orange `#EB6A1F` (hover `#F57C3A`, pressed `#C5531A`, light `#FFEFCC`, soft `#FFF7ED`) in `packages/ui/src/styles/tokens.css` — the `--cta-*` scale and new `--primary-active-foreground`, `--primary-ink`, `--primary-light`, `--primary-soft` | Owner's brand-colour brief | Every `bg-`/`border-`/`fill-`/`stroke-`/`outline-primary` (buttons, Donate, back-to-top, active indicators, checked controls, progress, map dots, tints) is `#EB6A1F`. Category and semantic colours unchanged | — |
| Button labels on primary are **navy** (4.61:1); **white only while pressed**, on `#C5531A` (4.54:1) | White on `#EB6A1F` is 3.18:1 and fails WCAG AA — owner chose navy labels over a darker fill | `button.tsx` primary variant gains `active:text-primary-active-foreground` | — |
| `text-primary` (eyebrows, active nav labels, orange links) is the darker `--primary-ink` `#B74500` via `--text-color-primary` in `@theme` | `#EB6A1F` as small text is ~3:1 on the off-white grounds; owner chose a darker shade for text only | No component edits for text; ≥ 4.5:1 on every light surface. Icons and decoration that were `text-primary` now use `text-cta-glow` (`#EB6A1F`) | — |
| Form focus: `Input`, `Textarea`, `SelectTrigger` border and a flush 2 px ring in `#EB6A1F`; an error keeps its red border. Radio dot `#EB6A1F`; product selector's selected row on `#FFF7ED` | Brief §10–11 | Other focus outlines keep the site-wide ring | — |
| About: hero, "How this started" and "Our presence" matched to the owner's desktop mockups (type sizes, collage proportions, larger map in Mercator projection, card, decorations); phone header bar (no Donate pill below `sm`, search + menu icons, one-line name with tagline, orange glyph) | Owner's mockups | Layout below the matched widths adapts; no new data or copy | — |

## 2026-10-07 — Mobile menu matched to the owner's menu design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| One soft peach capsule at a time: on the open group, or with every group closed on the current page; the open group's text and chevron turn orange. Groups open one at a time | Owner's mobile menu design (Drawer Open / Dropdown Open panels) | Phone menu only (below `lg`). Where a page is both a top-level row and a group link (Stories), or shares /contact with the Contact Us row, the row marks the current page and no group claims it | — |
| Group links in the phone menu: Get Involved → Donate, Volunteer with Us, Partner with Us (/contact); Resources → Stories, Blog, FAQ (`NavEntry.mobileChildren`) | The design lists these | The desktop dropdowns are unchanged. Events and Our Team are no longer in the phone menu; both remain in the footer | — |
| Measured to the design: 44px rows with a 38px capsule 10px from the edges; sub-links indented and 32px apart in slate blue; a 50px Donate Now; dividers above Search and above the social row; a solid envelope for Contact Us; solid Facebook, LinkedIn and YouTube marks (`SOCIAL_ICONS_SOLID`); white panel | Design | Sub-links are below the 44px target in `docs/design-system.md` (recorded in `DEVELOPMENT_STATUS.md` §9, row 26); they pass WCAG 2.2 AA (24px) | — |

## 2026-10-07 — Mobile footer to the approved mobile design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| New `MobileFooter` (below `md`, 768px): a "Be part of the change" card with Donate Now across the footer's top edge; brand lockup with tagline and a one-line description; round social icons; About, Programs, Campaigns, Get Involved and Resources as collapsed `<details>` groups; Our Office / Email Us / Call Us rows; full-width outline Contact Us; legal links, copyright and a round back-to-top button | Owner's mobile footer design | Every page that uses `SiteFooter`, phones only. The desktop footer is unchanged and hidden below `md` (pixel-identical at 768, 1024 and 1440). The design's donate card overrides the old "no donate band" footer note, on phones only | — |
| Footer group "Campaigns" (`footerCampaignsGroup`: All, Closed, Completed) | The design has a Campaigns group; these are the listing's existing status filters | Phone footer only; desktop columns unchanged | — |
| `BackToTop` button | Design | Smooth scroll unless reduced motion is set; from the keyboard, focus moves to the skip link | — |
| `social-icons.tsx`: one icon map shared by the header menu and both footers, with an X logo for "X"/"Twitter" | The header and footer had separate copies, with the old Twitter bird | Shows only when an X/Twitter link is entered in Admin → Settings | — |
| Legal row keeps the existing links (Privacy Policy, Terms of Use, Donation Policy) | The design's "Sitemap" has no page for people (`/sitemap` is a 404; only the XML index for search engines exists); no refund policy (Phase 9) | — | — |

## 2026-10-07 — Mobile menu redesigned to the approved mobile design

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `SiteHeader` mobile menu (below `lg`) is now a full-screen dialog: brand lockup with tagline and a close button; nav rows with the current page on a soft orange pill; Get Involved and Resources as collapsible groups (the current page's group opens itself); full-width Donate Now; Search and Contact Us rows; the organisation's social links under a rule | Owner's mobile design | Every public and donor-dashboard page. Rendered as a sibling of `<header>` (its backdrop blur traps `fixed` children). Focus moves in on open, Tab is kept inside, Escape and the close button return focus to the menu button, body scroll is locked, any link closes it | — |
| Header menu button always labelled "Open menu" (state in `aria-expanded`) | The open menu has its own "Close menu"; two of the same name were ambiguous | `shell.spec` unchanged and passing | — |
| `SiteHeader` takes `socialLinks`; the public and dashboard layouts pass `getOrganisation().social`. `BrandLockup` gains `tagline="always"` | Social row comes from Admin → Settings, like the footer; the design shows the tagline in the menu | Twitter/X icon supported when that link is entered | — |

## 2026-10-07 — About page: phone layout to the mobile mockup

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `/about` below `sm` (640px) only: larger four-line headline, full-width stacked buttons, rays and leaves beside the photo, horizontal "Focused on people" card; focus areas 2×2 centred; story reflowed (first paragraph, village photo, rest, two photos, centred button) via `contents` + `order`; Mission/Vision icon-and-title row; presence reordered (map, full-width button, rounded photo, handwritten line); "Full team and board" under the cards; registration list in two columns with the buttons after it | Owner's mobile mockup | Desktop and tablet pixel-identical at 640/768/1024/1280/1440 (screenshot diff) | — |

## 2026-10-07 — Typography system: Manrope + Inter

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Fonts: Manrope (600, 700) replaces Plus Jakarta Sans as `--font-heading`; Inter (400, 500, 600) replaces DM Sans as `--font-body`. Only those weights load | Owner's typography spec | Every `font-display` / heading picks up Manrope and all other text Inter, through the existing variables; Inter `font-bold` renders at 600, anything above 700 on Manrope at 700 | — |
| Base rules (`packages/ui` tokens): h1/h2 700, h3–h6 600; admin h4–h6 in Inter; eyebrow token (`text-overline`) 600; display/h1/h2 letter-spacing tightened | Hierarchy per spec | No layout change | — |
| Button primitive `font-medium` → `font-semibold` (Inter 600) | Spec: buttons Inter 600 | All buttons | — |
| Public page/section h1–h2 at display/h1/h2/section size: `font-semibold` → `font-bold`; all `font-extrabold`/`font-black` → `font-bold` | Spec: major headings Manrope 700; no 800 | Visual weight only | — |
| Navbar: active link 600; labels 13px with tighter padding and a one-step-smaller wordmark between `lg` and `xl`; footer headings Inter 600 | Inter and Manrope are wider than the previous faces: "Get Involved" wrapped and the wordmark truncated at 1024–1150px | Header fits at every width | — |
| Admin donations table: reference kept on one line | Wrapped mid-reference in Inter | — | — |
| Admin `StatsCard` value: Manrope 700 | Spec: KPI figures in Manrope | Admin dashboard | — |

## 2026-10-07 — Phase 14: Infrastructure & Production Operations (`feat(infra): complete production operations readiness`; committed locally, NOT pushed; NOTHING DEPLOYED)

**Owner decisions:** Google Cloud Run; Supabase production; web, API and worker as separate services; production database, secrets, migrations, seeds, deployment, DNS/TLS and Razorpay configuration are human-only; SEO and the legal audit stay in Phase 15. Standing decisions unchanged: Campaign Gallery kept, SUPER_ADMIN only, no staff 2FA, no recurring giving.

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Dockerfiles for the API, worker and web; `.dockerignore` | There were no images | Multi-stage, production dependencies only (`pnpm deploy --prod` / Next standalone), non-root, port 8080, exec-form start; no `.env`, secret, migration or seed. **Not built here** (no Docker on this machine) | — |
| Web: `NEXT_OUTPUT=standalone` support; `start-standalone.cjs` runs the environment check before serving | Next's standalone server validates lazily, so a misconfigured container served 500s instead of failing | A bad production configuration now stops the container (exit 1) | — |
| Web build no longer calls the API: slug `generateStaticParams` removed; `loadContent`/`getOrganisation` call `connection()` during `next build` only (`requestTimeOnly()`) | A production build without a reachable API failed at `/impact/[slug]` | Images build with no API, database or secret; `/admin/login`, `_not-found` and the content sitemaps now render per request. A first version also called `connection()` at request time; E2E showed it stalling renders after server actions (Next resolves it on a timer under `NODE_ENV=development`), so it is limited to the build | — |
| `turbo.json`: `build` hashes `NEXT_PUBLIC_APP_URL`, `MEDIA_PUBLIC_BASE_URL`, `NEXT_OUTPUT` | Turborepo stripped them and could reuse a build made with other public values | Correct caching per site | — |
| Cloud Run service templates and a build-only `cloudbuild.yaml` (`infrastructure/cloud-run/`) | No deployment configuration existed | Secrets only as Secret Manager references; worker internal, one instance, CPU always on; no deploy step anywhere | — |
| `PORT` honoured by the API and worker; `DATABASE_POOL_MAX`; the API closes its database pool on shutdown | Cloud Run sets `PORT`; connection budgeting; the pool was never closed | Rolling deploys release connections | — |
| Health: API readiness returns 503 when the database is down and never the error text; worker `/ready` (Redis + database); web `/api/health` no-store; 2 s timeouts, 5 s cache | Probes need a real signal; the old endpoint echoed driver errors | Startup/liveness probes for all three services | — |
| Error tracking: a dependency-free Sentry-compatible reporter in `packages/config` with a scrubber; wired into the API (5xx, start-up), worker (exhausted jobs, unhandled errors) and web (`onRequestError`) | Failures were visible only in logs | Off unless `SENTRY_DSN` is set; no body, cookie, query, user, token, PAN or email leaves the process. `SENTRY_TRACES_SAMPLE_RATE` removed | — |
| Logs carry Cloud Logging `severity`; the API no longer logs the internal-secret and idempotency-key headers; the worker redacts token fields | Security fix and operability | — | — |
| `MEDIA_PUBLIC_BASE_URL` / `R2_PUBLIC_BASE_URL` validated (exact host, https in production, no credentials/query/fragment/wildcard) | Image optimiser allow-list hardening | An invalid value fails the build or start-up | — |
| `pnpm.overrides` for vulnerable transitive packages | `pnpm audit --prod`: 30 advisories (15 high) | 4 remain (drizzle-orm high, file-type ×2 and @nestjs/core moderate), each needing a major upgrade — `SECURITY.md` §2 | — |
| `pnpm check:deploy` (45 static rules) and `pnpm check:web-build-isolation` | Keep the container and Cloud Run rules from regressing | — | — |
| Docs: `DEPLOYMENT.md` §8 and §11–§21 (architecture, release, containers, Cloud Run settings, sizing, env checklist, secrets, monitoring, jobs, backups/restore, rollback); `SECURITY`, `ARCHITECTURE`, `DATABASE`, `PROJECT`, `PHASES`, `infrastructure/README.md` | Phase 14 scope | GA4 not wired (no consent mechanism; the privacy policy's analytics claim is recorded for Phase 15) | — |

**Not done (by scope):** no deployment, no production database access, no secrets created, no DNS/TLS, no Razorpay changes, no SEO. **Validation:** `DEVELOPMENT_STATUS.md` §2.

## 2026-10-07 — About page redesign

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `/about` rebuilt to the owner's approved mockup: hero with photo, floating card, rays and leaf; four focus areas on a wave band; "How this started" with a three-photo collage and a handwritten line; Mission and Vision cards; four "How we work" cards; "Our presence" with a full-bleed photo and an India map; "Who runs it" team cards; "Trust & transparency" registration panel | Owner-supplied design | Copy no longer states fixed counts ("six districts", "three programs discontinued"); the "Where we stand" stat band and visible breadcrumbs dropped as not in the design | — |
| `IndiaPresenceMap` (`components/about/`): simplified outline with one dot per district from `impact.reach.byState`, plus a screen-reader list | Locations must be dynamic | A district not in the coordinate table falls back to its state centre; an unknown state is listed but not plotted | — |
| `components/about/decor.tsx`: leaf sprig, squiggle and rays, decorative SVG | Design accents | `aria-hidden` | — |
| New images `about-story-hills.webp`, `about-presence-walk.webp`: crops of existing `sailent-foundation-banner.webp` and `join_comunity.webp` | Story and presence photographs | Low resolution, like their sources; replace with real photography | — |
| `TeamMemberCard` gains `layout="card"`; `MediaFrame` gains an optional `focus` (object-position) | Image-first team cards on About; `/team` unchanged | All Leadership members shown (was the first three) | — |

## 2026-10-07 — Phase 13: Admin, CMS & Communications Completeness (`feat(admin): complete cms and communications workflows`, `84e77ad`; pushed)

**Owner decisions:** contact messages stored + inbox + emailed; newsletter double opt-in; organisation settings drive the public site; new permissions inserted by migration with their SUPER_ADMIN grant. Standing decisions unchanged: SUPER_ADMIN only, no staff 2FA, Campaign Gallery kept (no standalone gallery), no refunds or recurring giving, SEO in Phase 15, Cloud Run hosting in Phase 14.

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Migration `0023`: `contact_messages`, `newsletter_subscribers`, empty `organization_contact` / `organization_social` settings, six permissions granted to SUPER_ADMIN | Contact and newsletter had no storage; settings had no organisation rows; new admin capabilities needed permissions without a risky reseed | Applied locally only; production is human-only | `0023` (additive) |
| Campaign/programme cover from the media library; Campaign Gallery admin (add by media id, remove, reorder, visibility); progress updates admin (publish, unpublish, archive) | The API existed (or was unsafe: raw storage keys) but nothing in the admin used it | Public Campaign Gallery unchanged, now editable; covers must be public library images | 0023 not needed |
| Admin dashboard: live, permission-filtered counts, needs-attention list, recent donations and staff activity | The home page was a placeholder of em dashes | Links into existing pages; no analytics added | — |
| Settings consumed: footer, `/contact`, `/about`, JSON-LD, years-of-service, receipts' registration number; `GET /settings/public` | No setting was read by anything; contact details were hard-coded DEMO values | DEMO values only in development; production shows what staff enter | rows via `0023` |
| Staff invitations and password reset (single-use hashed tokens in the link fragment, 7 days / 1 hour, sessions revoked on reset, no enumeration) | Invites sent nothing; no way to set or reset a password outside the CLI | Audited; no TOTP | — (uses `otp_codes`) |
| Document deletion (`document.delete`, re-auth, reason; object first) | Requested; no way to remove a document | Audit keeps title/type/visibility | permission via `0023` |
| `story.archive` enforced for archiving and restoring | Declared, never checked | Publishers without it cannot archive | — |
| EXIF/GPS stripped from new image uploads (byte-level, no re-encode) | Photographs could publish where they were taken | Earlier uploads unchanged (human step) | — |
| Notification retry sends through the `email` queue; processors for contact, newsletter confirmation, staff invitation and reset; worker stops logging recipient addresses | Retry went to a queue nothing consumed | Retry only for safe types; send log by id only | — |
| Contact form stored and emailed; newsletter double opt-in with confirm/unsubscribe pages; admin Messages and Newsletter screens | Both forms were UI-only and lost every submission | Rate-limited, honeypot | tables via `0023` |
| General FAQs in the database (admin + `/faq`); site search over published content via the API | `/faq` and search used development fixtures, including in production | Drafts never public; testimonials stay static by design | — |
| Removed the dead "Once / Monthly" widget and presets; corrected "Monthly Donor" and the monthly-giving FAQ; regression test | One-time donations only | No change to the real donation flow | — |
| `MEDIA_PUBLIC_BASE_URL` (web, build time) → `next/image` remote pattern | Library images could not be rendered | Unset = as before | — |
| Docs: Cloud Run recorded as the intended host (Vercel/Render references superseded) | Owner decision | Deployment itself is Phase 14 | — |

Tests: API `cms-communications.spec.ts` (44) and `strip-metadata.spec.ts`; worker `communications.processor.spec.ts`; validation, web unit and E2E specs; 18 mutation checks. Human-only: apply `0023` in production, enter organisation details, set `MEDIA_PUBLIC_BASE_URL`, optionally clean pre-Phase-13 image metadata (`DEPLOYMENT.md` §6c).

## 2026-10-07 — Phase 12: Accounts, Authentication & Security Hardening (`3941ee7`, pushed 2026-10-07)

**Owner decision:** staff authenticate with email and password; **staff TOTP/2FA is not required** and was not built.

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Sign-in codes are sent to an address held by a donor **or a live volunteer record** | A volunteer who had never donated could not sign in to see their volunteering | First sign-in opens the general account; unknown addresses still get the same answer and no mail | none |
| One `normaliseEmail()` (NFC, trim, lower case) across staff login, OTP, email change, guest checkout, volunteers, invites and admin corrections | Addresses were compared inconsistently | `Admin@X.org ` and `admin@x.org` are the same account everywhere | none |
| Email change only by a code sent to the new address (`POST /me/email/change`, `/me/email/verify`); `PATCH /me` refuses `email` | A donor could take over someone else's future guest donations by changing their address | Read-only address on the profile with a confirm-by-code form | none |
| Guest checkout no longer changes an existing donor's name or phone | Anyone knowing a donor's email could rewrite their details | Same response whether or not an account exists | none |
| Access JWT pinned to HS256 (sign and verify) | No algorithm allow-list | `none`/other algorithms refused | none |
| Atomic refresh rotation (`UPDATE … WHERE revoked_at IS NULL RETURNING` in one transaction) | Two simultaneous refreshes could both succeed | The loser is treated as reuse: family revoked, audited | none |
| Authentication audit events (staff login success/failure/lockout, re-auth, donor OTP, logout, refresh reuse, email change) | Sign-ins were not audited | No passwords, codes, tokens or PANs recorded | none |
| Client IPs for audit and sessions from `requestClientIp()` (trusted header with `INTERNAL_API_SECRET`, else the connection) in 18 controllers | `X-Forwarded-For` was trusted and spoofable | Recorded addresses can no longer be forged | none |
| PAN encrypted with AES-256-GCM (`enc:v1:`; `FIELD_ENCRYPTION_KEY`, required in production); donors see a masked value only | PANs were stored and returned in plaintext | Satisfies the local `donors_tax_id_encrypted` CHECK, so the 4 `me.spec` drift failures are gone; legacy plaintext is read and re-encrypted on write | none (column stays `text`) |
| Content-Security-Policy on the web (Razorpay Checkout allowed); HSTS with `APP_ENV=production` | No CSP or HSTS | External script injection blocked; `'unsafe-inline'` kept for Next.js (documented) | — |
| BFF refuses cross-site writes (Origin / `Sec-Fetch-Site` check, `TRUSTED_ORIGINS`) | CSRF relied on `SameSite=Lax` only | 403 before any token is attached | — |
| Web validates its environment at startup; production refuses mock data, demo organisation data, missing `INTERNAL_API_SECRET`/`CLIENT_IP_HEADER` or a non-https URL; mock fixtures never used in production; worker requires an https `APP_PUBLIC_URL` | `webEnvSchema` was never loaded; unset `FEATURE_MOCK_DATA` meant ON | Misconfigured production fails to start instead of serving demo data | — |
| Tests: `account-security.spec.ts` (22), JWT and encryption unit tests, config guards, `normaliseEmail`, origin check, CSP, runtime flags; E2E CSP, BFF cross-site and email-change tests | Cover the phase | Tests only | — |

No schema, migration, seed, CI or payment-behaviour change. Not in scope: staff invite and password reset (Phase 13), SEO (Phase 15). Human-only: generate and store `FIELD_ENCRYPTION_KEY`, re-encrypt existing production PANs, configure the production web environment (`DEPLOYMENT.md` §6b).

## 2026-10-07 — Phase 11: Payment & Donation Production Readiness (`5170ce0`, pushed 2026-10-07)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Payment reconciliation and pending expiry: a worker-scheduled job (`payments` queue, every 10 min) calls `POST /internal/payments/reconcile` (shared `INTERNAL_API_SECRET`); the API checks pending donations older than 15 min against Razorpay's order payments, captures through the normal path (source `reconciliation`), and cancels unpaid donations after 24 h | Payment audit H1: a payment missed by browser and webhook stayed `pending` forever; nothing wrote `cancelled` | Captured money is recorded exactly once; abandoned checkouts expire; `cancelled` still captures a late payment | none |
| Checkout: a failed attempt no longer ends the checkout; the same basket reopens the same donation and order; `POST /donations` accepts `Idempotency-Key` (Redis, 30 min) | H2: a successful retry after a failure was dropped and the donor could pay twice; every retry created another pending donation | No unnecessary duplicate donations or orders | none |
| Rate limits keyed on the real client: the web server forwards the client address with the internal secret; the API trusts it only with the secret (never `X-Forwarded-For`) | H3: every limit was site-wide | Limits apply per donor once the web server is configured (`CLIENT_IP_HEADER`) | none |
| Hardening: receipt financial year in IST; production rejects `rzp_test_` keys and requires `INTERNAL_API_SECRET`; the fetched payment's order and currency are checked before capture | M1, M2, L2, L3 | — | none |
| Read-only admin **Payment exceptions** (`/admin/payments`, `payment.read`): failed/unfinished/needs-review webhooks and stuck donations; identifiers only | M4 | No write route; no "mark successful" | none |
| `Permissions-Policy`: `payment` allowed for this origin and Razorpay's only (was `payment=()`) | It blocked the Payment Request API inside Razorpay Checkout | Other features still off | — |
| Tests: reconciliation, retries on one order, idempotency, hardening, exceptions authorisation (API); per-client limits; config guards; IST boundary; worker processor; checkout wrapper, attempt reuse, client IP, policy (web); E2E header and admin page | Cover the phase | Tests only | — |

Exactly-once capture, signatures, amount checks, distinct donor counts and campaign rules are unchanged. Human-only: production scheduling (worker env), web proxy configuration, Razorpay dashboard settings (`DEPLOYMENT.md` §6a).

## 2026-10-07 — `e87864b` Razorpay webhook hardening, payment audit C1 + L1 (pushed 2026-10-07)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Webhook events stored `pending` or `failed` are processed again when Razorpay redelivers them; only `processed`, `ignored` and `needs_review` are terminal duplicates. Event-id uniqueness unchanged | A transient failure was marked `failed` and answered 200, and a redelivery was treated as a duplicate, so a captured payment could stay `pending` | Crashed or failed events recover on redelivery | none |
| Transient processing failures (Razorpay re-fetch, database) answer **503**; an amount mismatch becomes `needs_review` (200) | Razorpay only retries non-2xx; a mismatch cannot be fixed by retrying | Razorpay retries what can succeed | none |
| Invalid webhook signature answers **401** (was 200) | The controller's stated intent; a forged delivery should be refused | Nothing stored, as before | — |
| Tests: 6 webhook-redelivery tests; forged-webhook test expects 401 and no stored row | Cover retry, crash recovery and exactly-once capture | Tests only | — |

Exactly-once capture is unchanged (the `status <> 'successful'` gate in the capture transaction). Still open from the payment audit: reconciliation and pending expiry, checkout retry handling, throttling, and the other findings in `DEVELOPMENT_STATUS.md` §5.5.

## 2026-10-06 — `f9816be` Programme campaign counts (pushed 2026-10-07)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Public `GET /programs` and `GET /programs/:slug` compute `campaignCount` live: open campaigns (active, not deleted, not past their end date; the `status=open` rule) | They read `programs.campaign_count`, a rollup nothing writes, so every card showed "Ongoing program" | Programme cards show "N active campaigns". Same field and shape; admin count unchanged; `campaign_count` column retained, unused by public reads | none |
| Fixture fallback derives programme counts from the campaign fixtures (`countOpenCampaigns`) | The hand-typed fixture counts disagreed with the fixture campaigns | Development fallback only | — |
| Tests: programme-count API tests (count 2 across seven campaign states; equality with SQL for every programme); web unit test; E2E card assertion | Cover the rule and the silent-zero subquery risk | Tests only | — |

## 2026-10-06 — `2fc5aa9` Accurate donor count (pushed 2026-10-06)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `campaigns.donor_count` counts distinct donors per campaign: capture adds 1 only for a donor's first successful donation to that campaign (identity `donations.donor_id`), under the existing campaign-row lock | It counted donations, so a repeat donor was counted again | Repeat gifts raise `amount_raised` only; the same donor counts once per campaign | none |
| Public `GET /impact` `totals.donorCount` = distinct successful donors, not `SUM(campaigns.donor_count)` | The sum counted one person once per campaign, and repeats | Same field and shape; the web does not render it | none |
| Donation tests: a donor-count block; webhook-race test given its own donor; teardown restores `amount_raised`/`donor_count`. `/impact` distinct-count test | Cover the rule; stop tests leaking counter increments into `sailent_dev` | Tests only | — |
| `DATABASE.md` §6 semantics and §12 human-only recount runbook | Existing counters were not recounted | Documentation | — |

## 2026-10-06 — `ed69d41` Campaign public experience cleanup (pushed 2026-10-06)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Public API `status=open` (active, not past its end date) and `status=closed` (paused, or active past its end date), using the new `deadlineCutoff()` in `@sailent/validation`; listing Active → `open`, Closed → `closed`; homepage "Browse by cause" grid uses `open` | Owner: the homepage shows only campaigns accepting donations; "Active" must not include paused or ended campaigns | Paused and past-deadline campaigns leave the homepage grid and the Active filter and appear under Closed | none |
| "Other Ways to Support" custom-amount panel restored on the campaign page | Owner decision | Typed amount and card presets share one value | — |
| Mobile donation area: the fixed bottom "Review" bar is replaced by the full donation card in the page flow | Owner: non-sticky donation area on mobile; the bar covered content and focus | Desktop sticky card unchanged | — |
| Duplication cleanup: "What Will Your Support Provide?" becomes a summary; "Difference Your Support Can Make" shows outcomes and "What one gift does", without the target or the repeated people-reached figure | Owner decisions | Goal kept on the card and in "Our Goal"; reached figures kept in "Your Impact"; Campaign Gallery kept | — |
| Stories: a campaign shows only its own (matched by `campaignId`); borrowed stories are labelled | Unrelated stories appeared under a campaign's name | — | — |
| Section-nav scroll hint; header wordmark wraps on phones; JSON-LD output escaped | Responsive/accessibility audit; stored-injection risk | — | — |
| Tests: E2E campaign/donations/journeys updated to the new layout; new unit, API and E2E tests | Cover the new decisions | — | — |

Also recorded: `166b70c` (docs) and `7fe6c25` ("ci: pass test database and redis env through turbo", `turbo.json` `passThroughEnv`) were committed and pushed on 2026-10-06. The CI run for `7fe6c25` has not been observed.

## 2026-10-06 — `0e94632` "ci: target local database in CI migrations and seed" (21:08 IST; not pushed as of 2026-10-06)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| `.github/workflows/ci.yml`: `pnpm db:migrate --target=local` and `pnpm db:seed --target=local` | The database target guard refused both commands without a declared target, so every CI run stopped at "Apply migrations" | CI can reach the test steps. With the flag, the guard also verifies that CI's `DATABASE_URL` is a localhost database. **Not verified on GitHub yet.** | — |

## 2026-10-06 — `d7f42e3` "added md files" (20:59 IST; not pushed as of 2026-10-06)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Documentation/context system: `AGENTS.md` (project rules above the Turborepo block), `CLAUDE.md`, `PROJECT.md`, `ARCHITECTURE.md`, `SECURITY.md`, `DEVELOPMENT_STATUS.md`, `PHASES.md`, `DATABASE.md`, `DEPLOYMENT.md`, `CHANGELOG.md` | Read-only audit, so any agent can resume work safely; revised after a fresh-agent verification | Documentation only | — |
| Owner decisions recorded: the Supabase project behind the production guard is **production**; AI agents never operate on the production database | Owner, 2026-10-06 | Permanent rule in `AGENTS.md` §8 | — |

Later on 2026-10-06 (working tree): `AGENTS.md`, `CLAUDE.md` and the other docs were updated for the main-only git workflow (no feature branches or PRs unless requested) and the CI fix. Not committed as of this entry.

## 2026-10-06 — `dd64d41` "feat(campaigns): admin-controlled featured campaigns and optional end-date deadlines" (20:50 IST; pushed to `origin/main` 2026-10-06)

| Change | Reason | Impact | Migration |
|---|---|---|---|
| Ongoing-by-default campaigns: `hasEnded()` (end of day, IST); `donationAvailability`/`acceptsDonations` aware of the deadline; checkout uses it; cards, status card, donation builder and featured band hide Donate for ended campaigns; campaign header shows "Ends …/N days left" or "Closed …" and the "Campaign period" row is removed; admin date hints rewritten | Owner: "there should be no campaign period". The page offered donations that checkout refused after the end date. | Campaigns without an end date never close on their own | none (seed: `endDate: null`). Dev database `UPDATE campaigns SET end_date=NULL` (local only, approved). |
| Admin-controlled featured campaigns: "Feature on the homepage" and "Featured order" in the admin form; "Featured · N" badge in the admin list; public `sort=featured`; homepage band uses `getFeaturedCampaigns()` (open campaigns only) | Owner asked to give admins the power to choose featured campaigns. The band previously showed the oldest campaigns, ignoring `is_featured`. | Homepage order now follows admin choice | none (columns existed since `0000`) |
| E2E: shared `settle-animations.ts` for the axe audits; new `admin-featured.spec.ts` | Fix a WebKit axe timing flake; cover the featured flow | Tests only | — |

Also on 2026-10-06:
- Local `main` (`8dae087`, `d569fcf`, `ae1520b`) was pushed to `origin/main` with a fast-forward push. Until then, `origin/main` held only `2ba2b43`.
- The homepage visual refinement (single font, type scale, 1320px container, 8px buttons, hero redesign) was made and then **reverted by the owner** the same day. It is not in the history.

## 2026-10-05 — `ae1520b` "homepage and campaign page design done"

44 files changed. The work, as recorded at the time it was done (2026-10-04 to 2026-10-05):
- `/campaigns` rebuilt to the owner's mockup: banner, search and status menu (Active, Closed, Completed, All), cause tiles, cards with status badges and category-coloured progress, "View More".
- Homepage:
  - a "Browse by cause" campaign grid, added before "Who We Are";
  - the focus-area strip removed;
  - the Featured and Testimonials rails autoplay, with no visible controls but a keyboard pause.
- "Impact" removed from the header nav and the footer.
- The seed gained 4 campaigns (`animal-care-pune`, `child-nutrition-gaya`, `women-livelihoods-ranchi`, `greener-communities-bhopal`) and 2 programmes (`animal-welfare`, `environment`), so every campaign now has a programme.

## 2026-10-04 — `8dae087`, `d569fcf` "campaign page design" / "campaign page design complete"

36 files changed in total: the campaign detail page and listing design.

## 2026-09-26 — `2ba2b43` "first commit"

The initial commit: 859 files, the entire platform through Phase 10.12.

## 2026-09-23 — Phases 10.5–10.12 (journal timestamps)

| Migration | Phase | Change |
|---|---|---|
| `0017_phase8_volunteer_rls` | 8 | RLS on the volunteer tables; schema-wide RLS assertion |
| `0018_phase8_volunteer_email_unique` | 8 | Live volunteer email unique |
| `0019_phase10_7_blog` | 10.7 | Blog tables; `category_kind` gains `blog` |
| `0020_phase10_9_pages` | 10.9 | Pages and revisions (section composer) |
| `0021_phase10_10_documents` | 10.10 | Documents: unique `file_key`; public requires `published_at` |
| `0022_phase10_11_notifications` | 10.11 | Notification templates and revisions |

Phases 10.5 (stories), 10.6 (media, R2), 10.8 (SEO) and 10.12 (reports) added no migrations. According to their documents, none of these migrations or seeds were run on the hosted database. That database is the production Supabase project, which older documents call "staging".

## 2026-09-21 — Phases 9 and 8

| Migration | Change |
|---|---|
| `0012_phase9_team_events_impact` | Impact slug and event link; event deadline and organiser |
| `0013_phase9_impact_event_parent` | Impact parent CHECK includes event |
| `0014_phase8_single_admin_role` | All roles collapsed into `SUPER_ADMIN` (data rewrite). The file was later edited after it had been applied. |
| `0015_phase8_volunteer_management` | Volunteer tables |
| `0016_phase8_volunteer_sequence_backfill` | `VOL-` sequence backfill |

Other changes recorded in the docs:
- Staff TOTP dropped (owner decision).
- Redis throttler storage added.
- `db:harden`, `db:create-admin` and the database-target guard added.
- E2E isolation set up (`sailent_e2e`, ports 3100/4100).
- `/refund-policy` removed.
- `jobKey()` fix for queue job IDs.

## 2026-09-20 — Phases 5, 6, 7

| Migration | Phase | Change |
|---|---|---|
| `0008_phase5_product_catalogue` | 5 | Products master; campaign products become a junction |
| `0009_phase6_receipts_and_one_time_only` | 6 | Receipts and sequences; recurring and subscriptions removed |
| `0010_phase7_donor_accounts` | 7 | Refunds removed; saved campaigns; donor notification flags |
| `0011_phase7_email_login` | 7 | Donor identity becomes the unique email (was phone) |

## 2026-09-19 — Phases 0–4

- Documents dated: phase-0 decisions, phase-1 foundation, phase-2 public website.

| Migration | Phase | Change |
|---|---|---|
| `0000_reflective_morg` | 3 | Initial schema |
| `0001_add_session_reauth` | 3 | Session re-authentication stamp |
| `0002_team_slug_unique` | 3 | Team slug unique |
| `0003_editorial_content_columns` | 3 | Editorial content columns |
| `0004_lock_down_data_api` | 3 | Supabase Data API lockdown and RLS |
| `0005_phase4_taxonomy` | 4 | Categories, slug history, FAQs, media, campaign gallery |
| `0006_phase4_normalise_campaign_content` | 4 | jsonb content moved to tables (data rewrite) |
| `0007_allow_draft_campaign_without_goal` | 4 | Drafts may omit a goal |

## Undated — local database drift (discovered 2026-10-06)

- **Unknown migration.** An unrecorded migration was applied to the local `sailent_dev` and `sailent_e2e` databases at some point after `0022`. It adds CHECK `donors_tax_id_encrypted`. Its file is not in the repository, and no encryption code exists. See `DEVELOPMENT_STATUS.md` §5.1.
- **Edited migration.** `0014` was edited after it had been applied.
