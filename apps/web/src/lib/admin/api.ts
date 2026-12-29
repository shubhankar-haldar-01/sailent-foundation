import 'server-only';

import { API_PREFIX } from '@sailent/config';

import { getAccessToken } from '@/lib/auth/session';
import { requestForwardingHeaders } from '@/lib/api/forwarding';

import type { SettingKey } from './edit-fingerprint';
import type { BannerPage } from '@/lib/page-banners';

/**
 * Server-side admin API client.
 *
 * Calls the Nest API directly from the server component, attaching the token
 * from the httpOnly cookie. Admin responses are NEVER cached — they are
 * per-user, permission-filtered and frequently include unpublished work.
 */

const API_BASE = process.env.API_URL ?? 'http://localhost:4000';

export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: { field?: string; message?: string }[],
  ) {
    super(message);
    this.name = 'AdminApiError';
  }
}

export async function adminFetch<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    query?: Record<string, string | number | undefined>;
  } = {},
): Promise<T> {
  const token = await getAccessToken();
  if (!token) throw new AdminApiError(401, 'UNAUTHENTICATED', 'Your session has expired.');

  const url = new URL(`${API_PREFIX}/${path.replace(/^\//, '')}`, ensureTrailingSlash(API_BASE));
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  const response = await fetch(url, {
    method: options.method ?? 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      // Who the client is, vouched for — so rate limits are per client (Phase 11).
      ...(await requestForwardingHeaders()),
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    // Admin data is per-user and often unpublished. Never cached, anywhere.
    cache: 'no-store',
  });

  const payload = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string; details?: { field?: string; message?: string }[] };
  };

  if (!response.ok || payload.success === false) {
    throw new AdminApiError(
      response.status,
      payload.error?.code ?? 'INTERNAL_ERROR',
      payload.error?.message ?? 'Something went wrong.',
      payload.error?.details,
    );
  }

  return payload.data as T;
}

function ensureTrailingSlash(value: string): string {
  return value.endsWith('/') ? value : `${value}/`;
}

/**
 * Whether the signed-in staff member holds any of `permissions`, as the API
 * reports it.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * FOR A SERVER ACTION THAT DOES ITS WORK HERE, NOT THROUGH THE API.
 *
 * Almost every admin action calls the API, and the API checks the permission
 * on that call. An action that writes something itself gets no such check,
 * and a server action is a public endpoint: anyone who has its id can call
 * it. The session cookie proves nothing on its own. It is readable JSON that
 * anyone can write, and `proxy.ts` only checks that it exists. The API
 * verifies the token's signature, audience and revocation, and answers with
 * the permissions it actually grants.
 *
 * Fails closed: no session, a refused token or an unreachable API all mean no.
 * ══════════════════════════════════════════════════════════════════════════
 */
export async function staffHolds(...permissions: string[]): Promise<boolean> {
  try {
    const me = await adminFetch<{ permissions?: unknown }>('auth/me');
    const granted = Array.isArray(me?.permissions) ? me.permissions : [];
    return permissions.some((permission) => granted.includes(permission));
  } catch {
    return false;
  }
}

// --- Shapes the admin pages read ------------------------------------------

export interface Paginated<T> {
  items: T[];
  pagination: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean };
}

