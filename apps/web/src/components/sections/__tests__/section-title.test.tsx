import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SectionHead } from '@/components/home/section-head';
import { SectionHeading } from '@/components/sections/section-heading';
import { SectionTitle } from '@/components/sections/section-title';

/*
  THE SECTION TITLE (owner, 2026-12-06: "the section heading should be look
  good and modern … align with website design"; chose "Echo the hero" and
  "Semibold 600"; AGENTS.md §11 item 60): Poppins 600 with the marigold
  hand-drawn stroke of the interior heroes under its last word.
*/

function strokeOf(heading: HTMLElement) {
  const strokes = heading.querySelectorAll('svg');
  expect(strokes).toHaveLength(1);
  return strokes[0]!;
}

describe('SectionTitle', () => {
  it('is a semibold h2 that reads as its words, with the stroke under the last one', () => {
    render(<SectionTitle id="t">Campaigns supporting this program</SectionTitle>);

    const heading = screen.getByRole('heading', {
      level: 2,
      name: 'Campaigns supporting this program',
    });
    expect(heading).toHaveAttribute('id', 't');
    expect(heading).toHaveClass('font-semibold', 'text-section');
    expect(heading).not.toHaveClass('font-normal');
    // The title ink, #303030 (owner, 2026-12-06).
    expect(heading).toHaveClass('text-title-ink');

    const stroke = strokeOf(heading);
    expect(stroke).toHaveAttribute('aria-hidden', 'true');
    expect(stroke).toHaveClass('text-highlight');
    expect(stroke.parentElement).toHaveTextContent(/^program$/);
  });

  it('underlines the last two words when the last is short', () => {
    render(<SectionTitle>Who runs it</SectionTitle>);
    const heading = screen.getByRole('heading', { name: 'Who runs it' });
    expect(strokeOf(heading).parentElement).toHaveTextContent(/^runs it$/);
  });

  it('underlines a one-word title whole', () => {
    render(<SectionTitle>FAQs</SectionTitle>);
    expect(strokeOf(screen.getByRole('heading', { name: 'FAQs' })).parentElement).toHaveTextContent(
      /^FAQs$/,
    );
  });

  it('keeps the caller’s colour and spacing, and can stand in as a placeholder', () => {
    render(
      <SectionTitle as="p" className="mt-2 text-white">
        Upcoming events
      </SectionTitle>,
    );
    const placeholder = screen.getByText(/Upcoming/).closest('p')!;
    expect(placeholder).toHaveClass('mt-2', 'text-white', 'font-semibold');
    // A band's own colour replaces the title ink rather than fighting it.
    expect(placeholder).not.toHaveClass('text-title-ink');
    expect(screen.queryByRole('heading')).toBeNull();
  });
});

describe('the shared section headers use it', () => {
  it('SectionHeading', () => {
    render(<SectionHeading id="s" title="Recent supporters" lead="People who gave." />);
    const heading = screen.getByRole('heading', { level: 2, name: 'Recent supporters' });
    expect(heading).toHaveClass('font-semibold');
    expect(strokeOf(heading).parentElement).toHaveTextContent(/^supporters$/);
  });

  // Owner, 2026-12-06: "the co header content are look same size font it
  // should lesser size": the line under a title is 14px, 16px from 1024px.
  it('sets the line under the title smaller than the title, one size everywhere', () => {
    render(<SectionHeading title="Stories from the ground" lead="Real stories." />);
    expect(screen.getByText('Real stories.')).toHaveClass('text-body-sm', 'lg:text-body');
    expect(screen.getByText('Real stories.')).not.toHaveClass('text-body');
  });

  it('SectionHead (the homepage bands)', () => {
    render(<SectionHead id="h" title="Stories of change" />);
    const heading = screen.getByRole('heading', { level: 2, name: 'Stories of change' });
    expect(heading).toHaveClass('font-semibold');
    expect(strokeOf(heading).parentElement).toHaveTextContent(/^change$/);
  });
});
