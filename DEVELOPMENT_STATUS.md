# CURRENT DEVELOPMENT STATUS

> This is the **CURRENT DEVELOPMENT CHECKPOINT**: where work stopped, what is unfinished and what to do next. It is a **dated snapshot**. Every count, list and test result below is labelled "as of" a date, and will go stale.
>
> The **PERMANENT PROJECT RULES** (how agents may work, what must never change, the production access policy) live in [`AGENTS.md`](AGENTS.md), not here.
>
> Update this file after every meaningful piece of work (`AGENTS.md` §12).

**Last updated:** 2026-12-21 for the marigold bar under the desktop footer's three headings (CHANGELOG; uncommitted; `AGENTS.md` §11 item 13). **IN PROGRESS, PAUSED BY THE OWNER:** removing the custom donation amount everywhere — only `packages/validation` is changed and rebuilt (`validateDonationComposition` refuses any custom amount; `donationAvailability` has a `no-items` state); the API, website, admin, other tests and docs are not done, so do not commit or deploy that package alone. **Earlier, 2026-12-20:** the newsletter band shorter on a phone — the form in one row with a round arrow button from 360px, the benefits in one row; 273px at 375–430px, from 386 that morning (CHANGELOG; uncommitted; `AGENTS.md` §11 item 45; web unit 1358/1358). **Earlier that day:** the home page's newsletter band 20% lower on a laptop (148px at 1440px, from 185; 8–14% on phones and tablets, where it is stacked), by spacing alone (CHANGELOG; uncommitted; `AGENTS.md` §11 item 45; web unit 1358/1358). **Earlier that day:** the desktop footer in the type and placement of the owner's reference — the headings 18px/600 as the phone footer's (no bar), the columns spread as the reference's, the contact rows level with the links, the address in one line (CHANGELOG; uncommitted; `AGENTS.md` §11 item 13; web unit 1358/1358). **Earlier that day:** the phone footer's address in one line, "Meena Bazar, Motihari, Bihar, India" — two balanced lines only below 360px (CHANGELOG; uncommitted; `AGENTS.md` §11 item 13; web unit 1355/1355). **Earlier that day:** the phone footer's Explore and Information headings set bold (600) over the marigold bar, as the Contact us card's title (CHANGELOG; uncommitted; `AGENTS.md` §11 item 13). **Earlier that day:** the phone footer's Contact us as a card, to the owner's reference — "Contact us" centred over a short marigold bar, the address, phone and email behind marigold marks; the desktop footer unchanged (CHANGELOG; uncommitted; `AGENTS.md` §11 item 13; web unit 1354/1354). Found the same day and recorded in §9: `pnpm format:check`, a CI step, fails on 22 committed JSON files, none from this work (row 72); the events journey fails because its seeded event's date has passed in `sailent_e2e` (row 73). End to end (`shell` + `journeys`, four projects): 241 passed, 28 skipped, 35 failed, every failure accounted for and none from this change (CHANGELOG). **Earlier, 2026-12-19:** the one-time code as six boxes on sign-in and sign-up — a brand wave while it is checked, a shake and red boxes on a refusal (CHANGELOG; uncommitted; `AGENTS.md` §11 item 27). **Earlier, 2026-12-08:** "More stories" in the site's section heading (CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** the blog article's header as the story page's — the photo first, the title centred under it, then the card; the fourth exception to `AGENTS.md` §11 item 63, leaving only the campaign page with its title first (CHANGELOG; uncommitted). **Earlier that day:** the event page's header as the story page's — the photo first, the name centred under it with the date, time and place, then a hairline; the third exception to `AGENTS.md` §11 item 63 (CHANGELOG; uncommitted). **Earlier that day:** the story's chapter titles semibold, as the programme page's (CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** no reading time on a story (CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** the story page's header as the programme page's — the photo first, the title centred under it with the facts, then a hairline; the second exception to `AGENTS.md` §11 item 63 (CHANGELOG; uncommitted). **Earlier, 2026-12-07:** the programme card's three titles a step bolder (CHANGELOG; uncommitted; `AGENTS.md` §11 item 38). **Earlier that day:** the programme page without its title above the photo — the About card's name is now the page's h1, an exception to `AGENTS.md` §11 item 63 (CHANGELOG; uncommitted; items 38 and 63). **Earlier that day:** the programme's name centred at the top of its About card (CHANGELOG; uncommitted; `AGENTS.md` §11 item 38). **Earlier that day:** the programme page without its "Explore campaigns" button (CHANGELOG; uncommitted; `AGENTS.md` §11 items 38 and 63). **Earlier that day:** the blog article on the site's own #F9F9FC background — its glow removed (CHANGELOG; uncommitted; `AGENTS.md` §11 item 32). **Earlier that day:** the blog article card 20% wider — 914px, 832px of text, the admin editor widened to match (CHANGELOG; uncommitted; `AGENTS.md` §11 item 32). **Earlier that day:** four blog posts rewritten in the owner's reference structure (local `sailent_dev` only; they exist in no file) and article headings set semibold (CHANGELOG; uncommitted; `AGENTS.md` §11 item 32). **Earlier that day:** the blog article's date as a capsule at the top of its card (CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** the blog article showing its date only — no author, no reading time (CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** no image captions on the public website — the blog article's photograph and a story's gallery (CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** the event card's Facebook and WhatsApp share icons drawn as the real logos (CHANGELOG; uncommitted). **Earlier that day:** the event form's terms and privacy links opening in the same window without an underline (CHANGELOG; uncommitted; `AGENTS.md` §11 item 31). **Earlier that day:** no "What it means" on stories — the story page's quote card, the admin box and the API's counting of it removed; `e2e/admin-stories.spec.ts` fixed for the Summary box removed on 2026-12-06 (CHANGELOG; uncommitted; `AGENTS.md` §11 item 62). **Earlier that day:** "Account active" kept inside its card on a phone (the signed-in box on the event registration form; CHANGELOG; uncommitted). **Earlier that day:** "Need help?" and "Share this event" in one row on a phone (the event side card; CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** a local data reset — in `sailent_dev` only, the event "Champaran Mahosutsav" (`champaran-mahosutsav`) had its one registration (a Razorpay test-mode payment) deleted and its registered count set to 0, to start its registrations again (owner: "remove all the regestration from this event Champaran Mahosutsav i want to start from the begging"); no code changed, production not touched. **Earlier that day:** the thank-you page without its "Share this campaign" button (CHANGELOG; uncommitted; `AGENTS.md` §11 item 15). **Earlier that day:** the donation thank-you page running across on a phone — the thanks under the tick and pill, the date beside the amount, the details in two columns; unchanged from 640px (CHANGELOG; uncommitted; `AGENTS.md` §11 item 15). **Earlier, 2026-12-06:** no cancelling one's own event registration — the button, the donor action and the API route removed (CHANGELOG; uncommitted; `AGENTS.md` §11 item 64). **Earlier that day:** the event page fixed — "About this event", a compact side card without the header's repeats, two-day events as a date range (CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** six campaign cards per page on a phone (eight from 768px; `MOBILE_PAGE_SIZE`; CHANGELOG; uncommitted; `AGENTS.md` §11 item 1). **Earlier that day:** detail-page photos inside the margins with rounded corners on a phone, as on a laptop (CHANGELOG; uncommitted; `AGENTS.md` §11 items 22 and 63). **Earlier that day:** programmes without a tagline — none on the page, the cards or in search, none in the seed (CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** every detail page (programme, story, event, blog) opening with the campaign page's header — title first, the photo across the page, the facts under it (`detail-header.tsx`; CHANGELOG; uncommitted; `AGENTS.md` §11 item 63). **Earlier that day:** stories without a summary too — no field in the admin, none on the website or in site search, publishable on the story itself (CHANGELOG; uncommitted; `AGENTS.md` §11 item 62). **Earlier that day:** events without a summary — no field in the admin, none on the website, publishable without one (CHANGELOG; uncommitted; `AGENTS.md` §11 item 62). **Earlier that day:** the campaign page without its programme badge (CHANGELOG; uncommitted; `AGENTS.md` §11 item 22). **Earlier that day:** the ink of all text set to #303030 on the website and in the admin (`--foreground`; dark mode unchanged; CHANGELOG; uncommitted; `AGENTS.md` §11 item 61). **Earlier that day:** section titles and the campaign title in #303030 (`--title-ink`; the foreground in dark mode; CHANGELOG; uncommitted; `AGENTS.md` §11 item 60). **Earlier that day:** the line under every section title at one smaller size, 14px below 1024px and 16px from it (`SECTION_LEAD_SIZE`; CHANGELOG; uncommitted; `AGENTS.md` §11 item 60). **Earlier that day:** the campaign title on a laptop to the owner's desktop reference (32px, 600, lines 1.1; CHANGELOG; uncommitted; `AGENTS.md` §11 item 60). **Earlier that day:** the section titles (18–28px) and the campaign title (21.5px on a 430px phone, 600) set to the owner's phone reference (CHANGELOG; uncommitted; `AGENTS.md` §11 item 60). **Earlier that day:** the campaign title sized to the phone's width so its lines run edge to edge (CHANGELOG; uncommitted; `AGENTS.md` §11 item 60). **Earlier that day:** the campaign title at semibold across the full width, without the marigold stroke (CHANGELOG; uncommitted; `AGENTS.md` §11 item 60). **Earlier that day:** the campaign page's facts in the corners on a phone (place left, people in need right; CHANGELOG; uncommitted). **Earlier that day:** section titles at semibold with the hero's marigold stroke under the last word, on every public page (`SectionTitle`; CHANGELOG; uncommitted; `AGENTS.md` §11 item 60). **Earlier that day:** the programme page's campaigns section without its line under the title (CHANGELOG; uncommitted). **Earlier that day:** meaningful copy on every programme page — the line under the title, About, The challenge and Our approach for the six programmes that still showed placeholders (seed + local `sailent_dev`/`sailent_e2e` updated directly; **production not touched**; the admin programme form has no tagline field; CHANGELOG; uncommitted). **Earlier that day:** the programme page without its list of places (CHANGELOG; uncommitted; `AGENTS.md` §11 item 38). **Earlier that day:** dropdowns that close properly on a touch screen — tapping an open menu's button closes it, and a tap outside no longer also taps what is underneath (`packages/ui` `select.tsx`; CHANGELOG; uncommitted). **Earlier, 2026-12-05:** smaller, aligned buttons in the interior heroes (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the interior heroes' headline always in two rows (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the interior heroes' words over 40% of the photo, and less text on a phone (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** smaller words and buttons in the interior heroes on a phone (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** a black shade on the left of every interior hero photo (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the interior heroes as one full photo with the words in white on it, no shade (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the interior heroes without a background, the words on the page (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the interior heroes' card on a lighter cream (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the interior heroes keeping the desktop view on a phone (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the heart doodles removed from the interior heroes (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the line under "Explore our programs" removed (CHANGELOG; uncommitted). **Earlier that day:** the interior hero rebuilt to the owner's reference banner — a warm card, a heavy headline, the photo fading in (CHANGELOG; uncommitted; `AGENTS.md` §11 items 54 and 59). **Earlier that day:** the interior hero with one photo and a one-sentence summary (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the interior hero redesigned as "Editorial split" (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59; it follows that day's raw photo band, never committed). **Earlier that day:** the banners without round photo frames, two photos per page (CHANGELOG; uncommitted; `AGENTS.md` §11 item 59). **Earlier that day:** the photo banner on every interior page, with Admin → Page banners (§2, "IN PROGRESS"; CHANGELOG; uncommitted; **migration `0046`, applied locally, NOT applied to production**; `AGENTS.md` §11 item 59). **Earlier that day:** the campaign photo edge to edge on a phone (CHANGELOG; uncommitted; `AGENTS.md` §11 item 22). **Earlier, 2026-12-04:** the phone menu rows set as the owner's reference (CHANGELOG; uncommitted; `AGENTS.md` §11 item 56). **Earlier that day:** titles and the phone menu in regular weight (CHANGELOG; uncommitted; `AGENTS.md` §11 items 54, 56). **Earlier that day:** the phone menu covering the screen with lighter links (CHANGELOG; uncommitted; `AGENTS.md` §11 item 56). **Earlier that day:** the phone menu in one view without "Contact us" (CHANGELOG; uncommitted; `AGENTS.md` §11 item 56). **Earlier that day:** the campaign title above the photo and headings at 500 across the app (CHANGELOG; uncommitted; `AGENTS.md` §11 items 22 and 54). **Earlier that day:** the products on the same `SectionPanel` and card style (CHANGELOG; uncommitted; `AGENTS.md` §11 item 22). **Earlier that day:** the FAQs on the same panel and cards as "Recent supporters" (`SectionPanel`; CHANGELOG; uncommitted; `AGENTS.md` §11 item 58). **Earlier that day:** the campaign section links across the whole width (CHANGELOG; uncommitted; `AGENTS.md` §11 item 22). **Earlier that day:** the product cards inside one parent panel (CHANGELOG; uncommitted; `AGENTS.md` §11 item 22). **Earlier that day:** the donors and percentage line set in ink (CHANGELOG; uncommitted; `AGENTS.md` §11 item 50). **Earlier that day:** "N% complete" moved to the bar's right end (CHANGELOG; uncommitted; `AGENTS.md` §11 item 50). **Earlier that day:** smaller supporter and FAQ capsules and the raised/goal line on one row (CHANGELOG; uncommitted; `AGENTS.md` §11 items 50, 57, 58). **Earlier that day:** the campaign FAQs in the owner's reference design (CHANGELOG; uncommitted; `AGENTS.md` §11 item 58). **Earlier that day:** "Recent supporters" in the owner's reference design and two 320px fixes (CHANGELOG; uncommitted; `AGENTS.md` §11 item 57). **Earlier that day:** the donation card placed before the products on a phone (CHANGELOG; uncommitted; `AGENTS.md` §11 item 22). **Earlier that day:** the campaign header's raised-vs-goal bar removed on phones (CHANGELOG; uncommitted; `AGENTS.md` §11 item 22). **Earlier that day:** "Choose how you want to help" hidden from view (screen readers keep it; CHANGELOG; uncommitted). **Earlier that day:** Poppins as the one typeface of the whole website, the admin included (CHANGELOG; uncommitted; `AGENTS.md` §11 items 10, 45 and 54). **Earlier that day:** the product cards in Poppins at the reference card's weights (CHANGELOG; uncommitted; `AGENTS.md` §11 item 54's one exception). **Earlier that day:** the sentence under "Choose how you want to help" removed (CHANGELOG; uncommitted). **Earlier that day:** the campaign header's facts in one row on a phone (CHANGELOG; uncommitted). **Earlier that day:** the phone checkout opening without the keyboard, and scrolling as one (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 30). **Earlier, 2026-12-03:** the phone Donate bar opening the checkout, now a bottom sheet on a phone (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 items 22 and 30). **Earlier that day:** the phone menu redesigned (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 56). **Earlier that day:** the hero's slides moving on their own again, with only the keyboard pause control (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 55). **Earlier that day:** the hero's play/pause button removed — slides moved by hand only, since reversed. **Earlier that day:** the hero as the ticked campaigns only — the static first slide and its two images removed, no label over the titles (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 items 39 and 55). **Earlier that day:** the hero as slides — several campaigns ticked on each campaign, with a slide order (§2, "IN PROGRESS"; uncommitted; **migrations `0043`–`0045`, applied locally, NOT applied to production**; `AGENTS.md` §11 item 55). **Earlier that day:** the hero's light card with the photograph framed — no violet, no fade (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 items 45 and 55). **Earlier that day:** the homepage hero chosen on the campaign itself, "Show in the homepage hero" (§2, "IN PROGRESS"; uncommitted; **migrations `0043` + `0044`, applied locally, NOT applied to production**; `AGENTS.md` §11 item 55). **Earlier that day:** the hero campaign chosen in Admin → Settings → Homepage (since replaced). **Earlier that day:** the home hero's campaign spotlight, switched in Admin → Settings → Homepage (§2, "IN PROGRESS"; uncommitted; **migration `0043`, applied locally, NOT applied to production**; `AGENTS.md` §11 item 55). **Earlier, 2026-12-02:** the home hero, "Cinematic blend" (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 55). **Earlier that day:** **`ui-chnages` merged into `main` and pushed** — a fast-forward from `d78266e` to `a4dfa27` (6 commits, the owner's own, including all the work below marked "uncommitted"; no merge commit), lint and typecheck 15/15 across the monorepo before the push; `main` = `origin/main` = `a4dfa27`; CI started by the push, its result not read here (no `gh` on this machine). Migration `0042` is in it and still **not applied to production**. The `ui-chnages` branch is kept locally. **Earlier that day:** the event pass's seal kept inside its box (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the typography pass, "Calm and confident" (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 54). **Earlier that day:** "We never see your card details." removed from under Pay (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 51). **Earlier that day:** the checkout summary rebuilt to the owner's reference card (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 51). **Earlier that day:** the checkout options as single rows (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the field focus halo (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 53). **Earlier that day:** the checkout close button's violet hover (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the thinner, smaller checkboxes (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the minimal checkboxes (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 52). **Earlier that day:** the checkout's icon row made small and minimal (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the checkout's row of icon tiles (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the checkout dialog's "Compact summary" (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 51). **Earlier that day:** the payment marks made colourful again (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the donation card's "Clean and focused" redesign (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 50). **Earlier that day:** the donation card's WhatsApp, Facebook and Instagram share buttons (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 49). **Earlier that day:** the checkout's violet consent links (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the removal of the Donation policy page (§2, "IN PROGRESS", "Donation policy page removed"; uncommitted; `AGENTS.md` §11 item 46). **Earlier, 2026-12-01:** the upload edge-case tests and four fixes (§2, "IN PROGRESS", "Upload edge cases tested"; uncommitted). **Earlier that day:** the admin upload notes and checks (§2, "IN PROGRESS", "Admin uploads say their formats"; uncommitted; `AGENTS.md` §11 item 48). **Earlier that day:** a performance check of the production build (§2, "IN PROGRESS", "Performance check"; no code changed). **Earlier that day:** the Stories page without the disc and leaf spray beside the featured story (§2, "IN PROGRESS"; uncommitted). **Earlier that day:** the hover fill on "View all campaigns", "View more campaigns" and the rails' pause control (§2, "IN PROGRESS"; uncommitted; `AGENTS.md` §11 item 47). **Earlier that day:** the hover fill turned to run left to right (§2, "IN PROGRESS", "The hover fill runs left to right"; uncommitted; `AGENTS.md` §11 item 47). **Earlier that day:** the hover fill on every unfilled bordered button (§2, "IN PROGRESS", "Every unfilled bordered button"; uncommitted; `AGENTS.md` §11 item 47). **Earlier that day:** the brand outline buttons' right-to-left hover fill (§2, "IN PROGRESS", "Brand outline buttons fill from the right"; uncommitted; `AGENTS.md` §11 item 47). **Earlier that day:** the admin dashboard no longer counting a campaign stopped at its goal as open (§2, "IN PROGRESS", "Admin dashboard"; uncommitted). **Earlier that day:** the fix that makes a campaign stopped at its goal say so, and the softened foreign-payment line (§2, "IN PROGRESS", "A campaign stopped at its goal now says so"; uncommitted). **Earlier that day:** the Donation policy's four statements rewritten to what the platform does (§2, "IN PROGRESS", "Donation policy: four statements rewritten"; uncommitted; `AGENTS.md` §11 item 46). **Earlier that day:** three corrections: the account line, the "Last updated" promise and the Donation policy's draft notice (§2, "IN PROGRESS", "Three corrections"; uncommitted; `AGENTS.md` §11 items 43, 44, 46). **Earlier that day:** the palette and type — violet leads, marigold highlights, orange Donate, Bricolage Grotesque headings (§2, "IN PROGRESS", "The palette and type"; uncommitted; `AGENTS.md` §11 item 45). **Earlier that day:** the terms of use, rewritten to the owner's structure in the privacy policy's design (§2, "IN PROGRESS", "Terms of use rewritten"; uncommitted; approved by the owner the same day; `AGENTS.md` §11 item 44). **Earlier that day:** the sign-in and sign-up welcome without the logo (§2, "IN PROGRESS", "no logo; a designed welcome"; uncommitted). **Earlier that day:** sign-in and sign-up fitting one screen, and the repair of the local organisation settings that the full API test run had overwritten (§2, "IN PROGRESS", "Sign-in and sign-up fit one screen"; uncommitted). **Earlier that day:** the sign-up form (name, email, phone, emailed code) and the logo on sign-in and sign-up (§2, "IN PROGRESS", "Sign-up form"; uncommitted; `AGENTS.md` §11 item 27). **Earlier that day:** the privacy policy, rewritten to the owner's structure (§2, "IN PROGRESS", "The privacy policy rewritten"; uncommitted; `AGENTS.md` §11 item 43; still a draft). **Earlier that day:** the removal of the FAQ page (§2, "IN PROGRESS", "No FAQ page"; uncommitted; `AGENTS.md` §11 item 42) and the contact page's links without underlines. **Earlier that day:** the contact form's phone number — **migration `0042`, applied locally, NOT applied to production** — with narrower cards and no FAQ line (§2, "IN PROGRESS", "Contact form asks for a phone number"; uncommitted; `AGENTS.md` §11 item 41; `DEPLOYMENT.md` §6b). **Earlier that day:** the contact page's stronger heading, shorter cards and lift (§2, "IN PROGRESS", "Contact page: a stronger heading, shorter cards, lifted"; uncommitted), on top of the owner's reference layout of the same day, which replaced that night's two-card variant. **Earlier:** 2026-11-30 for the contact page's redesign (§2, "IN PROGRESS", "The contact page redesigned"; uncommitted; `AGENTS.md` §11 item 41). **Earlier that day:** the About page without the PAN, 12A, 80G or CSR-1 numbers (§2, "IN PROGRESS", "About page: no PAN, 12A, 80G or CSR-1 numbers"; uncommitted; `AGENTS.md` §11 item 40), and before it no LinkedIn link anywhere on the site (§2, "IN PROGRESS", "No LinkedIn link anywhere on the site"; uncommitted; on the branch `ui-chnages`; `AGENTS.md` §11 item 13). **Earlier:** 2026-11-28 for the owner's decisions on the gate and the event pages (§2, "The owner's decisions"; uncommitted; `AGENTS.md` §11 items 33, 34, 36, 37), with the gate rate limit and the security items planned for approval. **Earlier that day:** the gate — correct numbers, screens that keep up, the rules under simultaneous actions and paid events that never keep money without a place (§2, "The gate"; uncommitted; migrations `0040`/`0041` **not applied to production**; `AGENTS.md` §11 items 34 and 35). **Earlier:** 2026-11-27 for the blog article page, "Quiet Essay" (§2, "The blog article page"; uncommitted; `AGENTS.md` §11 item 32), and the admin event form without "Programme (Category)"; saving keeps an event's stored programme (§2, "Admin event form: no "Programme (Category)""; uncommitted; §11 item 33). **Earlier that day:** the event registration form, whose "Confirm Registration" now stays disabled until the form is complete, with a "Still needed" line (§2, "Event registration: "Confirm Registration" waits for the form"; uncommitted; `AGENTS.md` §11 item 31). **Earlier that day:** the campaign cards without status or programme badges (§2, "Campaign cards: no status or programme badge"; uncommitted; `AGENTS.md` §11 item 2), the checkout as a dialog (§2, "The checkout as a dialog"; uncommitted; `AGENTS.md` §11 item 30), and for 80G claims — the PAN at checkout when the donor chooses, and after paying (§2, "80G claims"; uncommitted; migration `0039` **not applied to production**; `AGENTS.md` §11 item 29). **Earlier:** 2026-11-23 for the direct product delete in the admin — no reason, no password re-entry, confirmation dialog kept (§2, "Admin product delete"; uncommitted; `AGENTS.md` §11 item 28), and for donation receipts to the Indian NGO standard and migration `0038` (§2; uncommitted; **`0038` not applied to production**), the receipt page's PDF download (CHANGELOG 2026-11-23; uncommitted), the blank item names on the donor receipt page (§2, CHANGELOG 2026-11-23; uncommitted), the sign-in refusal messages (§2, "Sign-in: a refused code request is said"; uncommitted), the donor sign-in and sign-up redesign (§2, "Sign-in and sign-up: the two-step card"; uncommitted) and the removal of the homepage "Why give here" section (§2, "Homepage trust section removed"; uncommitted). **Earlier:** 2026-11-22 for the blog featured image upload section and the `CoverImagePicker` upload fix (§2, "Blog featured image"; uncommitted), the product image upload (§2, "Product image upload"; uncommitted), and before it the featured-image picker fix and the removal of the blog form's URL, tags and SEO fields (§2, "Featured-image picker"; uncommitted; HEAD `bd066a6`, which `git status -sb` shows level with `origin/main`). **Earlier:** the blog editor, Tiptap over Markdown (§2; since committed as `bd066a6`), and a finding: a protected admin action such as publishing answers "Confirm your password to continue" with no password field, and the only password prompt left is on Admin → Reports after a refused export (§5.0). **Earlier:** the editorial Team hero, the live-text heroes on About, Programs, Stories and Events, the /team redesign and the admin team form fix (`e732649`; local `main` is ahead of `origin/main` `7934b3d`, not pushed). **Earlier:** the removal of the volunteer programme and the Team header link (`eca6a0a`, not pushed). **Earlier:** 2026-11-21, the visual polish brief, Phase 5. **Earlier:** Phase 4 batches A–C. **Earlier:** the minimal assurance strip (uncommitted). **Earlier:** Phase 3 (`23ef449`) and Phase 2 (`3bcb8c2`), both local, not pushed; Phases 0–1. **Earlier:** the removal of four default campaign FAQs. **Earlier:** related FAQs on every campaign. **Before that:** the upgrade to Next.js 16 (§2, "Next.js 16"), which fixes the save stuck on "Saving…". Earlier the same day: the investigation of it. **Before that:** 2026-11-20 for Phase 5 of the UI feedback system (§2, "UI feedback system — Phases 1–5 done"); earlier the same day, Phase 4. **Before that:** 2026-11-19 for the security audit (§2, "Security audit"). **Before that:** 2026-11-18 for the event pass and gate fixes and the move to Resend for email (§2, "Email through Resend" and "Event passes and gate check-in fixes"); the header table below was not re-audited and is still as of 2026-10-21. **Previously:** 2026-10-21 (the four unpushed commits and the uncommitted work rewritten into twelve local feature commits, then reviewed before push and corrected in place; not pushed). **Nothing is deployed.** Source: a read-only audit of the repository and the local databases, validation runs on 2026-10-21 (§2), and the git history.

| | |
|---|---|
| **Overall status** | Feature-rich build, **deployment-ready but not deployed to any hosting.** Phases 0–14 are implemented; Phase 14 added container images, Cloud Run templates and the operations runbooks. |
| **Current phase** | **Phase 14 — Infrastructure & Production Operations** (§1, item 14), fourth phase of the 2026-10-07 roadmap (Phases 11–15). Implemented, validated and **committed locally** as `feat(infra): complete production operations readiness`; **not pushed**. Phase 13 (`84e77ad`) and everything before it is committed and pushed. |
| **Current feature** | Phase 14: Dockerfiles (API, worker, web), Cloud Run templates and a build-only Cloud Build file, a web build that needs no API, `PORT`/pool configuration, non-disclosing health endpoints, scrubbed error tracking, structured logs, media URL validation, dependency overrides, and the release/secrets/monitoring/backup/rollback runbooks (`DEPLOYMENT.md` §8, §11–§21). Phase 13 (previous): campaign/programme covers, Campaign Gallery and progress-update admin; live admin dashboard; settings consumed by the public site and receipts; staff invitations and password reset; document deletion; `story.archive`; EXIF/GPS stripping; working notification retry and four new email processors; contact inbox; double-opt-in newsletter; database-backed FAQ and search; monthly-giving remnants removed. Migration `0023` (local only). **Staff TOTP/2FA is not required (owner decision).** |
| **Branch / HEAD** (as of 2026-10-21) | `origin/main` is `5b63b32` ("mix login screen about page, program page"; Phase 14 and everything before it are pushed). Local `main` is **12 commits ahead, not pushed**: on 2026-10-21 the four unpushed commits (`9b2305a`, `6e7fa25`, `1bdb355`, `518a3c2`) and the uncommitted work were rewritten into one commit per feature (`CHANGELOG.md`, 2026-10-21). Run `git log --oneline origin/main..main` for the list; HEAD is the documentation commit. Backups of the old state: `refs/backup/2026-10-21/pre-rewrite-main` and `refs/backup/2026-10-21/working-tree`. Development happens directly on `main` (`AGENTS.md` §9). Left untouched: the stash `safety-backup-before-revert-20261016-143338`, a detached worktree at `5b63b32` under `~/.local/share/kilo/worktree-pool/`, a `refs/codex/…` checkpoint ref, and the unused local branch `feat/featured-campaigns-and-deadlines` (`dd64d41`, already in `main`). |
| **Working tree** (as of 2026-10-21) | Deliberately **not committed** (see `CHANGELOG.md`, 2026-10-21): the photography re-applied on 2026-10-17 (under `apps/web/public/images/`: 27 modified and 23 deleted images, and 63 untracked ones — 53 from that work and 10 that nothing uses; plus `lib/content/source.ts`, `lib/media/public-asset.ts`, `lib/content/campaigns.ts`, and the image paths in `components/dashboard/donations-table.tsx` and `dashboard/saved/page.tsx`); the seed's two explicit story cover lines (`packages/database/src/seed/index.ts`); the components nothing renders (`components/events/more-events-strip.tsx`; `components/dashboard/dashboard-mobile-header.tsx`, `dashboard-mobile-nav.tsx`, `dashboard-mobile-context.tsx`); `components/home/spotlight-section.tsx` and its test (taken out of the commits for their invented press names); the third-party `.agents/skills/` files and `.pyc` files. These wait for owner decisions (§7); do not commit or delete them without one. Locally ignored via `.git/info/exclude` (never committed): the brag-slim skill install and its `brag-output/` (2026-10-07). Run `git status` for the live state. |
| **Production database** | The **production Supabase project** exists (owner confirmed, 2026-10-06). Its schema and data state were **not inspected** and are **unknown**. Agents must not access it (`AGENTS.md` §8). |
| **Application hosting** | **None deployed.** Prepared for Google Cloud Run (Phase 14): Dockerfiles, service templates and runbooks exist; no Google Cloud project, secret, image, DNS record or deployment exists. The images have **not been built** (Docker is not installed on the development machine). |
| **Local databases** | `sailent_dev` has `0000`–`0025` applied (`0023` on 2026-10-07, `0024` by another session, `0025` on 2026-10-16); `sailent_e2e` gets them from `db:prepare-e2e`. Both also carry **one migration that is not in the repository** (§5.1). **Production has not had `0024` or `0025`** (owner to apply; see §8). |
| **CI** | **Not passing as of the last observed run.** Run #4 (at `166b70c`): the `quality` job passed lint, typecheck, migrate and seed, then failed at tests (`EnvValidationError`: Turborepo strict env mode stripped `DATABASE_URL`/`REDIS_URL`); the `security` job failed at `pnpm audit` (30 vulnerabilities: 2 low, 13 moderate, 15 high), so gitleaks was skipped. `7fe6c25` (pushed) adds `passThroughEnv` for the test task; **its GitHub Actions run has not been observed**. The audit failure is **unresolved** (dependency upgrades not approved yet), so the `security` job is expected to keep failing (§5.4). Do not describe CI as passing until a passing run has been observed. The owner has **deferred CI work** for now (2026-10-06). |

---

## 1. LAST DEVELOPMENT CHECKPOINT — 2026-10-06

### Commits on 2026-10-06

| Commit | Content | Pushed? |
|---|---|---|
| `dd64d41` | feat(campaigns): admin-controlled featured campaigns and optional end-date deadlines (items 1–3 below; 27 files) | ✅ yes |
| `d7f42e3` | added md files: the documentation in item 4 | ✅ yes |
| `0e94632` | ci: target local database in CI migrations and seed (item 5; `.github/workflows/ci.yml` only) | ✅ yes |
| `166b70c` | docs: update project context and development checkpoint | ✅ yes |
| `7fe6c25` | ci: pass test database and redis env through turbo (item 6; `turbo.json` only) | ✅ yes |
| `ed69d41` | feat(campaigns): campaign public experience cleanup (item 7) | ✅ yes |
| `2fc5aa9` | fix(donations): count distinct donors accurately (item 8) | ✅ yes |
| `f9816be` | fix(programs): count open campaigns accurately (item 9) | ✅ yes |
| `e87864b` | fix(payments): make razorpay webhooks retry-safe (item 10) | ✅ yes |
| `5170ce0` | feat(payments): complete payment production readiness — Phase 11 (item 11), with its documentation | ✅ yes (pushed by the owner) |
| `3941ee7` | feat(auth): complete account and security hardening — Phase 12 (item 12) | ✅ yes (pushed by the owner) |
| `84e77ad` | feat(admin): complete cms and communications workflows — Phase 13 (item 13), with its documentation | ✅ yes (pushed by the owner) |
| `feat(infra): complete production operations readiness` | Phase 14 (item 14), with its documentation | ❌ **committed locally, not pushed** |

Also on 2026-10-06, local `main` (`8dae087`, `d569fcf`, `ae1520b`) was pushed to `origin/main` with a fast-forward push; until then `origin/main` held only `2ba2b43`.

### Completed on 2026-10-06

**1. Admin-controlled featured campaigns**
- **Admin form** (`apps/web/src/components/admin/campaign-form.tsx`): a "Feature on the homepage" checkbox and a "Featured order" number field. The server action `featuredFields()` (`apps/web/src/lib/admin/actions.ts`) sends `isFeatured`/`featuredOrder`; unticking clears the order.
- **Admin list** (`apps/web/src/app/admin/(workspace)/campaigns/page.tsx`): shows a "Featured · N" badge. The admin list API now also returns `featuredOrder` (`apps/api/src/modules/catalog/campaigns.service.ts`).
- **Live-data ordering is decided by the API.** `GET /api/v1/campaigns?sort=featured` (`apps/api/src/modules/content/content.service.ts`) orders by `is_featured DESC`, then `featured_order ASC` (NULLs last), `end_date ASC` (NULLs last), `created_at`, `id`.
- **Homepage band data.** `getFeaturedCampaigns()` (`apps/web/src/lib/content/campaigns.ts`) requests `status=active&sort=featured&limit=24` and keeps the API's order. It filters with `acceptsDonationsNow()`, which drops paused campaigns and campaigns past their end date, then caps the list at 12 (`FEATURED_BAND_SIZE`).
  - **Edge case:** if more than 12 of the 24 fetched campaigns are closed, the band shows fewer than 12.
- **Fixture fallback only.** `apps/web/src/lib/featured-campaigns.ts` `orderFeaturedFirst()` orders the **fixture data** when the API is unavailable and mock data is enabled. It does **not** control live-data ordering.
- **Band component.** `components/home/featured-campaigns.tsx` renders whatever list it receives (`VISIBLE_CARDS = FEATURED_BAND_SIZE`). It does not call `acceptsDonationsNow()` itself; each card does (below).
- **"Browse by cause" grid** keeps its own list. Since item 7 it asks for `status: 'open'` (campaigns taking donations today) instead of `'active'`.

**2. Ongoing-by-default campaigns with an optional deadline**
- **Shared rules** (`packages/validation/src/domain/lifecycle.ts`):
  - `hasEnded(endDate)`: the end date is the last giving day; donations close at 23:59:59.999 IST.
  - `donationAvailability(status, endDate)`: returns state `'ended'` for an active campaign past its date.
  - `acceptsDonations(status, endDate)`: false in that case.
- **Checkout** (`apps/api/src/modules/donations/donations.service.ts`) refuses with `hasEnded(campaign.endDate)`. The campaign detail API sends the deadline-aware `donation` state.
- **List rows.** `toCampaign` (`apps/web/src/lib/content/campaigns.ts`) derives `donation` with `donationAvailability(row.status, row.endDate)` when the API does not send it.
- **Where `acceptsDonationsNow()` is used** (`apps/web/src/components/campaigns/campaign-status.ts`). It returns true when `status === 'active'` and `donation.state === 'open'`. It is called in exactly three places:
  - `campaign-card.tsx`: `isOpen` decides Donate Now vs View Campaign.
  - `campaign-status-card.tsx`: `isOpen` decided between the donate panel and the closed reason — **deleted on 2026-10-16**: every campaign page now renders the donation builder (§2, "Campaign page: one design for every campaign").
  - `getFeaturedCampaigns()`: the filter above.
- **Donation builder.** `components/donations/donation-builder.tsx` does **not** use the helper. It has its own equivalent check: `isPaused = status === 'paused'` and `isClosed = status === 'completed' || status === 'archived' || donation?.state === 'ended'`. Either flag disables the controls.
- **Status badge.** `campaignState(status, donationState)` shows **Closed** for an active campaign whose donation state is `'ended'`.
- **Campaign header** (`components/campaigns/campaign-hero.tsx`):
  - the "Campaign period" row is **removed**;
  - with an end date it shows "Ends DD Mon YYYY" with "N days left" or "Last day to give", or "Closed DD Mon YYYY" / "Donations closed" once the date has passed;
  - with no end date it shows nothing.
- **Admin hints:** the start and end date hints in the admin form were rewritten.
- **Seed:** every seeded campaign now has `endDate: null`.
- **Local data change (2026-10-06):** `UPDATE campaigns SET end_date = NULL` was run on **local** `sailent_dev`, 9 rows, owner-approved. It was not a schema change and did not touch production.

**3. Tests**
- New: `apps/web/e2e/admin-featured.spec.ts`; `apps/web/src/lib/__tests__/featured-campaigns.test.ts`.
- New helper: `apps/web/e2e/settle-animations.ts`, used by the axe helpers in `journeys.spec.ts` and `shell.spec.ts` (fixes a WebKit timing flake).
- Additions to `campaign-status.test.ts`, `packages/validation/src/__tests__/domain.test.ts` and `apps/api/test/public-api.spec.ts`.

**4. Documentation (2026-10-06):** the root context files (`AGENTS.md`, `CLAUDE.md`, `PROJECT.md`, `ARCHITECTURE.md`, `SECURITY.md`, this file, `PHASES.md`, `DATABASE.md`, `DEPLOYMENT.md`, `CHANGELOG.md`), created by a read-only audit, revised the same day, and committed as `d7f42e3`. A later update (this revision) records the main-only git workflow and the CI fix.

**5. CI fix (2026-10-06, `0e94632`):** `.github/workflows/ci.yml` now passes `--target=local` to `pnpm db:migrate` and `pnpm db:seed`. Before the fix, both commands were refused by the database target guard before connecting, so every CI run stopped at "Apply migrations". This was reproduced locally with CI's environment and was not a database-safety failure: CI never reached a database. With the flag, the guard also verifies that `DATABASE_URL` is a localhost database (CI's is `localhost:5432/sailent_test`). Checks run: Prettier and a YAML parse (`js-yaml`); the migrate and seed commands were **not** run against any database.

**6. Turborepo test env (2026-10-06, `7fe6c25`):** the `test` task in `turbo.json` gains `passThroughEnv` for `DATABASE_URL`, `REDIS_URL`, `TEST_DATABASE_URL`, `TEST_REDIS_URL` and `ALLOW_REMOTE_TEST_DB`. CI run #4 had failed at tests because strict env mode stripped them. Pushed; **its CI run has not been observed**.

**7. Campaign public experience cleanup (2026-10-06, UNCOMMITTED)**
- **Open/closed availability.**
  - The public API `GET /api/v1/campaigns` accepts two new `status` values: `open` (active, with no end date or one not yet passed) and `closed` (paused, or active but past its end date). `active` (the default: active + paused), `paused`, `completed` and `all` are unchanged. No schema change.
  - The SQL filter uses the new `deadlineCutoff(now)` in `packages/validation/src/domain/lifecycle.ts` (start of today, IST), which agrees exactly with `hasEnded()`: `hasEnded(d, now) ⇔ d < deadlineCutoff(now)`.
  - Listing (`components/campaigns/listing-query.ts` `API_STATUS`): **Active → `open`**, **Closed → `closed`**; Completed and All unchanged.
  - Homepage "Browse by cause" grid: `getCampaigns({ status: 'open', … })`. The fixture fallback filters with `acceptsDonationsNow()`.
- **"Other Ways to Support" restored** on the campaign page (the `showCustomAmountSection={false}` override is removed). The typed amount and the card's presets share one value. "One-Time Donation" in the card now jumps to and focuses that field.
- **Mobile donation card** (`components/donations/donation-builder.tsx`): the fixed bottom bar ("Review"/"Hide" sheet) is **removed**. Below `lg` the full donation card (progress, presets, total, Donate, assurances) sits **in the page**, after "Other Ways to Support" and before About, and scrolls with it. The desktop sticky rail is unchanged. The radio labels in the card may wrap below 360px (a 2px overflow at 320px otherwise).
- **Duplication cleanup** (owner decisions):
  - donation card goal, "Our Goal" and "Your Impact" figures are kept;
  - "What Will Your Support Provide?" is a short summary with a link back to the items, not the product list again (`campaign-about.tsx`);
  - "The Difference Your Support Can Make" (`campaign-impact.tsx`; **removed from the page on 2026-10-16 at the owner's request**, see §2) showed reported `impactNotes` (up to four) minus any note that repeats the people-reached count (`repeatsPeopleReached()`), no "Campaign target" tile and no people-reached tile, plus "What one gift does" lines from product prices.
- **Campaign Gallery kept** unchanged (`AGENTS.md` §11).
- **Stories** (`campaigns/[slug]/page.tsx`, `stories-strip.tsx`): a campaign shows **only its own stories**, matched by `campaignId` (API list rows carry no `campaignSlug`, so the old match never found them) or `campaignSlug` (fixtures). A campaign with none borrows stories (its programme's first) and the strip says so: a different lead and a "From another campaign" label. `Story` gains an optional `campaignId`.
- **Responsive / accessibility:**
  - section nav: edge fades show when more links are off-screen, and the current link is scrolled into the row;
  - header wordmark wraps below `sm` instead of truncating to "Sailent Foundati…";
  - the fixed mobile bar no longer covers content or focus.
- **JSON-LD escaping:** `jsonLd()` (`apps/web/src/lib/seo/structured-data.ts`, used by every JSON-LD script) escapes `<`, `>`, `&`, U+2028 and U+2029 as JSON unicode escapes.
- **Tests:** E2E `campaign.spec.ts`, `donations.spec.ts`, `journeys.spec.ts` updated to the new layout (no sheet to open; assertions kept, mobile branches now run the full card checks); new E2E tests for the custom-amount panel and the in-page mobile card. New unit tests: `campaign-impact.test.ts`, `jsonLd` in `seo.test.ts`, `deadlineCutoff` in `domain.test.ts`, listing mapping in `listing-query.test.ts`. New API tests in `public-api.spec.ts` for `open`/`closed`.

**8. Accurate donor count (2026-10-06, `2fc5aa9`, pushed)**
- **Rule:** "Donors" means distinct donors. Identity is `donations.donor_id` (one donor row per email, `donors_email_lower_unique`).
- **Campaign counter** (`apps/api/src/modules/donations/donation-capture.service.ts`): capture adds 1 to `donor_count` only when no other successful donation to that campaign has the same `donor_id`. A repeat gift (anonymous or not, same email in any case or spacing) adds to `amount_raised` only. The same donor on another campaign counts there. The existing campaign-row `FOR UPDATE` lock and the `status <> 'successful'` capture gate are unchanged; the lock plus READ COMMITTED makes the check safe when two captures race. A NULL `donor_id` counts as one donor.
- **Public impact total** (`apps/api/src/modules/content/content.service.ts` `getImpact()`): `totals.donorCount` = distinct `donor_id` over successful donations (plus NULL-donor donations), not `SUM(campaigns.donor_count)`. Same field name and response shape. The web does not render this field.
- **Not changed:** schema, migrations, seed (synthetic `donor_count` baselines kept), web UI, `donors.donation_count`/`total_donated`.
- **No recount was run.** Existing counters (including any production values) keep their old meaning until a human runs the recount runbook in `DATABASE.md` §12. Never run it on the demo databases.
- **Tests:** `apps/api/test/donations.spec.ts` gains a "donor count" block (repeat donor +0 with money added; different donor +1; same email differently written +0; same donor on another campaign +1 there; anonymous repeat +0; two racing captures by one new donor +1; `/impact` unchanged after a repeat gift). The webhook/browser race test now uses its own donor so "+1 once" still tests what it meant. The teardown now restores `amount_raised` and `donor_count` on the campaigns it spends (it already restored `provided_quantity`), so runs no longer leak counter increments into `sailent_dev`. `public-api.spec.ts` checks `/impact` equals the distinct count. Against the old capture code, 4 of the new tests fail (checked 2026-10-06).
- **Pre-existing dev drift left alone:** `sailent_dev` `school-kits-jharkhand` reads 397 donors against a seed value of 320, from earlier test runs that never restored counters. Not reconciled (owner rule); a local re-seed would reset it.

**9. Programme campaign counts (2026-10-06, `f9816be`, pushed)**
- **Problem:** the public `GET /programs` and `GET /programs/:slug` returned `programs.campaign_count`, a rollup nothing writes, so every programme card read "Ongoing program" instead of "N active campaigns".
- **API** (`apps/api/src/modules/content/content.service.ts`): a private `openCampaignCount()` correlated subquery (aliased raw SQL, as in `categories.service.ts`) counts campaigns with `program_id = programs.id`, not deleted, `status = 'active'`, and no end date or one `>= deadlineCutoff()` — the `status=open` rule. Used by `listPrograms` and `getProgramBySlug` (which now selects every column with the live count in place of the stale one). Field name `campaignCount` and the response shapes are unchanged. The admin programme count (all non-deleted campaigns) is unchanged. The `campaign_count` column stays in the schema, unused by public reads (`DATABASE.md` §2).
- **Fixture fallback** (`apps/web/src/lib/content/programs.ts`): programme fixtures no longer carry hand-typed counts (they disagreed with the fixture campaigns); `countOpenCampaigns()` (`apps/web/src/lib/open-campaigns.ts`) derives them from the campaign fixtures with the same rule (`hasEnded`).
- **Tests:** `public-api.spec.ts` "programme campaign counts" — a test programme with open-ongoing, open-with-deadline, expired, paused, completed, draft and deleted campaigns counts **2** on the list and the detail; every published programme's count equals the same rule in SQL. All three fail against the old query (checked 2026-10-06). Web unit test `open-campaigns.test.ts`. E2E: the programmes journey asserts the Education card reads "1 active campaign".

**10. Razorpay webhook hardening — payment audit C1 + L1 (2026-10-07, `e87864b`, pushed)**

From the read-only payment audit of 2026-10-07. Only C1 (a transient webhook failure could lose a captured payment) and L1 (a bad signature answered 200) are fixed here.
- **Retryable events** (`apps/api/src/modules/donations/payment-verification.service.ts`, `claim()`): the insert into `payment_webhooks` and its unique `provider_event_id` are unchanged. On a conflict, the stored status decides:
  - **terminal** — `processed`, `ignored`, `needs_review` — a duplicate, answered 200, nothing runs;
  - **`pending`** (processing never finished, e.g. a crash) or **`failed`** — the redelivery processes the same row again.
- **Transient failures return 503** (`razorpay-webhook.controller.ts`): any processing error other than an amount mismatch (Razorpay re-fetch failure, database error) marks the row `failed` (best effort; if that write fails the row stays `pending`) and the controller answers **503**, so Razorpay redelivers. A transient failure is never recorded as `processed` or `ignored`. Previously it was `failed` + **200**, and Razorpay stopped delivering.
- **Amount mismatch → `needs_review`** (terminal, 200): no redelivery can change what was charged. Detected with `AmountMismatchException` (a `ConflictException` subclass), so the browser's verify-payment answer is unchanged (409, same message). Previously `failed` + 200.
- **Invalid signature → 401** (was 200 `{status:'rejected'}`); nothing is stored.
- **Exactly-once capture is unchanged:** every capture still passes the `status <> 'successful'` gate inside the capture transaction, so a redelivery can never add a second capture, receipt, payment record, campaign amount or donor count. Signature checks, the Razorpay re-fetch, the amount check and the order-ownership check are unchanged.
- **Tests** (`apps/api/test/donations.spec.ts`, "webhook redelivery", 6 new; the forged-webhook test now expects 401 and no stored row): transient re-fetch failure → 503 and `failed`; its redelivery → processed, captured once, then duplicates; browser capture between attempts → nothing added; a crash before the work (row `pending`) → captured on redelivery; a crash after the capture committed → nothing added; amount mismatch → `needs_review`. All 7 fail against the previous code (checked 2026-10-07). The fake Razorpay gained `__failNextFetches(n)`.
- **Limits:** no lease column, so a `pending` row from a crash looks like one still in progress and two simultaneous deliveries may both run (capture stays exactly-once; a repeated `payment.failed` can add an extra history row). Recovery relies on Razorpay redelivering (a limited window, about 24 hours); after that, a `pending`/`failed` row needs reconciliation (H1) or a manual replay tool, neither of which exists.
- **Still open from the payment audit (not started):** H1 reconciliation and pending expiry; H2 checkout failure/retry handling (double-payment risk); H3 throttling keyed on the real client IP; M1 receipt financial year in IST; M2 production live-key guard; M3 international payments (FCRA); M4 admin payment-exceptions view; M6 guest checkout overwriting donor details; L2–L5. See §5.5.

**11. Phase 11 — Payment & Donation Production Readiness (2026-10-07, `5170ce0`, pushed)**

The payment-audit findings H1, H2, H3, M1, M2, M4, L2, L3 and L4 (idempotency), plus the `Permissions-Policy` check. No schema change, no migration.
- **Reconciliation and pending expiry (H1).** `PaymentReconciliationService` (`apps/api/src/modules/donations/payment-reconciliation.service.ts`), run by `POST /api/v1/internal/payments/reconcile` (`internal-payments.controller.ts`, authenticated only by `INTERNAL_API_SECRET`; 503 when unset). The worker schedules it (`apps/worker/src/processors/payment-reconciliation.processor.ts`; `payments` queue, repeatable `payments.reconcile`, default every 10 min).
  - Candidates: `pending`/`processing` donations older than 15 min (up to 30 days), and `failed` ones with an order from the last 72 h; oldest first, 100 per run.
  - A captured payment on the order (`RazorpayClient.fetchOrderPayments`) → `PaymentVerificationService.captureVerifiedPayment` → the same order/currency/amount checks and the same exactly-once capture as browser and webhook.
  - Nothing captured, `pending`, past **24 h** → `DonationCaptureService.markCancelled` (conditional on `pending`/`processing`; payment row and `payment_transactions` follow). Not if an `authorized` payment exists; not if a captured payment mismatches (both stay pending and show in the exceptions view). No order → cancelled after 24 h. `failed` is never cancelled.
  - Idempotent and race-safe with the webhook and the browser; a late payment on a `cancelled` donation still captures.
- **Checkout retry and duplicates (H2, L4).** `razorpay-checkout.ts` no longer settles on `payment.failed` (Razorpay's window allows a retry on the same order); it settles on payment or close (reporting the last failure). `checkout-attempt.ts` + `donation-checkout.tsx`: the same basket reopens the same donation and order. `POST /donations` accepts `Idempotency-Key` (`DonationIdempotencyService`, Redis 30 min; same key+body → same donation while unpaid incl. failed; different body → 422; in progress → 409; paid/cancelled → 409; Redis down → no idempotency).
- **Per-client rate limits (H3).** `ClientThrottlerGuard` keys on the address in `x-sailent-client-ip`, believed only with `INTERNAL_API_SECRET` in `x-sailent-internal-auth` (`common/security/internal-request.ts`), else `req.ip`. The BFF and the staff-login, OTP and volunteer-apply server actions add the headers (`apps/web/src/lib/api/forwarding.ts`, `client-ip.ts`) and the BFF strips browser-supplied copies. The web server derives the address only from `CLIENT_IP_HEADER` (+ `TRUSTED_PROXY_HOPS`) — unset means site-wide limits, as before. Limits unchanged.
- **Hardening.** IST financial year (`receipts.service.ts`, M1); production rejects non-`rzp_live_` keys and requires `INTERNAL_API_SECRET` (API) and `API_INTERNAL_URL` + `INTERNAL_API_SECRET` (worker) (`packages/config/src/env.ts`, M2); order and currency checked on the fetched payment before capture (L2, L3; mismatches are `PaymentMismatchException` → `needs_review` from the webhook).
- **Admin payment exceptions (M4).** `GET /api/v1/admin/payments/exceptions` (`payment.read`; GET only) and `/admin/payments` (Finance menu): failed, unfinished (pending > 15 min) and needs-review webhooks with payment/order ids and the linked donation; donations pending > 1 h (overdue past 24 h); cancelled in the last 7 days. No raw payload, no donor details, no write action.
- **Razorpay Checkout compatibility.** `Permissions-Policy` `payment=()` → `payment=(self "https://api.razorpay.com" "https://checkout.razorpay.com")` (`apps/web/src/lib/security/permissions-policy.ts`). Not verified on a real device (no Razorpay keys) — part of the sandbox trial.
- **Also updated:** `.env.example` (variable names only), the admin reconciliation page copy, `SECURITY.md`, `DATABASE.md` §6, `DEPLOYMENT.md` §6/§6a/§7.
- **Not changed:** exactly-once capture, signatures, amount checks, distinct donor counts, campaign status/deadline/stop-at-goal checks, out-of-band refund flagging, schema.

**12. Phase 12 — Accounts, Authentication & Security Hardening (2026-10-07, `3941ee7`, pushed)**

**Owner decisions for this phase:**
- Staff authenticate with email and password.
- **Staff TOTP/2FA is NOT required.** No enrolment, no TOTP at login, no mandatory staff 2FA was built. The dormant `TOTP_REQUIRED_ROLES` set (retired roles only) is unchanged and has no effect.

No schema change, no migration, no seed change, no CI change, no payment behaviour change.

**A. Account flows.**
- **Volunteer sign-in.** `AuthService.signInRecipient()` sends a code to an address held by a donor **or** a volunteer whose status is not rejected/archived. The first sign-in opens the general (`donors`) account, which `/me/volunteering` links by email. An unknown address still gets the same answer and no mail.
- **Email normalisation.** One `normaliseEmail()` (NFC, trim, lower case) in `packages/validation`, used by staff login, donor OTP, the email change, guest checkout, volunteer apply and lookup, `/me/volunteering`, staff invites and admin donor corrections. Staff login matches `lower(btrim(users.email))`.
- **Verified email change.** `PATCH /me` refuses `email` (422, strict schema). `POST /me/email/change` sends a six-digit code to the NEW address (`otp_codes` purpose `email_change`, identifier `email_change:<donor id>:<email>`; 10 min, 5 attempts, 3 per 15 min). `POST /me/email/verify` applies it; a clash is reported (409) only after the code proves ownership. The worker's `donor.login_code` processor has an email-change variant. The web profile shows the address read-only, with a request-then-confirm form.
- **Guest checkout** (`donations.service.ts` `upsertDonor`) attaches a donation to an existing donor **without** changing the donor's name or phone, and answers the same whether or not an account exists.
- **Volunteer self-service** stays limited to its allowed fields; tests now assert that status, hours, volunteer id, email and the reviewer fields are refused (422).

**B. JWT and sessions.**
- `TokenService` signs with `algorithm: 'HS256'` and verifies with `algorithms: ['HS256']` (`ACCESS_TOKEN_ALGORITHM`).
- Refresh rotation claims the old token with `UPDATE … WHERE revoked_at IS NULL RETURNING` inside the transaction that creates the new session. The loser of a race is treated as reuse: the family is revoked and `auth.refresh_reuse_detected` audited.
- Logout revokes the session, and the access token stops working at once (the session row is checked on every request).

**C. Authentication audit events** (`audit_logs`, via `AuditService`):
- staff: `auth.staff.login_succeeded`, `login_failed` (reason), `locked`, `reauth_succeeded` / `reauth_failed`;
- donor: `auth.donor.otp_verified` / `otp_failed` / `account_created`;
- sessions: `auth.logout`, `auth.refresh_reuse_detected`;
- email change: `donor.email_change_requested` / `_verified` / `_failed`.

No password, code, token or PAN is written. An address with no account is recorded as a 16-character hash.

**D. PAN protection.**
- `FieldEncryptionService` (`apps/api/src/common/security/`, global `SecurityModule`): AES-256-GCM, random IV, the column name as associated data, stored as `enc:v1:<iv>:<ct>:<tag>`.
- `FIELD_ENCRYPTION_KEY` is required in production; without it, saving a PAN returns 503 (never plaintext). Legacy plaintext is read and encrypted on the next write.
- `/me` returns `taxIdNumberMasked` + `hasTaxId` only; staff with `donor.read_sensitive` see it decrypted.

**E. Headers.**
- **CSP:** `apps/web/src/lib/security/content-security-policy.ts`, Razorpay Checkout allowed, `'unsafe-inline'` scripts kept (documented trade-off).
- **HSTS:** 2 years, subdomains, when started with `APP_ENV=production`.

**F. CSRF.** The BFF refuses (403) a write whose `Origin` is not this site, `NEXT_PUBLIC_APP_URL` or `TRUSTED_ORIGINS`, or that has no `Origin` and no `Sec-Fetch-Site: same-origin` (`apps/web/src/lib/security/origin-check.ts`). Webhook and worker calls go to the API directly and are unaffected.

**G. Client IPs.** `requestClientIp()` (`common/security/internal-request.ts`) replaces the 18 controller helpers that trusted `X-Forwarded-For`. It uses the Phase 11 trusted header only with `INTERNAL_API_SECRET`, and otherwise the connecting address.

**H. Fail-closed environment.**
- **API:** requires a valid `FIELD_ENCRYPTION_KEY` in production.
- **Worker:** requires an https `APP_PUBLIC_URL` in production.
- **Web:** validates `webEnvSchema` at startup (`apps/web/src/instrumentation.ts`). Production refuses mock data, a missing `INTERNAL_API_SECRET` or `CLIENT_IP_HEADER`, a non-https app URL, and DEMO organisation data. Mock fixtures are never used when `APP_ENV=production` (`lib/runtime-flags.ts`).

**Tests:**
- `apps/api/test/account-security.spec.ts` (22);
- `token.service.spec.ts`, `field-encryption.service.spec.ts`;
- config guards in `app.config.spec.ts`;
- `normaliseEmail`;
- web `origin-check`, `content-security-policy`, `runtime-flags`;
- E2E: the CSP and BFF cross-site tests in `shell.spec.ts`, and the email-change test in `dashboard.spec.ts`.

**Not in scope:** staff invite and password reset (Phase 13); SEO (Phase 15). **Campaign Gallery: untouched.**

**Human-only follow-ups:**
- generate and store `FIELD_ENCRYPTION_KEY`;
- re-encrypt existing production PANs;
- configure the production web environment.

All in `DEPLOYMENT.md` §6b.

**13. Phase 13 — Admin, CMS & Communications Completeness (2026-10-07, `84e77ad`, pushed)**

**Owner decisions for this phase (2026-10-07):**
- Contact messages are **stored**, shown in an admin inbox and emailed to the organisation.
- The newsletter is **double opt-in** (a new table), recording consent only — nothing sends newsletters.
- **Settings drive the public site** (organisation contact and social rows added).
- New permissions are inserted **by migration with their `SUPER_ADMIN` grant** (no reference reseed).
- Standing decisions kept: SUPER_ADMIN only; staff email/password with **no TOTP/2FA**; Campaign Gallery kept, no standalone gallery page; no refunds or recurring giving; SEO deferred to Phase 15; Google Cloud Run is the intended host (Phase 14).

**Migration `0023_phase13_cms_communications.sql`** (hand-written, additive, applied **locally only**): `contact_messages`, `newsletter_subscribers` (RLS on), empty `organization_contact` / `organization_social` settings rows, and six permissions granted to `SUPER_ADMIN`. Journal `when` 1790102369677 — the first choice collided with the unknown local row (§5.1).

**A. Campaign and programme media.**
- Cover image (campaign and programme): picked from the media library (`CoverImagePanel`); the API accepts only the URL of a public library image (`catalog/cover-image.ts`).
- Campaign Gallery admin (`GalleryPanel`): add by `mediaId` (the raw-storage-key form is gone), remove, move up/down (`PUT …/gallery/order`), public/private. The public gallery on the campaign page is unchanged and shows public items in this order.
- Progress updates admin (`CampaignUpdatesPanel`): draft, publish, unpublish, archive (`{ status }` on the publish route). Published updates appear under `/impact` (they were deliberately taken off the campaign page earlier; unchanged).
- `next.config.ts` allows the media host from `MEDIA_PUBLIC_BASE_URL` (web, build time).

**B. Dashboard.** `GET /admin/dashboard` (`modules/dashboard`): live counts per section, each only with its read permission; recent donations without donor names unless `donation.read_pii`; recent staff activity without audit values. `/admin` replaces the placeholder.

**C. Settings.** `organization_contact`, `organization_social` and extended `registration_details`; `GET /settings/public` (only public keys AND `is_public` rows). Consumed by the footer, `/contact`, `/about`, root JSON-LD, the years-of-service figure (`lib/content/organisation.ts`) and receipts (registration number snapshot). DEMO values fill gaps only while mock data is on; the startup guard on `demo-org.ts` moved to the loader. `donation_minimum_paise` and `fcra_enabled` are still not consumed (Phase 11 behaviour kept).

**D. Staff invitations and password reset** (`auth/staff-account.service.ts`): single-use 32-byte tokens (SHA-256 in `otp_codes`), link fragment, 7-day invitation / 1-hour reset, older tokens burned, reset revokes every session, identical answers for unknown addresses, 3 resets per account per hour, audited. Web: `/admin/accept-invite`, `/admin/forgot-password`, `/admin/reset-password` (open in the middleware), "Forgot your password?" on login, "Send a new invitation" on the staff page.

**E. Documents.** `DELETE /admin/documents/:id` (`document.delete`, sensitive, reason); object first, then row; 404 for an unreadable document. Admin delete control with confirmation.

**F. Stories.** `story.archive` required to archive and to restore; UI follows.

**G. EXIF/GPS.** `storage/strip-metadata.ts` on media and image-document uploads (JPEG/PNG/WebP, byte-level, orientation kept). Earlier uploads unchanged (human, `DEPLOYMENT.md` §6c).

**H. Notifications / worker.** Retry enqueues to `email` (was the unconsumed `notifications` queue); `contact.received` retryable; token-bearing jobs never retried. New processors `contact.received`, `newsletter.confirm`, `staff.invite`, `staff.password_reset` (`processors/communications.processor.ts`): state re-read, send log by id only, retry only `unreachable`, contact messages never emailed twice. The worker no longer logs recipient addresses.

**I. Contact and newsletter.** `POST /contact`, `POST /newsletter/subscribe|confirm|unsubscribe` (rate-limited, honeypot, shared schemas); admin `/admin/messages` (new/handled/archived) and `/admin/newsletter` (read-only). Public pages `/newsletter/confirm` and `/newsletter/unsubscribe` act only on a click.

**J. FAQ / testimonials / search.** General FAQs in the database (`modules/faqs`, `/admin/faqs`, `faq.read`/`faq.manage`); `/faq` reads `GET /faqs` (published only); demo seed has 8 published + 1 draft. `GET /search` over published content only; `/search` is a GET form rendered on the server. Testimonials stay static fixtures (no table; documented boundary).

**K. One-time giving.** Deleted the dead "Once / Monthly" widget and its presets; corrected the "Monthly Donor" testimonial and the monthly-giving FAQ fixture (and the waitlist answer); regression test `one-time-giving.test.ts`.

**L. Admin UX.** Every new screen loads through the API (which enforces permissions), shows loading/empty/error states, confirms destructive actions (document delete, gallery remove, FAQ delete), and exposes no secrets or payment details.

**Tests:** `apps/api/test/cms-communications.spec.ts` (44), `strip-metadata.spec.ts` (7), worker `communications.processor.spec.ts` (12), validation `communications.test.ts` (11), web `organisation`, `middleware`, `one-time-giving` tests, E2E `admin-cms.spec.ts`. Two existing tests updated for the new contract (documents: delete now exists but needs re-authentication; settings: six keys) and `database.spec.ts` lists the two new tables.

**Human-only follow-ups:** apply `0023` in production; enter the organisation details; set `MEDIA_PUBLIC_BASE_URL` at web build; optionally strip metadata from pre-Phase-13 images (`DEPLOYMENT.md` §6c).

**14. Phase 14 — Infrastructure & Production Operations (2026-10-07, committed locally as `feat(infra): complete production operations readiness`, NOT pushed; NOTHING DEPLOYED)**

Owner decisions: Google Cloud Run; Supabase production; web, API and worker as separate services; production database, secrets, migrations, seeds, deployment, DNS/TLS and Razorpay configuration are human-only; SEO and the legal audit are Phase 15. Unchanged: Campaign Gallery, SUPER_ADMIN only, no staff 2FA, no recurring giving.

**A. Architecture.** Three Cloud Run services in `asia-south1` (web and API public, worker internal with one always-on instance), Supabase, Memorystore over a private VPC, R2, Brevo, optional Sentry — `DEPLOYMENT.md` §8, `ARCHITECTURE.md` §1, §10.

**B. Containers.** `apps/{api,worker,web}/Dockerfile` (Node 22 slim, pnpm 9.15.4, `pnpm deploy --prod` / Next standalone, `USER node`, `PORT=8080`, exec-form `CMD`, no `.env`, no migration or seed) and `.dockerignore`. The web image starts through `apps/web/start-standalone.cjs`, which runs the environment check first (Next's standalone server validates lazily). Runtime trees measured locally: API 117 MB, worker 47 MB, web 127 MB (plus the Node base). **Docker is not installed here, so `docker build` has never run**; the runtime layouts were exercised directly (§2).

**C. Build independence.** Removed the six slug `generateStaticParams`; `loadContent` and `getOrganisation` call `connection()` only while `next build` runs (`requestTimeOnly()`, `lib/content/source.ts`). `pnpm check:web-build-isolation` builds with production settings against a stand-in API and requires zero requests. Before: the production build failed at `/impact/[slug]` without an API. `turbo.json` `build.env` gains the three public build variables.

**D. Cloud Run.** `infrastructure/cloud-run/{api,worker,web}.service.yaml` (placeholders only, Secret Manager references, per-service service accounts, probes) and `cloudbuild.yaml` (build and push; no deploy step).

**E. Worker.** Listens on `PORT` (or `WORKER_PORT`) on all interfaces; `/health` and `/ready` (Redis + database, 503, no error text); exhausted jobs and unhandled errors are logged and reported; uncaught exceptions exit 1 after flushing; shutdown flushes reports. Duplicate protection and retries unchanged (deterministic job ids, state re-read, 3 attempts with backoff).

**F–G. Redis and media.** Memorystore guidance (`noeviction`, private IP, AUTH + TLS) in `DEPLOYMENT.md` §14. `R2_PUBLIC_BASE_URL` (API) and `MEDIA_PUBLIC_BASE_URL` (web) validated in production; the web makes one exact remote pattern (`lib/security/media-remote-patterns.ts`).

**H. Health.** API readiness: database down → 503 `unavailable`; Redis/queues down → 200 `degraded`; no error text; 2 s timeouts, 5 s cache. Web `/api/health` is `force-dynamic` and `no-store`.

**I. Monitoring.** `packages/config/src/observability.ts` (scrubber, `severity` mapping) and `error-reporter.ts` (Sentry envelope API, no SDK, rate-limited, never throws). Wired into the API (5xx, bootstrap), worker and web (`onRequestError`). Pino `severity` outside development. **Security fix:** the API no longer logs the `x-sailent-internal-auth` and `idempotency-key` headers.

**J. GA4.** Not wired: there is no consent mechanism. The privacy policy said consent-based analytics were in use until 2026-12-01; it now says there are none (§9 #25, closed).

**K. Scheduled jobs.** Audited: reconciliation is the only schedule; no new jobs needed (`DEPLOYMENT.md` §18).

**L. CI.** Unchanged (not required). The build step no longer needs an API; the audit step still fails on drizzle-orm (§5.4).

**M. Dependencies.** `pnpm.overrides` (multer, body-parser 1.x, qs, lodash, js-yaml under @nestjs/swagger, sharp, postcss under next, source-map-js): `pnpm audit --prod` 30 → 4 (`SECURITY.md` §2).

**N–S. Runbooks.** Backups/restore (§19), rollback (§20), environment checklist (§15), secrets (§16), database connections and pool formula (§14, `DATABASE.md` §13), sizing (§14) — all human-executed, none performed.

**Configuration:** `PORT` (API and worker), `DATABASE_POOL_MAX`, `SENTRY_DSN`/`SENTRY_ENVIRONMENT`/`SENTRY_RELEASE` (all three services; `SENTRY_TRACES_SAMPLE_RATE` removed), `NEXT_OUTPUT` and `MEDIA_PUBLIC_BASE_URL` at web build. The API's database pool is now closed on shutdown.

**Tests:** config `observability.test.ts` + `error-reporter.test.ts` (41), API health spec (9) and filter spec (+2) and `app.config.spec.ts` Phase 14 block, worker `health.spec.ts` (6), web `media-remote-patterns.test.ts` (9), `health/route.test.ts` (2), `runtime-flags.test.ts` additions, `scripts/check-deploy-config.test.mjs` (45).

**Human-only follow-ups:** everything in `DEPLOYMENT.md` §11–§17 and §19 — Google Cloud project, Artifact Registry, Secret Manager and service accounts, VPC and Memorystore, the first image build, deploying in order, DNS/TLS, the Razorpay webhook URL, uptime checks and alerts, Supabase backups/PITR and a restore drill, an offline copy of `FIELD_ENCRYPTION_KEY`.

### What was being worked on

Phase 14 (item 14) is implemented, validated (§2) and committed locally as one commit, `feat(infra): complete production operations readiness`. It is **not pushed**; pushing needs the owner's approval. Nothing was deployed and production was not touched. CI is deferred by the owner.

### Reverted by the owner on 2026-10-06 (do not redo unless asked)

The homepage visual refinement (one font family, a new type scale, a 1320px container, 8px buttons, a hero redesign). The repository is back to the `ae1520b` design:
- fonts: DM Sans, Plus Jakarta Sans and Caveat;
- `--container-page` 90rem;
- pill buttons;
- a full-bleed hero photograph.

### Must not change

See **`AGENTS.md` §11**, the permanent list of owner-approved designs and decisions.

---

## 2. LAST VALIDATION — snapshot as of 2026-10-07 (local only)

**Phase 14 (item 14), 2026-10-07:**

| Command | Result |
|---|---|
| `pnpm prettier --check .` | ✅ every project file; the only warnings are 6 files under `brag-output/` (a locally excluded tool install, never committed) |
| `pnpm typecheck`, `pnpm lint` | ✅ 13/13 tasks each |
| `pnpm --filter @sailent/api test` (full, final tree) | ✅ **925 passed, 0 failed**, 9 skipped |
| `@sailent/web` / `@sailent/config` / `@sailent/worker` / `@sailent/validation` / `@sailent/database` | ✅ 177 / 41 / 26 / 292 / 180 passed |
| `pnpm check:deploy` (Dockerfiles, `.dockerignore`, Cloud Run templates, Cloud Build) | ✅ 45/45 |
| `pnpm check:web-build-isolation` (production settings, stand-in API) | ✅ build exit 0, **0 requests** to the API, standalone output produced. Before Phase 14 the same build failed at `/impact/[slug]` after 3 requests. Static routes now: `/icon.svg`, `/robots.txt`, `/sitemap-pages.xml`; everything else renders per request |
| `pnpm build --force` (isolated copy) | ✅ 8/8 tasks |
| **Docker / `docker build` / Cloud Build** | ❌ **Not run: Docker and `gcloud` are not installed on this machine.** No image has been built. Substitutes below |
| Runtime dry runs (the images' runtime layouts, run directly) | **API** (`pnpm deploy --prod` tree, `PORT`): `/health` 200, `/health/ready` 200 and 503 `unavailable` (no error text) with the database down, SIGTERM exits; refuses `APP_ENV=production` with missing secrets (names only). A full production boot was not attempted: it would connect to the production database host. **Worker:** `/health` 200, `/ready` 200 / 503, `severity` in logs, no secret in logs, reconciliation scheduled only when configured, clean shutdown. **Web** (standalone + `start-standalone.cjs`, production settings, final code): `/api/health` 200 `no-store`; `/`, `/campaigns`, `/faq`, `/admin/login`, `/sitemap.xml` 200; unknown route 404; HSTS present; SIGTERM stops it; **exit 1** without `INTERNAL_API_SECRET` |
| Runtime tree sizes | API 117 MB, worker 47 MB, web 127 MB (before the Node base image) |
| `pnpm audit --prod` | 4 (1 high drizzle-orm, 3 moderate) — was 30 (15 high). Full audit incl. dev tooling: 27 (`SECURITY.md` §2) |
| Playwright, **full suite** × 4 projects (792 tests, isolated copy, `--workers=2`), first run | 596 passed, 4 failed, 192 skipped. **Found a Phase 14 regression:** `admin-blog` "creates a draft … then archives it" timed out — `connection()` at request time stalled renders after a server action under the harness's `NODE_ENV=development`. Fixed (`requestTimeOnly()`); the test then passed 2/2 alone and in the next full run |
| Playwright, full suite, after the fix | 596 passed, 4 failed, 192 skipped: the 2 **pre-existing WebKit failures**; `admin-auth` sign-in (below); `shell` accessibility on mobile-xs (44 `color-contrast` nodes on `/`), which **passed on rerun** (desktop and mobile-xs). Another session ran its own E2E suite on the same ports and `sailent_e2e` database during part of this work, so some runs overlapped |
| `admin-auth.spec.ts` "a super admin signs in … in one step" | ❌ **intermittent, also at `84e77ad`** in the same environment (HEAD: passed 1 of 3). Phase 14 tree: 0 of 6; with `/admin/login` static again: 1 of 3. The server finishes the action response in ~0.4 s; the browser does not apply the streamed redirect (it does when the same response is delivered whole). **Not resolved** (§5.5) |
| Mutation checks (23, all caught; files restored byte-identical) | Web production mock-data guard; web missing-secret guard; R2 URL validation; media URL credentials; media https in production; scrubber body, JWT and key-redaction rules; reporter scrubbing; API readiness leak and 503; worker 503; API 5xx reporting; web health no-store; Dockerfile non-root, baked secret and migrations; `.dockerignore` excluding `.env`; Cloud Run secret literal; worker ingress; worker CPU throttling; web start wrapper; **build-only `connection()`** (made a no-op: the isolation check saw 2 API requests and failed) |

**Phase 13 (item 13), 2026-10-07:**

| Command | Result |
|---|---|
| `pnpm prettier --check .`, `pnpm typecheck`, `pnpm lint` | ✅ pass (13/13 tasks each) |
| `pnpm --filter @sailent/api test` (full) | ✅ **910 passed, 0 failed**, 9 skipped (rerun). The first full run had 3 failures, all in tests written or changed here: a receipt test that picked a donation already holding a receipt, a dashboard count raced by other suites, and `database.spec.ts`'s table list (47 → 49); fixed, then all green. `cms-communications.spec.ts` 44/44 including the EXIF upload test. |
| `pnpm --filter @sailent/web test` / `@sailent/validation` / `@sailent/worker` / `@sailent/database` | ✅ 162 / 292 / 20 / 180 passed (before the EXIF upload test was added to the API suite) |
| `pnpm build --force` (isolated copy) | ✅ 8/8 tasks |
| Playwright, **full suite** × 4 projects (792 tests, isolated copy, `--workers=2`) | 594 passed, 6 failed, 192 skipped. 4 failures were locators in the new `admin-cms.spec.ts` (Next's route announcer is also `role=alert`; a click on a slow edit page) — fixed. The other 2 are the **pre-existing WebKit failures** (below). |
| Playwright rerun: `admin-cms`, `dashboard`, `admin-documents`, `admin-stories`, `admin-staff`, `shell` × 4 projects | ✅ 225 passed, 67 skipped, 0 failed |
| Mutation checks (18, all caught; files restored byte-identical) | Each protection removed in turn made its test fail: `contact.read` and `campaign_gallery.manage` guards; staff token single use, expiry and purpose; document-delete re-authentication; `story.archive`; FAQ published filter; search status filter; retry queue; EXIF stripping; cover-from-library; newsletter non-enumeration; worker retry on `unreachable`; worker no-double-send; the one-time-giving guard; demo data never without mock data; middleware open paths exact. (Removing the single-use check is not caught by the INVITATION test alone — acceptance also requires `status = invited` — so it was checked with the reset test.) |

**Phase 12 (item 12), 2026-10-07:**

| Command | Result |
|---|---|
| `pnpm prettier --check .`, `pnpm typecheck`, `pnpm lint` | ✅ pass (13/13 tasks each) |
| `pnpm --filter @sailent/api test` (full) | ✅ **861 passed, 0 failed**, 9 skipped (second run). The 4 `me.spec.ts` drift failures are gone (PAN is now stored `enc:v1:`, §5.1). The first run had 1 intermittent `public-api.spec.ts` failure ("matches the open-campaign rule for every programme", a whole-database comparison raced by other suites); it passed on the rerun. Includes `account-security.spec.ts` 22/22. |
| `pnpm --filter @sailent/web test` / `@sailent/validation` / `@sailent/database` / `@sailent/worker` | ✅ 146 / 281 / 180 / 8 passed |
| `pnpm build --force` (isolated copy) | ✅ 8/8 tasks |
| Playwright, **full suite** × 4 projects (744 tests, isolated copy, `--workers=2`) | 546 passed, 6 failed, 168 skipped, 24 not run. 4 failures were one too-broad locator in the new email-change test (fixed); the 24 not run were the later tests in that serial block. The other 2 are the **pre-existing WebKit failures** (below). |
| Playwright `dashboard.spec.ts` × 4 projects, after the locator fix | ✅ 92 passed |
| Mutation checks | Each of these reverts made tests fail: no `algorithms` pin (HS384/HS512 accepted); no `revoked_at IS NULL` in the refresh claim (race test); `X-Forwarded-For` trusted again in the auth controller (spoof test); PAN written in plaintext (encryption test); origin check bypassed (3 failures); the volunteer schema made `.passthrough()` (5 failures). |

**Phase 11 (item 11), 2026-10-07:**

| Command | Result |
|---|---|
| `pnpm prettier --check .`, `pnpm typecheck`, `pnpm lint` | ✅ pass (13/13 tasks each) |
| `pnpm --filter @sailent/api test` (full) | ❌ 819 passed, **4 failed**, 9 skipped — only the 4 `me.spec.ts` drift failures (§5.1). Includes `donations.spec.ts` 60/60 and `rate-limit.spec.ts` 10/10. |
| API unit (config guards, client IP, IST financial year) | ✅ included above; the IST tests also pass under `TZ=UTC` |
| `pnpm --filter @sailent/worker test` | ✅ 8 passed |
| `pnpm --filter @sailent/web test` / `@sailent/validation` / `@sailent/database` | ✅ 128 / 280 / 180 passed |
| `pnpm build --force` (isolated copy) | ✅ 8/8 tasks |
| Playwright campaign, donations, journeys, shell, admin-reports × 4 projects (isolated copy, `--workers=2`) | 391 passed, **1 failed**, 56 skipped. The failure is the pre-existing WebKit "featured campaigns rail › keyboard users can still pause it" (below). |
| Mutation checks | The previous throttler guard fails both per-client tests; the previous checkout wrapper fails "payment after a failed attempt"; the previous financial-year code fails 5 boundary cases under `TZ=UTC`. |

**Webhook hardening C1 + L1 (item 10), 2026-10-07:**

| Command | Result |
|---|---|
| `pnpm prettier --check .`, `pnpm typecheck`, `pnpm lint` | ✅ pass (13/13 tasks each) |
| API `donations.spec.ts` + `public-api.spec.ts` + donations module unit tests | ✅ 103 passed |
| `pnpm --filter @sailent/api test` (full) | ❌ 773 passed, **4 failed**, 9 skipped — the 4 `me.spec.ts` drift failures (§5.1) |

**Programme campaign counts (item 9), 2026-10-06:**

| Command | Result |
|---|---|
| `pnpm prettier --check .`, `pnpm typecheck`, `pnpm lint` | ✅ pass (13/13 tasks each) |
| API `public-api.spec.ts` + `catalog.spec.ts` | ✅ 99 passed |
| `pnpm --filter @sailent/web test` / `@sailent/validation test` | ✅ 114 / 280 passed |
| `pnpm --filter @sailent/api test` (full, 3 runs) | 766–767 passed, 9 skipped. Always the 4 `me.spec.ts` drift failures (§5.1). Once each, an intermittent failure in `rbac.spec.ts` ("ignores an unknown sort field") and `blog.spec.ts` ("stamps publishedAt once"); both pass alone and in the other runs (§5.5). |
| Playwright `journeys.spec.ts -g programs` × 4 projects (isolated copy) | ✅ 8 passed |

**Donor-count change (item 8), 2026-10-06:**

| Command | Result |
|---|---|
| `pnpm prettier --check .` | ✅ pass |
| `pnpm typecheck` | ✅ pass (13/13 tasks) |
| `pnpm lint` | ✅ pass (13/13 tasks) |
| API `test/donations.spec.ts` + `test/public-api.spec.ts` | ✅ 66 passed (26 + 40) |
| `pnpm --filter @sailent/api test` (full) | ❌ 764 passed, **4 failed**, 9 skipped — the same 4 `me.spec.ts` failures from local database drift (§5.1) |
| `pnpm --filter @sailent/web test` / `@sailent/validation test` | ✅ 110 / 280 passed (unchanged code) |
| Playwright | not run (API-only change; no web change) |

**Campaign cleanup (item 7, now `ed69d41`):**

| Command | Result (as of 2026-10-06) |
|---|---|
| `pnpm prettier --check .` | ✅ pass |
| `pnpm typecheck` | ✅ pass (13/13 tasks) |
| `pnpm lint` | ✅ pass (13/13 tasks) |
| `pnpm --filter @sailent/web test` | ✅ 110 passed |
| `pnpm --filter @sailent/validation test` | ✅ 280 passed |
| `pnpm --filter @sailent/worker test` | not re-run (5 passed earlier on 2026-10-06; untouched) |
| API specs `public-api`, `catalog`, `donations` | ✅ 115 passed |
| `pnpm --filter @sailent/api test` (full) | ❌ 757 passed, **4 failed**, 9 skipped. All 4 are in `test/me.spec.ts` and are caused by local database drift (§5.1). |
| `pnpm build --force` (isolated copy) | ✅ pass |
| Playwright: campaign, donations, journeys, admin-featured, shell × 4 projects (isolated copy, `--workers=2`) | 366 passed, **2 failed**, 32 skipped. One was the WebKit rail failure below; the other was a new 2px overflow at 320px, fixed afterwards. |
| Playwright re-run after the fix: campaign, donations, journeys × 4 projects | 302 passed, **2 failed** (both the pre-existing WebKit failures below), 28 skipped. `admin-featured` and `shell` were not re-run after the one-class fix. |

These are **local** results. **CI is not passing** as of the last observed run (header table).

**The two Playwright failures** are on the `tablet` project only (WebKit), and both **also fail at commit `ae1520b`**, so they predate this work:
- `journeys.spec.ts` › "featured campaigns rail › keyboard users can still pause it"
- `journeys.spec.ts` › "campaign listing › searches through the API…"

The likely cause is WebKit keyboard behaviour; this was **not investigated**.

**The full Playwright suite** (712 tests) last ran on 2026-10-06, before the featured and deadline work: 551 passed, 158 skipped, 3 failed. Two were the WebKit failures above; the third was an axe flake that `settle-animations.ts` has since fixed.

### UI feedback system — Phases 1–5 done — 2026-11-20 (local, uncommitted)

- **Where it stands:** all five phases done and **committed with the owner's approval on 2026-11-20** ("Phase 6"), as five local commits on `main` after `23b08da`: `7968ede` (kit), `44e58ee` (plumbing and loading screens), `ad80dd2` (payment flow), `c2f1493` (screens), `573fa01` (docs). Each was rehearsed first in an isolated copy and typechecks and passes the unit tests on its own. **Not pushed**; pushing needs the owner's separate approval (`AGENTS.md` §9). Details of each phase are in `CHANGELOG.md` (2026-11-19 and 2026-11-20).
- **Phase 5 (quality), 2026-11-20:**
  - **Grep proof** (`apps/web/src` and `packages/ui/src`, tests excluded): browser dialogs (`alert(`, `confirm(`, `prompt(`): none. `Loader2`/`animate-spin`: only inside `Spinner` itself and the toast's loading icon (which honours reduced motion). Save-result success banners: none left; the one `variant="success"` alert is the donor's "Your email address has been changed", a confirmation at the end of a two-step flow, which the rules keep. No other toast library.
  - **Fixed by the pass:** the kit dialog's and `LoadingState`'s own spinners; the root loading screen (a spinner, now a skeleton); the team page's "created" banner (now a toast on arrival); 44 px tap areas (`touch-target`) on the toast, banner and donation-card controls; loading buttons holding their width exactly; the admin error page printing raw errors; raw `err.message` under uploads (`errorText`); "successfully"/"!" wording in five places.
  - **Accessibility and layout** (axe 4.13, WCAG 2.0–2.2 A/AA; dev server and the isolated copy): the states page, an ended and an open campaign, the 404 page, the admin list empty, an admin save toast, the editor's leave dialog and the donor profile toast, at 360, 768 and 1280: **no findings from this work**, no sideways scroll, CLS 0. The findings that remain were there before: white on the brand orange in all its shades (base, hover, mid-transition; owner decision, §5.6), and in the admin the avatar initials and the page-header count pill at 4.45–4.46:1 (dark orange on its pale tint, from the admin redesign). Keyboard: Tab shows a focus ring, Esc closes a focused toast, dialogs are Radix. Reduced motion: spinners stop, skeletons do not pulse.
  - **Bundle:** First Load JS against HEAD, largest increase +5 kB gzipped (campaign, donation, donate and two admin editors); shared 103 kB, unchanged. Skeletons appear after 300 ms.
  - **Tests:** web ✅ 525/525, validation ✅ 317/317 (PAN `taxIdSchema`, amount `money`/`validateDonationComposition`, `emailSchema`), `pnpm typecheck` ✅ and `pnpm lint` ✅ (15/15 each), Prettier ✅ on every changed file. The brief's list is covered: error mapper (`error-messages.test.ts`, now with `errorText`), `useAsyncAction`, Toast, ConfirmDialog and Button loading (`feedback-kit.test.tsx`, `confirmation-dialog.test.tsx`), and the payment flow end to end (`payment-outcomes.spec.ts`).
  - **End-to-end (isolated copy, Chrome; desktop, mobile, 320px):** ten specs, 205 passed, 64 skipped, 6 did not run, 37 failed. 10 were a throwaway check of the new states (never in the repository) failing on its own harness; fixed and re-run, every functional check passes (the three donor saves pass run one at a time, see below). The other 27 are the failures recorded below for Phase 4, plus `shell.spec.ts` on all three projects: its public and admin axe checks (the orange, and the admin avatar and count pill above) and "Staff sign-in" (the admin login heading was renamed in `5912f05`); none from this work.
  - **Investigated 2026-11-21 (owner's choice): a save left on "Saving…" for good.** It is not about two saves of one donor: one save, made while the server is busy with other pages, sometimes never finishes in the browser. Details in the next section.
- **Phase 4 (2026-11-20), in short:** admin saves answer with a named toast, not "Saved." (`FormStatus success`), and Save buttons show the loading state; donor profile, preferences, photo, team and donor-correction saves are toasts too; admin pages have a loading skeleton; the top progress bar and a maintenance banner (`NEXT_PUBLIC_MAINTENANCE_MESSAGE`) are mounted site-wide; one spinner everywhere; a campaign not taking donations shows `CampaignClosedCard` instead of the donation card, and the 80G tile reads "Tax relief (80G)" (owner, items 1 and 2; `AGENTS.md` §11 item 20); "Goal reached" banner; Share confirms with a pill; admin list empties tell "no match" (with Clear filters) from "nothing yet"; the four long editors warn before unsaved edits are lost; deleting a contact message or a campaign update asks first.
- **Tests (2026-11-20):** web ✅ 521/521; typecheck, lint and Prettier ✅ on every changed file (the 8 committed admin files with Prettier issues are untouched). The `docs/ui-feedback.md` §9 greps find nothing (no browser dialogs, no `Loader2`, no `animate-spin` in `apps/web/src`).
- **End-to-end (2026-11-20, isolated copy, Chrome):** ten specs on the desktop, tablet, mobile and 320px projects (360 tests): 178 passed, 55 skipped, 82 failed, 45 did not run (serial suites stop after a failure). `donations.spec.ts` › "a completed campaign offers no way to pay" **passes again** on all three; the donation card still fits a 1280×800 window whole; `payment-outcomes.spec.ts` passes. Of the failures, the **tablet** project (iPad, WebKit) cannot run on this machine (Playwright's WebKit is not installed), and **the other 20 fail identically at HEAD** (re-run against HEAD in the copy on 2026-11-20, same errors and the same axe counts), so none comes from this work:
  - the admin pages' new titles and buttons ("Blog Articles"/"Write Article", the stories and reports pages, the campaign editor's "Campaign Gallery" heading, the login page's "Forgot your password?" link) against the old wording in `admin-blog`, `admin-stories`, `admin-reports` and `admin-cms` specs (§9 row 38);
  - `campaign.spec.ts`: three tests expect "Other Ways to Support" beside the products, but the page shows that panel only for campaigns **without** products (§9 row 37); axe finds 3 colour-contrast nodes on the campaign page;
  - `dashboard.spec.ts`: the sign-in page has 2 colour-contrast nodes, and its "Sign Up" link no longer reaches `/sign-up`.
  - **Final run after the last change** (the closed campaign's amount field and "Donate" link removed): `donations`, `campaign` and `payment-outcomes` specs on desktop, mobile and 320px: 75 passed, 3 skipped, 12 failed, the 12 being the four `campaign.spec.ts` tests above on each project (axe: 3 nodes on desktop, as at HEAD; 2 on the phone projects, which were not re-run at HEAD).
- **Not changed in Phase 4 or 5, and why:** the public campaign list and the donor dashboard already had designed empty and error states (and status pills); no **"PAN missing" banner**, because the donor profile has no PAN field to fill in (the action accepts one; the form never shows it); the **reports export** stays a plain download link (it must follow the password re-confirmation redirect), so no loading toast; the kit's `size="sm"` button is 36 px tall wherever it is used (Phase 5 gave the new patterns' small buttons a 44 px tap area, not every small button on the site).
- **Open for the owner:**
  1. A PAN field on the donor profile (and then the banner)? It is PII work with its own tests.
  2. `NEXT_PUBLIC_MAINTENANCE_MESSAGE` in production needs a Docker build argument (`apps/web/Dockerfile`, `cloudbuild.yaml`, `turbo.json` build `env`); not wired.
  3. The kit's `subtle` button variant is almost invisible on white (seen on `/dev/ui-states`); restyling it is a design decision (§11 item 10).
  4. The pre-existing e2e failures above: update the specs to the redesigned admin and campaign page, or restore what they expect.
  5. The admin avatar initials and page-header count pill are 4.45–4.46:1, just under 4.5:1 (a slightly darker text or paler tint fixes it; a design decision).
  6. Should every `size="sm"` button get the 44 px tap area (`touch-target`), or only where it matters on phones?
  7. ~~A save stuck on "Saving…" under server load~~: fixed by the upgrade to Next.js 16 (2026-11-21, next sections).
- **Running e2e here** needs Chrome (`channel: 'chrome'`): Playwright's bundled Chromium and WebKit are not installed, and `e2e/global-setup.ts` launches Chromium for the image warm-up.

### Visual polish — Phase 5 (quality bar) — 2026-11-21 (committed 2026-11-21)

- **Acceptance:** see the table in `docs/design-audit/README.md` ("Phase 5").
- **Lighthouse 12.8.2** (mobile, applied throttling, production build in the isolated copy):

  | Page | Performance | Accessibility | Best practices | SEO | CLS |
  |---|---|---|---|---|---|
  | Home | 95 | 96 | 100 | 100 | 0 |
  | Campaign | 97 | 96 | 100 | 100 | 0 |
  | Donate | 97 | 100 | 100 | 100 | 0 |

  - The accessibility points lost are the Donate orange (owner's exception).
  - The default simulated throttling under-reports against a same-machine server: every script finishes before the first paint, so all are counted. Applied throttling is the faithful measure here; it should be re-run against the deployed site.
- **Fixed:**
  - homepage LCP not recorded (the featured rail's smooth-scroll snapping);
  - logos at 3840px;
  - hero fetch priority;
  - admin dashboard sideways scroll at 360px;
  - redundant alt text.
- **Added:**
  - 22 snapshot tests (`components/__tests__/key-components.snapshot.test.tsx`);
  - `docs/design-system.md` rewritten;
  - 174 after screenshots in `docs/design-audit/after/` (git-ignored).
- **Validation (2026-11-21):** web 611/611; typecheck, lint, Prettier clean; e2e (desktop, mobile, 320 px) 409 passed, 51 failed, identical to the Phase 4 run: no new failure (the remaining ones predate the visual polish work, plus the desktop home axe check on the Donate orange).
- **Next:** the owner's review; then commits and the push, each with approval. The visual polish brief is complete with Phase 5.

### Visual polish — Phase 4, batches B and C — 2026-11-21 (committed 2026-11-21)

- **Owner (2026-11-21):** "complete phase 4". Batches B and C done straight after A, without a stop between them; batch A was not committed first, since no commit was approved.
- **Built:**
  - home hero with live text;
  - home trust section (records only);
  - one brand tone for every cause; cause tiles neutral;
  - washes on listings, stories, events and the dashboard mapped to the brand tint;
  - sentence case on public pages, the dashboard and admin (an automated map reviewed by hand; exclusions: cause names, campaign titles, the event pass, the ID card artwork, hidden press marks, the unused focus-area strip and home bands);
  - articles at 680px / 18px;
  - dashboard greeting and stat discs.
  - `AGENTS.md` §11: item 1 (colours only) and new item 23.
- **Not changed, for the owner:**
  1. The event pass prints **"Section 12A & 80G Registered NGO"** as fixed text, not from the records (`components/events/event-entry-pass.tsx`). Under §10 this should come from Settings or go; left as is because the pass is its own artwork.
  2. The page banners (blog, stories, programmes, about, team, events) have their headlines **baked into the images**, like the old home hero; the events banner is approved (§11 item 14). Replacing them needs clean photographs.
  3. Admin layouts are unchanged beyond tokens, components and copy (brief: function first).
- **Validation (2026-11-21):** web 589/589; typecheck, lint, Prettier clean; isolated copy: production build OK; full e2e (desktop, mobile, 320 px) 409 passed, 51 failed. The only failures not seen before are the desktop home page's two axe checks: the new live hero "Donate now" is white on the Donate orange (3.17:1, the owner's exception; before, the desktop hero was an image with no orange button). Pages checked at 390 and 1440, light and dark (home, campaigns, a story, blog, sign-in, dashboard, admin): no sideways scroll.
- **Next:** the owner reviews Phase 4 (A, B, C). Then commits (owner's approval), the push, and Phase 5.

### Visual polish — Phase 4, batch A (donation journey) — 2026-11-21 (committed 2026-11-21)

- **Owner's answers (2026-11-21):**
  - Phase 3 committed first (`23ef449`, local);
  - Phase 4 in three batches (A: donation journey; B: home, listings, stories, blog, events; C: about, contact, FAQ, legal, auth, dashboard, admin);
  - the home trust section shows only recorded facts;
  - the home hero becomes live text over the photograph (both in batch B).
- **Built (batch A):**
  - campaign hero (plain facts; progress below `lg`);
  - the phone Donate bar (`mobile-donate-bar.tsx`), shown only while the in-page card is out of view, which pads the page foot below `lg`;
  - "Our goal" as one stat block;
  - placeholder and duplicate text guard (`campaign-copy.ts`);
  - sentence case on the journey, and "Donate now" site-wide;
  - checkout summary card border-first;
  - custom-amount panel neutral.
  - `AGENTS.md` §11 item 22 records the campaign page; item 2 says "Donate now".
- **Tests changed (copy, not intent):**
  - e2e strings to sentence case;
  - `campaign.spec` "keeps the donation card in the page on a phone" now allows only the Donate bar as a fixed element and asserts it is hidden while the card is in view;
  - three "Donate ₹…" locators made exact, because the bar's name contains the same words;
  - `donation-checkout.test` expects the standard card.
- **New tests:**
  - unit (8): the guard, the goal block's recorded-only figures, the bar's show/hide and focus;
  - e2e (2): the phone bar (desktop has none).
- **Validation (2026-11-21):** web 589/589; typecheck, lint, Prettier clean; isolated copy: production build OK; full e2e (desktop, mobile, 320 px) 411 passed, 49 failed (Phase 3: 406/52), no failure that was not already failing; the campaign page's only axe findings are white on the Donate orange (3.17:1, the owner's exception), now including the phone bar's button; screens at 390 and 1440, light and dark: no sideways scroll.
- **Next:** the owner reviews batch A; commit with approval; then batch B.

### Visual polish — Phase 3 (components) — 2026-11-21 (committed and pushed 2026-11-21)

- **Owner's answers (2026-11-21):**
  - 8px buttons, inputs and chips;
  - the footer simplified per the brief;
  - Phase 2 committed first (`3bcb8c2`, local, not pushed);
  - components changed in place, reviewed on `/dev/ui-states` and the real pages.
- **Kit (`packages/ui`):**
  - Button: sizes, the `outline` variant, 0.98 press, one focus ring;
  - Input, Select, Textarea: states, the `₹` prefix, the teal valid state;
  - Badge;
  - Progress (8px, 500ms);
  - Tabs;
  - Accordion: the `list` variant and the 250ms `accordion-motion` keyframes in `tokens.css`;
  - card utilities border-first.
- **Site:**
  - FAQ list;
  - campaign section nav;
  - header (outline Login, underline on the active link, scroll blur, phone-menu Donate in orange);
  - both footers;
  - section headers;
  - campaign "About" cards;
  - the simplified campaign card (status pill kept: /campaigns states every card's state);
  - amount chips;
  - figures and bars on the donation and product cards;
  - payment marks (20px row, muted);
  - images 12px corners;
  - `rounded-full` overrides removed from 15 Button call sites.
- **`/dev/ui-states`:** a component gallery (`components/feedback/component-gallery.tsx`), light and dark.
- **`AGENTS.md` §11:**
  - item 2: the card is simplified and built;
  - item 7: 8px approved;
  - item 11: the page ground `#F9FAFB`, and the header blur;
  - item 13: the footer styling.
- **Left for Phase 4 (pages):**
  - the /campaigns banner, cause tiles, status menu and search (§11 item 1);
  - the campaign hero's icon discs;
  - the home sections' pastel discs and tiles;
  - Title Case copy.
- **Validation (2026-11-21):**
  - web 581/581; typecheck and lint clean;
  - isolated copy (re-created after a restart cleared the scratchpad): production build OK;
  - `/dev/ui-states`, a campaign (light and dark), /campaigns and both footers at 390 and 1440: no sideways scroll;
  - full e2e (desktop, mobile, 320 px): 406 passed, 52 failed (Phase 2: 393 passed, 61 failed). No new code failure:
    - fixed during the run: the card's status pill had been dropped for active campaigns, which `journeys` "every card says which state it is in" requires (restored, now neutral); the RuPay mark fell to 4.14:1 under a new dimming (undone); the card's mint status pill was 4.41:1 at 12px (now neutral);
    - order-dependent, not Phase 3: "homepage → campaign" failed in the second full run only, and passed 12/12 when repeated (another test changes the shared campaign data first, likely the already-failing admin campaign editor); one volunteers test whose browser never opened;
    - the remaining contrast failures are white on the Donate orange (3.17:1, the owner's exception); one 4.48:1 node on the home rails was not reproducible (mid-animation).
- **Next:** the owner reviews Phase 3. Then a commit, and the push of `3bcb8c2` plus Phase 3, each with approval. Then Phase 4.

### Visual polish — Phase 2 (foundation) — 2026-11-21 (committed and pushed 2026-11-21)

- **Owner's choices applied:**
  - direction 2: brand green `#1E7B24`, with Inter only;
  - Donate stays `#EB6A1F` with a white label (picked over `#C75300` and `#C2410C`);
  - success is teal `#0F766E` and always carries an icon.
- **Tokens (`packages/ui/src/styles/tokens.css`):**
  - `--brand-*` scale;
  - plain grey neutrals;
  - `primary` is the brand (so the default `Button`, Login, nav, tabs, badges and progress turn green);
  - new `action` (orange) and `Button variant="action"`, used on every Donate and conversion button: hero, donation card, checkout pay, campaign cards, stories, sign-up, about, dashboard saved/supported, event register and pay, payment retry;
  - `info-action` (links) aliased to the brand;
  - `surface-inverse` for grounds that are dark in both themes;
  - neutral shadows; dark theme from direction 2.
  - Legacy `accent-*`/`cta-*` names have no uses left (kept as aliases).
- **Fonts:**
  - Inter 400/500/600 only;
  - Manrope (including the 800 cut in `lib/fonts.ts`, deleted) and Caveat retired;
  - `ScriptAccent` is now a quiet Inter caption.
- **Base styles:**
  - headings 600 with negative tracking;
  - `::selection` in the brand tint;
  - one focus ring (the brand, 2px, offset 2px), per-variant overrides removed from `Button`;
  - thin scrollbar;
  - `[id]` scroll margin below the sticky header;
  - tabular numbers on `[data-amount]`.
- **Hard-coded colours:**
  - hex 606 → 91, `rgb()` 52 → 2, palette classes 1,327 → 3;
  - what remains is listed and deliberate (`docs/design-audit/README.md`, "Phase 2"; before/after in `docs/design-audit/colour-grep-*.txt`);
  - non-CSS outputs (event pass canvas, Razorpay theme, `global-error.tsx`) read `lib/brand-colours.ts`.
- **Tests:**
  - `tokens-contrast.test.ts` (31) checks the AA pairs in light and dark against `tokens.css` itself;
  - a `Button` test checks that `action` is the orange and the default is the brand;
  - two tests updated to the new token names (the dark button; the blog card grounds).
- **Not done here (Phase 3–4):**
  - button shapes and sizes;
  - the pastel icon discs and `wash-*` tokens;
  - heading highlight words;
  - the home hero image, which has its headline (with orange words) baked into the photo.
- **Validation (2026-11-21):**
  - web unit 574/574 (twice; one earlier run had a timing flake in the kiosk camera test, which passed 3/3 alone);
  - typecheck and lint clean; Prettier clean;
  - isolated-copy production build OK;
  - full e2e (desktop, mobile, 320 px): 393 passed, 61 failed, 129 skipped, 35 did not run, against the Next 16 baseline of 380 passed and 77 failed. 21 accessibility checks that failed before now pass (contrast: /donate, /contact, /faq, /volunteer, a blog post, an event, the sign-in page on all three sizes). Five were new and are fixed: (a) the dashboard skeleton's `aria-label` on a role-less div (`aria-prohibited-attr`), now `role="status"` like the kit's `LoadingState`; (b) the checkout "no tax id" check ×3, broken earlier today by the campaign FAQ default "Do I get a tax benefit on my donation?" (its answer panel is labelled by the question), now scoped to form fields; (c) one mobile test whose browser context never opened (timeout, passed on rerun). Every other failure is in the baseline list;
  - pages checked at 390 and 1440, light and dark: orange only on Donate, no sideways scroll.
- **Next:** Phase 3 (component polish), started 2026-11-21 at the owner's request; Phase 2 is one local commit, not pushed (owner, 2026-11-21).

### Visual polish — Phase 0 done, Phase 1 at its checkpoint — 2026-11-21

- **Phase 0 (audit):** `docs/design-audit/README.md` plus the style inventories, committed as `4e10f47`. Screenshots were deleted at the owner's request; `docs/design-audit/before/` and `after/` are git-ignored.
- **Owner decisions (2026-11-21), recorded in `AGENTS.md` §11:**
  - item 12 reversed: orange is for Donate and a page's single primary conversion CTA; everything else uses the brand colour. Until the Phase 2 tokens ship, the old implementation stays.
  - items 3 and 6: the press marks ("In the spotlight") and the testimonial quotes are hidden from the home page (`lib/content/hidden-sections.ts`), because they are invented. The components stay, to be switched back on with real, consented quotes.
  - item 2: campaign cards to be simplified (in Phase 3).
- **Phase 1:** `/dev/design` (404 in production) shows two directions on a real campaign, in light and dark:
  - **1:** logo blue `#0063BF` with type A (Manrope headings on a clean scale).
  - **2:** logo green `#1E7B24` with type B (Inter only).
  - Each shows header, campaign hero, donation card, section, FAQ, home sample, campaign card, buttons and inputs, type scale, swatches, a WCAG contrast table and footer.
  - Files: `app/dev/design/page.tsx` and `components/design-preview/design-directions.tsx`; tests in `__tests__/design-directions.test.ts` check that every text and control pair meets AA.
- **Home e2e:** `journeys.spec.ts` asserts that the press and testimonial sections and their names are absent. `section-renderer.test.tsx` tests both states of the testimonials switch.
- **Validation (2026-11-21):**
  - web unit 538/538;
  - typecheck and lint clean;
  - isolated-copy production build OK;
  - `/dev/design`: no sideways scroll at 320, 390, 768, 1024 or 1440 px, light and dark;
  - the home press/testimonials e2e passes on desktop and mobile.
- **Owner's choice (2026-11-21):** direction 2, green `#1E7B24` with Inter only. Headings at 600 with slight negative letter-spacing; tabular numbers for amounts. Success must be visibly different from the brand green (a teal) and always carry an icon. `AGENTS.md` §11 item 12.
- **Waiting on the owner:** the Donate orange, from three shown on `/dev/design`: `#EB6A1F` (today, 3.18:1 with white), `#C2410C` (5.18:1) and the brightest orange that passes 4.5:1.
- **`/dev/design` after the choice (uncommitted):**
  - it shows the chosen direction only, light and dark side by side;
  - a "Donate orange: pick one" row has the three oranges as real buttons, with their ratios. `#C75300` is the brightest orange with `#EB6A1F`'s hue (OKLCH 45°) that passes 4.5:1, at exactly 4.50:1;
  - success is teal (`#0F766E` light, `#2DD4BF` dark; 37–42° of hue from the brand green) with an icon on every success state, next to a selected brand chip for comparison.
  - Tests: 11 in `design-directions.test.ts`, including the orange ratios and the hue gap. No sideways scroll at 390 or 1440 px.
- **Next:** Phase 2 (tokens) once the orange is confirmed.

### IN PROGRESS — point 7 of the owner's decisions, and the owner's requests of 2026-11-28 (local, uncommitted)

A working checkpoint, written mid-task so nothing depends on temporary files (the machine restarted on 2026-11-28
and cleared `/tmp`, including the working notes). The full write-up (AGENTS.md §11 items, SECURITY.md,
ARCHITECTURE.md, CHANGELOG.md) follows when the work is finished and reviewed.

**Git, 2026-11-28 23:02:** the owner committed the whole working tree as `d78266e` "fix the payment gateway and ui
issues" (320 files, work in progress included) and created the branch `ui-chnages` at the same commit; `main` points
there too; **not pushed** (1 ahead of `origin/main`). Uncommitted since: the fix for
`apps/web/src/components/donations/__tests__/donation-checkout.test.tsx` (the committed copy's `next/navigation` mock
returns a new router each render and hangs the web test run — do not push `d78266e` without the fix),
`apps/web/e2e/payment-outcomes.spec.ts` (the not-completed screen's e2e), and this file. The commit also carries
design-review screenshots under `apps/web/.impeccable/review/` (~1.7 MB) that probably do not belong in the repo.

**The approved plan** (owner: "go ahead with all", plan approved 2026-11-28): five steps.

| Step | State | Tests so far |
|---|---|---|
| 1. Gate screens: 600 requests a minute per signed-in staff session on the five gate routes (`ClientThrottlerGuard`, `@StaffGateThrottle()`) | Built | guard unit 8/8; `rate-limit.spec` 18/18 |
| 2–3. Sign-in: tries claimed before the password is checked (`common/security/login-attempts.ts`); re-entry limit per session (Redis, 5 → signed out); sign-in and refresh take turns with suspension and reset; staff sessions work only while the account is active; sign-out repeats its sweep | Built | `account-security.spec` 35/35; auth, rate-limit, rbac, cms 133/133 |
| 4. Overlapping saves: edit fingerprints (`common/security/edit-fingerprint.service.ts`, HMAC, no migration) on Settings (per key), donor correction and campaign edit; 409 `STALE_EDIT`; the forms keep what was typed | Built and reviewed | settings 78/78; donors 135/135; campaigns 250 + 1 known; web 971/971 |
| 5. Photos in use: one usage scan over every place an image can be used (`modules/media/media-usage.ts`); delete and make-private lock then scan; every save that assigns an image locks it first (`modules/media/media-locks.ts`); generic 409 with the uses in `details`; the gallery item PATCH no longer writes the media row | Built and reviewed (API and web: the media page lists each use with a link; the campaign form keeps private gallery items) | media core 129/129; assignments 159/159; campaign images 315/316 (1 known); web 1007/1007 |

Still to do for the plan: an independent review of all five steps, the full validation (typecheck, lint, Prettier,
every suite, a fresh isolated build, Playwright on four projects), and the documentation.

**Requests the owner made on 2026-11-28, with their decisions:**

- **Reports menu items were hidden from everyone — fixed.** `admin-sidebar.tsx` named permissions that do not exist
  (`tax.read`, `report.view`, `notification.manage`); now `reports.read` (Tax compliance, Reports) and
  `notification.read` (Email templates). Guard test `admin-nav-permissions.test.ts` (3/3).
- **No documents page** ("i dont want that documents page so remove that and keep only reports page"). Done: the admin
  menu item, breadcrumb, `/admin/documents` pages, `document-library.tsx`, `lib/admin/documents.ts` and
  `e2e/admin-documents.spec.ts`. To do: the document actions in `lib/admin/actions.ts` and helpers in
  `lib/admin/api.ts`, the campaign page's "Documents" section and its default-FAQ line, the API `documents` module and
  the campaign-document routes, `test/documents.spec.ts`. Keep the `documents` table, enums, stored files and
  permission rows (as with the volunteer removal, AGENTS.md §11 item 24); dropping them is a separate owner decision
  after a human checks production for rows. Reports (Finance → Reports) stays.
- **Leave-checkout confirmation** ("i want this type of alert when user click payment donation cross button"). Done:
  ✕, Escape and the backdrop ask "Wait, your support can still help" with the campaign's photo, "Continue donation"
  (Donate orange, focused) and "Leave checkout"; "Change" does not ask; never while a donation is being started.
  Adapted from the reference as item 30 was (sentence case, orange rather than amber, no glow). Web 68/68;
  `e2e/donations.spec.ts` updated.
- **Multiple products at once** in a campaign's "Offer another product": owner chose one row per ticked product
  (price from the catalogue, target quantity, Most needed, remove), one "Add N products", all or nothing; on the
  new-campaign form and the edit page. Being built.
- **Product card progress bar visible** ("make the progress bar of the product a little visible"). Done: the track in
  `components/donations/campaign-product-card.tsx` is `bg-border-strong` instead of `bg-muted` (it vanished on the
  card's warm off-white at 0%); checked light and dark. Other progress bars (the shared `Progress`) are unchanged.
- **"Your donation was not completed" screen** ("when user close the razorpay payment gateway page i want show this
  type page … design should align with our website", with a reference). Owner chose: inside the checkout (retry keeps
  every value, the PAN included); a "Contact us" link (no WhatsApp: no number in Settings); shown on a cancel AND a
  bank decline (other errors keep their messages). Adapted to the site: sentence case, the Donate orange for "Retry
  payment securely", no purple, no "CAMPAIGN"/"NEED HELP?" labels, plus a quiet "Change your details" link back to
  the form. Built (in `donation-checkout.tsx`): web 1040/1040; e2e `payment-outcomes.spec.ts` updated (not run).
  AGENTS.md §11 item 30, `apps/web/DESIGN.md` "Checkout Dialog" and `docs/ui-feedback.md` §3 (rows "Failed" and
  "Closed Razorpay") need updating.
- **Campaign story as chapter cards** (owner compared trueimpactfoundation.org's campaign story and liked its cards:
  "i like the cards design of the competitor only"). Proposed and accepted: the story is written in the blog editor;
  each heading the writer adds starts a card; text before the first heading is the opening under the media; bold and
  quotes (with the person's name) styled; the warm wash of our product cards (`surface` → `surface-warm`), hairline
  border, 16px corners; the "Our goal" card stays after the chapters (removed 2026-11-29, owner: "remove this section"). Owner chose **video first** when the campaign
  has one (otherwise the photo gallery leads as now). Card style: first "centred heading, left-aligned text" and "no
  corner mark", then — the same day, re-sending the reference — **"Exactly like my picture": all text centred (heading,
  paragraphs, quote) and a small sparkle (lucide `Sparkle`) in the Donate orange in each card's top-right corner**.
  The orange sparkle departs from DESIGN.md's "orange only for giving" by the owner's explicit choice. **Built**
  (`campaign-about.tsx`, new `campaign-story.ts`, the blog editor in `campaign-form.tsx`; web 1070/1070 at build).
  Owner then chose **"Cream, like my picture"** for the card background: a new token `--surface-cream` (light
  ≈ #F9EEDC, dark a quiet warm tint) used ONLY by the chapter cards — an exception to the 2026-11-21 "no warm
  surfaces" rule (recorded in `packages/ui/src/styles/tokens.css`). Stories saved with Windows line endings now split
  into paragraphs (school-kits shows three, not one). **Images inside a campaign story are protected like the
  blog's** (2026-11-29): `media-usage.ts` place 3 "campaign story image" ("A photo in the story of campaign “X”");
  the campaign save locks the cover, the gallery ids and the story's images in ONE id-ordered statement
  (`lockMedia(tx, { ids, urls, text })`; the shared `textNamesImage`, upload-key regex and `unusableImageAdded`
  moved from blog.service.ts to `media-locks.ts`) and refuses 422 on `description` (`media_private` /
  `media_missing`). API 326/326 across 9 suites (new `campaign-story-media.spec.ts`, 15); 3 mutations caught.
  Still the plan's later follow-up: event, story, team-member and impact-update SAVES take no share lock (the delete
  check covers their images).
  **Local data, 2026-11-29 (owner: "edit the campaign Skills for a Brighter Future so i can see the
  implementation"):** the LOCAL `sailent_dev` campaign `skills-training-second-cohort` now has a SAMPLE three-chapter
  story (Meena, a fictional learner; written by Claude to show the cards — not real content). It replaced the seed's
  three "Demo campaign narrative…" paragraphs; re-running the demo seed, or asking, restores them. Saved through the
  admin API with its edit fingerprint, then re-saved through the admin form to refresh the public page.
  The admin label "Why this campaign? (The story)" is now **"Campaign story"** (owner, 2026-11-29: "remove this"; a
  visible label kept, as a field needs one), and the hint names the control: "Each heading (choose “Heading” in the
  Paragraph menu) starts a new card…".
- **No "What will your support provide?"** (owner, 2026-11-29: "remove this section", then chose "Both: admin box
  and public card"). Done: the box is gone from the admin campaign forms (edit and new) and the card from the campaign
  page, which now goes media, opening, chapter cards ("Our goal" was removed later the same day). Neither save action sends `supportProvides` (not
  even from a page opened before the change), and the API's campaign edit fingerprint no longer covers it
  (`FORM_COLUMNS` in `campaigns.service.ts`). `cleanSupportProvides` (`campaign-copy.ts`) went with the card;
  `hasAboutContent` no longer counts products alone (they reached About only through that card). Kept: the
  `support_provides` column, the API's DTO and writable field, and what is stored (locally only "mountain" holds any:
  its old placeholder label). AGENTS.md §11 item 22 amended. Tests: web 110/110 over the 11 affected files (new: no
  box on either form, neither save sends the field, no card though the campaign has products, products alone are not
  About content); API 131/131 (`campaign-edits` 53 — the field moved from "refuses a stale save" to "ignored and kept
  as stored" — `catalog` 63, `campaign-story-media` 15); typecheck, lint and Prettier clean on the changed files;
  screenshots at 390/768/1024/1440 and dark show no card and no overflow. A campaign form open across this change is
  refused once ("saved since you opened it"): the fingerprint's field list changed; reloading clears it.
  **Local data noticed, left for the owner:** the Skills campaign's story was saved again at 00:37 IST on 2026-11-29
  by the `staff@sailent.local` session with a fourth heading, "A family that needed her to work", and nothing under it,
  so the page shows an empty fourth card.
- **Blog article "Modern refresh"** (owner, 2026-11-29: "the blog page design of contenbt is not looking good make
  minimal and good loooking modern page with dummy content and image"; chose "Modern refresh" over "Polish only" and
  "Magazine cover"; AGENTS.md §11 item 32 and `apps/web/DESIGN.md` amended). `article-view.tsx`: title at Display,
  byline with an initials disc and "N min read" on every post, photograph up to 960px (16:9 from 1024px, 16px corners)
  with the library caption (new `featuredImageCaption` in the API's public blog columns), a quote + "— Name" as one
  pull-quote (`quoteSpeaker`, moved from `campaign-story.ts` to `lib/blog/markdown.tsx` and shared); `ARTICLE_PROSE`
  headings 30/24/20px and the 24px pull-quote (the editor shares it); `latest-articles.tsx` picture cards up to 960px.
  **Local data:** a SAMPLE post written by Claude, "How a school kit keeps a child in class all year"
  (`how-a-school-kit-keeps-a-child-in-class-all-year`, fictional people, published locally through the admin API), with
  the seeded `/images/campaigns-hero-education.webp` as its photograph and `/images/community-volunteers.webp` inside;
  that seeded image now has the caption "A student at an outdoor class near Ranchi." Tests: web 1098/1098
  (`article-view.test.tsx` updated for the new rules: byline, wide photo, caption, pull-quote, cards), API `blog.spec`
  45/45; `e2e/blog-article.spec.ts` updated (photo and cards centred up to 960px). Screenshots at 390/768/1024/1440
  and dark.
- **Homepage "Stories of change": no empty right third** (owner, 2026-11-29: "why the homepage of this section the
  corner side is complety empty its not align with whole homepage", with a screenshot at about 1470px). The band
  (`components/home/stories-and-events.tsx`) puts the stories in 8 of 12 columns and "Upcoming events" in the last
  4. The local data has **no upcoming events** (all 5 have passed), so the events column was left out and the
  stories kept their two-thirds. Now a column on its own spans all 12: the three stories across the page's full
  width (their photographs requested at 400px), or, with no stories, the events as cards three across. With both,
  nothing changes. Measured at 1470: the band's content runs 55–1415px, the same edges as the other homepage
  sections; at 1024 three cards of 304px; at 390 unchanged (one column). New `stories-and-events.test.tsx` (4: both,
  stories only, events only, neither) — web **1105/1105**, tsc, eslint, Prettier clean. E2E (isolated copy, fresh
  build; that database has upcoming events, so it shows both columns): the homepage journeys, no-scroll and axe
  tests on desktop and mobile — 36 passed, 6 failed, all six in the known list (cause tiles 2 vs 1; the homepage →
  campaign journey's "N / M Donated"; axe `color-contrast` on `/`, one node: the orange Donate button, white on
  #EB6A1F at 3.17:1), each also failing in this session's baseline at `2096cfb`. `shell.spec` axe: public and admin
  shell fail on one `color-contrast` node each (the public one is the same orange button; the admin shell is not
  touched by this change and its element was not identified here).
- **Interior heroes: the desktop view on a phone too** (owner, 2026-12-05: "every hero section should look same view
  like desktop in mobile view also"). The card never stacks: words left, the photo fading in on the right at every
  width; type and buttons step down on a phone (headline sized to its column); four tags shortened. Web 1295/1295;
  tsc, eslint, Prettier clean; measured at ten widths (CHANGELOG 2026-12-05).
- **Interior heroes: no heart doodles** (owner, 2026-12-05: "remove these design from every hero sections images").
  The two orange hearts on dashed trails are gone from every hero; nothing else changed. Web 1295/1295 (CHANGELOG).
- **The interior hero, as the owner's reference** (owner, 2026-12-05, with a reference banner: "i want the hero section
  design like type"; chose "Bold like the reference", "Site colours"). One cream card: tag pill, two-line h1 in Poppins
  700 (ink, then violet with a marigold stroke), one sentence, two pill buttons, the photo fading in from the right
  (across the foot on a phone), two orange heart doodles. Overrides that day's "raw" photo and item 54's weights for
  these heroes only. Web 1295/1295; tsc, eslint, Prettier clean; measured at 12 widths, light and dark (CHANGELOG
  2026-12-05).
- **The interior hero: one photo, a minimal summary** (owner, 2026-12-05: "instead of two image it should be one also
  make minal the sumarry of hero section"). The h1, one short sentence and the page's action beside one raw photo;
  no facts list; one photo per page in the admin (API limit 1, CHECK still 4, no migration). Web 1292/1292, API
  15/15; tsc, eslint, Prettier clean (CHANGELOG 2026-12-05).
- **The interior hero: "Editorial split"** (owner, 2026-12-05: "re designed the all hero section design make them
  modern and legenat that shows about that page … good on mobile view also"; chose "Editorial split"). Words left
  (visible h1, one line, the page's action, facts under a hairline), two raw photos right (staggered); stacked words
  first below 1024px. Keeps the owner's earlier rules of the day: no words on a photo, the photos raw. Replaces the
  raw photo band of the same day (never committed). Web 1296/1296; tsc, eslint, Prettier clean; checked at 320–1440,
  light and dark. E2E: see CHANGELOG 2026-12-05.
- **Banners: no round photo frames, two photos per page** (owner, 2026-12-05: "remove this circle from all the hero
  section image"). The framed third/fourth photos and the phone strip's circle are gone; the API, the picker and the
  standard photos are limited to two (the CHECK still allows four, no migration). Tests updated; web 552/552 in the
  affected suites, API 15/15; E2E not re-run (CHANGELOG 2026-12-05).
- **The photo banner on every interior page, with Admin → Page banners** (owner, 2026-12-05, two references: "i want this
  type desigin my whole website hero section image"; chose "All pages except Home", "Admin uploads per page", "Facts we
  can show"). `PageBanner` on /campaigns, /programs, /stories, /events, /about, /team, /blog, /contact: cream ground,
  photos at both edges fading in (masks), round framed third/fourth photos, the h1, a marigold rule with a violet heart,
  a pill of two backed facts, the lead; on a phone the words then a photo strip. `CampaignsHero` deleted; `BlogHero`
  rebuilt (a visible h1 now); Team's banner on the page, so the h1 survives an empty team. **Migration `0046`**
  (`page_banner_images`): local `sailent_dev` (snapshot first) and `sailent_e2e`; **NOT production** — apply with
  `0042`–`0045` before the code (`DEPLOYMENT.md` §6b). API `page-banners` module (public GET, admin GET/PUT with
  `page.read`/`page.update`, audited, media locks; banner photos count as media uses). Admin → Page banners, one card per
  page, with the campaign gallery picker made shared (`media-gallery-picker.tsx`, cap 4). Standard photos when none are
  set or the API is down. **Only Super admin holds `page.update` in the seed**, so only Super admins see the menu item.
  Web **1301/1301**; API `page-banners` 15/15, `database`/`media`/`media-usage` 93/94 (the one failure is the developer
  database's real PAN, not this change); tsc, eslint, Prettier clean; checked at 320–1440, light and dark. E2E
  (isolated): `page-banners.spec` 54/54 on all projects (admin flow on desktop); with `journeys`, `phase-9`,
  `admin-media`: 26 failures, all outside this change (CHANGELOG 2026-12-05; §9 #69, #70). `AGENTS.md` §11 item 59
  (supersedes the banner parts of items 1, 14, 25, 41); DESIGN.md, DATABASE.md, DEPLOYMENT.md, ARCHITECTURE.md updated.
- **Phone checkout: no keyboard until a field is tapped** (owner, 2026-12-04: "jab tak input click ka na kare keyboard open
  na ho"). On a touch screen the dialog takes focus, not the first field; below 640px the form scrolls as one with Pay
  sticky, so the keyboard never squeezes the fields out. Tests +2; web 1259/1259; tsc, eslint clean.
- **Phone: the Donate bar opens the checkout; the checkout is a bottom sheet** (owner, 2026-12-03: "when we ckick it should
  opent the form smothly … like modal"; chose "Open the form" and "Bottom sheet"). The bar opens the checkout when the
  card would accept the gift, else goes to the card; "Change" brings the card back. Below 640px: a sheet over the dimmed
  page, rounded top, handle (pull > 96px asks before leaving), up to 92dvh, 420ms rise, 280ms slide down (not when handing
  over to Razorpay). Tests +4; web 1257/1257; tsc, eslint clean; checked at 390 light/dark, reduced motion and 768.
  E2E (isolated; campaign, shell, dashboard): the bar, menu and checkout tests pass on all projects after scoping three
  card lookups; 21 failures remain, none from this change (CHANGELOG 2026-12-03; §9 #68, #69).
- **The phone menu redesigned** (owner, 2026-12-03: "fix this design of the mobile view its not looking good and modern
  and elegant"). Pages at 24px in the heading face on hairline rows with arrows; Login / Contact us in one soft panel;
  round outline social buttons; Donate pinned to the foot; staggered rise on opening. Replaces the 2026-10-07 design.
  New menu tests (5); web 1253/1253; tsc, eslint clean; checked at 390 light/dark, 375×667 and 768. E2E not re-run.
- **TEMPORARY — remove before committing: `allowedDevOrigins: ['*.trycloudflare.com', '192.168.*.*', '10.*.*.*', '172.*.*.*']` in `apps/web/next.config.ts`** (the private ranges added 2026-12-04 so the site works opened by this computer's network address, e.g. `http://172.20.10.2:3000`; without them the page showed but its scripts were refused — no slides, no Donate bar)
  (owner, 2026-12-03: testing on other devices). A Cloudflare quick tunnel (`cloudflared tunnel --url
  http://localhost:3000`, installed with Homebrew) gives the dev site a public https link; the line lets that address load
  the dev server's scripts. Development only, but it widens who may request them. Checked through the tunnel at 390px: home
  in 5.7s, the hero moved after 3s, /campaigns with 16 cards, no refused requests; Cloudflare's own `email-decode.min.js`
  logs an error, and the addresses still show correctly.
- **Home hero: the slides move on their own** (owner, 2026-12-03: "it should be automaticly slides"; then "make it in 3 second"). Every three seconds;
  no visible button — the rails' keyboard-only `RailPauseToggle` is the WCAG 2.2.2 control; held under a mouse or
  keyboard focus; never under reduced motion; arrows and dots restart the three seconds. Carousel tests rewritten (9);
  web 1248/1248; tsc, eslint clean; checked on the developer site at 1440 and 390, light and dark. E2E not re-run (no
  spec touches the hero's movement).
- **Home hero: no play/pause button** (since reversed by the entry above) (owner, 2026-12-03: "remove this play pause button"; chose manual slides). No
  auto-play, so nothing needs stopping (WCAG 2.2.2); arrows and dots only. Carousel tests rewritten (4); web 1243/1243.
- **Home hero: the ticked campaigns only** (owner, 2026-12-03: "remove the slide one … static data"; "why you mention text").
  Foundation slide and `hero-banner-*.webp` deleted (never in the database); no label over titles; no hero when nothing
  is ticked or open (h1 is a hidden "Sailent Foundation"). The home page has no general "Donate now" now; the journeys
  test checks every "Donate now" goes to the campaigns or a campaign (stricter). Web **1246/1246**; real flow checked.
- **Home hero: slides** (owner, 2026-12-03: "admin csn select multiple cmapign for the hero section and that will show in
  slides type"; chose the foundation's slide first, a slide order per campaign, auto-play with controls). `HeroCarousel`
  (foundation + up to five ticked campaigns taking donations); "Slide order" on the campaign form; any number ticked.
  **Migration `0045`** (drops the one-hero index, adds `hero_order`): local only, **NOT production** — `0043`–`0045`
  together before the code. Web **1251/1251**, API campaign edits 57/57; real flow checked (two ticked, order, autoplay,
  untick).
- **Home hero: no violet, no fade** (owner, 2026-12-03: "remove that voilet design", chose "Light"; then "dont want
  color on that hero image", chose to drop the fade). A light card (hairline, elevated shadow); the photograph framed with
  its own corners and a clean edge, no mask or tint; ink text. Item 45's violet hero panel gone (newsletter band keeps
  violet). Web **1243/1243**; seen at 390–1440 and dark, both modes; home specs: the known failures only.
- **Home hero: chosen on the campaign itself** (owner, 2026-12-03: "should be in the individual campaign only in campaign
  page"; chose "One tick on the campaign"). "Show in the homepage hero" on the campaign form; at most one (cleared from
  any other in the same save; unique index; older forms refused). **Migration `0044`** (`campaigns.is_hero`, the index,
  the `homepage_hero` settings row deleted): local `sailent_dev` and `sailent_e2e`, **NOT production** — apply `0043` and
  `0044` together before deploying. The Settings hero section of the same day removed; settings code back as committed.
  API campaign edits 57/57 (+6), web 1242/1242, validation 355, ui 17; lint/typecheck 15/15; real flow checked (tick A,
  tick B moves it, untick).
- **Home hero: the administrator chooses the campaign** (superseded the same day; owner, 2026-12-03: "should be difrent camapign which admain
  can select"). Settings → Homepage → "Campaign in the hero": Automatic or any active campaign (stored by id in
  `homepage_hero.campaignId`; no new migration). Shown while it takes donations, otherwise Automatic, and Settings says
  which. The API refuses an unpublished/unknown campaign and serves the public site its slug only. Web **1251/1251**,
  validation 362, ui 17, API settings 39 + CMS 45 (per file); lint/typecheck 15/15; real flow checked in the isolated
  copy (a different campaign chosen, shown, put back).
- **Home hero: campaign spotlight from Admin → Settings** (owner, 2026-12-03: "showcase the campaign image in hero
  section and also that option should be enable from admin portal"; chose a Settings switch and "Campaign spotlight").
  New public setting `homepage_hero` (`{ showCampaign }`) — **migration `0043` (one settings row, off): applied to local
  `sailent_dev`, NOT to production; apply before deploying the API** (`DEPLOYMENT.md` §6b). On: the hero shows the first
  featured campaign taking donations (photo, title, summary, "Donate to this campaign", progress); off or none: the
  foundation hero. Settings names the campaign it would show. Also fixed: `cn()` dropped colours beside four undeclared
  sizes (`display-hero`, `section`, `control`, `2xs`) — `control` was 2026-12-02's typography pass. Tests: web
  **1240/1240**, validation 359/359, ui 17/17, API settings specs pass (per file); lint/typecheck 15/15. Real flow
  checked in the isolated copy (on, off). Known: `settings.spec.ts`'s "changes nothing" check compares all settings
  and can race another file that writes settings when both run at once (pre-existing; not changed).
- **Home hero, "Cinematic blend"** (owner, 2026-12-02: "make this homepage hero section good and modern elegant
  looking"; chose "Cinematic blend"). One violet stage, the photo dissolving into it; 60px headline from 1280px;
  "Donate now" + "See our work"; a "Featured campaign" card with the first donation-taking featured campaign's real
  figures (none drawn when none is open). AGENTS.md §11 item 55; `DESIGN.md` "Home hero". New
  `hero-section.test.tsx` (5); web **1231/1231**; tsc, eslint clean; seen at 390–1440 and dark; axe: only the
  known orange button. Browser tests (isolated copy): journeys, shell, anchors — 124 passed, 18 failed, the same
  nine per device as before the change (known list), none new.
- **Event pass: the seal stays inside its box** (owner, 2026-12-02, with a screenshot: "fix this alignment of this VERIFIED
  SAILENT PASS VALID ENTRY"). Beside the details the pass's QR box is ~180px wide, and the QR (106px) and seal (80px)
  need 194px, so the seal ran off the right edge and "VALID ENTRY" broke in two. The box now follows its own width
  (container query, `@min-[12rem]`): narrow, the QR on top and the seal beside "VALID ENTRY" under it; wider (a phone at
  full width, print at ~197px) as before. Measured on a throwaway preview in the isolated copy at 640, 720 and 1100px
  and in print: seal and badge inside, badge on one line. Event tests 33/33; tsc, eslint clean. Found on the way: §9 #67.
- **Typography, "Calm and confident"** (owner, 2026-12-02: "where it should be bold or light … modern and elegant";
  chose "Calm and confident", public site and donor pages). Headings 600 everywhere, nothing heavier (295 classes);
  one section-title size (`text-section`, 26–34px; `SectionHeading` lost its `size` prop); one eyebrow (the overline,
  49 labels); off-scale sizes snapped (161 → 65 in the type scan, the rest deliberate); headings ≤14px in Inter;
  `text-control` (15px) for button labels; paragraphs wrap `pretty`. `DESIGN.md` corrected (it still said Inter
  headings). AGENTS.md §11 item 54. Web **1226/1226** (10 snapshots updated); tsc, eslint, Prettier clean; no
  overflow at 390/768/1024/1440. The admin is untouched. **Browser tests (isolated copy, 2026-12-02)**, 10 public and
  donor specs, desktop + mobile: 283 passed, 27 failed — all read and none from this pass: 10 axe contrast on the
  orange button (3.17:1, sizes unchanged), 15 stale tests ("Other ways to support", "N / M Donated", "All
  categories", cause tiles, admin "Staff sign-in"), 1 dashboard axe check that passed on a rerun. **Seen, not fixed:**
  `/dashboard/donations` for the E2E donor says "Total donated ₹0 · Across 0 donations" beside "Received 1", while
  `/dashboard` shows ₹1,800 (that donation was two school kits); not investigated.
- **Checkout: "We never see your card details." removed** (owner, 2026-12-02: "remove this"). The line under Pay is
  "Secured by Razorpay" alone. New test in `donation-checkout.test.tsx`; donation tests **91/91**; tsc, eslint clean;
  seen at 1440 and 390. AGENTS.md §11 items 30 and 51 amended.
- **Checkout summary: the owner's reference card** (owner, 2026-12-02, with a reference: "instead of gift it should same like
  the first image donation amount and also copy the first iamge design impliment"). From 1024px: an 80px photo, "CAMPAIGN",
  "Change" and the title; an inner "Donation summary" box with "Donation amount" and "Total payable"; the assurances as
  marigold-tint pills inside the card; side panel 28rem. Not copied: "Platform support" (no fee) and "Verified campaign"
  (no record). AGENTS.md §11 item 51 rewritten; `DESIGN.md` checkout section brought up to date (it still described the
  8:5 cover). Donation tests **90/90**, web **1225/1225**; tsc, eslint clean; seen at 1440 (light, dark), 1280 and 1024.
- **Checkout options: one row each** (owner, 2026-12-02: "single row and minimal"). `Choice` lost its explanation line;
  the 80G 10BD/10BE line moved under the PAN fields. The anonymous note ("Your receipt still shows it.") is gone from
  the checkout. Tests updated (`donation-checkout.test.tsx`, `donation-checkout-payment.test.tsx`); web **1225/1225**.
- **Field focus: brand border and a soft halo** (owner, 2026-12-02, with a reference). `Input`, `Textarea`, `Select`:
  the 2px focus outline replaced by a brand border and a 4px `primary/15` halo (red for errors, teal when valid).
  Found and fixed while checking: a field with `aria-invalid` but no `hasError` (the checkout's) was never drawn red;
  `inError` now reads both. AGENTS.md §11 item 53; `DESIGN.md`. Web **1225/1225**; tsc, eslint, Prettier clean; seen at
  2× pixel density.
- **Checkout close button: violet hover** (owner, 2026-12-02: "add hower color in this cross button"). `CLOSE_BUTTON`
  in `donation-checkout.tsx`, for the form's × and the "not completed" screen's. AGENTS.md §11 item 51 amended.
- **Checkboxes thinner and smaller** (owner, 2026-12-02, the reference again, with a retina screenshot): 18px, 1px
  outline, 12px tick; checked at 2× pixel density. AGENTS.md §11 item 52 amended.
- **Minimal checkboxes** (owner, 2026-12-02, with a reference). `Checkbox` restyled: 4px corners, 1.5px outline in the new
  `--control-border-soft` (oklch 0.63; 3.5:1 on white — the reference's ~1.7:1 grey would fail WCAG 1.4.11), brand on
  hover, bold white tick when checked. AGENTS.md §11 item 52. Seen in the open checkout at 1440 (light, dark) and 390px.
- **Checkout: the icon row made small and minimal** (owner, 2026-12-02: "make it small and minimal and clean its too
  big"). No boxes: a 28px tinted circle over a one-line muted label each. AGENTS.md §11 item 51 amended. Donation tests
  pass; tsc, eslint, Prettier clean; seen at 1440 light and dark.
- **Checkout: the assurances as a row of icon tiles** (owner, 2026-12-02: "use some kind of icons in same row that look
  modern and elegant"). The ticked list under the summary became three tiles (two when 80G is not offered): violet
  shield, orange receipt, marigold gift, each over a two-line label. AGENTS.md §11 item 51 amended. Donation tests pass;
  tsc, eslint, Prettier clean; seen at 1440 light and dark.
- **Checkout dialog, "Compact summary"** (owner, 2026-12-02: asked whether it looked good and modern; chose "Compact
  summary"). `donation-checkout.tsx` layout and wording only (AGENTS.md §11 item 51, amending item 30's look): small
  photo beside the title, ticked list instead of pills, the receipt line under the title, no field notes, light round
  close, "Secured by Razorpay". Checkout tests **14/14**; web **1224/1224**; tsc, eslint, Prettier clean; seen open at
  1440 (light, dark) and 390px. **Browser tests (isolated copy, 2026-12-02):** `donations.spec.ts` and
  `payment-outcomes.spec.ts`, desktop + mobile, **40/40 passed** (the dialog's flows, the 80G fields, the "not completed"
  screen and its fit on one laptop screen).
- **Payment marks colourful again, no hover effect** (owner, 2026-12-02: "kindly remove the hower from this it should be
  look like same clourful"). `PaymentLogos` lost its grey `quiet` tone; the donation card shows the marks in colour at
  all times. Checked at 1440 and 390px: no filter, full opacity, unchanged on hover, one line. AGENTS.md §11 item 50
  amended.
- **Donation card redesigned, "Clean and focused"** (owner, 2026-12-02: asked whether it looked good and modern; chose
  "Clean and focused" from two directions). `campaign-donation-summary.tsx` (the progress block, the amount grid, the
  total only with products, the 48px Donate, the quiet security line), `payment-logos.tsx` (`tone="quiet"`),
  `campaign-trust.tsx` (two assurances), `campaign-share.tsx` ("Share"). AGENTS.md §11 item 50. Web **1222/1222**; tsc,
  eslint, Prettier clean; seen at 1440 and 390px (amount-only, products, a basket, dark mode). **Browser tests (isolated
  copy, 2026-12-02, desktop + mobile):** `campaign.spec.ts`, `donations.spec.ts`, `journeys.spec.ts` — the redesign
  broke two things, both fixed: three tests found the card by its now screen-reader-only title (they find
  `[data-donation-card]` now; same checks), and the grey payment marks were faded below 4.5:1 (now grey, not faded).
  After the fix every remaining failure predates this work: `campaign.spec` "Other ways to support" ×3 per project
  (the custom-amount panel shows only on campaigns with no products, as at HEAD — the tests expect it on a product
  campaign), axe `color-contrast` = the orange Donate label only (1 node desktop; 2 on a phone, the card's button and the
  Donate bar), and in `journeys` the known list (cause-tile count, "All categories", the homepage → campaign
  journey's "N%").
- **Donation card: WhatsApp, Facebook and Instagram share buttons** (owner, 2026-12-02, with a screenshot of the card).
  `components/donations/campaign-share.tsx` replaces the "Share campaign" pill (`ShareButton`, removed): plain share
  links for WhatsApp and Facebook with the campaign's public address (`donation-builder.tsx` builds it from
  `siteConfig.url`); Instagram, which has no share link, uses the phone's share sheet or copies the link with a line
  on pasting it into Instagram. AGENTS.md §11 item 49. Web **1222/1222** (+9 `campaign-share.test.tsx`); tsc, eslint,
  Prettier clean; seen at 1440 and 390px on the dev server.
- **Checkout: violet consent links, no underline** (owner, 2026-12-02, with a screenshot). The checkout's "By donating,
  you agree to our Terms of use and Privacy policy" links are violet and semibold, never underlined (not on hover either,
  owner: "remove the underline on hover for both"; the pointer darkens the violet), and do not break inside a name on a
  phone (`CONSENT_LINK`). AGENTS.md §11 item 30 amended. Seen in the open checkout at 1440
  and 390px (no payment started); donation tests **79/79**; tsc, eslint, Prettier clean.
- **Donation policy page removed** (owner, 2026-12-02: "remove this page donation-policy"). Page and test deleted;
  `/donation-policy` redirects permanently to `/terms` (`next.config.ts`); gone from the footer's legal row, the
  sitemap, the terms' §3 and the donation success page's help card; the plain `LegalPage` template (no other user)
  removed. The terms still cover giving, receipts and 80G (§3–§5); the page's FCRA and restricted-gift lines are on
  no page now. AGENTS.md §11 items 13, 43, 44, 46 amended; `DESIGN.md`; SECURITY.md checklist. Web **1213/1213**; tsc,
  eslint, Prettier clean; redirect, footer and sitemap checked on the dev server (2026-12-02).
- **Upload edge cases tested; four fixed** (owner, 2026-12-01: "now test all the edge cases"). Fixed: an empty file
  is refused on the page; a photograph with no declared type is judged by its extension, so the page no longer refuses
  a JPG the server would take; ".mp4" alone reads as no extension on both sides (`extensionOf`); a QuickTime MOV
  renamed `.mp4` (brand `qt  `) is refused by `uploadCampaignVideo`. Tests (local, 2026-12-01): web **1216/1216**
  (+44: page check, video upload, `upload-edge-cases.test.tsx`); API `media.spec.ts` + storage/media units **71**
  (+2: 10 MB + 1 byte → 413, empty → 422); browser **`e2e/admin-upload-specs.spec.ts` 50/50** (25 tests × 2, desktop,
  isolated copy, `sailent_e2e`): every upload form's note, `accept`, HEIC and 10 MB + 1 refusals with no request sent,
  a dropped GIF said, an empty file, a good PNG previewed, a MOV refused and a real MP4 uploaded. **Pre-existing
  failure found, not changed:** `e2e/admin-media.spec.ts` "refuses an upload clearly when storage is not configured"
  (§9 #66).
- **Admin uploads say their formats, size limit and best dimensions** (owner, 2026-12-01: "kindly mention the size and
  the type of format also you decide the size and format that will good fit"). `lib/admin/upload-specs.ts` +
  `components/admin/upload-spec-note.tsx`, used by the media library, the cover picker (`spec` prop; product form
  passes `product`), the campaign form's cover, gallery and video, and the team form; `uploadProblem` refuses a wrong
  format or an oversized file in the browser before it is sent. Photographs JPG/PNG/WebP up to 10 MB (the API's rule,
  unchanged); campaign video now MP4 or WebM only, checked by its first bytes (`uploadCampaignVideo`). Decisions in
  AGENTS.md §11 item 48; SECURITY.md's video row updated. Tests: web **1172/1172** (+8 in forms, +20 specs, +6 video
  refusals); tsc, eslint, Prettier clean. **Not seen in a browser** (needs a staff sign-in). **Re-confirmed the open
  owner decision on video (audit item 2):** a video uploaded while `next start` runs is 404 until a restart, so uploads
  do not work on a running production server; Cloud Run's per-instance disk makes it worse.
- **Performance check (2026-12-01, local, read-only; owner: "check the performance of the website").** Production build
  of the uncommitted tree in an isolated copy (`next start` on 3200, against the running local API on 4000). Lighthouse
  could not run (the session's permission rules refused it: it downloads a package and starts Chrome without its
  sandbox), so Playwright read the browser's own timings, median of 3 loads. **Phone** (390×844, CPU 4×, Slow 4G):
  largest paint 1.5–2.5 s on every page but `/campaigns` (**3.3 s**: the banner's photo cluster is an SVG `<image>`,
  fetched at low priority behind the scripts); blocking time 0–7 ms; layout shift 0. **Desktop** (no throttling):
  every page under 0.4 s. Server: pages 5–15 ms, API 3–15 ms warm (local). **JavaScript: 255–290 KB compressed
  (850–960 KB to parse) on every public page** — React/Next ~110 KB, a 73 KB shared chunk of Radix and Vaul (the
  phone menu's drawer, in the header on every page; the `@sailent/ui` barrel is not in `optimizePackageImports`), and
  smaller shared code; the Tiptap editor and QR scanner stay admin-only. One render-blocking stylesheet, 41 KB
  compressed (267 KB raw), shared by public and admin. Images: optimised (AVIF/WebP), lazy below the fold, hero
  preloaded; fonts preloaded by `Link` header; static files cached a year, gzip on. No code changed by the check.
- **Stories page: no disc or leaf spray beside the featured story** (owner, 2026-12-01, with a screenshot: "remove
  this from the stories page"). Removed from `featured-story.tsx` (they showed from 1408px); `OutlineLeaves` removed
  from `stories-decor.tsx`, which nothing else used. Checked at 1440 and 1536px: none left. Story tests **6/6**; tsc,
  eslint, Prettier clean.
- **"View all / View more campaigns" and the pause control get the hover fill** (owner, 2026-12-01: "these button have
  the same animation"). `sweep-fill` on the home page's "View all campaigns" pill (`featured-campaigns.tsx`),
  `ViewMoreLink` and `RailPauseToggle` (brand-outline pill when tabbed to; shared by every autoplaying rail). The
  pills' `hover:brightness-95` removed; their arrow inherits the label colour. Hovered in the browser: 100% fill,
  label and arrow white. Web **1138/1138**; tsc, eslint, Prettier clean. AGENTS.md §11 item 47.
- **The hover fill runs left to right** (owner, 2026-12-01: "animation should be left to right in button").
  `sweep-fill` is anchored left (`tokens.css`), so the fill grows from the left edge; the comments, AGENTS.md §11
  item 47 and `DESIGN.md` say so. Captured mid-sweep in light and dark. Class names unchanged, so no snapshot changed.
- **Every unfilled bordered button fills from the right on hover** (owner, 2026-12-01, with screenshots of About's
  "Explore our programs" and "Meet all team members": "all the background are not colored have the same hover effect
  like doantion button"). One utility, `sweep-fill` (`packages/ui/src/styles/tokens.css`); `Button`'s `secondary` and
  `outline` variants and 27 hand-made buttons use it (list in AGENTS.md §11 item 47). Found by a browser audit of the
  public pages at 1440 and 390px (every bordered `a`/`button` with no fill); the donor dashboard and admin from the
  source, not seen in a browser (they need a sign-in). Left out on purpose: amount chips, cause tiles, filters and
  tabs (a fill would read as selected), tags and badges, the admin's dashed add zones, red remove buttons and
  dashboard cards. Every public one hovered in the browser: 100% fill, label and icons white. Web **1138/1138** (three
  snapshots updated); tsc, eslint, Prettier clean.
- **Brand outline buttons fill from the right on hover** (owner, 2026-12-01, with a screenshot of "Donate now":
  "background change from right to left on every this kind of button"). `Button`'s `secondary` variant: a
  right-anchored brand background image grows from 0% to 100% width over 300ms and the label turns white; instant
  under reduced motion; `touch-target` untouched (no pseudo-element). `campaign-card.tsx` `CTA_MOTION` lists
  `background-size`, `color`, `border-color`. AGENTS.md §11 item 47; `DESIGN.md`. Web **1138/1138** (two snapshots
  updated for the classes); tsc, eslint, Prettier clean; axe `/` and `/campaigns`: only the known orange Donate label;
  captured mid-sweep and filled, light and dark.
- **Admin dashboard: a campaign stopped at its goal is not open** (owner, 2026-12-01: "change this also").
  `dashboard.service.ts`: "Campaigns open for donations" (`campaigns.open`) now leaves out an active campaign stopped
  at its goal (the public `status=open` rule); a new `campaigns.stoppedAtGoal` counts those before their end date (one
  past both is counted under `pastDeadline`, the checkout's order). The dashboard's "needs attention" list gains
  "active campaigns stopped at their goal (closed to donations)", beside the past-deadline line. The lifecycle bar's
  total still leaves both kinds out, as it did for past-deadline campaigns. Test: `donations.spec.ts` (dashboard
  figures between before/after database counts) — the file **93/93**; web **1138/1138**; tsc, eslint, Prettier clean.
- **A campaign stopped at its goal now says so; the foreign-payment line softened** (owner, 2026-12-01: "you foundout
  a bug fix it"; "we are not return any donationa fater donation kindly re write and make soften"). One rule,
  `goalStopReached` (`packages/validation/src/domain/lifecycle.ts`), now answers the checkout's refusal
  (`DonationsService`, same condition and words), `donationAvailability`'s new `goal-met` state (the API's campaign
  detail; list rows, which now carry `stopAtGoal`), the `status=open`/`closed` filters and the programmes'
  open-campaign count (SQL: `NOT (stop_at_goal AND amount_raised >= fundraising_goal)`). The web treats `goal-met` as
  closed: `CampaignClosedCard` "This campaign has reached its goal" (success tone, progress kept) in place of the
  donation card, no Donate on its card (`acceptsDonationsNow`), "Closed" in `campaignState`. Donation policy:
  "…marked as international in our records for our finance team to review." — no promise to return it (AGENTS.md §11
  item 46). Tests (local, 2026-12-01): validation **355/355** (5 new), web **1138/1138** (3 new), API
  `public-api.spec.ts` + `donations.spec.ts` **143/143** (5 new, against `sailent_dev`; neither writes settings);
  tsc and eslint clean in web, API and validation; Prettier clean. `@sailent/validation` rebuilt (`dist/`); the local
  API (`nest start --watch`) reloaded and returns `stopAtGoal`. Not run: the isolated e2e suite.
- **Donation policy: four statements rewritten to what the platform does** (owner, 2026-12-01: "yes you can rewrite the
  statmenet that you point out"). Foreign payments (no checkout block; the admin marks Razorpay's international flag;
  the "we will contact you to return it" line was softened the same day, at the owner's word), the goal (`stopAtGoal` refuses before the
  Razorpay order; otherwise a campaign stays open), restricted gifts (none beyond campaign and items), 80G details
  (PAN and postal address; the donation's name should match the PAN; checkout or `/donation/<ref>/claim-80g`). Date
  now "1 December 2026". AGENTS.md §11 item 46; §9 #65 closed. **Found while checking, not fixed:** a campaign with
  `stopAtGoal` that has reached its goal still shows the "Goal reached — This campaign is still accepting donations"
  banner (`donation-builder.tsx`, `goalReached` ignores `stopAtGoal`), while the API refuses the gift; **fixed the
  same day** (above). Donation policy tests 3/3.
- **Three corrections: the account line, the "Last updated" promise, the Donation policy's notice** (owner, 2026-12-01:
  "kindy correct these 1, 2,3 points", answering the three open questions). (1) The privacy policy's "Your account"
  line, `apps/web/PRODUCT.md`, AGENTS.md §11 items 27/43 and the `/sign-up` comment no longer say an event
  registration opens an account (checked in `event-registrations.service.ts`: a guest registration stores the email on
  the registration with no donor). (2) Privacy policy §11 and terms §12 no longer promise "a revised 'Last updated'
  date": "The new version will be posted on this page." (3) The Donation policy is approved: `LegalPage` gained
  `approved`; no draft notice; its date stays (AGENTS.md §11 item 46; SECURITY.md checklist ticked). Its text was not
  changed; four statements in it are not made true by the platform (§9 #65), reported to the owner. Tests: privacy
  9/9 and terms 6/6 now also check that no "Last updated" text and no event-registration account line appear
  anywhere on the page; new `donation-policy/__tests__/page.test.tsx` 2/2.
- **The palette and type: violet leads, with marigold and orange** (owner, 2026-12-01: "only green color use the most
  my prefernce is yellow, voilet, orange"; chose "Violet leads", "Keep logo as is", "Distinct heading font"; `AGENTS.md`
  §11 item 45, superseding item 12's green and item 10's "Inter only"). `packages/ui/src/styles/tokens.css`: the
  `--brand-*` scale is violet (hue 293, `--brand-600` #6A3CC4); new marigold `--highlight*` and orange
  `--action-soft`/`--action-ink` tokens; violet-tinted neutrals; 12px `--radius` (admin 6px); a soft violet-tinted
  card shadow at rest; dark theme on violet-black. `app/layout.tsx` loads Bricolage Grotesque for headings
  (`--font-heading`; admin keeps Inter). Progress bars, the `brand` badge and eyebrow pills are marigold; the home
  hero's text panel and the newsletter band are deep violet (`--brand-900`); icon rows cycle violet / marigold /
  orange (home impact figures and "What we do", the campaign card's assurances, the sign-in pills); the campaigns
  banner's mint washes and leaves and the "Active" status badge moved to violet and marigold; `lib/brand-colours.ts`
  mirrors the new values. Green is left in the logo, success marks and the dashboard's "Your impact" leaf. Checks
  (local, 2026-12-01): web unit **1132/1132** (three snapshots updated for the intended colour classes), tsc and
  eslint clean, Prettier clean on the changed files; axe on 13 public pages light and 7 dark: only the known orange
  Donate label (3.17:1, item 12's recorded decision); sign-in and sign-up first step still end inside 1280×720
  (measured without submitting; sign-up on 390×664 and 360×640 phones needs a short scroll, as before — the font
  change adds 0px). **Not run:** the isolated e2e suite. `.impeccable/design.json` (the design tool's sidecar) still
  holds the old values.
- **Privacy policy and terms: no "Last updated" date** (owner, 2026-12-01: "remove this from both page"). Removed from
  both intro cards; `LegalCardsPage` dropped its `updated` prop. **Open, asked of the owner:** privacy policy §11 and
  terms §12 still promise "a revised 'Last updated' date" on an update; both texts are approved, so they were not
  changed. Page tests 15/15; tsc, eslint, Prettier, axe clean. AGENTS.md §11 items 43–44 and `DESIGN.md` amended.
- **Privacy policy and terms: cards a fifth wider** (owner, 2026-12-01). `LegalCardsPage` `max-w-[53rem]`: 768px
  cards on a laptop (were 640px); full width on phones and tablets. Measured at four widths, no sideways scroll; page
  tests 15/15; tsc, Prettier, axe clean. AGENTS.md §11 item 44 and `DESIGN.md` amended.
- **Footer: "Blog" after "About us" in the Information column** (owner, 2026-12-01). `footerNav` in
  `lib/site-config.ts`; desktop and phone footers. AGENTS.md §11 item 13 amended. tsc, eslint, Prettier clean; seen at
  390 and 1440px. Suites not re-run for this one-line change.
- **Terms of use approved; draft notice removed** (owner, 2026-12-01: "remove this", of the notice). `approved` set on
  `/terms`; recorded as approval in AGENTS.md §11 item 44 and the `SECURITY.md` checklist. The Donation policy keeps
  its notice (not approved). Terms tests 6/6; tsc, eslint, Prettier clean.
- **Terms of use rewritten to the owner's structure, in the privacy policy's design** (owner, 2026-12-01, pasting a peer
  NGO's terms). `app/(public)/terms/page.tsx` on `LegalCardsPage`: an intro card ("Simple, honest terms for giving."),
  the draft notice, fourteen numbered section cards. Wording checked against the code (out: NGO partners, campaign
  submissions, volunteers, suggested amounts, WhatsApp, logistics, analytics, the source organisation; the old false
  event-waitlist line). "Your 80G claim", not certificate (§10). **§7 refunds are the owner's own terms** (§10's refund
  rule now met; AGENTS.md §10 amended), plus the paid-event refund the platform makes. `WriteToUs` shared with the
  privacy policy. **Still a draft** (not approved). AGENTS.md §11 item 44; SECURITY.md (Razorpay refund page: confirm
  whether a terms section suffices); `DESIGN.md`. Tests: new `terms/__tests__/page.test.tsx` **6/6**; privacy policy
  9/9; web **1132/1132** (133 files); tsc, eslint, Prettier clean; axe on the three legal pages clean. No isolated
  Playwright run. **Open from earlier the same day:** the privacy policy, `apps/web/PRODUCT.md` and AGENTS.md §11 item
  27 say an event registration opens an account; it does not (a guest registration creates no account and is not
  linked to one). **Corrected later that day with the owner's approval** (see "Three corrections" above).
- **Sign-in and sign-up: no logo; a designed welcome** (owner, 2026-12-01: "remove the logo from the both page design
  this text"; chose "Big heading + 3 pills"). `AuthWelcome` (`auth-shell.tsx`): the logo mark added that morning is
  gone; "Welcome to" small and grey, "Sailent Foundation" 56px bold on two lines from 1024px, the tagline as three
  green-tint pills with dots. Re-measured: both pages fit 1280×720, 1366×657 and 1440×789 with the development banner;
  sign-up on 390×844 fits in production. AGENTS.md §11 item 27 and `DESIGN.md` amended. Web **1126/1126**; tsc,
  eslint, Prettier clean; axe clean. No isolated Playwright run for this change.
- **Sign-in and sign-up fit one screen** (owner, 2026-12-01: "make sure both login and signup screen should be in same
  screen dont need to scroll"). The conflict with AGENTS.md §11 item 27 (the welcome stacked above the card) was named
  before acting. `auth-shell.tsx`: from 1024px the welcome stands beside the card; below that it stays above, smaller.
  Both forms tighter (44px fields, 22px heading, smaller gaps); sign-up's code step folds the details into "Code sent
  to …"; the in-card privacy line removed. Measured with the development banner: both pages and steps fit 1280×720,
  1366×657 and 1440×789; sign-up at 1024×640 is 15px over (banner only). Phones: sign-in fits; sign-up fits 390×844 in
  production, scrolls a little on smaller phones. New e2e: both pages fit 1280×720 at both steps (desktop). Web
  **1126/1126**; tsc, eslint, Prettier clean; E2E `dashboard.spec.ts` signed out **50 passed, 6 skipped** (four
  projects), signed in **13/13** (desktop). AGENTS.md §11 item 27 and `DESIGN.md` amended.
  - **Local data repaired (2026-12-01).** The full API suite run earlier the same day (`pnpm --filter @sailent/api
    exec vitest run`, against the local `sailent_dev`) left test values in four organisation settings rows (contact,
    social, registration details, plus `organization_name` / `donation_minimum_paise` rewritten to the same values):
    the site footer showed "1 Test Road, Pune". `settings.spec` and `cms-communications.spec` each save and restore
    those rows, and running in parallel one restored the other's test values (the same race that failed
    `settings.spec` once in that run). **Restored** with a local-only script from the first `settings.update` audit
    entries of that run (the values just before it; the PAN, redacted in the log, from the owner's About page
    screenshot): phone 8851440681, Meena Bazar, Motihari, Bihar 845401, the press email, no social links, the
    registration details and 80G validity. Read back and confirmed; the contact page and `GET /settings/public` show
    them again. **Next agent: after running the whole API suite against `sailent_dev`, check
    `settings.organization_contact` before assuming the site data is the owner's** (§5).
- **Sign-up form, and the logo on sign-in and sign-up** (owner, 2026-12-01: "for this Welcome to Sailent Foundation
  redesigned with logo also complete the sign up page with field name, email , phone"; chose "Logo mark on top",
  "Email code first", "Same screen, sign in", and approved the privacy policy's changed line). The conflicts with
  AGENTS.md §11 item 27 ("no logo block"; the 2026-10-08 "no separate sign-up") were named before acting; item 27 is
  rewritten.
  - **API:** `POST /auth/donor/signup/request` (name, email, Indian mobile; emails a `donor_signup` code; three per
    address per 15 minutes shared with sign-in, three per client) and `POST /auth/donor/signup/verify` (the code with
    the three details; creates the donor with `source = 'signup'` and a session). Nothing is stored about the
    account before the code is verified. An existing address: same answer, a sign-in code, signed in unchanged. A
    new address: fixed wording, no name. Sign-in's code check is now the shared `consumeDonorCode`. No migration.
  - **Web:** `components/auth/sign-up-form.tsx`, `/sign-up` page, `requestSignUpCode` / `verifySignUpCode` in
    `lib/auth/donor-actions.ts`; the logo mark in `auth-shell.tsx`; sign-in's "has an account" wording.
  - **Docs:** AGENTS.md §11 items 27 and 43; `apps/web/PRODUCT.md` (accounts); SECURITY.md (a "Donor sign-up" row);
    ARCHITECTURE.md; `DESIGN.md` ("Sign-in and sign-up"; the orange "Donate now" on `/sign-up` is gone).
  - **Tests:** API `signup.spec.ts` **10/10** (new), `auth.spec.ts` **19/19**, `account-security.spec.ts` **35/35**;
    worker **103/103**; web **1126/1126** (132 files); typecheck and lint across the repository 15/15 each. E2E
    (isolated copy, fresh build): `dashboard.spec.ts` signed out on four projects **48/48** (with a new end-to-end
    sign-up), signed in on desktop **13/13**. axe on both pages clean. Full API suite (local, 2026-12-01): **1331 passed, 3 failed, 9
    skipped** (54 files). None of the three is in sign-up or sign-in: (1) `database.spec` "leaves the statutory
    registration numbers unset" — the local database holds the registration details entered in Admin → Settings;
    (2) `donations.spec` "stores the donor's PAN masked" — its check that the receipt row does not contain "1234" (the
    test PAN's digits) also matches the organisation phone "+91 20 4000 1234" that `cms-communications.spec` (line
    224, since `84e77ad`, 2026-10-07) saves in settings, so it fails whenever that runs first: a brittle assertion,
    not a leaked PAN (the row shows `ABCDE••••F`); (3) `settings.spec` "still refuses a staff member without
    settings.update" — passes when run alone; order-dependent in the full run. Tests were not altered.
  - **For the owner:** sign-up can now email a code to any address (with the limits above), as event registration
    already could; deploying it needs Resend configured, as sign-in does. The `/sign-up` page no longer has the
    orange "Donate now"; AGENTS.md §11 item 39's list of "Donate now" buttons still names `/sign-up` (§9 #64).
- **Privacy policy approved by the owner; draft notice removed** (owner, 2026-12-01: "remove this approve the privacy
  policy content"). `LegalCardsPage` gained `approved` (default off), set on `/privacy-policy`; the notice is gone
  there and stays on Terms of use and Donation policy. Recorded in AGENTS.md §11 item 43 (a change to what the
  policy states needs the owner's approval again) and the `SECURITY.md` checklist. Still open: the organisation
  email in Admin → Settings; no retention periods are stated (the owner approved it so). Tests 9/9; web
  **1122/1122**; tsc, eslint, Prettier clean; axe clean.
- **Privacy policy: two lines removed; no underline on its links** (owner, 2026-12-01: "remove this" of "Past volunteer
  applications" and "Hosting, database, file-storage and error-monitoring providers"; "remove the under line of
  contact page"). Both list items are gone. `LEGAL_LINK` is now brand green and semibold, underlined only under the
  pointer. **For the legal review:** the foundation still holds past volunteer applications and still uses hosting,
  database, storage and error-monitoring providers; the policy no longer says so. AGENTS.md §11 item 43 amended.
  Tests 8/8; web **1121/1121**; tsc, eslint, Prettier clean; axe clean.
- **Privacy policy: a shorter intro card** (owner, 2026-12-01, with a screenshot of the card: "kindly fix this design
  and the content is to much"). The intro card is now a badge row ("Privacy policy" with "Last updated 1 December
  2026" beside it), the one-line h1 "We collect only what we need.", and one sentence ("We never sell your data, and
  we share it only with those who need it to make your donation work."): about 225px tall at 1440px against about
  425px. The four-line heading's list (donation, receipt, 80G claim) is in sections 1 and 2. **Note:** "we never sell
  your data" keeps the source's commitment in the foundation's name (see the entry below). AGENTS.md §11 item 43 and
  `DESIGN.md` amended. Tests 8/8; web **1121/1121**; tsc, eslint, Prettier clean; axe clean; seen at 320, 390, 768
  and 1440px.
- **Privacy policy: the owner's card design** (owner, 2026-12-01, with a reference image: "like this design"). **Current
  state of `/privacy-policy`; it replaces the single card in the entry below.** New `LegalCardsPage` in
  `components/sections/legal-page.tsx`: an intro card in the soft brand tint (badge "Privacy-first giving", **the
  promise as the h1**, two sentences, "Privacy policy · Last updated: 1 December 2026"), the draft notice, then each
  of the eleven sections in its own standard card with a brand-green heading and unbulleted, indented lists. Green,
  Inter and sentence case for the reference's purple, amber and Title Case; no grid, wash or resting shadow. No grey
  hero band on this page. `LegalPage` (Terms, Donation policy) looks as before; its `card` option was removed. The
  words are unchanged. AGENTS.md §11 item 43 and `DESIGN.md` ("Privacy policy") amended. Web **1121/1121** (131
  files); the policy's tests **8/8** (intro card; eleven section cards; draft outside them); tsc, eslint, Prettier
  clean; axe on the three legal pages: no violations; seen at 390, 768 and 1440px and in dark mode. No isolated
  Playwright run. **Note:** the h1 is now the promise, not "Privacy policy" (the name is the line under it and the
  document title).
- **Privacy policy: the content in a card** (owner, 2026-12-01: "in privacy policy page content wrap in card").
  `LegalPage` has a `card` option, on for `/privacy-policy`: the "Last updated" line and the eleven sections in one
  standard card (hairline, 16px corners, no shadow), the draft notice above it. **Terms and Donation policy are not
  in a card** (the owner asked for this page; one prop to match them). AGENTS.md §11 item 43 amended. Web
  **1120/1120** (131 files; one new test); tsc, eslint, Prettier clean; axe on `/privacy-policy` and `/terms`: no
  violations; seen at 390, 768 and 1440px and in dark mode. No isolated Playwright run for this change.
- **Footer: "Privacy policy" in the Information column** (owner, 2026-12-01, with a screenshot of the column: "in
  footer here add that privacy policy page link"). `footerNav` in `lib/site-config.ts`: About us, Contact us,
  Privacy policy, on the desktop and phone footers. The legal row under the footer still lists it too (not asked to
  change), so the footer links to the policy twice. AGENTS.md §11 item 13 amended. tsc, eslint, Prettier clean; seen
  at 390 and 1440px. No test names the Information column's links; unit and Playwright suites not re-run for this.
- **The privacy policy rewritten to the owner's structure** (owner, 2026-12-01, pasting a peer NGO's policy: "this is the
  content a ngo use i want use that kindly tweak the contetnt if needed then keep it in privacy policy page").
  `app/(public)/privacy-policy/page.tsx`: the source's opening promise and eleven numbered sections, **in words checked
  against this codebase**, not the source's. Taken out (the site does not do it): other NGOs' campaign requests and
  "NGO partners", a "platform support amount", SMS and WhatsApp, logistics, analytics and marketing cookies. Changed
  for AGENTS.md §10: "send your 80G certificate" → "record your 80G claim" (Form 10BE is the Income Tax Department's);
  no refund wording. Added (the site does it): sign-in by emailed code, event registrations and passes, the contact
  form with its mobile number, the newsletter, a profile photograph, past volunteer applications. **No retention
  period is stated** (the old page's eight years, three years, fourteen months and thirty days came from nobody).
  Who to write to is the email in Admin → Settings (`getOrganisationRecords`), else the contact page; **the local
  database has no organisation email entered, so the policy currently points to the contact page.** `LegalPage`
  gained labelled list items, rich paragraphs and `after` paragraphs; Terms and Donation policy render as before.
  AGENTS.md §11 item 43 (new); SECURITY.md (analytics row, checklist); §9 #25 and #62 closed.
  - **Checked against the code:** no analytics or advertising script in `apps/web` (`NEXT_PUBLIC_GA_MEASUREMENT_ID`
    is declared and unused); cookies are the two sign-in session cookies, theme is a `localStorage` key; email only
    (no SMS code path); Razorpay; PAN stored as ciphertext and returned masked; IP and user agent in audit and
    session rows, IP with contact messages and newsletter consent; avatar upload open to donors; recent supporters
    shown by name unless anonymous.
  - **For the owner:** it is still marked "Draft" and needs the organisation's approval with legal advice; decide
    the retention periods; enter the organisation's email in Admin → Settings; the "under 18" clause and "we never
    will" are the source's and now the foundation's commitments. **Not verified:** which roles can see a full PAN in
    the admin (the page says only "restricted by role"), and whether Form 10BD is filed in practice.
  - **Tests:** new `privacy-policy/__tests__/page.test.tsx` **6/6**; web **1119/1119** (131 files); tsc, eslint,
    Prettier clean. axe (the e2e suite's tags) on the dev server: no violations. Seen at 390 and 1440px. No isolated
    Playwright run for this content change.
- **No FAQ page** (owner, 2026-12-01: "dont want that faq page remove"; chose "Public page only" over also removing
  Admin → FAQs). Removed: `app/(public)/faq/page.tsx` and its loader `lib/content/faqs.ts`; the footer's "FAQ" link
  (`lib/site-config.ts`); "View all FAQs" on a campaign's FAQ heading (`campaign-faqs.tsx`); the sitemap entry. `/faq`
  redirects permanently to `/contact` (`next.config.ts`). **A campaign's own FAQs stay on its page.** **Admin → FAQs
  stays, and what is written there is shown nowhere on the site**: the screen now carries a notice saying so and no
  longer mentions `/faq`; the `faqs` table, `GET /faqs`, `admin/faqs` and the `faq.*` permissions are unchanged.
  `lib/mock/faqs.ts` stays (a test reads it). AGENTS.md §11 item 42 (new) and item 13 (footer); ARCHITECTURE.md,
  PROJECT.md and DATABASE.md amended; three older documents under `docs/` still describe `/faq` (§9 #63).
  - **Tests:** web **1113/1113** (130 files); tsc, eslint, Prettier clean. Dev server: `GET /faq` → 308 `/contact`;
    no link to `/faq` on five pages checked; not in the sitemap.
  - **E2E (isolated copy, fresh build, `db:prepare-e2e`):** `admin-cms.spec.ts` desktop **11 passed, 2 failed** (the
    two new FAQ tests pass; the failures are the known "Campaign Gallery" and "Forgot your password?" ones, §9 row
    38). `journeys.spec.ts` quality, accessibility, contact and h1/title sweeps, four projects: **72 passed, 12
    failed** — all twelve are `color-contrast` on the white-on-orange Donate button (3.17:1; the owner's recorded
    exception) on `/`, a campaign and a story; confirmed by reading the failing node on each page; `/contact` has
    none. `anchors.spec.ts`: 6 passed, 1 skipped, 1 failed ("moving focus into the stuck site header", desktop) and
    passed on re-run. `campaign.spec.ts` + `shell.spec.ts` desktop: **26 passed, 7 failed** — three contrast checks;
    "Staff sign-in" (known, §9 row 38); and **three campaign tests that look for "Other ways to support" / the
    custom-amount field in the donation card** (`campaign.spec.ts:43`, `:80`, `:210`), which this change does not
    touch and which were not found on the known-issues list: `donation-builder.tsx` now shows that panel only when a
    campaign has no products. **Not investigated further; for the owner or the next session.**
- **Contact page: no underline on the email and phone number** (owner, 2026-12-01: "remove the underline from the
  email and mobile"). `VALUE_LINK` in `app/(public)/contact/page.tsx`: brand green and semibold, no underline at rest,
  underlined under the pointer. They stand alone in their labelled panels; links inside running text keep theirs.
  AGENTS.md §11 item 41 and `DESIGN.md` amended. axe (the e2e suite's tags) against the dev server at 1280, 390 and
  320px: no violations; eslint and Prettier clean. The isolated Playwright run was not repeated for this change.
- **Contact form asks for a phone number (migration `0042`); narrower cards; no FAQ line** (owner, 2026-12-01: "add
  Phone Number * instead of this" — of the "What is this about?" menu — "remove this Looking for something specific?
  See the frequently asked questions. also 20 percent less width of both card"; chose "Indian mobile" for the rule).
  **Current state of `/contact`, on top of the two entries below.**
  - **Phone number, end to end.** `contact-form.tsx`: a required "Phone number" beside Email; the subject menu is
    gone and the web action files new messages as `general`. `contactSubmissionSchema` requires `phone` (the shared
    `phoneSchema`: an Indian mobile, with or without +91 or a leading 0); `submitContact` stores the ten digits.
    **Migration `0042_contact_message_phone`** (hand-written; journal entry; `schema/communications.ts`):
    `contact_messages.phone varchar(10)`, nullable for older messages, with a CHECK. The worker's staff email shows
    "Phone:"; Admin → Messages shows a `tel:` link. The form's line now reads "We use your name, email and phone
    number only to reply to this message."
  - **`0042`: applied to local `sailent_dev` on 2026-12-01 (`pnpm db:migrate --target=local`; column and CHECK
    confirmed by a read-only query) and to `sailent_e2e` by `db:prepare-e2e`. NOT applied to production.** A person
    must apply it before the code is deployed (`DEPLOYMENT.md` §6b; `SECURITY.md` checklist); without it every
    message from the form fails. Deploy API, worker and web together.
  - **Narrower:** from 1024px the two cards take 80% of the page width, centred, never under 52rem (1088px against
    1360px at 1440px wide; the full 20% from about 1120px wide, less below). Email and phone pair when the form card
    is at least 22rem wide. Heights now: 612px at 1440px, 656px at 1280px, 679px at 1024–1143px (narrower cards wrap
    more).
  - **The FAQ line under the details is removed**; the card ends with "Follow the work".
  - **For the owner:** (1) apply `0042` to production before deploying; (2) the privacy policy describes donations
    only and does not say what the contact form collects, or for how long messages are kept (§9 #62): wording to
    decide; (3) the rule accepts Indian mobiles only, so a landline or a number abroad is refused (the owner's choice).
  - **Tests:** validation **350/350**; API `cms-communications.spec.ts` **45/45** (new: no phone or a bad one is a 422
    and nothing is stored; the database refuses a malformed number; staff see the number); worker **102/102**; web
    **1113/1113** (130 files). Typecheck and lint clean across the repository (15/15 tasks each); Prettier clean.
    E2E (isolated copy, fresh build, `db:prepare-e2e`): `journeys.spec.ts -g contact` **12/12** on all four projects;
    one-h1 and unique-title sweeps **2/2**; `admin-cms.spec.ts` desktop **10 passed, 2 failed** — the contact form
    test passes; the two failures are the known ones against changed admin wording ("Campaign Gallery", "Forgot your
    password?"; §9 row 38). **`database.spec.ts` 30/31 locally:** "leaves the statutory registration numbers unset"
    fails because the local `sailent_dev` holds registration details entered in Admin → Settings (local data, not
    this change; the test was not altered). The full API suite and the full Playwright suite were not run.
    Checked by eye at 320, 390, 768, 1024, 1143, 1280 and 1440px and in dark mode.
- **Contact page: a stronger heading, shorter cards, lifted** (owner, 2026-12-01, on seeing the reference layout below:
  "first the header text design or it should be more something and also the crads height make 20 percent less in
  height also make the card more upfront"). **Current state of `/contact`, on top of the entry below.** The h1 is one
  two-tone line at `text-display-lg` ("Get in touch." in ink, "We're here to help." in the brand green, as About's
  and Programs' section headings; two lines on a phone) over "For donations, receipts, partnerships or documents. We
  answer within three working days." Both cards are about a fifth shorter (606px against 760px at 1440px wide; 715px
  against about 870px at 1024px): tighter panels, a detail and its note on one line where there is room, the address
  on one line, 44px fields, a three-line message box that still grows. Both cards are `Card variant="elevated"` (a
  shadow at rest, this page's own exception as on the sign-in card) and start 25px higher. **"More upfront" was read
  as standing forward from the page and sitting higher; the owner has not yet confirmed that reading.** AGENTS.md
  §11 item 41 and `apps/web/DESIGN.md` amended. Web **1112/1112** (130 files); tsc, eslint, Prettier clean. E2E
  (isolated copy, fresh build, `db:prepare-e2e`): `journeys.spec.ts -g contact` **12/12** on all four projects; the
  one-h1 and unique-title sweeps **2/2** and the `admin-cms.spec.ts` contact-form test **1/1** on desktop. Checked by
  eye at 320, 390, 768, 1024, 1280 and 1440px and in dark mode. **Noted:** `DESIGN.md`'s Plain Heading Rule ("no
  highlighted words inside headings") does not describe About, Programs or now Contact, whose headings carry a green
  phrase (§9 #61).
- **The contact page in the owner's reference layout** (owner, 2026-12-01, with a screenshot of a peer's contact page:
  "i want of the contatc page design layout like this"). **Current state of `/contact`; it replaces the two entries
  below.** A centred "Get in touch" with one line; from 1024px a details card beside the form card, one height.
  Details card: the foundation's name with the logo mark in a soft panel, each detail in its own panel with a round
  green-tint icon, "Follow the work" in a soft panel, one line to the FAQ. Form card: "Send a message" badge, "Tell us
  how we can help", 48px fields with leading icons, email and subject side by side, a donor note panel, full-width
  "Send message →". Below 1024px: heading, form, details. In the site's brand (green, Inter, sentence case, hairline
  cards, no glow, shadow or orange), as items 30 and 32 adapted their references. **Not taken from the reference:**
  its "Phone number" field (the form and API hold no phone number; adding one is a schema decision for the owner) and
  its LinkedIn button. The panels inside the details card and its icon discs are this page's own exception to
  `DESIGN.md`'s No Nesting Rule (AGENTS.md §11 item 41, rewritten; `DESIGN.md` "Contact page" rewritten). The
  badge moved to `components/sections/hero-eyebrow.tsx` so the client form can use it; `interior-hero.tsx` imports
  it. Tests: `contact-form.test.tsx` 4/4 and the `journeys.spec.ts` contact test updated for the new heading and
  layout. Web **1112/1112** (130 files); tsc, eslint, Prettier clean. E2E (isolated copy, fresh build,
  `db:prepare-e2e`): `journeys.spec.ts -g contact` **12/12** on all four projects; `admin-cms.spec.ts` contact-form
  test **1/1**; About, Events and programme page checks **6/6** (desktop). Checked by eye at 320, 390, 768, 1024,
  1280 and 1440px, in dark mode, with field errors and after sending. Not done: the `.impeccable` design sidecar was
  not refreshed after the DESIGN.md edits (`/impeccable document`).
- **Contact page: the heading and details in a card too** (owner, 2026-12-01, with a screenshot of the left column:
  "kindly add these into card also"). From 1024px the heading and the details share one standard card beside the
  form's card: 24px apart (32px from 1280px), the same height. Below 1024px the heading stays on the page and the
  details are a card of their own under the form. The left card is drawn by two elements (the heading its top half,
  the details its bottom half, no row gap) so the page's order stays heading, form, details for reading and tabbing.
  The details' rows now set label beside value by the card's width (`@md`), so they stack at 1024px. AGENTS.md §11
  item 41 and `apps/web/DESIGN.md` amended. Web **1112/1112**, tsc, eslint, Prettier clean. Checked by eye at 320,
  390, 768, 1024, 1280 and 1440px and in dark mode. E2E (isolated copy, fresh build): `journeys.spec.ts -g contact` **12/12** on all four projects and the `admin-cms.spec.ts` contact-form test **1/1**. **Seen while checking:** after
  several saves a second apart, `next dev` (Turbopack) kept serving a stylesheet without the newest classes until the
  file's content changed again; a dev-server lag, not a fault in the code.
- **The contact page redesigned: "Split"** (owner, 2026-11-30: "according to the design pattern kindly make the
  contact page modern and elegant also … align with the wesbite design"; chose "Split" over a hero card on top or
  the Team page's editorial hero, and "Remove it" for the drawn map). `app/(public)/contact/page.tsx`: the inside
  pages' badge ("Contact us", `HeroEyebrow` — newly exported from `interior-hero.tsx`), "Get in touch" and the lead on
  the left with the organisation's details as a ruled list under them; the message form in the page's one card on
  the right from 1024px; one column below that, in the order heading, form, details. No tinted `PageHero` band,
  colour wash, icon tiles or resting shadow (AGENTS.md §11 item 38's language). The drawn "Illustrative map" is
  gone. `components/forms/contact-form.tsx`: name and email side by side by container query, the shared `Alert` and
  loading button, "Message sent" as a titled status; fields, checks, wording and `submitContactMessage` unchanged.
  The words on the page are the old ones, apart from the badge and "See the" before the FAQ link; the address is now
  two lines. `PageHero` is still used by FAQ, Search and the two newsletter pages (not restyled; a candidate if the
  owner wants them to match). AGENTS.md §11 item 41 and `apps/web/DESIGN.md` ("Contact page") added. Tests: new
  `contact-form.test.tsx` 4/4; web **1112/1112** (130 files); tsc, eslint, Prettier clean. E2E (isolated copy, fresh
  build, `db:prepare-e2e`): `journeys.spec.ts -g contact` **12/12** on all four projects (the new layout test, no
  horizontal scroll, axe) and `admin-cms.spec.ts` "the contact form stores the message…" **1/1**. Checked by eye at
  320, 390, 768, 1024 and 1440px, in dark mode, with field errors and keyboard focus. Not done: the `.impeccable`
  design sidecar was not refreshed after the DESIGN.md edit (`/impeccable document`).
- **About page: no PAN, 12A, 80G or CSR-1 numbers** (owner, 2026-11-30: "remove these from everywhere of public
  pages", with a screenshot of the four rows). `registrationFields` in `app/(public)/about/page.tsx` now lists the
  registered name, type, registration number, date and office only. **Kept, by the owner's choice the same day:**
  the receipt screen after paying (`donation-success.tsx`, AGENTS.md §11 item 15) and the receipt PDF (item 16)
  still print the PAN, 80G, 12A and registration numbers, and the About hero's "12A registration · 80G registration"
  facts and the event pass's "Section 12A & 80G Registered NGO" line stay (names, no numbers). The numbers are still
  served by `GET /settings/public` (checkout's 80G offer reads it). **CSR-1 is now shown nowhere public.** The
  Admin → Settings note on where the numbers appear was rewritten. `e2e/journeys.spec.ts` "about carries the
  identifiers…" now checks that the four rows are absent. E2E (isolated copy, fresh build, `db:prepare-e2e`; the
  copy was installed with `--no-frozen-lockfile` because of the lockfile issue below): `journeys.spec.ts -g about`
  **16/16** on all four projects. Web **1108/1108**, tsc, eslint and Prettier clean. The served
  `/about` contains none of the four labels or the values saved locally. Not changed: the seed's comment
  (`packages/database/src/seed/index.ts` ~294) still calls these "the identifiers the About page shows" (§9 #60).
- **No LinkedIn link anywhere on the site** (owner, 2026-11-30: "remove the linkedin icon link button", then chose
  "Everywhere on the site" over the footer only or a data-only change). `toOrganisation`
  (`lib/content/organisation.ts`) filters LinkedIn out of the organisation's social links. Every public page gets
  them from there: the desktop and phone footers, the header's phone menu, the contact page's "Follow the work" list
  and the root layout's structured data (`socialProfiles`). **Admin → Settings still offers a LinkedIn field, and a
  saved value is kept but not shown.** Whether to remove that field (`SOCIAL_NETWORKS` in
  `packages/validation/src/domain/communications.ts`) is left to the owner, because saving the form without it
  would delete the stored link. The demo links in `lib/demo-org.ts` no longer list LinkedIn. Team members' own
  profile links (`team-member-card.tsx`, text links from each member's record) are not affected. AGENTS.md §11
  item 13 amended. Tests: `organisation.test.ts` 7/7 (three new). Web **1108/1108**, tsc, eslint and Prettier clean.
  The served `/`, `/contact` and `/about` contain no "linkedin". Footer screenshots at 390, 768, 1024 and 1440px
  show Facebook, Instagram and YouTube. E2E not run (no e2e covers the footer's social links).
- **No LinkedIn button and no "See open campaigns" on a blog article** (owner, 2026-11-29: "remove the linkedin icon
  and the See open campaigns", with a screenshot of the share bar and the link under it). `share-article.tsx`: the
  bar is Facebook, X, WhatsApp and Copy link. `article-view.tsx`: the green "See open campaigns →" under the bar
  (the owner's choice of 2026-11-27) is gone, so the share bar is the last thing in the card. The site footer's own
  LinkedIn link is unchanged. AGENTS.md §11 item 32 ("End") and `apps/web/DESIGN.md` amended. Tests:
  `share-article.test.tsx` (four controls, no LinkedIn link, three network origins) and `article-view.test.tsx`
  (the bar is the footer's last child; no LinkedIn or campaigns link) — web **1101/1101**, tsc, eslint, Prettier
  clean. E2E (isolated copy, fresh build): `blog-article.spec.ts` (four 44px controls; three network links; no
  LinkedIn link in the article and no campaigns link on the page; the focus test now moves between WhatsApp and Copy
  link) **41 passed, 47 skipped, twice in a row** on all four projects; journeys' blog tests 6/6;
  `admin-blog-editor.spec.ts` 3/3. Checked by eye at 1440.
- **The blog article's share bar** (owner, 2026-11-29, with a reference image of a rounded bar — "Share This Story"
  and four round icon buttons: "for refrence i atched a image kindly make the share blog design like that").
  `components/blog/share-article.tsx` rewritten: a rounded panel (20px corners, hairline, the sunken ground) with
  **"Share this article"** on the left and round 44px white buttons on the right, their icons in the brand green
  (the reference's purple is its own brand colour), filling green on hover — **Facebook, X, LinkedIn, WhatsApp**
  as plain new-tab links (`rel="noopener noreferrer"`) to each network's share page with the article's canonical
  address (`canonicalUrl`), and **Copy link** ("Link copied" pill, else the link to copy by hand). On a phone the
  words sit above the buttons. No third-party script, frame, image or counter. It replaced the single Share button
  of 2026-11-27, so the phone's share sheet is no longer used here. **Two things beyond the reference, for the
  owner to keep or drop:** the X mark where the reference drew the old Twitter bird, and the fifth button, Copy
  link (kept so copying, which the old button did, was not lost). "See open campaigns →" now sits under the bar,
  right-aligned; the hairline above the end row is gone. `social-icons.tsx` exports `XLogo`. AGENTS.md §11 item 32
  ("End" rewritten; "Never" no longer bans a row of share buttons, still bans counts, sticky bars and network
  widgets) and `apps/web/DESIGN.md` amended. Tests: `share-article.test.tsx` rewritten (6: the group and its five
  controls, each network's encoded address, https origins only, nothing loaded from the networks, copy, blocked
  clipboard); `article-view.test.tsx` end-matter test updated — web **1101/1101**, tsc, eslint, Prettier clean.
  E2E (isolated copy, fresh build): `blog-article.spec.ts` — Copy link copies the address; the bar is a rounded
  panel in the column with five 44px round controls inside it at every project's width; each network link equals
  the expected address built from the page's own canonical link; the focus test now tabs between Copy link and
  the campaigns link — **41 passed, 47 skipped, twice in a row** on all four projects, axe included; journeys'
  blog tests 6/6; `admin-blog-editor.spec.ts` 3/3. Checked by eye at 1440 and 390, light and dark. **Not checked:**
  that each network's share page accepts the link (they need a signed-in account and the public address; locally
  the address is `localhost`).
- **The blog article's card is glass on a soft glow** (owner, 2026-11-29: "make the card design more elegant and modern
  and card and background of the acrd design make nexus like design"). No "Nexus" design exists in the repository or
  in earlier sessions and several templates carry the name, so the owner was asked and chose **"Soft glow and glass
  card"** over "Clean dashboard card" and sending a reference. `apps/web/src/styles/globals.css` gains two utilities
  used by `article-view.tsx` only: `article-glass` (the surface at 78%, 66% in dark, over a 20px backdrop blur; a
  light hairline; a soft neutral shadow and a fine top highlight) and `article-glow` (an empty `aria-hidden`
  element behind the card: brand green from the left and the info blue from the right — the logo's two colours —
  fading into the ground within about 46rem; lower in dark). The card's corners are 24px (20px on a phone); its
  width, padding and everything inside it are unchanged. **An owner-chosen exception for `/blog/[slug]` only** to
  DESIGN.md's no-colour-wash rule and "Only-What-Floats" (recorded in AGENTS.md §11 item 32 and DESIGN.md
  "Elevation"); not to be reused elsewhere without the owner. Fallbacks: a solid surface with no backdrop blur or
  under `prefers-reduced-transparency`; no glow in forced colours; neither card nor glow in print. **Contrast
  measured on the glass at its most tinted points** (pixels sampled from screenshots, 1440 and 390, light and dark):
  the summary, the line of record and the caption are at least 7.2:1, the title at least 14:1. Tests:
  `article-view.test.tsx` (the glass card; one decorative glow outside the card) — web **1100/1100**, tsc, eslint,
  Prettier clean. E2E (isolated copy, fresh build): `blog-article.spec.ts` pins the card at every width (1px edge,
  24px / 20px corners, a shadow, the blur, a ground that is not the page's), the glow (two gradients, full width,
  behind, no pointer events, hidden from screen readers, no sideways scroll) and a print with neither — **36
  passed, 44 skipped, twice in a row** on all four projects, axe included; the journeys' blog tests 6/6;
  `admin-blog-editor.spec.ts` 3/3.
- **The blog article is a card** (owner, 2026-11-29: "i want something like the content should be in card design and
  make the desig modern and elegant", with a screenshot of the plain column). `article-view.tsx`: the `<article>` is
  now the site's standard card (`card-standard`: white surface, hairline, no shadow at rest — DESIGN.md
  "Only-What-Floats"; 16px corners) centred on the page's tinted ground, at most 47.625rem wide (680px of text +
  40px of padding each side + the border, so from 1024px the lines still break where the admin editor's do);
  padding 40px from 768px, 32px from 640px, 20px on a phone. Inside it nothing moved: title, summary, the line of
  record, the photograph at the text's width, the body, then the hairline with Share / "See open campaigns". The
  photograph's `sizes` follow the card's inner width. In print the card is dropped (`print:border-0`,
  `print:bg-transparent`, `print:p-0`). `ARTICLE_PROSE` is unchanged. AGENTS.md §11 item 32 (new "The card" bullet)
  and `apps/web/DESIGN.md` amended. Measured at 320 / 390 / 640 / 768 / 1024 / 1440: text 246 / 316 / 542 / 638 /
  680 / 680px, one left edge, no sideways scroll; light and dark by eye. Tests: `article-view.test.tsx` (the card
  holds every part, standard card, no shadow, dropped in print) — web **1099/1099**, tsc, eslint, Prettier clean.
  E2E (isolated copy, fresh build): `blog-article.spec.ts` now pins the card at every width (1px border, 16px
  corners, no shadow, a surface that is not the page's ground, equal padding, centred, 680px of text from 1024px)
  and that print has no card — **36 passed, 44 skipped, twice in a row** on all four projects; the journeys' blog
  tests 6/6; `admin-blog-editor.spec.ts` 3/3.
- **No "Latest articles" under a blog article** (owner, 2026-11-29: "remove this section", with a screenshot of the
  end of an article: the Share / "See open campaigns" row and, filling most of it, "Latest articles"). Read as the
  "Latest articles" list; **the Share / "See open campaigns" row is kept** (the owner chose that link on 2026-11-27)
  and can go too if that was meant. `article-view.tsx` no longer renders it and
  `components/blog/latest-articles.tsx` is deleted; the page ends with the article's own footer. The API still sends
  `related` (unused by the page now; left). The Blog listing's side panel of the same name (`blog-sidebar.tsx`) is a
  different component and stays. AGENTS.md §11 item 32 ("Next reads: none") and `apps/web/DESIGN.md` amended. Tests:
  `article-view.test.tsx` — three tests of the list replaced by one that the page shows no other post even when the
  API sends three — web **1099/1099**, tsc, eslint, Prettier clean. E2E (isolated copy, fresh build):
  `blog-article.spec.ts` updated (no list at any width; the page ends with the article's footer; the print test no
  longer looks for the list) **36 passed, 44 skipped, three runs in a row**, the journeys' blog tests 6/6,
  `admin-blog-editor.spec.ts` 3/3.
  **A latent race in an existing test, exposed and fixed:** "a control focused from the keyboard under the header is
  scrolled out from under it" adds 3000px of body padding for scroll room and scrolled at once. Under reduced motion
  every property still transitions for 0.01ms (`tokens.css`), so the padding lands a frame later; the old list made
  the page tall enough that the clamped scroll still worked. The test now waits for its scroll room before
  scrolling. What it asserts is unchanged.
- **Blog article: "Plain single column"** (owner, 2026-11-29: "for blog page details i want simple design can you
  impliment this"; no image arrived with the message, so three choices were offered and the owner chose "Plain single
  column" over "Plain column, keep picture cards" and sending a reference). It replaces "Modern refresh" of the same
  day (the entry below). `article-view.tsx`: ONE centred 680px column for everything, nothing wider than the text —
  the title at `text-h1` (it was Display), the summary at 18px, one line of record (name · date · "N min read"; the
  initials disc is gone), the photograph at the text's width (16:9, 12px corners) with its caption, the body, the
  end, and `latest-articles.tsx` as plain rows of titles with dates (no picture cards). `ARTICLE_PROSE` (shared with
  the admin editor): headings back to 24 / 20 / 18px, the quote plain at 20px in the body's weight behind the 2px
  rule (a quote with its speaker is still one figure), images 32px apart. AGENTS.md §11 item 32 and
  `apps/web/DESIGN.md` rewritten. Tests: `article-view.test.tsx` updated to the new rules (one column, the line of
  record, the photograph at 680px, plain rows) — web **1101/1101**, tsc and eslint clean; e2e in the isolated copy:
  `blog-article.spec.ts` updated (every part shares the column's edge and width at 320–1440; the line of record;
  whole-row links with no photograph) **36 passed, 44 skipped** (once-only checks) on all four projects, the
  journeys' blog tests 8/8, `admin-blog-editor.spec.ts` 3/3 (the editor still shows what readers see). Screenshots at
  390 / 768 / 1024 / 1440 and dark.
  **Found, not from this change, not fixed:** `e2e/admin-blog.spec.ts` › "opens the blog list" looks for a link
  named "Write a post"; the committed page (`app/admin/(workspace)/blog/page.tsx`, unchanged here) says "Write
  article", so the test fails and the lifecycle test after it does not run.
- **No Donate page** (owner, 2026-11-29: "kindly remove the donate page i dont want it", then chose "Campaigns
  list"). Deleted `app/(public)/donate/page.tsx`, `components/donations/donate-flow.tsx` (its campaign picker) and
  `components/sections/how-donations-work.tsx` (used only there). Every "Donate now" that opened `/donate` now opens
  `/campaigns`: the header menu button (`primaryCta`), the homepage hero (`hero-section.tsx`, `home-hero.tsx`), the
  homepage bands (`home-bands.tsx`, `community-cta.tsx`), `/about`, the Stories band (`stories-cta.tsx`) and
  `/sign-up`. A success story whose campaign is gone shows the campaigns of its programme
  (`/campaigns?category=<programme>`). On the way: the programme page's "View all campaigns" used `?program=`, which
  the listing ignores, and now uses `?category=`. `next.config.ts` redirects `/donate` to `/campaigns` permanently
  (308, query kept; the old page read no parameters), and the sitemap no longer lists it. The checkout dialog is
  unchanged and opens from the campaign page only. Tests: `sitemap.test.ts` asserts `/donate` is absent; e2e
  `admin-cms` checks `/campaigns` in its place, `journeys` drops it from the no-scroll and axe lists and gains
  "the old /donate address lands on the campaigns, and Donate now goes there". `robots.ts` still disallows
  `/donate/checkout` and `/donate/status/` (routes that no longer exist; harmless, left). AGENTS.md §11 item 39 new,
  items 22 and 30 amended; `PROJECT.md` route list. Checked live: `/donate` → 308 → `/campaigns`; no link to
  `/donate` on `/`, `/about`, `/sign-up`, `/stories` or three stories; the 390px menu's "Donate now" lands on
  `/campaigns`. Web 1100/1100, tsc clean.
- **"In the spotlight": no white edges in dark mode** (owner, 2026-11-29: "in dark mode you can see the edages of the
  spotlight is white kindly fix it"). The two edge fades in `components/home/spotlight-section.tsx` were hard-coded
  `from-white`; they now use the container's own `surface` token (white in light, dark in dark). Checked light and
  dark at 1440 and dark at 390; `spotlight-section.test.tsx` 5/5.
- **The save heart is red** (owner, 2026-11-29: "kindly make the hear color red", on a campaign card). `HEART_DISC`
  (`components/dashboard/save-campaign-button.tsx`): `text-destructive` (outline when not saved, filled when saved)
  and a `destructive-subtle` hover, instead of the brand green; both tokens have dark-mode values. The donor's
  "remove" trash button is unchanged. New `save-campaign-heart.test.tsx` (2); web 1100/1100.
- **No "lives already impacted" strip under the homepage hero** (owner, 2026-11-29: "remove this section", with a
  screenshot of the four supporter photos and "6,232 lives already impacted across India"). Removed from
  `components/home/hero-section.tsx` with its `metrics` prop (the page and `section-renderer.tsx` no longer pass
  it); the figure is still on the homepage in "Our impact" (`ImpactStats`). Checked at 1440 and 390: hero, then
  Featured campaigns, no overflow. Web suite green.
- **Header menu without "Home", reordered** (owner, 2026-11-29: "remove the home button from the navbar and then re
  arrange the button campaigns, programs, team, stories, events, about"). `primaryNav` (`lib/site-config.ts`) is now
  Campaigns, Programs, Team, Stories, Events, Blog, About (owner, then: "about should be in last") — Blog, which
  the request did not name, kept before About. The
  logo is the link home (`BrandLockup`); the phone menu uses the same list. AGENTS.md (the header line in §11)
  amended. Checked at 1024/1280/1440 (one line, current page marked, no overflow) and the 390 menu; web suite green.
- **Search finds campaigns by their old short description again** (found by the e2e journey "searches through the
  API", 2026-11-29: "school" no longer found the school kits campaign once search read the title and the story
  only). The public listing's `q`, site search and the admin list now match the title, the stored
  `short_description` (never shown) and the story's words. `campaign-summary.spec` updated: the old text FINDS the
  campaign but never appears in an answer (10/10).
- **Found 2026-11-29, not fixed (owner's change):** commit `31069a6` added `"playwright": "^1.65.1"` to the root
  `package.json` without updating `pnpm-lock.yaml`, so `pnpm install --frozen-lockfile` fails — locally and in CI —
  until the lockfile is regenerated (`pnpm install`, commit `pnpm-lock.yaml`) or the entry is removed.
- **Report exports work again** (owner, 2026-11-29: "fix them these are not working", the Reports page's Donations,
  Donors, Campaigns and Impact records buttons). Cause: an export is `@Sensitive`, so the first click comes back as
  `/admin/reports?…&exportError=REAUTH_REQUIRED` and shows the password panel; on success the panel only
  refreshed that same address, whose flag shows the panel again — a loop, so no export ever downloaded. Fixed: the
  export route adds `dataset` to that redirect; the panel's `returnTo` is the reports page WITHOUT the flag and with
  `download=<dataset>`; `ReauthPanel` now goes to `returnTo` when it is another address (still refreshes when it is
  the same, as every other page uses it); the new `components/admin/export-download.tsx` starts that download once,
  says "Password confirmed. Your … export is downloading", and takes `download` out of the address so a reload
  never downloads again. Checked in the browser signed in: confirm → Donations CSV (13 rows) downloads by itself;
  then Donations 13, Donors 3, Campaigns 10, Impact records 0 rows (none in range); reload downloads nothing
  (files deleted after counting). Tests: web 1096/1096 (new `app/api/reports/export/__tests__/route.test.ts` 3,
  `components/admin/__tests__/reauth-panel.test.tsx` 3).
- **No "Impact metrics" on the admin Reports page** (owner, 2026-11-29: "remove this from reports page"). It summed
  the impact updates dated in the range by type (with how many were published) — but no admin page creates impact
  updates (local data: two seeded rows, August 2026), so it always read "No verified impact entries recorded in
  this range", and "verified" was wrong (it counted every row). Removed from
  `app/admin/(workspace)/reports/page.tsx` with its fetch, and the unused `impactReport` / `ImpactReport` from
  `lib/admin/api.ts`; the page's description no longer says "verified impact". Kept: the API's
  `GET admin/reports/impact` (and its test in `reports.spec`) and the "Impact records" CSV export. Web 1090/1090;
  checked signed in at 1440 and 390.
- **The programme page unslopped** (owner, 2026-11-29: ran the newly installed `unslop` skill, then "yes" to its
  audit and direction for `/programs/education`). AGENTS.md §11 item 38. Fixed: the header line and the About,
  challenge and approach texts were typed into the components for Education and invented for other programmes —
  now each is the record's own field (`Program.description` newly read from the API's `description`), and an empty
  part is left out; the three hard-coded "showcase" campaigns with made-up figures are replaced by the programme's
  real campaigns (one for Education locally), the section left out when there are none; no colour wash, blurred
  blobs or resting shadows; sentence-case "Program" badge with the programme's icon; headings at 600; one reading
  size; the districts from the record as the signature line; one outline button, only when there are campaigns;
  every section on the site's page width (it was 112px in at 1440). Tests: web 1090/1090 (new
  `program-detail.test.tsx`, 7); typecheck, lint, Prettier clean; screenshots at 390/768/1024/1440 and dark: all
  headings 600, no blur, no resting shadow, no uppercase, content aligned with the logo, no overflow. The e2e
  journey checks the three headings, which are kept (not run).
- **No breadcrumb trail on the public website** (owner, 2026-11-29: "i dont want this navigation in public website",
  with a screenshot of "Home › Campaigns › Skills for a Brighter Future"). Done: no visible trail on a campaign,
  programme, story or blog post, the contact, Donate and FAQ pages, the legal pages, or the inside-page heroes
  (About, Programs, Stories, Events, Team). `components/sections/breadcrumbs.tsx` and its test are deleted; the new
  `breadcrumb-data.tsx` (`BreadcrumbData`) keeps each page's BreadcrumbList structured data for search engines, as
  the campaigns and blog listings already did without a visible trail (the old component's rule that the data must
  match a visible trail is set aside by that precedent; say if search data should go too). The programme page's
  own hand-made trail is removed (it had no structured data). Spacing: the campaign page gains top padding (32px
  from `md`), and the Team hero loses the hairline that divided the trail from the heading (it was left stranded
  under the site header). The admin's breadcrumbs are unchanged. AGENTS.md §11 items 25 and 32 (and the Events
  header line) and `apps/web/DESIGN.md` amended. Tests: web 1083/1083 (`breadcrumb-data.test.tsx`; the hero,
  article and team tests now check that no trail shows and the data stays); e2e `blog-article`, `journeys` and
  `phase-9` updated, not run; screenshots of every page shape at 390 and 1440 (campaign also 768/1024, Team at
  four widths and dark): no trail, data present, no overflow.
- **FAQ questions divided again** (owner, 2026-11-29: "faq design are not seprated they are merge kindly fix it").
  The shared accordion's `list` frame (`packages/ui/src/primitives/accordion.tsx`; the campaign FAQs, `/faq`, the
  component gallery) drew its dividers with `divide-y`, which in Tailwind v4 is each row's bottom border, and the
  same frame set `border-b-0` on every row, so no line was drawn at all (since the Tailwind v4 move). Now each row
  keeps its own hairline and only the last drops it: the approved design (one card, divided rows) restored, nothing
  new. Checked in the browser: 1px hairlines under every question but the last, light and dark, campaign page at
  390/768/1024/1440 and `/faq`. Web 1082/1082; the accordion test now checks the rows' own borders instead of the
  `divide-y` class.
- **No "Our goal" card** (owner, 2026-11-29: "remove this section", with a screenshot of the card in "About this
  campaign"). Done in `campaign-about.tsx`: the card, its figures and its helpers (`Stat`, the end-date format) are
  gone; "About this campaign" is the media and the story (chapters, or the "Why this campaign?" card), followed by
  the stories section. `hasAboutContent` no longer counts a goal, the people helped or `beneficiaryContext`, so a
  campaign with figures but no story, media or public document has no About section and no "About" link. Still on
  the page: goal, raised, donors and progress on the donation card (and under the title below `lg`); no longer
  shown: the people helped and who the campaign serves. AGENTS.md §11 item 22 amended. Tests: web 1082/1082 (the
  goal-block tests replaced by checks that nothing of it is shown, and that figures alone are not About content);
  typecheck, lint and Prettier clean; screenshots at 390/768/1024/1440 and dark for a story in chapters
  (Skills) and one without (mobile-health-clinic-bastar).
- **No "URL" and no "Short description" in the admin campaign forms** (owner, 2026-11-29: "remove this from admin
  side i dont want this"; then chose **"Story's first lines"** and **"Campaigns only"**). Done:
  - both fields are gone from the edit and new-campaign forms; neither save sends `slug` or `shortDescription`
    (not even from a page opened before), and the edit fingerprint covers neither (`FORM_COLUMNS`);
  - a campaign's URL is made from its title when it is created and never changes from the form (the API still
    renames for other clients, with the redirect); `updateCampaign` refreshes the page by the slug the API answers
    with;
  - the top of the campaign page shows just the title (`campaign-hero.tsx`);
  - a campaign's `shortDescription` in every public answer — detail, listing, programme page, site search, saved
    campaigns — is the first lines of its story: `campaignStorySummary` (new, `packages/validation/src/domain/
    campaign-summary.ts`, ≤160 characters, cut on a word; the API's `common/utils/campaign-summary.ts` reads at most
    4,000 characters of each story). Link previews use it (the site's description when there is no story); so do the
    Donate page's list, saved campaigns, a success story's campaign box and the admin preview. Public and admin
    search look in the title and the story;
  - publishing a campaign no longer needs a short description (`assertPublishable`); programmes unchanged;
  - the admin-form labels are listed once, in `@sailent/validation` (`isCampaignFormLabel`); `campaign-copy.ts`
    uses it;
  - kept: the columns, the API's DTO fields, and what is stored (unused);
  - docs: AGENTS.md §11 item 22, `docs/campaign-management.md`, `docs/campaign-status-transitions.md`.
  Tests: validation 341/341 (new `campaign-summary.test.ts`, 13); web 1082/1082 (new: the forms have none of the
  three removed fields, neither save sends them, the page is refreshed by the API's slug, the header shows just the
  title, link previews); API 296/296 over 7 suites (new `campaign-summary.spec.ts`, 7: detail, listing and its search,
  programme page, site search, admin search, publishing with no short description; `campaign-edits` 51 — URL and
  short description moved to "ignored and kept"; `me` checks the saved list). Typecheck, lint and Prettier clean on
  the changed files; screenshots at 390/768/1024/1440 and dark (header, both forms, Donate page, admin preview).
  **Local data:** the seeded demo campaigns' stories are placeholder text, so their previews and Donate-page lines
  now read "Demo campaign narrative. Replaced with real copy before launch…"; "mountain" (story only an old form
  label) has none. **For production:** every campaign's preview text becomes its story's opening, so stories should
  open well before this is deployed.
  **Independent review (2026-11-29), fixed:** (1) a title with no Latin letters (Hindi, emoji) could no longer make
  a campaign — "Enter one explicitly" with no URL field: `SlugService.allocate` takes a `fallback` ("campaign-2026"
  for "शिक्षा 2026", "campaign-" and six random hex characters for an all-Hindi title), campaigns only; (2)
  paragraphs ran together ("The challenge Children…"): a full stop is added where one ends without; (3) inline
  patterns could take a second on a story full of unclosed markers: the summary reads at most the first 4,000
  characters (whole lines when cut; the API's lists read 4,001, so a list and the page agree) and every pattern is
  bounded; (4) search matched image and link addresses ("media", "https"): it reads the story without them
  (`CAMPAIGN_STORY_WORDS`); (5) the admin preview found a campaign through search: it now asks by exact URL (new
  `slug` filter on the admin campaign list); also code spans read before bold, character counts in code points,
  flags never cut in half, a form label between a quote and its speaker skipped as the page does, stray bold
  markers dropped, `docs/campaign-management.md`'s table repaired. Tests after the fixes: validation 21/21 in
  `campaign-summary.test.ts`; API 299/299 over the same 7 suites (`campaign-summary.spec` 10).
  **Not changed, for the owner:** a campaign can now be published with no story at all (its preview then uses the
  site's description); requiring a story to publish would be a new rule.
- **Campaign videos (YouTube/Vimeo) play** (owner: "Allow YouTube and Vimeo"): the CSP's `frame-src` now allows
  exactly `https://www.youtube-nocookie.com` and `https://player.vimeo.com` (`lib/security/content-security-policy.ts`,
  test added). Read at startup by `next.config.ts`: restart `next dev` to see it.
- **"Back to draft" fixed** (owner: "Fix it now"): the button posts to the general `POST admin/campaigns/:id/status`,
  which needs `status`; the action now sends it (`changeCampaignStatus`, the shared `StatusActions` sends the chosen
  `target`). Test `campaign-status-action.test.ts`.
- **Admin dashboard date filter** (to build after steps 4–5): only period figures follow the period (donations amount
  and count, donors who gave, new newsletter subscribers, messages received, recent donations); campaigns open,
  programmes, upcoming events and "Needs attention" stay live, labelled "Right now". Picker: presets (Today, Last 7
  days, This month — the default, Last month, This financial year Apr–Mar), a month chooser and a calendar range;
  India time; the period shown in words.
- **Offered, not decided:** rewording the Reconciliation page's subtitle (it implies bank-settlement checks it does
  not do).

**Questions for the owner from the step 5 review (not yet asked):**
- The media page's list of uses labels an archived record "Deleted" (the admin's word for archiving) beside "This image
  is in use, so it can't be deleted." Say "Archived" there instead?
- An image used by an impact update can never be freed from the admin: no admin page edits impact updates
  (`CampaignUpdatesPanel` in `campaign-media.tsx` is rendered nowhere), so its delete stays refused.
- Making an image private is refused for every use except a staff-only gallery item, drafts and archived records
  included (they can come back), but the message and hint say "shown on the site". Proposed: "This image is in use,
  so it can't be made private." and "Used in N places — it can't be made private until it's removed from them."
- Existing gap: `PATCH /admin/campaigns/:id` accepts `galleryMediaIds` without `campaign_gallery.manage` (moot while
  there is one staff role).

**Found by the 2026-11-29 review, existing before this work, not yet fixed (for the owner):**
- ~~`/programs/education` shows hard-coded "showcase" campaign cards with invented figures~~ — **fixed 2026-11-29**
  with the programme page's unslop pass (AGENTS.md §11 item 38).
- The blog's new-post form has no URL field (2026-11-22), so a post titled only in Hindi is refused ("Enter one
  explicitly"); the campaign fix (`fallback`) would apply with one line.
- `updateCampaign` (and other actions using `text()`) turns an emptied field into "not sent", so clearing a story,
  location or state never clears it; the old story keeps driving the page and its summary.
- `MeService.savedCampaigns` lists a saved campaign whatever its status, deleted or draft included.
- The public campaign detail sends every column except `internalNotes`: the unused `supportProvides`, `metaTitle`,
  `metaDescription`, `pauseReason`.
- `renderInline` italicises inside words (`snake_case_names`), unlike the summary.
- The public listing's `q` is not LIKE-escaped (`%` and `_` act as wildcards); site search escapes them.
- The admin list's `status=all` leaves archived campaigns out, so the preview cannot show an archived campaign.

**Found during review, existing before this work, not yet fixed:** a donor's checkout and a payment capture for the
same limited-quantity campaign product take their row locks in opposite orders (`donations.service.ts`
`assertUnitsAvailable` FOR UPDATE then the donation insert; `donation-capture.service.ts`), so under exact timing
Postgres can abort one with a deadlock (a 500). Needs its own small fix and a forced-order test.

**Known failures (not from this work):** `database.spec` "statutory registration numbers" (local Settings data);
`donations.spec` "stores the donor's PAN masked … 1234" (the organisation phone contains 1234); occasional requests
that never reach the app under a full parallel API run (documents and catalog suites, 2026-11-28; pass alone).

### The owner's decisions on the gate and the event pages — 2026-11-28 (local, uncommitted)

- **Owner:** asked for a recommendation on each open decision, then "go ahead with all". Points 1 (the gate rate limit) and 7 (staff lockout, sessions, overlapping admin saves, deleting images in use) touch login and security: **planned first, for the owner's approval — not built** (see the plan). The rest is done:
  - **2. The admission window** (`AGENTS.md` §11 item 36). `gateWindow` in `packages/validation`. Verify-pass answers `gate_closed` with the reason; check-in refuses with 409; the desk, the check-in scanner and the hub's cards say it before anyone scans (`GateWindowNotice`, browser-side after load). API scanning tests now use `makeGateEvent()` (an event starting within the hour); the "other event" fixture in the refusal test too, so its 404 is still about the booking belonging elsewhere.
  - **3. One staff role stays**; a "Gate staff" role before helpers scan (item 37). Nothing built.
  - **4. No password re-check for attendee lists** (item 37). Two misleading notes corrected (`seed/permissions.ts`, `lib/admin/api.ts`); no behaviour change.
  - **5. `text-2xs` = 12px / 1.35** in the theme (`packages/ui/src/styles/tokens.css`, `docs/design-system.md`); used by the gate screens only.
  - **6. No programme on public event pages** (item 33). The listing, event and registration pages pass none; the search ignores programme names; stored data kept.
  - **Small fixes:** Safari focus back on Donate after Escape (the card passes its button to the dialog; item 30); the desk's chips count people (item 34); the sign-in probe e2e uses a fresh unknown address per project and run.
- **Independent review (workflow, 2026-11-28):** three reviewers (correctness; UX, accessibility and design; tests) found 27 points. The 12 highest-ranked were checked by a sceptic each: 11 real, 1 refuted. Fixed:
  1. **(High) three hub tests depended on the real date** and would have failed from 2 December 2026: the clock is now pinned, and a test moves the event to "Earlier events" after its day.
  2. **The guest list offered "Check In" while the gate was shut**, and the refusal was shown only on the scanner tab. Now the card's Admit and the list's Check In are disabled with the reason, and a failed check-in is shown on the list.
  3. **The "Admitted (N)" chip counted people its list did not show, and shared its name with the Admitted tab.** It is now "Checked in" and lists every booking with someone in; chips wrap whole on narrow phones; sentence case (the `capitalize` class went).
  4. **The check-in scanner's "Gate admission active" badge contradicted a shut gate.** It now follows the window.
  5. **The window's wording ignored the year.** It now compares India dates in full and names another year.
  6. **The notice was a one-off copy of the Banner, amber even for a cancelled event**, and the opening was never announced. It is now the house Banner, red for cancelled, with a mounted live region.
  7. **The /events skeleton still drew the programme chip.** Removed.
  8. **`text-display-xs` was undefined on the check-in scanner.** Now `text-h3`/`text-h4`. A new guard (`components/__tests__/tokens-type-scale.test.ts`) fails on any custom text size the theme does not define. It found `sm:text-display-sm` on the homepage testimonials heading, a class that never did anything; it was removed and the heading is unchanged (§9 #58).
  9. **The corrected permissions note still overstated things.** It now names every flagged permission without a re-check (§9 #57).
  10. **Tests for the check-in scanner and the programme removal were missing.** Added: `event-check-in-scanner.test.tsx`; e2e `events.spec` with a fixture filed under a programme.

  The refuted point (after the window a lookup no longer said who had come) was not a defect, but "did they come?" is the likeliest question after an event, so the closed lookup now adds "… was admitted at 4:05 pm IST." (API test added). Not acted on: the files of this round cannot be committed apart from the earlier uncommitted work they import. That is for the commit.
- **Validation (2026-11-28):**
  - typecheck 15/15 and lint 15/15; Prettier clean on the changed files.
  - Web: 101 files, 846 tests before the review fixes; **103 files, 855 tests** after.
  - **After the review fixes:**
    - validation 328;
    - full API run **1,016 passed, 9 skipped, 2 failed** (1,027), the 2 known ones only (the blog-search and donor-total failures did not recur);
    - Playwright `gate` + `events` on 4 projects after a fresh build: **36/36**, including the new "shows no programme on an event" test. Validation: 327 (+7 `gateWindow`). API `events.spec`: 66/66 (+4 for the window).
  - Full API run: **1,013 passed, 9 skipped, 4 failed** (1,026).
    - Two are the known ones (local Settings data; the `'1234'` clash).
    - Two pass alone (92/92) and failed only with all suites running at once: `blog.spec` › "does not return a draft through SEARCH either" (a 400 from a search query the rules accept) and `public-api.spec` › "the impact donor total" (an API figure compared with a count taken a moment later while other suites add donations).
    - Neither area was changed this round. Not investigated further.
  - Playwright in the isolated copy (fresh `pnpm build --force`), across `gate`, `donations`, `dashboard`, `events`, `journeys` and `phase-9` × 4 projects: **371 passed, 25 failed, 24 skipped**.
    - The 25 are exactly the known set: axe on the white-on-orange Donate (12), the stale "All categories" tests (8), the card count (4), and the campaign hero's percentage (1).
    - The Safari Escape-focus test (tablet) and the 320px sign-in probe now pass.
    - `gate.spec` passes 12/12 with the window (its events start within the hour).
  - Screenshots: the hub at 1440 and 390 (12px small print; "Scanning opens on 9 December at 9:52 pm IST…" on each upcoming card) and the desk at 390 (the amber notice; the status line now fits one line). No event in either local database has a programme, so the removed labels have no visible change locally.

### The gate: correct numbers, screens that keep up, and the rules under simultaneous actions — 2026-11-27/28 (local, uncommitted)

- **Owner:** "check the data is show is correct or mismatch … make sure this data update frequently because of the scan process … suppose pass A is scanned by two staff at the same time … cover whole application … campaign payment, event payment". Plan approved, with the owner's choices: active = **today and upcoming**; refresh **hub 10 s, scanner 5 s**; paid but not booked = **"Book it, else flag for refund"** (staff refunds, no automatic refunds). `AGENTS.md` §11 items 34 and 35.
- **What the hub showed (local `sailent_dev`, read-only check):**
  - Events active 5: three of them were already over.
  - Total registered guests 147: right, but it included those past events.
  - Total admitted 0: it read `counts.attended`, which the list never returns, so it could never move; it also counted bookings against people.
  - No screen refreshed: each desk saw only its own scans.
- **Done — API:**
  - People admitted (`admitted`, the SQL twin of `isPassAdmitted`) on the events list and an event's counts.
  - `updatedSince` (and `asOf`) on the registrations list.
  - Cancel and the attendance sheet take the booking locks (cancel vs scan, sheet vs scan).
  - One-time codes claim a try atomically (event, sign-in, email change).
  - Paid events (migrations **0040** `event_payment_orders`, **0041** its RLS):
    - the order records who it is for;
    - Razorpay's webhook or reconciliation books the place through `register()`;
    - a refused booking is `needs_review` and listed under Payment exceptions for a staff refund;
    - a browser arriving after the webhook gets the booking (signature checked);
    - a guest must be verified to open a paid order;
    - the `@Public()` order route reads the donor's session itself (§9 #53).
- **Done — web:**
  - The hub (`GateHubLive`): today's and upcoming events, in people; "Earlier events"; "Today" badge; JSON through the BFF every 10 s; last numbers kept on failure; no zeros for a failed load.
  - The scanner catches up every 5 s (`useGateCatchUp`). Its list, counters and lookup card follow the other gates, and it shows "Offline" when the device is.
  - One scheduler, `useVisiblePoll`, drives both.
  - The check-in action revalidates nothing.
  - Both scanners survive a request that never returns.
  - Payment exceptions page: "Event payments to refund".
- **Found and fixed during the work:**
  1. **The donor order regression.** The existing paid-event test caught that order-time verification refused signed-in donors, because a `@Public` route resolves no caller.
  2. **The missing RLS on 0040.** `database.spec` caught it; fixed by 0041.
  3. **The webhook-first case.** The browser was told "already registered" or "full" after paying.
  4. **A Safari hydration mismatch.** The scanner's clock was in the server render, and the mismatch wiped a pass typed early; found by WebKit e2e.
  5. **Three faults found by the late audit in the new code:** each admission re-rendered the desk and restarted its catch-up, so a busy desk never caught up; the hub's `router.refresh()` became a full-page load when offline; and a rejected action froze the scanner (that one also at HEAD).
- **A mistake of mine, corrected:** I wrote a new `components/admin/__tests__/gate-kiosk-view.test.tsx` over the existing file of that name, deleting its 12 tests. It was restored from HEAD (identical to the working copy before the overwrite), and my 2 tests were appended; 14 pass.
- **Validation (2026-11-28):**
  - typecheck 15/15 and lint 15/15 (re-run for web and API after the last changes); Prettier clean on the changed files.
  - Web: 100 files, 837 tests.
  - API: **1,011 passed, 9 skipped, 2 failed** (1,022). Both failures are the known ones:
    - `database.spec` › "leaves the statutory registration numbers unset" (local Settings data);
    - `donations.spec` › "stores the donor's PAN masked…" (its `'1234'` meets `cms-communications.spec`'s organisation phone in a full run).

    One earlier full run stalled in `blog.spec` with no query and no lock; that file passes alone (45/45) and in the next full run. Not investigated further.
  - Isolated copy (install, `pnpm build --force`, `db:prepare-e2e` with 0040/0041 on `sailent_e2e`):
    - `gate.spec.ts` (new): **12/12** on desktop, tablet (WebKit), mobile and 320px.
    - `events`, `dashboard`, `donations`, `payment-outcomes`, `journeys` and `phase-9` (before the last gate-only fixes): 389 passed, 27 failed, 24 skipped.
      - 25 failures are the known ones from the blog checkpoint: axe on the owner's white-on-orange Donate (12), the stale "All categories" tests (8), the Women Empowerment card count (4), and the campaign hero's hidden percentage (1).
      - `dashboard.spec` › "asking for a code reveals nothing…" (320px only): all four projects ask a code for one fixed address, `nobody-signin-probe@example.test`, whose limit is 3 per 15 minutes in the database, and setup clears only Redis. So the fourth project is always refused. A test-design issue that predates this work.
      - `donations.spec` › "opens the checkout as a dialog that Escape closes…" on **WebKit**, 3/3: focus does not return to Donate after Escape. This is in the checkout-dialog work (§11 item 30), which ran on desktop and mobile only. **Found, not changed.**
- **Screenshots (2026-11-28, isolated copy):** the hub at 390, 768, 1024 and 1440, and the desk at 390 and 1024.
  - No sideways scroll.
  - The status line sits beside the heading from 768 and wraps under it at 390.
  - "Earlier events" is a single list.
  - The gate screens' small print renders at body size, because `text-2xs` is undefined; that predates this work (§9 #55).
- **Open with the owner** (decided 2026-11-28: 2, 3, 4, 6 and 8 done or recorded, 1 planned; see the section above):
  1. **The rate limit at a venue.** The general limit is 100 a minute per address **per route** (corrected 2026-11-28: first written as one budget for every gate call; the throttler keys on the route too). So a venue Wi-Fi fills the look-up and admission budgets at about 100 scans a minute across all its phones, and the polling one at about eight open scanners. Decided 2026-11-28: a staff-keyed, higher limit on the gate routes — planned for approval (`SECURITY.md`, "Rate limiting").
  2. **When the gate may admit.** Today it admits at any time and for any event status except a cancellation, while the attendance sheet refuses before the start.
  3. **What a gate-only role may read.** The pages let in `event.attendance`; the API also needs `event.read` and `event.registration.read`. Today there is one role, Super Admin.
  4. **Whether attendee lists need re-authentication** (§9 #52).
  5. **Whether to refund automatically.** Decided no; staff refund from the list.
  6. **Mixed units on the desk.** Its filter chips count bookings while the tabs count people.
  7. **Apply 0040 + 0041 to production** before deploying (`DEPLOYMENT.md` §6b).
  8. **The open question on older events' programme labels** (item 33).
- **The late whole-application audit (other areas, not changed, for the owner to prioritise; 3 of 7 reviewers finished, 4 failed on network errors):**
  - high:
    - parallel wrong passwords defeat the staff lockout, and a late write can erase a lock (`recordFailedLogin` writes a stale count).
  - medium:
    - sessions created during a suspension, password reset or logout survive it;
    - stale admin forms can silently revert newer saves (80G settings, a donor's email, campaign content);
    - media deletion or visibility changes can remove images still in use;
    - a hand correction of `provided_quantity` can overwrite units captured meanwhile;
    - lifecycle changes are checked on a stale read.
  - low:
    - one-time codes are single use and capped per address, but neither is atomic;
    - the newsletter resend guard;
    - staff invite and reset caps;
    - unique-backed creates answer 500 to the loser of a race.

### The blog article page: "Quiet Essay" — 2026-11-27 (local, uncommitted)

- **Owner:** "find out the best minimal and good looking blog content design … implement". Ultracode research workflow:
  - 5 researchers measured 17 admired article pages and 22 NGO and impact-journalism story pages in a browser, plus platform themes, typography sources, WCAG 2.2 and performance;
  - 3 directions were proposed; 3 independent judges (typography, design-system rules, engineering) all ranked "Quiet Essay" first (102.5 against 96.5 and 74.5);
  - a synthesis wrote the spec, kept in the session scratchpad (`scratchpad/blog/final/spec.md`).
- **Owner decisions (plan approved):** the end of a post gets a quiet green "See open campaigns →" beside Share (not a Donate block, not nothing); the photograph is at the text width (not a 960px breakout). Not now: captions under the photograph, Inter's true italic. Recorded as `AGENTS.md` §11 item 32; `apps/web/DESIGN.md` gains a Standfirst role, the article heading steps, the Underlined Link Rule and an "Article" component; `docs/design-system.md` says blog posts use 1.65.
- **Done:**
  - New: `components/blog/article-view.tsx` (the page's markup, also used by the dev preview), `latest-articles.tsx`, `share-article.tsx`; `lib/blog/article-prose.ts` (`ARTICLE_PROSE`); `lib/blog/reading-time.ts` (`countWords`, and `readingStats` moved from `article-editor-schema.ts`); `lib/feedback/share-link.ts`; `lib/blog/sample-article.ts` and `app/dev/article/page.tsx`.
  - Changed:
    - `app/(public)/blog/[slug]/page.tsx` renders `ArticleView`; metadata, the 301 and the JSON-LD are unchanged.
    - `lib/blog/markdown.tsx` emits bare elements, with no classes; external links lose `target="_blank"`; images get `decoding="async"`.
    - `CONTENT_CLASS` in `article-editor.tsx` = the editor frame + `ARTICLE_PROSE` + the image ring + the placeholder.
    - `blog-form.tsx` is `max-w-[46.625rem]`, with the two new hints.
    - `Breadcrumbs` gains `endsAtParent` and a touch hit area.
    - `skeletons.tsx` gains `BlogArticleSkeleton`, used by `blog/[slug]/loading.tsx`.
  - Focus: the article's links and buttons carry the header's offset as their scroll margin (a class on `ArticleView`), so keyboard focus is never left under the sticky header.
  - Shared CSS:
    - `apps/web/src/styles/globals.css`: article print rules: `@page article`, the header kept, the dark tokens reset, and `html` set to `color-scheme: light` and white. The last of these was found in an A4 PDF: from dark mode Chromium painted the paper margins #121212.
    - `packages/ui/src/styles/tokens.css`: **only a comment changed** (the anchor rule is back to HEAD's; see the review below).
- **Independent review (workflow, 2026-11-27):** 4 reviewers (spec, regressions, accessibility, tests), with each substantive finding checked by a skeptic. 8 findings confirmed, 1 refuted, 9 low. Fixed:
  - **The site-wide `html { scroll-padding-top }` from the spec: REVERTED.**
    - It was added to sections' own `scroll-mt-*`: campaign sections landed at 208/216px instead of 128px, a ~100px gap under the section nav, and the nav marked the wrong section on landscape phones. FAQ categories landed at 176/184px instead of 96px.
    - It scrolled the page whenever focus entered a stuck sticky bar: 430px per Shift+Tab into the header, and in the admin on closing the account menu.
    - The spec's "anchors land where they did" was wrong for both cases.
    - Replaced by the article-only scroll margin above. New `e2e/anchors.spec.ts` pins a campaign section at 128px, an FAQ category at 96px, and no scroll when focus enters the header.
  - The record line hid its spaces with the dots, so screen readers heard "26 January 20263 min read". The spaces are now outside the hidden "·", and a unit assertion covers it.
  - Test gaps:
    - the anchor check measured `<body>`;
    - the next-read checks never ran on the seeded data (they now run on `/dev/article`, with a whole-row `elementFromPoint` check);
    - no photograph-width or column-overflow check (the column test now also runs on the sample, measuring the photo, the next reads and the body's overflow);
    - the separator check did not assert visibility per width;
    - no link-colour or editor-width parity check;
    - a reading-time case that could not fail.
  - The column-overflow check then found the code chip's cloned padding pushing 5px past the column at 390px (also at 306 and 364): the padding is now sliced. A sweep from 300 to 440px finds no overflow.
  - Two dev-sample alt texts that described the wrong photograph.
  - Kept as a low finding, not changed: the clipboard-blocked fallback is the house toast, which clips a long URL and disappears after 10 seconds (as `ShareCampaign` does).
- **Validation (2026-11-27, after the review):**
  - web 96 files / 793 tests; typecheck and lint clean; Prettier clean on the changed files; both e2e specs type-check.
  - Isolated copy, Playwright on desktop, tablet (WebKit, installed for this, 77.5 MiB), mobile and mobile-xs: `blog-article.spec` and `anchors.spec` (new), with `admin-blog-editor.spec`: 56 passed, 48 skipped (single-project checks, and the keyboard checks on WebKit), 0 failed.
  - Keyboard focus, with the article's scroll margin: Share parked under the 73px header moves to y=88 (Chromium by Shift+Tab, WebKit by `focus()`). Focus walking into the header leaves the page where it was.
  - The page-vs-editor parity check (computed styles of every body element, the link colour against `--primary-ink`, and the 680px text width) is identical.
  - Journeys "homepage → blog" and the real post's axe audit: 8/8.
  - The wider run of `journeys`, `shell` and `admin-blog` had 283 passed and 39 failed, every failure accounted for and none from this change:
    - 16: the owner's white-on-orange Donate exception;
    - 4: the admin avatar's initials, #1E7B24 on #DEE8E1 = 4.27:1 at 12px, **found, not changed**;
    - 13: tests already stale at HEAD: "Write a post" (1), the "All categories" button (8), "Staff sign-in" (4);
    - 1: the campaign hero's `lg:hidden` percentage (committed 2026-11-21);
    - 4: the Women Empowerment card count;
    - 1: this change's own first keyboard test, rewritten, now passing as above.
  - Screenshots (dev server) at 390, 768, 1024 and 1440, light and dark, and `/dev/article` full, short, bare and the editor view: no sideways scroll; at 320px with the WCAG 1.4.12 text-spacing overrides, nothing clipped.
  - A4 PDFs from light and dark: the title prints, the ink is the same in both, the margins are white; an event page keeps `page: auto`.
- **Follow-ups (for the owner):**
  - Captions under the photograph (the Media library promises them, §9 #45).
  - Story pages still use 1.75 and their own reading time (§9 #47, #51).
  - `PostCard`'s vertical layout now has no caller.
  - The two campaign share buttons could use `shareLink`.
  - Posts by the seeded account show "Development Admin": rename or reassign it before launch.

### Admin event form: no "Programme (Category)" — 2026-11-27 (local, uncommitted)

- **Owner:** "remove this section from the event page in admin section", then "remove this section from add event page from admin". One component (`components/admin/event-form.tsx`) serves "New event" and an event's edit page, so it is gone from both.
- **Done:**
  - `event-form.tsx`: the section, its state, the `programs` prop and the `Select` imports removed.
  - `lib/admin/actions.ts` `eventBody()` no longer sends `programId`. The old line was `text(form, 'programId') ?? blank`, where `blank` is `null` on an update. With the field gone, every save would therefore have sent `programId: null`, which the API stores (`writableFields` writes every key it is sent), clearing an existing event's programme. Left out, the stored programme is kept. **No stored data changes.**
  - `admin/(workspace)/events/new/page.tsx` and `[id]/edit/page.tsx` no longer fetch `admin/programs`; their descriptions drop the programme wording.
- **Tests:**
  - new `lib/admin/__tests__/event-fields.test.ts` (3), on the pattern of `blog-fields.test.ts`: an update sends no `programId`, nor does a new event, and a stale tab's `programId` is ignored;
  - `event-form.test.tsx` "Programme (Category) is kept as optional" becomes "is removed", and the form submits no `programId` even for an event that has one.
- **Validation (2026-11-27):**
  - web 751/751; typecheck and lint clean; Prettier clean on the changed files;
  - Playwright in the isolated copy (temporary spec, not committed): a throwaway draft event linked to a programme was saved through the form, giving 200, "Event saved" and the same `program_id`, then deleted; the section is absent on both pages at 1440, 1024, 768 and 390;
  - `events.spec` desktop and mobile 10/10.
- **Recorded** as `AGENTS.md` §11 item 33; `docs/database-architecture.md` notes that `events.program_id` is kept and no longer set from the admin.
- **Mapped afterwards (read-only workflow, 2026-11-27):**
  - On the public site, an event that already has a programme still shows it in four places: the /events card chip (`event-listing-card.tsx`), the pill above the event title (`event-registration-hero.tsx`), the badge on the event photo and the "Category" row (`event-summary-card.tsx`). /events search also matches the programme's name.
  - An event without one shows none (§11 item 14). Nothing reads the programme on the homepage, in the sitemap or JSON-LD, in site search, or in emails and passes.
  - **Open with the owner:** should older events keep showing their programme, or should the four labels go, as the programme badge went from campaign cards today (§11 item 2)? If they go, should they be hidden (reversible) or erased (a hand-written migration a human runs in production, after an export)?
- **Found, not changed (before this work; for the owner):**
  - `eventBody()` still sends `organizer: null` and `campaignId: null` on every update. The organiser and campaign fields left this form earlier, so saving an event clears both. Whether to keep or drop those links is the owner's call.
  - At 390px the event edit page is 7px wider than the screen (the form card and the side column are each 381px from a 16px gutter; also in the "before" screenshot).
  - At 390px the admin events list table is 851px wide and the whole page scrolls sideways.

### Event registration: "Confirm Registration" waits for the form — 2026-11-27 (local, uncommitted)

- **Owner:** "make the confirm registration button disabled until all the required input boxes and the I agree on terms and conditions [are done]". Recorded as `AGENTS.md` §11 item 31 and as an exception row in `docs/ui-feedback.md`: the site's rule is that a submit stays pressable and focuses the first invalid field, and this form is now the one exception.
- **Done:** `components/events/event-registration-flow.tsx`:
  - The button is disabled (muted, `cursor-not-allowed`) until the form is complete:
    - an activity (when offered);
    - every pass's attendee name, at least 2 characters;
    - a valid email verified with the OTP (signed in counts);
    - a mobile number passing `phoneSchema`;
    - the terms ticked.
  - Under the disabled button, one live line, "Still needed: …", names what is left. It is the button's `aria-describedby` and replaces the old "Please send OTP…" hint.
  - The list is plain arithmetic, not a hook: it runs after the component's early returns.
  - The mobile check, `validate()` and the submitted value now all use the shared `phoneSchema`, and the number is sent as its ten digits. Before, a saved "+91 98765 43210" would have kept the button disabled, and the API (`registerForEventSchema`, `^(\+91[-\s]?)?[6-9]\d{9}$`) refuses spaces inside the number.
  - One wording fix found on the screenshot: "your email, verified with the OTP" became "your email verified by OTP", because the inner comma broke the list.
- **Tests:** new `components/events/__tests__/event-registration-ready.test.tsx` (5):
  - starts disabled and says why;
  - enables only when complete, and disables again when the terms are unticked;
  - a guest needs the OTP;
  - two passes need both names;
  - a "+91" number is accepted.
- **Validation (2026-11-27):**
  - web 748/748;
  - typecheck and lint clean; Prettier clean on the changed files;
  - Playwright, isolated copy, desktop and mobile: `dashboard.spec` "a donor registers, is refused a second place, sees it listed, and cancels" 2/2; `events.spec` 10/10;
  - screenshots of `/events/animal-care-awareness/register` at 1440 and 390 (button disabled, described by the line).
- **Docs:**
  - `AGENTS.md` §11 item 30 corrected: its "deliberately not copied" list still said "no 'Terms of use' line", though the owner had the terms line added; "8px corners rather than pills" now says the assurances are the one pill row.
  - `docs/design-system.md` §148: the campaign card no longer has "one programme tag … a neutral status pill".

### Campaign cards: no status or programme badge — 2026-11-27 (local, uncommitted)

- **Owner:** "remove the status and programme badge from the campaign cards". Replaces two parts of `AGENTS.md` §11 item 2 (2026-11-21: "one neutral programme tag", "a small status pill"); recorded there.
- **Done:** `components/campaigns/campaign-card.tsx` — the status pill (top-left) and the programme tag (bottom-left) are gone from the photograph; only the save heart stays; the loading skeleton loses its tag placeholder; the `showStatus` prop is removed from the card and its four callers (`/campaigns`, the homepage showcase, programme pages, the feedback gallery). A closed campaign still reads as closed through its button ("See what happened" / "View campaign" instead of "Donate now"). The unused shared-package card (`packages/ui/src/ngo/campaign-card.tsx`) is not on any public page and was not changed.
- **Tests:** the unit test "shows one programme tag" → "shows no programme tag, no status pill…", plus "says a closed campaign is closed through its button"; the key-components snapshot updated (only the tag's 22 lines removed); e2e `journeys.spec` "every card says which state it is in" → "every card says through its button whether it takes donations, with no badges", now pointed at the `/campaigns` grid ("Campaigns") rather than the homepage's "Campaigns by cause" list it wrongly used.
- **Then (owner, same day): "Donors is not in the corner like Raised — fix this".** The figures row now runs edge to edge: Raised left, Goal centred, Donors right-aligned in its column (the card's right-hand corner), matching the line under the bar. Snapshot updated (only `text-center` / `text-right` added). Web 743/743; typecheck and lint clean; screenshots at 1440, 768 and 390.
- **Validation (2026-11-27):** typecheck and lint 15/15; web 743/743; Playwright `journeys.spec` "homepage campaigns grid" group, desktop and mobile: 4 passed, **2 failed — pre-existing and unrelated**: "its tiles narrow its own cards" expects one Women Empowerment card but the E2E database holds two (`skills-training-second-cohort` active, `tailoring-training-centre` completed); badges cannot change a card count. Screenshots of `/campaigns` (1440, 390) and the completed view.

### The checkout as a dialog — 2026-11-27 (local, uncommitted)

- **Owner:** "for the donation form i want like modal design so when donor click the donation it open a modal … modern elegant and trustworthy design". Planned (impeccable `shape`, plan mode, plan approved); owner chose **details and payment only** in the dialog (the amount is still chosen on the card, §11 item 22), **one column ~560px** on a laptop, a **full-screen sheet** on a phone. Recorded as `AGENTS.md` §11 item 30; `apps/web/DESIGN.md` gains "Checkout Dialog".
- **Built:** `DonationCheckout` now owns a `Dialog` (`@sailent/ui`): title "Donate to {campaign}" with ✕; the total (ink, tabular) with "One-time · {items and amount}" and "Change"; the details (name; email and mobile side by side from `sm`); anonymous and the 80G switch as one hairline list; the two existing notes; Pay pinned at the foot with the Razorpay line. Fields are **controlled** so the dialog can **step aside while Razorpay is open** (a modal makes Razorpay's iframe inert) and come back on a cancel or failure with every value, the PAN included (memory only). Not closable while a donation is being started; focus goes to the first empty field and **returns to the card's Donate button** on close (Radix returns focus only to a `DialogTrigger`, which this dialog has none of); a field is checked on blur only once typed in (the autofocus otherwise produced "Enter your name" when the donor clicked a switch, and the error moved the switch from under the pointer). Turning 80G on scrolls the PAN field into view. `donation-builder.tsx`: the card's "Donate ₹…" opens the dialog (mounted on first open, then kept) instead of replacing the card; `/donate` the same. `packages/ui`: `DialogContent` takes `overlayClassName`; `tokens.css` adds `dialog-in`, `sheet-in`, `overlay-in` (the Dialog's `animate-in` classes had no plugin behind them and did nothing). `TaxClaimFields` can be controlled (`values`).
- **Validation (2026-11-27):** typecheck and lint 15/15; Prettier clean on the changed files; web **739/739** (checkout: dialog name, focus, Change/✕, no closing while busy, steps aside for Razorpay and returns with every value; the summary and careful 80G wording now asserted in the dialog's header). Screenshots before/after at 390, 768, 1024, 1440, light and dark, 80G on and off: no sideways scroll, Pay visible without scrolling at every size. **Playwright, isolated copy, `donations.spec` + `payment-outcomes.spec`, desktop and mobile: 38/38 passed** (after two fixes found by it: focus not returning to Donate, and "never calls a receipt a tax certificate" matching Form 10BE twice once 80G is offered — now scoped to the receipt note). Playwright's Chromium was installed for this (`npx playwright install chromium`).

- **Then (owner, same day), the reference layout:** the owner shared a competitor's two-column checkout ("it looks premium and good, I want something like that"). Rebuilt: from `lg` a ~960px dialog with the form left ("Complete your donation", 48px fields with leading icons, the two options as checkboxes, the Razorpay line and Pay pinned) and the gift right on the sunken ground (campaign photo and title, "Donation summary" with each item, the amount of choice and the total, "Change", the donation card's assurance row, the two notes); below `lg` one column with a compact summary. `CheckoutSelection` gains display-only `lines` and `campaignImage` (never sent; the basket key is unchanged). Not copied, and said so to the owner: the platform-support tip, the marketing opt-in, the "Terms of use" line, "Verified campaign" / "Tax benefit" badges, amber pills, Title Case. `AGENTS.md` §11 item 30 and `apps/web/DESIGN.md` rewritten. **Validation (2026-11-27):** typecheck and lint 15/15; web 739/739 (dialog name "Complete your donation" and its description, the summary lines and total, checkboxes); screenshots at 390, 768, 1024 and 1440, light and dark, 80G on and off — no sideways scroll, Pay on screen at every size; **Playwright `donations.spec` + `payment-outcomes.spec`, desktop and mobile: 38/38**. Prettier flags `packages/ui/src/ngo/content-cards.tsx`, untouched here (committed in `eca6a0a`).

- **Then (owner, same day): "make this section minimal and modern looking elegant, also don't want this kind of summary".** The options became one hairline list of two checkbox rows with one short line each ("Hidden from public lists. Your receipt still shows your name." / "Claim 80G tax relief" — "We report your PAN in our Form 10BD filing; you then receive Form 10BE."), the PAN fields inside the 80G row with one encryption line; Pay comes first with one lock line under it; the right panel lost its two long notes and its tiles, keeping the assurances as one quiet icon line; a hairline under the phone's pinned summary. The careful 80G wording is now asserted on the 80G option's own line (unit and e2e), and "certificate" must not appear in the dialog. **Validation (2026-11-27):** typecheck and lint 15/15; web 739/739; Playwright `donations.spec` + `payment-outcomes.spec`, desktop and mobile, 38/38; screenshots at 390 and 1440, light and dark, 80G on and off.

- **Then (owner, same day): "redesign this section, make it modern and elegant"** (the right panel). Now one gift card — the campaign photograph as an 8:5 cover, the title, "Your gift" with a green "Change" link, the lines, and Total with "One-time donation" and a large figure — and under it, at the foot of the column, the assurances as three icon tiles with a label and one short fact each ("Handled by Razorpay", "Sent to your email", "Through Form 10BE, after our filing"). **Validation (2026-11-27):** typecheck and lint 15/15; web 739/739; Playwright `donations.spec` + `payment-outcomes.spec`, desktop and mobile, 38/38; screenshots at 1024 and 1440, light and dark.

- **Then (owner, same day): the reference's opt-in and terms line, "add this also".** Asked what the box should do (receipt and payment emails are always sent, so a "transaction updates" box would change nothing): the owner chose the **newsletter, unticked**. Added "Email me news about Sailent Foundation’s work" ("We’ll ask you to confirm by email first. Unsubscribe any time."), which calls the existing `subscribeToNewsletter` server action (double opt-in) only after Razorpay reports the payment succeeded, never on a cancel; and "By donating, you agree to our Terms of use and Privacy policy." (`/terms`, `/privacy-policy`, new tab). On a phone the lock line keeps only its first sentence. Tests that found the email field by `/^Email/` now anchor the whole label (the new box's label also starts "Email"). **Validation (2026-11-27):** typecheck and lint 15/15; web 743/743 (+4: unticked by default; signs up only after a successful payment; none when unticked or cancelled; the two links in a new tab); Playwright `donations.spec` + `payment-outcomes.spec`, desktop and mobile, 38/38; screenshots at 390 and 1440.

- **Then (owner, same day): "use this design, minimal and modern, for these 3 tick options"** (a reference with a bare checkbox and one-line label). The three options are now plain rows — a 20px checkbox and a one-line label, no box around them — and each one's explanation appears only once it is ticked ("Your name won’t appear publicly. Your receipt still shows it." / the 80G line, then the PAN fields / the newsletter's confirmation line). Tests read each explanation after ticking (unit and e2e). **Validation (2026-11-27):** typecheck and lint 15/15; web 744/744; Playwright `donations.spec` + `payment-outcomes.spec`, desktop and mobile, 38/38; screenshots at 1024 and 1440, 80G on and off.

- **Then (owner, same day): "remove this"** — the "Email me news about Sailent Foundation’s work" box. Removed with its state and the post-payment `subscribeToNewsletter` call; the checkout no longer signs anyone up to anything. The terms line stays. Tests: the newsletter tests replaced by one asserting the only box (without 80G) is "Give anonymously". **Validation (2026-11-27):** typecheck and lint 15/15; web 742/742; Playwright `donations.spec` + `payment-outcomes.spec`, desktop and mobile, 38/38.

- **Then (owner, same day): "set them in a single row like this"** (the reference's pill badges). The assurances are one row of pills under the gift card (brand-green tint, 12px semibold, icon) — same three facts. To fit them on one line the dialog now grows to 1024px (`min(64rem, 100vw − 2rem)`) with a 28rem side panel (measured: the pills need 392px, the panel gives 400); the row wraps rather than overflows if a font renders wider. The phone placeholder became "10-digit number" (the longer one clipped at 1024px). **Validation (2026-11-27):** typecheck and lint 15/15; web 742/742; Playwright `donations.spec` + `payment-outcomes.spec`, desktop and mobile, 38/38; screenshots at 1024 and 1440, light and dark.

### 80G claims: the PAN at checkout when the donor chooses, and after paying — 2026-11-27 (local, uncommitted)

- **Owner:** "kindly fix the gap and while payment asking the pan if you are claim the 80g". This **replaces** the owner's rule "PAN never at checkout" (`AGENTS.md` §11 items 16 and 19, now amended; new item 29). Planned in plan mode (plan approved); owner decisions: PAN **and** address when claiming; offered only while an 80G number is entered **and its validity (AY), if entered, covers the year**; a PAN added after paying is **for Form 10BD only, the receipt unchanged**; adding after paying needs **the link and the donation's email**; staff correction of a mistyped PAN **later, with the Form 10BD export**.
- **Built:**
  - `packages/validation`: `taxClaimSchema`, `INDIAN_STATES` (moved from the web; re-exported there), `pinCodeSchema`, `indianFinancialYearOf`, `form10BDDeadline`, `taxDetailsOpen`, `offers80GFrom`.
  - Migration **`0039_donation_tax_claims`** (applied to `sailent_dev` only; **not production**): the claim on `donations`, encrypted, all-or-nothing, and `tax_id_captured` now kept equal to "has its own PAN".
  - API: `DonationTaxClaimsService`; `POST /donations` takes an optional `taxClaim` (refused 422 when 80G is not offered, 503 with nothing written when there is no key; never on the donor account, never echoed); `GET /donations/:reference` adds `taxDetails {recorded, canAdd, deadline}`; new `POST /donations/:reference/tax-details` (email check in constant time, 5 wrong per donation per day, 5 per 15 min per client, write-once, deadline, audited with flags only); receipts prefer the claim's masked PAN and address (no PAN if it cannot be read, never the profile's instead); the idempotency fingerprint is an HMAC keyed by the Idempotency-Key (`idem:donation:v2:`); admin donation detail shows claim flags; the tax-readiness count now counts a donation's own PAN **or** the donor profile's (it was always 0); log and audit redaction extended.
  - Worker: the receipt email adds "Claiming 80G? Add your PAN by <date>" when one can still be added.
  - Web: the checkout switch "I want to claim 80G tax relief" and shared `TaxClaimFields` (native State select for autofill), threaded from the campaign page and `/donate` (`offers80GNow`); the claim never reaches sessionStorage (the attempt key holds its SHA-256, or an in-memory token on a page without `crypto.subtle`); the thank-you page's amber note gains one line (link or "recorded"); new page `/donation/<reference>/claim-80g` (`TaxDetailsForm`).
  - E2E: `prepare-e2e.ts` sets a fake 80G number (`E2E-80G-NOT-REAL`) in `sailent_e2e` only.
- **Tests added/changed:** validation +24 (`tax-claims.test.ts`); API `donations.spec` "claiming 80G" +23 (checkout, receipt, status, after paying — every refusal path), `rate-limit.spec` +1, `database.spec` +4; worker +7; web: checkout +6, attempt key +4, success page +3, claim page +11. **Changed by the rule change (not weakened):** e2e `donations.spec` "does not ask for a tax id at checkout" → "asks for a PAN only when the donor chooses to claim 80G"; `payment-outcomes.spec` +3 (claim body and storage; the thank-you page still fits 1280×720 and 1024×768).
- **Validation (2026-11-27):** typecheck and lint 15/15; Prettier clean on the changed files; tests — config 49, validation 320, documents 43, worker 101, web 735, API **987 passed / 9 skipped / 2 failed**, both known and not caused by this work: `database.spec` › "leaves the statutory registration numbers unset" (local Settings data) and `donations.spec` › "stores the donor's PAN masked…" (its `'1234'` collides with `cms-communications.spec`'s organisation phone in the full run; see the 2026-11-23 product-delete entry). Isolated copy: install, `pnpm build --force` and `db:prepare-e2e` succeeded. **Playwright:** not run at first (no browsers installed); run later the same day with the checkout dialog — `donations.spec` + `payment-outcomes.spec`, desktop and mobile, 38/38 (see "The checkout as a dialog"). Live dev servers: `GET /donations/DON-M22HDSM2` returns `taxDetails` with no PAN or ciphertext; `/donation/<ref>/claim-80g` renders (200); an empty claim is refused (422). **Not seen in a browser:** the checkout switch and the claim page — local Settings' 80G validity ends at AY 2026-27, so the switch is (correctly) hidden locally until the validity covers AY 2027-28.
- **Then (owner, same day):** "remove this [Address line 2] from the claim 80G tax relief" — removed from `TaxClaimFields` (checkout and the claim page); the one "Address" field now autofills the whole street address (`street-address`) with the hint "House, street and area". The API schema and the `tax_address_line2` column keep accepting an optional second line (nothing sends one now; no migration). Web donation tests 71/71, typecheck and lint clean.
- **Owner actions:** (1) keep the real 80G number and validity current in Admin → Settings (the option hides when it lapses); (2) apply `0039` to production before deploying (`DEPLOYMENT.md` §6b); (3) `CLIENT_IP_HEADER` and `INTERNAL_API_SECRET` at deployment, or the after-payment limit is shared by everyone; **Next:** the Form 10BD export with the staff PAN correction.

### Admin product delete: direct, no reason, no password re-entry — 2026-11-23 (local, uncommitted)

- **Owner:** "in product page admin it should be direct delete, there should be no reason need for delete product". Asked two follow-ups; the owner chose to **remove the password re-confirmation** on product delete and to **keep the confirmation dialog**. Recorded as `AGENTS.md` §11 item 28.
- **Done:** `ArchiveProductPanel` — the "Why is this being deleted?" field is gone; Delete opens the confirmation dialog directly. `setProductStatus` sends `{}` to the archive route. API: `POST /admin/products/:id/archive` no longer `@Sensitive()`; `ProductsService.setStatus` no longer requires a reason to archive (an optional one is still audited). Unchanged: still an archive (never a hard delete), refused while a live campaign offers the product, "Restore as inactive", `critical` audit entry, `DELETE /admin/products/:id` still always 409. `SECURITY.md` (session re-authentication row) and §5.0 updated.
- **Tests:** unit "requires a reason to archive" replaced by "archives without a reason, still as a critical audit entry" (the rule changed; not a weakened test); `catalog.spec`: archive from a **fresh session that never re-authenticated**, with no reason → 200 and a `critical` audit row; no token → 401. New `archive-product-panel.test.tsx` (3): no reason field; Delete → dialog → the action receives only `id` and `status=archived`; blocked while live campaigns offer it.
- **Validation (2026-11-23):** typecheck and lint 15/15; Prettier clean on the changed files; web 711/711; API **959 passed / 9 skipped / 2 failed**: (1) `database.spec` › "leaves the statutory registration numbers unset" — the known data-dependent failure (local Settings hold an organisation PAN); (2) `donations.spec` › "stores the donor's PAN masked — never in full — …" fails **only in the full run** (passes alone and as a whole file): its `not.toContain('1234')` over the whole receipt row also matches the organisation phone `+91 20 4000 1234` that `cms-communications.spec` saves into Settings, which the receipt now snapshots (0038). A test-data collision in today's receipt test, not caused by this change; not changed (owner to decide). **Not run:** the panel in a browser, Playwright, production build.

### Donation receipts to the Indian NGO standard — 2026-11-23 (local, uncommitted)

- **Owner:** "analyse what is missing … add mandatory according to Indian market standard of NGO payment receipt". Planned in plan mode (plan approved): research (Form 10BD/10BE regime; common receipt contents), gap analysis, owner decisions — donor PAN masked on the donor's own copies; 80G number + validity in **assessment years**; keep the computer-generated note; payment mode = method only; Form 10BD export next.
- **Built:** migration `0038_receipt_snapshots` (applied to `sailent_dev` only; production is a human runbook); `packages/validation` (80G validity AY fields, refined); `packages/documents` (`organisationFromSnapshot`, `maskPan`, `donorAddressLine`, `paymentModeLabel`, `receiptPdfInput` — one mapping for all copies; the PDF's `copy: 'donor' | 'public'`, the public copy stripped by the drawing itself; 80G validity line; donor address + masked PAN; payment mode); API (`ReceiptsService.issue` snapshots inside the capture transaction with PAN masking that cannot fail a capture; public JSON/PDF add only `paymentMode`; `GET /me/donations/:id/receipt/pdf`; `PATCH /me` PAN format; retry payload); worker (receipt number from the donation; snapshot-driven donor copy; mode in the email); web (Settings AY fields; profile PAN card; receipt page parity; donor-copy download; success page mode). `AGENTS.md` §11 item 16 revised; `SECURITY.md`, `DATABASE.md` updated.
- **Validation (2026-11-23):** typecheck and lint 15/15; tests — validation 296, documents 43, worker 94, web 708, API 959 passed / 9 skipped / 1 failed: `database.spec` › "leaves the statutory registration numbers unset" fails because local Settings hold an organisation PAN entered by the owner (data-dependent; it would fail at HEAD with the same data). Rendered PDFs checked by eye (donor and public copies, one page). Settings fields seen in the browser. **Not run:** Playwright (isolated copy), production build; the signed-in receipt page and the profile PAN card in a browser.
- **Owner actions:** (1) `FIELD_ENCRYPTION_KEY` is not set locally, so saving a PAN on the profile fails with 503 until it is (`openssl rand -base64 32`, add to `.env`, restart API); production already requires it. (2) Enter the real 80G number and its validity (AY) in Admin → Settings. (3) Apply `0038` to production through the human runbook before deploying this code. **Next:** Form 10BD export (and the never-written `donations.tax_id_captured` readiness counter).

### Donor receipt page: the PDF download — 2026-11-23 (local, uncommitted)

- **Owner:** "fix print or save button because the content is not full". The button printed the web view; the complete receipt has existed as a PDF since 2026-11-19 (§11 item 16) and the page's comment still said otherwise. The button is now `DownloadReceiptButton` (shared with the success page; `PrintButton` deleted). Also: `MyAccountNavSlot` was printed above every dashboard page (print is narrower than `lg`), now `print:hidden`.
- **Validation (2026-11-23):** web 699/699, typecheck and lint clean; the shared button downloaded a real PDF on the success page in Chrome. **Not verified in a browser:** the signed-in receipt page — signing in as a donor needs an emailed code (one was already spent today and the allowance is shared), and minting a code directly in the database was refused by the agent's permission check. Worth a look by the owner: `/dashboard/donations/<id>/receipt` → "Download receipt (PDF)".

### Donor receipt page: item names were blank — 2026-11-23 (local, uncommitted)

- **Owner:** "is that expected… the donation receipt items field empty?" — no. `GET /me/donations/:id/receipt` returns `receipts.line_items` as stored (`itemName`, `itemType`, `quantity`, `unitPrice`, `totalPrice`); `DonorReceipt.lineItems` in `lib/donor/api.ts` declared `name`, so the page rendered a blank label beside each amount, for every receipt. Fixed the type (documented as the stored snapshot's shape) and the page (`item.itemName`). "Additional donation" is the stored name of a custom-amount line (`donations.service.ts`), shown as written — the PDF and emailed receipt print the same.
- **Validation (2026-11-23):** web 696/696 with a new render test of the page from a stored-shape snapshot (fails on the old page); typecheck and lint clean. Not seen in the browser (needs a donor session). The PDF reads the snapshot through `receiptLinesFrom` (`itemName`) and was not affected; no other web page renders receipt lines (`lineItems` appears only in this page and its type).

### Sign-in: a refused code request is said, not hidden — 2026-11-23 (local, uncommitted)

- **Owner:** "implement the mail so OTP should sent to the mail" (no code arrived). **Diagnosis:** email already works — `RESEND_API_KEY` / `RESEND_FROM_EMAIL` are set in `.env`, the worker (`tsx watch`, since 2026-11-21) consumes the `email` queue on Redis DB 0, and `donor.login_code` emails were sent on 2026-11-18. The owner's address is a donor. No `otp_codes` row was written for it: the request was refused by `@Throttle({ limit: 3, ttl: 15 min })` on `POST /auth/donor/otp/request`, because the agent's design-review scripts had made many "Send OTP" requests from the same machine minutes earlier; `requestSignInCode` ignored the 429 and the page said "a code is on its way". Once the window passed, a code was requested for the owner's address and recorded `sent` (02:25).
- **Fixed:** `lib/auth/donor-actions.ts` returns an error for 429 and for any other non-2xx (wording in CHANGELOG); `sign-in-form.tsx` keeps the code step when a resend is refused (`lastSentTo`, cleared by "Use a different email?"), and guards `matchMedia` / `scrollIntoView` in the new scroll-into-view. `SECURITY.md` (Donor email OTP row) updated.
- **Validation (2026-11-23):** web 695/695; typecheck and lint clean. Not run: the refusal in the browser (it would spend the localhost allowance again), Playwright, production build, API suite.
- **Note for testing:** scripted sign-in runs share the 3-per-15-minutes allowance with whoever is signing in from the same machine; space them out, or use the E2E stack.

### Sign-in and sign-up: the two-step card — 2026-11-23 (local, uncommitted)

- **Owner:** "remove the image and make the login page modern and elegant you can take reference from the internet". Process: the impeccable design skill. `apps/web/PRODUCT.md` written from PROJECT.md/AGENTS.md and confirmed by the owner; owner answers: keep the welcome line and tagline, no photo or illustration, both pages. Three layouts (from seven candidate structures, three dealt by the skill's seed) shown as sketches on the skill's decision page; **the owner chose "Two-step card"**. The skill's outside reference worlds (type specimen, dance notation, transit map…) were declined as unfit for a donor sign-in. No web research was done; the layouts come from the content and the task.
- **Built:** `components/auth/auth-shell.tsx` (frame: welcome as a two-tone display phrase — not a small label over a heading, which the skill's craft floor bans — tagline, one card, a `footer` line); `components/auth/auth-steps.tsx` (numbered steps, list semantics, `aria-current`, sr-only "(done)", connector fill 500ms expo, none under reduced motion); `sign-in-form.tsx` (steps + `header` slot; 48px / 8px controls; "Enter OTP" divider removed; code form scrolled into view after sending); `sign-in/page.tsx`, `sign-up/page.tsx` (sign-up: numbered sequence in a soft tint, "Donate now" orange). The photograph panel, the leaf/wave decoration, `AuthBrand` and `OrDivider` are gone. Wording unchanged throughout (owner copy; `e2e/dashboard.spec.ts`). `AGENTS.md` §11 item 27 records the design.
- **Validation (2026-11-23):** web 689/689 (3 new), typecheck and lint clean; `impeccable detect` none. Dev server, 390 / 768 / 1024 / 1440 and dark: no sideways scroll, no page errors; the code step at 1440×900 keeps "Login" and "Resend OTP" on screen; scripted versions of the e2e sign-in checks all pass (16); axe: only the dev banner's `region` and the accepted Donate-orange contrast. Finish reviewer (fresh subagent): **fix** — "6-digit" broke across lines in the sent-to note; the sign-up dots were solid green ("done") — both fixed, re-scored **resolved**, disposition **ship** (scoped to those fixes). Not run: Playwright in the isolated copy, production build, full API suite.
- **Files for the owner to decide at commit:** `apps/web/PRODUCT.md` and the surface brief (`apps/web/.impeccable/surfaces/src-components-auth-auth-shell-tsx.md`) are durable design records; the decision sketches (`apps/web/.impeccable/mocks/decision/`) and review captures (`apps/web/.impeccable/review/`) are working files — commit or git-ignore them.

### Homepage trust section removed — 2026-11-23 (local, uncommitted)

- **Owner:** "remove this section from the homepage" — the "Why give here / Giving you can check" block (registration, 80G, 12A, receipts, Razorpay, open campaign figures) added in visual polish Phase 4 (2026-11-21). It showed DEMO registration numbers locally because local Admin → Settings holds demo values.
- **Done:** `TrustSection` removed from `app/(public)/page.tsx` — the composed homepage (it was appended after the composer's sections) and the fallback order (it closed the page) — and `components/home/trust-section.tsx` deleted; no other user. `AGENTS.md` §11 item 23 now records the removal. Not touched: `components/campaigns/campaign-trust.tsx` (the campaign page's strip, §11 item 20).
- **Validation (2026-11-23):** web 686/686, typecheck and lint clean; dev server at 390 / 768 / 1024 / 1440: no "Giving you can check" in the server HTML or the page, "Join our newsletter" is the last section, no sideways scroll.
- **Found, not caused by this change (dev environment):** the homepage logs a hydration mismatch in the campaign cards: the server HTML from the running `next dev` (started 2026-11-21 21:18) still has the heart button's `text-wash-rose-ink` class and "N% Complete", which `8996520` (2026-11-21 23:20) replaced with `text-primary` and "complete"; the client has the current code. A stale dev-server module, not a code fault — restart `next dev` to clear it. Not restarted by the agent.

### Blog featured image: the shared upload section; `CoverImagePicker` upload fix — 2026-11-22 (local, uncommitted)

- **Owner:** "add the same image upload section in blog page".
- **Built:** `BlogForm` uses `CoverImagePicker` in a boxed "Featured image" section (as on products), replacing `MediaPicker` there (`MediaPicker` stays on the campaign cover and gallery panels, with this morning's "Missing" handling). The post stores a media ID (`blog_posts.featured_media_id`, a foreign key), so the picker gets `name={null}` (new: no hidden URL field) and reports choices through `onSelect`; the form keeps `{ id, url }` and submits the id in `featuredMediaId`. It ignores the picker's `current-cover` stand-in, records only public images with a URL, and marks the form dirty (a hidden field fires no change event). **Layout:** one column capped at `max-w-3xl` — title, summary, featured image, article — replacing the 2/3 + 1/3 grid whose side column held only the image after tags and SEO were removed. The edit page loads 100 library images (was 12) and adds the post's own image via `getMedia` when the list misses it; the new page loads 100.
- **Bug found and fixed in `CoverImagePicker`:** its sync effect re-ran whenever the option list changed and reset the selection to `value`; both upload paths add to that list, so an uploaded image was immediately replaced by the form's starting value (null on a new product → nothing submitted; a saved cover when editing a programme, event, story or product → the old one). Choosing from the library worked only because the dialog's fetch changed the list before the choice. Now it syncs only when `value` changes, and otherwise just upgrades its stand-in to the library's record. Also: the options sync returns the same array when nothing is new.
- **Validation (2026-11-22):** web 686/686; new `components/admin/__tests__/blog-form-featured-image.test.tsx` (6) and two device-upload tests in `components/products/__tests__/product-form.test.tsx` — run against the previous picker, both fail (the hidden field stays empty / keeps the old URL), as the bug predicts; typecheck and lint clean. Dev server, blog edit and new pages at 390 / 768 / 1024 / 1440: the section present, the buttons on one row from 768 (220px each), stacked at 390, no sideways scroll, no page errors; "Stories of Hope" now shows its stored image (it showed "No image chosen" before — outside the old 12). Round trip on that post: chose a library image → saved → `featured_media_id` changed and `/blog/stories-of-hope-…` showed it → chose the original and saved; `featured_media_id` back to `44444444-…`. Not exercised: a real device upload in the browser (covered by the unit tests); full API suite, production build and Playwright not run.

### Product image upload — 2026-11-22 (local, uncommitted)

- **Owner:** asked whether the admin product page had an image upload like the campaign's; it did not (the form had name, URL, description, default price and unit), although `products.image` and the API's `image` field existed and the public product card already draws it. Asked for "the same upload section".
- **Built:** `ProductForm` (`components/products/product-form.tsx`) opens with a boxed "Product image" section in the campaign form's style, holding the shared `CoverImagePicker` (`name="image"`; the media-library dialog with search and upload, and "Upload photo from device"). On the product page and the new-product page; both pages load the first 100 public library images, and a failed load leaves an empty list rather than an error. `createProduct` / `updateProduct` send `image` (the URL, or `null` once removed) only when the form has the field. `CoverImagePicker` now skips its label block when given no label or hint (its other callers pass both).
- **API:** `ProductsService.create` / `update` call `assertPublicMediaCover(…, 'image')` — a public media-library URL or nothing; on update only when the value changes, so a product holding a value from before the rule can still be edited. `MediaService.referencesFor` counts `products.image` ("product image"), so the library refuses to delete an image a product shows.
- **Buttons in one row (owner, same day):** in the product form's 428px column the picker's two buttons (466px together) wrapped. `CoverImagePicker` now lays them out as two equal columns from a 22rem container (capped at `max-w-md`), stacked full width below — only on a phone — with shorter labels, "Choose from library" and "Upload from device" ("Uploading…" while busy). Shared, so the programme, event and story forms get the same row and labels (`program-form.test.tsx` updated to the new names). Also: the chosen-image card's pixel size no longer breaks from its "px"; at 390px a long image name made the product page 419px wide — fixed by letting the card's text column stretch (the name then truncates) and giving the product page's grid `grid-cols-1` below `lg`. Measured on the dev server: one row at 768 / 1024 / 1440 on the product (210px each), new-product and programme pages (220px each); stacked at 390; no sideways scroll empty or with an image chosen (chosen in the dialog, not saved; the product still has none).
- **Not changed:** the product form's own URL (slug) field (the blog form's was removed today, not this one), and the public card (it already showed `product.image`, falling back to `public/images/product-<slug>` files and then the placeholder).
- **Validation (2026-11-22):** API `catalog.spec.ts` + `media.spec.ts` 87/87, six new tests in "a product image" (refusals: an outside link on update and on create — no row written — and a private image; a library image accepted, `null` clears; an untouched pre-rule value still saves; the library reports "product image" and refuses the delete with 409); web 678/678 (`components/products/__tests__/product-form.test.tsx`, `lib/admin/__tests__/product-image.test.ts`); typecheck and lint clean for web and API. Dev server (API in watch mode, rebuilt): the section at 390 / 768 / 1024 / 1440, no sideways scroll, no page errors; on `medicine-kit` (active on mobile-health-clinic-bastar) chose a library image → saved → stored URL in `sailent_dev` → shown on the public campaign page's product card → removed and saved, leaving the product with no image as before. Not exercised: a device upload in the browser (the shared picker's flow, used by programmes, events and stories); full API suite, production build and Playwright not run.

### Featured-image picker: missing files and narrow columns; blog URL, tags and SEO fields removed — 2026-11-22 (local, uncommitted)

- **Reported by the owner:** on Admin → Blog (write or edit), the "Featured image" picker showed one tile as a broken-image icon with "Demo photograph 3 from the greener-communities-bhopal campaign" running down the sidebar one word per line.
- **Cause:** the seeded demo media rows (`demo/campaigns/<slug>/N.jpg`) store no URL, but `MediaService.present` (`apps/api/src/modules/media/media.service.ts`) builds `/uploads/<key>` for every public row, and no file exists there. `MediaPicker` filters on `item.url`, so the row was offered; the image failed and the browser drew its alt text in a tile with no fixed size. The existing unit test modelled demo rows with `url: null`, which is not what the API returns. Separately, the grid's `sm:grid-cols-5` followed the viewport, so in the blog form's side column the thumbnails were 33px wide at 1024px.
- **Fixed (`components/admin/media-picker.tsx`):** every image sits in a fixed 4:3 box that clips; a failed image (by `onError`, or found on mount when it failed before hydration) becomes a same-size "Missing" tile, disabled unless it is the chosen one; the chosen image's preview says the file is missing and can still be removed; the grid uses a container query (3 across below 20rem, 5 above). Applies to every `MediaPicker` (blog featured image, campaign cover, campaign gallery).
- **Not changed:** the API's derived URL and the demo rows themselves (owner decision whether demo media should have files, or be left out of public pickers). An object missing from R2 in production is now shown the same way.
- **Blog URL field removed (owner, 2026-11-22: "remove this input also"):** `BlogForm` no longer has the "URL" (`slug`) input, its "generated from the title" / "changing the URL redirects" hints, or the client-side slug derivation. The form sends no slug, so the API makes one from the title on create (`SlugService.allocate`) and keeps it on every update — retitling a post never moves its address. The hidden `previousSlug` stays (it revalidates the post's public page after a save). The new-post card description no longer lists "slug". The API still accepts a `slug` (and still retires an old one into `slug_history`) for any other caller. Recorded in `AGENTS.md` §11 item 26; `docs/phase-10.7.md` §E now disagrees (§9 row 41).
- **Blog tags and SEO fields removed (owner, 2026-11-22: "not required in the editor page"):** `BlogForm` no longer has Tags or the "Search appearance" group (SEO title, SEO description, Canonical URL); the side column is the featured image alone. **`blogFields` (`lib/admin/actions.ts`) now sends `tags`, `metaTitle`, `metaDescription` and `canonicalUrl` only when the form has them** — the API writes only what it receives, but `tags: []` replaces a post's tags and `null` clears an SEO field, so sending them regardless would have wiped stored values on every save. Stored values are therefore kept and still used publicly ("Tagged" links and `/blog?tag=` filtering; the page's SEO title, description and canonical) but **can no longer be edited or removed in the admin** — including a canonical URL, which points search engines at another site. Locally no post holds any (4 posts, 2026-11-22); production is not inspected. New posts get no tags; the public page falls back to the title, the summary and its own address. The API still accepts all four fields.
- **Validation (2026-11-22):** web 670/670 (four new picker tests: a failed image becomes a disabled "Missing" tile while the good one stays choosable; a failure before hydration is caught; a still-loading image is not marked; a chosen missing image says so and can be removed; three in `lib/admin/__tests__/blog-fields.test.ts`: an update and a create from the form send no slug, tags or SEO fields, and a field a form does have is still sent); `@sailent/api` typecheck and lint clean; `@sailent/web` typecheck and lint clean; Prettier clean on both changed files (`pnpm prettier --check .` still reports 56 tracked files outside this change, e.g. under `.agents/skills/` and nine admin/public pages in `apps/web`). Dev server at 390 / 768 / 1024 / 1440: tiles 100 / 129 / 61 / 61px wide, all equal, the demo row "Missing" and disabled; no URL, tags or SEO fields on Write article or on an existing post, no sideways scroll. API `test/blog.spec.ts` 45/45, with two new tests: retitling a published post with no slug keeps its URL and the page still serves; a save that omits tags and SEO fields keeps them. Full API suite, production build and Playwright not run.

### Blog editor: Tiptap over Markdown — 2026-11-22 (local, uncommitted)

- **Owner:** "use the latest modern market-standard editor, easy to use" for the admin blog page. Chose **Tiptap** (MIT; over MDXEditor and BlockNote) and **today's formatting set** (over adding tables and video).
- **Built:** `components/admin/article-editor.tsx` replaces the Markdown textarea in `BlogForm`: a sticky toolbar (text style — paragraph / heading / subheading / small heading; bold, italic, inline code, link, bulleted and numbered lists, quote, image from the Media library, undo/redo), a menu on selected text (bold, italic, link), ⌘B / ⌘I / ⌘E / ⌘K / ⌘Z, Markdown as you type (`# `, `## `, `### `, `- `, `1. `, `> `), a link dialog (adds `https://` to `example.org`; refuses anything the page would refuse), an image dialog (public images only, alt text from the library), a word count and reading time, and the unsaved-changes guard on every edit. Still saved as Markdown in the hidden `content` field: the server action, API and database are unchanged.
- **Safety and fidelity:** the schema holds only what `lib/blog/markdown.tsx` draws (no code blocks, strikethrough, underline, rules, line breaks, nested lists or multi-paragraph quotes; pasted Word text keeps its words). The Markdown writer is hand-written for the renderer's dialect (no escapes; `__…__` bold around `*…*` italic; marks nested by the widest run). Posts are loaded by walking the renderer's own React elements (`markdown-to-editor.ts`): one parser, no HTML. `react-dom/server` was tried first and refused by the production build (not allowed in App Router code) — caught by the isolated-copy build, not by typecheck.
- **Dependencies:** `@tiptap/react`, `pm`, `core`, `starter-kit`, `extension-image`, `extensions`, `extension-heading`, `extension-blockquote`, `extension-list-item`, all pinned at **3.33.0** (17 days old; 3.35.0 was 2 days old). `@tiptap/markdown` was added and removed again (its converter escapes characters the renderer does not unescape). `pnpm audit --prod`: no advisory touches the editor stack.
- **Found in the browser and fixed (isolated copy, production build):** (1) **Enter in a quote did nothing** — a quote holds one paragraph, so the usual split was refused and the writer could not leave it (the test's link landed inside the quote). Enter now behaves as in a heading: at the end an ordinary paragraph starts after the quote; in the middle the quote splits in two; at the start an empty paragraph opens above; an empty quote becomes a paragraph. (2) **Shift+Enter typed a space** (the page has no line breaks): it now starts a new paragraph or list item, as Enter does. On Chrome for Android, ProseMirror leaves Enter keys to the browser (to protect on-screen keyboards), so Shift+Enter from a hardware keyboard there still gives a space — which is what the page shows for a line break anyway. (3) **The toolbar stuck behind the admin header** (`top-0` under the sticky `h-14` header; at 390px its first row was covered): now `top-14`, and solid so no text shows through the buttons. (4) **The editor's styles are now the public page's own** (`renderMarkdown`: paragraph spacing, smaller muted lists with 8px gaps, the quote's padding and colour, links underlined in the text colour), with no gap above the first block; a mis-scoped `first:[&_p]:mt-0` (Tailwind v4 applies variants left to right, so it zeroed every paragraph's top margin) is gone. (5) **⌘K in the article also opened Quick jump** (the admin header listens on the window): the editor stops the event, and the header ignores a ⌘K that was already handled. Also: the first run's selection-menu check passed on the toolbar's own Italic button before the menu appeared; it now waits for the menu's button and checks that the menu sits above the selection.
- **Validation (2026-11-22):** web 663/663 — `article-editor-schema.test.ts` (14 articles incl. the e2e fixture publish byte-for-byte identically after an edit-and-save, and saving again changes nothing; tables, code blocks, strike/underline, nested lists, `javascript:` links and data: images cannot enter; real key presses: Enter at the end of a quote, twice, in the middle, at the start and in an empty quote, and Shift+Enter in a paragraph and in a list), `article-editor.test.tsx` (labelled text box, named toolbar, Markdown submitted, `javascript:` link refused, only public images offered — this test caught a real bug: Tiptap's `useEditorState` stays empty until the first edit, which would have left the editor on its placeholder); the 4 local dev posts round-trip identically (checked with a temporary test); typecheck, lint and Prettier clean. **Browser** (isolated copy, production build, `db:prepare-e2e`): the new **`e2e/admin-blog-editor.spec.ts` — 7 passed, 2 skipped** (desktop, mobile, mobile-xs; the writing test runs on desktop only because it writes a row): writing with `# `, ⌘B, `- `, `> ` and Enter out of the quote, Shift+Enter, the ⌘K link dialog with text to show, the selection menu (its own button; italic applied) — the hidden field holds exactly the expected Markdown; **Create draft → the post reopens identical** (stored with CRLF line breaks: a browser submits form fields that way, the old textarea did too, and the renderer reads both); paste from Word keeps the words and drops table, underline, strike and colour; the fixture article opens as readers see it, with no sideways scroll down to 320px, and in a long article the toolbar sticks under the 56px header. A scratch spec (in the copy, not committed) also **published** the article on desktop and Pixel 5 — **the public page shows the same** heading, bold with italic inside, link text, list and quote — after confirming the password the only way the admin offers, on Admin → Reports after a refused export (§5.0). `admin-blog.spec`: "opens the blog list" fails as before (§9 item 38), so its serial lifecycle test did not run; it would also fail at `openSensitiveWindow` (§9 item 40).

### Team hero: editorial, typography-led — 2026-11-22 (local, not pushed)

- **Owner's brief** ("Premium Editorial Hero Section Redesign" for /team): editorial split hero, new copy, "Meet our team" scrolling to the grid, subtle animation (Motion preferred), cards with photo / name / small TEAM label, keep search and category filters. **Conflicts named and decided by the owner:** keep the approved brand (green, Inter — not the brief's orange #EB6A1F / navy #102A43 / #FAF8F5 / Manrope, §11 items 10–12); a **typography-led** hero until genuine team photographs exist (only shibu's portrait looks real; the brief forbids generated or stock portraits); cards **name below the photo, no label, no glass**; **search only** (filters stay removed).
- **Built:** `InteriorHero` variant `editorial` (`components/sections/interior-hero.tsx`): hairline under the breadcrumb, ruled uppercase eyebrow, h1 at clamp(2.5rem → 4.25rem) with −0.035em tracking, lead at a 34rem measure, actions, aside with a vertical rule from `lg`. `TeamDirectory`: eyebrow "Our people", h1 "The people behind every possibility.", the brief's lead, "Meet our team" (`<a href="#team-members">`, the site's smooth scroll, instant under reduced motion), the head count ("07 team members", the number said once to screen readers); the grid section "Our team" (h2) with the search; the hero's faces removed. `MemberCard`: portrait (12px corners, hairline ring, no shadow), the name under it; initials on a flat tint when there is no photograph.
- **Animation:** CSS `rise-in` (opacity + translate, no layout cost): the eyebrow, then the heading word by word (80–300 ms stagger, 560 ms each), then the lead, the CTA and the count; everything settled by ~0.9 s. Under `prefers-reduced-motion` there is no animation and every element is visible at once. **Motion not installed:** with a typography-led hero there is nothing to reveal or parallax, and a client-side library starts server-rendered text invisible until hydration — against the brief's own "avoid delaying content visibility" and "no unnecessary dependencies". Worth adding when genuine photographs arrive (image reveal, gentle parallax).
- **Validation (2026-11-22):** web 632/632 (editorial variant: one h1 named by the whole sentence, five staggered words, no photograph; Team: the brief's copy, the CTA to `#team-members`, the count, no portraits in the hero, h2 "Our team"); typecheck and lint clean; 390 / 768 / 1024 / 1440 and dark: no sideways scroll; the entrance runs and settles; reduced motion: no animation, all visible, instant scroll; the CTA lands below the sticky header; all 7 card photographs load; axe clean (1440 light, 390 light, 1024 dark). **Isolated copy, production build:** `phase-9.spec` 8/8 on desktop and mobile (the Team test included). **Lighthouse 12.8.2** (mobile emulation, devtools throttling) — performance / accessibility / best practices / SEO, CLS, LCP: Team 96/100/100/100, 0, 2.18 s; About 98/96/100/100, 0, 1.92 s (the 96 is the orange button below the hero — the owner's accepted contrast exception); Programs 96/100/100/100, 0, 2.35 s; Stories 98/100/100/100, 0, 1.99 s; Events 98/100/100/100, 0, 1.88 s. Every LCP under 2.5 s, no layout shift.

### Inside-page heroes rolled out: live text, no baked titles — 2026-11-22 (local, not pushed)

- **Owner:** asked for a senior take on the About / Team / Programs / Stories / Events banners (page titles baked into the images); reviewed a side-by-side board (private artifact: https://claude.ai/artifact/Ms6tWxTLDHtyCv4F9Kk3C5); chose against the photo overlay because hero photos will change often; approved the recommendation, including replacing the owner-approved Events banner (§11 item 14).
- **Now live in code** (`AGENTS.md` §11 item 25): `InteriorHero` (`components/sections/interior-hero.tsx`) on all five pages — visible breadcrumb, badge, real h1, lead. **About** and **Programs**: `split` (`about-hero-photo.webp` = the About banner cropped above its baked title; `programs-hero.webp` = the title-free original); About's facts only from Admin → Settings via `getOrganisationRecords` (12A, 80G, registration date; none entered locally, so absent). **Stories**: `compact` + count of published stories (unfiltered view only), the existing featured story leading. **Events**: `compact` + count of upcoming events (Suspense with a same-size skeleton), `NextEventFeature` leading "Upcoming events" while no search or month is chosen; the listing itself unchanged. **Team**: no banner; `TeamDirectory` renders the compact hero as the page header (h1 "Our team", faces, search). Programs' listing intro kept its words at section size (it out-sized the h1). Removed: `about-hero.tsx`, `programs-hero.tsx`, `stories-hero.tsx`, `events-hero.tsx`, `team-hero.tsx`, and the `/dev/heroes` preview (its job done). The old banner images stay in `public/images/`, unused.
- **Also fixed:** the "Featured story" pill measured 4.37:1 (needs 4.5:1) — now the badge colours the heroes use.
- **Tests updated to the approved design:** `journeys.spec` (Events h1 is the new heading; the journey clicks the event in the listing, since the spotlight's "Register" link for the same event comes first); `phase-9.spec` (Team h1 "Our team"; the stale "Leadership Team" expectation — a pre-existing failure — now asserts leadership is NOT on /team, as the unit test does); `team.test.tsx`.
- **Validation (2026-11-22):** web 630/630; typecheck and lint clean; all five pages at 390/768/1024/1440: one visible h1, no sideways scroll, no console errors; axe at 390 and 1440 clean except About's orange button below the hero (the owner's accepted Donate-orange contrast exception, §11 item 12). **Isolated copy:** `pnpm build --force` ✅, `db:prepare-e2e` ✅; full Playwright on desktop, mobile and mobile-xs (as the 2026-11-21 baseline): **411 passed, 48 failed, 130 skipped, 32 did not run — no new failures**; the three no longer failing are the corrected `phase-9` Team test on each project. Run again explicitly: the Events journey (desktop, mobile), the events listing specs, `phase-9` Team, one h1 per page, no horizontal scroll — all pass; the six accessibility failures in that run (`/`, `/campaigns/school-kits-jharkhand`, `/stories/sunita-finished-school`) are the known ones, on pages this change does not touch. Made after the copy was synced and checked separately: the split photo at 4:3 on laptops too (About's next section now shows on the first screen) and the Featured-story pill colour (axe clean).

### /team: compact name-only cards, search kept, no filters; admin department optional — 2026-11-22 (local, not pushed)

- **Owner, in three steps:** "what if the team member can have their role and responsibility?" (built: editable role, department and responsibilities on the card); then "all the team have the same role, so only show Team?" — option 2: **the card shows only the photograph and the name**; then "if the team role is the same, why these filters?" — remove the filters and the search box; then "keep the search bar, make the card modern, not that much bigger" — **search back (names only), smaller modern cards**; then "redesign this section, the purpose is not showing" — **a header panel that reads as the team**. This entry records the final state.
- **Bug found and fixed:** the admin form had **no department field** and every save wrote department "Team" (and a generated bio when none was set). Now the form has an optional **Department** select for staff (Programmes / Community outreach / Operations; trustees stay "Trustees"); the server actions save it as entered (empty clears it) and refuse a value outside the list.
- **Designation:** staff are "Team" again (read-only field, set by the server action); trustees type theirs, as before.
- **Responsibilities (bio):** a visible optional field (max 200, counter, "not shown on the public Team page"); an empty field clears it instead of storing a generated sentence; the old generated sentence is not pre-filled as if written by someone. Publishing (`changeTeamStatus`) still fills an empty bio with that sentence (unchanged).
- **/team header:** one rounded panel with a faint brand wash: a **"Meet the team" badge** (people icon), the h2 "Our team" at h1 size, the intro line, a **row of up to five overlapping team faces** (real photographs only, decorative; "+n" for the rest) with **"7 team members"**, and under a hairline the labelled **search box** (names only; an empty result says so and offers "Clear search"; the count is announced to screen readers). **No department filters**. Cards are compact — 2 / 3 / 4 / 5 / 6 across (phone / `sm` 480 / `md` / `lg` / `xl`, about 210px wide at 1440 instead of 320) — a 4:5 portrait with the **name on a frosted label inside the bottom of the photo**; a small lift and photo zoom on hover (still under reduced motion). "Show more people (n)" only beyond twelve. Shared rules in `lib/team/roles.ts`.
- **No migration** (the columns already existed; API DTO unchanged).
- **Validation:** web 620/620 (header badge, faces and head count; card shows nothing but the name; directory has no filters, searches names only with an empty state, pages by twelve; form: staff designation read-only "Team", department and responsibilities optional, responsibilities limit, generated bio and "Team" department not pre-filled, trustee designation required); typecheck and lint clean; `/team` at 390/768/1024/1440 no sideways scroll; axe clean (1440, 390, 1024 dark); the department/responsibilities form layout was screenshotted signed in at 1440 and 390 in the isolated copy before the designation went back to read-only.
- **For the owner:** nothing required. The department is only a record now; a member whose stored department is the old "Team" gets it cleared on their next save unless one is chosen.

### The /team directory redesigned — 2026-11-22 (local, not pushed)

- **Owner:** "make this team page section more elegant … modern so the user has a good experience" (screenshot of the six-across grid).
- **What changed** (`components/team/member-card.tsx`, `team-directory.tsx`): no card-within-a-card — a 4:5 portrait with 16px corners, the name, and **what the person does** (the designation, with the department under it; a generic designation such as "Team" gives way to the department; a department repeating the designation is not shown twice) instead of a "Team" pill on everyone. Grid 2 / 3 / 4 across (phone / tablet / laptop), 8 at a time with "Show more people (n)". Filters are 8px buttons in sentence case with counts ("Everyone 7"), only departments that have people, and scroll sideways on a phone instead of wrapping; a labelled `type="search"` box (it had no label); a polite live count ("7 people", "Showing 8 of 10 people"); an overline "The people behind the work" over the h2. A member without a photograph shows their initials — the card used to fall back to **another member's portrait**.
- **Validation:** web 614/614 (team tests updated: role line, the initials fallback, filters with counts); typecheck and lint clean; no sideways scroll at 390/768/1024/1440; axe (WCAG 2.2 AA tags) on the section: no violations at 1440 and 390 light, 1024 dark. Screenshots before/after in the session scratchpad.
- **For the owner (content, not code):** the live record "shibu" is lower-case with the generic designation "Team" and a different photo style; "Neha Sharma" is "Volunteer Coordinator" although the volunteer programme was removed — both are edited in Admin → Team. `AGENTS.md` §10 still calls `/team` retired (§9 item 39).

### The volunteer programme removed, the data kept — 2026-11-22 (committed as `eca6a0a`, not pushed)

- **Owner:** "remove the volunteer completely, because that volunteer task should team staff also do". Answers: keep the tables and remove the code; the campaign FAQ default becomes "You can share this campaign with people who may want to help, or come to one of our events. The Events page has the details."; sign-in codes only to donor addresses.
- **What changed:** see `CHANGELOG.md` (2026-11-22) and `AGENTS.md` §11 item 24 (also items 5, 13, 14, 21 and §10). Web routes `/volunteer`, `/verify/[code]`, `/dashboard/volunteering`, `/admin/volunteers*` deleted; API `volunteers` module, report, export dataset, dashboard count, public figures and event DTO fields removed; worker processor and the five `volunteer.*` templates removed from registry and seed; header "Get involved" → Events; contact subject and FAQ section retired (stored values kept).
- **Security change:** `AuthService.signInRecipient` looks at donors only. New refusal test: an address held only on a (live, `applied`) volunteer record gets no `donor.login_code` job and the same `{ sent: true }` (`apps/api/test/account-security.spec.ts`).
- **Kept, unused:** the volunteer tables, enums, event columns, `event_registrations.volunteer_id`, contact-subject constraint, permission rows, existing template rows, seed demo volunteers, the seed's "volunteering" FAQ (now under admin "Retired section", hidden on `/faq`), the seed event slug `volunteer-orientation-october` (title "Community Clean-up Drive") and the seed team member "Volunteer Coordinator". Web mock fixtures (`lib/mock/events.ts`, development fallback only) still mention volunteers.
- **Validation (2026-11-22):** typecheck, lint (15/15), Prettier clean. Validation 289/289, web 611/611, worker 91/91, `@sailent/ui` typecheck/lint, API **937 passed, 0 failed**, 9 skipped (full run). Isolated copy: `pnpm build --force` ✅, `db:prepare-e2e` ✅. Full Playwright: on desktop, mobile and mobile-xs the **51 failures are exactly the 51 of the previous run (2026-11-21)**, none new; the removed volunteer specs are gone. (That run also included the WebKit `tablet` project, which cannot start under the local Chrome-channel config, 160 launch errors, and local helper specs; neither counts.) The new checks pass on desktop and mobile: `/volunteer` and `/verify/…` 404, `/dashboard/volunteering` 404 signed in, no header/footer link, the events panel, templates and reports pages.
- **Stale e2e assertions found and corrected:** `admin-notifications` "lists a template…" expected an h1 "Email templates" (the page says "Email notification templates") and `admin-reports` expected a heading "Campaigns" ("Campaign performance"). Neither ran in the full suite: an earlier test in each serial file fails (pre-existing), so the rest is skipped.
- **Open (owner):**
  1. **Drop the volunteer tables?** Only after an export, by a hand-written migration, applied locally first; production by a human (`AGENTS.md` §5, §8).
  2. **Legal read of the privacy policy:** it now says past applicants' records are kept three years after the engagement ended; those people can no longer sign in to see them (requests go through the contact page).
  3. **`verifyOtp` still opens an account for a correct code from an unknown address** (the Phase 8 change for volunteers). With codes now sent only to donors it is reachable only by guessing; restore the pre-Phase-8 refusal? (`SECURITY.md`).

### Team in the header navigation — 2026-11-22 (committed as `eca6a0a`, not pushed)

- Owner: "in navbar add team page button". `{ label: 'Team', href: '/team' }` after About in `primaryNav` (desktop and phone menu); fits on one line at 1024 px. `AGENTS.md` §11 item 5.

### Spotlight and testimonials restored with placeholder content — 2026-11-21 (committed as `eca6a0a`, not pushed)

- Owner: "for now it will be dummy data only, in future I will replace with real data — revert those sections". `hidden-sections.ts` flags set to true; `journeys.spec` now checks both sections are shown; testimonials rail without `scroll-smooth` (the Phase 5 LCP fix); spotlight heading in sentence case.
- **Open (launch blocker for these two sections):** the press marks and named quotes are invented; replace with confirmed coverage and consented quotes, or switch off, before launch (`AGENTS.md` §11 item 3, §10).

### Minimal assurance strip on the donation card — 2026-11-21 (local, uncommitted)

- **What:** `campaign-trust.tsx` is one row of three small tinted icons with short labels ("Tax relief (80G)", "Secure payments", "Email receipt"), no sentences (owner: "too much info"). The 80G sentence remains in the campaign FAQ; "Trusted NGO" was replaced because it is an unrecorded claim. `AGENTS.md` §11 item 20 updated.
- **Validation:** web 530/530; lint and typecheck clean; isolated copy screenshots at 390/1024/1440; `campaign.spec` "keeps the donation card in view", "keeps the donation card in the page on a phone" and "does not scroll sideways" pass on desktop, mobile and 320 px.

### Four default campaign FAQs removed — 2026-11-21 (committed as `2d42f97`)

- **What:** at the owner's request, the campaign FAQ defaults no longer include "Can I give every month?" or the three campaign-specific questions (what it pays for, where it works and who it helps, how much is still needed and until when). Five general defaults remain (`campaign-default-faqs.ts`, `AGENTS.md` §11 item 21).
- **Validation:** web 530/530 (default-FAQ tests rewritten, one checking the removed questions stay out); typecheck and lint clean.

### General FAQs on every campaign — 2026-11-21 (committed as `0b694fb`)

- **What:** six general questions now follow each campaign's own and campaign-specific FAQs, modelled on a peer's list the owner gave and rewritten to records only (`campaign-default-faqs.ts`, `AGENTS.md` §11 item 21). The peer's unprovable or forbidden claims were named to the owner and left out.
- **Validation:** web 534/534 (4 new, one asserting none of the left-out claims appears); typecheck and lint clean; isolated copy: all ten FAQs on `school-kits-jharkhand`; `campaign.spec` shows only its 4 known failures.

### Related FAQs on every campaign — 2026-11-21 (committed as `1a2d49f`)

- **What:** the campaign page shows the campaign's own FAQs, then related defaults built from its record each render: what it pays for, where it works and who it helps, how much is still needed and until when (`apps/web/src/components/campaigns/campaign-default-faqs.ts`; `AGENTS.md` §11 item 21). Owner's choices: built live (not stored rows), these three topics, no receipt/payment/80G default.
- **Validation:** web 530/530 (5 new); typecheck, lint, Prettier clean; in the isolated copy (Next 16 build) the FAQ section was checked on `school-kits-jharkhand` (active) and `tailoring-training-centre` (completed) at 390 and 1280; `campaign.spec`/`donations.spec` show only the 4 known campaign-page failures with unchanged axe counts.
- **Note:** the nine seeded campaigns still carry their two generic stored FAQs ("How is the money spent?", "Will I get a receipt?"); the first suppresses the "what it pays for" default. Editing or removing them is an admin content task.

### Next.js 16 — upgraded 2026-11-21 (committed as `a6a701b`)

- **Why:** a save stuck on "Saving…" under server load (next section); the owner chose the upgrade. **Now:** `next` 16.4.6 (React canary bundled by Next), `@types/react(-dom)` 19.3, `@next/eslint-plugin-next` 16.4.6. API, worker and database untouched.
- **Changes the upgrade needed:** the 13 `revalidateTag(tag)` calls in `lib/admin/actions.ts` became `updateTag(tag)` (Next 16's read-your-writes form for server actions, the same "editor sees it at once" behaviour); `src/middleware.ts` became `src/proxy.ts` (`export function proxy`; always Node, so the `runtime` setting went; its test is `src/__tests__/proxy.test.ts`); `<html data-scroll-behavior="smooth">` keeps page changes jumping to the top at once (checked: 3000 px down → 0 on the next frame).
- **Found on the way, fixed:**
  1. **Turbopack builds dropped Inter's metric-matched fallback** (`Inter Fallback`; Manrope's and Caveat's stayed), so text drew in an unadjusted system font until Inter arrived. Defined in `globals.css` with next/font's own values for Inter, and next/font's adjustment turned off for Inter (`layout.tsx`); the built CSS is `Inter, Inter Fallback, system-ui, sans-serif` again.
  2. **The home page's impact ticker overflowed 320 px by 3 px** once fonts loaded, on Next 15 too; the missing fallback made the two 320 px tests catch it. The sentence may now wrap below 360 px (`hero-section.tsx`); one line from 360 up, as before.
- **Regression test:** `e2e/save-under-load.spec.ts` (desktop): staff load the campaign editor 8 times at once while a donor saves the profile, five rounds; every save must show "Profile saved". On Next 15.5.29 it failed every run (4 of 4; stuck at save 1 or 2, "Saving…" on screen); on 16 it passes (3 of 3 alone, and in the full suite). It signs in a donor of its own (`SAVE_UNDER_LOAD_DONOR` in `global-setup.ts`), because `dashboard.spec.ts` signs the project donors out, and uses client addresses of its own so its load does not spend the shared rate-limit budget.
- **Validation (2026-11-21):** web 525/525, validation 317/317; `pnpm typecheck` and `pnpm lint` 15/15; Prettier clean. Builds (isolated copy): `next build` (Turbopack) and `NEXT_OUTPUT=standalone` (the Docker path; Docker itself is not installed here). **Full e2e** (desktop, mobile, 320 px): 380 passed, 77 failed, 129 skipped, 32 did not run, against **Next 15.5.29 on `c65d58f`: 376 passed, 80 failed**, same setup. Every failure on 16 also fails on 15 except one: the desktop sign-in page's axe check, 2 colour-contrast nodes (white on the brand orange), which failed the same way on HEAD in earlier runs (flaky, known). Four that failed on 15 pass on 16 (the contact form, campaign-listing search and status menu). Screenshots of home, a campaign, About, the dashboard and two admin pages at 390/768/1024/1440: identical, or anti-aliasing only.
- **Owner:** restart your own `next dev` (it was started on 15.5); since Next 16 it writes to `apps/web/.next/dev`. Next 16's build no longer prints "First Load JS"; measure page weight in the browser (`docs/ui-feedback.md` §9).

### A save stuck on "Saving…" under server load: Next.js 15.5.29 — investigated 2026-11-21, fixed by Next.js 16 the same day

- **Symptom:** a server-action save (seen on the donor profile) can stay on "Saving…" forever, with no error anywhere, although the save itself succeeded: the action's response is HTTP 200 with `{"ok":true}`. It happens only when the server is busy at the same moment (other pages rendering); never when the server is idle.
- **Reproduced** in the isolated copy (production build, e2e database) with a throwaway probe: the donor saves while staff load the campaign editor. On Next **15.5.29**: about half of the saves never finished (e.g. 3 of 6, 4 of 8, 5 of 8; one waited 150 s more and never finished). With no staff load: 16 of 16 finished. Present on `23b08da` too (3 of 6), so it predates the UI feedback work.
- **What it is:** the server's answer is complete and identical in stuck and finished runs (same 86 KB, same rows, only request ids differ), and the browser logs nothing. After a save, Next re-renders the page into the action's response (`revalidatePath`, and also any cookie write in the action). Under load that response streams in with gaps, and the browser wedges while applying the new tree. With no re-rendered tree in the response (an experiment that removed both), 6 of 6 finished under the same load. Turning off streamed metadata (`htmlLimitedBots`) did not help.
- **Cause, as far as the evidence goes: the framework.** Next 15.5.29 is the newest 15.5 release and bundles React `19.2.0-canary-0bdb9206-20250818`. Next **16.4.6** (bundling React `19.3.0-canary-278794d7-20261002`) did not reproduce it: **32 of 32** saves finished, including under heavier load with the same timing. The exact upstream change was not pinned down (React's lazy-loading instrumentation changed in between, PR #35521); the experiment is the evidence.
- **Scope:** any server action that re-renders the page, and possibly RSC navigations, under load. Production traffic on Cloud Run is lighter than the probe, but the risk is real for admins working while the site is busy.
- **Not changed:** no workaround was added. Moving the refresh out of the action (`router.refresh()` afterwards) would only move the same wedge elsewhere.
- **Owner decision:** upgrade to Next 16 (a planned piece of work; see below), or accept the risk for now.
- **Next 16 upgrade, what the experiment showed:** it builds (Turbopack by default) once `revalidateTag` gets its new second argument (13 call sites in `lib/admin/actions.ts`); `middleware.ts` still works but is deprecated in favour of `proxy.ts`. Not yet checked: caching behaviour changes, the full test suites, the e2e suite, the Docker build. The probe would become a permanent e2e test with it.

### After a save, the page goes to the message — 2026-11-19 (local, uncommitted)

- **What changed:** every save-result message on the site is scrolled into view and focused after a save (`useRevealResult`; AGENTS.md §11 item 18). Details are in `CHANGELOG.md`.
- **Tests:** web ✅ 458/458; typecheck and lint ✅. Checked in Chrome on Admin → Settings.
- **Known issue (pre-existing, not changed):** Prettier reports 8 committed files under `apps/web/src` as unformatted (admin `campaigns/[id]`, `events/[id]`, `events/[id]/check-in`, `preview`, `preview/[entity]`, `programs/[id]`, `team/[id]` pages, and `lib/content/events.ts`). None was touched by this work.
- **Local data:** the organisation name in settings now reads "Sailent Foundation" again (set by the owner).

### Admin settings without re-authentication — 2026-11-19 (local, uncommitted)

- **What changed:** saving Admin → Settings no longer asks for the password (owner's decision, AGENTS.md §11 item 17; SECURITY.md updated). Still guarded by `settings.update` and audited. Details are in `CHANGELOG.md`.
- **Tests:** API settings, RBAC and CMS ✅ 91/91; web ✅ 453/453; database ✅ 180/180.
- **Local:** the roles screen shows "Change settings" as sensitive until the seed is re-run (display only).

### Donation receipt PDF: the owner's design — 2026-11-19 (local, uncommitted)

- **What changed:** the receipt PDF (emailed and downloaded) follows the owner's layout; the owner's choices are in AGENTS.md §11 item 16 and the details in `CHANGELOG.md`. The API now needs `APP_PUBLIC_URL` in production (for the QR); the Cloud Run template sets it.
- **Tests:** documents ✅ 17/17; worker ✅ 91/91; API donations and config ✅ 82/82; web ✅ 453/453; typecheck and lint 15/15; `pnpm check:deploy` 46/46.
- **Local data:** the organisation name was the test leftover "Attributed 42cab1d6"; the owner set it back to "Sailent Foundation" (2026-11-19).

### Donation success page: the owner's design — 2026-11-19 (local, uncommitted)

- **What changed:** `/donation/<reference>` once paid is the owner's layout in the brand's colours, with "Download receipt (PDF)" and "Share this campaign". Also new: the `@sailent/documents` package and `GET /donations/:reference/receipt/pdf`. The owner's choices are recorded in AGENTS.md §11 item 15; details are in `CHANGELOG.md`.
- **Tests:** web ✅ 453/453; API donations ✅ 62/62; worker ✅ 91/91; documents ✅ 5/5; validation ✅ 317/317; typecheck and lint 15/15; `pnpm check:deploy` 46/46. Checked at 390, 768, 1024 and 1440px against the local donation `DON-TX7B7Z8D`.
- **One screen (owner's follow-up the same day):** from `lg` the paid state fits a laptop screen under the header with no scrolling: checked at 1024×768, 1180×720, 1280×720, 1460×725 and 1920×1080. Web ✅ 453/453 afterwards.
- **Local data, owner to decide:** the local `organization_name` setting reads "Attributed 42cab1d6", a leftover from an earlier test run (`settings.spec.ts` restores whatever it finds, so it keeps it). The page's "Received by" shows it. Not changed.
- **Known issue (pre-existing): API suites race each other.** They run in parallel against one database (`TEST_DATABASE_URL` is `sailent_dev`), and fixtures from one suite reach another's counts. On 2026-11-19 four different tests failed this way once each (`public-api` ×2, `media`, `rbac`, and `donations` › reconciliation), and each passed alone. Fix: a separate test database, or running the API files one at a time.

### Donation receipt email and PDF receipt — 2026-11-19 (local, uncommitted)

- **What changed:** the donation thank-you is now a professional receipt email with the receipt attached as a PDF, and an edited template shows as a note only when its body differs from the shipped wording (the event email too). Details are in `CHANGELOG.md`.
- **Tests:** worker ✅ 113/113; API `notifications.spec.ts` ✅ 32/32; typecheck, lint and Prettier clean.
- **Local data:** `donation.confirmation` and `volunteer.approved` were restored to the shipped wording through the admin API. They held test leftovers, because the API suite runs against `sailent_dev` (`TEST_DATABASE_URL` names it too); the suite now restores what it edits.
- **Not done:** a real send through Resend. The email and PDF were checked as rendered files, and the processor against the local database with Resend stubbed.

### Security audit — 2026-11-19 (local, uncommitted)

A full application security audit. The fixes and their reasons are in `CHANGELOG.md` (2026-11-19, "Security audit: fixes"), and the control status in `SECURITY.md` (rows dated 2026-11-19).
- **Fixed, each with a regression test that fails without the fix:** an unauthenticated file write through the campaign video upload server action (high, proven on a production build, then re-tested after the fix); `next` 15.5.29 and three transitive patches (critical/high advisories); rate limits on the public event routes; the open redirect after donor sign-in; body-parser refusals answered as 500; uncapped upload form fields; the BFF proxy's unbounded body read.
- **Validation (2026-11-19):** API ✅ 979 passed, 9 skipped; web ✅ 445/445; worker ✅ 75/75; validation ✅ 300/300; config ✅ 49/49; database ✅ 180/180; typecheck and lint ✅ 13/13; Prettier clean on the changed files; production build ✅ in an isolated copy (Next.js 15.5.29, 39/39 static pages). `pnpm audit --prod`: 0 critical, 2 high, 3 moderate.
- **Known issue (pre-existing, not changed):** `public-api.spec.ts` › "splits the default listing between open and closed" can fail in the full run, when `cms-communications.spec.ts` creates or removes its `p13-…` campaigns between the test's three queries. It passes on its own (47/47 on 2026-11-19). Seen once; the earlier full run that day passed it.
- **Restart the running dev servers.** `next dev` was started before the upgrade and still runs Next.js 15.5.25 from memory.

**Owner decisions found by the audit (nothing changed):**
1. **Campaign videos are blocked by the site's CSP** (YouTube, Vimeo and direct files; seen in Chrome). Fix: add `https://www.youtube-nocookie.com` and `https://player.vimeo.com` to `frame-src`, and a `media-src` for the media host.
2. **The campaign video upload cannot work in production**: files written after the build are not served (404 on `next start`), and Cloud Run's disk is per instance and in memory. Move it to the media library's object storage or remove it, then lower `serverActions.bodySizeLimit` from 100 MB (any caller can send that much to any server action).
3. **Major upgrades:** `drizzle-orm` ≥ 0.45.2 (high; not reachable here), `zod` 4 (high; bounded by the 100 kB body limit), Nest 11 (`@nestjs/core` and `file-type` moderates; neither path is used). CI's audit job keeps failing until these are done.
4. ~~One "Super Admin" role or the existing five~~ **Corrected 2026-11-19:** there is nothing to decide. The seed has a single role, `SUPER_ADMIN` (`permissions: '*'`); the other roles were retired in Phase 8 (`RETIRED_ROLE_KEYS`). The audit report's "existing five roles" was wrong.
5. The open items already listed below and in §9: `@Sensitive()` removed from the attendee list (row 31), the 12A/80G line and the placeholder support line on the website pass (row 35), the runtime database role (`SECURITY.md`, "App database role"), and the production database residue (`SECURITY.md`, HIGH, human-only).

### Registration email: PDF passes and professional layout — 2026-11-19 (local, uncommitted)

- **What changed:** the confirmation now attaches the passes as a PDF (one page per person, the website pass's design) and uses a professional layout. Details are in `CHANGELOG.md`.
- **Dependency:** `pdf-lib` 1.17.1 added to the worker.
- **Tests:** worker suite ✅ 72/72; typecheck, lint, Prettier and build clean. The built `dist/` contains the logo, PDF and email modules.
- **Checked:** the gate kiosk read a QR code taken from the PDF. A real send through Resend was accepted (19 Nov 00:56 IST).

**Owner questions found on the website pass (not changed):**
1. `event-entry-pass.tsx` and `download-pass.ts` print "Section 12A & 80G Registered NGO" as fixed text. AGENTS.md §10 forbids tax claims until the owner provides them, and settings hold no 12A/80G details. The PDF leaves it out.
2. `download-pass.ts` falls back to a placeholder support line, "hello@sailentfoundation.org | +91 98765 43210", when none is set. The PDF and the email show only recorded contacts.

### Registration email with passes and payment — 2026-11-19 (local, uncommitted)

The confirmation sent after every registration now includes each person's pass (number and QR code, inline and attached) and, for paid bookings, the amount paid, the payment reference and the date. Details are in `CHANGELOG.md`.
- **Tests:** worker suite ✅ 60/60; typecheck, lint and Prettier clean.
- **Checked:** the gate kiosk read the QR code taken from the email. A real send through Resend was accepted (send log `sent`, 19 Nov 00:28 IST).
- **Not done:** a personal "view your pass" link (guests have no account, so it needs a signed link); a cancel link in the email.

### Gate desk Auto-Admit result and Admitted list — 2026-11-18 (local, uncommitted)

**Fixed:**
- A fresh Auto-Admit showed "ALREADY ADMITTED".
- A pass held up was looked up again about 1.2 seconds later.
- The Admitted tab emptied on every reload.

Details in `CHANGELOG.md`. Web suite ✅ 428/428; typecheck, lint and Prettier clean. **Not checked end to end on a fresh admission in a browser:** every pass on the local event was already admitted, so that path is covered by the kiosk test. Seven pre-existing `text-2xs` uses remain elsewhere in the kiosk.

### Gate desk "Exit Desk" crash fixed — 2026-11-18 (local, uncommitted)

- **Cause:** the scanner was asked to stop twice, and the second request threw from a React cleanup, so the next page showed "Something went wrong".
- **Fix:** all stops go through `createScannerStopper` (`lib/admin/camera.ts`), in both scanners. A camera still starting when the page is left is switched off.
- **Checks:** web suite ✅ 418/418, typecheck, lint and Prettier clean. Checked in Chrome with Exit Desk, both with the camera running and while starting.

Details in `CHANGELOG.md`.

### Event pass barcode removed — 2026-11-18 (local, uncommitted)

The barcode is gone from the on-screen pass and the downloaded pass image; the pass ID and QR code remain (`CHANGELOG.md`). It was checked visually with a temporary preview page, which has been deleted, at 390, 768, 1024 and 1440px plus the download. Web suite ✅ 412/412, lint, typecheck and Prettier clean.

**Known issue found, not fixed (owner to decide):** a signed-in donor who is already registered sees a pass whose number is built from the **event's** id, not their registration's. This is in `event-registration-flow.tsx`, where the `isRegistered` view uses `SF-EVT-${eventId…}` for the pass shown and for the download. That pass's QR code finds no booking at the gate. The pass shown right after registering is correct, because it comes from the server. Fixing it means passing the donor's registration (its pass number and attendees) from the event and register pages into the flow.

### Gate scanner camera — validation on 2026-11-18 (local, uncommitted)

**Fixed:**
- The camera is allowed on the two scanner pages; the site-wide `camera=()` had blocked it on every device.
- The camera area stays on screen while the camera starts. Before, the preview showed but html5-qrcode never read a pass.
- Camera errors now say what is wrong.

Details are in `CHANGELOG.md` (2026-11-18).

| Check | Result |
|---|---|
| Web unit tests | ✅ 411/411 (54 files) |
| Web lint / typecheck / Prettier | ✅ clean |
| Headers from the running dev server | ✅ `camera=(self)` on `/admin/gate/:id` and `/admin/events/:id/check-in`; `camera=()` on `/`, `/events` and `/admin/events` |
| Chrome (headless, simulated camera showing a QR pass for `SF-EVT-65696872`), Auto-Admit off | ✅ After the fix, both pages read the pass ("Valid entry", nobody admitted). Before the fix, nothing was read and the page raised the qrbox error |
| The same page on `http://172.20.10.3:3000` (the laptop's network address) | Not a secure context. The browser offers no camera, and the kiosk now says the page needs https |

**Phones (2026-11-18):** a phone on the local network gets the camera only over https. `pnpm dev:https` now provides `https://<laptop address>:3443` (`DEPLOYMENT.md` §3, "Testing on a phone"). In phone-sized Chrome with a simulated camera it read the QR pass, both with the certificate trusted and with the warning tapped through. The owner reported the camera still not opening on an iPhone. iPhone Safari refuses untrusted certificates, so a plain-http setup page (`:3080`) now offers the certificate and the trust steps, and the script logs refusals. **Not yet confirmed on the owner's iPhone.**

### Email through Resend — validation on 2026-11-18 (local, uncommitted)

**What changed.** Resend replaces Brevo for every email (owner's decision). The details are in `CHANGELOG.md` (2026-11-18) and the setup steps in `DEPLOYMENT.md` §7, "Email: setting up Resend".
- One mail module: `apps/worker/src/lib/email.ts`, with the layout in `lib/email-layout.ts`.
- Startup checks in `packages/config/src/env.ts`: **production now requires** `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.
- Deploy templates and `check:deploy` updated.
- `resend@6.35.0` was added to `apps/worker/package.json` and `pnpm-lock.yaml`. The lockfile already held other uncommitted changes.
- The root `.env` has empty `RESEND_*` lines, so no email is sent until the owner adds a key.

| Check | Result |
|---|---|
| Worker tests (`pnpm --filter @sailent/worker test`) | ✅ 55/55 (7 files; new: `email.spec.ts` 21, `donor-login-code.processor.spec.ts` 3, `donation-confirmation.processor.spec.ts` 4, plus 1 in `communications.processor.spec.ts`). No email sent: Resend's answers are stubbed |
| Config tests | ✅ 49/49 (new `env.test.ts`: 8) |
| API suite (`pnpm --filter @sailent/api test`) | ✅ 967 passed, 9 skipped, 0 failed (second run). The first run had one intended failure (`app.config.spec.ts` expected a production worker to start without email, which this change refuses; the test was updated to assert the new rule) and 15 `pages.spec.ts` time-outs that pass 31/31 alone (the intermittent stall in the gate fixes section below) |
| New API tests | ✅ an expired donor sign-in code is refused (`auth.spec.ts`); an expired or already-used event registration code is refused (`events.spec.ts`) |
| `pnpm check:deploy` | ✅ 46/46 |
| `pnpm typecheck` / `pnpm lint` | ✅ 13/13 tasks each |
| Prettier | ✅ clean on every changed file (`.env.example` has no parser) |
| Mutation checks | Removing the IST time zone (run with `TZ=UTC`) or the contact reply-to each fails its test |
| Real `.env` loads | ✅ email reported off. A key without a sender is refused at startup; a key with the test sender loads |
| A real send through Resend | **Not done:** no key exists yet |
| `pnpm build` | Not run |

**Open questions for the owner** (not changed):
1. **Contact-form acknowledgement** to the visitor: not added. It would send email to any address typed into a public form. That is a spam route, and on the free plan (100 a day) it could use up the quota that sign-in codes need.
2. **Payment-failure email:** not added. Nothing emails a donor about a failed payment today, and when to send one is a product rule.
3. **Development code log:** the API still logs sign-in and registration codes to its own console when `FEATURE_MOCK_DATA` is on. It is never on in production; the brief says codes are never logged. Remove it, or keep it for working without a key?
4. **Free plan, 100 emails a day:** move to a paid plan before launch (DEPLOYMENT.md §7).
5. **Observation:** one verified event registration code allows public registrations for 15 minutes; the code itself cannot be used twice.

### Event passes and gate check-in fixes — validation on 2026-11-18 (local, uncommitted work)

HEAD `3e01587`, level with `origin/main` (nothing unpushed). The pass and gate feature itself is uncommitted, as is a large body of other uncommitted work in the tree (`git status`). Fixes in `CHANGELOG.md` (2026-11-18). Migration `0037` applied to `sailent_dev` only; `drizzle.__drizzle_migrations` has 39 rows there (`0000`–`0037` plus the unknown row of §5.1).

| Check | Result |
|---|---|
| `pnpm --filter @sailent/api exec vitest run test/events.spec.ts` | ✅ 40 passed (33 existing + 7 new) |
| `pnpm --filter @sailent/validation exec vitest run src/__tests__/event.test.ts` | ✅ 28 passed (8 new) |
| `pnpm --filter @sailent/web exec vitest run src/components/admin` | ✅ 78 passed (4 new in `gate-kiosk-view.test.tsx`) |
| Mutation checks | Removing the check-in row lock, the LIKE escaping, the `matchedBy` guard on Auto-Admit, or the guard on a booking picked from a list each made its test fail |
| `pnpm --filter @sailent/api test` (API only) | ✅ 965 passed, 0 failed, 9 skipped |
| `pnpm test` (all packages in parallel), run 1 | config 41, validation 300, worker 26, web 400, database 180 all ✅. API: ❌ `events.spec.ts` stalled after its 16th test — every later request in that process waited before authentication (no query logged), and the 24 remaining tests timed out at 60 s; 941 passed |
| `pnpm test`, run 2 | ✅ every package except API; API: 3 failed (`auth.spec.ts` refresh rotation ×2: 404/400 instead of 401; `settings.spec.ts` negative minimum: 200 instead of 422), 962 passed. Those two files then passed 3 runs of 3 alone |
| `pnpm typecheck` / `pnpm lint` | ✅ 13/13 tasks each |
| `pnpm prettier --check .` | Clean on every file changed here. ❌ 51 other files (agent-skill folders, `scratch/`, and uncommitted pages including `events/[id]/check-in/page.tsx`), all outside this change |
| Browser (`/admin/gate/<id>`, dev servers, 1440 and 390px) | ✅ guest list loads (5 people); a group shows one row per person; "Kavya" with Auto-Admit on lists both matches and admits nobody, including after picking one; an exact pass auto-admits; a rescan reads "already admitted at … IST"; no horizontal overflow. Test data deleted afterwards |
| `pnpm build` | Not run |

**Intermittent full-run failures (new observation, cause not established).** The two `pnpm test` runs failed in different, unrelated places, and none of those failures reproduced alone or in the API-only run. The stall in run 1 began on an event-publish request before authentication. One candidate, not proven: `RedisThrottlerStorage.increment` awaits `eval` with no timeout and falls back only on an error, so an unanswered Redis command would hold a request indefinitely. Diagnostics captured during later runs found no blocked Redis clients or Postgres locks, because the stall did not recur.

**Owner decisions (2026-11-18):** gate check-in stays allowed before an event starts, while the attendance sheet stays closed until the start; public registration and bookings of up to four passes are approved. Both are recorded in `AGENTS.md` §10 (and the matching sentence in §11 item 14), with no code change. **Still open:** §9 row 31. The gate files use `text-2xs`, which no token defines (so it renders at the inherited size), in places this change did not touch.

### History rewrite, pre-push review and cleanup — validation on 2026-10-21 (local commits, not pushed)

- Scope: the fourteen commits `git log --oneline origin/main..main` lists (`CHANGELOG.md`, 2026-10-21: the rewrite, the pre-push review, the cleanup and the last pass — each change in the feature commit it belongs to, plus two small commits: server-rendered API calls forwarding the client address, and the E2E harness). Built in a scratch clone with git plumbing; the last commit's tree equals the planned tree file for file. Each time the live branch was moved, the live working tree was checked first; only files without uncommitted changes were rewritten, held-back files that also changed were patched in place, and the two restored events components replaced their untracked copies (kept in `refs/backup/2026-10-21/working-tree`).
- Every one of the fourteen commits, checked out on its own in a scratch copy, passes `pnpm typecheck` (13/13 tasks) and `prettier --check` on the files it changes.
- At the tip, in a scratch copy with the repository's `.env`: `pnpm prettier --check .` and `pnpm format:check` clean; `pnpm lint` 13/13 with no warnings; `pnpm typecheck` 13/13; `pnpm test` 13/13 — web 328/328 (37 files), API 951 passed and 9 skipped (`r2-round-trip.spec.ts`, which needs R2), validation 292/292, database 180/180, worker 26/26, config 41/41; `pnpm build --force` 8/8.
- axe (WCAG 2.0/2.1 A and AA), after animations settle, on 24 pages — 17 public and 7 donor — at desktop and phone widths: **no violations** (48 scans; before the cleanup, 233 contrast nodes).
- Playwright at the tip (scratch copy, its own stack on 3100/4100, `sailent_e2e` after `db:prepare-e2e`, `--workers=2`), `dashboard.spec.ts`, `phase-9.spec.ts`, `events.spec.ts`, `journeys.spec.ts` and `campaign.spec.ts` × 4 projects: **413 passed, 3 failed, 28 skipped, 0 did not run**. No accessibility test fails. The 3 are client-side navigations that did not finish within 30 s — "campaign listing › searches through the API" (desktop), "the status menu offers closed campaigns" (desktop) and "journey: homepage → blog" (tablet); repeated three times each on their own, 34 of 36 runs passed (the search 6 of 6; the status menu and the blog article failed once each), so they are intermittent stalls of the harness's `NODE_ENV=development` server (§5.4), not reproducible defects. The status-menu flake predates these commits (2026-10-17 run).
- Contents of the fourteen commits: no `.pyc`, `__pycache__`, `.agents/`, `.claude/` or `.env` path; no secret pattern in any added line; the only binary files are nine images, each referenced by committed code; nothing over 500 KB.

### Filled orange #C5531A → #EB6A1F — validation on 2026-10-14 (local, uncommitted work)

- Scope: `packages/ui/src/styles/tokens.css` (`--primary`, `--primary-hover`, `--primary-active`, `--cta-active`, light and dark), `packages/ui/src/primitives/button.tsx` (shadow tint, comment), `AGENTS.md` §11 item 12, `design-system/sailent-foundation/MASTER.md` (see `CHANGELOG.md`, 2026-10-14).
- `typecheck` and `lint` are clean for `@sailent/ui` and `@sailent/web`; web Vitest 275/275 (33 files); Prettier is clean on the changed files. `@sailent/ui` has no test files.
- Browser scan of `/`, `/programs`, `/campaigns`, `/about`, `/stories`, `/sign-in`, `/contact` and `/donate`, light and dark at 1440px: no element paints #C5531A, and every filled orange element is #EB6A1F.
- axe (WCAG 2.1 AA tags) on six of those pages: `color-contrast` findings on #EB6A1F fills (26 on `/`, 13 on `/about`, 10 on `/campaigns` and `/donate`, 5 on `/programs`, 3 on `/sign-in`). These are expected (§5.6). There is one unrelated `aria-prohibited-attr` finding on `/`.
- **Not run:** Playwright, `next build`, admin and dashboard pages (they need a session; they use the same token).

### Working tree reset and restored — 2026-10-16

- At 14:33 IST something ran `git stash push -u` (stash `safety-backup-before-revert-20261016-143338`: 152 modified + 25 untracked files, all of 2026-10-14 → 16's uncommitted work) and then `git reset --hard HEAD` (reflog: "reset: moving to HEAD"); the tree was clean until 16:10, when the owner chose to restore it and `git stash apply` put everything back (97 M, 55 D, 25 ??). **The stash is kept** as the backup; drop it only on the owner's say-so. The restored tree passes `typecheck`, `lint`, Prettier and Vitest (302/302).
- Between my last report and the reset, another session kept working: it added a "High-definition documentary photography" entry to `CHANGELOG.md` (new `public/images/*.webp`, 51 old images deleted, no dangling references), deleted the `/team` pages, and edited the story page — the **pull-quote card on the hero photograph is gone** (the `pull_quote` column, API, admin field and web mapping all remain). Whether that removal was wanted is not recorded.
- While the tree was reset, the local databases still carried migration `0025` and its ledger row (the repo file had gone); the restore put the file back, so they agree again.
- Later on 2026-10-16 the owner had the other session's photography work undone (see `CHANGELOG.md`) and the campaign detail page's Impact section restored; after both, `typecheck`, `lint`, Prettier and Vitest (302/302) pass. The other session's rewrite of the story page remains and still prints the design's invented figures ("60+ Patients daily" etc.) — flagged to the owner, not yet changed.

### Story page redesign and the `pull_quote` column — validation on 2026-10-16 (local, uncommitted work)

- Scope (see `CHANGELOG.md`, 2026-10-16): `app/(public)/stories/[slug]/page.tsx` and `loading.tsx`; `components/stories/story-card.tsx` (`variant="compact"`), `featured-story.tsx` (`storyDateLong`); the pull quote end to end — `packages/database/drizzle/0025_story_pull_quote.sql` + journal, `src/schema/stories.ts`, `src/seed/index.ts`; `apps/api` stories DTO, service, public detail, `test/stories.spec.ts`; `apps/web` admin form, admin types and action, `lib/mock/types.ts`, `lib/content/stories.ts`; `DATABASE.md` §2 and §5.
- **Migration `0025` is applied to `sailent_dev` (ledger row 27, hash matches the file) and to `sailent_e2e` (`db:prepare-e2e`). It is NOT applied to production; until it is, the production API would fail on the new column once this code is deployed. A human applies it (`AGENTS.md` §8).** The three demo stories in `sailent_dev` were given the seed's demo quote by a direct local `UPDATE`, so the card can be seen; the seed writes the same text.
- API: `test/stories.spec.ts` 32/32 (31 before; the new one: the quote is served once published and is `null` when absent). `typecheck` and `lint` clean for `@sailent/api`.
- Web: `typecheck` and `lint` clean; Vitest 302/302; Prettier clean on the changed files.
- Playwright in an isolated copy (clean of copied `*.tsbuildinfo` — with them, `@sailent/database`'s declarations were not regenerated and the API build failed on `pullQuote`), `journeys.spec.ts` + `admin-stories.spec.ts -g "stories|story detail|the public site|/stories/"`: 14 passed, 18 skipped by design, 4 failed. Passing: "a story renders the five-part structure" (the chapter headings) on all four projects, the story-detail no-horizontal-scroll check on all four, and the admin public-site checks. The 4 failures are the axe audit of `/stories/sunita-finished-school` on every project — `color-contrast`, the white-on-`#EB6A1F` "Support this work" button (§5.6).
- axe (WCAG 2.1 AA tags) on `/stories/a-healthier-season-for-ramesh` at 1440 and 390px, `<main>` only: one `color-contrast` finding, "Support this work" (white on `#EB6A1F`, §5.6); nothing else.
- Visual: compared with the owner's design at 1440px; checked at 390, 768 and 1024px. No horizontal overflow at any width. The story's cover photograph (`story-a-healthier-season-for-ramesh.webp`, 625×314) is shown at 1360×468 on a desktop, so it is soft; the design uses a different, larger photograph that the project does not have.

### Events page redesign — validation on 2026-10-17 (local, uncommitted work)

- Scope: see `CHANGELOG.md` 2026-10-17 (events page + `components/events/*` new files, `events/loading.tsx`, API `listEvents` + `test/events.spec.ts`, `e2e/events.spec.ts`, `e2e/journeys.spec.ts`), `AGENTS.md` §11 item 14. `content.service.ts` also carries another session's uncommitted one-line change (`pullQuote` on the story detail).
- Real data on the dev database: 2 upcoming (one full, one open with 72 places left, both without covers or programmes) and 2 past events. Browser on the dev server: search "animal" → 1 card; the month menu offers All Dates / October 2026 / November 2026; "animal" + October → the no-match panel; emptying the box keeps October (1 card); All Dates → 2; "Clear filters" → `/events`; `?date=2030-01` → All Dates; `?page=5` → both cards, no "View More". Screenshots at 1440, 1024, 768, 390, 320 and in dark mode; no sideways overflow at any width; at 1024 the headline ends 54px before the photograph. Keyboard order: search → date menu → each card's title, action, View Details → Explore Volunteering → past events; every stop draws a 2px outline (the search box's was cancelled by `outline-none` in Tailwind v4 — fixed).
- axe-core 4.13 (WCAG 2.0–2.2 A/AA) on `/events` at 1440 and 390 and on a no-match state: only `color-contrast` on white-on-`#EB6A1F` fills (header Login, Register Now, Explore Volunteering) — the owner's decision (§5.6).
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 326/326 (24 new). API: `test/events.spec.ts` 30/30 (1 new), `test/public-api.spec.ts` 43/43.
- Playwright (isolated copy, `events.spec.ts` + `journeys.spec.ts` + `phase-9.spec.ts` + `dashboard.spec.ts` × 4 projects, `--workers=2`): `events.spec.ts` — after two fixes found by these runs (below) — 16/16, and twice more with `--repeat-each=2` 32/32 and 32/32, leaving no fixture rows behind. The broad run (324 tests): 243 passed, 81 failed — 4 were a no-script test since removed (below); the other 77 are the recorded failures, none on the events listing: 43 × axe `color-contrast` (`journeys` accessibility, two fewer than the 2026-10-16 baseline), 12 × partner strip, 4 × homepage grid heading, 4 × registration identifiers, 4 × campaign-listing pre-hydration flakes (search × 3, status menu × 1), 1 × featured rail (tablet), 1 × blog article (tablet), 2 × impact record and 2 × sign-in page `color-contrast`, 4 × dashboard "overview shows this donor's own totals" (old heading). "journey: homepage → events" (new headline) and "events has no horizontal scroll" pass on all four projects. Fixes from the runs: (1) a context made inside a test inherits its options, so the spec's admin helper now opens its own context with scripting on and confirms each publish/unpublish in the database; (2) the month test makes six navigations and gets `test.slow()`; (3) the fixture word includes the repetition, so `--repeat-each` copies never delete each other's events. Removed, not weakened: a "search works without scripting" test I had added — with scripting off, /events (like /campaigns and /programs, checked) shows only its loading skeleton, because the listing streams in behind a Suspense/`loading.tsx` boundary and revealing streamed content takes the page's scripts. That is a site-wide property of the streaming setup, not of this page; the code comments that claimed otherwise on this page were corrected (the campaigns and programs comments still claim it).
- Found while checking, not changed (outside this page): `components/events/event-card.tsx`, still used on `/programs/[slug]` and `/volunteer`, labels a full event "Waitlist only" although there is no waitlist (`AGENTS.md` §10), and does not read the registration deadline. The hero photograph is 625px wide, so it is soft on a 2× display (§5.6 lists the site's low-resolution images).

### Donor dashboard: banner above the My Account card on phones — validation on 2026-10-17 (local, uncommitted work)

- Scope: `components/dashboard/my-account-nav-card.tsx` (`MyAccountNavSlot`), `app/(dashboard)/layout.tsx`, `app/(dashboard)/dashboard/page.tsx`.
- Checked signed in, in the isolated copy (the donor OTP flow cannot be driven on the dev server), with a throwaway spec kept only in the copy and deleted after: on `tablet`, `mobile` and `mobile-xs`, `/dashboard` has exactly one "Account quick navigation" card, after the `h1` banner in DOM order and below it on screen; on `/dashboard/donations` the card is still the first visible block. On `desktop` the card is not exposed (`display: none` at `lg`), as intended. Screenshots checked for `mobile` and `tablet`.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright `dashboard.spec.ts` × 4 projects (`--workers=2`, isolated copy): 6 failures, all known — "signed in as a donor › the overview shows this donor's own totals" × 4 (expects the old "Good to see you again, <name>" heading; see the 2026-10-15 dashboard entry below) and "signed out › the sign-in page has no accessibility violations" on `tablet`, `mobile`, `mobile-xs` (`color-contrast`, 1 node — the white-on-`#EB6A1F` button, §5.6).

### Mobile footer: copyright band — validation on 2026-10-16 (local, uncommitted work)

- Scope: `components/layout/mobile-footer.tsx` (bottom row → band; Back to top moved beside the script line), `AGENTS.md` §11 item 13.
- Measured at `deviceScaleFactor` 1.6667 against the reference (comp px): top rule at 18 in both, notice 49–69 vs 49–68, links 100–121 vs 101–120; band 80 px tall vs 81. Side-by-side image checked.
- Browser on the dev server: notice one line at 390, two at 375 / 360 / 320 (break before "All Rights Reserved."); the band reaches the footer's bottom edge; Back to top 44 px with 33 px clear of the heart at 390, 36 px with 6 px clear at 320; no sideways overflow at any width; dark mode checked at 390.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright (isolated copy, `shell.spec.ts` + `phase-9.spec.ts` × 4 projects, `--workers=2`): 85 passed, 3 failed, 4 skipped — the same three, same rules and node counts. "the footer offers no refund policy" passes on all four projects.

### Mobile footer: Contact Us card, columns re-scaled — validation on 2026-10-16 (local, uncommitted work)

- Scope: `components/layout/mobile-footer.tsx`, `AGENTS.md` §11 item 13.
- Measured by rendering at `deviceScaleFactor` 1.6667 and reading pixels, crops aligned to the references' origins. Card vs reference (comp px): heading top 60 vs 59, bar 97–100 vs 97–101 (55 wide in both, centred), rows 139 / 171 / 236 / 301 vs 137 / 169 / 236 / 301, text starts 2 comp px from the reference's. Columns vs the Explore/Information reference: heading 24 tall in both, bar 79–82 vs 78–82, links 110 / 156 / 203 / 249 vs 111 / 157 / 204 / 252, second column +324 in both.
- Browser on the dev server: 390 and 320 light, 390 dark; no sideways overflow; the phone and email links fit inside the card at 320.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright (isolated copy, `shell.spec.ts` + `phase-9.spec.ts` × 4 projects, `--workers=2`): 85 passed, 3 failed, 4 skipped — the same three as the entry below, same rules and node counts; both phone projects pass their axe checks.
- Correction to the "Explore and Information to the owner's comp" entry below: its sizes (18px / 40×4 / 15px on 33) assumed a 1.41× image; the owner's images are ≈1.67×, and the columns are now re-scaled to match.

### Footer: "Donate Now" removed — validation on 2026-10-16 (local, uncommitted work)

- Scope: `components/layout/site-footer.tsx`, `components/layout/mobile-footer.tsx`, `lib/site-config.ts` (comment), `AGENTS.md` §11 item 13.
- Browser probe on the dev server at 1440, 1024, 768 and 390: no donate link in the footer; no sideways overflow. Observed while checking: the header bar has no donate button at any of those widths (desktop shows Login / Sign Up; the phone menu's drawer has Donate Now), so the donate actions left are the pages' own (homepage: 17 at desktop widths, 15 at 390).
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright (isolated copy, `shell.spec.ts` + `phase-9.spec.ts` × 4 projects, `--workers=2`): 85 passed, 3 failed, 4 skipped — two fewer failures than before. "an impact record shows its figure and how it was counted" now passes on `mobile` and `mobile-xs` (its one `color-contrast` node there was the footer button) and is down from 2 nodes to 1 on `desktop` and `tablet`; the tablet shell axe test is down from 27 `color-contrast` nodes to 26 (`aria-prohibited-attr` × 6 unchanged). The remaining findings are the white-on-`#EB6A1F` fills (§5.6).

### Mobile footer: brand block centred to the owner's comp — validation on 2026-10-16 (local, uncommitted work)

- Scope: `components/layout/mobile-footer.tsx` (brand block), `components/layout/social-icons.tsx` (two glyphs and `SOCIAL_ICONS_GLYPH`), `AGENTS.md` §11 item 13.
- Measured against the comp by rendering the footer at `deviceScaleFactor` 1.6667 (the comp's scale) and reading the pixels: text lines 20 px tall on a 33 px pitch (comp 19–20 / 34), icon row x 199–455 (comp 200–455), buttons 63 px on an 80 px pitch (comp ≈62–64 / 79), lockup → text 48 (comp 49), text → icons 51 (comp 51). Side-by-side image checked.
- Browser on the dev server: 390 and 320 light, 390 dark; no sideways overflow.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright (isolated copy, `shell.spec.ts` + `phase-9.spec.ts` × 4 projects, `--workers=2`): 83 passed, 5 failed, 4 skipped — the same five as the entry below, with the same rules and node counts (impact record `color-contrast` 2/2/1/1; tablet shell `aria-prohibited-attr` 6 + `color-contrast` 27). Nothing new.
- Noticed, not changed: at 320px the legal row wraps "Donation Policy" onto its own line.

### Mobile footer: Explore and Information to the owner's comp — validation on 2026-10-16 (local, uncommitted work)

- Scope: `components/layout/mobile-footer.tsx`, `AGENTS.md` §11 item 13. The file also carries an earlier uncommitted change (border tokens); the block that change touched in the accordion is replaced by this one.
- Browser probe on the dev server at 390, 375, 360 and 320: both columns render open, headings 18px `rgb(25, 1, 62)`, links 15px `rgb(85, 85, 85)`, 33px tall on a 33px pitch; the second column starts at x 238 / 229 / 220 / 170; "Information" fits its column at every width; no sideways overflow. Dark mode checked at 390. Contrast: links 7.5:1 on the white footer.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright (isolated copy, `shell.spec.ts` + `phase-9.spec.ts` × 4 projects, `--workers=2`): 83 passed, 5 failed, 4 skipped. (1) The known tablet "public shell › has no detectable accessibility violations" (`aria-prohibited-attr` × 6, `color-contrast`). (2) "an impact record shows its figure and how it was counted" × 4 — axe `color-contrast` on `/impact/<slug>`: 2 nodes on desktop (where the mobile footer is not rendered), 1 on the phones. Re-run with the committed mobile footer: the same counts, so pre-existing and not this change. `phase-9.spec.ts` "the footer offers no refund policy" passes on all four projects.
- Not changed: the "Contact Us" heading under the columns still uses the older footer style (`#0F172A`, 15px, orange bar); owner to say whether it should match.

### Header: Resources dropdown replaced by a "Blog" link — validation on 2026-10-16 (local, uncommitted work)

- Scope: `lib/site-config.ts` (`primaryNav`), `components/layout/site-header.tsx` (comment only), `AGENTS.md` §11 item 5.
- Browser probe on the dev server: at 1440 and 1024 the header shows Home, About, Programs, Campaigns, Stories, Get Involved, Blog, with no Resources button; `aria-current="page"` is on Blog for `/blog` and for an article, on Home for `/`. The phone menu at 768 and 390 lists the same rows with Blog current on `/blog`. No sideways overflow at any of the four widths.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright (isolated copy, `shell.spec.ts` × 4 projects, `--workers=2`): 71 passed, 1 failed, 4 skipped. The failure is the same pre-existing tablet (WebKit) "public shell › has no detectable accessibility violations" (axe `aria-prohibited-attr` on 6 nodes, plus `color-contrast`) recorded in the entry below; the node count is unchanged by this work.
- Supersedes the note in the entry below about a one-item Resources menu.

### Header: FAQ taken out of the navbar — validation on 2026-10-16 (local, uncommitted work)

- Scope: `lib/site-config.ts` (two lines in `primaryNav`, Resources), `AGENTS.md` §11 item 5.
- Browser probe on the dev server: at 1440 the open Resources dropdown shows Blog only, and the header has no `/faq` link; at 390 the open phone menu has no `/faq` link (Resources: Stories, Blog). The footer still has its FAQ link.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright (isolated copy, `shell.spec.ts` × 4 projects, `--workers=2`): 71 passed, 1 failed, 4 skipped. The failure is "public shell › has no detectable accessibility violations" on `tablet` (WebKit): axe `aria-prohibited-attr` on 6 nodes plus `color-contrast` on 27 (§5.6). Pre-existing: the same test with the two FAQ lines put back fails identically, twice in a row, with the same rules and node counts. The `aria-prohibited-attr` finding is not yet diagnosed; not changed.
- Note for the owner: the desktop Resources dropdown is now a one-item menu (Blog). It could become a plain "Blog" link; not changed, since that is a header design decision (`AGENTS.md` §11 item 10).

### Campaign page: "More in <programme>" removed — validation on 2026-10-16 (local, uncommitted work)

- Scope: `app/(public)/campaigns/[slug]/page.tsx` (the band after the FAQs, its imports and the `relatedCampaigns` list removed; the programme fetch kept for the stories strip), `components/campaigns/campaign-card.tsx` (comment only). No test asserted on the band.
- Read of the request: the programme detail page (`/programs/[slug]`) has no FAQ section; on the campaign detail page "More in <programme>" was the only section after the FAQs.
- Browser probe on the dev server at 1440 and 390: `/campaigns/skills-training-second-cohort` and `/campaigns/women-livelihoods-ranchi`, which showed "More in Women Empowerment", no longer have it; their stories strip still renders; no sideways overflow.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302.
- Playwright (isolated copy, `campaign.spec.ts` × 4 projects, `--workers=2`): 52 passed, 4 failed, 4 skipped. The 4 failures are "has no accessibility violations" × 4, axe `color-contrast` on the orange Donate fill (§5.6, expected), unchanged by this work.

### Campaign page: "The Difference Your Support Can Make" removed — validation on 2026-10-16 (local, uncommitted work)

- Scope: `app/(public)/campaigns/[slug]/page.tsx` (section and its "Impact" link removed), `e2e/campaign.spec.ts` (section order). `components/campaigns/campaign-impact.tsx` and `__tests__/campaign-impact.test.ts` kept, now unused by any page (owner to say if they should go).
- Browser probe on the dev server at 1440: `/campaigns/animal-care-pune` and `/campaigns/school-kits-jharkhand` have no `#campaign-impact` section and no "Impact" link; the headings after the ways of giving are About, Stories, (Recent Supporters,) FAQs. No sideways overflow at 390.
- Web: `typecheck`, `lint`, `prettier --check` clean; Vitest 302/302 (`campaign-impact.test.ts` still among them).
- Playwright (isolated copy, `campaign.spec.ts` × 4 projects, `--workers=2`): 52 passed, 4 failed, 4 skipped — the section-order test passes with the heading removed; the 4 failures are "has no accessibility violations" × 4, axe `color-contrast` on the orange Donate fill (§5.6, expected), as before this change.

### Campaign page: one design for every campaign — validation on 2026-10-16 (local, uncommitted work)

- Scope: `app/(public)/campaigns/[slug]/page.tsx`, `components/donations/donation-builder.tsx`, `campaign-donation-summary.tsx`, `donation-layout.ts`; `components/campaigns/campaign-status-card.tsx` deleted; `e2e/campaign.spec.ts` gains one test (see `CHANGELOG.md`, 2026-10-16).
- Cause of the report ("the design is different from the campaigns page"): the homepage's featured band leads with the four campaigns that have products, which got the donation builder; `/campaigns` leads with campaigns that have none, which got the `CampaignStatusCard` page. Both lists link to the same `/campaigns/[slug]` route — the page itself branched on `hasProducts`.
- Live data checked through the API: all nine seeded campaigns have `allowCustomAmount: true`, so an amount-only donation was already accepted for the five without products (it is what `/donate` offered them).
- Browser probe on the dev server (`/campaigns/animal-care-pune`): headings now "Choose an amount", "Your Donation", About, Stories, Impact; section links Donate / About / Stories / Impact; no "Support with Products" radio; "Donate ₹500" enabled; `#give` is the amount panel. `/campaigns/tailoring-training-centre` (completed, no products): "This campaign has finished" notice, presets, typed field and Donate all disabled. Screenshots at 1440, 1024, 768 and 390: the card in the rail from `lg`, in the page below it; no sideways overflow at any width.
- Web: `typecheck`, `lint` clean; `prettier --check` clean on the changed files; Vitest 302/302.
- Playwright (isolated copy, `--workers=2`, 4 projects): `campaign.spec.ts` 52 passed, 4 failed, 4 skipped — the new test passes on all four projects; the 4 failures are "has no accessibility violations" × 4, axe `color-contrast` on the orange Donate fill (§5.6, expected). `journeys.spec.ts` + `admin-featured.spec.ts` 176 passed, 69 failed, 3 skipped: 45 × accessibility (axe `color-contrast`, expected; one page also `aria-prohibited-attr`), 12 × "partner strip" (3 tests × 4 projects), 4 × "homepage campaigns grid › sits beside the featured band" (known heading change), 4 × "about → registration › registration identifiers", 2 × "campaign listing › searches through the API" (known pre-hydration flake), 1 × "featured campaigns rail › keyboard users can still pause it" (known WebKit flake), 1 × "homepage → blog › an article renders with a named author" (tablet). None of these exercise the campaign detail page or the donation builder beyond the axe contrast finding. Baseline in the same copy with only this change's files put back to `HEAD` (web rebuilt): 176 passed, 69 failed, 3 skipped — the same totals; the two sets differ only by one timing flake each way ("campaign listing › the status menu offers closed campaigns" on desktop in the baseline, the blog article on tablet with the change). This change adds no failure.
- Found while checking, not changed (pre-existing, same on a campaign with products): a `/campaigns/…#give` landing does not scroll to the anchor — neither on a full load nor after a card's "Donate Now" click (soft navigation lands 52px down at 1440, 129px at 390). The route has a `loading.tsx`, so the anchor target is not in the document when the browser or the router tries to scroll. On a desktop the donation card is at the top of the rail anyway; on a phone the reader scrolls past the photograph and title to it. Listed in §5.6.

### Campaign cause tiles without the skeleton flash — validation on 2026-10-15 (local, uncommitted work)

- Scope: `app/(public)/campaigns/page.tsx`, `components/campaigns/cause-filters.tsx`, new `link-pending-mark.tsx`.
- Browser probe on the dev server: after a tile click the tiles and cards stay in the DOM throughout (no `aria-busy` skeleton), the tapped tile is marked pending at once, the grid dims to 0.5 and returns to 1 when the new results land; 0 full document loads.
- Web: `typecheck`, `lint` clean; Vitest 302/302.
- Playwright (isolated copy), `journeys.spec.ts -g "campaign listing|homepage campaigns grid|journey: homepage → campaign"` × 4 projects, 2 workers: 34 passed, 6 failed. (1) "homepage campaigns grid › sits beside the featured band" × 4 — expects the heading "Make a Real Difference", which the homepage no longer has (another session's copy change); unrelated. (2) "campaign listing › searches through the API" on `desktop` and `tablet` — `waitForURL(/\/campaigns\?q=school$/)` timed out. Alone (1 worker) it passes 4/4 with this change, including the cause-tile and empty-result steps. Cause: the test types and presses Enter right after `goto`; under parallel load that lands before hydration, the browser submits the GET form natively and the Radix status select adds `&status=active`, so the URL never matches — the same pre-hydration weakness already listed for WebKit. A robust fix is the programs search's (uncontrolled input, no default `status` in a native submit); not done, owner to decide.

### Donor dashboard "Together we create" card removed — validation on 2026-10-15 (local, uncommitted work)

- Scope: `components/dashboard/dashboard-sidebar.tsx`, `dashboard-mobile-nav.tsx` (see `CHANGELOG.md`, 2026-10-15).
- Web: `typecheck` and `lint` clean; Vitest 302/302.
- Playwright in an isolated copy, `dashboard.spec.ts` on `desktop` and `mobile`, plus a throwaway screenshot check kept only in the copy: the desktop sidebar ends at Logout and no "we create" text is on `/dashboard`.
- Found while checking, not changed: (1) `dashboard.spec.ts` › "the overview shows this donor's own totals" fails on both projects — it expects the heading "Good to see you again, <name>", which commit `6e7fa25` (2026-10-11) changed to "Dashboard , <name>" (note the stray space before the comma); (2) `DashboardMobileNav` (the "User navigation drawer"), `DashboardMobileHeader` and `DashboardMobileProvider` are rendered nowhere, so the phone drawer is unreachable — on a phone the site header's menu is the only menu; (3) the mobile sign-in page's axe audit fails on white-on-`#EB6A1F` (§5.6).

### Stories listing, footer links, page overflow — validation on 2026-10-15 (local, uncommitted work)

- Scope: `components/stories/featured-story.tsx`, `story-card.tsx`, `story-filters.tsx`, new `story-category-icon.tsx`, `app/(public)/stories/page.tsx`; `lib/site-config.ts` (`footerNav`), `components/layout/site-footer.tsx`; the unused import in `app/admin/(workspace)/team/[id]/edit/page.tsx`; `AGENTS.md` §11 item 13 (see `CHANGELOG.md`, 2026-10-15). The stories files were already modified by another tool on 2026-10-14 (uncommitted, kept and refined), and that tool also added `components/stories/__tests__/stories.test.tsx` (untracked).
- Web: `typecheck` and `lint` clean (both failed on arrival, on the unused import above); full Vitest suite 302/302 (35 files, including the 6 in `stories.test.tsx`); Prettier clean on the changed files; `next build` succeeds (it failed on the same import).
- Playwright, in an isolated copy, `shell.spec.ts` + `journeys.spec.ts` + `admin-stories.spec.ts -g "public shell|stories|horizontal scroll|the public site"`: 113 passed, 21 skipped by design, 6 failed. Every "has no horizontal scroll" test (15 pages × 4 projects) and "never scrolls horizontally" passes. The 6 failures are axe audits: `/stories/sunita-finished-school` (4 projects) and the homepage shell (`desktop`, `tablet`) — `color-contrast` on white-on-`#EB6A1F` buttons (owner decision, §5.6), plus, on the homepage, `aria-prohibited-attr` on the testimonials' star ratings (`<div aria-label="5 out of 5 stars">` with no role, `components/home/testimonials.tsx` — another session's edit, untouched).
- axe on `/stories` at 1440 and 390px (listing and footer): only the white-on-`#EB6A1F` findings.
- Visual: compared with the owner's reference at 1440px (lead story 310px tall vs 309; cards 242 vs ~241); checked at 390, 768, 1024, 1280 and 1440px; footer at 390, 768, 1024 and 1440px.

### Stories hero redesign — validation on 2026-10-14 (local, uncommitted work)

- Scope: `components/stories/stories-hero.tsx`, `app/(public)/stories/page.tsx` (see `CHANGELOG.md`, 2026-10-14, "Stories hero").
- Web: `pnpm --filter @sailent/web typecheck` and `lint` clean; Prettier clean; full Vitest suite 286/286 (nothing tests the hero).
- Visual: compared with the owner's mockup at 1440px (card 1360×629 vs the design's 642 tall; photograph 572×501 vs 573×502); checked at 320, 375, 390, 430, 768, 1024 and 1440px. The hero adds no horizontal overflow at any of them (the site-wide 24px footer overflow remains, §5.6).
- axe (WCAG 2.1 AA tags) on the hero at 1440 and 390px: one `color-contrast` finding, "Real change." in `--cta-bright` on the cream card at 2.97:1 (large text needs 3:1). `/stories` is not in the suite's axe list; recorded in the CHANGELOG entry.
- Playwright, in an isolated copy, `journeys.spec.ts` + `admin-stories.spec.ts -g "stories|the public site"`: 11 passed, 18 skipped by design (admin and row-writing tests run on `desktop` only), 3 failed. The passes include "journey: homepage → stories" on all four projects and "the public site" (lists published stories; hides an anonymised name). The 3 failures are the axe audit of the story **detail** page (`/stories/sunita-finished-school`) on `tablet`, `mobile` and `mobile-xs`: `color-contrast`, white on `#EB6A1F` buttons (3.17:1) — the owner's 2026-10-14 colour decision (§5.6), not the hero.

### Programs listing section — validation on 2026-10-14 (local, uncommitted work)

- Scope (final state of the day; see the 2026-10-14 entries in `CHANGELOG.md`, from "toolbar and compact cards" to "Sort by and Clear filters removed"): `app/(public)/programs/page.tsx`; `components/programs/program-toolbar.tsx`, `programs-menu.tsx`, `program-search.tsx` (new), `program-card.tsx`, `program-icon.tsx`, `programs-query.ts`, `view-more-programs.tsx`; `program-filters.tsx` and `support-programs.tsx` deleted; `__tests__/programs-query.test.ts`, `__tests__/program-card.test.tsx`; `e2e/journeys.spec.ts` › "programs listing". HEAD `518a3c2`, 4 commits ahead of `origin/main`; the working tree also holds other uncommitted work from earlier sessions (run `git status`).
- Web: full Vitest suite 286/286 (33 files; 27 in `programs-query.test.ts`, 11 of them new); `pnpm --filter @sailent/web typecheck` and `lint` are clean; Prettier is clean on the changed files.
- Playwright, in an isolated copy (`DEPLOYMENT.md` §4), `journeys.spec.ts -g "programs listing|homepage → programs"` × 4 projects: **16 passed** (category menu, search, "View More", and the homepage → programme journey). The first attempt died in global setup with `column "avatar_url" does not exist`: migration `0024` had not been applied to `sailent_e2e`; `pnpm --filter @sailent/database db:prepare-e2e` fixed it. The second attempt failed the search test on the WebKit tablet only, because a controlled input wiped text typed before hydration — fixed in `program-search.tsx` (uncontrolled input), not in the test.
- axe (WCAG 2.1 AA tags) on `/programs` at 1440 and 390px, and on `/programs?category=healthcare&q=clinic` and `/programs?q=zzzz` (the empty state): no violations other than the expected `color-contrast` findings on `#EB6A1F` fills (§5.6).
- Visual: compared with the owner's two mockups at 1440px (heading, toolbar, card and thumbnail sizes within a few px); checked at 390, 768 and 1024px, light and dark, with the menus open and in the filtered state.
- The "Support our programs" panel was then removed at the owner's request (`support-programs.tsx` deleted).
- The 24px horizontal overflow every public page had (the site footer's corner leaves, `absolute -bottom-6 -right-6`) was fixed on 2026-10-15 with `overflow-clip` on the footer.
- **Not run:** the rest of the Playwright suite, `next build` of the main tree (the isolated copy built clean).

### Stories page redesign — validation on 2026-10-08 (local, uncommitted work)

- API: `stories.spec.ts` + `public-api.spec.ts` — 74 passed (includes the four new `category` tests).
- Web: unit tests 197/197 (25 files); `typecheck` and `lint` clean for web and API; Prettier clean on the changed files.
- axe (WCAG 2.2 AA tags) on `/stories` at 1130 and 390px, light and dark, and on `/stories?category=Healthcare`: 0 violations (also with "View More Stories" showing).
- Playwright in the isolated copy, `journeys.spec.ts` + `admin-stories.spec.ts` × 4 projects: 224 passed, 42 skipped, 2 failed. The 2 failures are the pre-existing WebKit `tablet` failures listed above (rail pause; campaign search).

---

## 3. APPLICATION FILES IN `dd64d41` — for reference (committed and pushed 2026-10-06)

These were uncommitted at the original audit and are now in `dd64d41`. Run `git status` for the live state.

**Modified at the time (now committed):**
- `apps/api/src/modules/catalog/campaigns.service.ts`
- `apps/api/src/modules/content/content.controller.ts`
- `apps/api/src/modules/content/content.service.ts`
- `apps/api/src/modules/donations/donations.service.ts`
- `apps/api/test/public-api.spec.ts`
- `apps/web/e2e/journeys.spec.ts`
- `apps/web/e2e/shell.spec.ts`
- `apps/web/src/app/(public)/page.tsx`
- `apps/web/src/app/admin/(workspace)/campaigns/page.tsx`
- `apps/web/src/components/admin/campaign-form.tsx`
- `apps/web/src/components/campaigns/__tests__/campaign-status.test.ts`
- `apps/web/src/components/campaigns/campaign-card.tsx`
- `apps/web/src/components/campaigns/campaign-hero.tsx`
- `apps/web/src/components/campaigns/campaign-status-card.tsx`
- `apps/web/src/components/campaigns/campaign-status.ts`
- `apps/web/src/components/donations/donation-builder.tsx`
- `apps/web/src/components/home/featured-campaigns.tsx`
- `apps/web/src/lib/admin/actions.ts`
- `apps/web/src/lib/admin/api.ts`
- `apps/web/src/lib/content/campaigns.ts`
- `packages/database/src/seed/index.ts`
- `packages/validation/src/__tests__/domain.test.ts`
- `packages/validation/src/domain/lifecycle.ts`

**New at the time (now committed):**
- `apps/web/e2e/admin-featured.spec.ts`
- `apps/web/e2e/settle-animations.ts`
- `apps/web/src/lib/__tests__/featured-campaigns.test.ts`
- `apps/web/src/lib/featured-campaigns.ts`

**Documentation:** committed separately as `d7f42e3` (not pushed as of 2026-10-06): `AGENTS.md` and the nine new root files.

---

## 4. FEATURE STATUS — verified against code as of 2026-10-06

Statuses: COMPLETE · PARTIALLY COMPLETE · IN PROGRESS · NOT STARTED · BLOCKED · DEPRECATED · REMOVED · NEEDS REVIEW

| Feature | Status | Notes |
|---|---|---|
| Monorepo, design system, shells | COMPLETE | |
| Public website | PARTIALLY COMPLETE | API-backed, including `/faq`, `/search` and the organisation details (Admin → Settings) since Phase 13. Testimonials remain static fixtures by design. Organisation details still have to be entered (DEMO values show only in development). |
| Programmes | PARTIALLY COMPLETE | Rollups `campaign_count`, `total_raised` and `beneficiaries_reached` are never written, yet the public listing reads `campaignCount`. |
| Campaigns | COMPLETE | Lifecycle, FAQs, gallery, products, preview, admin-controlled featuring, and the optional end-date deadline (`dd64d41`). Public experience cleanup (open/closed filter, Other Ways to Support, in-page mobile card, own stories) implemented, **uncommitted** (§1, item 7). |
| Products / campaign products | COMPLETE | |
| One-time donations + Razorpay | COMPLETE IN CODE / NOT VERIFIED LIVE | Phase 11 added reconciliation and expiry, checkout retry, idempotency, per-client limits, currency/order checks (committed and pushed 2026-11-21). Tested with a mocked client only; never run against live or sandbox Razorpay. Missing: total cap, receipt PDF. Local behaviour without keys: `DEPLOYMENT.md` §6. |
| Receipts | PARTIALLY COMPLETE | No PDF; 80G eligibility null; the registration number is snapshotted from settings since Phase 13. |
| Donor accounts | COMPLETE | PAN encrypted and masked; verified email change (Phase 12). |
| Staff authentication | COMPLETE | Email + password; invitations and password reset (Phase 13). Staff 2FA not required (owner decision). |
| RBAC | COMPLETE (mechanism) / NEEDS REVIEW (policy) | 118 permissions; one role (`SUPER_ADMIN`). |
| Volunteers | COMPLETE | Certificate PDF, uploads and self-service attendance are out of scope. |
| Events, team, impact | COMPLETE | |
| Stories | COMPLETE | `story.archive` enforced (Phase 13). |
| Media + R2 | COMPLETE | EXIF/GPS stripped from new uploads (no re-encode). Remote images allowed from `MEDIA_PUBLIC_BASE_URL` (set at web build). |
| Blog | COMPLETE | |
| Technical SEO | PARTIALLY COMPLETE | Soft 404s. JSON-LD escaping fixed in the uncommitted working tree (§1, item 7). |
| Page composer | COMPLETE | Home only. |
| Documents | COMPLETE | Deletion added in Phase 13. |
| Notifications | COMPLETE | Retry works (Phase 13); contact, newsletter-confirmation and staff-account emails. No delivered/bounced status; no SMS. |
| Contact and newsletter | COMPLETE (Phase 13) | Stored contact messages with an admin inbox; double-opt-in newsletter consent (no sending). |
| Reports | COMPLETE | Form 10BD export deferred. |
| Audit logging | PARTIALLY COMPLETE | Authentication events since Phase 12; not tamper-proof. |
| Admin dashboard home | COMPLETE (Phase 13) | Live, permission-filtered counts and a needs-attention list. |
| Scheduled jobs | NOT STARTED | |
| Analytics / Sentry | NOT STARTED | |
| Application hosting / deployment | NOT STARTED | |
| Homepage visual refinement | REMOVED | Reverted by the owner on 2026-10-06. |
| Recurring donations, refunds, P2P fundraising | REMOVED | Permanent exclusions. |

---

## 5. CURRENT KNOWN ISSUES (highest first) — as of 2026-10-06

**Added and FIXED 2026-12-01 — a stop-at-goal campaign said it was still open.** A campaign set to stop at its goal
showed "Goal reached — This campaign is still accepting donations" and offered Donate once the goal was reached, while
the checkout refused the gift. Fixed the same day at the owner's word (§2, "A campaign stopped at its goal now says
so"), and the admin dashboard's count with it (§2, "Admin dashboard: a campaign stopped at its goal is not open").

**Added 2026-12-01 — the full API suite can overwrite the local organisation settings.** `apps/api/test/settings.spec.ts`
and `cms-communications.spec.ts` both save and then restore the `organization_contact`, `organization_social`,
`registration_details` and `organization_name` rows of whatever database the API tests use (locally, `sailent_dev`).
Vitest runs the files in parallel, so one can restore the other's test values: on 2026-12-01 the site showed "1 Test
Road, Pune" until the rows were put back from the audit log (§2, "Sign-in and sign-up fit one screen"). Until the two
specs are made to share one lock or run in sequence, **check those rows after a full API run**, and prefer running
single spec files. Not fixed here (test infrastructure; no owner decision yet).

### 5.0 Protected admin actions: the password prompt cannot be found (HIGH, usability — found 2026-11-22)

- **What happens.** The 17 `@Sensitive()` admin actions (18 until product archive stopped being one, 2026-11-23) need the password re-entered within five minutes (`sessions.reauthenticated_at`, `AuthService.hasFreshReauth`; signing in does not set it): publishing or archiving a blog post, story or page (and reverting a page), every staff-account change (create, invite, roles, suspend, reactivate), editing a donor, exporting a report, document visibility and deletion, media deletion, product delete (always refused) / "provided", notification retry. A refused action shows **"Confirm your password to continue. This action needs a recent sign-in." with no password field and no pointer to one.** The password panel (`ReauthPanel`) appears only where a refusal comes back to a page: **Admin → Reports after a refused export** (`/admin/reports?exportError=REAUTH_REQUIRED`). Confirming there opens the window for every action. Admin → Settings had the other panel until 2026-11-19 (removed with the owner's settings decision, `CHANGELOG.md`); the panels on the blog, stories and users pages answer a refused **page load**, and no page load is `@Sensitive()`. So publishing works, but a staff member is not told how.
- **Verified (2026-11-22, isolated copy, production build):** publish refused → Admin → Reports → export → "Confirm it is you" → password → back to the post → publish succeeds and the public page updates.
- **Not changed** — authentication UI; the owner decides. **Recommended:** ask for the password where the refusal happens: an action answered `REAUTH_REQUIRED` opens a "Confirm it is you" dialog, calls `POST auth/reauth`, and retries the action (the "sudo mode" pattern GitHub uses), with refusal-path tests (wrong password, locked account, expired window, missing permission).

### 5.1 Local database drift (no longer causes test failures, since Phase 12)

**Unknown migration.** Before Phase 13, `drizzle.__drizzle_migrations` held **24 rows** in both `sailent_dev` and `sailent_e2e` against **23** journal entries (now 25 rows and 24 entries locally, after `0023`).
- Row 24 matches no repository file. Its only effect is a CHECK constraint, `donors_tax_id_encrypted` (`tax_id_number IS NULL OR tax_id_number LIKE 'enc:%'`).
- **New clue (2026-10-07):** its `created_at` is 1790102368677, exactly the next hand-assigned journal timestamp after `0022`. It was almost certainly an earlier `0023` whose file was later removed. Phase 13's `0023` first reused that timestamp and Drizzle skipped it silently ("up to date"); the journal now uses 1790102369677. Any future migration must also use a later `when`.
- Since Phase 12 the API encrypts PANs (`enc:v1:…`), which satisfies the constraint, so `PATCH /me` with a tax ID works locally and the 4 `me.spec.ts` failures are resolved — **with no database change**.

**Edited migration.** Row 15 (`0014`) no longer matches its file; the file was edited after it was applied.

**Owner decision still open (lower priority now):**
- **(a)** commit a migration that adds the same CHECK, so every database (including production, after its PANs are re-encrypted by a human) carries it; or
- **(b)** drop the constraint locally and rebuild the local databases from the repository migrations.

### 5.2 Production database: unverified residue (HIGH)

`docs/phase-8.md` records the following about the hosted Supabase project (which it called "development/staging", and which the owner confirmed on 2026-10-06 is **production**):
- `@sailent.local` development accounts with **published credentials** were created there, and `db:harden` was **not** run (§12.3);
- test residue was left: `e2e-staff@sailent.test` and `DNR-E2E` donors (§14.6);
- a password-rotation incident occurred (§16.1);
- Phase 10.5–10.11 migrations and seeds were not run there.

**The production schema version and data are therefore unknown, and may include accounts whose passwords are public.**

This is for a **human** to verify and remediate through the approved process (`DEPLOYMENT.md` §9–§10). Agents must not connect (`AGENTS.md` §8).

### 5.3 Security (details in `SECURITY.md`)

- **Rate limits and audit IPs.** Per real client since Phase 11, and audit/session IPs since Phase 12 — once the web server's `CLIENT_IP_HEADER` and `INTERNAL_API_SECRET` are configured; until then site-wide, as before (`DEPLOYMENT.md` §6a). `X-Forwarded-For` is no longer trusted anywhere in the API.
- **Staff 2FA: not required, by owner decision** (2026-10-07). Not a gap.
- **Staff invite and password reset:** implemented in Phase 13; need Brevo in production to deliver links.
- **Images uploaded before Phase 13** may carry EXIF/GPS until a human re-processes them (`DEPLOYMENT.md` §6c).
- **PAN:** encrypted since Phase 12, but **production may hold plaintext PANs** written earlier; re-encrypting them, and generating and keeping `FIELD_ENCRYPTION_KEY`, are human-only (`DEPLOYMENT.md` §6b).
- **CSP keeps `'unsafe-inline'` scripts** (accepted trade-off, `SECURITY.md`). HSTS needs `APP_ENV=production` on the web.
- **Audit log** is not tamper-proof (no REVOKE, writes fail open).
- **Account lockout** can be triggered by anyone for any staff account, and its 429 reveals that the account exists (unchanged).
- Donor OTPs are a bare SHA-256, not an HMAC (low).

### 5.4 Infrastructure and tooling

- **CI migrate/seed target: fixed in `0e94632` and confirmed** — run #4 passed "Apply migrations" and the seed step.
- **CI tests: env stripped by Turborepo strict mode.** Fixed in `7fe6c25` (`passThroughEnv`); **the run for `7fe6c25` has not been observed**. The web build no longer needs a running API (Phase 14), which removes one known reason the build step could fail. Unverified on GitHub.
- **CI security job: `pnpm audit --prod --audit-level high` still fails**, now on **one** high advisory: drizzle-orm 0.38.4 (needs ≥ 0.45.2, a major-range upgrade for the owner to approve). Phase 14 applied `pnpm.overrides` for the transitive ones (as of 2026-10-07, production advisories 30 → 4: drizzle-orm high; file-type ×2 and @nestjs/core moderate, which need Nest 11). Gitleaks stays skipped until the audit step passes. **Development-only tooling** has 23 further advisories (vitest 2 and its pool/mocker, vite/esbuild, @nestjs/cli 10 and its glob/picomatch/braces/tmp/ajv/webpack, drizzle-kit's shell-quote, react-query-devtools' seroval) — not in any image; fixing them needs vitest 3+, Nest CLI 11 and a newer drizzle-kit (`SECURITY.md` §2).
- **Container images never built** (Docker and `gcloud` are not installed on the development machine, 2026-10-07). The Dockerfiles are checked statically (`pnpm check:deploy`) and the runtime layouts were run directly; the first `gcloud builds submit` is the first real build.
- **E2E harness runs `next start` with `NODE_ENV=development`** (`apps/web/playwright.config.ts`). Next.js warns about it, and under it `cookies()`/`connection()` resolve on a timer. Phase 14 found that this stalled server-action renders when `connection()` ran at request time (fixed by limiting it to the build). It may also be behind the intermittent admin sign-in failure (§5.5).
- **Drizzle snapshots stop at `0007`.** Migrations are hand-written; `db:generate` and `db:push` are not used (`AGENTS.md` §5).
- **Inner `BEGIN`/`COMMIT`** in migrations `0018`–`0022`.
- **Hand-assigned journal timestamps** on `0017`–`0022`.
- **Stray lockfile.** `package-lock.json` (npm) is tracked next to `pnpm-lock.yaml`.
- **Duplicate checkout.** `.kilo/worktrees/rebel-erigeron/` is a full repo copy.
- **Node version mismatch.** `engines` says `>=20.9.0`; CI uses 22; there is no `.nvmrc`. Standardising is a future task.

### 5.5 Functional

- **Links between `/sign-in` and `/sign-up` often do nothing in a production build** (found 2026-10-09, uncommitted pages). Clicking "Sign Up" on `/sign-in` navigated 1 time in 6 (desktop and phone emulation; `/sign-up` → `/sign-in` 1 in 6 on desktop), while `/about` → `/programs` navigated 6 in 6. The page's RSC request returns 200 `text/x-component` and the client router aborts it a few ms later (`net::ERR_ABORTED`); no console error. Not seen on `next dev`; reproduces with the original middleware, so it predates the session fix. Makes `e2e/dashboard.spec.ts` "the sign-in form asks for an email, not a password" fail intermittently. Not yet investigated further.
- ~~Signed-in donors and staff were logged out ~15 minutes into a visit~~ — fixed 2026-10-09 (uncommitted): the refresh moved to the middleware; a render never rotates a token (`CHANGELOG.md`). **Follow-up before multi-instance deployment:** the middleware's 60-second refresh memory is per process, so parallel requests on different Cloud Run instances could still trip reuse detection and sign the donor out. Options (owner decision, before the web service runs more than one instance): Cloud Run session affinity, one web instance at first, or moving the 60-second memory to Redis (`DEPLOYMENT.md` §13).
- ~~Notification retry is a no-op~~ — fixed in Phase 13.
- **Programme rollups are never written.** Public reads of the campaign count now compute it live (§1 item 9); `total_raised` and `beneficiaries_reached` remain unwritten and unrendered.
- **Historical `donor_count` values are not recounted.** New captures count distinct donors (§1 item 8); values written before 2026-10-06 may be overstated where a donor gave more than once. Recount is a human-only runbook (`DATABASE.md` §12).
- **Orphan pending donations without Razorpay keys** (`DEPLOYMENT.md` §6).
- **Payment items still open after Phase 11 (2026-10-07):**
  - Reconciliation, per-client limits and the worker schedule need **deployment configuration** (`INTERNAL_API_SECRET` on API, web and worker; `API_INTERNAL_URL`; `CLIENT_IP_HEADER`), a human task (`DEPLOYMENT.md` §6a). Without it, limits stay site-wide and nothing is reconciled.
  - **Never run against real Razorpay** (no keys): order payments endpoint, Checkout retry behaviour and the `Permissions-Policy` change are verified only against fakes — the sandbox trial (Phase 15) must cover them.
  - M3 international payments are accepted and kept (FCRA) — disable in the Razorpay dashboard (human).
  - ~~M6 guest checkout overwrites an existing donor's name and phone~~ — fixed in Phase 12.
  - No total-value cap on a donation (custom amount is capped at ₹10 lakh); receipt PDF; receipt superseding (blocked by `receipts_donation_unique`).
  - `payment_webhooks` rows left `failed`/`pending` are not replayed by any tool (reconciliation settles the donation directly; the rows stay visible in Payment exceptions).
  - Reconciliation examines up to 100 donations per run, oldest first; stuck ones (authorised or mismatched payments) are re-examined every run until resolved by a human.
- **Soft 404s.**
- ~~The web build needs the API~~ — fixed in Phase 14 (build makes no API request).
- **`campaigns.program_id` is nullable.** A live campaign can be detached by PATCH.
- **2 pre-existing WebKit E2E failures** (§2).
- **Intermittent E2E failure: "a super admin signs in with email and password, in one step"** (`admin-auth.spec.ts`, desktop only), first seen 2026-10-07 during Phase 14. It also fails at `84e77ad` in the same environment (2 of 3 runs). The server completes the sign-in action's response in about 0.4 s, but the browser intermittently does not apply the streamed redirect; the same response delivered in one piece always navigates. At `84e77ad` it passed 1 of 3 runs; on the Phase 14 tree it passed 0 of 6, and 1 of 3 with `/admin/login` made static again as at `84e77ad`. So Phase 14's dynamic `/admin/login` may raise its failure rate. Not resolved; see §2. **Same class, also intermittent (2026-10-07, full run after the `#EB6A1F` colour change, which is CSS-only):** `admin-blog` "creates a draft … then archives it" (the reader's page load after the archive action), `admin-cms` "the contact form stores the message…" (status after "Mark handled") and `admin-pages` "composes a page…" (navigation after the create action) failed once on desktop; on two reruns the last two passed both times and `admin-blog` passed once. All three wait on a navigation or refresh triggered by a server action, as the sign-in test does; in that run sign-in itself passed.
- **Intermittent API test failures in full parallel runs** (seen 2026-10-06): `rbac.spec.ts` "ignores an unknown sort field" compares two consecutive `/admin/users` responses while other suites sign users in; `blog.spec.ts` "stamps publishedAt once" failed once. Both pass alone. Not investigated.
- **No E2E coverage for paused or past-deadline campaigns.** The E2E seed has none, so the `open`/`closed` split is covered by API integration tests only.
- **Featured band** still requests `status=active` and filters with `acceptsDonationsNow()` in the web (edge case in §1 item 1); it does not use `status=open`.
- **Campaign FAQs "View All FAQs"** links to `/faq`, which is database-backed since Phase 13.
- **`must_change_password`** is cleared by the Phase 13 password flows but still not enforced at sign-in.
- **Settings `donation_minimum_paise` and `fcra_enabled`** are still not read by anything (Phase 11 behaviour kept deliberately).
- **Testimonials** remain static fixtures; there is no testimonial table or admin screen (Phase 13 boundary).
- **Updates page kept pending review.** `/dashboard/updates` was deleted by `9b2305a` and is kept as it was in `5b63b32`; the owner asked to review that deletion separately (2026-10-21).
- **Saved page:** a campaign without a category is still labelled "Community Support".
- **About page:** a leader other than the three demo ones gets `/images/team-<slug>.webp`, which does not exist (a broken image); the phase-9 Our Team test has no axe check. The receipt page (`dashboard/donations/[id]/receipt`) has no h1 — unchanged since before these commits. `components/team/team-member-card.tsx` (unused, unchanged) still links to `/team/<slug>`.
- **Owner decision still open (2026-10-21):** the dashboard Updates page — kept as on `origin/main`, still in the pre-redesign style (a plain card list from `GET /me/updates`, the impact updates of campaigns the donor funded; `docs/api-architecture.md` now lists that endpoint). Whether it stays, and in what design, is the owner's call.
- **E2E failures that are not product defects (2026-10-21):** client-side navigations that sometimes do not finish within 30 s under the harness's `NODE_ENV=development` server (§5.4) — "the status menu offers closed campaigns", "journey: homepage → blog", now and then "campaign listing › searches through the API" and "a donation id that is not this donor's discloses nothing" (the not-found page left on its loading skeleton); each passes when repeated alone. "The sign-in form asks for an email, not a password" fails intermittently (the router abort above, root cause unknown).
- **`/team` leftovers.** `revalidateTeam()` in `lib/admin/actions.ts` still revalidates `/team` (harmless; About refreshes through the `team` cache tag), and `getTeamMember()` in `lib/content/team.ts` has no caller.

### 5.6 UI (known, not bugs)

- Story photographs are 137×113 thumbnails, and campaign images are about 232px wide, so they look soft at larger sizes.
- The hero photograph contains painted text.
- **White on #EB6A1F fails WCAG AA contrast (owner decision, 2026-10-14).** Every `bg-primary` fill is now #EB6A1F with a white label (3.18:1; `AGENTS.md` §11 item 12), so axe `color-contrast` flags them, and the Playwright axe checks are expected to fail on pages that show one. Not a bug to fix without the owner.
- **Header wordmark at 1024px** — **resolved 2026-10-16 as a side effect**: with "Resources ▾" replaced by the shorter "Blog", the wordmark "Sailent Foundation" fits at 1024 (measured: scroll width = client width, 168px). It used to truncate ("Sailen…") because the desktop nav took the width.
- **`/campaigns/…#give` does not scroll to the anchor** (noticed 2026-10-16, pre-existing on every campaign). The campaign route has a `loading.tsx`, so the `#give` target (the product grid, or the amount panel on a campaign without products) is not in the document when the browser (full load) or the app router (a card's "Donate Now" click) tries to scroll; the page lands at or near the top. On a desktop the donation card is in view at the top of the rail regardless; on a phone it is one scroll down. A fix would be a small client effect that scrolls once the section mounts — not done, owner to decide.

---

## 6. CURRENT BLOCKERS

| Blocker | Blocks | Owner action |
|---|---|---|
| No real registration data (PAN, 12A, 80G, address) | Go-live; 80G receipts | Enter them in Admin → Settings (Phase 13) |
| Migration `0023` not applied in production | Contact, newsletter, new admin screens in production | A human applies it (`DEPLOYMENT.md` §6c, §9) |
| No Razorpay keys in any environment | Live payment testing | Provide test-mode keys |
| Nothing provisioned in Google Cloud | Deployment | Phase 14 prepared the images, templates and runbooks; a human provisions and deploys (`DEPLOYMENT.md` §11–§16) |
| drizzle-orm upgrade not approved | CI `security` job (audit) | Approve the drizzle-orm ≥ 0.45.2 upgrade (and later Nest 11) |
| `FIELD_ENCRYPTION_KEY` not generated for production; production PANs possibly plaintext | Storing PANs in production | Generate and store the key; re-encrypt existing PANs (`DEPLOYMENT.md` §6b) |
| Unknown production database state | Any production work | A human verifies the production schema version and residue (§5.2) |
| No refund/cancellation policy page (Razorpay requires one) | Razorpay activation | Supply the policy text |

---

## 7. UNFINISHED WORK (ordered)

0. **As of 2026-10-21, before anything else:** the owner reviews the local commits; push only with a separate approval (`AGENTS.md` §9). Owner decisions waiting: the Updates page (§5.5); the held-back photography (the working tree's 17 October re-application against the recorded 16 October undo). **Member Management** is planned but not started; it starts only after this review.
1. ~~Commit the featured/deadline work~~ (done: `dd64d41`). ~~Fix the CI target flag~~ (done: `0e94632`). ~~Turborepo test env~~ (done: `7fe6c25`). All pushed.
2. ~~Commit the campaign cleanup~~ (done: `ed69d41`, pushed). **Commit the donor-count change** (§1 item 8) with owner approval; push only with a separate approval.
3. CI (deferred by the owner, 2026-10-06): observe the GitHub Actions run and, with approval, the dependency overrides for `pnpm audit` (§5.4).
4. ~~Programme campaign counts~~ (`f9816be`), ~~webhook hardening~~ (`e87864b`), ~~Phase 11~~ (`5170ce0`), ~~Phase 12~~ (`3941ee7`) and ~~Phase 13~~ (`84e77ad`), pushed. Phase 14 committed locally (`feat(infra): complete production operations readiness`); **push it** with owner approval.
5. Owner decision on the leftover local migration row (§5.1); no longer blocks tests.
6. ~~Web `FEATURE_MOCK_DATA` default and `webEnvSchema`; spoofable audit IPs; PAN encryption; email verification; CSP and HSTS~~ (Phase 12). Staff 2FA: not required (owner decision).
7. Human-led production audit and hardening (§5.2), including `FIELD_ENCRYPTION_KEY` and re-encrypting existing PANs (`DEPLOYMENT.md` §6b).
8. Human provisioning and first deployment (`DEPLOYMENT.md` §11–§17), backups and a restore drill (§19); then Phase 15 (final launch readiness: SEO, legal review including the analytics/consent wording, Razorpay sandbox trial).
9. Programme rollups. (Notification retry: Phase 13. Reconciliation and pending expiry: Phase 11.)
10. ~~Deployment artefacts~~ (Phase 14). Dependency majors: drizzle-orm 0.45, Nest 11, vitest 3+ (owner approval).
11. Enter the real organisation details in Admin → Settings (Phase 13 made the site read them).
12. Optional, owner-approved: rebuild the Drizzle snapshot baseline so `db:generate` becomes usable. **This is not required for hand-written migrations.**
13. Soft-404 fix; receipt PDF. (R2 `remotePatterns`: `MEDIA_PUBLIC_BASE_URL`, Phase 13.)

---

## 8. PRODUCTION / DATABASE / DEPLOYMENT STATUS — as of 2026-10-07

- **Production database:** the hosted Supabase project that the production guard targets. The guard's `PRODUCTION_DATABASE_HOST` (`packages/database/src/lib/database-target.ts`) is a **shared regional pooler host**, so the host alone does not uniquely identify the project; the owner confirmed which project it is on 2026-10-06. It exists; its state is **not verified** (§5.2). **No agent access** (`AGENTS.md` §8).
- **Staging:** there is no separate staging environment. Older documents call the Supabase project "staging"; it is production (owner, 2026-10-06).
- **Local:** `sailent_dev`, `sailent_e2e`.
- **Hosting:** none deployed. Prepared for Google Cloud Run in Phase 14 (images, templates, runbooks — `DEPLOYMENT.md` §8, §11–§21). No agent deployed anything or touched production.

---

## 9. DOCUMENTATION / IMPLEMENTATION DISCREPANCIES

These are recorded here and **not** silently resolved in the source documents.

| # | Document says | Code / repository says |
|---|---|---|
| 1 | `README.md`: "Phase 1 complete"; webhook at `/webhooks/razorpay`; Neon | Phases 0–10.12 implemented; webhook `POST /api/v1/payments/razorpay/webhook`; Supabase (production) and local Postgres |
| 2 | `docs/security-architecture.md`, `database-architecture.md`: PAN encrypted (AES-256-GCM) | **Resolved in Phase 12:** encrypted with AES-256-GCM and `FIELD_ENCRYPTION_KEY` (`enc:v1:` format). Rows written before Phase 12 may still be plaintext until rewritten. |
| 3 | A8, `security-architecture.md`: TOTP mandatory for privileged staff | **Superseded by owner decision (2026-10-07):** staff TOTP/2FA is not required. The TOTP role set lists deleted roles and has no effect. The older documents are left unchanged. |
| 4 | A4: webhook processed asynchronously via BullMQ | Inline |
| 5 | A7: receipt `SF/2026-27/000001` | `SFL-<FY>-000001` |
| 6 | A10: audit-log INSERT/SELECT-only role | No GRANT/REVOKE or trigger; the app connects as the owner |
| 7 | `docs/rbac*.md`: 6–7 roles; permissions in the token | One role; token carries `sub`/`aud`/`sid` only; permissions resolved per request |
| 8 | `docs/README.md` index stops at Phase 9 | Phase 10.5–10.12 documents exist |
| 9 | IA, user-flows, PRD: recurring giving, refunds, `/refund-policy`, `/transparency`, `/gallery`, `/account/*`, phone OTP, guest event registration and waitlist | Removed or changed |
| 10 | `api-architecture.md`: `/donations/intent`, `/subscriptions`, `Idempotency-Key` | `POST /donations`; no subscriptions; an optional `Idempotency-Key` on `POST /donations` since Phase 11 (Redis-held, not a column) |
| 11 | `design-system.md`, `phase-1.md`: green brand hue, serif display font, 1200px container | Navy/blue/orange palette (hue 250); Manrope (headings) + Inter (body) + Caveat (script accents) since 2026-10-07, uncommitted (earlier DM Sans + Plus Jakarta Sans); 90rem container |
| 12 | `development-setup.md`, `database-development.md`: `pnpm db:migrate` with no `--target` | `--target` is required |
| 13 | `docs/database-development.md` "Development credentials": five per-role accounts with a required second factor | The current seed creates two `SUPER_ADMIN` accounts (`admin@sailent.local`, `staff@sailent.local`); TOTP is not enforced for `SUPER_ADMIN`. Older local databases may still hold the earlier accounts. |
| 14 | `content-layer.md` §8: blog is fixture-backed | Database-backed |
| 15 | Worker queue comments: declared queues are consumed | `example`, `email` and `payments` are consumed; `notifications`, `reports`, `cleanup` are declared and unused (nothing enqueues to them since Phase 13) |
| 16 | `.env.example`: `SMS_*`, `SENTRY_*`, `JWT_REFRESH_SECRET`, `FEATURE_FCRA_ENABLED` | Never read (`FIELD_ENCRYPTION_KEY` is read since Phase 12) |
| 17 | `docs/environment.md`: blank values fall back via `\|\|` | Web code uses `??` for `API_URL` |
| 18 | `docs/phase-8.md` §13.6, §16: the Supabase project is "development/staging" | The code guard treats that host as production; the owner confirmed (2026-10-06) that it is **production** |
| 19 | Phase 8 code comments use both labels for the same hosted project | "production" in `rotate-admin-password.ts` (about line 56) and in the seed's `main()` comment; "staging" in `database-target.ts` (about line 199) and `prepare-e2e.ts`. Per the owner (2026-10-06), it is **production**. The comments are left unchanged (application code). |
| 22 | Seed header comment (`packages/database/src/seed/index.ts`, near the top): `--reference` is "safe anywhere / safe in any environment" | It is **not** safe on production: it deletes and re-inserts the `SUPER_ADMIN` grants (a lockout window), prunes permissions and upserts category slugs. The seed's own `main()` comment says so, and so do `DATABASE.md` §10 and `DEPLOYMENT.md` §10. |
| 23 | Seed `main()` comment: "five staff accounts with a known password" | The current seed creates **two** (`admin@sailent.local`, `staff@sailent.local`) |
| 24 | `donations.service.ts` comment: a failed order leaves a pending donation "swept by the same reconciliation"; `razorpay.client.ts` comment: `isConfigured` is "checked by the donation endpoints" | Since Phase 11 reconciliation exists and cancels such a donation after 24 h (when the worker is configured). `isConfigured` is still checked only inside `RazorpayClient.call()`, after the donation has been committed (`DEPLOYMENT.md` §6). |
| 20 | Owner decision: Google Cloud Run is the intended host | **Resolved in Phase 14:** Dockerfiles and Cloud Run templates exist (`infrastructure/cloud-run/`); nothing is deployed. Older docs that named Vercel/Render were updated on 2026-10-07 |
| 21 | Local databases | One applied migration is absent from the repo, and `0014` was edited after it was applied (§5.1) |
| 25 | `/privacy-policy` ("Cookies and analytics"): "Analytics load only after you consent, and declining is remembered"; analytics data kept fourteen months | No analytics and no consent mechanism exist (GA4 not wired, Phase 14 decision). **Closed 2026-12-01:** the policy was rewritten (`AGENTS.md` §11 item 43) and now says there are no advertising cookies and no analytics, and gives no retention period |
| 26 | `docs/design-system.md` (Accessibility, about line 180 and 378): touch targets at least 44×44px, with 8px between adjacent targets | **Resolved 2026-12-03 by the menu's redesign (`AGENTS.md` §11 item 56): the page rows are 56px with hairlines, the utility rows 56px, the social buttons 44px with 8px between.** Was: the phone menu, built to the owner's mobile menu design (2026-10-07, uncommitted): its rows are 44px tall with no gap between them, and the links inside an open group are 32px apart (the design spaces them about 31px). 32px passes WCAG 2.2 AA 2.5.8 (24px). `site-header.tsx` |
| 27 | `apps/web/src/app/layout.tsx` comment: Manrope loads 600 and 700 only, "anything heavier than 700 on Manrope at 700 — the cap is part of the system" | Since 2026-10-08 (uncommitted), `lib/fonts.ts` loads Manrope 800 for three headings only — the /programs hero, /sign-in and /sign-up (owner's designs). Every other page still loads 600/700 only |
| 28 | `CHANGELOG.md` 2026-10-17 (the events page redesign) and the owner's 17 October design | **Resolved 2026-10-21:** the panel and the past events are back under the listing; the panoramic banner stays |
| 29 | `CHANGELOG.md` 2026-10-16: the photography work of 16 October was undone | The working tree carries a re-application of it dated 2026-10-17. It is kept out of the commits and left uncommitted (`CHANGELOG.md`, 2026-10-21) |
| 30 | `AGENTS.md` §10: "Event registration requires a donor session"; "One registration is one person and one seat: the API accepts `attendeeCount` 1 only" | Uncommitted code (as of 2026-11-18): `POST /events/:id/public-register` registers without a donor session (the email is verified by a one-time code), and a booking holds up to four passes (`attendeeCount` 1–4; migration `0036`). **Resolved 2026-11-18:** the owner approved both; `AGENTS.md` §10 and §11 item 14 now describe them |
| 31 | `apps/web/src/lib/admin/api.ts` (`AdminEventRegistration.email`): the attendee list "is `@Sensitive()` and needs a fresh re-auth" | The uncommitted `admin-events.controller.ts` removed `@Sensitive()` from `GET /admin/events/:id/registrations`, which the gate kiosk now loads. **Owner decision:** keep the re-authentication (the kiosk then needs a re-auth step) or record its removal in `SECURITY.md` |
| 32 | `DATABASE.md` §5 described migrations up to `0025` | The journal holds `0000`–`0037` (as of 2026-11-18). `0037` was added on 2026-11-18; `0026`–`0036` are listed there as not yet described |
| 33 | `docs/phase-0-decisions.md` and the phase documents name Brevo as the email provider | Superseded on 2026-11-18: the owner chose Resend, and current documents say so. The historical records are left as written |
| 34 | `notification_templates.brevo_template_id` (`database-architecture.md`) | Unused since the move to Resend. Dropping or renaming it needs a migration; left as it is |
| 35 | AGENTS.md §10: no tax claims until the owner provides them | The website pass and its download print "Section 12A & 80G Registered NGO" as fixed text, and settings hold no 12A/80G details. The PDF pass leaves it out (2026-11-19). **Owner decision** |
| 36 | `SECURITY.md` ("SQL injection"): "no `sql.raw`" | `packages/database/src/harden.ts` uses `sql.raw` for an id list it reads from the database (never input). **Resolved 2026-11-19:** the row now says so |
| 37 | `e2e/campaign.spec.ts` (three tests): "Other Ways to Support", a typed amount beside the products, on a campaign that has products | The page shows the amount panel only for campaigns **without** products (`donation-builder.tsx`, as committed in `c0c8c25`/`5912f05`); with products, amounts are the card's chips. Found 2026-11-20; fails the same at HEAD. **Owner decision** which is right |
| 38 | `e2e/admin-blog`, `admin-stories`, `admin-reports`, `admin-cms`, `shell` specs: "Blog" / "Write a post", "Success stories" / "Draft a story", "internal figures", "Campaign Gallery", the login's "Forgot your password?" and "Staff sign-in" heading | The admin redesign (`c0c8c25`) renamed them ("Blog Articles", "Write Article", …). The specs were not updated. Found 2026-11-20; fails the same at HEAD |
| 39 | `AGENTS.md` §10: "The `/team` and `/team/[slug]` pages are retired and answer 404 (owner, 2026-10-21)" | `/team` renders the directory (`app/(public)/team/page.tsx`) and, since 2026-11-22, the header links to it (owner, `AGENTS.md` §11 item 5). `/team/[slug]` has no route (404). The §10 line is stale for `/team`; left for the owner to confirm before it is rewritten |
| 40 | `e2e/admin-blog.spec.ts` (`openSensitiveWindow`: "Reading a staff account IS sensitive, so opening one presents the panel") and `app/admin/(workspace)/users/[id]/page.tsx` ("Reading a user is `@Sensitive()`") | `GET admin/users/:id` is not `@Sensitive()` (only the account-changing routes are), and no `GET` route is, so that page never asks for the password and the publish lifecycle test cannot open its window. The working prompt is on Admin → Reports after a refused export. Found 2026-11-22; consequence in §5.0 |
| 41 | `docs/phase-10.7.md` §E: "The slug follows the title only until somebody edits it … Changing a published slug is allowed and safe" | Since 2026-11-22 the admin blog form has no URL, tags or SEO fields (owner; `AGENTS.md` §11 item 26): the slug is made from the title on create and never changed from the form. The API still accepts a slug and still redirects a retired one. Phase document left as written |
| 42 | `docs/design-system.md` §1 ("Everything else is a warm neutral") | `packages/ui/src/styles/tokens.css` and the same document's §3 use plain grey neutrals (visual polish Phase 2, 2026-11-21). Found by the design documenter, 2026-11-23; `apps/web/DESIGN.md` records the token values. Document left as written |
| 43 | `docs/design-system.md` §9 (breakpoints: "1200px container" at `xl`, "1320px container, capped" at `2xl`) | `tokens.css` and the document's own §4 give a 1440px container. Found 2026-11-23 (design documenter); `apps/web/DESIGN.md` records 1440px. Document left as written |
| 44 | The Indian financial year is "April to March, in India time" (`receipts.service.ts` `financialYearOf`, and since 2026-11-27 `indianFinancialYearOf` in `packages/validation/src/domain/tax-claims.ts`) | `packages/validation/src/domain/reports.ts` `financialYearOf` (used by the admin tax-readiness view and reports) computes it in **UTC**, so a donation between 00:00 and 05:30 IST on 1 April is counted in the year that has just ended there, while its receipt and its 80G deadline use the new year. Found 2026-11-27 (80G work); not changed |
| 45 | The Media library's caption hint: captions are "Displayed under the image when embedded in stories or articles" (`components/admin/media-library.tsx:274`) | No page shows a media caption; the blog API returns none. Captions on articles are an open owner decision (2026-11-27, blog design). Found 2026-11-27; not changed |
| 46 | `media.caption` is `varchar(300)` | The media DTO accepts up to 500 characters for a caption, so a longer one fails at the database. Found 2026-11-27 (blog design research); not changed |
| 47 | Reading time on the blog: 200 words a minute, at least 1 (`lib/blog/reading-time.ts`, shared by the editor and the article page since 2026-11-27) | The story page computes `max(5, round(words / 50))`. Found 2026-11-27; not changed |
| 48 | `journeys.spec.ts` audited `/blog/why-we-publish-what-did-not-work` for accessibility | That slug was deleted with the mock posts, so the audit ran on the not-found page. **Fixed 2026-11-27:** it audits the seeded post `/blog/${E2E_POST.slug}` |
| 49 | `tokens.css` said "the campaign section nav raises `--anchor-offset` on its own wrapper" | Nothing sets `--anchor-offset`; the campaign sections and FAQ categories set their own `scroll-mt-*`. The comment was corrected on 2026-11-27 (the rule itself is unchanged) and now also records why html `scroll-padding-top` was reverted |
| 50 | The blog article page drew a category label above the title from `categoryName` | The public API returns `categoryName` and `categorySlug` as SQL null (`blog.service.ts` `publicColumns`), so it never showed. The label is gone with the new design (2026-11-27) |
| 51 | `docs/design-system.md` and the renderer set article text on a 1.75 line height | DESIGN.md's Body Large is 1.65. Resolved for blog posts on 2026-11-27 (1.65, `ARTICLE_PROSE`); story pages still use 1.75 (`stories/[slug]/page.tsx`), a follow-up for the owner |
| 52 | `packages/database/src/seed/permissions.ts`: `event.registration.read` is `sensitive: true` ("requires a successful re-authentication within the last five minutes AND always writes an audit row"); `apps/web/src/lib/admin/api.ts` (`AdminEventRegistration.email`): "this endpoint is `@Sensitive()` and needs a fresh re-auth" | `GET admin/events/:id/registrations` has `@RequirePermission('event.registration.read')` only — no `@Sensitive()`, and the read writes no audit row; the guard enforces freshness from `@Sensitive()` alone, not from the catalogue's flag. Found 2026-11-27 (the gate scanner reads this list, now every 5 seconds). **Not changed** — whether attendee lists need re-authentication is the owner's decision. If `@Sensitive()` is added, the scanner's catch-up would stop after five minutes with "You cannot read this guest list" (a 403), so its wording would need a re-authentication case |
| 53 | `event-registrations.controller.ts` (`createOrder`) read `@CurrentActor()` to tell a signed-in donor from a guest | On a `@Public()` route the guard returns before resolving any caller, so the actor was always undefined and every order was made as a guest's. **Resolved 2026-11-27:** the route resolves the donor session itself (`optionalDonor`, the guard's `resolveActor`); no other `@Public()` route reads `@CurrentActor()` (every controller checked, 2026-11-27) |
| 54 | `AGENTS.md` §5: "`ALTER TABLE … ENABLE ROW LEVEL SECURITY` for every new table" | Migration `0040` (2026-11-27) created `event_payment_orders` without it. **Resolved the same day** by `0041` (a new migration, since 0040 was applied locally); `database.spec` › "has row level security on EVERY application table" caught it |
| 55 | The gate screens (`app/admin/gate/page.tsx`, `gate-hub-live.tsx`, `gate-kiosk-view.tsx`, `event-check-in-scanner.tsx`) use `text-2xs` for their small print (17 uses at HEAD) | No `--text-2xs` is defined in the theme (`packages/ui/src/styles`, `apps/web/src/styles`), so the class does nothing. The hints, "Capacity", "pending entry", the "Active session" badge and both live-status lines render at the body size (16px), and the desk's status line wraps on a phone. Found in the 2026-11-28 screenshots. **Not changed:** defining it, for example as 0.6875rem, would visibly change three screens; it is the owner's call |
| 56 | `SECURITY.md` "Rate limiting" (2026-11-27) and the gate checkpoint's open item 1: one 100-a-minute budget per address shared by every gate call ("five phones scanning ten guests a minute … already need about 100") | Every limit is per route AND per client: `@nestjs/throttler` 6.7.0 `generateKey` hashes class + handler + throttler name + tracker (`dist/throttler.guard.js:151-154`). Look-ups, admissions and polling each have their own 100 per address. **Corrected 2026-11-28** in both places; the owner was told the corrected figures |
| 57 | `packages/database/src/seed/permissions.ts`: permissions flagged `sensitive: true` | The flag is a label; only a route's `@Sensitive()` asks for the password again. Flagged permissions whose routes have no `@Sensitive()`: `product.archive` (owner decision, 2026-11-23) and `event.registration.read` (owner decision, 2026-11-28), and also `campaign.archive`, `campaign.delete` and `program.archive`, with no decision on record. Found 2026-11-28 by the review of this work and a scan of the controllers; **not changed** — for the owner. The catalogue's note now says this |
| 58 | The type scale (`docs/design-system.md`; `packages/ui/src/styles/tokens.css`) | Three custom sizes were used but never defined, so each silently fell back: `text-2xs` (gate screens, defined 2026-11-28 by the owner's decision), `text-display-xs` (check-in scanner headings, now `text-h3`/`text-h4`), and `sm:text-display-sm` (homepage testimonials heading). The last never did anything, so it was removed and the heading looks the same; **whether that heading should be larger from 640px is the owner's call**. Guarded by `components/__tests__/tokens-type-scale.test.ts` |
| 59 | `docs/information-architecture.md`, `docs/user-flows.md`, `docs/phase-2.md`, `docs/seo-strategy.md`: a `/donate` page (general donation entry, its FAQ, `HowItWorks`, `TrustPanel`, the 80G search landing) | Removed 2026-11-29 by the owner (AGENTS.md §11 item 39): `/donate` redirects to `/campaigns`, and a gift is given only from a campaign's own page. The phase documents are left as written. |
| 60 | `packages/database/src/seed/index.ts` (comment, ~line 294): "the remaining identifiers the About page shows" (`registeredAs`, `trustDeedNumber`, `registeredOn`, `csr1`); `lib/mock/faqs.ts`: registration details "published in full on the transparency page" | Since 2026-11-30 the About page shows no CSR-1 number, and no PAN, 12A or 80G number (AGENTS.md §11 item 40); `/transparency` was removed earlier. Comments and mock text only; the seed was left untouched (CLAUDE.md §6) |
| 61 | `apps/web/DESIGN.md`, Plain Heading Rule: "No highlighted words inside headings"; a two-tone phrase in ink and muted ink is the furthest a heading goes | Section headings on About (`How this started`, `How we work`, `Our presence`, `Who runs it`, `Check us before you give`) and Programs (`Explore our programs`) set a phrase in the brand green, and since 2026-12-01 so does the contact page's h1 (AGENTS.md §11 item 41, at the owner's request for a stronger heading). The rule was left as written; whether to amend it is the owner's decision |
| 62 | `apps/web/src/app/(public)/privacy-policy/page.tsx`, "What we collect": donations (name, email, mobile number) and past volunteer applications only | The contact form has stored a name, an email and a message since Phase 13 and, since 2026-12-01, a mobile number (migration `0042`); messages are never deleted by the application (`DATABASE.md` §2). The policy said nothing about either. **Closed 2026-12-01, later the same day:** the owner supplied a policy to adapt, and the page now lists what the contact form collects (`AGENTS.md` §11 item 43); it gives no retention period, and it is still a draft for the organisation's approval |
| 63 | `docs/information-architecture.md`, `docs/phase-2.md`, `docs/seo-strategy.md`: a `/faq` page (general questions by section, FAQPage structured data, a footer link) | Removed 2026-12-01 by the owner (`AGENTS.md` §11 item 42). `/faq` redirects to `/contact`; the general questions remain in the database and in Admin → FAQs, shown nowhere. The older documents are left unchanged |
| 64 | `AGENTS.md` §11 item 39: "Every 'Donate now' opens `/campaigns`: the header button …, the community band, the About page, the Stories band and `/sign-up`" | Since 2026-12-01 `/sign-up` is the sign-up form and has no "Donate now" (item 27). Item 39's list was left as the owner wrote it |
| 65 | `app/(public)/donation-policy/page.tsx` (approved by the owner 2026-12-01, text unchanged): "International payment instruments are disabled at checkout"; "the campaign page states in advance what happens to additional funds … Campaigns configured to stop at their goal say so"; "We accept gifts restricted to a program or a district"; "we need your PAN or another accepted identification number" | The checkout sets no limit on international instruments (Razorpay's account settings decide; the API only records `isInternational`); no public page shows an over-goal plan or `stopAtGoal`; every gift goes to one campaign and there is no restricted-gift option; checkout takes only a PAN. **Closed 2026-12-01:** the four statements rewritten to what the platform does, with the owner's approval (`AGENTS.md` §11 item 46). The page itself was removed on 2026-12-02. One related site defect remains (§5, "Goal reached" banner) |
| 66 | `apps/web/e2e/admin-media.spec.ts` ("refuses an upload clearly when storage is not configured"; the header comment: "an upload is refused with a 503") | Outside production `StorageService.isConfigured` is always true and uploads go to local disk (`getLocalStorageDir`, commit `c0c8c25`), so the E2E upload succeeds and the 503 never comes; the test fails (seen 2026-12-01). The test was not changed: whether non-production should store locally or refuse is the owner's call |
| 67 | `apps/web/DESIGN.md`, Contact page (AGENTS.md §11 item 41): "email and phone number side by side when the card is at least 22rem wide" | `contact-form.tsx` writes it `@[22rem]:grid-cols-2`, Tailwind v3 plugin syntax that Tailwind v4 does not generate (no such rule in the built CSS, checked 2026-12-02), so the two fields are always stacked. `cover-image-picker.tsx` (admin) and the unused `packages/ui` `CampaignCard` (`@[20rem]:`) have the same mistake. v4 spells it `@min-[22rem]:`. Not changed: found while fixing the event pass, offered to the owner |
| 68 | `.github/workflows/ci.yml` runs `pnpm install --frozen-lockfile` | Root `package.json` lists `"playwright": "^1.65.1"` (since `31069a6`, 2026-11-29, pushed) but `pnpm-lock.yaml` has no entry for it, so a frozen install refuses ("specifiers in the lockfile … don't match specs in package.json"); CI on `main` therefore most likely fails at install since that commit (not confirmed: no `gh` here). Found 2026-12-03 when the isolated e2e copy refused to install; that copy was installed with `--no-frozen-lockfile` instead. **Not fixed:** the fix is `pnpm install` in the checkout to update the lockfile (or removing the line), an owner decision and a commit. |
| 69 | `e2e/shell.spec.ts` "never scrolls horizontally" (mobile-xs, 320px) | Fails on the E2E data: the home page is 323px wide. The Stories and events column takes the min-content width of the upcoming-event row "24 Dec · Food Distribution Camp · Nashik, Maharashtra · 24 December 2026 · Register" (306.5px, against 288px available), so it depends on which events are upcoming; the developer data does not show it. Found 2026-12-03, not caused by that day's changes; **not fixed** (the event row needs to let its text wrap, `min-w-0` or similar, in the home page's events list). |
| 70 | `e2e/journeys.spec.ts` "programs listing" ("a category narrows the grid…", "search narrows by a word, keeps the area…") | Both look for an "All categories" button on /programs; the committed `components/programs/program-toolbar.tsx` (since `a4dfa27`) has only the search box and the count, so they fail on every project. Found 2026-12-05 while running the E2E for the photo banner; not caused by it; **not fixed** (the tests need to follow the toolbar, or the menu come back — the owner's call). |
| 71 | `e2e/journeys.spec.ts` "homepage has no horizontal scroll" expects no sideways scroll at every width | It fails on **mobile-xs (320px)** in the isolated copy against the E2E database — 3 of 3 on a re-run, 2026-12-07 — where the homepage opens with the featured campaigns rail (no hero campaign ticked in `sailent_e2e`). Not reproduced on the dev site at 320px (`sailent_dev`, which has a hero): `scrollWidth` 320 at load and after 1.5, 4 and 8s. Found while running the E2E for the programme page's h1 move; not caused by it (the homepage was not touched); **not investigated or fixed**. |
| 72 | `pnpm format:check` (CI's "Format check" step, `.github/workflows/ci.yml`), and the earlier validation rows in this file that report `pnpm prettier --check .` passing | Prettier's check over `**/*.{ts,tsx,js,jsx,json,css,md}` (`.md` is in `.prettierignore`) reports **22 committed JSON files** as unformatted: the skill data under `.agents/skills/` (design-system, impeccable, ui-styling, ui-ux-pro-max: 13 files), the impeccable font indexes under `.claude/skills/` and `.github/skills/` (4), `.impeccable/config.json` (already unformatted at `HEAD`; the design tool writes it in its own style), `docs/design-audit/inventory-{donor,public,staff}.json` and `scratch/route-audit-results.json`. On a fresh checkout the step would fail, after the install step, which fails first (row 68). Found 2026-12-20 while checking the phone footer change; none of the 22 comes from it. **Not fixed**: the owner decides whether to format them or add those folders to `.prettierignore`. |
| 73 | `e2e/journeys.spec.ts` "journey: homepage → events" clicks "Community Clean-up Drive" in the homepage's "Upcoming events" | The seed dates that event `inDays(12)` from the day the E2E database is prepared; in `sailent_e2e` it starts 2026-12-17 02:36 IST, so from that date it is no longer upcoming and the test times out on every project (seen 2026-12-20; it passed 4/4 on 2026-12-07). The data has aged, not the code. Running `pnpm --filter @sailent/database db:prepare-e2e` again re-dates it; a lasting fix would be for the E2E setup to re-date the events on every run. **Not done.** |

---

## THE NEXT AI AGENT SHOULD START HERE

1. Read `AGENTS.md` in full, especially §8 (production is off limits), §9 (work directly on `main`; owner approval before every commit and every push) and §11 (must not change). Then read this file, and `CLAUDE.md` if you are Claude Code.
2. Run `git status`, `git log --oneline -5` and `git status -sb`. As of 2026-10-21, local `main` is **12 commits ahead** of `origin/main` (`5b63b32`) and **not pushed**: the 2026-10-21 rewrite (`CHANGELOG.md`). Ask the owner before pushing. The working tree deliberately keeps uncommitted work that waits for owner decisions (the header table's "Working tree" row and §7 item 0); do not commit, stash or delete it without one. Staff TOTP/2FA is **not required** (owner decision); do not add it. Member Management is the next feature, after the owner's review.
3. **CI (deferred by the owner on 2026-10-06; resume only when asked): watch CI.**
   - Observe the GitHub Actions run for the current `main` head (for example with `gh run list` / `gh run view`, or on GitHub). The `security` job is expected to fail at `pnpm audit` until the dependency fixes are approved (§5.4).
   - Report the `quality` and `security` job results with their failing step and log excerpt, if any.
   - **Do not claim CI passes until that run has been observed.**
   - If a later step fails (build, tests, format, audit, gitleaks), report it and wait for the owner. Do not fix it unprompted.
4. **Then:** the human provisioning and first deployment (`DEPLOYMENT.md` §11–§17) — agents prepare, humans run. Recommend a **human-led** review of the production database (§5.2), the human-only steps of Phases 12 and 13 (`DEPLOYMENT.md` §6b, §6c — including applying migration `0023`), and turning on backups (§19). Then Phase 15 when the owner starts it. The §5.1 leftover migration row still needs an owner decision.

Do not create feature branches or pull requests unless the owner explicitly asks (`AGENTS.md` §9).