export interface AdminProgram {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  category: string | null;
  categoryId: string | null;
  status: 'draft' | 'published' | 'archived';
  displayOrder: number;
  campaignCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCampaign {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  status: 'draft' | 'published' | 'active' | 'paused' | 'completed' | 'archived';
  category: string | null;
  categoryId: string | null;
  location: string | null;
  fundraisingGoal: number;
  amountRaised: number;
  donorCount: number;
  beneficiaryTarget: number | null;
  beneficiariesReached: number;
  startDate: string | null;
  endDate: string | null;
  programId: string | null;
  programTitle: string | null;
  productCount?: number;
  /** Leads the homepage's Featured Campaigns band. */
  isFeatured: boolean;
  /** A slide of the homepage hero (2026-12-03), and its place among them. */
  isHero?: boolean;
  heroOrder?: number | null;
  /** Its place in that band, lowest first; null goes after the numbered ones. */
  featuredOrder: number | null;
  progress: {
    goal: number;
    raised: number;
    remaining: number;
    percent: number;
    rawPercent: number;
    goalReached: boolean;
    surplus: number;
  };
  daysRemaining: number | null;
  presetAmounts?: number[] | null;
  videoUrl?: string | null;
  updatedAt: string;
}

export interface AdminCategory {
  id: string;
  key: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  kind: 'program' | 'campaign' | 'both' | 'blog';
  displayOrder?: number;
  isActive: boolean;
  programCount: number;
  campaignCount: number;
  createdAt?: string;
  updatedAt?: string;
}

// ---------------------------------------------------------------------------
// Phase 9 — team, events and impact
// ---------------------------------------------------------------------------

export interface AdminTeamMember {
  id: string;
  name: string;
  slug: string;
  photoUrl: string | null;
  designation: string;
  department: string | null;
  memberType: 'staff' | 'trustee' | 'advisor' | 'board';
  contactNumber?: string | null;
  aadharNumber?: string | null;
  address?: string | null;
  bio: string | null;
  experience: string | null;
  socialLinks: { label: string; url: string }[] | null;
  emailPublic: string | null;
  status: 'draft' | 'published' | 'archived';
  isPublic: boolean;
  displayOrder: number;
  linkedAccountEmail?: string | null;
  createdAt: string;
  updatedAt: string;
  slugHistory?: { slug: string; createdAt: string }[];
}

/**
 * An event, as the admin sees it.
 *
 * TWO STATE FIELDS, because an event has two states that answer different
 * questions: `status` is whether anyone can see it, `registrationStatus` is
 * what is happening to it. A cancelled event stays published — otherwise the
 * people holding a registration cannot reach the page that tells them.
 */
export interface AdminEvent {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  description: string | null;
  coverImage: string | null;
  startDate: string;
  endDate: string | null;
  timezone: string;
  venueName: string | null;
  location: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  isOnline: boolean;
  meetingUrl: string | null;
  capacity: number | null;
  registeredCount: number;
  isPaid: boolean;
  feeAmount: number | null;
  functions?: string[] | null;
  registrationStatus: 'open' | 'closed' | 'full' | 'cancelled' | 'completed';
  registrationDeadline: string | null;
  organizer: string | null;
  status: 'draft' | 'published' | 'archived';
  programId: string | null;
  campaignId: string | null;
  programTitle?: string | null;
  campaignTitle?: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  /** Present on the list; recomputed from the rows, so it can expose drift. People, not bookings. */
  seatsHeld?: number;
  /**
   * Present on the list: PEOPLE admitted at the gate (2026-11-27), counted the
   * way the gate decides a pass is admitted — comparable with `seatsHeld`.
   */
  admitted?: number;
  counts?: {
    seatsHeld: number;
    registrations: number;
    /** Bookings marked attended (a booking holds up to four people). */
    attended: number;
    cancelled: number;
    /** People admitted. */
    admitted?: number;
  };
  slugHistory?: { slug: string; createdAt: string }[];
}

export interface AdminEventRegistration {
  id: string;
  fullName: string;
  /**
   * Personal data, shown to staff with `event.registration.read`. NOT behind a
   * password re-check (owner, 2026-11-28): the gate scanner reads this list
   * every five seconds. (This note used to say the endpoint was `@Sensitive()`;
   * it never was.)
   */
  email: string;
  phone: string;
  attendeeCount: number;
  functionName?: string | null;
  /** One entry per pass; `checkedInAt` is that person's admission at the gate. */
  attendees?: { fullName: string; passNumber?: string; checkedInAt?: string | null }[] | null;
  status: 'registered' | 'waitlisted' | 'confirmed' | 'attended' | 'no_show' | 'cancelled';
  isPaid?: boolean;
  paidAmount?: number | null;
  paymentId?: string | null;
  registeredAt: string;
  attendedAt: string | null;
  cancellationReason: string | null;
  /** When the booking last changed — what a scanner's catch-up poll reads (2026-11-27). */
  updatedAt?: string;
}

export interface AdminImpactRecord {
  id: string;
  title: string;
  slug: string;
  description: string;
  coverImage: string | null;
  impactDate: string;
  location: string | null;
  state: string | null;
  statistics: { label: string; value: number; unit?: string }[] | null;
  metricType: string | null;
  metricValue: number | null;
  metricUnit: string | null;
  /** Required before publication whenever a figure is claimed (decision A14). */
  verificationMethod: string | null;
  verifiedBy: string | null;
  status: 'draft' | 'published' | 'archived';
  isPublic: boolean;
  publishedAt: string | null;
  campaignId: string | null;
  programId: string | null;
  eventId: string | null;
  campaignTitle?: string | null;
  programTitle?: string | null;
  eventTitle?: string | null;
  createdAt: string;
  slugHistory?: { slug: string; createdAt: string }[];
}

/** The transition tables, served by the API so the UI cannot drift from it. */
export interface EventTransitions {
  status: Record<string, string[]>;
  lifecycle: Record<string, string[]>;
}

// ---------------------------------------------------------------------------
// Staff administration — users, roles, audit
// ---------------------------------------------------------------------------

/**
 * A staff account.
 *
 * `passwordHash`, `totpSecret` and `backupCodes` are absent because the API
 * selects columns explicitly rather than deleting fields from a row — see
 * `UserResponseDto`. Nothing here needs to strip them again, and nothing here
 * should ever add a field that would carry them.
 */
export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName?: string | null;
  phone?: string | null;
  status: 'invited' | 'active' | 'inactive' | 'suspended';
  /** Whether a second factor is enrolled. The secret itself is never returned. */
  totpEnabled: boolean;
  lastLoginAt?: string | null;
  roles: { key: string; name: string }[];
  createdAt: string;
}

