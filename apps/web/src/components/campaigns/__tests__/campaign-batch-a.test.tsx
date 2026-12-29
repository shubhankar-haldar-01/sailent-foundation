import { act, fireEvent, render, screen } from '@testing-library/react';
import { formatCurrency } from '@sailent/ui';
import * as React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CampaignAbout } from '../campaign-about';
import { cleanStory, isPlaceholderText } from '../campaign-copy';
import { MobileDonateBar } from '@/components/donations/mobile-donate-bar';
import { campaigns } from '@/lib/mock/campaigns';
import type { Campaign } from '@/lib/mock/types';

/*
  Visual polish Phase 4, batch A (2026-11-21): the campaign page.
*/

describe('placeholder and duplicate campaign text', () => {
  it('treats empty text and the admin form labels as placeholders', () => {
    expect(isPlaceholderText('')).toBe(true);
    expect(isPlaceholderText('  Why This Campaign? (The Story) ')).toBe(true);
    expect(isPlaceholderText('What Will Your Support Provide?')).toBe(true);
    expect(isPlaceholderText('Children walk 6 km to school.')).toBe(false);
  });

  /*
    The "mountain" case: the form's label saved as the story. (Its guard for
    "what support provides" went with that card on 2026-11-29, owner: "remove
    this section".)
  */
  it('drops the "mountain" case: the label as the story', () => {
    expect(cleanStory(['Why This Campaign? (The Story)'])).toEqual([]);
    expect(cleanStory(['What Will Your Support Provide?', 'Kits for 500 children.'])).toEqual([
      'Kits for 500 children.',
    ]);
  });
});

/*
  "Our goal" removed from About (owner, 2026-11-29: "remove this section").
  Its goal, raised, donors and progress stay on the donation card, and under
  the title on a phone; the people helped and who the campaign serves are no
  longer shown.
*/
describe('no "Our goal" card', () => {
  const base = campaigns[0]!;
  const build = (overrides: Partial<Campaign>) =>
    render(<CampaignAbout campaign={{ ...base, ...overrides }} />);

  it('shows no goal, raised, people helped, progress bar or who it serves', () => {
    build({ beneficiaryContext: 'Children in fourteen schools.', beneficiariesReached: 64 });
    expect(screen.queryByRole('article', { name: 'Our goal' })).toBeNull();
    expect(screen.queryByRole('img', { name: /goal raised/ })).toBeNull();

    const about = document.querySelector('#campaign-about')!;
    expect(about).toBeInTheDocument();
    for (const words of [/People helped/, /% raised/, 'Children in fourteen schools.']) {
      expect(about).not.toHaveTextContent(words);
    }
    expect(about).not.toHaveTextContent(formatCurrency(base.goalAmount));
  });

  it('is not replaced by a "Your impact" card', () => {
    build({});
    expect(screen.queryByRole('article', { name: 'Your impact' })).toBeNull();
  });
});

describe('the phone Donate bar', () => {
  let callback: IntersectionObserverCallback = () => {};
  afterEach(() => vi.unstubAllGlobals());

  function setup(total = 50000, onDonate?: () => void) {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: IntersectionObserverCallback) {
          callback = cb;
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );
    window.matchMedia = globalThis.matchMedia;
    window.scrollTo = vi.fn();
    function Harness() {
      const card = React.useRef<HTMLDivElement>(null);
      return (
        <>
          <div ref={card} tabIndex={-1} data-testid="card" />
          <MobileDonateBar target={card} total={total} onDonate={onDonate} />
        </>
      );
    }
    return render(<Harness />);
  }

  const visible = (on: boolean) =>
    act(() =>
      callback([{ isIntersecting: on } as IntersectionObserverEntry], {} as IntersectionObserver),
    );

  it('stays hidden while any of the card is on screen, and appears when it is not', () => {
    setup();
    const bar = screen.getByTestId('mobile-donate-bar');
    expect(bar).not.toBeVisible();
    visible(false);
    expect(bar).toBeVisible();
    visible(true);
    expect(bar).not.toBeVisible();
  });

  it('opens the checkout at once when the card would accept the gift (owner, 2026-12-03)', () => {
    const onDonate = vi.fn();
    setup(50000, onDonate);
    visible(false);
    // What it says is what it does: "Donate ₹500", no "Go to the donation card".
    const button = screen.getByRole('button', { name: 'Donate ₹500' });
    expect(button).toHaveClass('bg-action');
    fireEvent.click(button);
    expect(onDonate).toHaveBeenCalledTimes(1);
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(screen.getByTestId('card')).not.toHaveFocus();
  });

  it('without a gift the card would accept, names the total in the action orange and brings the card back with focus', () => {
    setup(50000);
    visible(false);
    const button = screen.getByRole('button', { name: 'Go to the donation card: Donate ₹500' });
    expect(button).toHaveClass('bg-action');
    fireEvent.click(button);
    expect(window.scrollTo).toHaveBeenCalled();
    expect(screen.getByTestId('card')).toHaveFocus();
  });
});
