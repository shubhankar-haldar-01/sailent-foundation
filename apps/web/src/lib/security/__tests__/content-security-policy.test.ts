import { describe, expect, it } from 'vitest';

import { getVideoEmbedUrl } from '@/components/campaigns/campaign-gallery';

import { STRICT_TRANSPORT_SECURITY, contentSecurityPolicy } from '../content-security-policy';

const directive = (policy: string, name: string) =>
  policy
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name} `)) ?? '';

/** Phase 12: the site's CSP, which must keep Razorpay Checkout working. */
describe('contentSecurityPolicy', () => {
  const production = contentSecurityPolicy({ development: false, production: true });

  it('allows scripts only from this origin and Razorpay Checkout', () => {
    const scripts = directive(production, 'script-src');
    expect(scripts).toContain("'self'");
    expect(scripts).toContain('https://checkout.razorpay.com');
    expect(scripts.split(' ')).not.toContain('https:');
    expect(scripts.split(' ')).not.toContain('*');
    expect(scripts).not.toContain("'unsafe-eval'");
  });

  it("lets Razorpay's frame load and keeps the site out of anyone else's frames", () => {
    expect(directive(production, 'frame-src')).toContain('https://api.razorpay.com');
    expect(directive(production, 'frame-ancestors')).toBe("frame-ancestors 'none'");
    expect(directive(production, 'object-src')).toBe("object-src 'none'");
    expect(directive(production, 'base-uri')).toBe("base-uri 'self'");
    expect(directive(production, 'form-action')).toBe("form-action 'self'");
  });

  /*
    A campaign's YouTube or Vimeo video (owner, 2026-11-28): exactly the two
    player hosts the gallery builds, and nothing broader.
  */
  it('frames only the privacy-enhanced YouTube player and Vimeo for campaign videos', () => {
    const frames = directive(production, 'frame-src').split(' ');
    expect(frames).toContain('https://www.youtube-nocookie.com');
    expect(frames).toContain('https://player.vimeo.com');
    expect(frames).not.toContain('https://www.youtube.com');
    expect(frames).not.toContain('https://youtube.com');
    expect(frames).not.toContain('https:');
    expect(frames).not.toContain('*');
    // Each embed the gallery builds is one the policy allows.
    expect(getVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ')?.embedUrl).toMatch(
      /^https:\/\/www\.youtube-nocookie\.com\//,
    );
    expect(getVideoEmbedUrl('https://vimeo.com/76979871')?.embedUrl).toMatch(
      /^https:\/\/player\.vimeo\.com\//,
    );
  });

  it('upgrades insecure requests in production only', () => {
    expect(production).toContain('upgrade-insecure-requests');
    expect(contentSecurityPolicy({ development: false, production: false })).not.toContain(
      'upgrade-insecure-requests',
    );
  });

  it("adds 'unsafe-eval' for the development server only", () => {
    expect(
      directive(contentSecurityPolicy({ development: true, production: false }), 'script-src'),
    ).toContain("'unsafe-eval'");
  });

  it('sets a two-year HSTS with subdomains', () => {
    expect(STRICT_TRANSPORT_SECURITY).toBe('max-age=63072000; includeSubDomains');
  });
});