export interface AdminRole {
  key: string;
  name: string;
  description?: string | null;
  isSystem?: boolean;
  permissionCount?: number;
  userCount?: number;
}

export interface AdminRoleDetail extends AdminRole {
  permissions: { key: string; description?: string | null; isSensitive?: boolean }[];
}

/**
 * One audit entry.
 *
 * `oldValues`/`newValues` are already redacted at WRITE time by the API's
 * `redact()` — passwords, tokens, OTP hashes, PAN and card data never reach
 * the column. What survives is safe to show, which is the whole point of an
 * audit log.
 *
 * `actorEmailSnapshot` is the address as it was when the action happened, not
 * a join. A user who is later renamed or removed does not rewrite history.
 */
export interface AdminAuditEntry {
  id: string;
  createdAt: string;
  actorType: string;
  userId?: string | null;
  actorEmailSnapshot?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  severity: string;
  reason?: string | null;
  ipAddress?: string | null;
  requestId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
}

export function listUsers(query: {
  status?: string;
  q?: string;
  page?: string | number;
  limit?: number;
  sort?: string;
}) {
  return adminFetch<Paginated<AdminUser>>('admin/users', {
    query: {
      status: query.status && query.status !== 'all' ? query.status : undefined,
      q: query.q,
      page: query.page,
      limit: query.limit ?? 50,
      sort: query.sort ?? '-createdAt',
    },
  });
}

export function getUser(id: string) {
  return adminFetch<AdminUser>(`admin/users/${id}`);
}

/**
 * The roles that exist — one, since Phase 8.
 *
 * Returns `{ items }` rather than a bare array, like every other list on this
 * API. Typing it as an array compiled fine and produced an empty screen.
 */
export async function listRoles() {
  const response = await adminFetch<{ items: AdminRole[] }>('admin/roles');
  return response.items ?? [];
}

export function getRole(key: string) {
  return adminFetch<AdminRoleDetail>(`admin/roles/${key}`);
}

export function listAuditEntries(query: {
  entityType?: string;
  entityId?: string;
  action?: string;
  page?: string | number;
  limit?: number;
}) {
  return adminFetch<Paginated<AdminAuditEntry>>('admin/audit-logs', {
    query: {
      entityType: query.entityType || undefined,
      entityId: query.entityId || undefined,
      action: query.action || undefined,
      page: query.page,
      limit: query.limit ?? 50,
    },
  });
}

