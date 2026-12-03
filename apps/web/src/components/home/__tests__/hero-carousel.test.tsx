import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HeroCarousel, SLIDE_INTERVAL_MS } from '@/components/home/hero-carousel';

// The homepage hero's slides (owner, 2026-12-03): the ticked campaigns, moving
// on their own ("it should be automaticly slides") with no visible play/pause
// button ("remove this") — so the WCAG 2.2.2 control is the rails' keyboard-only
// toggle, and hover, keyboard focus and reduced motion all hold it still.

const LABELS = ['Mobile health clinic', 'Clean water', 'School kits'];
const SLIDES = LABELS.map((label) => <p key={label}>{label} slide</p>);

let reducedMotion = false;

function renderCarousel() {
  return render(<HeroCarousel slides={SLIDES} labels={LABELS} />);
}

const slides = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<HTMLElement>('[aria-roledescription="slide"]'));
const activeIndex = (container: HTMLElement) =>
  slides(container).findIndex((slide) => slide.hasAttribute('data-active'));
const said = (container: HTMLElement) => container.querySelector('[aria-live="polite"]');
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
  reducedMotion = false;
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string) => ({
      matches: query.includes('reduce') ? reducedMotion : false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
});
afterEach(() => vi.useRealTimers());

describe('HeroCarousel', () => {
  it('shows the first slide; the others are hidden from assistive technology and focus', () => {
    const { container } = renderCarousel();
    const [first, second] = slides(container);
    expect(activeIndex(container)).toBe(0);
    expect(first).not.toHaveAttribute('aria-hidden');
    expect(second).toHaveAttribute('aria-hidden', 'true');
    expect(second).toHaveAttribute('inert');
    expect(second).toHaveAttribute('aria-label', '2 of 3: Clean water');
  });

  it('moves on by itself every three seconds, wrapping round, without announcing it', () => {
    const { container } = renderCarousel();
    wait(SLIDE_INTERVAL_MS - 1);
    expect(activeIndex(container)).toBe(0);
    wait(1);
    expect(activeIndex(container)).toBe(1);
    wait(SLIDE_INTERVAL_MS);
    expect(activeIndex(container)).toBe(2);
    wait(SLIDE_INTERVAL_MS);
    expect(activeIndex(container)).toBe(0);
    // A screen reader is not talked over every three seconds.
    expect(said(container)).toHaveTextContent('');
  });

  it('has no visible play/pause button, only the keyboard one (WCAG 2.2.2), and it stops and restarts the slides', () => {
    const { container } = renderCarousel();
    const pause = screen.getByRole('button', { name: 'Pause campaign slides' });
    // Hidden until tabbed to, like the Featured campaigns rail's.
    expect(pause).toHaveClass('sr-only', 'focus-visible:not-sr-only');

    fireEvent.click(pause);
    wait(SLIDE_INTERVAL_MS * 3);
    expect(activeIndex(container)).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: 'Play campaign slides' }));
    wait(SLIDE_INTERVAL_MS);
    expect(activeIndex(container)).toBe(1);
  });

  it('holds still while a mouse is over it, and goes on when it leaves', () => {
    const { container } = renderCarousel();
    const root = container.querySelector<HTMLElement>('[data-hero-carousel]')!;
    fireEvent.pointerEnter(root, { pointerType: 'mouse' });
    wait(SLIDE_INTERVAL_MS * 2);
    expect(activeIndex(container)).toBe(0);
    fireEvent.pointerLeave(root, { pointerType: 'mouse' });
    wait(SLIDE_INTERVAL_MS);
    expect(activeIndex(container)).toBe(1);
  });

  it('holds still while keyboard focus is inside it', () => {
    const { container } = renderCarousel();
    const next = screen.getByRole('button', { name: 'Next slide' });
    const matches = vi.spyOn(next, 'matches').mockImplementation(() => true);
    act(() => next.focus());
    wait(SLIDE_INTERVAL_MS * 2);
    expect(activeIndex(container)).toBe(0);
    act(() => next.blur());
    wait(SLIDE_INTERVAL_MS);
    expect(activeIndex(container)).toBe(1);
    matches.mockRestore();
  });

  it('never moves by itself under reduced motion, and then shows no pause control', () => {
    reducedMotion = true;
    const { container } = renderCarousel();
    wait(SLIDE_INTERVAL_MS * 3);
    expect(activeIndex(container)).toBe(0);
    expect(screen.queryByRole('button', { name: /pause|play/i })).toBeNull();
    // The arrows still work.
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(activeIndex(container)).toBe(1);
  });

  it('goes to the next, the previous and a chosen slide, wrapping at the ends, and says which', () => {
    const { container } = renderCarousel();
    // Nothing is said when the page opens.
    expect(said(container)).toHaveTextContent('');

    fireEvent.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(activeIndex(container)).toBe(2);
    expect(said(container)).toHaveTextContent('Slide 3 of 3: School kits');

    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(activeIndex(container)).toBe(0);

    const dot = screen.getByRole('button', { name: 'Slide 2: Clean water' });
    fireEvent.click(dot);
    expect(activeIndex(container)).toBe(1);
    expect(dot).toHaveAttribute('aria-current', 'true');
    expect(said(container)).toHaveTextContent('Slide 2 of 3: Clean water');
  });

  it('gives a slide chosen by hand its full three seconds', () => {
    const { container } = renderCarousel();
    wait(SLIDE_INTERVAL_MS - 1000);
    fireEvent.click(screen.getByRole('button', { name: 'Slide 3: School kits' }));
    wait(SLIDE_INTERVAL_MS - 1);
    expect(activeIndex(container)).toBe(2);
    wait(1);
    expect(activeIndex(container)).toBe(0);
  });

  it('fades between slides, but not under reduced motion', () => {
    const { container } = renderCarousel();
    expect(slides(container)[0]!.className).toMatch(/transition-\[opacity,visibility\]/);
    expect(slides(container)[0]!.className).toMatch(/motion-reduce:transition-none/);
  });
});
