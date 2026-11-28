import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActionState } from '@/lib/admin/actions';
import type { AdminMediaDetail, AdminMediaUsage } from '@/lib/admin/api';
import { markInteractedForTests } from '@/lib/ui/reveal-result';

/*
  A library image in use can be neither deleted nor made private while the site
  shows it (2026-11-28, owner: "go ahead with all"). The image's page lists
  where it is used, each use a link to the record's admin page, with the
  record's status when it is not on the site. The API decides: a refusal is the
  form's banner (revealed and focused), the visibility detail sits under its
  field, what was chosen stays, and the page is refreshed so a page left open
  shows the uses as they are now.
*/

const { updateMedia, deleteMedia, router } = vi.hoisted(() => ({
  updateMedia: vi.fn(),
  deleteMedia: vi.fn(),
  // Stable, as Next's router is: a new object per render would re-run the effects.
  router: { push: vi.fn(), refresh: vi.fn() },
}));
vi.mock('@/lib/admin/actions', () => ({ updateMedia, deleteMedia, uploadMedia: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

import { MediaDetailPanel } from '../media-library';

const IN_USE = "This image is in use, so it can't be deleted.";
const SHOWN = "This image is shown on the site, so it can't be made private.";

const IMAGE: AdminMediaDetail = {
  id: 'media-1',
  storageKey: 'media/2026/11/abc.jpg',
  url: 'https://pub-example.r2.dev/media/2026/11/abc.jpg',
  signedUrl: null,
  altText: 'Children in a classroom',
  caption: null,
  mimeType: 'image/jpeg',
  sizeBytes: 2048,
  width: 1600,
  height: 1200,
  visibility: 'public',
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  references: [],
  usages: [],
};

function use(overrides: Partial<AdminMediaUsage> & Pick<AdminMediaUsage, 'entityType'>) {
  return {
    kind: 'campaign cover',
    entityId: `${overrides.entityType}-1`,
    title: 'Kits',
    status: 'published',
    public: true,
    description: 'The cover of campaign “Kits”',
    ...overrides,
  } satisfies AdminMediaUsage;
}

const image = (usages: AdminMediaUsage[], extra: Partial<AdminMediaDetail> = {}) => ({
  ...IMAGE,
  usages,
  ...extra,
});

beforeAll(() => {
  // jsdom lacks the pointer-capture and scrolling calls Radix Select makes.
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

beforeEach(() => {
  markInteractedForTests();
  updateMedia.mockReset();
  deleteMedia.mockReset();
  router.push.mockReset();
  router.refresh.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('MediaDetailPanel: where the image is used', () => {
  it('links each use to its record’s admin page, an impact update to its parent', () => {
    render(
      <MediaDetailPanel
        item={image([
          use({
            entityType: 'campaign',
            entityId: 'c1',
            description: 'The cover of campaign “Kits”',
          }),
          use({
            entityType: 'program',
            entityId: 'p1',
            kind: 'programme cover',
            description: 'The cover of programme “Education”',
          }),
          use({
            entityType: 'product',
            entityId: 'pr1',
            kind: 'product image',
            status: 'active',
            description: 'The image of product “School kit”',
          }),
          use({
            entityType: 'blog',
            entityId: 'b1',
            kind: 'blog featured image',
            description: 'The featured image of blog post “Term begins”',
          }),
          use({
            entityType: 'event',
            entityId: 'e1',
            kind: 'event cover',
            description: 'The cover of event “Open day”',
          }),
          use({
            entityType: 'story',
            entityId: 's1',
            kind: 'story cover',
            description: 'The cover of story “Asha”',
          }),
          use({
            entityType: 'team_member',
            entityId: 't1',
            kind: 'team photo',
            description: 'The photo of team member “R. Das”',
          }),
          use({
            entityType: 'impact_update',
            entityId: 'i1',
            kind: 'impact cover',
            description: 'The cover of impact update “First term”',
            parentType: 'event',
            parentId: 'e9',
          }),
        ])}
      />,
    );

    const href = (name: string) => screen.getByRole('link', { name }).getAttribute('href');
    expect(href('The cover of campaign “Kits”')).toBe('/admin/campaigns/c1/edit');
    expect(href('The cover of programme “Education”')).toBe('/admin/programs/p1/edit');
    expect(href('The image of product “School kit”')).toBe('/admin/products/pr1');
    expect(href('The featured image of blog post “Term begins”')).toBe('/admin/blog/b1');
    expect(href('The cover of event “Open day”')).toBe('/admin/events/e1/edit');
    expect(href('The cover of story “Asha”')).toBe('/admin/stories/s1');
    expect(href('The photo of team member “R. Das”')).toBe('/admin/team/t1/edit');
    expect(href('The cover of impact update “First term”')).toBe('/admin/events/e9/edit');
  });

  it('lists an impact update with no parent without a link', () => {
    render(
      <MediaDetailPanel
        item={image([
          use({
            entityType: 'impact_update',
            kind: 'impact media',
            description: 'A photo, video or document of impact update “First term”',
          }),
        ])}
      />,
    );

    expect(
      screen.getByText('A photo, video or document of impact update “First term”'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /impact update/ })).toBeNull();
  });

  it('lists a kind of record it does not know without a link, rather than breaking the page', () => {
    // The API can ship a new place before the web knows its admin page.
    const unknown = {
      ...use({ entityType: 'campaign' }),
      entityType: 'newsletter',
      kind: 'newsletter header',
      description: 'The header of newsletter “November”',
    } as unknown as AdminMediaUsage;
    const unknownParent = {
      ...use({ entityType: 'impact_update', entityId: 'i1', kind: 'impact cover' }),
      description: 'The cover of impact update “First term”',
      parentType: 'partner',
      parentId: 'x1',
    } as unknown as AdminMediaUsage;
    // Not a record kind, though every object has it.
    const inherited = {
      ...use({ entityType: 'campaign', entityId: 'c9' }),
      entityType: 'constructor',
      description: 'The cover of something “Odd”',
    } as unknown as AdminMediaUsage;

    render(
      <MediaDetailPanel
        item={image([unknown, unknownParent, inherited, use({ entityType: 'campaign' })])}
      />,
    );

    const notice = screen.getByRole('status');
    expect(within(notice).getAllByRole('listitem')).toHaveLength(4);
    expect(within(notice).getByText('The header of newsletter “November”')).toBeInTheDocument();
    expect(within(notice).getByText('The cover of impact update “First term”')).toBeInTheDocument();
    expect(within(notice).getByText('The cover of something “Odd”')).toBeInTheDocument();
    // Only the use it knows is a link.
    expect(
      within(notice)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['The cover of campaign “Kits”']);
  });

  it('keys each use by record and place, so two places in one record are both listed', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <MediaDetailPanel
        item={image([
          use({ entityType: 'campaign', entityId: 'c1', kind: 'campaign cover' }),
          use({
            entityType: 'campaign',
            entityId: 'c1',
            kind: 'campaign gallery',
            public: false,
            description: 'A photo in the gallery of campaign “Kits” (staff only)',
          }),
        ])}
      />,
    );

    const notice = screen.getByRole('status');
    expect(within(notice).getAllByRole('listitem')).toHaveLength(2);
    // The API's sentence already says "(staff only)"; it is not repeated.
    expect(notice.textContent?.match(/staff only/g)).toHaveLength(1);
    expect(errors.mock.calls.flat().join(' ')).not.toMatch(/same key/);
  });

  it('shows the record’s status only when it is not on the site', () => {
    render(
      <MediaDetailPanel
        item={image([
          use({ entityType: 'campaign', entityId: 'c1', status: 'paused' }),
          use({
            entityType: 'blog',
            entityId: 'b1',
            kind: 'blog article image',
            status: 'draft',
            description: 'An image in blog post “Draft notes”',
          }),
          use({
            entityType: 'campaign',
            entityId: 'c2',
            status: 'archived',
            description: 'The cover of campaign “Old appeal”',
          }),
          use({
            entityType: 'product',
            entityId: 'pr1',
            kind: 'product image',
            status: 'inactive',
            description: 'The image of product “Old kit”',
          }),
          use({
            entityType: 'story',
            entityId: 's1',
            kind: 'story cover',
            status: 'published',
            description: 'The cover of story “Asha”',
          }),
        ])}
      />,
    );

    const item = (text: string) => screen.getByText(text).closest('li')!;
    expect(item('The cover of campaign “Kits”')).toHaveTextContent(
      /^The cover of campaign “Kits”$/,
    );
    expect(item('An image in blog post “Draft notes”')).toHaveTextContent('Draft');
    // The admin's own word for an archived record (StatusPill).
    expect(item('The cover of campaign “Old appeal”')).toHaveTextContent('Deleted');
    expect(item('The image of product “Old kit”')).toHaveTextContent('inactive');
    expect(item('The cover of story “Asha”')).toHaveTextContent(/^The cover of story “Asha”$/);
  });

  it('says why it cannot be deleted, and what to do, with no delete button', () => {
    render(<MediaDetailPanel item={image([use({ entityType: 'campaign' })])} />);

    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent(IN_USE);
    expect(notice).toHaveTextContent(/Remove it from these first, then delete it\.$/);
    expect(screen.queryByRole('button', { name: 'Delete this image' })).toBeNull();
  });

  it('offers the delete once nothing uses it', () => {
    render(<MediaDetailPanel item={image([])} />);

    expect(screen.queryByText(IN_USE)).toBeNull();
    expect(screen.getByRole('button', { name: 'Delete this image' })).toBeInTheDocument();
  });
});

describe('MediaDetailPanel: the visibility hint', () => {
  const hint = () => document.getElementById('visibility-hint');

  it('counts one place in the singular', () => {
    render(<MediaDetailPanel item={image([use({ entityType: 'campaign' })])} />);

    // "There", not "them": one place.
    expect(hint()).toHaveTextContent(
      "Used in 1 place on the site — it can't be made private until it's removed from there.",
    );
  });

  it('counts only the uses the site shows, in the plural', () => {
    render(
      <MediaDetailPanel
        item={image([
          use({ entityType: 'campaign', entityId: 'c1' }),
          use({ entityType: 'blog', entityId: 'b1', kind: 'blog featured image' }),
          use({ entityType: 'campaign', entityId: 'c2', kind: 'campaign gallery', public: false }),
        ])}
      />,
    );

    expect(hint()).toHaveTextContent(
      "Used in 2 places on the site — it can't be made private until it's removed from them.",
    );
  });

  it('is not shown for staff-only uses, or for a private image', () => {
    const { unmount } = render(
      <MediaDetailPanel
        item={image([use({ entityType: 'campaign', kind: 'campaign gallery', public: false })])}
      />,
    );
    expect(hint()).not.toHaveTextContent(/Used in/);
    unmount();

    render(
      <MediaDetailPanel
        item={image([use({ entityType: 'campaign', kind: 'campaign gallery', public: false })], {
          visibility: 'private',
          url: null,
        })}
      />,
    );
    expect(hint()).not.toHaveTextContent(/Used in/);
  });

  it('keeps "Private" selectable while the image is shown', () => {
    render(<MediaDetailPanel item={image([use({ entityType: 'campaign' })])} />);

    const visibility = screen.getByRole('combobox', { name: /Visibility/ });
    expect(visibility).toBeEnabled();
    fireEvent.keyDown(visibility, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: /Private/ })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});

describe('MediaDetailPanel: a refusal', () => {
  it('shows a refused make-private at the form, keeps what was chosen, and refreshes', async () => {
    const sent: FormData[] = [];
    updateMedia.mockImplementation(async (_prev: ActionState, data: FormData) => {
      sent.push(data);
      return {
        error: SHOWN,
        fieldErrors: { visibility: SHOWN },
      } satisfies ActionState;
    });
    const { container } = render(
      <MediaDetailPanel item={image([use({ entityType: 'campaign' })])} />,
    );

    const altText = screen.getByLabelText(/^Alt text/) as HTMLInputElement;
    fireEvent.change(altText, { target: { value: 'Children reading outdoors' } });
    const visibility = screen.getByRole('combobox', { name: /Visibility/ });
    fireEvent.keyDown(visibility, { key: 'ArrowDown' });
    fireEvent.click(screen.getByRole('option', { name: /Private/ }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    await act(async () => {
      fireEvent.submit(container.querySelector('form')!);
    });

    expect(sent).toHaveLength(1);
    expect(sent[0]!.get('visibility')).toBe('private');

    const banner = screen.getByRole('alert');
    expect(banner).toHaveTextContent(SHOWN);
    expect(document.activeElement).toBe(banner);
    expect(document.getElementById('visibility-error')).toHaveTextContent(SHOWN);
    expect(visibility).toHaveAttribute('aria-invalid', 'true');
    expect(visibility.getAttribute('aria-describedby')).toContain('visibility-error');

    // What was typed and chosen stays (docs/ui-feedback.md §2).
    expect(altText).toHaveValue('Children reading outdoors');
    expect(visibility).toHaveTextContent('Private');

    expect(router.refresh).toHaveBeenCalledTimes(1);
  });

  it('refreshes after a refused delete, with the API’s message as the banner', async () => {
    deleteMedia.mockResolvedValue({ error: IN_USE, fieldErrors: {} } satisfies ActionState);
    render(<MediaDetailPanel item={image([])} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete this image' }));
    const confirm = screen.getByRole('button', { name: 'Delete permanently' }).closest('form')!;
    await act(async () => {
      fireEvent.submit(confirm);
    });

    expect(deleteMedia).toHaveBeenCalledTimes(1);
    const banner = screen.getByRole('alert');
    expect(banner).toHaveTextContent(IN_USE);
    expect(document.activeElement).toBe(banner);
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('lists the uses once the refreshed page brings them', async () => {
    deleteMedia.mockResolvedValue({ error: IN_USE, fieldErrors: {} } satisfies ActionState);
    const { rerender } = render(<MediaDetailPanel item={image([])} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete this image' }));
    await act(async () => {
      fireEvent.submit(screen.getByRole('button', { name: 'Delete permanently' }).closest('form')!);
    });

    // What `router.refresh()` brings: a use added since the page was opened.
    rerender(<MediaDetailPanel item={image([use({ entityType: 'campaign', entityId: 'c1' })])} />);

    expect(screen.getByRole('link', { name: 'The cover of campaign “Kits”' })).toHaveAttribute(
      'href',
      '/admin/campaigns/c1/edit',
    );
    expect(screen.queryByRole('button', { name: 'Delete permanently' })).toBeNull();
  });

  it('says it once: the banner above says why, the notice lists the uses and what to do', async () => {
    deleteMedia.mockResolvedValue({ error: IN_USE, fieldErrors: {} } satisfies ActionState);
    const { rerender } = render(<MediaDetailPanel item={image([])} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete this image' }));
    await act(async () => {
      fireEvent.submit(screen.getByRole('button', { name: 'Delete permanently' }).closest('form')!);
    });
    rerender(<MediaDetailPanel item={image([use({ entityType: 'campaign', entityId: 'c1' })])} />);

    expect(screen.getAllByText(IN_USE)).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent(IN_USE);
    const notice = screen.getByRole('status');
    expect(notice).not.toHaveTextContent(IN_USE);
    expect(
      within(notice).getByRole('link', { name: 'The cover of campaign “Kits”' }),
    ).toBeVisible();
    expect(notice).toHaveTextContent(/Remove it from these first, then delete it\.$/);
  });

  it('keeps the notice whole after a refusal for another reason', async () => {
    const OTHER = 'This image is being changed. Try again in a moment.';
    deleteMedia.mockResolvedValue({ error: OTHER, fieldErrors: {} } satisfies ActionState);
    const { rerender } = render(<MediaDetailPanel item={image([])} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete this image' }));
    await act(async () => {
      fireEvent.submit(screen.getByRole('button', { name: 'Delete permanently' }).closest('form')!);
    });
    rerender(<MediaDetailPanel item={image([use({ entityType: 'campaign', entityId: 'c1' })])} />);

    expect(screen.getByRole('alert')).toHaveTextContent(OTHER);
    expect(screen.getByRole('status')).toHaveTextContent(IN_USE);
  });

  it('goes back to the library after a delete, without a refresh', async () => {
    deleteMedia.mockResolvedValue({ ok: true, redirectTo: '/admin/media' } satisfies ActionState);
    render(<MediaDetailPanel item={image([])} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete this image' }));
    await act(async () => {
      fireEvent.submit(screen.getByRole('button', { name: 'Delete permanently' }).closest('form')!);
    });

    expect(router.push).toHaveBeenCalledWith('/admin/media');
    expect(router.refresh).not.toHaveBeenCalled();
  });
});
