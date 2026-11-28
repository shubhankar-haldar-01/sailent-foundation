import { isCampaignFormLabel } from '@sailent/validation';

/**
 * Guards against campaign text that is not really content (visual polish
 * Phase 4, 2026-11-21).
 *
 * The admin form's own labels have been saved as a campaign's text: the
 * "mountain" campaign showed "Why This Campaign? (The Story)" as its story AND
 * as what its support provides. A story paragraph that is only a form label
 * says nothing a donor can use, so the page leaves it out rather than showing
 * it. Nothing is rewritten: text is either shown as written or not shown.
 *
 * The labels are listed once, in `@sailent/validation` (`isCampaignFormLabel`,
 * 2026-11-29), where the campaign summary — the story's first lines, which
 * replaced the short description — leaves them out too. The guard for "What
 * will your support provide?" went with that card (owner, 2026-11-29: "remove
 * this section"); its labels stay in the list.
 */

/** Empty, or nothing but one of the admin form's labels. */
export function isPlaceholderText(text: string | null | undefined): boolean {
  const value = (text ?? '').replace(/[“”"']/g, '').trim();
  return value === '' || isCampaignFormLabel(text);
}

/** The story's paragraphs without the placeholder ones. */
export function cleanStory(story: readonly string[]): string[] {
  return story.filter((paragraph) => !isPlaceholderText(paragraph));
}
