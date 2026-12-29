# DATABASE.md — actual database

Verified on 2026-10-06 (updated for Phase 13 and Phase 14 on 2026-10-07, and for migrations `0024` and `0025` from their files on 2026-10-21) against:
- the Drizzle schema in `packages/database/src/schema/*.ts`;
- the SQL migrations `packages/database/drizzle/0000`–`0025`;
- the seed;
- read-only queries against the local `sailent_dev` and `sailent_e2e` databases.

**No credentials appear in this document.**

## 1. Overview

| | |
|---|---|
| Engine | PostgreSQL 17 locally (`sailent_dev`, `sailent_e2e`); the **production** database is a Supabase Postgres project. Its state is unverified, and **agents must not access it** (`AGENTS.md` §8). |
| ORM | Drizzle (`drizzle-orm` 0.38). Client: `packages/database/src/client.ts` (pooled `pg`, TLS verified with `DATABASE_CA_CERT`) |
| Tables | 49 live, all in `public` (Phase 13 added `contact_messages` and `newsletter_subscribers`) |
| Keys | UUID primary keys `gen_random_uuid()` (`_shared.ts`), except composite join tables and the sequence tables |
| Timestamps | `created_at`/`updated_at` timestamptz, maintained by the **application**; there are no triggers |
| Soft delete | `deleted_at` on content tables (programmes, campaigns, campaign_products, products, stories, blog, pages, events, team). Donations, payments and receipts are **never** deleted. |
| Money | `bigint` paise (`money()` helper), `currency char(3)` default `INR` |
| RLS | Enabled on **every** table, with **no policies** and no FORCE. The app connects as the owner and bypasses it. The purpose is to lock out Supabase's `anon` and `authenticated` roles (migrations `0004`, `0017`). |
| Functions / triggers / views | **None.** Only anonymous `DO $$` guard and backfill blocks inside migrations. |

## 2. Tables by domain

### Identity and RBAC
- **users** (staff only)
  - email: unique on `lower(email)`; staff sign-in matches `lower(btrim(email))` against the normalised address (Phase 12)
  - `password_hash` (Argon2id; nullable)
  - `status` (`user_status`)
  - TOTP fields: **unused by owner decision** — staff 2FA is not required (Phase 12); the columns stay, no migration
  - `failed_login_count`, `locked_until`, `must_change_password` (set on invited and CLI-created accounts and cleared when a password is set through an invitation or reset link, Phase 13; still not enforced at sign-in)
- **sessions**
  - one subject, either `user_id` (FK CASCADE) or `donor_id` (**no FK**); CHECK `sessions_one_subject`
  - `audience` (`token_audience`)
  - `token_family`, `token_hash` (unique)
  - `expires_at`, `revoked_at`, `reauthenticated_at`
- **otp_codes**
  - `identifier`, `purpose` (varchar, no check), `code_hash`, `expires_at`, `attempts`, `consumed_at`
  - purposes in use: `donor_login` (identifier = the normalised email); since Phase 12, `email_change` (identifier = `email_change:<donor id>:<normalised new email>`, so a code is bound to one account and one address); since Phase 13, `staff_invite` (7 days) and `staff_password_reset` (1 hour), identifier `staff:<user id>`, whose "code" is the SHA-256 of a 32-byte random link token. Codes are SHA-256 hashed and compared in constant time; staff tokens are claimed atomically (`UPDATE … WHERE consumed_at IS NULL AND expires_at > now() RETURNING`), and issuing a new one burns the older ones.
- **roles**, **permissions**, **role_permissions** (CASCADE), **user_roles**
  - `user_roles.role_id` is RESTRICT; `granted_by` is SET NULL
  - 118 permissions (38 sensitive) and **1 role, `SUPER_ADMIN`** (as of 2026-10-07; Phase 13 added `document.delete`, `contact.read`, `contact.manage`, `newsletter.read`, `faq.read`, `faq.manage`)

