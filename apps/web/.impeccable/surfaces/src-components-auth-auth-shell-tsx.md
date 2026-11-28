---
version: 1
slug: "src-components-auth-auth-shell-tsx"
primary_target: "src/components/auth/auth-shell.tsx"
related_targets: ["src/app/(public)/sign-in/page.tsx","src/app/(public)/sign-up/page.tsx","src/components/dashboard/sign-in-form.tsx"]
---

# Donor sign-in and sign-up (`/sign-in`, `/sign-up`)

Scope: the shared auth frame and both pages. Visitor mode: Operate — a donor signs in with an email address and a 6-digit OTP (no password); `/sign-up` explains that an account starts with a donation. Owner (2026-11-23): remove the photograph, make it modern and elegant; keep the welcome line and tagline; no photo or illustration; both pages. Copy, labels and the two-form flow stay as they are (e2e and owner wording).

## Direction contract

THESIS: Passwordless sign-in made legible as two steps, Email then OTP, in one calm card. Refuses the split card with a photograph and the anonymous centred box.

OWN-WORLD: the site's own: neutral-50 ground, white card with a hairline border and soft shadow, brand green #1E7B24 for the active step, links and the primary button, orange only for Donate; Inter, semibold display with tight tracking; numbered step dots as the one mark.

STORY: The donor sees where they are (Welcome to Sailent Foundation), sees the two steps, enters an email, watches step two light up, enters the code.

FIRST VIEWPORT: centred column — "Welcome to", "Sailent Foundation" (display), tagline with green bullets; below, a ~460px card: step indicator (1 Email — bar — 2 OTP), h1, lead, field, full-width green button; under the card, the sign-up line.

FORM: two-step card, position 5 of 7; seed:26f6ecb7f33bdb96.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Signature interaction: when the code is sent, the connector fills and step 2 becomes current (step 1 shows a check); reduced motion swaps without the fill animation.
