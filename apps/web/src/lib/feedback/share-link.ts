import { toast } from '@sailent/ui';

/**
 * Share a link the house way (docs/ui-feedback.md §2; AGENTS.md §11 item 19).
 *
 * The platform's share sheet where there is one (on a phone, that is where
 * WhatsApp is); otherwise copy, and say so with the "Copied" pill; if the
 * clipboard is blocked too, show the link itself to copy by hand.
 *
 * DISMISSING THE SHEET IS NOT AN ERROR. The reader closed it on purpose, so
 * nothing is copied and nothing is said. Any other refusal (no user activation,
 * data the platform will not share) falls through to copying instead.
 */
export async function shareLink({
  title,
  url,
  copied = 'Link copied',
}: {
  title: string;
  url: string;
  copied?: string;
}): Promise<void> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      // Any other refusal falls through to copying.
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    toast.copied(copied);
  } catch {
    toast.info('Copy this link to share', { description: url, duration: 10_000 });
  }
}
