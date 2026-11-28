import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BreadcrumbData } from '../breadcrumb-data';

/*
  No visible breadcrumb trail on the public website (owner, 2026-11-29: "i dont
  want this navigation in public website"). The page's place in the site stays
  in its BreadcrumbList structured data, for search engines.
*/
describe('BreadcrumbData', () => {
  it('shows nothing, and gives search engines the trail', () => {
    const { container } = render(
      <BreadcrumbData
        entries={[
          { name: 'Home', path: '/' },
          { name: 'Campaigns', path: '/campaigns' },
          { name: 'School kits', path: '/campaigns/school-kits' },
        ]}
      />,
    );

    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    // Only the structured data: nothing a visitor sees.
    expect(Array.from(container.children).map((element) => element.tagName)).toEqual(['SCRIPT']);

    const script = container.querySelector('script[type="application/ld+json"]')!;
    const data = JSON.parse(script.textContent ?? '{}') as {
      '@type': string;
      itemListElement: { position: number; name: string }[];
    };
    expect(data['@type']).toBe('BreadcrumbList');
    expect(data.itemListElement.map((item) => [item.position, item.name])).toEqual([
      [1, 'Home'],
      [2, 'Campaigns'],
      [3, 'School kits'],
    ]);
  });
});
