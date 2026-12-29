/**
 * The design tokens' colours as plain values, for output that cannot read a
 * CSS variable:
 *   • canvas drawings (the downloadable event pass);
 *   • Razorpay's checkout, which takes a hex for its theme;
 *   • `app/global-error.tsx`, which renders its own <html> without the
 *     stylesheet.
 *
 * Everything else uses the tokens in `packages/ui/src/styles/tokens.css`
 * (light theme values mirrored here; visual polish Phase 2, 2026-11-21;
 * violet from 2026-12-01, owner: "violet leads").
 * Change a colour there first, then here.
 */
export const BRAND_COLOURS = {
  /** The brand violet (`--brand-600`). */
  brand: '#6A3CC4',
  /** `--brand-700`. */
  brandHover: '#592BAB',
  /** `--brand-800`: brand text on the tint. */
  brandInk: '#4A268D',
  /** `--brand-50`. */
  brandTint: '#F8F5FF',
  /** `--brand-200`. */
  brandTintStrong: '#E0D2FF',
  /** The Donate orange (`--action`): Donate and the one conversion step only. */
  action: '#EB6A1F',
  /** `--foreground`: #303030 since 2026-12-06 (owner; was #181527). */
  text: '#303030',
  /** `--muted-foreground`. */
  textMuted: '#525263',
  /** `--neutral-500`: captions and icons. */
  textSubtle: '#707080',
  /** `--neutral-400`: faint marks only, never text. */
  textFaint: '#A0A0AE',
  /** `--neutral-700`. */
  textStrong: '#3E3D50',
  /** `--border`. */
  border: '#E6E5EC',
  /** `--border-strong`. */
  borderStrong: '#D3D3DC',
  /** `--background`. */
  page: '#FAF9FC',
  /** `--muted`. */
  sunken: '#F3F3F7',
  /** `--surface`. */
  surface: '#FFFFFF',
  /** `--success` (teal). */
  success: '#0F766E',
  /** `--success-subtle`. */
  successTint: '#E2F9F6',
  successBorder: '#A3E7DD',
  /** `--warning-subtle`. */
  warningTint: '#FEF3C7',
} satisfies Record<string, string>;