/** The organisation settings. Not to be confused with `/me/settings`. */
export interface AdminSettings {
  organization_name: string;
  registration_details: {
    registrationNumber: string | null;
    pan: string | null;
    section12A: string | null;
    section80G: string | null;
    /** The 80G approval's validity, as assessment years ("2022-23"); 2026-11-23. */
    section80GValidFromAY?: string | null;
    section80GValidUntilAY?: string | null;
    // Phase 13; absent on rows written before it.
    registeredAs?: string | null;
    trustDeedNumber?: string | null;
    registeredOn?: string | null;
    csr1?: string | null;
  };
  donation_minimum_paise: number;
  fcra_enabled: boolean;
  /** Phase 13: what the footer, contact page and structured data show. */
  organization_contact: {
    email: string | null;
    pressEmail: string | null;
    phone: string | null;
    officeHours: string | null;
    address: {
      line1: string | null;
      line2: string | null;
      city: string | null;
      state: string | null;
      postalCode: string | null;
      country: string | null;
    };
  };
  organization_social: { label: string; url: string }[];
  /**
   * One opaque fingerprint per setting, of the values above (2026-11-28). The
   * form sends them back with its save (`expectedFingerprints`), so a save from
   * a page opened before someone else's is refused (`STALE_EDIT`).
   */
  editFingerprints: Record<SettingKey, string>;
}

export function getSettings() {
  return adminFetch<AdminSettings>('admin/settings');
}

// ---------------------------------------------------------------------------
// Page banners (2026-12-05)
// ---------------------------------------------------------------------------

export interface AdminBannerPhoto {
  mediaId: string;
  url: string;
  width: number | null;
  height: number | null;
  altText: string;
}

/** Every banner page with its photos in order; `page.read`. */
export function getPageBanners() {
  return adminFetch<Record<BannerPage, AdminBannerPhoto[]>>('admin/page-banners');
}

// ---------------------------------------------------------------------------
// Success stories
// ---------------------------------------------------------------------------

export interface AdminStorySummary {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  category: string | null;
  location: string | null;
  subjectName: string | null;
  isAnonymised: boolean;
  consentObtained: boolean;
  coverImage: string | null;
  publishedAt: string | null;
  updatedAt: string;
  programTitle: string | null;
  campaignTitle: string | null;
}

/** Why this story cannot be published, computed by the API before it is tried. */
export interface PublishBlocker {
  field: string;
  code: string;
  message: string;
}

export interface AdminStory extends AdminStorySummary {
  excerpt: string | null;
  /** The subject's own words, one sentence, shown on the public page's photograph. */
  pullQuote: string | null;
  content: string | null;
  challenge: string | null;
  intervention: string | null;
  journey: string | null;
  outcome: string | null;
  impact: string | null;
  gallery: string[] | null;
  programId: string | null;
  campaignId: string | null;
  /** Admin-only. The public API never returns this. */
  consentDocumentId: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  publishBlockers: PublishBlocker[];
}

export function listStories(query: {
  status?: string;
  q?: string;
  page?: string | number;
  limit?: number;
  sort?: string;
}) {
  return adminFetch<Paginated<AdminStorySummary>>('admin/stories', {
    query: {
      status: query.status ?? 'all',
      q: query.q,
      page: query.page,
      limit: query.limit ?? 25,
      sort: query.sort ?? '-createdAt',
    },
  });
}

export function getStory(id: string) {
  return adminFetch<AdminStory>(`admin/stories/${id}`);
}

// ---------------------------------------------------------------------------
// Blog (Phase 10.7)
// ---------------------------------------------------------------------------

