import path from 'node:path';

import type { NextConfig } from 'next';

import {
  STRICT_TRANSPORT_SECURITY,
  contentSecurityPolicy,
} from './src/lib/security/content-security-policy';
import { mediaRemotePatterns } from './src/lib/security/media-remote-patterns';
import {
  PERMISSIONS_POLICY,
  SCANNER_PERMISSIONS_POLICY,
  SCANNER_ROUTES,
} from './src/lib/security/permissions-policy';

/*
  Read when the server builds and starts. A production deployment sets
  APP_ENV=production, which turns on HSTS and upgrade-insecure-requests; local
  and E2E builds run over plain http and must not (Phase 12).
*/
const isProductionDeployment = process.env.APP_ENV === 'production';
const isDevelopmentServer = process.env.NODE_ENV === 'development';

/*
  The container build (apps/web/Dockerfile, Phase 14) sets NEXT_OUTPUT=standalone:
  a self-contained server (`server.js`) with only the files it needs, traced
  from the monorepo root. Local `next start` and the E2E suite are unchanged.
*/
const standalone = process.env.NEXT_OUTPUT === 'standalone';

const config: NextConfig = {
  reactStrictMode: true,
  ...(standalone
    ? { output: 'standalone' as const, outputFileTracingRoot: path.join(__dirname, '../..') }
    : {}),

  /*
    TEMPORARY — testing on other devices (owner, 2026-12-03 and 12-04): through
    a Cloudflare quick tunnel, and by this computer's network address
    ("instead of localhoast give me with ip addres"). The dev server refuses
    its own scripts and live-reload socket to any address but localhost, so
    the page shows but nothing on it works; this lets the tunnel's address and
    the private network ranges (a phone hotspot is 172.20.10.x, home Wi-Fi
    usually 192.168.x.x) load them. Development only (no effect on a
    production build). Remove when the testing is over: it widens who may
    request the dev server's files.
  */
  allowedDevOrigins: ['*.trycloudflare.com', '192.168.*.*', '10.*.*.*', '172.*.*.*'],

  // The design system is consumed as TypeScript source rather than a build
  // artefact, so a token change is visible without a rebuild step.
  transpilePackages: ['@sailent/ui', '@sailent/types', '@sailent/validation', '@sailent/config'],

  experimental: {
    optimizePackageImports: ['lucide-react'],
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },

  images: {
    // AVIF first, WebP fallback: bandwidth matters on the connections our
    // donors actually use.
    formats: ['image/avif', 'image/webp'],
    /*
      The media library's public bucket (Phase 13). `MEDIA_PUBLIC_BASE_URL` is
      the same value as the API's `R2_PUBLIC_BASE_URL`; unset, no remote image
      is allowed (as before), and library covers and gallery images cannot be
      rendered by next/image. Read at BUILD time; validated (Phase 14) — one
      exact host, no credentials, https in production — or the build fails.
    */
    remotePatterns: mediaRemotePatterns(process.env.MEDIA_PUBLIC_BASE_URL, {
      production: isProductionDeployment,
    }),
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          // Payment is allowed for Razorpay Checkout's frame only — see the module.
          { key: 'Permissions-Policy', value: PERMISSIONS_POLICY },
          // Phase 12: see the module for each directive.
          {
            key: 'Content-Security-Policy',
            value: contentSecurityPolicy({
              development: isDevelopmentServer,
              production: isProductionDeployment,
            }),
          },
          ...(isProductionDeployment
            ? [{ key: 'Strict-Transport-Security', value: STRICT_TRANSPORT_SECURITY }]
            : []),
        ],
      },
      /*
        The gate scanners need the camera (this site's own, nothing framed).
        Listed AFTER the site-wide rule: for the same header on the same path,
        Next.js sends the later value.
      */
      ...SCANNER_ROUTES.map((source) => ({
        source,
        headers: [{ key: 'Permissions-Policy', value: SCANNER_PERMISSIONS_POLICY }],
      })),
    ];
  },

  async redirects() {
    return [
      // Phase 0 merged /reports into /transparency to avoid two pages of PDFs
      // for the same audience. Phase 2 keeps ONE document library but moves it
      // to the shorter, more linkable /reports — which serves that reasoning
      // better. The old nested URL redirects so external links survive.
      { source: '/transparency/reports', destination: '/reports', permanent: true },
      // The general Donate page is gone (owner, 2026-11-29: "kindly remove the
      // donate page i dont want it"; chose "Campaigns list"): giving starts from a
      // campaign. Old links, posters and bookmarks land on the campaigns.
      { source: '/donate', destination: '/campaigns', permanent: true },
      // The general FAQ page is gone (owner, 2026-12-01: "dont want that faq page
      // remove"). Someone following an old link wanted an answer, so they land
      // where they can ask. A campaign's own FAQs stay on its page.
      { source: '/faq', destination: '/contact', permanent: true },
      // The Donation policy page is gone (owner, 2026-12-02: "remove this page
      // donation-policy"). Its subject — how gifts are taken, receipted and
      // claimed — is in the terms of use (§3–§5), where old links now land.
      { source: '/donation-policy', destination: '/terms', permanent: true },
    ];
  },
};

export default config;