### Donors
- **donors**
  - `donor_code` (unique, `DNR-YYYY-NNNNN`)
  - email: unique index `donors_email_lower_unique` on `lower(btrim(email))`, added by SQL in `0011`; the TS schema declares only a plain index. Since Phase 12 the API writes and looks up every address through `normaliseEmail()` (`packages/validation`: NFC, trim, lower case). A donor changes it only through a code sent to the new address (`/me/email/change` → `/me/email/verify`); guest checkout attaches to an existing donor **without** changing the row
  - `phone` (not unique since `0011`)
  - `tax_id_type` and `tax_id_number`; CHECK `donors_tax_id_type_required`. Since Phase 12 `tax_id_number` is **encrypted by the API** (AES-256-GCM, `FIELD_ENCRYPTION_KEY`) and stored as `enc:v1:<iv>:<ciphertext>:<tag>` (base64url). Still `text`; **no migration**. Rows written before Phase 12 may hold plaintext; they are read as-is and encrypted on their next write (bulk re-encryption in production is human-only, `DEPLOYMENT.md` §6b)
  - address fields
  - `avatar_url` (text, nullable, `0024`): the profile photo. Written only by `POST /me/avatar` (a checked JPEG, PNG or WebP of at most 5 MB: the object store's URL under `donor-avatars/`, or — outside production, with no object store — the image inline as a `data:` URL of at most 256 KB) and cleared by `DELETE /me/avatar`. `PATCH /me` does not accept it. Reads serve it only when it passes the same checks (`SECURITY.md`, Files and storage)
  - consent and notify flags
  - `total_donated`, `donation_count`
  - `user_id` → users SET NULL (vestigial)
- **saved_campaigns**
  - `donor_id` and `campaign_id` (both CASCADE); unique per pair

### Volunteers

> **KEPT, UNUSED (2026-11-22).** The owner removed the volunteer programme (the work is done by staff). No application code reads or writes these tables any more; they, their enums, the events' `requires_volunteers` / `volunteer_slots` columns, `event_registrations.volunteer_id`, the permission rows and existing `volunteer.*` template rows stay as they are, and the seed still inserts its demo volunteers. Dropping them is a separate owner decision, after an export, by a hand-written migration (`AGENTS.md` §5, §11 item 24).

- **volunteers**
  - `volunteer_id` (`VOL-YYYY-NNNNN`, unique)
  - `status` (`volunteer_status`)
  - partial unique on phone and on `lower(btrim(email))` where status is not rejected or archived
  - CHECK `volunteers_id_requires_approval`
  - `user_id` → users; `donor_id` (**no FK**)
- **volunteer_sequences**: gapless per-year counter
- **volunteer_applications**: `volunteer_id` CASCADE
- **volunteer_assignments**: polymorphic `assignable_type`/`assignable_id`, no FK
- **volunteer_attendance**: minutes, 1–1440; unique (assignment, date)
- **volunteer_certificates**: RESTRICT; unique number and verification code; status `issued`/`revoked`

### Programmes, campaigns, catalogue
- **programs**
  - `slug` unique
  - `status` (`publish_status`)
  - `category_id` → categories SET NULL
  - rollups `campaign_count`, `total_raised`, `beneficiaries_reached`: **never written by any code** (the schema comment's "nightly job" does not exist)
    - **`campaign_count` is retained but no longer read by the public API** (since 2026-10-06). `GET /programs` and `GET /programs/:slug` return `campaignCount` computed live: the programme's **open** campaigns (`program_id` matches, not deleted, `status = 'active'`, and no end date or one not yet passed by `deadlineCutoff()`, the same rule as the campaign listing's `status=open`). The admin programme list computes its own live count of all non-deleted campaigns. Dropping the column would need a migration; it is left in place.
    - `total_raised` and `beneficiaries_reached` are still returned in the programme detail response (stale 0) and are not rendered by the web.
- **campaigns**
  - `program_id` → programs RESTRICT, **NULLABLE**
  - `category_id` → categories SET NULL
  - `slug` unique
  - `fundraising_goal`, `amount_raised`, `donor_count` (**distinct donors** per campaign since 2026-10-06; see §6 and §12)
  - `status` (`campaign_status`)
  - `stop_at_goal`, `allow_custom_amount`, `min_donation_amount`
  - `is_featured`, `featured_order`
  - `is_hero`, `hero_order` (2026-12-03, `0044`/`0045`): "Show in the homepage hero" and "Slide order" on the edit form; any number of campaigns, the web shows five
  - `start_date`, `end_date` (NULL = ongoing)
  - CHECKs:
    - `campaigns_goal_positive_when_public` (`status='draft' OR goal>0`)
    - `amount_raised>=0`, `donor_count>=0`
    - `campaigns_dates_ordered` (`end_date > start_date`)
  - partial index `campaigns_featured_idx` where `is_featured`
  - partial index `campaigns_hero_idx` on `hero_order` where `is_hero` and not deleted (`0045`; it replaced `0044`'s one-hero unique index)
- **products**: master catalogue; slug unique; `default_price > 0`; `status`
- **campaign_products**
  - `campaign_id` and `product_id`, both RESTRICT; unique per pair
  - `price > 0`, `target_quantity`, `provided_quantity`, `max_per_donation`, `status`, `is_active`
- **campaign_gallery**: campaign CASCADE, media RESTRICT; unique per pair
- **page_banner_images** (`0046`, 2026-12-05): the photos of each interior page's banner (`AGENTS.md` §11 item 59). `page` is one of `campaigns` · `programs` · `stories` · `events` · `about` · `team` · `blog` · `contact` (CHECK `page_banner_images_page_known`); `display_order` 0–3 (CHECK `page_banner_images_order_range`), unique per page, so the table allows four, but **the API accepts one** (the hero shows one photo since 2026-12-05); unique (`page`, `media_id`); `media_id` → media **RESTRICT** (indexed); `updated_by` → users SET NULL. RLS on, no policies
- **categories**: `key` and `slug` unique; `kind` (`category_kind`). 12 rows are inserted by migration `0005`.
- **slug_history**: unique (`entity_type`, `slug`); `entity_id` has no FK

### Donations, payments, receipts
- **donations**
  - `reference` unique
  - `donor_id`, `campaign_id`, `program_id`, `receipt_id`: all nullable, all RESTRICT
  - `donation_type` (custom, product, hybrid)
  - `amount > 0`
  - `status` (`donation_status`)
  - `anonymous`, `tax_id_captured`, UTM fields
  - **The 80G claim on this donation (`0039`, 2026-11-27):** `tax_id_type`, `tax_id_number` (AES-256-GCM ciphertext, associated data `donations.tax_id_number`; CHECK `donations_tax_id_encrypted`), `tax_name`, `tax_address_line1/2`, `tax_city`, `tax_state`, `tax_postal_code`, `tax_details_source` (`checkout` | `after_payment`), `tax_details_at`. CHECK `donations_tax_details_complete`: all empty, or a complete claim with a valid PIN. CHECK `donations_tax_id_captured_matches`: `tax_id_captured` is true exactly when the donation carries its own PAN. Never on the donor's account (`AGENTS.md` §11 item 29).
  - **Form 10BD reads, in this order** (the export is not built yet; the admin readiness count already uses it): the donation's own PAN, `tax_name` and address; else the donor profile's PAN (`donors.tax_id_number`), the donor's name and the profile address.
- **donation_items**
  - `donation_id` RESTRICT
  - `campaign_product_id` and `product_id`: both set for `product` lines, both null for `custom` lines (CHECK `donation_items_type_consistent`)
  - `total_price = quantity * unit_price` (CHECK)
- **payments**
  - `donation_id` RESTRICT
  - `provider` (razorpay)
  - `provider_order_id` (indexed), `provider_payment_id` (unique)
  - `status`, `amount`, `currency`
- **payment_transactions**: append-only status ledger
- **payment_webhooks**
  - `provider_event_id` unique: the deduplication key
  - `raw_body` (contains payer PII)
  - `signature_valid`, `processing_status`
- **receipts**
  - `receipt_number` unique; unique (`financial_year`, `sequence`)
  - `donation_id` unique
  - `line_items` jsonb
  - `eighty_g_eligible_at` (null)
  - `superseded_by_id` self-FK: present in SQL, **missing from the TS schema**
  - **`0038` (2026-11-23):** `registration_number` widened to varchar(120); snapshots `organisation_snapshot` (jsonb, CHECK object), `donor_address`, `donor_phone_masked`, `donor_pan_masked` (CHECK `receipts_donor_pan_masked_no_digits`: no digit, so never a full PAN), `payment_mode`. All nullable; NULL = issued before `0038`, drawn from the live settings
- **receipt_sequences**: per-financial-year counter

### Content
- **success_stories**: CHECK `success_stories_consent_before_publish`; programme and campaign FKs SET NULL; `pull_quote` (text, nullable, `0025`) is the subject's own words, shown on the public page only when set
- **blog_posts**, **blog_tags**, **blog_post_tags** (`0019`)
- **pages**: `sections` jsonb, validated in the app; `version`. **page_revisions**: unique (`page_id`, `version`) (`0020`)
- **media**
  - `storage_key` unique
  - `visibility`
  - CHECK `media_private_has_no_url`
  - `size_bytes` is an integer (2 GB cap)
- **documents**
  - `file_key` unique
  - `visibility` (public, private, admin_only)
  - CHECKs `documents_url_only_when_public` and `documents_public_has_published_at`
  - polymorphic `related_type`/`related_id`, no FK
- **impact_updates**: CHECK `impact_updates_has_parent` (campaign, programme or event)
- **events**: capacity and count CHECKs. **event_registrations**: unique (`event_id`, `email`); unique `payment_id` where not null (`0037`); `donor_id` has **no FK**. Each `attendees` entry is one person's pass (`fullName`, `passNumber`, `checkedInAt`); the gate admits per pass, and the booking's `status` becomes `attended` at its first arrival
- **event_payment_orders** (`0040`, RLS `0041`; 2026-11-27): one row per paid event order, with who the booking is for (email, name, phone, passes, activity) and, for a guest, `email_verified_at`. `provider_order_id` is unique, and `provider_payment_id` is unique where not null. `event_id` → events **ON DELETE RESTRICT** (a test or operator deleting an event deletes its orders first); `donor_id` → donors and `registration_id` → event_registrations both SET NULL. `attendee_count` is 1–4 and `amount` > 0 (paise). `status` is one of `created` · `registered` · `needs_review` · `abandoned`, with `review_reason`; index (`status`, `created_at`) for reconciliation. Personal data: the same the booking holds, for the same purpose (`AGENTS.md` §11 item 35).
- **faqs**: polymorphic `context_type`/`context_id`; CHECK `faqs_context_consistent`. `context_type = 'general'` rows were the public `/faq` page, removed on 2026-12-01 (`AGENTS.md` §11 item 42): they are kept and still managed in Admin → FAQs, but no public page reads them (Phase 13, `category` = one of `FAQ_CATEGORIES`); campaign rows appear on their campaign
- **campaign_gallery**: `display_order` is the public order; since Phase 13 items are added from the media library by `mediaId` (a public item needs a public image) and the whole order is set with `PUT …/gallery/order`
- **page_banner_images**: written only by `PUT /admin/page-banners/:page` (`page.update`), which replaces a page's whole list (at most one photo) in one transaction after locking the images FOR SHARE (public images only); read publicly through `GET /page-banners` (url and size of public images). `findMediaUsages` counts a banner as a use ("page banner"), so the image can be neither deleted nor made private while a banner shows it
- **campaigns.cover_image** / **programs.cover_image** (text): since Phase 13 the API accepts only the URL of a PUBLIC media-library image (or null)
- **team_members**: `slug` unique

### Platform
- **notification_templates**, **notification_template_revisions** (`0022`)
- **notifications**: polymorphic recipient; `template_id`; `retry_count`
- **audit_logs**
  - append-only by convention only
  - `user_id` holds a user **or** a donor ID, with no FK
  - old/new jsonb, `severity`
- **settings**: `key` unique, `value` jsonb, `is_public`. Six rows: `organization_name`, `registration_details` (Phase 13 adds optional `registeredAs`, `trustDeedNumber`, `registeredOn`, `csr1`; 2026-11-23 adds `section80GValidFromAY` / `section80GValidUntilAY`, assessment years), `organization_contact` and `organization_social` (both Phase 13, migration `0023`, inserted EMPTY), `donation_minimum_paise` and `fcra_enabled` (neither read by anything). (`homepage_hero`, inserted by `0043` on 2026-12-03, was deleted by `0044` the same day: the hero is chosen on the campaign, `campaigns.is_hero`.) `GET /settings/public` serves the four organisation rows that are also `is_public`; receipts snapshot `registration_details.registrationNumber` into `receipts.registration_number`
- **contact_messages** (`0023`; `phone` from `0042`): name, normalised email, `phone` (the sender's Indian mobile as ten bare digits, nullable for messages received before 2026-12-01, CHECK `^[6-9][0-9]{9}$`), `subject` (CHECK, 6 values; the public form sends `general` since 2026-12-01), `message` (1–5000), `status` new/handled/archived, `ip_address`, `handled_by` → users SET NULL, `handled_at`. Never deleted by the application
- **newsletter_subscribers** (`0023`): unique `lower(btrim(email))`, `status` pending/subscribed/unsubscribed (CHECK `subscribed` ⇒ `confirmed_at`), SHA-256 `confirm_token_hash` (48 h) and `unsubscribe_token_hash` (both unique), `consent_ip`, timestamps. Double opt-in; nothing sends a newsletter

**Dropped tables:** `refunds` (`0010`), `subscriptions` and `subscription_payments` (`0009`).

## 3. Enums (`src/schema/enums.ts`)

| Enum | Values |
|---|---|
| `campaign_status` | draft, published, active, paused, completed, archived |
| `publish_status` | draft, published, archived |
| `donation_type` | custom, product, hybrid |
| `donation_status` | pending, processing, successful, failed, cancelled |
| `payment_status` | created, pending, processing, successful, failed, cancelled |
| `payment_provider` | razorpay |
| `payment_method` | upi, card, netbanking, wallet, emandate |
| `token_audience` | donor, staff |
| `user_status` | invited, active, inactive, suspended |
| `volunteer_status` | applied, under_review, approved, active, inactive, suspended, rejected, archived |
| `document_visibility` | public, private, admin_only |
| `media_visibility` | public, private |
| `category_kind` | program, campaign, both, blog |
| `audit_actor_type` | user, donor, volunteer, system, webhook |
| `audit_severity` | info, warning, critical |

Also defined: `donor_type`, `tax_id_type`, `volunteer_assignment_status`, `volunteer_certificate_type`/`_status`, `team_member_type`, `campaign_product_status`, `product_status`, `event_registration_status`, `document_type`, `notification_channel`/`_status`, `faq_context`.

## 4. Key relationships

### Programme → Campaign → Donation

```
programs 1 ── * campaigns (program_id NULLABLE, RESTRICT)
campaigns 1 ── * campaign_products * ── 1 products
campaigns 1 ── * donations (campaign_id nullable, RESTRICT; API always sets it)
donations 1 ── * donation_items ── campaign_products / products
donations 1 ── * payments 1 ── * payment_transactions
donations 1 ── 1 receipts
```

- **"Every campaign belongs to exactly one programme" is NOT enforced by the database.**
  - The column is nullable, and there is no CHECK.
  - `assertPublishable` (`apps/api/src/modules/catalog/campaigns.service.ts`) enforces it only on the transitions to published or active.
  - An ordinary `PATCH` can set `programId: null` on a live campaign.
  - The seed throws if a campaign names an unknown programme.
  - All 9 dev campaigns currently have a programme.
- **There are no general donations.** The API requires a campaign and copies `campaign.program_id` onto the donation.
- **The database does not check** that a line's campaign product belongs to the donation's campaign (the app checks), or that `donations.amount` equals the sum of its lines.

### User / Donor / Volunteer
- **`users`** = staff only.
- **Donors** authenticate through `sessions.donor_id` with audience `donor`; identity is the unique email. `donors.user_id` is vestigial.
- **Volunteers** were linked to a donor by matching **email** (in `/me/volunteering`, removed 2026-11-22). `volunteers.user_id` and `donor_id` exist but are unused; so, since 2026-11-22, is the whole table.
- **`audit_logs.user_id`** stores either a user ID or a donor ID.

## 5. Migration history

The journal (`meta/_journal.json`) lists 47 entries (`0000`–`0046`, as of 2026-12-05). Dates come from the journal's `when` field; for `0017`–`0022` those values were hand-assigned.

| # | Date (IST) | Change | Risk |
|---|---|---|---|
| 0000 | 2026-09-19 | 30 tables, 23 enums, FKs, indexes | |
| 0001 | 2026-09-19 | `sessions.reauthenticated_at` | |
| 0002 | 2026-09-19 | Team slug unique | Fails on duplicates |
| 0003 | 2026-09-19 | Editorial jsonb columns | |
| 0004 | 2026-09-19 | Revoke `anon`/`authenticated`; RLS on every table | |
| 0005 | 2026-09-19 | Categories, slug_history, faqs, media, campaign_gallery; 12 categories seeded | |
| 0006 | 2026-09-19 | Moves jsonb FAQs, updates and gallery into tables; **drops** the jsonb columns | **Data rewrite.** The gallery CTE bug lost gallery links (demo data only). |
| 0007 | 2026-09-19 | Goal CHECK allows drafts without a goal | |
| 0008 | 2026-09-20 | Products master; campaign_products becomes a junction; drops columns; renames `fulfilled_quantity` → `provided_quantity` | **Data rewrite** |
| 0009 | 2026-09-20 | Receipts and sequences; one-time donations only; drops subscriptions | Guarded |
| 0010 | 2026-09-20 | Drops refunds; narrows statuses; saved_campaigns; notify flags | Guarded |
| 0011 | 2026-09-20 | Donor email unique on `lower(btrim)`; phone not unique | Aborts on duplicates |
| 0012 | 2026-09-21 | Impact slug and event link; event deadline and organiser | Backfill |
| 0013 | 2026-09-21 | Impact parent CHECK includes event | |
| 0014 | 2026-09-21 | Collapses all roles into `SUPER_ADMIN` | **Data rewrite; file edited after it was applied** |
| 0015 | 2026-09-21 | Volunteer tables | No RLS until 0017 |
| 0016 | 2026-09-21 | Volunteer sequence backfill | |
| 0017 | 2026-09-23* | Volunteer RLS plus a schema-wide RLS assertion | |
| 0018 | 2026-09-23* | Live volunteer email unique | Inner BEGIN/COMMIT |
| 0019 | 2026-09-23* | Blog tables; `category_kind` gains `blog` | Inner BEGIN/COMMIT |
| 0020 | 2026-09-23* | Pages and revisions | Inner BEGIN/COMMIT |
| 0021 | 2026-09-23* | Documents `file_key` unique; public needs `published_at` | Unguarded constraints; inner BEGIN/COMMIT |
| 0022 | 2026-09-23* | Notification templates and revisions; notification columns | Inner BEGIN/COMMIT |
| 0023 | 2026-10-07* | Phase 13: `contact_messages`, `newsletter_subscribers` (RLS on); `organization_contact` and `organization_social` settings rows (empty); six permissions granted to `SUPER_ADMIN` — all `ON CONFLICT DO NOTHING` / `IF NOT EXISTS` | Additive only; no BEGIN/COMMIT. Journal `when` = 1790102369677 (see below) |
| 0024 | 2026-10-08* | `donors.avatar_url` (text, nullable): the donor's profile photo | Additive only. `when` = 1790102370000. Applied to `sailent_dev` (by another session) and `sailent_e2e` locally; **not applied to production** |
| 0025 | 2026-10-16* | `success_stories.pull_quote` (text, nullable): the subject's own words for the public story page | Additive only. `when` = 1790102371000. Applied to `sailent_dev` and `sailent_e2e` locally; **not applied to production** |
| 0026–0036 | — | **Not yet described here.** `0031`–`0036` are uncommitted as of 2026-11-18; among them `0035` (paid events: `events.is_paid`, `fee_amount`; `event_registrations.is_paid`, `payment_id`, `order_id`, `paid_amount`) and `0036` (`events.functions`; `event_registrations.function_name`, `attendees` jsonb, at most four passes per booking) | See the files in `packages/database/drizzle/` |
| 0037 | 2026-11-18* | Unique partial index `event_registrations_payment_id_unique` on `payment_id` (where not null): one Razorpay payment pays for one event booking | `DO $$` guard aborts, naming the problem, if any `payment_id` is already shared. `when` = 1790102383000. Applied to `sailent_dev` locally on 2026-11-18; uncommitted; **not applied to production** |
| 0038 | 2026-11-23 | `receipts`: `registration_number` varchar(64→120) (a longer Settings value failed the capture insert); add `organisation_snapshot`, `donor_address`, `donor_phone_masked`, `donor_pan_masked`, `payment_mode` (all nullable, no backfill) and CHECKs `receipts_donor_pan_masked_no_digits`, `receipts_organisation_snapshot_object` | Idempotent (`IF NOT EXISTS`, `DO $$` guards). `when` = 1790102384000. Applied to `sailent_dev` locally on 2026-11-23; uncommitted; **not applied to production** (human runbook, §8) |
| 0039 | 2026-11-27 | `donations`: the 80G claim — `tax_id_type`, `tax_id_number` (ciphertext), `tax_name`, `tax_address_line1/2`, `tax_city`, `tax_state`, `tax_postal_code`, `tax_details_source`, `tax_details_at` (all nullable, no backfill); CHECKs `donations_tax_id_encrypted`, `donations_tax_details_complete`, `donations_tax_id_captured_matches` (its guard aborts if any row already sets `tax_id_captured` without a PAN — none should; nothing ever wrote it) | Idempotent (`IF NOT EXISTS`, `DO $$` guards). `when` = 1790102385000. Applied to `sailent_dev` locally on 2026-11-27; uncommitted; **not applied to production** (human runbook, `DEPLOYMENT.md` §6b). Apply **before** deploying the code that writes it |
| 0040 | 2026-11-27 | `event_payment_orders` (new table; see §2): each paid event order with who it is for, so Razorpay's confirmation can complete the booking, or flag the payment for a staff refund, when the browser does not | `CREATE … IF NOT EXISTS`; no data. `when` = 1790102386000. Applied to `sailent_dev` and `sailent_e2e` locally on 2026-11-27; uncommitted; **not applied to production** (human runbook, `DEPLOYMENT.md` §6b) |
| 0041 | 2026-11-27 | `ALTER TABLE event_payment_orders ENABLE ROW LEVEL SECURITY` — 0040 left it out, against `AGENTS.md` §5; `database.spec` › "has row level security on EVERY application table" caught it | A separate migration because 0040 was already applied locally (an applied migration is never edited). `when` = 1790102387000. Applied locally with 0040; **not applied to production**. Apply **together with 0040** |
| 0042 | 2026-12-01 | `contact_messages.phone varchar(10)`, nullable, with CHECK `contact_messages_phone_check` (null, or ten digits starting 6–9) | The contact form asks for a phone number where it offered a subject (owner, 2026-12-01; `AGENTS.md` §11 item 41). The API normalises it with the shared `phoneSchema` and requires it for new messages; older messages keep `NULL`. No backfill. `when` = 1790102388000. Applied to local `sailent_dev` on 2026-12-01 (and to `sailent_e2e` by `db:prepare-e2e`); **not applied to production**: apply it **before** deploying the code that writes it (`DEPLOYMENT.md` §6b). |
| 0043 | 2026-12-03 | One `settings` row, `homepage_hero` = `{"showCampaign": false}`, category `homepage`, `is_public` true; `ON CONFLICT (key) DO NOTHING` | The owner's switch in Admin → Settings → Homepage for a campaign spotlight in the home page hero (`AGENTS.md` §11 item 55). Data only, no structural change (the TS schema is unchanged). `when` = 1790102398000. Applied to local `sailent_dev` on 2026-12-03 (and to `sailent_e2e` by `db:prepare-e2e`); **not applied to production**. Superseded the same day: `0044` deletes the row; apply the two together (`DEPLOYMENT.md` §6b) |
| 0044 | 2026-12-03 | `campaigns.is_hero boolean NOT NULL DEFAULT false`; partial unique index `campaigns_single_hero_idx` on `is_hero` WHERE `is_hero` AND `deleted_at IS NULL` (at most one live hero); `DELETE FROM settings WHERE key = 'homepage_hero'` | The hero is chosen on the campaign itself (owner, 2026-12-03, `AGENTS.md` §11 item 55): the API clears the flag from any other campaign in the same save; the index refuses a racing second. The Settings row 0043 inserted is removed, since nothing reads it. `when` = 1790102408000. Applied to local `sailent_dev` on 2026-12-03 (and to `sailent_e2e` by `db:prepare-e2e`); **not applied to production**: apply with `0043` and `0045`, before the code (`DEPLOYMENT.md` §6b) |
| 0045 | 2026-12-03 | `DROP INDEX campaigns_single_hero_idx`; `campaigns.hero_order integer`; partial index `campaigns_hero_idx` on `hero_order` WHERE `is_hero` AND `deleted_at IS NULL` | The hero as slides (owner, 2026-12-03, `AGENTS.md` §11 item 55): any number of campaigns ticked, ordered by `hero_order`. `when` = 1790102418000. Applied to local `sailent_dev` on 2026-12-03 (and to `sailent_e2e` by `db:prepare-e2e`); **not applied to production**: apply `0043`, `0044` and `0045` together, before the code |
| 0046 | 2026-12-05 | `CREATE TABLE page_banner_images` (`page`, `media_id`, `display_order`, `updated_by`, timestamps); CHECKs `page_banner_images_page_known` and `page_banner_images_order_range`; FKs `media_id` → media RESTRICT, `updated_by` → users SET NULL; unique (`page`, `display_order`) and (`page`, `media_id`); index on `media_id`; RLS enabled | The interior pages' photo banners (owner, 2026-12-05, `AGENTS.md` §11 item 59): library photos per page, chosen in Admin → Page banners (the CHECK allows four; the API accepts one since the same day). `when` = 1790102428000. Applied to local `sailent_dev` on 2026-12-05 (and to `sailent_e2e` by `db:prepare-e2e`); **not applied to production**: apply with `0042`–`0045`, before the code (`DEPLOYMENT.md` §6b) |

\* Hand-assigned timestamps.

### Applied state vs repository (local databases)

`drizzle.__drizzle_migrations` had **24 rows** in both `sailent_dev` and `sailent_e2e` before Phase 13; `sailent_dev` has 25 after `0023` was applied locally on 2026-10-07, and 27 after `0024` and `0025` (`0025` is row 27, checked on 2026-10-16); `sailent_e2e` gets them from `db:prepare-e2e`.
- Matching the hashes against the repo files gives `0000`–`0013` and `0015`–`0022` as exact matches.
- Row 15 (`0014`) **does not match**: the file was edited after it was applied.
- Row 24 matches **no file**. Its `created_at` is **1790102368677** — exactly the next hand-assigned journal timestamp after `0022` — which strongly suggests it was an earlier migration numbered `0023` whose file was later removed. Phase 13's `0023` was first given that same timestamp and Drizzle silently skipped it ("up to date": it applies only migrations newer than the last applied row), so `0023` uses **1790102369677**. A database WITHOUT the unknown row (production, presumably) applies it normally. The only database object absent from the repo SQL is the CHECK `donors_tax_id_encrypted` (`tax_id_number IS NULL OR tax_id_number LIKE 'enc:%'`). Before Phase 12 it broke `PATCH /me` with a PAN and accounted for 4 failing API tests; Phase 12's `enc:v1:` encryption satisfies it, so those tests now pass **without any database change**. The unknown row itself is still unexplained (owner decision pending).
- See `DEVELOPMENT_STATUS.md` §5.1. **The repository is the canonical schema;** the local databases have drifted.

### Migration workflow (authoritative rule; identical to `AGENTS.md` §5)

The scripts are in `packages/database/package.json`:
- `db:migrate` = `tsx src/migrate.ts` (drizzle `migrate()` over `./drizzle`, with the target guard);
- `db:generate` = build + `drizzle-kit generate`;
- `db:push` = build + `drizzle-guarded push` (uses `DRIZZLE_AUTHORISED_URL`).

| Activity | When | Snapshot regeneration needed? |
|---|---|---|
| Write a migration (normal development) | Any schema change: hand-write `NNNN_*.sql`, add the journal entry, update the TS schema | **No** |
| Apply migrations (`pnpm db:migrate --target=local`) | After writing or pulling migrations | **No** |
| `pnpm db:generate` | **Not used.** Allowed only after the snapshot baseline has been rebuilt, which is a dedicated, owner-approved task that has not been done | Yes, the rebuild comes first |
| `pnpm db:push` | **Not used**, on any database. It diffs a live database against the TS schema and can drop objects | n/a |
| Rebuild the snapshot baseline | Only as that dedicated task, if the owner wants `db:generate` back | That task *is* the regeneration |

### Migration tooling risks
1. **Snapshots** exist only for `0000`–`0007`. `db:generate` would diff against `0007`, and `db:push` could drop objects the TS schema does not declare: `donors_email_lower_unique`, the `receipts.superseded_by_id` FK, and the DESC index. That is why both are unused.
2. **Inner `BEGIN`/`COMMIT`** in `0018`–`0022` ends the migrator's outer transaction early, so a failure part-way leaves the chain partially applied and recorded.
3. **Hand-assigned journal timestamps.** A migration inserted out of order would be skipped silently.
4. **Unguarded constraints.** `0021` adds unique and CHECK constraints with no data guard.

## 6. Data integrity rules (application-enforced)

- Derived counters change only in the capture transaction (`donation-capture.service.ts`) under `FOR UPDATE`. The seed is the sanctioned exception, demo tier only.
- **Donation status moves (Phase 11, 2026-10-07; no schema change).** `successful` is reached only by capture (`status <> 'successful'` gate), from the browser verify, the webhook or reconciliation (`payment_transactions.source = 'reconciliation'`). Reconciliation also writes **`cancelled`** — the first code that does — only from `pending`/`processing`, for a donation unpaid after 24 hours (or with no Razorpay order); the payment row follows to `cancelled` and the move is recorded in `payment_transactions`. Nothing is deleted. `cancelled` is not terminal: a later verified payment still captures it. A `successful` donation is never moved. Pending donations hold limited stock only while `pending`/`processing`, so cancellation releases nothing that was not already released after 30 minutes.
- **`campaigns.donor_count` counts distinct donors per campaign** (since 2026-10-06; before that it counted successful donations).
  - The identity is `donations.donor_id`: one `donors` row per email (`donors_email_lower_unique` on `lower(btrim(email))`), so a repeat or anonymous gift from the same email is the same donor.
  - Capture adds 1 only when no **other** successful donation to that campaign has the same `donor_id`; a repeat gift adds to `amount_raised` only. The same donor on another campaign counts there.
  - Concurrency: the `FOR UPDATE` on the campaign row serialises captures for one campaign, and READ COMMITTED gives the check a fresh snapshot, so two simultaneous first gifts from one donor add exactly 1.
  - A donation with `donor_id` NULL (no current code path creates one) counts as one donor.
  - Limits of email identity: one person with two emails counts twice; a shared household email counts once.
  - Existing values were **not** recounted. Seeded demo values are synthetic baselines with no donation rows behind them; real captures add to them under the new rule.
- **The public impact total** (`GET /api/v1/impact` → `totals.donorCount`) is `count(DISTINCT donor_id)` (plus NULL-donor donations) over `donations` with `status = 'successful'`. It is no longer the sum of `campaigns.donor_count`. On demo data it therefore does not match the synthetic per-campaign figures. The web does not render this field as of 2026-10-06.
- `donors.donation_count` and `donors.total_donated` are per-donor and still count donations; they are unchanged.
- Receipt numbers are gapless per financial year (`receipt_sequences` row lock), in the format `SFL-<FY>-NNNNNN`.
- Volunteer IDs are gapless per year (`volunteer_sequences`).
- The campaign lifecycle is limited to the transitions in `packages/validation` `CAMPAIGN_TRANSITIONS`.
- The end-date deadline (`hasEnded`) is application logic only.
- `featured_order` uniqueness is not enforced.

## 7. Indexing gaps

These foreign keys have **no index**:
- `donations.program_id`, `donations.receipt_id`
- `campaign_gallery.media_id` (RESTRICT, so deleting media triggers a scan)
- `programs.category_id`, `campaigns.category_id`
- `payment_webhooks.related_payment_id`
- `notifications.template_id`
- most `*_by` user columns

These ID columns have **no FK at all**:
- `sessions.donor_id`, `event_registrations.donor_id`, `volunteers.donor_id`
- `audit_logs.user_id`, `slug_history.changed_by`, `settings.updated_by`
- the polymorphic `*_id` columns

## 8. Seed (`packages/database/src/seed/index.ts`)

### Reference tier (always runs)
- 118 permissions and 1 role (`SUPER_ADMIN`)
- 12 categories, 6 settings (the two Phase 13 organisation rows are also inserted by migration `0023`), 9 notification templates

### Demo tier
**Two separate checks run, and they look at different things:**
1. **The target guard** (`resolveDatabaseTarget`) runs **before connecting**, for every seed mode. It requires `--target=local` or `--target=production --confirm-host=<host>`, and validates that `DATABASE_URL` matches the declared target.
2. **The demo-data gate** (`assertDemoSeedAllowed`) runs only for the demo tier. It refuses **only** when `APP_ENV` or `NODE_ENV` is `production`, and **does not use `--target` at all**. A run with `--target=production` and `APP_ENV=development` passes both checks. **Never** run the demo tier against production (`DEPLOYMENT.md` §10).

**Staff and content:**
- 2 development staff accounts, `admin@sailent.local` and `staff@sailent.local`. Their published dev credentials are neutralised by `db:harden`.
- 7 programmes, 8 products
- 9 campaigns: 8 active, 1 completed, 4 featured, every end date null (seed change committed in `dd64d41`, 2026-10-06)
- 7 campaign products, 27 campaign FAQs plus 9 general FAQs for `/faq` (8 published, 1 draft; Phase 13), 27 media / gallery rows

**People and activity:**
- 5 team members, 3 stories, 4 events (152 registrations), 2 impact updates
- 5 donors and 45 demo donations (no items, payments or receipts)
- 13 volunteers

**Destructive behaviour:** the demo tier deletes **all** `impact_updates`, `faqs` and `campaign_gallery` rows.

### E2E preparation
`src/prepare-e2e.ts`: requires `E2E_DATABASE_URL` (local, and different from `DATABASE_URL`), then runs migrate and seed with `--target=local`.

## 9. Environment variable names

| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `DATABASE_MIGRATION_URL` | Runtime and migration connections |
| `TEST_DATABASE_URL` | API tests; currently the dev database |
| `ALLOW_REMOTE_TEST_DB` | Lets API tests use a non-local database |
| `E2E_DATABASE_URL` | Playwright database |
| `DRIZZLE_AUTHORISED_URL` | Used by `db:push`/`db:studio` |
| `DATABASE_CA_CERT`, `DATABASE_INSECURE_TLS` | TLS |
| `DATABASE_POOL_MAX` | API pool size per process (Phase 14; default 20 in production, 5 elsewhere) |
| `APP_ENV`, `NODE_ENV` | Environment |
| `PRODUCTION_DATABASE_HOST` | Target guard (a shared regional pooler host; it cannot distinguish two projects in the same region) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME` | Admin CLI scripts |

## 10. Database commands and seed behaviour

**Always declare the target.**

LOCAL / E2E (agents may run these):
```
pnpm db:migrate --target=local
pnpm db:seed --target=local                       # reference + demo tiers (LOCAL only)
pnpm db:seed --reference --target=local           # reference tier only
pnpm --filter @sailent/database db:prepare-e2e    # migrates + seeds sailent_e2e
```

Human-only on production, with explicit approval; agents never run these against production:
```
pnpm --filter @sailent/database db:harden                 # dry run unless --confirm
pnpm --filter @sailent/database db:create-admin           # uses ADMIN_* variables
pnpm --filter @sailent/database db:rotate-admin-password
```

**The seed reads only `DATABASE_URL`**, never `DATABASE_MIGRATION_URL`.

**`--reference` is not harmless.** It deletes and re-inserts every `SUPER_ADMIN` grant, which opens an admin-lockout window. It also prunes permissions, retires legacy roles and upserts category names and slugs. Existing setting values and edited template bodies are kept. The full description is in `DEPLOYMENT.md` §10.

## 11. Adding a permission

1. **Add the key** to `PERMISSIONS` in `packages/database/src/seed/permissions.ts`, as `{ key: 'resource.action', description: '…', sensitive?: true }`.
   - **Preferred since Phase 13 (owner decision, 2026-10-07):** ALSO insert the permission and its `SUPER_ADMIN` grant in the migration that needs it (`INSERT … ON CONFLICT DO NOTHING`, as `0023` does). Production then receives it by applying the migration, with no reference reseed and no lockout window.
   - Mark it `sensitive` if it changes money, permissions, PII visibility or published state.
   - The single role `SUPER_ADMIN` has `permissions: '*'` in `ROLES`, so it receives every catalogue key automatically.
2. **Use it in the API:** `@RequirePermission('resource.action')` on the controller method. Add `@Sensitive()` if it needs 5-minute re-authentication, and `AuditService.record` for mutations.
3. **Apply it locally** with `pnpm db:seed --reference --target=local`. This upserts the permission, rebuilds the `SUPER_ADMIN` grants and prunes keys no longer in the catalogue. The API resolves permissions from the database on every request, so the API honours the change immediately. The web keeps a copy of the actor's permissions in the session cookie, for UI gating only, so the admin UI may show the new capability only after signing in again.
4. **Production:** a **human** runs the reference seed with explicit approval, mindful of the lockout window (`DEPLOYMENT.md` §10). Agents never do this.
5. **Tests:** add or extend `apps/api/test/rbac.spec.ts`, or the module's integration spec:
   - a staff token **without** the permission gets 403;
   - **with** it, the request succeeds;
   - for `@Sensitive`, an un-reauthenticated session gets `REAUTH_REQUIRED`.

   Run `pnpm --filter @sailent/api exec vitest run test/rbac.spec.ts`.
6. **Verify the behaviour** in the admin UI as a `SUPER_ADMIN`.
   - The web `can()` helper only hides UI; the API is the enforcement point.
   - Update the documented count (118 as of 2026-10-07) where it appears: `SECURITY.md`, `PROJECT.md`, this file.

## 12. Runbook: recount `campaigns.donor_count` (HUMAN ONLY — never automatic, never by an agent)

Since 2026-10-06, new captures count distinct donors (§6), but **existing values were not recounted**. A campaign that took repeat gifts before that date still has an overstated `donor_count`.

**Rules:**
- **Production:** a human only, with explicit owner approval, **after** the production database has been verified (`DEVELOPMENT_STATUS.md` §5.2). Agents never connect to production (`AGENTS.md` §8).
- **Only where `donor_count` has no synthetic baseline.** It is valid on production only if the demo seed never ran there; confirm that first. **Never run it on `sailent_dev` or `sailent_e2e`**: it would replace the seed's synthetic figures with the handful of demo donations. Locally, re-seeding already resets them.
- **Run it when no donations are being captured** (a quiet window). The update's subquery reads a snapshot from the start of the statement, so a donation captured while it runs could be left out of that campaign's figure.

**1. Dry run (read-only).** Shows every campaign whose stored value differs from its distinct successful donors:

```sql
SELECT c.slug,
       c.donor_count AS stored,
       count(DISTINCT d.donor_id)
         + count(d.id) FILTER (WHERE d.donor_id IS NULL) AS distinct_donors
  FROM campaigns c
  LEFT JOIN donations d ON d.campaign_id = c.id AND d.status = 'successful'
 GROUP BY c.id, c.slug, c.donor_count
HAVING c.donor_count <>
       count(DISTINCT d.donor_id) + count(d.id) FILTER (WHERE d.donor_id IS NULL)
 ORDER BY c.slug;
```

Review the output. A `stored` value **lower** than `distinct_donors` means something else wrote the counter; stop and investigate before updating.

**2. Update (in one transaction, after review and approval):**

```sql
BEGIN;
UPDATE campaigns c
   SET donor_count = x.distinct_donors,
       updated_at = now()
  FROM (
    SELECT c2.id,
           count(DISTINCT d.donor_id)
             + count(d.id) FILTER (WHERE d.donor_id IS NULL) AS distinct_donors
      FROM campaigns c2
      LEFT JOIN donations d ON d.campaign_id = c2.id AND d.status = 'successful'
     GROUP BY c2.id
  ) x
 WHERE c.id = x.id
   AND c.donor_count <> x.distinct_donors;
-- Check the row count against the dry run, then:
COMMIT;
```

**3. Afterwards:** re-run the dry run (it should return no rows), and record the date, the operator and the row count in `DEVELOPMENT_STATUS.md` and `CHANGELOG.md`. `amount_raised` is not touched by this runbook.

## 13. Runtime connections and backups (Phase 14)

**Connections.**
- The API and worker connect with `DATABASE_URL` through the Supabase **session pooler** (port 5432), TLS verified against `DATABASE_CA_CERT`. The CA certificate (public) is copied into the API and worker images at `/app/certs/supabase-prod-ca-2021.crt`, and the images set `DATABASE_CA_CERT` to that path.
- **Pool sizes:** API `DATABASE_POOL_MAX` per instance (default 20 in production, 5 elsewhere; the Cloud Run template sets 10); worker 4; migration scripts 1. The sum across all running instances must stay below the pooler's limit for the project's compute size: `DEPLOYMENT.md` §14 has the formula.
- **The API now closes its pool on shutdown** (`DatabaseModule.onModuleDestroy`). Before Phase 14 it never did, so every rolling deploy left the old instance's connections to time out at the pooler.
- **Readiness:** the API's `/api/v1/health/ready` and the worker's `/ready` run `SELECT 1` with a 2-second timeout, at most once every 5 seconds per instance.

**No container runs a migration or seed.** Migrations stay a separate human step (§5, `DEPLOYMENT.md` §9).

**Backups and restore** are human-only and documented in `DEPLOYMENT.md` §19: Supabase daily backups (and the PITR add-on, recommended), an independent encrypted `pg_dump` before every migration, restores always into a new database first and validated there, and the `FIELD_ENCRYPTION_KEY` kept offline — without it the encrypted tax-id column in any backup is unreadable. **No backup or restore has been performed.**