export interface AdminBlogSummary {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published' | 'archived';
  excerpt: string | null;
  categoryId: string | null;
  categoryName: string | null;
  /** A display name. The API never sends the author's id or email. */
  authorName: string | null;
  featuredImageUrl: string | null;
  featuredImageAlt: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

export interface AdminBlogPost extends AdminBlogSummary {
  content: string | null;
  featuredMediaId: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  createdAt: string;
  tags: { name: string; slug: string }[];
  /** Why this post cannot be published yet, computed by the API. */
  publishBlockers: PublishBlocker[];
}

export function listBlogPosts(query: {
  status?: string;
  q?: string;
  categoryId?: string;
  page?: string | number;
  limit?: number;
  sort?: string;
}) {
  return adminFetch<Paginated<AdminBlogSummary>>('admin/blog', {
    query: {
      status: query.status ?? 'all',
      q: query.q,
      categoryId: query.categoryId,
      page: query.page,
      limit: query.limit ?? 25,
      sort: query.sort ?? '-createdAt',
    },
  });
}

export function getBlogPost(id: string) {
  return adminFetch<AdminBlogPost>(`admin/blog/${id}`);
}

// ---------------------------------------------------------------------------
// Pages — the section composer (Phase 10.9)
// ---------------------------------------------------------------------------

/** One approved section, as stored. `props` are per-type and deliberately thin. */
export interface PageSectionValue {
  type: string;
  props: Record<string, unknown>;
}

export interface AdminPageSummary {
  id: string;
  slug: string;
  title: string;
  status: 'draft' | 'published' | 'archived';
  sectionCount: number;
  version: number;
  publishedAt: string | null;
  scheduledAt: string | null;
  updatedAt: string;
}

export interface AdminPage extends Omit<AdminPageSummary, 'sectionCount'> {
  sections: PageSectionValue[];
  metaTitle: string | null;
  metaDescription: string | null;
  createdAt: string;
  /** Whether this composition is being served right now. */
  isLive: boolean;
  revisions: { version: number; note: string | null; createdAt: string }[];
}

export function listPages(query: {
  status?: string;
  page?: string | number;
  limit?: number;
  sort?: string;
}) {
  return adminFetch<Paginated<AdminPageSummary>>('admin/pages', {
    query: {
      status: query.status ?? 'all',
      page: query.page,
      limit: query.limit ?? 25,
      sort: query.sort ?? '-createdAt',
    },
  });
}

export function getPage(id: string) {
  return adminFetch<AdminPage>(`admin/pages/${id}`);
}

// ---------------------------------------------------------------------------
// Media library
// ---------------------------------------------------------------------------

export interface AdminMedia {
  id: string;
  storageKey: string;
  /** Present only for PUBLIC media. Null for private, enforced by the database. */
  url: string | null;
  /** Present only for PRIVATE media. Expires — never store or share it. */
  signedUrl?: string | null;
  altText: string;
  caption: string | null;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  visibility: 'public' | 'private';
  createdAt: string;
  updatedAt: string;
}

/** The record a use of an image belongs to, as the API names it (`media-usage.ts`). */
export type AdminMediaUsageEntity =
  | 'campaign'
  | 'program'
  | 'product'
  | 'blog'
  | 'event'
  | 'story'
  | 'team_member'
  | 'impact_update'
  /** An interior page's photo banner (2026-12-05); `entityId` is the banner row. */
  | 'page_banner';

/**
 * One use of a library image: one record, one place in it (2026-11-28). Drafts
 * and archived records count; a deleted campaign or programme does not.
 */
export interface AdminMediaUsage {
  /** The place, such as 'campaign cover' or 'blog article image'. */
  kind: string;
  entityType: AdminMediaUsageEntity;
  entityId: string;
  /** The record's title (a team member's name, a product's name). */
  title: string;
  /** The record's own status: 'draft', 'archived', 'inactive' still count. */
  status: string;
  /** False only for a staff-only (private) campaign gallery item. */
  public: boolean;
  /** A ready sentence: 'The cover of campaign “X”', '… (staff only)'. */
  description: string;
  /** An impact update only, which has no admin page: the record it belongs to. */
  parentType?: 'campaign' | 'program' | 'event';
  parentId?: string;
}

export interface AdminMediaDetail extends AdminMedia {
  /** The older summary, `{ kind, count }` per place. The page reads `usages`. */
  references: { kind: string; count: number }[];
  /**
   * Every use, one per record and place. Non-empty means deletion is refused;
   * any `public` use means making the image private is refused.
   */
  usages: AdminMediaUsage[];
}

export function listMedia(query: {
  visibility?: string;
  q?: string;
  page?: string | number;
  limit?: number;
}) {
  return adminFetch<Paginated<AdminMedia>>('admin/media', {
    query: {
      visibility: query.visibility ?? 'all',
      q: query.q,
      page: query.page,
      limit: query.limit ?? 24,
    },
  });
}

export function getMedia(id: string) {
  return adminFetch<AdminMediaDetail>(`admin/media/${id}`);
}

/**
 * Forward a multipart upload to the API.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE BROWSER NEVER TALKS TO R2, AND NEVER SEES A CREDENTIAL.
 *
 * The file goes browser → this server action → the API → R2. A presigned
 * direct-to-bucket upload would be fewer hops and would put the validation on
 * the wrong side of the trust boundary: the magic-byte check, the size limit
 * and the storage key would all become things the client could skip.
 *
 * `adminFetch` is not reused because it sets a JSON content type and
 * serialises the body. `fetch` must be left to set the multipart boundary
 * itself — supplying `Content-Type` by hand here produces a request the API
 * cannot parse.
 * ══════════════════════════════════════════════════════════════════════════
 */
export async function adminUpload<T>(path: string, form: FormData): Promise<T> {
  const token = await getAccessToken();
  if (!token) throw new AdminApiError(401, 'UNAUTHENTICATED', 'Your session has expired.');

  const response = await fetch(
    new URL(`${API_PREFIX}/${path.replace(/^\//, '')}`, `${API_BASE.replace(/\/+$/, '')}/`),
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
      cache: 'no-store',
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    data?: T;
    error?: { code?: string; message?: string; details?: { field?: string; message?: string }[] };
  };

  if (!response.ok || payload.success === false) {
    throw new AdminApiError(
      response.status,
      payload.error?.code ?? 'INTERNAL_ERROR',
      payload.error?.message ?? 'The upload failed.',
      payload.error?.details,
    );
  }

  return payload.data as T;
}

// ---------------------------------------------------------------------------
// Documents (Phase 10.10)
// ---------------------------------------------------------------------------

export interface AdminDocument {
  id: string;
  title: string;
  description: string | null;
  documentType: string;
  visibility: 'public' | 'private' | 'admin_only';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  financialYear: string | null;
  relatedType: string | null;
  relatedId: string | null;
  publishedAt: string | null;
  downloadCount: number;
  uploadedBy: string | null;
  createdAt: string;
  updatedAt: string;
  /** Present only for public documents; the database enforces that too. */
  fileUrl: string | null;
}

export function listDocuments(query: {
  page?: string | number;
  pageSize?: number;
  visibility?: string;
  documentType?: string;
  financialYear?: string;
  search?: string;
}) {
  return adminFetch<Paginated<AdminDocument>>('admin/documents', {
    query: {
      page: query.page,
      pageSize: query.pageSize ?? 20,
      visibility: query.visibility,
      documentType: query.documentType,
      financialYear: query.financialYear,
      search: query.search,
    },
  });
}

export function getDocument(id: string) {
  return adminFetch<AdminDocument>(`admin/documents/${id}`);
}

/**
 * Ask the API for a link to a document's bytes.
 *
 * A POST, because issuing one has effects: it mints a credential, counts a
 * download and writes an audit row. The URL it returns is short-lived for
 * anything private, so it is fetched at the moment somebody clicks rather than
 * embedded in the page when it renders — a five-minute signature baked into
 * server-rendered HTML is expired before a slow reader reaches it.
 */
export function requestDocumentLink(id: string) {
  return adminFetch<{
    url: string;
    fileName: string;
    mimeType: string;
    expiresInSeconds: number | null;
  }>(`admin/documents/${id}/download`, { method: 'POST' });
}

// ---------------------------------------------------------------------------
// Notifications (Phase 10.11)
// ---------------------------------------------------------------------------

export interface AdminNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface AdminSendLogEntry {
  id: string;
  type: string;
  title: string;
  message: string;
  channel: string;
  status: 'pending' | 'sent' | 'failed' | 'read';
  recipientType: string;
  recipientId: string | null;
  templateId: string | null;
  templateVersion: number | null;
  retryCount: number;
  sentAt: string | null;
  error: string | null;
  providerMessageId: string | null;
  createdAt: string;
}

export interface AdminTemplateSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  channel: string;
  subject: string;
  isActive: boolean;
  version: number;
  updatedAt: string;
}

