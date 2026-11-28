import type { Editor } from '@tiptap/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActionState } from '@/lib/admin/actions';
import type { AdminProgram } from '@/lib/admin/api';
import { STALE_EDIT_HINT } from '@/lib/admin/edit-fingerprint';
import { markInteractedForTests } from '@/lib/ui/reveal-result';

/*
  The campaign EDIT form when someone else saved first (owner, 2026-11-28).
  It carries the fingerprint the page was opened with, and a refused save keeps
  what was typed. After a success the programme and "Feature on the homepage"
  stay as saved, so the next save does not undo this one. The create form is
  unchanged: there is nothing to overwrite.
*/

const { updateCampaign } = vi.hoisted(() => ({ updateCampaign: vi.fn() }));
vi.mock('@/lib/admin/actions', () => ({
  createCampaign: vi.fn(),
  updateCampaign,
  uploadCampaignVideo: vi.fn(),
  uploadMediaDirect: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { CampaignForm } from '../campaign-form';

/** A fingerprint-shaped value: 43 characters of base64url. */
const fp = (seed: string) => seed.padEnd(43, 'A');
const OPENED = fp('opened');
const SAVED = fp('saved');
const NEWER = fp('newer');

const PROGRAMS: AdminProgram[] = [
  {
    id: 'program-1',
    title: 'Education',
    slug: 'education',
    shortDescription: null,
    category: null,
    categoryId: null,
    status: 'published',
    displayOrder: 0,
    campaignCount: 1,
    publishedAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
  {
    id: 'program-2',
    title: 'Health',
    slug: 'health',
    shortDescription: null,
    category: null,
    categoryId: null,
    status: 'published',
    displayOrder: 1,
    campaignCount: 0,
    publishedAt: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
  },
];

const CAMPAIGN = {
  id: 'campaign-1',
  title: 'School kits for Jharkhand',
  slug: 'school-kits-jharkhand',
  coverImage: null,
  shortDescription: 'Kits for 500 children.',
  description: 'The story as it was opened.',
  beneficiaryContext: null,
  fundUtilization: null,
  internalNotes: null,
  programId: 'program-1',
  categoryId: null,
  location: 'Ranchi',
  state: 'Jharkhand',
  fundraisingGoal: 50_000_00,
  beneficiaryTarget: 500,
  startDate: null,
  endDate: null,
  amountRaised: 0,
  presetAmounts: null,
  videoUrl: null,
  isFeatured: false,
  featuredOrder: null,
  editFingerprint: OPENED,
};

const CAMPAIGN_SENTENCE =
  'This campaign has been saved since you opened it, by someone else or in another tab.';

/** Saves still running; each is settled after its test (React entangles transitions). */
const running = new Set<(state: ActionState) => void>();
const sent: FormData[] = [];
const waiting: ((state: ActionState) => void)[] = [];

beforeAll(() => {
  // jsdom lacks the pointer-capture and scrolling calls Radix Select makes.
  Element.prototype.hasPointerCapture ??= () => false;
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.scrollIntoView ??= () => {};
});

beforeEach(() => {
  markInteractedForTests();
  sent.length = 0;
  waiting.length = 0;
  updateCampaign.mockReset();
  updateCampaign.mockImplementation(
    (_prev: ActionState, data: FormData) =>
      new Promise<ActionState>((resolve) => {
        sent.push(data);
        waiting.push(resolve);
        running.add(resolve);
      }),
  );
});

afterEach(async () => {
  await act(async () => {
    for (const settle of running) settle({});
  });
  running.clear();
});

async function finish(state: ActionState) {
  const settle = waiting.shift();
  expect(settle, 'a save to settle').toBeDefined();
  running.delete(settle!);
  await act(async () => {
    settle!(state);
  });
}

const hiddenFingerprint = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[name="expectedFingerprint"]');

/** The story as the form posts it: the article editor's Markdown. */
const storyField = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[type="hidden"][name="description"]');

/** Tiptap keeps its editor on the editable element (`dom.editor`). */
const editorOf = (element: HTMLElement) => (element as HTMLElement & { editor: Editor }).editor;

describe('CampaignForm: the edit form', () => {
  it('carries the fingerprint the page was opened with, not a newer render’s', () => {
    const { container, rerender } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} />,
    );
    expect(hiddenFingerprint(container)).toHaveValue(OPENED);

    // Another panel on the campaign page saved, and the page re-rendered.
    rerender(
      <CampaignForm programs={PROGRAMS} campaign={{ ...CAMPAIGN, editFingerprint: NEWER }} />,
    );
    expect(hiddenFingerprint(container)).toHaveValue(OPENED);
  });

  it('is refused and keeps what was typed, with the hint', async () => {
    const { container } = render(<CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} />);
    const title = screen.getByLabelText(/^Title/) as HTMLInputElement;
    // The story is written in the article editor (2026-11-28): typing in it is an
    // editor transaction, and the form posts its Markdown in the hidden `description`.
    const story = await screen.findByRole('textbox', { name: 'Campaign story' });
    const typed = 'The story as it was opened.\n\nA paragraph typed after opening the page.';

    fireEvent.change(title, { target: { value: 'School kits for every child' } });
    act(() => {
      const editor = editorOf(story);
      editor.commands.insertContentAt(editor.state.doc.content.size, {
        type: 'paragraph',
        content: [{ type: 'text', text: 'A paragraph typed after opening the page.' }],
      });
    });
    fireEvent.submit(container.querySelector('form')!);

    expect(updateCampaign).toHaveBeenCalledTimes(1);
    expect(sent[0]!.get('expectedFingerprint')).toBe(OPENED);
    expect(sent[0]!.get('description')).toBe(typed);
    await finish({ error: CAMPAIGN_SENTENCE, stale: true });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(CAMPAIGN_SENTENCE);
    expect(alert).toHaveTextContent(STALE_EDIT_HINT);
    expect(title).toHaveValue('School kits for every child');
    expect(story).toHaveTextContent('A paragraph typed after opening the page.');
    expect(storyField(container)).toHaveValue(typed);
    expect(hiddenFingerprint(container)).toHaveValue(OPENED);
  });

  it('after a success, carries what that save wrote', async () => {
    const { container } = render(<CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} />);
    fireEvent.submit(container.querySelector('form')!);

    await finish({ ok: true, fingerprint: SAVED });

    expect(hiddenFingerprint(container)).toHaveValue(SAVED);
  });

  it('after a success, keeps the saved programme and featuring, and the next save sends them', async () => {
    const { container, rerender } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} />,
    );
    const programme = () => screen.getByRole('combobox', { name: /Program/ });
    const featured = () =>
      screen.getByRole('checkbox', { name: /Feature on the homepage/ }) as HTMLInputElement;

    fireEvent.keyDown(programme(), { key: 'ArrowDown' });
    fireEvent.click(screen.getByRole('option', { name: 'Health' }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    fireEvent.click(featured());
    fireEvent.submit(container.querySelector('form')!);
    expect(sent[0]!.get('programId')).toBe('program-2');
    expect(sent[0]!.get('isFeatured')).toBe('on');

    await finish({ ok: true, fingerprint: SAVED });

    expect(programme()).toHaveTextContent('Health');
    expect(featured()).toBeChecked();

    // The revalidated page brings the saved campaign.
    rerender(
      <CampaignForm
        programs={PROGRAMS}
        campaign={{ ...CAMPAIGN, programId: 'program-2', isFeatured: true, editFingerprint: NEWER }}
      />,
    );
    expect(programme()).toHaveTextContent('Health');

    fireEvent.submit(container.querySelector('form')!);
    expect(sent[1]!.get('expectedFingerprint')).toBe(SAVED);
    expect(sent[1]!.get('programId')).toBe('program-2');
    expect(sent[1]!.get('isFeatured')).toBe('on');
  });
});

describe('CampaignForm: the create form', () => {
  it('is unchanged: it carries no fingerprint', () => {
    const { container } = render(<CampaignForm programs={PROGRAMS} />);
    expect(screen.getByRole('button', { name: 'Create campaign' })).toBeInTheDocument();
    expect(hiddenFingerprint(container)).toBeNull();
  });
});
