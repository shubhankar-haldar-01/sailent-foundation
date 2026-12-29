'use server';

import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomBytes } from 'node:crypto';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';

import { API_ERROR_CODE } from '@sailent/types';
import { SOCIAL_NETWORKS } from '@sailent/validation';

import {
  AdminApiError,
  type AdminMedia,
  type AdminTeamMember,
  adminFetch,
  adminUpload,
  previewNotificationTemplate,
  requestDocumentLink,
  staffHolds,
} from './api';
import {
  formFingerprint,
  formSettingsFingerprints,
  isFingerprint,
  OUT_OF_DATE_MESSAGE,
  settingsFingerprintMap,
  type SettingKey,
  type SettingsFingerprints,
} from './edit-fingerprint';
import {
  checkProductRow,
  nothingAddedMessage,
  rupeesToPaise as rowPricePaise,
} from './product-batch';
import { isStaffDepartment, RESPONSIBILITIES_MAX, ROLE_MAX } from '@/lib/team/roles';
import { BANNER_PAGE_INFO, isBannerPage, MAX_BANNER_PHOTOS } from '@/lib/page-banners';
import { MAX_VIDEO_BYTES, VIDEO_EXTENSIONS, VIDEO_TYPES } from './upload-specs';

/**
 * Server actions for program and campaign administration.
 *
 * Every one of these calls the API and then REVALIDATES the public cache.
 * Publishing a campaign that stays invisible for five minutes because a cached
 * page is still being served looks like a broken publish button, and the
 * operator's next move is to press it again.
 *
 * Nothing here decides whether an action is allowed — the API does, on every
 * call. These functions exist to carry the request and refresh what the change
 * affected.
 */

export interface ActionState {
  error?: string;
  fieldErrors?: Record<string, string>;
  ok?: boolean;
  /**
   * Where to go once the action succeeded.
   *
   * Returned rather than redirected server-side, so the form can settle and
   * announce its success before navigating — a `redirect()` inside the action
   * throws past the component and the operator sees a page change with no
   * confirmation that anything was saved.
   */
  redirectTo?: string;
  /**
   * The save was refused because what the form was opened with is no longer
   * what is stored: someone else saved since (`STALE_EDIT`), or the page is too
   * old to say (`OUT_OF_DATE_MESSAGE`). Nothing was written, and the form keeps
   * what was typed. `FormStatus` adds the "copy, then reload" line.
   */
  stale?: boolean;
  /**
   * What this save wrote, as the API fingerprinted it, so the next save from
   * the same page is checked against it (`useFingerprintedForm`). Opaque: for
   * Settings it is the JSON of the per-setting map.
   */
  fingerprint?: string;
}

/** Turn an API failure into something a form can render beside the right field. */
function toState(error: unknown): ActionState {
  if (error instanceof AdminApiError) {
    // Saved by someone else since the form was opened: nothing in a field to fix.
    if (error.code === API_ERROR_CODE.STALE_EDIT) return { error: error.message, stale: true };
    const fieldErrors: Record<string, string> = {};
    for (const detail of error.details ?? []) {
      if (detail.field && detail.message) fieldErrors[detail.field] = detail.message;
    }
    return { error: error.message, fieldErrors };
  }
  return { error: 'Something went wrong. Try again.' };
}

/**
 * A save refused before the API is asked: the form carries no fingerprint of
 * what it was opened with, or a garbled one, so it cannot show that it is
 * current. A new object each time, so a repeated refusal is revealed again.
 */
function outOfDate(): ActionState {
  return { error: OUT_OF_DATE_MESSAGE, stale: true };
}

/**
 * A successful save, carrying the fingerprint of what it wrote (from this
 * save's own response, never a re-read). Without a valid one the form keeps
 * the fingerprint it holds, and its next save is refused rather than
 * unchecked.
 */
function savedWith(fingerprint: string | null): ActionState {
  return fingerprint ? { ok: true, fingerprint } : { ok: true };
}

/**
 * Refresh everything a catalogue change can affect.
 *
 * Deliberately broad. The alternative — working out precisely which pages
 * mention a campaign — is a calculation that will be wrong the first time
 * somebody adds a new page that lists campaigns, and the failure mode is stale
 * public content nobody notices.
 */
function revalidateCatalogue(slug?: string) {
  for (const tag of ['programs', 'campaigns', 'impact']) updateTag(tag);
  revalidatePath('/', 'layout');
  if (slug) {
    updateTag(`campaign-${slug}`);
    updateTag(`program-${slug}`);
  }
}

function text(form: FormData, key: string): string | undefined {
  const value = form.get(key);
  if (value === null) return undefined;
  const trimmed = String(value).trim();
  return trimmed === '' || trimmed === 'none' ? undefined : trimmed;
}

/**
 * The campaign form's "Homepage" box: the "featured" pair, and the hero.
 *
 * Unticked sends `false` and clears the order, so un-featuring a campaign
 * leaves no stale position behind to resurface if it is featured again. A
 * blank order is null — featured, after the numbered ones. Anything that is
 * not a whole number is passed through as-is for the API to refuse by name.
 *
 * `isHero` and `heroOrder` (2026-12-03): "Show in the homepage hero" and its
 * slide order. Any number of campaigns may be ticked; the hero shows the
 * first five that are taking donations, after the foundation's own slide.
 */
function featuredFields(form: FormData): {
  isFeatured: boolean;
  featuredOrder: number | null;
  isHero: boolean;
  heroOrder: number | null;
} {
  const isFeatured = form.get('isFeatured') === 'on';
  const raw = text(form, 'featuredOrder');
  const isHero = form.get('isHero') === 'on';
  const heroRaw = text(form, 'heroOrder');
  return {
    isFeatured,
    featuredOrder: isFeatured && raw !== undefined ? Number(raw) : null,
    isHero,
    // Like the featured order: cleared when the tick is taken off.
    heroOrder: isHero && heroRaw !== undefined ? Number(heroRaw) : null,
  };
}

/** Rupees in the form, paise on the wire (decision A2). */
function rupeesToPaise(form: FormData, key: string): number | undefined {
  const raw = text(form, key);
  if (raw === undefined) return undefined;
  const rupees = Number(raw.replace(/,/g, ''));
  if (!Number.isFinite(rupees)) return undefined;
  // Rounded, not truncated, and only at this one boundary. Everything past
  // here is an integer count of paise.
  return Math.round(rupees * 100);
}

function presetAmountsFromForm(form: FormData): number[] | null | undefined {
  const raw = text(form, 'presetAmounts');
  if (raw === undefined) return undefined;
  if (raw === '') return null;
  const parsed = raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
  return parsed.length > 0 ? parsed : null;
}

// ---------------------------------------------------------------------------
// Programs
// ---------------------------------------------------------------------------

