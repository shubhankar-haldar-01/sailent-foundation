'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, ChevronDown, Menu, UserRound, X } from 'lucide-react';
import { Button, cn } from '@sailent/ui';

import { primaryCta, primaryNav, siteConfig, type NavEntry } from '@/lib/site-config';
import { BrandLockup } from './brand-mark';
import { ThemeToggle } from './theme-toggle';
import { SOCIAL_ICONS } from './social-icons';

/**
 * Site header.
 *
 * Behaviour that matters more than the styling:
 *   • The bar's one button, from `sm` up, is "Login / Sign up" (owner
 *     request, 2026-10-08 — it replaced Donate there). There is no separate
 *     sign-up: a donor account is created by the first donation, so the
 *     button goes to /sign-in. A signed-in donor sees their initials instead
 *     (`accountSlot`). On a phone the bar shows only the brand, dark mode
 *     and the menu; inside the menu Donate is pinned to the foot of the
 *     screen, and "Login / Sign up" (or "My account") sits with Contact us
 *     in a panel under the pages.
 *   • Dropdowns open on hover AND on click, and close on Escape with focus
 *     returned — a hover-only menu is unusable by keyboard and on touch.
 *   • The mobile drawer traps nothing it should not: it locks body scroll,
 *     restores the scroll position on close, and closes on navigation.
 *   • The header condenses on scroll but never hides and reappears, which is
 *     disorienting and hides the donate action exactly when someone is
 *     scrolling to look for it.
 */