export interface AdminTemplate extends AdminTemplateSummary {
  bodyHtml: string;
  bodyText: string;
  expectedVariables: Record<string, string>;
  revisions: { version: number; note: string | null; createdAt: string }[];
}

export function listNotifications(query: { page?: string | number; unreadOnly?: boolean }) {
  return adminFetch<Paginated<AdminNotification>>('admin/notifications', {
    query: { page: query.page, unreadOnly: query.unreadOnly ? 'true' : undefined },
  });
}

export function unreadNotificationCount() {
  return adminFetch<{ unread: number }>('admin/notifications/unread-count');
}

export function sendLog(query: {
  page?: string | number;
  status?: string;
  channel?: string;
  type?: string;
  limit?: number;
}) {
  return adminFetch<Paginated<AdminSendLogEntry>>('admin/notifications/log', { query });
}

export function sendFailureCount() {
  return adminFetch<{ failed: number }>('admin/notifications/failures');
}

export function listNotificationTemplates() {
  return adminFetch<{ items: AdminTemplateSummary[] }>('admin/notification-templates');
}

export function getNotificationTemplate(id: string) {
  return adminFetch<AdminTemplate>(`admin/notification-templates/${id}`);
}

export function previewNotificationTemplate(
  id: string,
  body: { subject: string; bodyHtml: string; bodyText: string },
) {
  return adminFetch<{
    subject: string;
    html: string;
    text: string;
    missing: string[];
  }>(`admin/notification-templates/${id}/preview`, { method: 'POST', body });
}

