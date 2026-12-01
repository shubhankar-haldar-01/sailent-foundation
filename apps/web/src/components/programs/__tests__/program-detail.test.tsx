import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ProgramAboutSection } from '../program-about-section';
import { ProgramCampaignsSection } from '../program-campaigns-section';
import { ProgramDetailHero } from '../program-detail-hero';
import { campaigns } from '@/lib/mock/campaigns';
import { programs } from '@/lib/mock/programs';
import type { Program } from '@/lib/mock/types';

/*
  The programme page after the unslop audit (owner, 2026-11-29: "yes"). Every
  word is the programme's own record: nothing typed in for Education, nothing
  invented for an empty field (decision A14), and only the real campaigns —
  the page used to show three hard-coded ones with made-up figures.
*/

const base: Program = { ...programs[0]!, activeCampaignCount: 1 };

function program(overrides: Partial<Program>): Program {
  return { ...base, ...overrides };
}

describe('ProgramDetailHero', () => {
  it('says what the record says, where it works, in sentence case, with one action', () => {
    render(
      <ProgramDetailHero
        hasCampaigns
        program={program({
          slug: 'education',
          name: 'Education',
          tagline: 'The tagline the admin wrote.',
          locations: [
            { district: 'Ranchi', state: 'Jharkhand' },
            { district: 'Gaya', state: 'Bihar' },
          ],
        })}
      />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Education' })).toBeInTheDocument();
    expect(screen.getByText('The tagline the admin wrote.')).toBeInTheDocument();
    // Not the sentence that used to be typed into the component for Education.
    expect(screen.queryByText(/build a brighter future/)).toBeNull();

    const places = screen.getByRole('list', { name: 'Where it works' });
    expect(
      within(places)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Ranchi, Jharkhand', '·Gaya, Bihar']);
    expect(screen.getByText('Program')).not.toHaveClass('uppercase');
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Explore campaigns/ })).toHaveAttribute(
      'href',
      '#campaigns',
    );
  });

  it('leaves out what the record does not hold, and the way to campaigns when there are none', () => {
    render(
      <ProgramDetailHero
        hasCampaigns={false}
        program={program({ tagline: '', shortDescription: '', locations: [] })}
      />,
    );

    expect(screen.queryByRole('list', { name: 'Where it works' })).toBeNull();
    expect(screen.queryByRole('link', { name: /Explore campaigns/ })).toBeNull();
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.nextElementSibling).toBeNull();
  });
});

describe('ProgramAboutSection', () => {
  it('shows the description, the challenge and the approach as written', () => {
    render(
      <ProgramAboutSection
        program={program({
          description: 'What the programme is.',
          problem: 'What it is up against.',
          approach: 'What it does about it.',
        })}
      />,
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'About this program' }),
    ).toBeInTheDocument();
    for (const text of [
      'What the programme is.',
      'What it is up against.',
      'What it does about it.',
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it('leaves out an empty part rather than inventing one (A14)', () => {
    const { container } = render(
      <ProgramAboutSection
        program={program({ description: '', problem: 'Only the challenge.', approach: '' })}
      />,
    );

    expect(screen.getByRole('heading', { level: 3, name: 'The challenge' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Our approach' })).toBeNull();
    expect(container).not.toHaveTextContent(/focuses on ensuring|sustainable solutions/);
  });

  it('is left out altogether when the record has none of the three', () => {
    const { container } = render(
      <ProgramAboutSection program={program({ description: '', problem: '', approach: '' })} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ProgramCampaignsSection', () => {
  it('shows exactly the campaigns it is given, never made-up ones', () => {
    const real = campaigns.slice(0, 1);
    render(<ProgramCampaignsSection program={program({ slug: 'education' })} campaigns={real} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'Campaigns supporting this program' }),
    ).toBeInTheDocument();
    expect(screen.getByText(real[0]!.title)).toBeInTheDocument();
    // The hard-coded "showcase" cards and their invented figures are gone.
    for (const title of ['After-school Learning Support', 'Improve Classroom Essentials']) {
      expect(screen.queryByText(title)).toBeNull();
    }
    expect(screen.queryByText('397')).toBeNull();
  });

  it('is left out when the programme has no campaigns, Education included', () => {
    const { container } = render(
      <ProgramCampaignsSection program={program({ slug: 'education' })} campaigns={[]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
