// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  What a story save sends for its summary, and for "What it means": nothing.

  The story form lost its Summary field (owner, 2026-12-06: "do this for
  stories now", after events lost theirs). The API writes the fields it is
  sent, and `excerpt: null` CLEARS a stored summary — so if the action kept
  sending one, every save from the slimmer form would quietly wipe it. These
  pin that no summary is sent, from a new story or an edit, and not even when
  an old tab still posts the field. "What it means" (`impact`) went the same
  way on 2026-12-07 (owner: the story page's quote card that showed it,
  "remove this"; chose to remove the admin box too).
*/

vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { createStory, updateStory } from '../actions';

const fetchMock = vi.fn();

function ok(data: unknown) {
  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

/** The fields the story form submits today. */
function storyForm(extra: Record<string, string> = {}): FormData {
  const form = new FormData();
  const fields: Record<string, string> = {
    id: 'story-1',
    slug: 'sita-builds-a-future',
    title: 'How skills training helped Sita',
    challenge: 'Sita had skills but no way to earn from them.',
    intervention: 'A tailoring course linked to a local market.',
    journey: '',
    outcome: 'She now runs her own unit.',
    location: 'Ranchi, Jharkhand',
    ...extra,
  };
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return form;
}

/** The JSON body of the one API write the action made. */
function sentBody(): Record<string, unknown> {
  const write = fetchMock.mock.calls.find(([, init]) => init?.method && init.method !== 'GET');
  expect(write).toBeDefined();
  return JSON.parse(String(write![1].body)) as Record<string, unknown>;
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => ok({ id: 'story-1' }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('story save: no summary', () => {
  it('an update sends no summary, so a stored one is left as it was', async () => {
    await updateStory({}, storyForm());

    const body = sentBody();
    expect(body).not.toHaveProperty('excerpt');
    // The story itself still goes.
    expect(body).toMatchObject({
      title: 'How skills training helped Sita',
      challenge: 'Sita had skills but no way to earn from them.',
      outcome: 'She now runs her own unit.',
    });
  });

  it('a new story sends none either', async () => {
    await createStory({}, storyForm({ id: '' }));
    expect(sentBody()).not.toHaveProperty('excerpt');
  });

  it('ignores a summary posted by a tab opened before the field was removed', async () => {
    await updateStory({}, storyForm({ excerpt: 'An old tab’s summary.' }));
    expect(sentBody()).not.toHaveProperty('excerpt');
  });
});

describe('story save: no "What it means"', () => {
  it('an update sends none, so a stored one is left as it was', async () => {
    await updateStory({}, storyForm());
    expect(sentBody()).not.toHaveProperty('impact');
  });

  it('a new story sends none either', async () => {
    await createStory({}, storyForm({ id: '' }));
    expect(sentBody()).not.toHaveProperty('impact');
  });

  it('ignores one posted by a tab opened before the box was removed', async () => {
    await updateStory({}, storyForm({ impact: 'An old tab’s “What it means”.' }));
    expect(sentBody()).not.toHaveProperty('impact');
  });
});
