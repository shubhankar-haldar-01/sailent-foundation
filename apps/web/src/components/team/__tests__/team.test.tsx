import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LeadershipCard } from '../leadership-card';
import { MemberCard } from '../member-card';
import { TeamDirectory } from '../team-directory';
import { teamMembers } from '@/lib/mock/team';

describe('Team Components', () => {
  // The page's photo banner holds the h1 since 2026-12-05 (`team/page.tsx`,
  // tested in `app/(public)/team/__tests__/page.test.tsx`); the directory is
  // the people only.
  it('is the people only: no heading of the page, and the grid "Meet our team" lands on', () => {
    render(<TeamDirectory initialMembers={teamMembers} />);

    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.queryByRole('navigation', { name: /Breadcrumb/i })).toBeNull();
    expect(document.getElementById('team-members')).not.toBeNull();
  });

  it('renders nothing when nobody but Leadership is on the team', () => {
    const { container } = render(
      <TeamDirectory initialMembers={teamMembers.filter((m) => m.department === 'Leadership')} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders LeadershipCard with image, name, and designation only', () => {
    const leader = teamMembers.find((m) => m.slug === 'shubhankar-haldar')!;
    render(<LeadershipCard member={leader} />);

    expect(
      screen.getByRole('heading', { level: 3, name: 'Shubhankar Haldar' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Co-Founder & Director')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Portrait of Shubhankar Haldar/i })).toBeInTheDocument();
    expect(screen.queryByText(/Passionate about technology/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('renders MemberCard with the portrait and the name under it, and nothing else', () => {
    const member = teamMembers.find((m) => m.slug === 'priya-mehta')!;
    render(<MemberCard member={member} />);

    expect(screen.getByRole('heading', { level: 3, name: 'Priya Mehta' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Portrait of Priya Mehta/i })).toBeInTheDocument();
    // Owner, 2026-11-22: every staff member is "Team", so no tag, no role, no
    // department and no responsibilities on the card.
    expect(screen.queryByText('Team')).not.toBeInTheDocument();
    expect(screen.queryByText('Programmes')).not.toBeInTheDocument();
    expect(screen.queryByText(/Handles content, storytelling/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('renders the team directory without leadership or department filters, with a search', () => {
    render(<TeamDirectory initialMembers={teamMembers} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Our team' })).toBeInTheDocument();
    // Leadership is on About, not here.
    expect(screen.queryByText('Shubhankar Haldar')).not.toBeInTheDocument();
    expect(screen.getByText('Priya Mehta')).toBeInTheDocument();

    // Owner, 2026-11-22: no department filters (everyone has the same role),
    // but the search stays.
    expect(screen.queryByRole('button', { name: /Programmes|Everyone/i })).not.toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search team members' })).toBeInTheDocument();
  });

  it('searches names only, and says so when nobody matches', () => {
    render(<TeamDirectory initialMembers={teamMembers} />);
    const search = screen.getByRole('searchbox', { name: 'Search team members' });

    fireEvent.change(search, { target: { value: 'karan' } });
    expect(screen.getByText('Karan Joshi')).toBeInTheDocument();
    expect(screen.queryByText('Priya Mehta')).not.toBeInTheDocument();

    // A word that is only in a bio or a department finds nobody: a card shows
    // only a name, so a match must be visible on it.
    fireEvent.change(search, { target: { value: 'storytelling' } });
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0);
    expect(screen.getByText(/No one on the team is called/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByText('Priya Mehta')).toBeInTheDocument();
  });

  it('shows twelve people at first, and the rest on request', () => {
    const staff = teamMembers.filter((m) => m.department !== 'Leadership');
    render(<TeamDirectory initialMembers={teamMembers} />);

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(Math.min(staff.length, 12));
    if (staff.length > 12) {
      fireEvent.click(screen.getByRole('button', { name: /Show more people/i }));
      expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(Math.min(staff.length, 24));
    } else {
      expect(screen.queryByRole('button', { name: /Show more people/i })).not.toBeInTheDocument();
    }
  });

  it('never shows somebody else’s portrait for a member without a photograph', () => {
    const member = {
      ...teamMembers.find((m) => m.slug === 'priya-mehta')!,
      name: 'Asha Rao',
      photo: { seed: 'team-asha-rao', alt: '' },
    };
    render(<MemberCard member={member} />);

    expect(screen.getByRole('img', { name: 'No photograph of Asha Rao' })).toHaveTextContent('AR');
    expect(document.querySelector('img')).toBeNull();
  });
});
