// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
  The campaign video upload is the one admin server action that does its work
  on this server (it writes the file to disk) instead of through the API, so no
  API call checks the caller on its way. A server action is a public endpoint,
  and the staff cookie is readable JSON anyone can forge: before the fix, a
  POST with no session at all, or with a made-up cookie, wrote the file.

  These tests run the real permission check (`staffHolds`) against a stubbed
  API, and stub only the disk.
*/

const disk = vi.hoisted(() => ({
  existsSync: vi.fn(() => true),
  mkdirSync: vi.fn(),
  writeFileSync: vi.fn(),
}));
vi.mock('node:fs', () => disk);

const session = vi.hoisted(() => ({ token: null as string | null }));
vi.mock('@/lib/auth/session', () => ({ getAccessToken: async () => session.token }));
vi.mock('@/lib/api/forwarding', () => ({ requestForwardingHeaders: async () => ({}) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

import { uploadCampaignVideo } from '../actions';

const fetchMock = vi.fn();

/** What the API's `GET auth/me` answers for a valid staff token. */
function meResponse(permissions: string[]) {
  return new Response(
    JSON.stringify({ success: true, data: { id: 'staff-1', audience: 'staff', permissions } }),
    { status: 200, headers: { 'content-type': 'application/json' } },
  );
}

/** The first bytes of a real MP4: a 24-byte `ftyp` box (brand isom). */
const MP4_HEAD = new Uint8Array([
  0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d, 0, 0, 2, 0, 0x69, 0x73, 0x6f, 0x6d,
  0x6d, 0x70, 0x34, 0x31,
]);
/** The first bytes of a real WebM: the EBML header's ID. */
const WEBM_HEAD = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 0x01]);

function videoForm(
  bytes: Uint8Array<ArrayBuffer> = MP4_HEAD,
  name = 'clip.mp4',
  type = 'video/mp4',
): FormData {
  const form = new FormData();
  form.append('file', new File([bytes], name, { type }));
  return form;
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  disk.writeFileSync.mockReset();
  disk.mkdirSync.mockReset();
  session.token = null;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('uploadCampaignVideo: who may write to the disk', () => {
  it('refuses a caller with no session, without asking the API or touching the disk', async () => {
    const result = await uploadCampaignVideo(videoForm());

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/permission/i);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses a forged or expired token: the API is the judge, not the cookie', async () => {
    session.token = 'forged';
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({ success: false, error: { code: 'UNAUTHENTICATED', message: 'No.' } }),
        { status: 401 },
      ),
    );

    const result = await uploadCampaignVideo(videoForm());

    expect(result.ok).toBe(false);
    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/\/auth\/me$/);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses a staff member who cannot create or edit campaigns', async () => {
    session.token = 'valid';
    fetchMock.mockResolvedValue(meResponse(['donation.read', 'campaign.read']));

    const result = await uploadCampaignVideo(videoForm());

    expect(result.ok).toBe(false);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses when the API cannot be reached: it fails closed', async () => {
    session.token = 'valid';
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    const result = await uploadCampaignVideo(videoForm());

    expect(result.ok).toBe(false);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it.each(['campaign.create', 'campaign.update'])(
    'saves the video for a staff member holding %s',
    async (permission) => {
      session.token = 'valid';
      fetchMock.mockResolvedValue(meResponse([permission]));

      const result = await uploadCampaignVideo(videoForm());

      expect(result.ok).toBe(true);
      expect(result.url).toMatch(/^\/uploads\/videos\/campaign-video-\d+-[0-9a-f]{16}\.mp4$/);
      expect(disk.writeFileSync).toHaveBeenCalledTimes(1);
    },
  );

  it('does not hand the file system’s message, with its server paths, to the browser', async () => {
    session.token = 'valid';
    fetchMock.mockResolvedValue(meResponse(['campaign.update']));
    disk.writeFileSync.mockImplementation(() => {
      throw new Error(
        "EACCES: permission denied, open '/srv/app/apps/web/public/uploads/videos/x'",
      );
    });
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const result = await uploadCampaignVideo(videoForm());

    expect(result).toEqual({ ok: false, error: 'Failed to save the video file.' });
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});

/*
  MP4 or WebM only (owner, 2026-12-01: "you decide the size and format that
  will good fit"): the two that play in every current browser. The name, the
  stated type and the file's own first bytes must all agree.
*/
describe('uploadCampaignVideo: what it accepts', () => {
  beforeEach(() => {
    session.token = 'valid';
    fetchMock.mockResolvedValue(meResponse(['campaign.update']));
  });

  it('refuses a MOV from a phone, and says to export it as MP4', async () => {
    const result = await uploadCampaignVideo(
      videoForm(MP4_HEAD, 'IMG_0042.MOV', 'video/quicktime'),
    );

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/MP4 or WebM/);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses an OGG video', async () => {
    const result = await uploadCampaignVideo(videoForm(MP4_HEAD, 'clip.ogg', 'video/ogg'));

    expect(result.ok).toBe(false);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses a file named .mp4 whose content is not a video', async () => {
    const page = new TextEncoder().encode('<html><script>alert(1)</script></html>');
    const result = await uploadCampaignVideo(videoForm(page, 'clip.mp4', 'video/mp4'));

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not a playable MP4 or WebM/);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses a video over 100 MB', async () => {
    const form = videoForm();
    const file = form.get('file') as File;
    Object.defineProperty(file, 'size', { value: 100 * 1024 * 1024 + 1 });

    const result = await uploadCampaignVideo(form);

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/100 MB/);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('saves a WebM as .webm', async () => {
    const result = await uploadCampaignVideo(videoForm(WEBM_HEAD, 'clip.webm', 'video/webm'));

    expect(result.ok).toBe(true);
    expect(result.url).toMatch(/\.webm$/);
    expect(disk.writeFileSync).toHaveBeenCalledTimes(1);
  });

  it('names the stored file by its content, not by the name it arrived with', async () => {
    const result = await uploadCampaignVideo(videoForm(WEBM_HEAD, 'clip.mp4', 'video/mp4'));

    expect(result.ok).toBe(true);
    expect(result.url).toMatch(/\.webm$/);
  });
});

/*
  Edge cases (owner, 2026-12-01: "now test all the edge cases"): nothing but a
  real MP4 or WebM is ever written, whatever its name, type or size.
*/
describe('uploadCampaignVideo: edge cases', () => {
  beforeEach(() => {
    session.token = 'valid';
    fetchMock.mockResolvedValue(meResponse(['campaign.update']));
  });

  /** An MP4-style `ftyp` box with the given major brand. */
  const ftyp = (brand: string) =>
    new Uint8Array([
      0,
      0,
      0,
      20,
      0x66,
      0x74,
      0x79,
      0x70,
      ...[...brand].map((c) => c.charCodeAt(0)),
      0,
      0,
      0,
      0,
    ]);

  it('refuses a QuickTime MOV renamed .mp4 (its brand is "qt  ")', async () => {
    const result = await uploadCampaignVideo(videoForm(ftyp('qt  '), 'IMG_0042.mp4', 'video/mp4'));

    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/not a playable MP4 or WebM/);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it.each(['isom', 'mp42', 'M4V ', 'avc1'])('accepts an MP4 whose brand is "%s"', async (brand) => {
    const result = await uploadCampaignVideo(videoForm(ftyp(brand), 'clip.mp4', 'video/mp4'));
    expect(result.ok).toBe(true);
  });

  it('refuses a file too short to carry a video header', async () => {
    const result = await uploadCampaignVideo(
      videoForm(new Uint8Array([0, 0, 0, 24]), 'clip.mp4', 'video/mp4'),
    );

    expect(result.ok).toBe(false);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses an empty file', async () => {
    const result = await uploadCampaignVideo(
      videoForm(new Uint8Array([]), 'clip.mp4', 'video/mp4'),
    );

    expect(result).toEqual({ ok: false, error: 'Please choose a video file.' });
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses a form with no file at all', async () => {
    const result = await uploadCampaignVideo(new FormData());

    expect(result.ok).toBe(false);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses a name that is only ".mp4"', async () => {
    const result = await uploadCampaignVideo(videoForm(MP4_HEAD, '.mp4', 'video/mp4'));

    expect(result.ok).toBe(false);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses a double extension that ends in something else', async () => {
    const result = await uploadCampaignVideo(videoForm(MP4_HEAD, 'clip.mp4.exe', 'video/mp4'));

    expect(result.ok).toBe(false);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('refuses a stated type that is not a video, even with an .mp4 name and MP4 bytes', async () => {
    const result = await uploadCampaignVideo(videoForm(MP4_HEAD, 'clip.mp4', 'text/html'));

    expect(result.ok).toBe(false);
    expect(disk.writeFileSync).not.toHaveBeenCalled();
  });

  it('accepts no stated type when the name and bytes are an MP4', async () => {
    const result = await uploadCampaignVideo(videoForm(MP4_HEAD, 'clip.mp4', ''));
    expect(result.ok).toBe(true);
  });

  it('accepts an upper-case name, and stores it under a fresh lower-case name', async () => {
    const result = await uploadCampaignVideo(videoForm(MP4_HEAD, 'HOLIDAY CLIP.MP4', 'video/mp4'));

    expect(result.ok).toBe(true);
    expect(result.url).toMatch(/^\/uploads\/videos\/campaign-video-\d+-[0-9a-f]{16}\.mp4$/);
  });

  it('never uses the uploaded name in the stored path (no traversal)', async () => {
    const result = await uploadCampaignVideo(
      videoForm(MP4_HEAD, '../../../etc/passwd.mp4', 'video/mp4'),
    );

    expect(result.ok).toBe(true);
    const written = String(disk.writeFileSync.mock.calls[0]?.[0]);
    expect(written).not.toContain('passwd');
    expect(written).toMatch(/uploads[\\/]videos[\\/]campaign-video-\d+-[0-9a-f]{16}\.mp4$/);
  });

  it('keeps .m4v for an M4V file', async () => {
    const result = await uploadCampaignVideo(videoForm(ftyp('M4V '), 'clip.m4v', 'video/x-m4v'));
    expect(result.url).toMatch(/\.m4v$/);
  });

  it('accepts a video of exactly 100 MB', async () => {
    const form = videoForm();
    Object.defineProperty(form.get('file') as File, 'size', { value: 100 * 1024 * 1024 });

    const result = await uploadCampaignVideo(form);
    expect(result.ok).toBe(true);
  });

  it('gives each upload its own name, even two at once', async () => {
    // A fresh `auth/me` answer per call: one Response body can be read only once.
    fetchMock.mockImplementation(async () => meResponse(['campaign.update']));
    const [a, b] = await Promise.all([
      uploadCampaignVideo(videoForm()),
      uploadCampaignVideo(videoForm()),
    ]);

    expect(a.ok && b.ok).toBe(true);
    expect(a.url).not.toBe(b.url);
  });
});
