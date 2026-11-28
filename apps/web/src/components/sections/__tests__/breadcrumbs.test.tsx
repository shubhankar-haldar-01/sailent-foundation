import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Breadcrumbs } from '../breadcrumbs';

/*
  The visible trail and the BreadcrumbList JSON-LD come from the same entries.
  `endsAtParent` (2026-11-27, the blog article) stops the trail at the parent;
  every other page keeps the default, ending at the current page.
*/

function jsonLdItems(container: HTMLElement): unknown[] {
  const script = container.querySelector('script[type="application/ld+json"]')!;
  return (JSON.parse(script.textContent ?? '{}') as { itemListElement: unknown[] }).itemListElement;
}

const trail = () => screen.getByRole('navigation', { name: 'Breadcrumb' });

describe('Breadcrumbs', () => {
  it('by default ends at the current page, which is text and aria-current', () => {
    const { container } = render(
      <Breadcrumbs
        entries={[
          { name: 'Home', path: '/' },
          { name: 'Campaigns', path: '/campaigns' },
          { name: 'School kits', path: '/campaigns/school-kits' },
        ]}
      />,
    );

    expect(within(trail()).getAllByRole('link')).toHaveLength(2);
    const current = trail().querySelector('[aria-current="page"]');
    expect(current).toHaveTextContent('School kits');
    expect(jsonLdItems(container)).toHaveLength(3);
  });

  it('with endsAtParent, makes every entry a link and none the current page', () => {
    const { container } = render(
      <Breadcrumbs
        entries={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]}
        endsAtParent
      />,
    );

    const links = within(trail()).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/blog']);
    expect(trail().querySelector('[aria-current]')).toBeNull();
    expect(jsonLdItems(container)).toHaveLength(2);
  });

  it('gives each link a 44px hit area on touch screens', () => {
    render(
      <Breadcrumbs
        entries={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]}
        endsAtParent
      />,
    );

    for (const link of within(trail()).getAllByRole('link')) {
      expect(link).toHaveClass('pointer-coarse:relative', 'pointer-coarse:touch-target');
    }
  });
});
