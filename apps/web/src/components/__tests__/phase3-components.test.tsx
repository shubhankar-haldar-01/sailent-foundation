import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Input,
  Textarea,
} from '@sailent/ui';

import { CampaignCard } from '@/components/campaigns/campaign-card';
import { campaigns } from '@/lib/mock/campaigns';

/*
  Visual polish Phase 3 (owner, 2026-11-21): the shared components' new
  states and shapes.
*/

describe('Input', () => {
  it('draws a fixed prefix inside the field, hidden from assistive tech', () => {
    render(<Input aria-label="Other amount" prefix="₹" />);
    const field = screen.getByRole('textbox', { name: 'Other amount' });
    expect(field).toHaveClass('pl-8');
    const prefix = screen.getByText('₹');
    expect(prefix).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the error state with aria-invalid and a red ring, and the valid state in teal', () => {
    const { rerender } = render(<Input aria-label="Email" hasError />);
    const field = screen.getByRole('textbox', { name: 'Email' });
    expect(field).toHaveAttribute('aria-invalid', 'true');
    // Red on focus too: a red border and a red halo (the halo replaced the 2px
    // outline on 2026-12-02).
    expect(field).toHaveClass('border-destructive');
    expect(field.className).toContain('focus-visible:ring-destructive/15');
    expect(field.className).not.toContain('focus-visible:ring-primary');

    rerender(<Input aria-label="Email" isValid />);
    const valid = screen.getByRole('textbox', { name: 'Email' });
    expect(valid).not.toHaveAttribute('aria-invalid');
    expect(valid).toHaveClass('border-success');
  });

  // A field marked invalid only through `aria-invalid` (what `fieldErrorProps`
  // passes, as the checkout does) is drawn red too (2026-12-02).
  it('draws the red state for aria-invalid alone, on Input and Textarea', () => {
    render(
      <>
        <Input aria-label="Email" aria-invalid />
        <Textarea aria-label="Message" aria-invalid="true" />
      </>,
    );
    for (const name of ['Email', 'Message']) {
      const field = screen.getByRole('textbox', { name });
      expect(field).toHaveClass('border-destructive');
      expect(field.className).toContain('focus-visible:ring-destructive/15');
    }
  });

  it('an error outranks valid: no teal, no check mark', () => {
    const { container } = render(<Input aria-label="PAN" hasError isValid />);
    expect(screen.getByRole('textbox', { name: 'PAN' })).not.toHaveClass('border-success');
    expect(container.querySelector('svg')).toBeNull();
  });
});

describe('Accordion list variant', () => {
  it('puts every question in ONE card with divided rows, not a box each', () => {
    const { container } = render(
      <Accordion type="single" collapsible variant="list">
        <AccordionItem value="a">
          <AccordionTrigger>One?</AccordionTrigger>
          <AccordionContent>Yes.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Two?</AccordionTrigger>
          <AccordionContent>Yes.</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );
    const root = container.firstElementChild!;
    expect(root).toHaveAttribute('data-variant', 'list');
    expect(root).toHaveClass('rounded-xl', 'border');
    const rows = container.querySelectorAll('[data-accordion-item]');
    expect(rows).toHaveLength(2);
    expect(screen.getAllByRole('button')).toHaveLength(2);

    /*
      A hairline between the questions (2026-11-29, owner: "faq design are not
      seprated they are merge"): each row keeps its own bottom border and only
      the last drops it. Tailwind v4's `divide-y` draws a divider as the row's
      bottom border, so it is not combined with a `border-b-0` on every row,
      which is what removed every line.
    */
    for (const row of rows) expect(row).toHaveClass('border-b', 'border-border');
    expect(root).toHaveClass('[&>[data-accordion-item]:last-child]:border-b-0');
    expect(root.className).not.toMatch(/(^|\s)\[&>\[data-accordion-item\]\]:border-b-0/);
    expect(root).not.toHaveClass('divide-y');
  });
});

describe('Campaign card (simplified, AGENTS.md §11 item 2)', () => {
  const campaign = campaigns[0]!;

  it('keeps its figures, the labelled bar and one way to give — not in orange', () => {
    render(<CampaignCard campaign={campaign} />);
    expect(screen.getAllByRole('term')).toHaveLength(3);
    for (const term of ['Raised', 'Goal', 'Donors']) {
      expect(screen.getByText(term, { selector: 'dt' })).toBeInTheDocument();
    }
    expect(screen.getByRole('img', { name: /% of the ₹[\d,]+ goal raised/ })).toBeInTheDocument();
    const donate = screen.getByRole('link', { name: /Donate now/ });
    expect(donate).toHaveAttribute('href', `/campaigns/${campaign.slug}#give`);
    expect(donate).not.toHaveClass('bg-action');
  });

  /*
    No badges on the photograph (owner, 2026-11-27: "remove the status and
    programme badge from the campaign cards"). A closed campaign still says so
    through its button.
  */
  it('shows no programme tag, no status pill and no coloured icon discs', () => {
    const { container } = render(<CampaignCard campaign={campaign} />);
    expect(screen.queryByText(campaign.category!)).toBeNull();
    expect(screen.queryByText(/^Status:/)).toBeNull();
    expect(container.querySelector('[class*="bg-wash-"]')).toBeNull();
  });

  it('says a closed campaign is closed through its button, not a badge', () => {
    render(<CampaignCard campaign={{ ...campaign, status: 'completed' }} />);
    expect(screen.queryByRole('link', { name: /Donate now/ })).toBeNull();
    expect(screen.getByRole('link', { name: /See what happened/ })).toHaveAttribute(
      'href',
      `/campaigns/${campaign.slug}`,
    );
    expect(screen.queryByText(/^Status:/)).toBeNull();
  });
});
