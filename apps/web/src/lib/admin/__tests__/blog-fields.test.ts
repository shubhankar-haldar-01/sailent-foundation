// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  What a blog save sends to the API.

  The blog form lost its URL, tags and search fields (owner, 2026-11-22). The
  API writes only the fields it is sent, but an empty tag list REPLACES a
  post's tags and a null SEO field clears it — so if the action kept sending
  them, every save from the slimmer form would quietly wipe what a post
  already holds. These pin that a field the form does not have is not sent,
  and that one it does have still is.
*/

vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { createBlogPost, updateBlogPost } from '../actions';

const fetchMock = vi.fn();

function ok(data: unknown) {
  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

/** Exactly the fields the blog form submits today. */
function blogForm(extra: Record<string, string> = {}): FormData {
  const form = new FormData();
  const fields: Record<string, string> = {
    id: 'post-1',
    previousSlug: 'stories-of-hope',
    featuredMediaId: '',
    title: 'Stories of hope',
    excerpt: 'A summary.',
    content: 'A body.',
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
  fetchMock.mockImplementation(async () => ok({ id: 'post-1' }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('blog save: only the fields the form has', () => {
  it('an update from the form sends no slug, tags or search fields', async () => {
    const result = await updateBlogPost({}, blogForm());
    expect(result).toEqual({ ok: true });

    const body = sentBody();
    for (const absent of ['slug', 'tags', 'metaTitle', 'metaDescription', 'canonicalUrl']) {
      expect(body).not.toHaveProperty(absent);
    }
    expect(body).toMatchObject({
      title: 'Stories of hope',
      excerpt: 'A summary.',
      content: 'A body.',
    });
  });

  it('a new post from the form sends none of them either', async () => {
    await createBlogPost({}, blogForm({ id: '' }));

    const body = sentBody();
    for (const absent of ['slug', 'tags', 'metaTitle', 'metaDescription', 'canonicalUrl']) {
      expect(body).not.toHaveProperty(absent);
    }
  });

  it('still sends a field a form does have, cleared ones included', async () => {
    await updateBlogPost(
      {},
      blogForm({ tags: 'Field notes, schools', metaTitle: '', canonicalUrl: '' }),
    );

    expect(sentBody()).toMatchObject({
      tags: ['Field notes', 'schools'],
      metaTitle: null,
      canonicalUrl: null,
    });
    expect(sentBody()).not.toHaveProperty('metaDescription');
  });
});
