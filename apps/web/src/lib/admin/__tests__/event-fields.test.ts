// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  What an event save sends for its programme.

  The event form lost its "Programme (Category)" field (owner, 2026-11-27).
  The API writes only the fields it is sent, and `programId: null` CLEARS an
  event's programme — so if the action kept sending it, every save from the
  slimmer form would quietly unlink an event that already belongs to one.
  These pin that the programme is never sent, from a new event or an edit, and
  not even when an old tab still posts the field.
*/

vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => 'staff-token' }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { createEvent, updateEvent } from '../actions';

const fetchMock = vi.fn();

function ok(data: unknown) {
  return new Response(JSON.stringify({ success: true, data }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

/** Exactly the fields the event form submits today. */
function eventForm(extra: Record<string, string> = {}): FormData {
  const form = new FormData();
  const fields: Record<string, string> = {
    id: 'event-1',
    slug: 'health-checkup-camp',
    title: 'Health checkup camp',
    description: 'Blood pressure and sugar tests.',
    startDate: '2026-12-20T09:30',
    endDate: '2026-12-20T14:00',
    registrationDeadline: '2026-12-19T18:00',
    venueName: 'Community centre',
    address: '12 Station Road',
    city: 'Motihari',
    state: 'Bihar',
    capacity: '60',
    isPaid: 'false',
    functions: '',
    coverImage: 'https://images.example.org/media/2026/11/camp.webp',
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
  fetchMock.mockImplementation(async () => ok({ id: 'event-1' }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('event save: no programme', () => {
  it('an update from the form sends no programId, so the event keeps its programme', async () => {
    const result = await updateEvent({}, eventForm());
    expect(result).toEqual({ ok: true });

    const body = sentBody();
    expect(body).not.toHaveProperty('programId');
    // The fields the form does have still go.
    expect(body).toMatchObject({
      title: 'Health checkup camp',
      venueName: 'Community centre',
      city: 'Motihari',
      capacity: 60,
    });
  });

  it('a new event from the form sends none either', async () => {
    await createEvent({}, eventForm({ id: '' }));

    expect(sentBody()).not.toHaveProperty('programId');
  });

  it('ignores a programme posted by a tab opened before the field was removed', async () => {
    await updateEvent({}, eventForm({ programId: 'e28d8b4e-2f15-4688-9d82-c2cb9bb88ef1' }));

    expect(sentBody()).not.toHaveProperty('programId');
  });
});

/*
  No summary (owner, 2026-12-06: "remove the summary section from the events and
  also from the public website"). The form has no field and the save sends no
  summary — not even an empty one, which would wipe a stored summary.
*/
describe('event save: no summary', () => {
  it('an update sends no summary, so a stored one is left as it was', async () => {
    await updateEvent({}, eventForm());
    expect(sentBody()).not.toHaveProperty('summary');
  });

  it('ignores a summary posted by a tab opened before the field was removed', async () => {
    await updateEvent({}, eventForm({ summary: 'An old tab’s summary.' }));
    expect(sentBody()).not.toHaveProperty('summary');
  });
});