export function SiteHeader({
  accountSlot,
  signedIn = false,
  socialLinks = [],
}: {
  accountSlot?: React.ReactNode;
  /** A donor is signed in: the bar shows `accountSlot` rather than the login button. */
  signedIn?: boolean;
  /**
   * The organisation's social links, from Admin → Settings, for the foot of
   * the mobile menu. Passed in by the server layout; none means no row.
   */
  socialLinks?: { label: string; url: string }[];
}) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);
  /** The group open in the mobile menu — one at a time, as the design shows. */
  const [openGroup, setOpenGroup] = React.useState<string | null>(null);
  const drawerRef = React.useRef<HTMLDivElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [openMenu, setOpenMenu] = React.useState<string | null>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  React.useEffect(() => {
    setIsOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  // Lock body scroll while the drawer is open; restore position on close.
  React.useEffect(() => {
    if (!isOpen) return;
    const scrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    return () => {
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (openMenu) setOpenMenu(null);
      if (isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, openMenu]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

  const isGroupActive = (entry: NavEntry) =>
    isActive(entry.href) || (entry.children?.some((child) => isActive(child.href)) ?? false);

  /*
    THE PHONE MENU'S OWN "CURRENT PAGE".

    Its groups list their own links (`mobileChildren`), and one of those is
    also somewhere else: "Partner with us" shares /contact with the Contact us
    row under the groups. On that page the row marks the current page, and no
    group claims it. A page that has a top-level row of its own is never
    claimed by a group either.
  */
  const mobileChildrenOf = (entry: NavEntry) => entry.mobileChildren ?? entry.children ?? [];
  const isMobileChildActive = (href: string) => href !== '/contact' && isActive(href);
  const hasTopLevelRow = primaryNav.some((entry) => !entry.children && isActive(entry.href));
  const isMobileGroupActive = (entry: NavEntry) =>
    !hasTopLevelRow && mobileChildrenOf(entry).some((child) => isMobileChildActive(child.href));

  // On opening: open the group holding the current page, and put focus on the
  // close button so a keyboard or screen-reader user starts inside.
  React.useEffect(() => {
    if (!isOpen) return;
    setOpenGroup(
      primaryNav.find((entry) => entry.children && isMobileGroupActive(entry))?.label ?? null,
    );
    closeRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [isOpen]);

  const closeDrawer = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  /** Keep Tab inside the open menu: it covers the page, so nothing behind it is reachable. */
  const trapFocus = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab' || !drawerRef.current) return;
    const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled])',
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  /** Small delay on close so the pointer can travel from trigger to panel. */
  const scheduleClose = () => {
    closeTimer.current = setTimeout(() => setOpenMenu(null), 120);
  };
  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };

  return (
    <>
      <header
        className={cn(
          'print:hidden',
          // Pure white on the tinted page (owner decision, 2026-10-08), so the bar
          // stands apart from the content below it.
          // Once the page scrolls under it, the bar turns slightly translucent
          // with a blur and a hairline (visual polish Phase 3, 2026-11-21).
          'duration-(--duration-base) sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow]',
          isScrolled
            ? 'bg-surface/90 supports-[backdrop-filter]:bg-surface/80 border-border shadow-xs backdrop-blur-md'
            : 'bg-surface max-sm:border-border/60 border-transparent',
        )}
      >
        <div className="container-page md:h-18 flex h-16 items-center justify-between gap-2 md:gap-4 lg:max-xl:gap-2.5">
          {/* min-w-0 + a smaller type step at the narrowest widths: at 320px the
            logo and the action cluster together overflowed by a few pixels,
            and a wordmark that cannot shrink forces the page to scroll. */}
          <BrandLockup variant="header" tagline="always" />

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-0.5">
              {primaryNav.map((entry) => {
                const active = isGroupActive(entry);

                if (!entry.children) {
                  return (
                    <li key={entry.href}>
                      <Link
                        href={entry.href}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'text-caption xl:text-body-sm whitespace-nowrap rounded-md px-1.5 py-2 font-medium transition-colors xl:px-3',
                          'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2',
                          active
                            ? 'text-primary decoration-primary font-semibold underline decoration-2 underline-offset-[0.6rem]'
                            : 'text-foreground hover:text-primary',
                        )}
                      >
                        {entry.label}
                      </Link>
                    </li>
                  );
                }

                const menuId = `nav-menu-${entry.label.replace(/\s+/g, '-').toLowerCase()}`;
                const expanded = openMenu === entry.label;

                return (
                  <li
                    key={entry.label}
                    className="relative"
                    onMouseEnter={() => {
                      cancelClose();
                      setOpenMenu(entry.label);
                    }}
                    onMouseLeave={scheduleClose}
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={menuId}
                      onClick={() => setOpenMenu(expanded ? null : entry.label)}
                      className={cn(
                        'text-caption xl:text-body-sm inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-2 font-medium transition-colors xl:px-3',
                        'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2',
                        active
                          ? 'text-primary decoration-primary font-semibold underline decoration-2 underline-offset-[0.6rem]'
                          : 'text-foreground hover:text-primary',
                      )}
                    >
                      {entry.label}
                      <ChevronDown
                        className={cn('size-3.5 transition-transform', expanded && 'rotate-180')}
                        aria-hidden="true"
                      />
                    </button>

                    <div
                      id={menuId}
                      hidden={!expanded}
                      onMouseEnter={cancelClose}
                      onMouseLeave={scheduleClose}
                      className="absolute left-0 top-full w-72 pt-2"
                    >
                      <ul className="border-border bg-surface shadow-elevated rounded-lg border p-1.5">
                        {entry.children.map((child) => (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className={cn(
                                'hover:bg-muted block rounded-md px-3 py-2 transition-colors',
                                'focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2',
                              )}
                            >
                              <span className="text-body-sm block font-medium">{child.label}</span>
                              {child.description ? (
                                <span className="text-caption text-muted-foreground block">
                                  {child.description}
                                </span>
                              ) : null}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* No search icon in the bar (owner request, 2026-10-07). Search stays
            reachable from the menu and at /search. */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            {/* Light / dark (owner decision, 2026-10-07): before the login button from
              `sm` up; on a phone beside the menu button, at the menu icon's
              size and navy (owner request). */}
            <ThemeToggle
              className="max-sm:text-foreground max-sm:dark:text-foreground max-sm:size-11"
              iconClassName="max-sm:size-7 max-sm:[stroke-width:1.75]"
            />

            {/* Signed in: the donor's initials, supplied by the server (see
              `account-badge.tsx`). Otherwise a pill to sign in, matching the
              brand lockup's round mark; size, colour, focus ring and contrast
              come from the standard button. */}
            {signedIn ? (
              accountSlot
            ) : (
              <Button
                asChild
                size="md"
                // A quiet button: the header's loudest element must not outweigh
                // Donate (visual polish Phase 3, owner 2026-11-21).
                variant="outline"
                // Narrower beside the full nav at 1024–1279px, so the brand name keeps its room.
                className="hidden sm:inline-flex lg:max-xl:px-3.5"
              >
                <Link href="/sign-in" aria-current={isActive('/sign-in') ? 'page' : undefined}>
                  <UserRound className="size-4 lg:max-xl:hidden" aria-hidden="true" />
                  Login / Sign up
                </Link>
              </Button>
            )}

            <button
              ref={triggerRef}
              type="button"
              onClick={() => setIsOpen((open) => !open)}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
              className={cn(
                'inline-flex size-11 items-center justify-center rounded-lg lg:hidden',
                'max-sm:text-foreground max-sm:dark:text-foreground',
                'hover:bg-muted transition-colors',
                'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2',
              )}
            >
              {/* Always "Open menu": while the menu is open it covers this
                  button and has its own close button — two controls named
                  "Close menu" would be ambiguous. `aria-expanded` says which. */}
              <Menu
                className="size-5 max-sm:size-[1.875rem] max-sm:[stroke-width:1.6]"
                aria-hidden="true"
              />
              <span className="sr-only">Open menu</span>
            </button>
          </div>
        </div>
      </header>

      {/*
        ══════════════════════════════════════════════════════════════════════
        THE MOBILE MENU — full screen (owner, 2026-12-03, with a screenshot of
        the earlier one: "fix this design of the mobile view its not looking
        good and modern and elegant"). It replaces the owner's menu design of
        2026-10-07 (pills on 16px rows, a solid envelope, spread-out icons).

        Three tiers, so the eye knows at once what matters:
          • the pages — large, in the heading face, on hairline rows, each
            with an arrow; the current page in violet;
          • Login / Sign up (or My account) and Contact us — smaller, together
            in one soft panel, each with its icon in a small white disc;
          • the organisation's social links — the footer's round buttons, with
            the same left-to-right fill (item 47).
        Donate now is pinned to the foot of the screen, where a thumb rests,
        and stays there while the rest scrolls on a short phone.
        Opening, the rows rise in one after another (`rise-in`, 30ms apart);
        nothing moves under reduced motion.

        A SIBLING of the header, not inside it: the header's backdrop blur
        makes it the containing block for anything `fixed` within it, which
        would shrink this to the header's 64px. Rendered but hidden while
        closed, so the element stays stable for assistive technology; showing
        it again restarts the rise.

        It is a modal dialog while open: focus moves to its close button,
        Tab stays inside it, Escape closes it (the listener above) and focus
        goes back to the button that opened it. Body scroll is locked behind
        it by the effect above.
        ══════════════════════════════════════════════════════════════════════
      */}
      <div
        id="mobile-navigation"
        ref={drawerRef}
        hidden={!isOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        onKeyDown={trapFocus}
        className={cn(
          // Anchored to all four edges, not `h-dvh`: Chrome on an iPhone measured
          // the dynamic height before its toolbar collapsed, and the menu stopped
          // short of the screen's foot (owner, 2026-12-04: "remove the buttom
          // space").
          'bg-surface fixed inset-0 z-[60] flex-col overflow-y-auto overscroll-contain lg:hidden',
          isOpen ? 'flex' : 'hidden',
        )}
      >
        <div className="container-page flex h-16 shrink-0 items-center justify-between gap-3">
          <BrandLockup variant="header" tagline="always" />
          <button
            ref={closeRef}
            type="button"
            onClick={closeDrawer}
            className="bg-muted text-foreground hover:bg-primary/10 hover:text-primary focus-visible:outline-ring grid size-11 shrink-0 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <X className="size-5" strokeWidth={2} aria-hidden="true" />
            <span className="sr-only">Close menu</span>
          </button>
        </div>

        <nav aria-label="Mobile" className="container-page flex min-h-0 flex-1 flex-col pb-2 pt-1">
          {/*
            AS THE OWNER'S REFERENCE (2026-12-04: "here is the ref for what i
            needed in our hmaburger content text design with layout foont weight
            abnd all same"): each page a plain row — the word at 18px, 600, no
            arrow — over a hairline that runs the screen's full width (the list
            reaches past the page's side margin; the words stay in line with the
            logo). Rows about 56px, shorter on a short screen so it all fits.
          */}
          <ul className="-mx-4 flex flex-1 flex-col md:-mx-6">
            {primaryNav.map((entry, index) => {
              const children = entry.children ? mobileChildrenOf(entry) : null;
              // The current page — or, for a group, the one holding it.
              const current = children ? isMobileGroupActive(entry) : isActive(entry.href);
              const row = cn(
                // Reaching 12px into the gutter on each side, so the focus ring
                // clears the words while they stay in line with the logo.
                'text-body-lg flex h-full min-h-11 w-full items-center justify-between gap-4 px-4 text-left font-semibold transition-colors md:px-6',
                'focus-visible:outline-ring focus-visible:rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2',
                current ? 'text-primary' : 'text-foreground hover:text-primary',
              );

              if (!children) {
                return (
                  <li
                    key={entry.label}
                    className="rise-in border-border/70 flex max-h-14 min-h-11 flex-1 border-b"
                    style={riseStyle(index)}
                  >
                    <Link
                      href={entry.href}
                      aria-current={isActive(entry.href) ? 'page' : undefined}
                      onClick={() => setIsOpen(false)}
                      className={row}
                    >
                      {entry.label}
                    </Link>
                  </li>
                );
              }

              const expanded = openGroup === entry.label;
              const groupId = `mobile-group-${entry.label.replace(/\s+/g, '-').toLowerCase()}`;
              return (
                <li key={entry.label} className="rise-in" style={riseStyle(index)}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={groupId}
                    onClick={() => setOpenGroup(expanded ? null : entry.label)}
                    className={row}
                  >
                    {entry.label}
                    <ChevronDown
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className={cn(
                        'size-5 shrink-0 transition-transform motion-reduce:transition-none',
                        expanded && 'rotate-180',
                        current ? 'text-primary' : 'text-muted-foreground',
                      )}
                    />
                  </button>
                  <ul id={groupId} hidden={!expanded} className="flex flex-col pb-3">
                    {children.map((child) => (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          aria-current={isMobileChildActive(child.href) ? 'page' : undefined}
                          onClick={() => setIsOpen(false)}
                          className={cn(
                            'text-body -mx-3 flex min-h-11 items-center rounded-lg px-3 transition-colors',
                            'focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2',
                            isMobileChildActive(child.href)
                              ? 'text-primary font-medium'
                              : 'text-muted-foreground hover:text-primary',
                          )}
                        >
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </nav>

        {/*
          THE FOOT, pinned within a thumb's reach: Login / Sign up (or My
          account) and the social links on one row, then Donate now. "Contact
          us" is no longer in the menu (owner, 2026-12-04: "remove the contact
          us button"); the footer and the contact page still have it.
        */}
        <div className="bg-surface border-border/70 sticky bottom-0 shrink-0 border-t">
          <div className="container-page pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <div
              className="rise-in mb-3 flex flex-wrap items-center justify-between gap-2"
              style={riseStyle(primaryNav.length)}
            >
              <Link
                href={signedIn ? '/dashboard' : '/sign-in'}
                aria-current={isActive(signedIn ? '/dashboard' : '/sign-in') ? 'page' : undefined}
                onClick={() => setIsOpen(false)}
                className={cn(
                  'text-control inline-flex h-11 items-center gap-2.5 rounded-full pl-1.5 pr-4 font-medium transition-colors',
                  'focus-visible:outline-ring focus-visible:outline-2 focus-visible:outline-offset-2',
                  isActive(signedIn ? '/dashboard' : '/sign-in')
                    ? 'bg-primary/10 text-primary'
                    : 'bg-muted/70 text-foreground hover:bg-muted',
                )}
              >
                <span className="bg-surface text-primary shadow-xs grid size-8 shrink-0 place-items-center rounded-full">
                  <UserRound className="size-4" aria-hidden="true" />
                </span>
                {signedIn ? 'My account' : 'Login / Sign up'}
              </Link>

              {socialLinks.length > 0 ? (
                <ul aria-label="Follow us" className="flex items-center gap-2">
                  {socialLinks.map((link) => {
                    const Icon = SOCIAL_ICONS[link.label];
                    return (
                      <li key={link.label}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${siteConfig.name} on ${link.label}`}
                          className="border-border text-muted-foreground sweep-fill focus-visible:outline-ring touch-target relative grid size-10 place-items-center rounded-full border transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:transition-none"
                        >
                          {Icon ? (
                            <Icon className="size-4" aria-hidden="true" />
                          ) : (
                            <span aria-hidden="true" className="text-caption font-semibold">
                              {link.label.slice(0, 1)}
                            </span>
                          )}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>

            <Button
              asChild
              size="lg"
              variant="action"
              className="rise-in w-full"
              style={riseStyle(primaryNav.length + 1)}
            >
              <Link href={primaryCta.href} onClick={() => setIsOpen(false)}>
                {primaryCta.label}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

/** The menu's rows rise in one after another as it opens: 30ms apart, from 40ms. */
function riseStyle(step: number): React.CSSProperties {
  return { '--rise-delay': `${40 + step * 30}ms` } as React.CSSProperties;
}
