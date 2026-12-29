import { render, screen } from '@testing-library/react';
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
  it('is the photograph alone: no title above it, nothing under it', () => {
    const { container } = render(
      <ProgramDetailHero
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

    // No name above the photograph (owner, 2026-12-07: "remove the name from
    // the top of the that image"): the h1 is at the top of the About card.
    expect(screen.queryByRole('heading')).toBeNull();
    expect(container).not.toHaveTextContent('Education');
    // No line under the photo: neither the tagline nor the short description
    // in its place (owner, 2026-12-06: "remove the tagline from the programm").
    expect(screen.queryByText('The tagline the admin wrote.')).toBeNull();
    expect(screen.queryByText(program({}).shortDescription)).toBeNull();
    // Not the sentence that used to be typed into the component for Education.
    expect(screen.queryByText(/build a brighter future/)).toBeNull();

    // The places it works in stay in the record, off the page (owner,
    // 2026-12-06: "i dont want mention these data here in program details page").
    expect(screen.queryByRole('list', { name: 'Where it works' })).toBeNull();
    expect(screen.queryByText(/Ranchi|Jharkhand|Gaya|Bihar/)).toBeNull();
    // No "Program" badge (2026-12-06).
    expect(screen.queryByText('Program')).toBeNull();
    // No "Explore campaigns" button (owner, 2026-12-07: "remove this button
    // from the programm detail page"): no link or button at all.
    expect(screen.queryByRole('link', { name: /Explore campaigns/ })).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryAllByRole('button')).toHaveLength(0);

    // The photograph is the only thing in the page shell, with no margin of
    // its own above it: the shell's top padding is the gap to the site header.
    const shell = container.querySelector('[data-program-photo] > div')!;
    expect(shell).toHaveClass('@container', 'pt-6', 'lg:pt-8');
    expect(shell.children).toHaveLength(1);
    expect(shell.firstElementChild).toHaveClass('mt-0');
    expect(shell.firstElementChild).not.toHaveClass('mt-5');
    expect(shell.querySelector('img, [role="img"]')).not.toBeNull();
  });

  it('leaves out what the record does not hold', () => {
    const { container } = render(
      <ProgramDetailHero program={program({ tagline: '', shortDescription: '', locations: [] })} />,
    );

    expect(screen.queryByRole('list', { name: 'Where it works' })).toBeNull();
    expect(screen.queryByRole('link', { name: /Explore campaigns/ })).toBeNull();
    // The photograph, and nothing before or after it.
    const shell = container.querySelector('[data-program-photo] > div')!;
    expect(shell.children).toHaveLength(1);
    expect(container).toHaveTextContent(/^$/);
  });
});

describe('ProgramAboutSection', () => {
  it('opens the card with the programme name, centred, above a hairline', () => {
    const { container } = render(
      <ProgramAboutSection
        program={program({
          name: 'Women Empowerment',
          description: 'What the programme is.',
          problem: 'What it is up against.',
          approach: 'What it does about it.',
        })}
      />,
    );

    // Owner, 2026-12-07: "i want that program name in that card center top
    // with proper good design". The card's first line, centred, in the
    // section title's look with the marigold stroke under the last word.
    const card = container.querySelector('section > div > div')!;
    const name = card.firstElementChild!;
    expect(name).toHaveTextContent('Women Empowerment');
    expect(name).toHaveClass('text-center', 'text-h2', 'font-semibold', 'text-title-ink');
    expect(name.querySelector('svg')).not.toBeNull();
    // THE PAGE'S H1, since the title above the photograph was removed (owner,
    // 2026-12-07: "remove the name from the top of the that image"), with the
    // id the section falls back to; the card's own headings follow it.
    expect(name.tagName).toBe('H1');
    expect(name).toHaveAttribute('id', 'program-title');
    expect(screen.getByRole('heading', { level: 1 })).toBe(name);
    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'Women Empowerment',
      'About this program',
      'The challenge',
      'Our approach',
    ]);
    // The three titles a step bolder (owner, 2026-12-07: "the titles About
    // this program, The challenge, Our approach should be little bolder").
    expect(screen.getByRole('heading', { level: 2, name: 'About this program' })).toHaveClass(
      'text-h3',
      'font-medium',
    );
    for (const title of ['The challenge', 'Our approach']) {
      expect(screen.getByRole('heading', { level: 3, name: title })).toHaveClass(
        'text-h4',
        'font-semibold',
      );
    }
    // The section is still named by "About this program".
    expect(container.querySelector('section')).toHaveAttribute(
      'aria-labelledby',
      'program-about-heading',
    );
    // Then a hairline across the card, and the parts under it.
    expect(name.nextElementSibling).toHaveClass('border-t');
    expect(name.nextElementSibling).toContainElement(
      screen.getByRole('heading', { level: 2, name: 'About this program' }),
    );
  });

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

  it("keeps the name, the page's h1, when the record has none of the three", () => {
    const { container } = render(
      <ProgramAboutSection
        program={program({ name: 'Healthcare', description: '', problem: '', approach: '' })}
      />,
    );
    // The card used to be left out here; now the name is the page's one h1,
    // so the card stays with the name alone — no hairline, no empty parts,
    // nothing invented (A14).
    expect(screen.getByRole('heading', { level: 1, name: 'Healthcare' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(container.querySelector('[data-program-about-body]')).toBeNull();
    expect(container.querySelector('.border-t')).toBeNull();
    expect(container.querySelector('section')).toHaveAttribute('aria-labelledby', 'program-title');
    expect(container).toHaveTextContent(/^Healthcare$/);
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
    // No line under the title (owner, 2026-12-06).
    expect(screen.queryByText(/Support ongoing campaigns/)).toBeNull();
  });

  it('is left out when the programme has no campaigns, Education included', () => {
    const { container } = render(
      <ProgramCampaignsSection program={program({ slug: 'education' })} campaigns={[]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