// ---------------------------------------------------------------------------
// Reports (Phase 10.12)
// ---------------------------------------------------------------------------

export interface ReportRangeQuery {
  from: string;
  to: string;
}

export interface DonationReport {
  range: ReportRangeQuery;
  totals: { donations: number; capturedPaise: number; distinctDonors: number };
  byStatus: { status: string; count: number; amountPaise: number }[];
  byCampaign: { campaignId: string | null; title: string; count: number; capturedPaise: number }[];
  byDay: { day: string; count: number; capturedPaise: number }[];
}

export interface CampaignReport {
  range: ReportRangeQuery;
  items: {
    id: string;
    title: string;
    status: string;
    goalPaise: number;
    lifetimePaise: number;
    inRangePaise: number;
    inRangeDonations: number;
    inRangeDonors: number;
  }[];
}

export interface ReconciliationReport {
  range: ReportRangeQuery;
  summary: {
    pending: number;
    pendingPaise: number;
    stuckOverAnHour: number;
    failed: number;
    capturedWithoutReceipt: number;
  };
  oldestUnresolved: {
    id: string;
    reference: string;
    status: string;
    amountPaise: number;
    provider: string | null;
    donationDate: string;
  }[];
}

export interface TaxReadinessReport {
  financialYear: string;
  range: ReportRangeQuery;
  filingDeadline: string;
  eligible: number;
  eligiblePaise: number;
  ready: number;
  readyPaise: number;
  missing: number;
  missingPaise: number;
  donorsMissingTaxId: number;
}

export function donationReport(range: ReportRangeQuery) {
  return adminFetch<DonationReport>('admin/reports/donations', {
    query: { from: range.from, to: range.to },
  });
}

export function campaignReport(range: ReportRangeQuery) {
  return adminFetch<CampaignReport>('admin/reports/campaigns', {
    query: { from: range.from, to: range.to },
  });
}

export function reconciliationReport(range: ReportRangeQuery) {
  return adminFetch<ReconciliationReport>('admin/reports/reconciliation', {
    query: { from: range.from, to: range.to },
  });
}

/**
 * Payment exceptions (Phase 11): what needs a human. Read-only — the API has
 * no write route for it, and nothing here can mark a donation successful.
 */
export interface PaymentExceptions {
  generatedAt: string;
  thresholds: {
    unfinishedWebhookMinutes: number;
    stuckDonationMinutes: number;
    reconcileAfterMinutes: number;
    expireAfterHours: number;
  };
  summary: {
    failedWebhooks: number;
    needsReview: number;
    unfinishedWebhooks: number;
    stuckDonations: number;
    overdueDonations: number;
    cancelledLast7Days: number;
    /** Paid event orders that could not be booked (2026-11-27). */
    eventPaymentsToRefund: number;
  };
  webhooks: {
    id: string;
    providerEventId: string;
    eventType: string;
    processingStatus: string;
    error: string | null;
    receivedAt: string;
    processedAt: string | null;
    providerPaymentId: string | null;
    providerOrderId: string | null;
    donationReference: string | null;
    donationStatus: string | null;
  }[];
  stuckDonations: {
    id: string;
    reference: string;
    status: string;
    amount: number;
    campaignTitle: string | null;
    providerOrderId: string | null;
    createdAt: string;
    overdue: boolean;
  }[];
  /**
   * A guest paid for an event and the booking could not be made (full,
   * closed, past the deadline) or the payment did not match: refund by
   * payment id in the Razorpay dashboard (owner, 2026-11-27).
   */
  eventPayments: {
    id: string;
    eventTitle: string | null;
    amount: number;
    providerOrderId: string;
    providerPaymentId: string | null;
    reason: string | null;
    flaggedAt: string;
  }[];
}

export function paymentExceptions() {
  return adminFetch<PaymentExceptions>('admin/payments/exceptions');
}