export async function createProgram(_prev: ActionState, form: FormData): Promise<ActionState> {
  const title = text(form, 'title');
  const shortDescription = text(form, 'shortDescription');
  const description = text(form, 'description');
  const problem = text(form, 'problem');
  const approach = text(form, 'approach');
  const coverImage = text(form, 'coverImage');

  const fieldErrors: Record<string, string> = {};
  if (!title) fieldErrors.title = 'Title is mandatory.';
  if (!shortDescription) fieldErrors.shortDescription = 'Short description is mandatory.';
  if (!description) fieldErrors.description = 'About this program is mandatory.';
  if (!problem) fieldErrors.problem = 'The challenge is mandatory.';
  if (!approach) fieldErrors.approach = 'Our approach is mandatory.';
  if (!coverImage) fieldErrors.coverImage = 'Upload image is mandatory.';

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, error: 'All fields are mandatory to create a program.' };
  }

  let created: { id: string };
  try {
    created = await adminFetch<{ id: string }>('admin/programs', {
      method: 'POST',
      body: {
        title,
        slug: text(form, 'slug'),
        shortDescription,
        description,
        problem,
        approach,
        beneficiaries: text(form, 'beneficiaries'),
        coverImage,
        displayOrder: text(form, 'displayOrder') ? Number(text(form, 'displayOrder')) : undefined,
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  redirect(`/admin/programs/${created.id}/edit`);
}

export async function updateProgram(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id'));
  const title = text(form, 'title');
  const shortDescription = text(form, 'shortDescription');
  const description = text(form, 'description');
  const problem = text(form, 'problem');
  const approach = text(form, 'approach');
  const coverImage = text(form, 'coverImage');

  const fieldErrors: Record<string, string> = {};
  if (form.has('title') && !title) fieldErrors.title = 'Title is mandatory.';
  if (form.has('shortDescription') && !shortDescription) {
    fieldErrors.shortDescription = 'Short description is mandatory.';
  }
  if (form.has('description') && !description) {
    fieldErrors.description = 'About this program is mandatory.';
  }
  if (form.has('problem') && !problem) fieldErrors.problem = 'The challenge is mandatory.';
  if (form.has('approach') && !approach) fieldErrors.approach = 'Our approach is mandatory.';
  if (form.has('coverImage') && !coverImage) fieldErrors.coverImage = 'Upload image is mandatory.';

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, error: 'Please fill in all mandatory fields.' };
  }

  try {
    await adminFetch(`admin/programs/${id}`, {
      method: 'PATCH',
      body: {
        title,
        slug: text(form, 'slug'),
        shortDescription,
        description,
        problem,
        approach,
        beneficiaries: text(form, 'beneficiaries'),
        coverImage: form.has('coverImage') ? (coverImage ?? null) : undefined,
        displayOrder: text(form, 'displayOrder') ? Number(text(form, 'displayOrder')) : undefined,
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/programs/${id}/edit`);
  return { ok: true };
}

export async function changeProgramStatus(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id'));
  const action = String(form.get('action'));
  try {
    await adminFetch(`admin/programs/${id}/${action}`, {
      method: 'POST',
      body: { reason: text(form, 'reason') },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/programs/${id}/edit`);
  revalidatePath('/admin/programs');
  if (action === 'archive') {
    redirect('/admin/programs');
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Campaigns
// ---------------------------------------------------------------------------

export async function createCampaign(_prev: ActionState, form: FormData): Promise<ActionState> {
  const title = text(form, 'title');
  const programId = text(form, 'programId');

  const fieldErrors: Record<string, string> = {};
  if (!title) fieldErrors.title = 'A title is required.';
  if (!programId) fieldErrors.programId = 'Select a program for this campaign.';

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, error: 'Please fill in all required fields.' };
  }

  let created: { id: string };
  try {
    created = await adminFetch<{ id: string }>('admin/campaigns', {
      method: 'POST',
      body: {
        // No `slug` and no `shortDescription` (owner, 2026-11-29: "remove this
        // from admin side i dont want this"): the API makes the URL from the
        // title, and a campaign's line about itself is its story's first lines.
        title,
        programId,
        coverImage: form.has('coverImage') ? text(form, 'coverImage') : undefined,
        location: text(form, 'location'),
        state: text(form, 'state'),
        fundraisingGoal: rupeesToPaise(form, 'fundraisingGoal'),
        beneficiaryTarget: text(form, 'beneficiaryTarget')
          ? Number(text(form, 'beneficiaryTarget'))
          : undefined,
        description: text(form, 'description'),
        // No `supportProvides`: the box left the form on 2026-11-29 (owner:
        // "remove this section"), and a page opened before that must not
        // write it either.
        videoUrl: text(form, 'videoUrl'),
        galleryMediaIds: form.get('galleryMediaIds')
          ? String(form.get('galleryMediaIds')).split(',').filter(Boolean)
          : undefined,
        beneficiaryContext: text(form, 'beneficiaryContext'),
        fundUtilization: text(form, 'fundUtilization'),
        internalNotes: text(form, 'internalNotes'),
        presetAmounts: presetAmountsFromForm(form),
        startDate: text(form, 'startDate'),
        endDate: text(form, 'endDate'),
        ...featuredFields(form),
      },
    });
  } catch (error) {
    return toState(error);
  }

  const stagedProductsRaw = text(form, 'stagedProductsJson');
  if (stagedProductsRaw) {
    try {
      const parsedProducts = JSON.parse(stagedProductsRaw);
      if (Array.isArray(parsedProducts)) {
        for (const item of parsedProducts) {
          if (item?.productId && typeof item.price === 'number') {
            try {
              await adminFetch(`admin/campaigns/${created.id}/products`, {
                method: 'POST',
                body: {
                  productId: String(item.productId),
                  price: Number(item.price),
                  targetQuantity: Number(item.targetQuantity || 1),
                  isMostNeeded: Boolean(item.isMostNeeded),
                },
              });
            } catch (err) {
              console.error(
                `Failed to attach product ${item.productId} to campaign ${created.id}:`,
                err,
              );
            }
          }
        }
      }
    } catch (err) {
      console.error('Failed to parse stagedProductsJson:', err);
    }
  }

  const stagedFaqsRaw = text(form, 'stagedFaqsJson');
  if (stagedFaqsRaw) {
    try {
      const parsedFaqs = JSON.parse(stagedFaqsRaw);
      if (Array.isArray(parsedFaqs)) {
        for (const item of parsedFaqs) {
          if (item?.question && item?.answer) {
            try {
              await adminFetch(`admin/campaigns/${created.id}/faqs`, {
                method: 'POST',
                body: {
                  question: String(item.question),
                  answer: String(item.answer),
                  isPublished: Boolean(item.isPublished),
                },
              });
            } catch (err) {
              console.error(`Failed to add FAQ to campaign ${created.id}:`, err);
            }
          }
        }
      }
    } catch (err) {
      console.error('Failed to parse stagedFaqsJson:', err);
    }
  }

  revalidateCatalogue();
  redirect(`/admin/campaigns/${created.id}/edit`);
}

/** What a campaign save answers with that the action uses: its fingerprint, and its URL. */
type SavedCampaign = { editFingerprint?: unknown; slug?: unknown };

export async function updateCampaign(_prev: ActionState, form: FormData): Promise<ActionState> {
  // First: what the edit form was opened with (owner, 2026-11-28). Without it
  // the save cannot be checked, so it is not sent.
  const expectedFingerprint = formFingerprint(form);
  if (!expectedFingerprint) return outOfDate();

  const id = String(form.get('id'));
  const title = text(form, 'title');
  const programId = text(form, 'programId');

  const fieldErrors: Record<string, string> = {};
  if (!title) fieldErrors.title = 'A title is required.';
  if (!programId) fieldErrors.programId = 'Select a program for this campaign.';

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, error: 'Please fill in all required fields.' };
  }

  let saved: SavedCampaign | undefined;
  try {
    saved = await adminFetch<SavedCampaign>(`admin/campaigns/${id}`, {
      method: 'PATCH',
      body: {
        // No `slug` and no `shortDescription` (owner, 2026-11-29). The edit
        // fingerprint no longer covers them, so sending them from a page opened
        // before would overwrite stored values unrefused: a rename back, too.
        title,
        programId,
        coverImage: form.has('coverImage') ? (text(form, 'coverImage') ?? null) : undefined,
        description: text(form, 'description'),
        // No `supportProvides` (owner, 2026-11-29: "remove this section"). The
        // edit fingerprint no longer covers it, so sending it from a page
        // opened before would overwrite a stored value unrefused.
        videoUrl: text(form, 'videoUrl'),
        galleryMediaIds: form.has('galleryMediaIds')
          ? String(form.get('galleryMediaIds')).split(',').filter(Boolean)
          : undefined,
        beneficiaryContext: form.has('beneficiaryContext')
          ? text(form, 'beneficiaryContext')
          : undefined,
        location: text(form, 'location'),
        state: text(form, 'state'),
        fundraisingGoal: rupeesToPaise(form, 'fundraisingGoal'),
        beneficiaryTarget: text(form, 'beneficiaryTarget')
          ? Number(text(form, 'beneficiaryTarget'))
          : undefined,
        presetAmounts: presetAmountsFromForm(form),
        startDate: form.has('startDate') ? (text(form, 'startDate') ?? null) : undefined,
        endDate: form.has('endDate') ? (text(form, 'endDate') ?? null) : undefined,
        fundUtilization: form.has('fundUtilization') ? text(form, 'fundUtilization') : undefined,
        internalNotes: form.has('internalNotes') ? text(form, 'internalNotes') : undefined,
        ...featuredFields(form),
        expectedFingerprint,
      },
    });
  } catch (error) {
    return toState(error);
  }

  // Revalidates the `campaigns` tag and the homepage, so a change to what is
  // featured shows on the next visit rather than after the cache expires, and
  // the campaign's own page, by the URL the API answers with: the form has no
  // URL field since 2026-11-29.
  revalidateCatalogue(typeof saved?.slug === 'string' ? saved.slug : undefined);
  revalidatePath(`/admin/campaigns/${id}/edit`);
  const written = saved?.editFingerprint;
  return savedWith(isFingerprint(written) ? written : null);
}

/**
 * Move a campaign through its lifecycle.
 *
 * The button set is built from the transition table the API also enforces, so
 * an operator is only offered moves that will succeed — but the API validates
 * the transition again regardless of which button was pressed.
 */
export async function changeCampaignStatus(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id'));
  const action = String(form.get('action'));
  /*
    The general route (`POST admin/campaigns/:id/status`, used for "Back to
    draft") takes the status to move to; the named routes (publish, pause…)
    already know theirs. It used to be sent without one, so "Back to draft"
    failed with "Required" (fixed 2026-11-28).
  */
  const target = text(form, 'target');
  try {
    await adminFetch(`admin/campaigns/${id}/${action}`, {
      method: 'POST',
      body: {
        ...(action === 'status' ? { status: target } : {}),
        reason: text(form, 'reason'),
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue(text(form, 'slug'));
  revalidatePath(`/admin/campaigns/${id}/edit`);
  revalidatePath('/admin/campaigns');
  return { ok: true };
}

export async function deleteCampaignAction(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id'));
  const slug = text(form, 'slug');
  try {
    await adminFetch(`admin/campaigns/${id}`, { method: 'DELETE' });
  } catch (error) {
    return toState(error);
  }

  if (slug) revalidateCatalogue(slug);
  revalidatePath('/admin/campaigns');
  redirect('/admin/campaigns');
}

// ---------------------------------------------------------------------------
// Campaign sub-resources
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// The product catalogue
//
// A product exists independently of any campaign, so these revalidate the
// catalogue pages as well as the public ones. `revalidateCatalogue` is the
// blunt instrument on purpose — a product edit can surface on any campaign page
// that offers it, and working out precisely which is a calculation that will be
// wrong the first time somebody adds a new page listing campaigns.
// ---------------------------------------------------------------------------

function revalidateProducts(productId?: string) {
  revalidatePath('/admin/products');
  if (productId) revalidatePath(`/admin/products/${productId}`);
}

/**
 * The product image, from the form's picker: the chosen media-library URL, or
 * `null` when it was removed. Sent only when the form has the field, so a form
 * without the picker never clears an image it did not show.
 */
function productImage(form: FormData): { image?: string | null } {
  return form.has('image') ? { image: text(form, 'image') ?? null } : {};
}

export async function createProduct(_prev: ActionState, form: FormData): Promise<ActionState> {
  let created: { id: string };
  try {
    created = await adminFetch<{ id: string }>('admin/products', {
      method: 'POST',
      body: {
        name: text(form, 'name'),
        slug: text(form, 'slug'),
        description: text(form, 'description'),
        // Rupees in the form, paise on the wire. This is the ONLY boundary
        // where money is a decimal (decision A2).
        defaultPrice: rupeesToPaise(form, 'defaultPrice'),
        unit: text(form, 'unit'),
        ...productImage(form),
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateProducts();
  redirect(`/admin/products/${created.id}`);
}

export async function updateProduct(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id'));
  try {
    await adminFetch(`admin/products/${id}`, {
      method: 'PATCH',
      body: {
        name: text(form, 'name'),
        slug: text(form, 'slug'),
        description: text(form, 'description'),
        defaultPrice: rupeesToPaise(form, 'defaultPrice'),
        unit: text(form, 'unit'),
        ...productImage(form),
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateProducts(id);
  revalidateCatalogue();
  return { ok: true };
}

export async function setProductStatus(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id'));
  const status = String(form.get('status'));

  try {
    // Archiving ("Delete" on the product page) has its own route and its own
    // permission, `product.archive`. Since 2026-11-23 (owner) it needs no
    // reason and no re-authentication: the panel's confirmation dialog is the
    // only step before it.
    const path =
      status === 'archived' ? `admin/products/${id}/archive` : `admin/products/${id}/status`;

    await adminFetch(path, {
      method: 'POST',
      body: status === 'archived' ? {} : { status, reason: text(form, 'reason') },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateProducts(id);
  revalidateCatalogue();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Campaign offerings
// ---------------------------------------------------------------------------

/**
 * Offer an EXISTING catalogue product on a campaign.
 *
 * There is no name or description in this payload, and that absence is the
 * design: this action cannot create a product, so it cannot create a duplicate
 * one. An operator who needs something new goes to the catalogue first.
 *
 * An omitted price means "copy the catalogue default at this moment". The two
 * are unrelated numbers from then on.
 */
export async function addCampaignProduct(_prev: ActionState, form: FormData): Promise<ActionState> {
  const campaignId = String(form.get('campaignId'));
  const fieldErrors: Record<string, string> = {};

  const pricePaise = rupeesToPaise(form, 'price');
  if (pricePaise === undefined || pricePaise <= 0) {
    fieldErrors.price = 'Please enter a valid price greater than ₹0.';
  }

  const rawTarget = text(form, 'targetQuantity');
  if (!rawTarget) {
    fieldErrors.targetQuantity = 'Target quantity is required.';
  } else {
    const numTarget = Number(rawTarget);
    if (!Number.isFinite(numTarget) || numTarget <= 0 || !Number.isInteger(numTarget)) {
      fieldErrors.targetQuantity = 'Target quantity must be a positive whole number.';
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, error: 'Please correct the highlighted fields.' };
  }

  try {
    await adminFetch(`admin/campaigns/${campaignId}/products`, {
      method: 'POST',
      body: {
        productId: text(form, 'productId'),
        price: pricePaise,
        targetQuantity: Number(rawTarget),
        isMostNeeded: form.get('isMostNeeded') === 'on' || form.get('isMostNeeded') === 'true',
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/campaigns/${campaignId}/edit`);
  return { ok: true };
}

/**
 * Offer SEVERAL existing catalogue products on a campaign, all or none (owner,
 * 2026-11-28: "add the multiple select in add product in campaign").
 *
 * The form sends one row per ticked product, `items.<n>.productId`, `.price`
 * (rupees), `.targetQuantity` and `.isMostNeeded`, plus `.name` for the
 * messages only. Every row is checked as `addCampaignProduct` checks one; if
 * any fails, nothing is sent and each failure is returned under its row's key
 * (`items.<n>.targetQuantity`). The API's refusals arrive under the same keys
 * (`campaigns/:id/products/batch`), and are named for their product here, so
 * the banner's list says which product each line is about.
 */
export async function addCampaignProducts(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const campaignId = String(form.get('campaignId'));

  const rows: { productId: string; name: string; price: string; targetQuantity: string }[] = [];
  const mostNeeded: boolean[] = [];
  for (let index = 0; form.has(`items.${index}.productId`); index += 1) {
    const field = (name: string) => String(form.get(`items.${index}.${name}`) ?? '');
    rows.push({
      productId: field('productId'),
      name: field('name') || 'this product',
      price: field('price'),
      targetQuantity: field('targetQuantity'),
    });
    mostNeeded.push(field('isMostNeeded') === 'on' || field('isMostNeeded') === 'true');
  }

  if (rows.length === 0) {
    return { ok: false, error: 'Choose at least one product from the catalogue.' };
  }

  const fieldErrors: Record<string, string> = {};
  let refused = 0;
  rows.forEach((row, index) => {
    const problems = checkProductRow(row.name, row.price, row.targetQuantity);
    if (Object.keys(problems).length > 0) refused += 1;
    for (const [key, message] of Object.entries(problems)) {
      fieldErrors[`items.${index}.${key}`] = message;
    }
  });
  if (refused > 0) {
    return { ok: false, fieldErrors, error: nothingAddedMessage(refused) };
  }

  try {
    await adminFetch(`admin/campaigns/${campaignId}/products/batch`, {
      method: 'POST',
      body: {
        items: rows.map((row, index) => ({
          productId: row.productId,
          price: rowPricePaise(row.price),
          targetQuantity: Number(row.targetQuantity.trim()),
          isMostNeeded: mostNeeded[index] ?? false,
        })),
      },
    });
  } catch (error) {
    const state = toState(error);
    // The API names a row by position; the banner should name the product.
    for (const [key, message] of Object.entries(state.fieldErrors ?? {})) {
      const row = rows[Number(/^items\.(\d+)\./.exec(key)?.[1] ?? -1)];
      if (row && !message.includes(`“${row.name}”`)) {
        state.fieldErrors![key] = `“${row.name}”: ${message}`;
      }
    }
    return state;
  }

  revalidateCatalogue();
  revalidatePath(`/admin/campaigns/${campaignId}/edit`);
  return { ok: true };
}

export async function updateCampaignProduct(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const campaignId = String(form.get('campaignId'));
  const productId = String(form.get('productId'));

  const fieldErrors: Record<string, string> = {};

  if (form.has('price')) {
    const pricePaise = rupeesToPaise(form, 'price');
    if (pricePaise === undefined || pricePaise <= 0) {
      fieldErrors.price = 'Please enter a valid price greater than ₹0.';
    }
  }

  if (form.has('targetQuantity')) {
    const rawTarget = text(form, 'targetQuantity');
    if (!rawTarget) {
      fieldErrors.targetQuantity = 'Target quantity is required.';
    } else {
      const numTarget = Number(rawTarget);
      if (!Number.isFinite(numTarget) || numTarget <= 0 || !Number.isInteger(numTarget)) {
        fieldErrors.targetQuantity = 'Target quantity must be a positive whole number.';
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors, error: 'Please correct the highlighted fields.' };
  }

  try {
    await adminFetch(`admin/campaigns/${campaignId}/products/${productId}`, {
      method: 'PATCH',
      body: {
        price: form.has('price') ? rupeesToPaise(form, 'price') : undefined,
        targetQuantity:
          text(form, 'targetQuantity') === undefined
            ? undefined
            : Number(text(form, 'targetQuantity')),
        maxPerDonation: text(form, 'maxPerDonation')
          ? Number(text(form, 'maxPerDonation'))
          : undefined,
        isMostNeeded: form.has('hasIsMostNeeded')
          ? form.get('isMostNeeded') === 'on' || form.get('isMostNeeded') === 'true'
          : form.has('isMostNeeded')
            ? form.get('isMostNeeded') === 'on' || form.get('isMostNeeded') === 'true'
            : undefined,
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/campaigns/${campaignId}/edit`);
  return { ok: true };
}

export async function setProductActive(_prev: ActionState, form: FormData): Promise<ActionState> {
  const campaignId = String(form.get('campaignId'));
  const productId = String(form.get('productId'));
  try {
    await adminFetch(`admin/campaigns/${campaignId}/products/${productId}/active`, {
      method: 'POST',
      body: { isActive: form.get('active') === 'true', reason: text(form, 'reason') },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/campaigns/${campaignId}/edit`);
  return { ok: true };
}

export async function removeCampaignProduct(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const campaignId = String(form.get('campaignId'));
  const productId = String(form.get('productId'));
  try {
    await adminFetch(`admin/campaigns/${campaignId}/products/${productId}`, {
      method: 'DELETE',
      body: { reason: text(form, 'reason') },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/campaigns/${campaignId}/edit`);
  return { ok: true };
}

export async function createFaq(_prev: ActionState, form: FormData): Promise<ActionState> {
  const campaignId = String(form.get('campaignId'));
  try {
    await adminFetch(`admin/campaigns/${campaignId}/faqs`, {
      method: 'POST',
      body: {
        question: text(form, 'question'),
        answer: text(form, 'answer'),
        isPublished: form.get('isPublished') === 'on',
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/campaigns/${campaignId}/edit`);
  return { ok: true };
}

export async function setFaqPublished(_prev: ActionState, form: FormData): Promise<ActionState> {
  const campaignId = String(form.get('campaignId'));
  const faqId = String(form.get('faqId'));
  try {
    await adminFetch(`admin/campaigns/${campaignId}/faqs/${faqId}`, {
      method: 'PATCH',
      body: { isPublished: form.get('isPublished') === 'true' },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/campaigns/${campaignId}/edit`);
  return { ok: true };
}

export async function deleteFaq(_prev: ActionState, form: FormData): Promise<ActionState> {
  const campaignId = String(form.get('campaignId'));
  const faqId = String(form.get('faqId'));
  try {
    await adminFetch(`admin/campaigns/${campaignId}/faqs/${faqId}`, { method: 'DELETE' });
  } catch (error) {
    return toState(error);
  }

  revalidateCatalogue();
  revalidatePath(`/admin/campaigns/${campaignId}/edit`);
  return { ok: true };
}

/**
 * Correct a donor record.
 *
 * The reason is mandatory at the API and is not defaulted here — a server
 * action that invented "Corrected via admin" would defeat the field's purpose,
 * which is that somebody wrote down why at the time.
 *
 * Only the correctable fields are read from the form. The API rejects
 * server-controlled ones outright, but this is the first place that decides
 * what a field name means, and a form post is attacker-controlled.
 *
 * The save carries the fingerprint the form was opened with, so a correction
 * made over a newer change (a colleague's, another tab's, or the donor's own)
 * is refused instead of putting the older values back (owner, 2026-11-28).
 *
 * THE RESPONSE IS NEVER RETURNED. It is the donor record with the decrypted
 * PAN, and an action's result is sent to the browser. Only its fingerprint
 * is read from it.
 */
export async function correctDonor(_prev: ActionState, form: FormData): Promise<ActionState> {
  // First: what the form was opened with. Without it the save cannot be checked.
  const expectedFingerprint = formFingerprint(form);
  if (!expectedFingerprint) return outOfDate();

  const donorId = String(form.get('donorId'));
  const rawTaxId = text(form, 'taxIdNumber');
  const taxIdNumber = rawTaxId ? rawTaxId.toUpperCase() : undefined;

  if (taxIdNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(taxIdNumber)) {
    return {
      ok: false,
      error: 'PAN must be 5 letters followed by 4 numbers and 1 letter (e.g. ABCDE1234F).',
    };
  }

  // Typed as the one field read from it: nothing else of the record may leave this function.
  let saved: { editFingerprint?: unknown } | undefined;
  try {
    saved = await adminFetch<{ editFingerprint?: unknown }>(`admin/donors/${donorId}`, {
      method: 'PATCH',
      body: {
        firstName: text(form, 'firstName'),
        lastName: text(form, 'lastName'),
        email: text(form, 'email'),
        addressLine1: text(form, 'addressLine1'),
        addressLine2: text(form, 'addressLine2'),
        city: text(form, 'city'),
        state: text(form, 'state'),
        postalCode: text(form, 'postalCode'),
        taxIdType: taxIdNumber ? (text(form, 'taxIdType') ?? 'pan') : undefined,
        taxIdNumber,
        internalNotes: text(form, 'internalNotes'),
        reason: text(form, 'reason'),
        expectedFingerprint,
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidatePath(`/admin/donors/${donorId}`);
  revalidatePath('/admin/donors');
  const written = saved?.editFingerprint;
  return savedWith(isFingerprint(written) ? written : null);
}

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------

/**
 * Social links arrive as two parallel textareas — one label per line, one URL
 * per line — rather than as a repeating field set.
 *
 * A dynamic row editor is a client component with add/remove state, and this is
 * a list of at most a handful of entries that an editor touches twice a year.
 * Lines that are blank on either side are DROPPED rather than sent as half a
 * link, so an uneven paste cannot produce a link with no address.
 */
function socialLinks(form: FormData): { label: string; url: string }[] | undefined {
  const labels = String(form.get('socialLabels') ?? '').split(/\r?\n/);
  const urls = String(form.get('socialUrls') ?? '').split(/\r?\n/);
  if (labels.every((line) => !line.trim()) && urls.every((line) => !line.trim())) return undefined;

  const pairs: { label: string; url: string }[] = [];
  for (let index = 0; index < Math.max(labels.length, urls.length); index += 1) {
    const label = (labels[index] ?? '').trim();
    const url = (urls[index] ?? '').trim();
    if (label && url) pairs.push({ label, url });
  }
  return pairs;
}

function revalidateTeam(slug?: string) {
  updateTag('team');
  if (slug) updateTag(`team-${slug}`);
  revalidatePath('/team');
  revalidatePath('/admin/team');
}

function validateTeamMemberFormData(form: FormData): Record<string, string> | null {
  const errors: Record<string, string> = {};

  const name = text(form, 'name');
  if (!name || name.trim().length < 2) {
    errors.name = 'Full Name is mandatory (minimum 2 characters).';
  }

  const email = text(form, 'emailPublic') || text(form, 'email');
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.emailPublic = 'A valid email address is mandatory.';
  }

  const phone = text(form, 'contactNumber');
  const cleanPhone = (phone || '').replace(/[\s\-()+]/g, '');
  if (!cleanPhone || cleanPhone.length < 10 || !/^\d+$/.test(cleanPhone)) {
    errors.contactNumber = 'A valid contact number is mandatory (at least 10 digits).';
  }

  const aadhar = text(form, 'aadharNumber');
  const cleanAadhar = (aadhar || '').replace(/[\s-]/g, '');
  if (!cleanAadhar || !/^\d{12}$/.test(cleanAadhar)) {
    errors.aadharNumber = 'A valid 12-digit Adhar number is mandatory.';
  }

  const address = text(form, 'address');
  if (!address || address.trim().length < 10) {
    errors.address = 'Address is mandatory (minimum 10 characters).';
  }

  /*
    STAFF ARE "Team"; TRUSTEES TYPE A DESIGNATION (owner, 2026-11-22: every
    staff member has the same role, and /team shows only their names, with no
    filters). Department and responsibilities are optional records, saved as
    entered — the form used to have no department field and overwrote it with
    "Team" on every save, and wrote a generated bio when none was given.
  */
  const memberType = text(form, 'memberType') === 'trustee' ? 'trustee' : 'staff';
  if (memberType === 'trustee') {
    const designation = text(form, 'designation')?.trim() ?? '';
    if (!designation) errors.designation = 'Designation is mandatory for trustees.';
    else if (designation.length > ROLE_MAX) {
      errors.designation = `Designation must be at most ${ROLE_MAX} characters.`;
    }
  }

  const department = text(form, 'department');
  if (memberType === 'staff' && department && !isStaffDepartment(department)) {
    errors.department = 'Choose one of the departments in the list.';
  }

  const bio = text(form, 'bio')?.trim() ?? '';
  if (bio.length > RESPONSIBILITIES_MAX) {
    errors.bio = `Responsibilities must be at most ${RESPONSIBILITIES_MAX} characters.`;
  }

  const photoUrl = text(form, 'photoUrl');
  if (!photoUrl || photoUrl.trim().length === 0) {
    errors.photoUrl = 'A photograph is mandatory. Please upload an image or provide an image URL.';
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

export async function createTeamMember(_prev: ActionState, form: FormData): Promise<ActionState> {
  const validationErrors = validateTeamMemberFormData(form);
  if (validationErrors) {
    return {
      ok: false,
      error: 'Please complete all mandatory fields with valid information.',
      fieldErrors: validationErrors,
    };
  }

  let created: { id: string };
  try {
    const memberType = text(form, 'memberType') === 'trustee' ? 'trustee' : 'staff';
    const name = text(form, 'name') || '';

    created = await adminFetch<{ id: string }>('admin/team', {
      method: 'POST',
      body: {
        name,
        slug: text(form, 'slug'),
        designation: memberType === 'staff' ? 'Team' : text(form, 'designation')?.trim(),
        department: memberType === 'trustee' ? 'Trustees' : (text(form, 'department') ?? null),
        memberType,
        contactNumber: text(form, 'contactNumber'),
        aadharNumber: text(form, 'aadharNumber'),
        address: text(form, 'address'),
        bio: text(form, 'bio')?.trim() || null,
        experience: text(form, 'experience'),
        photoUrl: text(form, 'photoUrl'),
        emailPublic: text(form, 'emailPublic') || text(form, 'email'),
        socialLinks: socialLinks(form),
        displayOrder: text(form, 'displayOrder') ? Number(text(form, 'displayOrder')) : undefined,
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateTeam();
  redirect(`/admin/team/${created.id}/edit?created=1`);
}

export async function updateTeamMember(_prev: ActionState, form: FormData): Promise<ActionState> {
  const validationErrors = validateTeamMemberFormData(form);
  if (validationErrors) {
    return {
      ok: false,
      error: 'Please complete all mandatory fields with valid information.',
      fieldErrors: validationErrors,
    };
  }

  const id = String(form.get('id'));
  try {
    const memberType = text(form, 'memberType') === 'trustee' ? 'trustee' : 'staff';
    // Validated above. Staff are "Team"; an emptied responsibilities field
    // clears the stored text rather than inventing a sentence.
    const designation = memberType === 'staff' ? 'Team' : text(form, 'designation')?.trim();
    const bio = text(form, 'bio')?.trim() || null;
    const department = memberType === 'trustee' ? 'Trustees' : (text(form, 'department') ?? null);

    await adminFetch(`admin/team/${id}`, {
      method: 'PATCH',
      body: {
        name: text(form, 'name'),
        slug: text(form, 'slug'),
        designation,
        // `?? null` rather than `undefined`: an emptied field must CLEAR the
        // value, and `undefined` would leave the old one in place — which on a
        // department or a public email address is the wrong way to fail.
        department,
        memberType,
        contactNumber: text(form, 'contactNumber') ?? null,
        aadharNumber: text(form, 'aadharNumber') ?? null,
        address: text(form, 'address') ?? null,
        bio,
        experience: text(form, 'experience') ?? null,
        photoUrl: text(form, 'photoUrl') ?? null,
        emailPublic: text(form, 'emailPublic') || text(form, 'email') || null,
        socialLinks: socialLinks(form) ?? null,
        displayOrder: text(form, 'displayOrder') ? Number(text(form, 'displayOrder')) : undefined,
      },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateTeam(text(form, 'slug'));
  revalidatePath(`/admin/team/${id}/edit`);
  return { ok: true };
}

export async function changeTeamStatus(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id'));
  const targetStatus = String(form.get('action'));
  try {
    if (targetStatus === 'published') {
      const member = await adminFetch<AdminTeamMember>(`admin/team/${id}`);
      const patchBody: Record<string, string> = {};
      if (!member.bio?.trim()) {
        patchBody.bio = `${member.name || 'Team member'} is a dedicated team member at Sailent Foundation.`;
      }
      if (!member.designation?.trim()) {
        patchBody.designation = member.memberType === 'trustee' ? 'Trustee' : 'Team';
      }
      if (Object.keys(patchBody).length > 0) {
        await adminFetch(`admin/team/${id}`, {
          method: 'PATCH',
          body: patchBody,
        });
      }
    }

    await adminFetch(`admin/team/${id}/status`, {
      method: 'PATCH',
      // `action` carries the TARGET STATUS, which is what `StatusActions` puts
      // in the field it calls `endpoint`. The catalogue routes take a segment;
      // these take a body. One component, two shapes, translated here.
      body: { status: targetStatus, reason: text(form, 'reason') },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateTeam(text(form, 'slug'));
  revalidatePath(`/admin/team/${id}/edit`);
  return { ok: true };
}

export async function deleteTeamMember(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id'));
  const slug = text(form, 'slug');
  try {
    await adminFetch(`admin/team/${id}`, {
      method: 'DELETE',
    });
  } catch (error) {
    return toState(error);
  }

  revalidateTeam(slug);
  redirect('/admin/team');
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

function revalidateEvents(slug?: string) {
  updateTag('events');
  if (slug) updateTag(`event-${slug}`);
  revalidatePath('/events');
  revalidatePath('/admin/events');
}

/**
 * A `datetime-local` value, turned into an instant.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * THE BROWSER SENDS NO TIMEZONE, and that is the whole problem.
 *
 * `datetime-local` produces `2026-11-04T09:30` — a wall-clock time with no
 * offset. Passing it to `new Date()` interprets it in the SERVER's zone, which
 * on Render is UTC, and an event an organiser typed as half past nine in the
 * morning becomes three in the afternoon on the public page.
 *
 * So the offset is appended explicitly. `+05:30` is India Standard Time, which
 * has no daylight saving and one offset for the whole country — the assumption
 * is safe here in a way it would not be for a platform operating elsewhere,
 * and it matches the `Asia/Kolkata` default on `events.timezone`.
 * ══════════════════════════════════════════════════════════════════════════
 */
function localInstant(form: FormData, key: string): string | undefined {
  const raw = text(form, key);
  if (!raw) return undefined;
  // Already carries an offset (a value round-tripped from the API).
  if (/[+-]\d{2}:\d{2}$/.test(raw) || raw.endsWith('Z')) return raw;
  const withSeconds = raw.length === 16 ? `${raw}:00` : raw;
  return `${withSeconds}+05:30`;
}

function eventBody(form: FormData, { partial }: { partial: boolean }) {
  const blank = partial ? null : undefined;
  return {
    title: text(form, 'title'),
    slug: text(form, 'slug'),
    // No summary (owner, 2026-12-06): never sent, so a save leaves a stored one as it was.
    description: text(form, 'description') ?? blank,
    coverImage: text(form, 'coverImage') ?? blank,
    startDate: localInstant(form, 'startDate'),
    endDate: localInstant(form, 'endDate') ?? blank,
    venueName: text(form, 'venueName') ?? blank,
    address: text(form, 'address') ?? blank,
    city: text(form, 'city') ?? blank,
    state: text(form, 'state') ?? blank,
    isOnline: false,
    meetingUrl: blank,
    organizer: text(form, 'organizer') ?? blank,
    registrationDeadline: localInstant(form, 'registrationDeadline') ?? blank,
    // An empty capacity field means UNCAPPED, which is `null` — not zero, which
    // would be an event nobody may join.
    capacity: text(form, 'capacity') ? Number(text(form, 'capacity')) : blank,
    isPaid: form.get('isPaid') === 'true',
    feeAmount:
      form.get('isPaid') === 'true' && text(form, 'feeAmount')
        ? Math.round(Number(text(form, 'feeAmount')) * 100)
        : null,
    functions: text(form, 'functions')
      ? text(form, 'functions')!
          .split(',')
          .map((f) => f.trim())
          .filter(Boolean)
      : blank,
    // No `programId`: the event form has no programme field (owner, 2026-11-27).
    // Leaving the key out keeps whatever an event already holds, because the API
    // writes only the fields it is sent; `null` here would clear it on every save.
    campaignId: text(form, 'campaignId') ?? blank,
  };
}

export async function createEvent(_prev: ActionState, form: FormData): Promise<ActionState> {
  let created: { id: string };
  try {
    created = await adminFetch<{ id: string }>('admin/events', {
      method: 'POST',
      body: eventBody(form, { partial: false }),
    });
  } catch (error) {
    return toState(error);
  }

  revalidateEvents();
  redirect(`/admin/events/${created.id}/edit`);
}

export async function updateEvent(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id'));
  try {
    await adminFetch(`admin/events/${id}`, {
      method: 'PATCH',
      body: eventBody(form, { partial: true }),
    });
  } catch (error) {
    return toState(error);
  }

  revalidateEvents(text(form, 'slug'));
  revalidatePath(`/admin/events/${id}/edit`);
  return { ok: true };
}

export async function changeEventStatus(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id'));
  const rawAction = String(form.get('action'));
  const status = rawAction === 'archive' ? 'archived' : rawAction;
  try {
    await adminFetch(`admin/events/${id}/status`, {
      method: 'PATCH',
      body: { status, reason: text(form, 'reason') },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateEvents(text(form, 'slug'));
  revalidatePath(`/admin/events/${id}/edit`);
  if (status === 'archived') {
    redirect('/admin/events');
  }
  return { ok: true };
}

/**
 * Open, close, cancel or complete.
 *
 * SEPARATE from publication, and cancelling here emails every registrant — the
 * reason is quoted to them, which is why the API refuses a cancellation without
 * one and why `StatusActions` is told to collect it first.
 */
export async function changeEventLifecycle(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id'));
  try {
    await adminFetch(`admin/events/${id}/lifecycle`, {
      method: 'PATCH',
      body: { lifecycle: String(form.get('action')), reason: text(form, 'reason') },
    });
  } catch (error) {
    return toState(error);
  }

  revalidateEvents(text(form, 'slug'));
  revalidatePath(`/admin/events/${id}/edit`);
  revalidatePath(`/admin/events/${id}/registrations`);
  return { ok: true };
}

/** One person's pass, as the gate sees it. */
export interface GatePass {
  fullName: string;
  passNumber: string;
  checkedInAt: string | null;
  /** Already through the gate — by their own scan, or by the attendance sheet. */
  admitted: boolean;
}

/** A booking offered for a person to choose, when a lookup matched several. */
export interface GateCandidate {
  registrationId: string;
  fullName: string;
  passNumber: string;
  attendeeNames: string[];
  status: string;
  totalPasses: number;
  admittedCount: number;
}

export interface VerifyPassResponse {
  valid: boolean;
  status:
    | 'valid'
    | 'already_attended'
    | 'cancelled'
    | 'event_cancelled'
    /** Outside the admission window, or a completed or unpublished event (owner, 2026-11-28). */
    | 'gate_closed'
    | 'wrong_event'
    | 'multiple_matches'
    | 'not_found';
  /**
   * `pass` when an exact pass number or registration id was given; `search`
   * when it was a name, email or phone. Only a `pass` match may be admitted
   * without a person checking it — Auto-Admit must never act on `search`.
   */
  matchedBy: 'pass' | 'search';
  message: string;
  candidates?: GateCandidate[];
  registration?: {
    id: string;
    eventId: string;
    fullName: string;
    email: string;
    phone: string;
    attendeeCount: number;
    functionName: string | null;
    status: string;
    registeredAt: string;
    attendedAt: string | null;
    isPaid: boolean;
    paidAmount: number | string | null;
    basePassId?: string;
    /** The person this lookup named, or null for a group booking found as a whole. */
    matchedAttendee?: GatePass | null;
    allAttendees?: GatePass[];
  };
  event?: {
    id: string;
    title: string;
    startDate: string;
    endDate?: string | null;
    venueName?: string | null;
    city?: string | null;
  };
}

export interface CheckInResponse {
  success: boolean;
  message: string;
  alreadyAttended: boolean;
  attendedAt: string;
  passNumber: string;
  attendeeName: string;
  admittedCount: number;
  totalPasses: number;
}

export async function verifyEventPassAction(
  eventId: string,
  code: string,
): Promise<{ ok: boolean; data?: VerifyPassResponse; error?: string }> {
  try {
    const data = await adminFetch<VerifyPassResponse>(`admin/events/${eventId}/verify-pass`, {
      method: 'POST',
      body: { code },
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Failed to verify pass' };
  }
}

export async function checkInEventAttendeeAction(
  eventId: string,
  registrationId: string,
  passNumber?: string,
): Promise<{ ok: boolean; data?: CheckInResponse; error?: string }> {
  try {
    const data = await adminFetch<CheckInResponse>(`admin/events/${eventId}/check-in`, {
      method: 'POST',
      body: { registrationId, passNumber },
    });
    /*
      NO revalidatePath here (2026-11-27). In Next 16 any revalidation inside an
      action re-renders the page the action was called FROM — the gate desk —
      so every admission re-read the event and the whole guest list (more API
      calls against the venue's shared rate limit) and re-rendered the desk.
      Nothing needed it: the registrations page is `force-dynamic`, and admin
      data is never cached (`adminFetch`, `cache: 'no-store'`).
    */
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Check-in failed' };
  }
}

export async function recordAttendance(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id'));

  /*
    One radio group per person, named `mark-<registrationId>`, whose value is
    `attended` or `no_show` — or which is left on an option with NO value at
    all, meaning "leave this row alone".

    That third option is the reason this is not a pair of checkbox lists. A
    register submitted with everybody defaulted to absent would mark a hundred
    people as no-shows because an organiser saved early, and `no_show` is a
    claim about a person rather than an absence of data. A row that submits
    nothing is a row this function never mentions.
  */
  const entries: { registrationId: string; status: 'attended' | 'no_show' }[] = [];
  for (const [key, value] of form.entries()) {
    if (!key.startsWith('mark-')) continue;
    const status = String(value);
    if (status !== 'attended' && status !== 'no_show') continue;
    entries.push({ registrationId: key.slice('mark-'.length), status });
  }

  if (entries.length === 0) {
    return { error: 'Mark at least one person before saving.' };
  }

  try {
    await adminFetch(`admin/events/${id}/attendance`, { method: 'POST', body: { entries } });
  } catch (error) {
    return toState(error);
  }

  revalidatePath(`/admin/events/${id}/registrations`);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Re-authentication
// ---------------------------------------------------------------------------

/**
 * Open the sensitive-operation window.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A SENSITIVE ROUTE IS NOT REACHABLE WITHOUT THIS, so somewhere in the UI has
 * to offer it — otherwise `@Sensitive()` is a permanent 403 and the feature
 * behind it does not exist.
 *
 * Decision A9: an operation like reading a full attendee list, with everyone's
 * name, email and phone number in one response, requires a re-authentication
 * within the last five minutes. The window is opened deliberately, by typing a
 * password, and it closes on its own.
 *
 * The password is NOT kept anywhere. It goes straight to the API, which records
 * only the fact and the time of the re-authentication on the session row.
 * ══════════════════════════════════════════════════════════════════════════
 */
export async function reauthenticate(_prev: ActionState, form: FormData): Promise<ActionState> {
  const password = String(form.get('password') ?? '');
  const totpCode = text(form, 'totpCode');

  if (!password) {
    return { error: 'Enter your password.', fieldErrors: { password: 'Required' } };
  }

  try {
    await adminFetch('auth/reauth', { method: 'POST', body: { password, totpCode } });
  } catch (error) {
    return toState(error);
  }

  // The caller's own page is refreshed, so the operator lands on the content
  // they were trying to reach rather than on a "now try again" message.
  const back = text(form, 'returnTo');
  if (back?.startsWith('/') && !back.startsWith('//')) revalidatePath(back);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Staff administration
// ---------------------------------------------------------------------------

/**
 * Every write here is `@Sensitive()` on the API and needs a re-authentication
 * within the last five minutes. That is not re-implemented — the API refuses
 * with `REAUTH_REQUIRED` and the page shows the existing re-auth panel. The
 * check lives in one place, and it is the place that can enforce it.
 */
function revalidateStaff(id?: string) {
  revalidatePath('/admin/users');
  if (id) revalidatePath(`/admin/users/${id}`);
  // A role or status change shows up in the log immediately.
  revalidatePath('/admin/audit-logs');
}

export async function inviteUser(_prev: ActionState, form: FormData): Promise<ActionState> {
  try {
    /*
      ROLES ARE NOT TAKEN FROM THE FORM AS FREE TEXT.

      `roleKeys` is fixed to SUPER_ADMIN, the only role that exists. Posting
      whatever a select happened to contain would let a stale page — or a
      crafted request — ask for a role this application deliberately retired.
      The API would reject an unknown key, but the UI should not be the thing
      offering it.
    */
    await adminFetch('admin/users', {
      method: 'POST',
      body: {
        email: String(form.get('email') ?? '').trim(),
        firstName: String(form.get('firstName') ?? '').trim(),
        lastName: String(form.get('lastName') ?? '').trim() || undefined,
        phone: String(form.get('phone') ?? '').trim() || undefined,
        roleKeys: ['SUPER_ADMIN'],
      },
    });
    revalidateStaff();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function updateUser(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    // Name and phone only — the API accepts nothing else, and an email change
    // would move the identity the audit snapshots are keyed to.
    await adminFetch(`admin/users/${id}`, {
      method: 'PATCH',
      body: {
        firstName: String(form.get('firstName') ?? '').trim(),
        lastName: String(form.get('lastName') ?? '').trim(),
        phone: String(form.get('phone') ?? '').trim(),
      },
    });
    revalidateStaff(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function assignUserRoles(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/users/${id}/roles`, {
      method: 'POST',
      body: {
        roleKeys: ['SUPER_ADMIN'],
        reason: String(form.get('reason') ?? '').trim() || undefined,
      },
    });
    revalidateStaff(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/** A fresh invitation link for an account still `invited` (Phase 13). */
export async function resendInvitation(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/users/${id}/invitation`, { method: 'POST' });
    revalidateStaff(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function suspendUser(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    // A reason is mandatory on the API. Suspension revokes every session that
    // account holds, in the same transaction — it takes effect now, not when a
    // token expires.
    await adminFetch(`admin/users/${id}/suspend`, {
      method: 'POST',
      body: { reason: String(form.get('reason') ?? '').trim() },
    });
    revalidateStaff(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function reactivateUser(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/users/${id}/reactivate`, {
      method: 'POST',
      body: { reason: String(form.get('reason') ?? '').trim() },
    });
    revalidateStaff(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/**
 * The settings the form writes: every one but `fcra_enabled`. The API refuses
 * a save whose fingerprints do not name each setting it writes.
 */
const SETTINGS_FORM_KEYS = [
  'organization_name',
  'registration_details',
  'organization_contact',
  'organization_social',
  'donation_minimum_paise',
] as const satisfies readonly SettingKey[];

/** The fingerprints of exactly the settings the form writes, or null if any is missing. */
function settingsFormFingerprints(
  map: SettingsFingerprints | null,
): Record<(typeof SETTINGS_FORM_KEYS)[number], string> | null {
  if (!map) return null;
  const picked: Partial<Record<(typeof SETTINGS_FORM_KEYS)[number], string>> = {};
  for (const key of SETTINGS_FORM_KEYS) {
    const fingerprint = map[key];
    if (!fingerprint) return null;
    picked[key] = fingerprint;
  }
  return picked as Record<(typeof SETTINGS_FORM_KEYS)[number], string>;
}

/**
 * The fingerprints the Settings page holds after a successful save, as the
 * JSON its hidden field carries, or null to keep the ones it has.
 *
 * The save's own response names what it wrote. A setting it did not name
 * keeps the fingerprint the save sent: the API checked every one of those
 * inside this save, so it is still that setting's fingerprint. Without this,
 * a response naming only the settings it rewrote would leave the page with
 * none, and its next save would be refused as "saved by someone else" after
 * the person's own save. A missing or garbled response still gives null, so
 * the next save is refused rather than sent unchecked.
 */
function settingsSavedWith(
  sent: Record<(typeof SETTINGS_FORM_KEYS)[number], string>,
  response: unknown,
): string | null {
  const written = settingsFingerprintMap(response);
  if (!written) return null;
  const held: SettingsFingerprints = { ...written };
  for (const key of SETTINGS_FORM_KEYS) held[key] ??= sent[key];
  return JSON.stringify(held);
}

/**
 * Save one interior page's banner photos (owner, 2026-12-05). Bound to the
 * page by the admin screen; the form posts `mediaIds`, the chosen library ids
 * in order, comma-separated. The whole list is sent and replaces what the page
 * had; an empty list clears it, and the page shows its standard photo again.
 *
 * The API decides everything else (`page.update`, at most four, each once,
 * public images that still exist). This refreshes the public page it changed
 * and the admin screens that show it.
 */
export async function savePageBanner(
  page: string,
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  if (!isBannerPage(page)) return { error: 'That page has no banner.' };
  const raw = form.get('mediaIds');
  const mediaIds =
    typeof raw === 'string'
      ? raw
          .split(',')
          .map((id) => id.trim())
          .filter(Boolean)
      : [];
  if (mediaIds.length > MAX_BANNER_PHOTOS) {
    return { error: "A page's hero shows one photo. Choose just one." };
  }

  try {
    await adminFetch(`admin/page-banners/${page}`, { method: 'PUT', body: { mediaIds } });
  } catch (error) {
    return toState(error);
  }

  updateTag('page-banners');
  revalidatePath(BANNER_PAGE_INFO[page].href);
  revalidatePath('/admin/page-banners');
  revalidatePath('/admin/media', 'layout');
  return { ok: true };
}

/**
 * Change site settings.
 *
 * Needs `settings.update` and NO password re-confirmation (owner, 2026-11-19,
 * AGENTS.md §11 item 17); every change is audited. EVERY SECTION IS SENT ON
 * EVERY SAVE: a field left blank is sent blank and clears what was stored.
 *
 * So the save also sends the fingerprints the page was opened with (hidden
 * `settingsFingerprints`). A save from a page opened before someone else's
 * save, by a colleague or in another tab, is refused (`STALE_EDIT`) instead of
 * putting the older values back over the newer ones, and the form keeps what
 * was typed (owner, 2026-11-28). Settings counts as one page: two people
 * editing different sections still conflict, because both send all of them.
 *
 * `fcra_enabled` is deliberately NOT accepted here. Nothing in the application
 * reads it — the FCRA handling in the donation flow is hard-coded — so a
 * toggle would change no behaviour while appearing to authorise foreign
 * contributions the organisation is not registered to accept. The API still
 * validates it for completeness; the UI does not offer it.
 */
export async function updateSettings(_prev: ActionState, form: FormData): Promise<ActionState> {
  // First: what the page was opened with, for every setting the form writes.
  const expectedFingerprints = settingsFormFingerprints(formSettingsFingerprints(form));
  if (!expectedFingerprints) return outOfDate();

  const text = (name: string) => String(form.get(name) ?? '').trim();
  const orNull = (value: string) => (value.length > 0 ? value : null);

  // One field per network; a blank one is simply not listed.
  const social = SOCIAL_NETWORKS.map((label) => ({ label, url: text(`social_${label}`) })).filter(
    (link) => link.url.length > 0,
  );

  try {
    const minimum = Number(text('donation_minimum_paise'));
    if (!Number.isInteger(minimum) || minimum < 0) {
      return {
        error: 'The minimum donation must be a whole, non-negative number of paise.',
        fieldErrors: { donation_minimum_paise: 'Whole number of paise, 0 or more.' },
      };
    }

    const saved = await adminFetch<{ editFingerprints?: unknown }>('admin/settings', {
      method: 'PATCH',
      body: {
        organization_name: text('organization_name'),
        registration_details: {
          registrationNumber: orNull(text('registrationNumber')),
          pan: orNull(text('pan').toUpperCase()),
          section12A: orNull(text('section12A')),
          section80G: orNull(text('section80G')),
          section80GValidFromAY: orNull(text('section80GValidFromAY')),
          section80GValidUntilAY: orNull(text('section80GValidUntilAY')),
          registeredAs: orNull(text('registeredAs')),
          trustDeedNumber: orNull(text('trustDeedNumber')),
          registeredOn: orNull(text('registeredOn')),
          csr1: orNull(text('csr1')),
        },
        organization_contact: {
          email: orNull(text('contactEmail')),
          pressEmail: orNull(text('pressEmail')),
          phone: orNull(text('phone')),
          officeHours: orNull(text('officeHours')),
          address: {
            line1: orNull(text('addressLine1')),
            line2: orNull(text('addressLine2')),
            city: orNull(text('city')),
            state: orNull(text('state')),
            postalCode: orNull(text('postalCode')),
            country: orNull(text('country')),
          },
        },
        organization_social: social,
        donation_minimum_paise: minimum,
        reason: text('reason') || undefined,
        expectedFingerprints,
      },
    });

    revalidatePath('/admin/settings');
    revalidatePath('/admin/audit-logs');
    // The footer on every page, /contact, /about and the structured data.
    updateTag('settings');
    revalidatePath('/', 'layout');
    // What this save wrote, for the next save from the same page.
    return savedWith(settingsSavedWith(expectedFingerprints, saved?.editFingerprints));
  } catch (error) {
    const state = toState(error);
    if (!state.fieldErrors) return state;
    // The API names fields by path ("organization_contact.email",
    // "organization_social.1.url"); the form by input name.
    const fieldErrors: Record<string, string> = {};
    for (const [path, message] of Object.entries(state.fieldErrors)) {
      const socialIndex = /^organization_social\.(\d+)/.exec(path);
      const name = socialIndex
        ? `social_${social[Number(socialIndex[1])]?.label ?? ''}`
        : (SETTINGS_FIELD_NAMES[path] ?? path.split('.').pop() ?? path);
      fieldErrors[name] = message;
    }
    return { ...state, fieldErrors };
  }
}

const SETTINGS_FIELD_NAMES: Record<string, string> = {
  'organization_contact.email': 'contactEmail',
  'organization_contact.pressEmail': 'pressEmail',
  'organization_contact.phone': 'phone',
  'organization_contact.officeHours': 'officeHours',
  'organization_contact.address.line1': 'addressLine1',
  'organization_contact.address.line2': 'addressLine2',
  'organization_contact.address.city': 'city',
  'organization_contact.address.state': 'state',
  'organization_contact.address.postalCode': 'postalCode',
  'organization_contact.address.country': 'country',
};

// ---------------------------------------------------------------------------
// Success stories
// ---------------------------------------------------------------------------

function revalidateStories(slug?: string) {
  updateTag('stories');
  revalidatePath('/admin/stories');
  revalidatePath('/stories');
  if (slug) revalidatePath(`/stories/${slug}`);
  revalidatePath('/admin/audit-logs');
}

/** Empty string means "cleared", which is not the same as "not supplied". */
function storyFields(form: FormData) {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  const orNull = (name: string) => text(name) || null;

  return {
    title: text('title'),
    // No summary (owner, 2026-12-06): never sent, so a save leaves a stored one as it was.
    pullQuote: form.has('pullQuote') ? orNull('pullQuote') : undefined,
    content: form.has('content') ? orNull('content') : undefined,
    challenge: orNull('challenge'),
    intervention: orNull('intervention'),
    journey: orNull('journey'),
    outcome: orNull('outcome'),
    // No "What it means" (owner, 2026-12-07): never sent, so a save leaves a stored one as it was.
    category: form.has('category') ? orNull('category') : undefined,
    location: orNull('location'),
    subjectName: orNull('subjectName'),
    coverImage: form.has('coverImage') ? orNull('coverImage') : undefined,
    programId: form.has('programId') ? orNull('programId') : undefined,
    campaignId: form.has('campaignId') ? orNull('campaignId') : undefined,
    // Checkboxes are absent from the payload when unticked.
    consentObtained: form.get('consentObtained') === 'on',
    isAnonymised: form.get('isAnonymised') === 'on',
    metaTitle: form.has('metaTitle') ? orNull('metaTitle') : undefined,
    metaDescription: form.has('metaDescription') ? orNull('metaDescription') : undefined,
  };
}

export async function createStory(_prev: ActionState, form: FormData): Promise<ActionState> {
  try {
    const story = await adminFetch<{ id: string }>('admin/stories', {
      method: 'POST',
      body: storyFields(form),
    });
    revalidateStories();
    // The editor lands on the story they just made, not back on a list.
    return { ok: true, redirectTo: `/admin/stories/${story.id}` };
  } catch (error) {
    return toState(error);
  }
}

export async function updateStory(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/stories/${id}`, { method: 'PATCH', body: storyFields(form) });
    revalidateStories(String(form.get('slug') ?? ''));
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/**
 * Publish, unpublish or archive.
 *
 * `@Sensitive()` on the API, so a stale session gets `REAUTH_REQUIRED` and the
 * page shows the re-auth panel. The consent gate is the API's too — this does
 * not re-implement it, it renders what the API says is missing.
 */
export async function setStoryStatus(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/stories/${id}/status`, {
      method: 'PATCH',
      body: {
        status: String(form.get('status') ?? ''),
        reason: String(form.get('reason') ?? '').trim() || undefined,
      },
    });
    revalidateStories(String(form.get('slug') ?? ''));
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

// ---------------------------------------------------------------------------
// Media library
// ---------------------------------------------------------------------------

function revalidateMedia(id?: string) {
  revalidatePath('/admin/media');
  if (id) revalidatePath(`/admin/media/${id}`);
  revalidatePath('/admin/audit-logs');
}

/**
 * Upload an image.
 *
 * The file is forwarded to the API untouched — no validation happens here, and
 * that is deliberate. A check in a server action is a check the API must repeat
 * anyway, and two copies of a rule drift. The API sniffs the bytes, enforces
 * the size, and builds the storage key; this only carries the request.
 */
export async function uploadMedia(_prev: ActionState, form: FormData): Promise<ActionState> {
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { error: 'Choose an image to upload.', fieldErrors: { file: 'Required.' } };
  }

  try {
    const forwarded = new FormData();
    forwarded.append('file', file, file.name);
    forwarded.append('altText', String(form.get('altText') ?? '').trim());
    const caption = String(form.get('caption') ?? '').trim();
    if (caption) forwarded.append('caption', caption);
    forwarded.append('visibility', String(form.get('visibility') ?? 'public'));

    await adminUpload('admin/media', forwarded);
    revalidateMedia();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export interface DirectUploadResult {
  ok: boolean;
  error?: string;
  media?: AdminMedia;
}

/**
 * Direct inline image upload from a form/picker without leaving the page.
 */
export async function uploadMediaDirect(form: FormData): Promise<DirectUploadResult> {
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Choose an image to upload.' };
  }

  try {
    const forwarded = new FormData();
    forwarded.append('file', file, file.name);
    const rawAlt = String(form.get('altText') ?? '').trim();
    const fallbackAlt =
      file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[-_]+/g, ' ')
        .trim() || 'Uploaded photograph';
    forwarded.append('altText', rawAlt || fallbackAlt);
    const caption = String(form.get('caption') ?? '').trim();
    if (caption) forwarded.append('caption', caption);
    forwarded.append('visibility', String(form.get('visibility') ?? 'public'));

    const created = await adminUpload<AdminMedia>('admin/media', forwarded);
    revalidateMedia();
    return { ok: true, media: created };
  } catch (error) {
    const state = toState(error);
    return { ok: false, error: state.error || 'Failed to upload photograph.' };
  }
}

export interface VideoUploadResult {
  ok: boolean;
  error?: string;
  url?: string;
}

/**
 * Direct video file upload from local machine for campaign About visual media.
 */
/**
 * Which video container a file's first bytes say it is: MP4 (an ISO-BMFF
 * `ftyp` box at byte 4, which M4V shares) or WebM (the EBML header). Null for
 * anything else, whatever its name — including a QuickTime MOV, which opens
 * with the same box but the major brand "qt  " (a phone video renamed .mp4
 * does not play in every browser).
 */
function videoContainer(bytes: Uint8Array): 'mp4' | 'webm' | null {
  if (bytes.length >= 12 && String.fromCharCode(...bytes.subarray(4, 8)) === 'ftyp') {
    return String.fromCharCode(...bytes.subarray(8, 12)) === 'qt  ' ? null : 'mp4';
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return 'webm';
  }
  return null;
}

export async function uploadCampaignVideo(form: FormData): Promise<VideoUploadResult> {
  /*
    This action writes to this server's disk itself, so no API call checks the
    caller on the way. Without this line anyone could call it, with no session
    or with a forged session cookie, and write 100 MB at a time (proven against
    a production build). The permission is the one the campaign forms that
    offer the upload already need.
  */
  if (!(await staffHolds('campaign.create', 'campaign.update'))) {
    return { ok: false, error: 'You do not have permission to upload a campaign video.' };
  }

  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'Please choose a video file.' };
  }

  /*
    MP4 (H.264) OR WEBM ONLY (owner, 2026-12-01: "you decide the size and
    format that will good fit"). Those two play in every current browser; MOV
    (often HEVC from a phone) and OGG do not, so they were accepted and then
    failed to play. The name, the browser's stated type AND the file's own
    first bytes must all agree, so nothing else is written under `public/`.
    `lib/admin/upload-specs.ts` says the same on the page.
  */
  const ext = path.extname(file.name).toLowerCase();
  const extensionOk = (VIDEO_EXTENSIONS as readonly string[]).includes(ext);
  const typeOk = file.type === '' || (VIDEO_TYPES as readonly string[]).includes(file.type);
  if (!extensionOk || !typeOk) {
    return {
      ok: false,
      error: 'Please choose an MP4 or WebM video. From a phone, export or share it as MP4.',
    };
  }

  if (file.size > MAX_VIDEO_BYTES) {
    return { ok: false, error: 'The video must be 100 MB or smaller.' };
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const container = videoContainer(buffer);
    if (!container) {
      return {
        ok: false,
        error: 'That file is not a playable MP4 or WebM video. Export it as MP4 and try again.',
      };
    }
    // The stored extension follows the content, not the name it arrived with.
    const safeExt = container === 'webm' ? '.webm' : ext === '.m4v' ? '.m4v' : '.mp4';
    const filename = `campaign-video-${Date.now()}-${randomBytes(8).toString('hex')}${safeExt}`;

    const cwd = process.cwd();
    let targetDir = path.resolve(cwd, 'public/uploads/videos');
    if (
      !fs.existsSync(path.resolve(cwd, 'public')) &&
      fs.existsSync(path.resolve(cwd, 'apps/web/public'))
    ) {
      targetDir = path.resolve(cwd, 'apps/web/public/uploads/videos');
    }

    fs.mkdirSync(targetDir, { recursive: true });
    const filePath = path.join(targetDir, filename);
    fs.writeFileSync(filePath, buffer);

    return {
      ok: true,
      url: `/uploads/videos/${filename}`,
    };
  } catch (error) {
    // The file system's own message names server paths; it stays in the log.
    console.error('uploadCampaignVideo: could not save the file:', error);
    return { ok: false, error: 'Failed to save the video file.' };
  }
}

export async function updateMedia(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    const body: Record<string, unknown> = {};
    const altText = String(form.get('altText') ?? '').trim();
    if (altText) body.altText = altText;

    // An empty caption means "cleared", which is not the same as "unchanged".
    if (form.has('caption')) body.caption = String(form.get('caption') ?? '').trim() || null;
    if (form.has('visibility')) body.visibility = String(form.get('visibility'));

    await adminFetch(`admin/media/${id}`, { method: 'PATCH', body });
    revalidateMedia(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/**
 * Delete an image and its object.
 *
 * `@Sensitive()` on the API, and refused with 409 when the image is in use —
 * the UI renders that refusal rather than trying to predict it.
 */
export async function deleteMedia(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/media/${id}`, { method: 'DELETE' });
    revalidateMedia();
    return { ok: true, redirectTo: '/admin/media' };
  } catch (error) {
    return toState(error);
  }
}

// ---------------------------------------------------------------------------
// Blog (Phase 10.7)
// ---------------------------------------------------------------------------

function revalidateBlog(slug?: string) {
  updateTag('blog');
  revalidatePath('/admin/blog');
  revalidatePath('/blog');
  if (slug) revalidatePath(`/blog/${slug}`);
  // A publish or an archive writes an audit row, and the log is a page too.
  revalidatePath('/admin/audit-logs');
  /*
    THE SITEMAP IS NOT REVALIDATED BY PATH, deliberately.

    `revalidatePath('/sitemap.xml')` looks right and is both redundant and
    harmful. Redundant because `sitemap.ts` reads the blog through the same
    tagged fetch that `updateTag('blog')` above already invalidates; and
    harmful because revalidating a non-page route from an action invalidated
    enough of the client router that the form REMOUNTED — which reset
    `useActionState`, so the `redirectTo` it had just returned was discarded
    and the editor sat on a "Saved." banner instead of landing on their post.
  */
}

function blogFields(form: FormData) {
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  const orNull = (name: string) => text(name) || null;

  return {
    title: text('title'),
    // Absent rather than empty: the API derives one from the title when it is
    // not supplied, and sending '' would fail the slug pattern instead.
    ...(text('slug') ? { slug: text('slug') } : {}),
    excerpt: orNull('excerpt'),
    content: orNull('content'),
    featuredMediaId: orNull('featuredMediaId'),
    categoryId: orNull('categoryId'),
    /*
      ONLY WHEN THE FORM HAS THE FIELD. The blog form no longer has tags or
      the search fields (owner, 2026-11-22), and the API writes only what it
      is sent — but `tags: []` REPLACES a post's tags and `metaTitle: null`
      clears it. Sent regardless, every save would wipe what a post already
      holds; left out, it is kept.

      Tags are a comma-separated field, split here rather than in the API. The
      API takes a list of names because that is the honest shape of the data;
      the comma is a detail of the input control.
    */
    ...(form.has('tags')
      ? {
          tags: text('tags')
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        }
      : {}),
    ...(form.has('metaTitle') ? { metaTitle: orNull('metaTitle') } : {}),
    ...(form.has('metaDescription') ? { metaDescription: orNull('metaDescription') } : {}),
    ...(form.has('canonicalUrl') ? { canonicalUrl: orNull('canonicalUrl') } : {}),
  };
}

export async function createBlogPost(_prev: ActionState, form: FormData): Promise<ActionState> {
  let id: string;

  try {
    const post = await adminFetch<{ id: string }>('admin/blog', {
      method: 'POST',
      body: blogFields(form),
    });
    id = post.id;
    revalidateBlog();
  } catch (error) {
    return toState(error);
  }

  /*
    REDIRECTED ON THE SERVER, not by returning `redirectTo` for the client to
    act on.

    The `{ ok, redirectTo }` shape used elsewhere relies on the form component
    surviving long enough to run an effect. This action revalidates paths, and
    that invalidation sometimes remounted the form before the effect ran — so
    `useActionState` reset, the returned `redirectTo` was discarded, and the
    editor was left looking at a "Saved." banner on an empty form while their
    post existed somewhere they had not been taken to.

    `redirect()` throws a NEXT_REDIRECT that the framework handles, so it must
    sit OUTSIDE the try above or the catch would swallow it and report the
    navigation as a failure.
  */
  redirect(`/admin/blog/${id}`);
}

export async function updateBlogPost(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/blog/${id}`, { method: 'PATCH', body: blogFields(form) });
    /*
      BOTH slugs are revalidated. Renaming a published post leaves the old URL
      serving a 301 and the new one serving the article; revalidating only the
      new one leaves a stale page cached at the old address.
    */
    revalidateBlog(String(form.get('slug') ?? ''));
    revalidateBlog(String(form.get('previousSlug') ?? ''));
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/**
 * Publish, unpublish or archive.
 *
 * `@Sensitive()` on the API, so a stale session gets `REAUTH_REQUIRED` and the
 * page shows the re-auth panel. The publish gate is the API's too — this does
 * not re-implement it, it renders what the API says is missing.
 */
export async function setBlogStatus(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/blog/${id}/status`, {
      method: 'PATCH',
      body: {
        status: String(form.get('status') ?? ''),
        reason: String(form.get('reason') ?? '').trim() || undefined,
      },
    });
    revalidateBlog(String(form.get('slug') ?? ''));
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

// ---------------------------------------------------------------------------
// Documents (Phase 10.10)
// ---------------------------------------------------------------------------

function revalidateDocuments(id?: string) {
  revalidatePath('/admin/documents');
  if (id) revalidatePath(`/admin/documents/${id}`);
}

/**
 * Upload a document.
 *
 * The visibility field is forwarded ONLY when the form actually carried one.
 * The API defaults a missing value to `private`, and that default is the
 * safety net — sending `String(form.get('visibility') ?? 'public')`, as the
 * media action does, would turn a renamed input into a public annual report.
 */
export async function uploadDocument(_prev: ActionState, form: FormData): Promise<ActionState> {
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { error: 'Choose a document to upload.', fieldErrors: { file: 'Required.' } };
  }

  try {
    const forwarded = new FormData();
    forwarded.append('file', file);
    forwarded.append('title', String(form.get('title') ?? '').trim());

    for (const field of ['description', 'documentType', 'visibility', 'financialYear'] as const) {
      const value = String(form.get(field) ?? '').trim();
      if (value) forwarded.append(field, value);
    }

    const campaignId = String(form.get('relatedId') ?? '').trim();
    if (campaignId) {
      forwarded.append('relatedType', 'campaign');
      forwarded.append('relatedId', campaignId);
    }

    await adminUpload('admin/documents', forwarded);
    revalidateDocuments();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function updateDocument(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    const body: Record<string, unknown> = {};
    for (const field of ['title', 'documentType'] as const) {
      const value = String(form.get(field) ?? '').trim();
      if (value) body[field] = value;
    }
    // Empty means "cleared", which is not the same as "unchanged" — so these
    // are sent whenever the field was present on the form at all.
    if (form.has('description')) body.description = String(form.get('description') ?? '').trim();
    if (form.has('financialYear')) {
      body.financialYear = String(form.get('financialYear') ?? '').trim();
    }

    await adminFetch(`admin/documents/${id}`, { method: 'PATCH', body });
    revalidateDocuments(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/**
 * Change a document's visibility.
 *
 * `@Sensitive()` on the API, so an operator without a fresh re-authentication
 * gets `REAUTH_REQUIRED` back and the panel asks for a password. The reason is
 * required by the schema and lands on the audit row — this is the action §4.20
 * singles out, and "private → public" without a why is not much of a record.
 */
export async function changeDocumentVisibility(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  const visibility = String(form.get('visibility') ?? '');
  const reason = String(form.get('reason') ?? '').trim();

  if (!visibility) {
    return { error: 'Choose a visibility.', fieldErrors: { visibility: 'Required.' } };
  }

  try {
    await adminFetch(`admin/documents/${id}/visibility`, {
      method: 'PATCH',
      body: { visibility, reason },
    });
    revalidateDocuments(id);
    // A public document appears on its campaign's page, which is cached.
    revalidatePath('/campaigns', 'layout');
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/**
 * Ask the API for a link to a document's bytes.
 *
 * ══════════════════════════════════════════════════════════════════════════
 * A SERVER ACTION, NOT A CLIENT FETCH. Decision A1.
 *
 * The browser never calls the API directly — it has no token, and giving it
 * one to fetch a signed URL would put a staff credential in JavaScript to save
 * a hop. The first version of this imported `requestDocumentLink` straight
 * into the client component and the build refused it, which was the right
 * answer for the right reason: `api.ts` is `server-only`.
 *
 * Returns the URL rather than redirecting, so the component can open it in a
 * new tab and leave the administrator where they were.
 * ══════════════════════════════════════════════════════════════════════════
 */
export async function getDocumentLink(
  id: string,
): Promise<{ url?: string; fileName?: string; error?: string }> {
  try {
    const link = await requestDocumentLink(id);
    return { url: link.url, fileName: link.fileName };
  } catch (error) {
    return { error: toState(error).error ?? 'Could not open that document.' };
  }
}

// ---------------------------------------------------------------------------
// Notifications (Phase 10.11)
// ---------------------------------------------------------------------------

function revalidateNotifications(id?: string) {
  revalidatePath('/admin/notifications');
  revalidatePath('/admin/notifications/log');
  revalidatePath('/admin', 'layout');
  if (id) revalidatePath(`/admin/notification-templates/${id}`);
}

export async function markNotificationRead(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/notifications/${id}/read`, { method: 'PATCH' });
    revalidateNotifications();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function markAllNotificationsRead(): Promise<ActionState> {
  try {
    await adminFetch('admin/notifications/read-all', { method: 'POST' });
    revalidateNotifications();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/**
 * Try a failed send again.
 *
 * `@Sensitive()` on the API, so an operator without a fresh re-authentication
 * gets `REAUTH_REQUIRED` back and the panel asks for a password. It enqueues a
 * fresh attempt; the failed entry stays exactly as it is.
 */
export async function retryNotification(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/notifications/log/${id}/retry`, { method: 'POST' });
    revalidateNotifications();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/**
 * Save a new version of a template.
 *
 * Every save is a version, so there is no "are you sure" — going back is a
 * revert, and a revert is itself a version.
 */
export async function updateNotificationTemplate(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    const body: Record<string, unknown> = {};
    for (const field of ['subject', 'bodyHtml', 'bodyText', 'note'] as const) {
      const value = String(form.get(field) ?? '').trim();
      if (value) body[field] = value;
    }
    if (form.has('isActive')) body.isActive = form.get('isActive') === 'on';

    await adminFetch(`admin/notification-templates/${id}`, { method: 'PATCH', body });
    revalidateNotifications(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function revertNotificationTemplate(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  const version = Number(form.get('version') ?? 0);
  try {
    await adminFetch(`admin/notification-templates/${id}/revert`, {
      method: 'POST',
      body: { version },
    });
    revalidateNotifications(id);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/** Render a draft without sending it. Returns the preview rather than a state. */
export async function previewTemplate(
  id: string,
  body: { subject: string; bodyHtml: string; bodyText: string },
): Promise<{ subject?: string; html?: string; text?: string; missing?: string[]; error?: string }> {
  try {
    return await previewNotificationTemplate(id, body);
  } catch (error) {
    return { error: toState(error).error ?? 'Could not render that.' };
  }
}

// ---------------------------------------------------------------------------
// Phase 13 — documents, contact messages, general FAQs, campaign and
// programme media, campaign progress updates.
// ---------------------------------------------------------------------------

/** Delete a document and its stored file. Sensitive, with a reason. */
export async function deleteDocument(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  const reason = String(form.get('reason') ?? '').trim();
  try {
    await adminFetch(`admin/documents/${id}`, { method: 'DELETE', body: { reason } });
    revalidateDocuments();
    revalidatePath('/campaigns', 'layout');
    return { ok: true, redirectTo: '/admin/documents' };
  } catch (error) {
    return toState(error);
  }
}

export async function setContactMessageStatus(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/contact-messages/${id}`, {
      method: 'PATCH',
      body: { status: String(form.get('status') ?? '') },
    });
    revalidatePath('/admin/messages');
    revalidatePath(`/admin/messages/${id}`);
    revalidatePath('/admin');
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

function revalidateFaqs() {
  // The public /faq page these fed was removed on 2026-12-01; only the admin list is left.
  updateTag('faqs');
  revalidatePath('/admin/faqs');
}

function faqFields(form: FormData) {
  const order = text(form, 'displayOrder');
  return {
    question: text(form, 'question') ?? '',
    answer: text(form, 'answer') ?? '',
    category: text(form, 'category') ?? 'general',
    ...(order !== undefined ? { displayOrder: Number(order) } : {}),
    isPublished: form.get('isPublished') === 'on',
  };
}

export async function createGeneralFaq(_prev: ActionState, form: FormData): Promise<ActionState> {
  try {
    await adminFetch('admin/faqs', { method: 'POST', body: faqFields(form) });
    revalidateFaqs();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function updateGeneralFaq(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/faqs/${id}`, { method: 'PATCH', body: faqFields(form) });
    revalidateFaqs();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function deleteGeneralFaq(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('id') ?? '');
  try {
    await adminFetch(`admin/faqs/${id}`, { method: 'DELETE' });
    revalidateFaqs();
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/** Campaign gallery: add an image from the media library. */
export async function addGalleryImage(_prev: ActionState, form: FormData): Promise<ActionState> {
  const campaignId = String(form.get('campaignId') ?? '');
  const mediaId = String(form.get('mediaId') ?? '');
  if (!mediaId) return { error: 'Choose an image.', fieldErrors: { mediaId: 'Choose an image.' } };
  try {
    await adminFetch(`admin/campaigns/${campaignId}/gallery`, {
      method: 'POST',
      body: { mediaId, visibility: form.get('visibility') === 'private' ? 'private' : 'public' },
    });
    revalidateCatalogue(String(form.get('slug') ?? '') || undefined);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function removeGalleryImage(_prev: ActionState, form: FormData): Promise<ActionState> {
  const campaignId = String(form.get('campaignId') ?? '');
  const itemId = String(form.get('itemId') ?? '');
  try {
    await adminFetch(`admin/campaigns/${campaignId}/gallery/${itemId}`, { method: 'DELETE' });
    revalidateCatalogue(String(form.get('slug') ?? '') || undefined);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/** The whole order, first to last, as a comma-separated list of item ids. */
export async function reorderGallery(_prev: ActionState, form: FormData): Promise<ActionState> {
  const campaignId = String(form.get('campaignId') ?? '');
  const ids = String(form.get('ids') ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  try {
    await adminFetch(`admin/campaigns/${campaignId}/gallery/order`, {
      method: 'PUT',
      body: { ids },
    });
    revalidateCatalogue(String(form.get('slug') ?? '') || undefined);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

/** A campaign's or programme's cover: a public library image URL, or none. */
export async function setCoverImage(_prev: ActionState, form: FormData): Promise<ActionState> {
  const kind = form.get('kind') === 'program' ? 'programs' : 'campaigns';
  const id = String(form.get('id') ?? '');
  const coverImage = text(form, 'coverImage') ?? null;
  try {
    await adminFetch(`admin/${kind}/${id}`, { method: 'PATCH', body: { coverImage } });
    revalidateCatalogue(String(form.get('slug') ?? '') || undefined);
    revalidatePath(`/admin/${kind}/${id}/edit`);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function createCampaignUpdate(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const campaignId = String(form.get('campaignId') ?? '');
  try {
    await adminFetch(`admin/campaigns/${campaignId}/updates`, {
      method: 'POST',
      body: {
        title: text(form, 'title') ?? '',
        description: text(form, 'description') ?? '',
        impactDate: text(form, 'impactDate') ?? '',
      },
    });
    revalidatePath(`/admin/campaigns/${campaignId}/edit`);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function setCampaignUpdateStatus(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const campaignId = String(form.get('campaignId') ?? '');
  const updateId = String(form.get('updateId') ?? '');
  try {
    await adminFetch(`admin/campaigns/${campaignId}/updates/${updateId}/publish`, {
      method: 'POST',
      body: { status: String(form.get('status') ?? '') },
    });
    revalidateCatalogue(String(form.get('slug') ?? '') || undefined);
    for (const tag of ['impact']) updateTag(tag);
    revalidatePath(`/admin/campaigns/${campaignId}/edit`);
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function createCategoryAction(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const name = text(form, 'name');
  if (!name)
    return { error: 'Category name is required.', fieldErrors: { name: 'Name is required' } };

  const slug = text(form, 'slug');
  const key = text(form, 'key');
  const description = text(form, 'description');
  const icon = text(form, 'icon');
  const kind = text(form, 'kind') as 'program' | 'campaign' | 'both' | 'blog' | undefined;
  const displayOrderRaw = text(form, 'displayOrder');
  const displayOrder = displayOrderRaw !== undefined ? Number(displayOrderRaw) : undefined;
  const isActive = form.get('isActive') === 'false' ? false : true;

  try {
    await adminFetch('admin/categories', {
      method: 'POST',
      body: {
        name,
        slug: slug || undefined,
        key: key || undefined,
        description: description || null,
        icon: icon || null,
        kind: kind || 'both',
        displayOrder: Number.isFinite(displayOrder) ? displayOrder : 100,
        isActive,
      },
    });

    revalidateCatalogue();
    revalidatePath('/admin/categories');
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function updateCategoryAction(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const id = text(form, 'id');
  if (!id) return { error: 'Category ID is required.' };

  const name = text(form, 'name');
  const slug = text(form, 'slug');
  const description = text(form, 'description');
  const icon = text(form, 'icon');
  const kind = text(form, 'kind') as 'program' | 'campaign' | 'both' | 'blog' | undefined;
  const displayOrderRaw = text(form, 'displayOrder');
  const displayOrder = displayOrderRaw !== undefined ? Number(displayOrderRaw) : undefined;
  const isActive =
    form.get('isActive') === 'true' ? true : form.get('isActive') === 'false' ? false : undefined;

  const body: Record<string, unknown> = {};
  if (name !== undefined) body.name = name;
  if (slug !== undefined) body.slug = slug;
  if (description !== undefined) body.description = description || null;
  if (icon !== undefined) body.icon = icon || null;
  if (kind !== undefined) body.kind = kind;
  if (displayOrder !== undefined && Number.isFinite(displayOrder)) body.displayOrder = displayOrder;
  if (isActive !== undefined) body.isActive = isActive;

  try {
    await adminFetch(`admin/categories/${id}`, {
      method: 'PATCH',
      body,
    });

    revalidateCatalogue();
    revalidatePath('/admin/categories');
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}

export async function toggleCategoryStatusAction(
  id: string,
  isActive: boolean,
): Promise<ActionState> {
  try {
    await adminFetch(`admin/categories/${id}`, {
      method: 'PATCH',
      body: { isActive },
    });

    revalidateCatalogue();
    revalidatePath('/admin/categories');
    return { ok: true };
  } catch (error) {
    return toState(error);
  }
}
