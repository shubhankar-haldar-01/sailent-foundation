import type { Editor } from '@tiptap/core';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActionState } from '@/lib/admin/actions';
import type { AdminMedia, AdminProgram } from '@/lib/admin/api';
import { markInteractedForTests } from '@/lib/ui/reveal-result';

/*
  The campaign story in the blog's editor (owner, 2026-11-28). The story is
  written with headings, bold, quotes and library images, and the form posts
  it as Markdown under the same `description` field as the old textarea — so
  the server action and the API are unchanged. The new-campaign form has the
  editor too.
*/

const { createCampaign, updateCampaign } = vi.hoisted(() => ({
  createCampaign: vi.fn(),
  updateCampaign: vi.fn(),
}));
vi.mock('@/lib/admin/actions', () => ({
  createCampaign,
  updateCampaign,
  uploadCampaignVideo: vi.fn(),
  uploadMediaDirect: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { CampaignForm } from '../campaign-form';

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
];

const STORED = 'Sunita lives in Ranchi.\r\n\r\nShe has three children.';

const CAMPAIGN = {
  id: 'campaign-1',
  title: 'School kits for Jharkhand',
  slug: 'school-kits-jharkhand',
  coverImage: null,
  shortDescription: 'Kits for 500 children.',
  description: STORED,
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
  editFingerprint: 'opened'.padEnd(43, 'A'),
};

const LIBRARY: AdminMedia[] = [
  {
    id: 'm1',
    storageKey: 'k1',
    url: '/uploads/sunita.webp',
    altText: 'Sunita with her children',
    caption: null,
    mimeType: 'image/webp',
    sizeBytes: 1000,
    width: 800,
    height: 600,
    visibility: 'public',
    createdAt: '2026-11-01T00:00:00.000Z',
  } as AdminMedia,
];

const storyField = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[type="hidden"][name="description"]');

const editorOf = (element: HTMLElement) => (element as HTMLElement & { editor: Editor }).editor;

const running = new Set<(state: ActionState) => void>();
const sent: FormData[] = [];
const waiting: ((state: ActionState) => void)[] = [];

beforeAll(() => {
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

describe('CampaignForm: the story', () => {
  it('is the article editor, labelled, with the chapters hint as its description', async () => {
    render(<CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} mediaOptions={LIBRARY} />);

    const story = await screen.findByRole('textbox', { name: 'Campaign story' });
    expect(story).toHaveAccessibleDescription(
      /Each heading \(choose “Heading” in the Paragraph menu\) starts a new card\. Text before the first heading opens the story\./,
    );
    expect(screen.getByRole('toolbar', { name: 'Formatting' })).toBeInTheDocument();
    // No textarea left for the story.
    expect(document.querySelector('textarea[name="description"]')).toBeNull();
  });

  it('posts the stored story unchanged when nobody edits it', async () => {
    const { container } = render(<CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} />);
    await screen.findByRole('textbox', { name: 'Campaign story' });

    fireEvent.submit(container.querySelector('form')!);
    expect(sent[0]!.get('description')).toBe(STORED);
  });

  it('posts a heading, bold and a library image as Markdown under `description`', async () => {
    const { container } = render(
      <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} mediaOptions={LIBRARY} />,
    );
    const story = await screen.findByRole('textbox', { name: 'Campaign story' });

    act(() => {
      const editor = editorOf(story);
      editor.commands.insertContentAt(editor.state.doc.content.size, [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Her only goal' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'She earns ' },
            { type: 'text', text: '₹150 a day', marks: [{ type: 'bold' }] },
            { type: 'text', text: '.' },
          ],
        },
      ]);
    });
    // The image comes from the Media library, through the toolbar.
    fireEvent.click(screen.getByRole('button', { name: 'Image from the Media library' }));
    fireEvent.click(
      await screen.findByRole('button', { name: /Insert: Sunita with her children/ }),
    );

    const markdown = [
      'Sunita lives in Ranchi.',
      'She has three children.',
      '# Her only goal',
      'She earns __₹150 a day__.',
      '![Sunita with her children](/uploads/sunita.webp)',
    ].join('\n\n');
    expect(storyField(container)).toHaveValue(markdown);

    fireEvent.submit(container.querySelector('form')!);
    expect(sent[0]!.get('description')).toBe(markdown);

    // A successful save resets the form; the story stays as saved.
    const settle = waiting.shift()!;
    running.delete(settle);
    await act(async () => settle({ ok: true, fingerprint: 'saved'.padEnd(43, 'A') }));
    expect(storyField(container)).toHaveValue(markdown);
  });

  it('is on the new-campaign form too, posting its Markdown under `description`', async () => {
    const { container } = render(<CampaignForm programs={PROGRAMS} mediaOptions={LIBRARY} />);
    const story = await screen.findByRole('textbox', { name: 'Campaign story' });
    expect(storyField(container)).toHaveValue('');

    act(() => {
      editorOf(story).commands.insertContent([
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'A chapter' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Its text.' }] },
      ]);
    });

    const data = new FormData(container.querySelector('form')!);
    expect(data.get('description')).toBe('# A chapter\n\nIts text.');
  });
});

