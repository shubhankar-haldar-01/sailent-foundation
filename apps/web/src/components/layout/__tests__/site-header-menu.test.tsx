import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SiteHeader } from '@/components/layout/site-header';

// The phone menu (owner, 2026-12-03: "fix this design of the mobile view its
// not looking good and modern and elegant"): the pages large on hairline rows,
// Login / Contact us together in a panel, the social links as round buttons,
// Donate now pinned to the foot.

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));
vi.mock('next/image', () => ({
  default: ({ priority: _priority, ...props }: Record<string, unknown>) => (
    // eslint-disable-next-line @next/next/no-img-element -- a test stub standing in for next/image
    <img {...(props as React.ImgHTMLAttributes<HTMLImageElement>)} />
  ),
}));

const SOCIAL = [
  { label: 'Facebook', url: 'https://facebook.com/example' },
  { label: 'Instagram', url: 'https://instagram.com/example' },
];

function openMenu(props: Parameters<typeof SiteHeader>[0] = {}) {
  render(<SiteHeader {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
  return screen.getByRole('dialog', { name: 'Menu' });
}

beforeEach(() => {
  pathname = '/';
  // The menu restores the page's scroll position on closing; jsdom has no scrolling.
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

describe('the phone menu', () => {
  it('lists the pages in order as plain rows, and marks the current one', () => {
    pathname = '/stories/meera';
    const menu = openMenu();
    const nav = within(menu).getByRole('navigation', { name: 'Mobile' });
    const pages = within(nav)
      .getAllByRole('link')
      // The nav holds the page rows only (Login sits in the pinned foot).
      .filter((link) => link.closest('li')?.classList.contains('border-b'));
    expect(pages.map((link) => link.textContent)).toEqual([
      'Campaigns',
      'Programs',
      'Team',
      'Stories',
      'Events',
      'Blog',
      'About',
    ]);
    const stories = within(nav).getByRole('link', { name: 'Stories' });
    expect(stories).toHaveAttribute('aria-current', 'page');
    // As the owner's reference (2026-12-04): 18px at 600, no arrow, a full-width hairline.
    expect(stories).toHaveClass('text-primary', 'text-body-lg', 'font-semibold');
    expect(stories.querySelector('svg')).toBeNull();
    expect(stories.closest('li')).toHaveClass('border-b');
    expect(within(nav).getByRole('link', { name: 'Blog' })).not.toHaveAttribute('aria-current');
  });

  it('offers Login / Sign up at the foot (My account when signed in), and no Contact us', () => {
    // Owner, 2026-12-04: "kindly make all the content in same view dont want
    // the scroll also remove the contact us button".
    let menu = openMenu();
    const login = within(menu).getByRole('link', { name: 'Login / Sign up' });
    expect(login).toHaveAttribute('href', '/sign-in');
    expect(login.closest('.sticky')).not.toBeNull();
    expect(within(menu).queryByRole('link', { name: 'Contact us' })).toBeNull();
    document.body.innerHTML = '';

    menu = openMenu({ signedIn: true, accountSlot: <span>AB</span> });
    expect(within(menu).getByRole('link', { name: 'My account' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    expect(within(menu).queryByRole('link', { name: 'Login / Sign up' })).toBeNull();
  });

  it('shows the social links as round buttons beside Login, and no list without them', () => {
    let menu = openMenu({ socialLinks: SOCIAL });
    const list = within(menu).getByRole('list', { name: 'Follow us' });
    expect(list.closest('.sticky')).not.toBeNull();
    const facebook = within(menu).getByRole('link', { name: 'Sailent Foundation on Facebook' });
    expect(facebook).toHaveAttribute('href', 'https://facebook.com/example');
    expect(facebook).toHaveAttribute('target', '_blank');
    expect(facebook).toHaveClass('rounded-full', 'size-10', 'touch-target', 'sweep-fill');
    document.body.innerHTML = '';

    menu = openMenu();
    expect(within(menu).queryByRole('list', { name: 'Follow us' })).toBeNull();
  });

  it('pins Donate now to the foot of the menu, opening the campaigns', () => {
    const menu = openMenu();
    const donate = within(menu).getByRole('link', { name: /Donate now/ });
    expect(donate).toHaveAttribute('href', '/campaigns');
    expect(donate.closest('.sticky')).not.toBeNull();
  });

  it('opens with focus on Close menu, and closes with it', () => {
    const menu = openMenu();
    const close = within(menu).getByRole('button', { name: 'Close menu' });
    expect(close).toHaveFocus();
    fireEvent.click(close);
    expect(screen.queryByRole('dialog', { name: 'Menu' })).toBeNull();
  });
});
