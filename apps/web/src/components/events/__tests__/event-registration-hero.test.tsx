import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EventRegistrationHero } from '../event-registration-hero';
import { eventWhen } from '../events-query';
import { events } from '@/lib/mock/events';
import type { SailentEvent } from '@/lib/mock/types';

const event: SailentEvent = {
  ...events[0]!,
  title: 'Champaran Mahosutsav',
  venueName: 'Gaur Plaza',
  city: 'Gautam Buddha Nagar',
};

/*
  The event page's header as the story page's (owner, 2026-12-08: "now the
  event page event name in event detail page should be same design like
  stories detail page"): the photograph first, then the event's name centred
  under it — still the page's one h1 — then the date, time and place centred,
  and a hairline before the rest of the page.
*/
describe('EventRegistrationHero', () => {
  it('opens with the photograph, then the name centred under it as the h1', () => {
    const { container } = render(<EventRegistrationHero event={event} />);

    const section = container.querySelector('section')!;
    expect(section).toHaveAttribute('aria-labelledby', 'event-title');
    expect(section).toHaveClass('pt-6', 'lg:pt-8');

    const title = screen.getByRole('heading', { level: 1 });
    expect(title).toHaveAttribute('id', 'event-title');
    expect(title).toHaveTextContent('Champaran Mahosutsav');
    // The story title's look: the section title, centred, a step larger, with
    // the marigold stroke under the last word.
    expect(title).toHaveClass('text-center', 'text-h2', 'font-semibold', 'text-title-ink');
    expect(title.querySelector('svg')).not.toBeNull();

    // Nothing above the photograph: it is first, with no margin of its own.
    const shell = title.parentElement!;
    const photo = shell.firstElementChild!;
    expect(photo).not.toBe(title);
    expect(photo).toHaveClass('mt-0');
    expect(photo.nextElementSibling).toBe(title);
  });

  it('centres the date, time and place under the name, then draws a hairline', () => {
    render(<EventRegistrationHero event={event} />);
    const when = eventWhen(event);

    const title = screen.getByRole('heading', { level: 1 });
    const facts = title.nextElementSibling!;
    expect(facts).toHaveAttribute('data-event-facts');
    expect(facts.children).toHaveLength(3);
    expect(facts).toHaveTextContent(when.date);
    expect(facts).toHaveTextContent(when.time);
    expect(facts).toHaveTextContent('Gaur Plaza');
    expect(facts).toHaveTextContent('Gautam Buddha Nagar');
    // A centred row from 640px; on a phone one centred block, the facts one
    // under another with their icons in line — never the corners (the shared
    // facts row's `max-md:justify-between` is overridden up to 767px).
    expect(facts).toHaveClass(
      'max-md:justify-center',
      'md:justify-center',
      'max-sm:mx-auto',
      'max-sm:w-fit',
      'max-sm:flex-col',
      'max-sm:items-start',
    );

    const rule = facts.nextElementSibling!;
    expect(rule).toHaveAttribute('data-event-rule');
    expect(rule).toHaveClass('border-t');
    expect(rule).toHaveAttribute('aria-hidden', 'true');
  });
});