export function taxReadinessReport(financialYear?: number) {
  return adminFetch<TaxReadinessReport>('admin/reports/tax-readiness', {
    query: financialYear ? { financialYear } : {},
  });
}

// ---------------------------------------------------------------------------
// Phase 13: dashboard, contact messages, newsletter, general FAQs, campaign
// gallery and progress updates.
// ---------------------------------------------------------------------------

/** Each section is present only when the signed-in staff member may read it. */
export interface AdminDashboard {
  generatedAt: string;
  campaigns?: {
    /** Active, before its end date, and not stopped at its goal. */
    open: number;
    pastDeadline: number;
    /** Active and before its end date, but set to stop at its goal and past it (2026-12-01). */
    stoppedAtGoal?: number;
    paused: number;
    draft: number;
    completed: number;
  };
  programs?: { published: number; draft: number };
  donations?: {
    thisMonth: { count: number; amountPaise: number };
    pending: number;
    recent: {
      id: string;
      amountPaise: number;
      completedAt: string | null;
      campaignTitle: string | null;
      donorName: string | null;
    }[];
  };
  payments?: {
    failedWebhooks: number;
    needsReview: number;
    unfinishedWebhooks: number;
    stuckDonations: number;
    overdueDonations: number;
    cancelledLast7Days: number;
  };
  donors?: { total: number; withDonations: number };
  events?: { upcoming: number };
  messages?: { new: number };
  newsletter?: { subscribed: number };
  notifications?: { failedLast7Days: number };
  activity?: {
    id: string;
    action: string;
    entityType: string;
    severity: string;
    createdAt: string;
    actor: string | null;
  }[];
}

export function getDashboard() {
  return adminFetch<AdminDashboard>('admin/dashboard');
}

export type ContactStatus = 'new' | 'handled' | 'archived';

export interface AdminContactSummary {
  id: string;
  name: string;
  email: string;
  subject: string;
  preview: string;
  status: ContactStatus;
  createdAt: string;
  handledAt: string | null;
}

export interface AdminContactMessage {
  id: string;
  name: string;
  email: string;
  /** Ten bare digits; null on messages sent before the form asked for it (2026-12-01). */
  phone: string | null;
  subject: string;
  message: string;
  status: ContactStatus;
  handledBy: string | null;
  handledAt: string | null;
  createdAt: string;
}

export function listContactMessages(query: {
  status?: string;
  page?: string | number;
  limit?: number;
}) {
  return adminFetch<
    Paginated<AdminContactSummary> & { counts: Partial<Record<ContactStatus, number>> }
  >('admin/contact-messages', { query });
}

export function getContactMessage(id: string) {
  return adminFetch<AdminContactMessage>(`admin/contact-messages/${id}`);
}

export type NewsletterStatus = 'pending' | 'subscribed' | 'unsubscribed';

export interface AdminNewsletterSubscriber {
  id: string;
  email: string;
  status: NewsletterStatus;
  createdAt: string;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
}

export function listNewsletterSubscribers(query: {
  status?: string;
  page?: string | number;
  limit?: number;
}) {
  return adminFetch<
    Paginated<AdminNewsletterSubscriber> & { counts: Partial<Record<NewsletterStatus, number>> }
  >('admin/newsletter/subscribers', { query });
}

export interface AdminGeneralFaq {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  displayOrder: number;
  isPublished: boolean;
  updatedAt: string;
}

export function listGeneralFaqs() {
  return adminFetch<AdminGeneralFaq[]>('admin/faqs');
}

export interface AdminGalleryItem {
  id: string;
  displayOrder: number;
  visibility: 'public' | 'private';
  mediaId: string;
  storageKey: string;
  url: string | null;
  altText: string;
  caption: string | null;
}

export function listCampaignGallery(campaignId: string) {
  return adminFetch<{ items: AdminGalleryItem[] }>(`admin/campaigns/${campaignId}/gallery`);
}

export interface AdminCampaignUpdate {
  id: string;
  title: string;
  description: string;
  impactDate: string;
  status: 'draft' | 'published' | 'archived';
  metricValue: number | null;
  metricUnit: string | null;
  verificationMethod: string | null;
  publishedAt: string | null;
}

export function listCampaignUpdates(campaignId: string) {
  return adminFetch<{ items: AdminCampaignUpdate[] }>(`admin/campaigns/${campaignId}/updates`);
}