/*
  Fields the owner removed from both campaign forms (2026-11-29): "What will
  your support provide?" ("remove this section", "Both: admin box and public
  card"), then "URL" and "Short description" ("remove this from admin side i
  dont want this"). None is shown or posted, so what each holds stays stored,
  untouched: the URL is made from the title when a campaign is created, and a
  campaign's line about itself is its story's first lines.
*/
describe('CampaignForm: no "What will your support provide?", "URL" or "Short description"', () => {
  it.each([
    ['the edit form', () => <CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} />],
    ['the new-campaign form', () => <CampaignForm programs={PROGRAMS} />],
  ])('none is on %s, and none is posted', async (_name, form) => {
    const { container } = render(form());
    await screen.findByRole('textbox', { name: 'Campaign story' });

    for (const label of [/what will your support provide/i, /^URL$/, /short description/i]) {
      expect(screen.queryByText(label)).toBeNull();
      expect(screen.queryByLabelText(label)).toBeNull();
    }
    const posted = new FormData(container.querySelector('form')!);
    for (const name of ['supportProvides', 'slug', 'shortDescription']) {
      expect(container.querySelector(`[name="${name}"]`)).toBeNull();
      expect(posted.has(name)).toBe(false);
    }
    // The title is still there, and still required.
    expect(screen.getByRole('textbox', { name: /^Title/ })).toBeRequired();
  });
});

/*
  "Show in the homepage hero" and its slide order (owner, 2026-12-03: "should
  be in the individual campaign only in campaign page", then "admin csn select
  multiple cmapign for the hero section and that will show in slides type").
*/
describe('CampaignForm: "Show in the homepage hero" and "Slide order"', () => {
  const tick = () =>
    screen.getByRole('checkbox', { name: 'Show in the homepage hero' }) as HTMLInputElement;
  const order = () =>
    screen.queryByRole('spinbutton', { name: 'Slide order' }) as HTMLInputElement | null;

  it('is on the new-campaign form, unticked, with no slide order, and posts neither', async () => {
    const { container } = render(<CampaignForm programs={PROGRAMS} />);
    await screen.findByRole('textbox', { name: 'Campaign story' });
    expect(tick().checked).toBe(false);
    expect(tick()).toHaveAccessibleDescription(/Several campaigns can be ticked/);
    expect(order()).toBeNull();
    const posted = new FormData(container.querySelector('form')!);
    expect(posted.has('isHero')).toBe(false);
    expect(posted.has('heroOrder')).toBe(false);
  });

  it('opens ticked for a hero campaign, with its slide order, and posts both', async () => {
    const { container } = render(
      <CampaignForm programs={PROGRAMS} campaign={{ ...CAMPAIGN, isHero: true, heroOrder: 2 }} />,
    );
    await screen.findByRole('textbox', { name: 'Campaign story' });
    expect(tick().checked).toBe(true);
    expect(order()!.value).toBe('2');
    const posted = new FormData(container.querySelector('form')!);
    expect(posted.get('isHero')).toBe('on');
    expect(posted.get('heroOrder')).toBe('2');
  });

  it('offers the slide order once ticked, and takes it away when unticked', async () => {
    const { container } = render(<CampaignForm programs={PROGRAMS} campaign={CAMPAIGN} />);
    await screen.findByRole('textbox', { name: 'Campaign story' });
    fireEvent.click(tick());
    expect(order()).not.toBeNull();
    fireEvent.change(order()!, { target: { value: '4' } });
    expect(new FormData(container.querySelector('form')!).get('heroOrder')).toBe('4');

    fireEvent.click(tick());
    expect(order()).toBeNull();
    expect(new FormData(container.querySelector('form')!).has('isHero')).toBe(false);
  });
});
