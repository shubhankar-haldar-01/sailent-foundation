'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '@sailent/ui';

import { RailPauseToggle } from '@/components/motion/rail-pause-toggle';

/** How long each slide shows before the next. */
export const SLIDE_INTERVAL_MS = 3000;

/**
 * The homepage hero's slides (owner, 2026-12-03: "admin csn select multiple
 * cmapign for the hero section and that will show in slides type"; of the
 * play/pause button, "remove this"; then "it should be automaticly slides",
 * and "make it in 3 second").
 *
 * ══════════════════════════════════════════════════════════════════════════
 * The slides arrive already rendered (server components, `HeroSection`); this
 * only decides which one shows. They share one grid cell, so the card is as
 * tall as the tallest and nothing below it moves when a slide changes.
 *
 * THEY MOVE ON THEIR OWN, every three seconds, and carry what that obliges —
 * the same terms as the Featured campaigns rail (AGENTS.md §11 item 3):
 *   • WCAG 2.2.2 (Level A) needs a way to stop anything that moves by itself
 *     for more than five seconds. The visible play/pause button was taken off
 *     at the owner's request, so the control is the rails' `RailPauseToggle`:
 *     in the page, read out by name, shown only when tabbed to. It is the
 *     first thing in the carousel, as the APG carousel pattern places it.
 *     Do not remove it.
 *   • A pointer over the carousel, or keyboard focus in it, holds the slide.
 *   • The arrows and dots move at once and restart the three seconds, so the
 *     slide chosen gets its full time.
 *   • `prefers-reduced-motion`: it never moves by itself (and no toggle).
 *   • A hidden tab or a hero scrolled out of view: it waits.
 *
 * Following the APG carousel pattern: the region is a "carousel", each slide
 * a labelled "slide" group ("2 of 4: …"); slides not showing are hidden from
 * assistive technology and cannot take focus (`inert`). Only a move the
 * visitor makes is announced — a slide that changes by itself is not, or a
 * screen reader would be talked over every three seconds. A short crossfade,
 * none under reduced motion.
 * ══════════════════════════════════════════════════════════════════════════
 */
export function HeroCarousel({
  slides,
  labels,
}: {
  slides: React.ReactNode[];
  /** One name per slide, for its label, its dot and the announcement. */
  labels: string[];
}) {
  const count = slides.length;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(0);
  /** What the live region says: set by the visitor's moves only. */
  const [said, setSaid] = React.useState('');
  /** The pause toggle's state: the visitor's own choice. */
  const [wanted, setWanted] = React.useState(true);
  /** Motion is welcome (no reduced-motion preference). Settled after mount. */
  const [motionOk, setMotionOk] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [onScreen, setOnScreen] = React.useState(true);

  const canPlay = count > 1 && motionOk;
  const playing = canPlay && wanted && !hovered && !focused && onScreen;

  const show = (index: number) => {
    const next = (index + count) % count;
    setActive(next);
    setSaid(`Slide ${next + 1} of ${count}: ${labels[next] ?? ''}`);
  };

  // Reduced motion, read in the browser (the server cannot know it).
  React.useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      setMotionOk(true);
      return;
    }
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setMotionOk(!query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  // A hidden tab, or the hero scrolled away: nobody is watching.
  React.useEffect(() => {
    const root = rootRef.current;
    let inView = true;
    const update = () => setOnScreen(inView && !document.hidden);
    document.addEventListener('visibilitychange', update);
    let observer: IntersectionObserver | undefined;
    if (root && typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(
        (entries) => {
          inView = entries.some((entry) => entry.isIntersecting);
          update();
        },
        { threshold: 0.25 },
      );
      observer.observe(root);
    }
    return () => {
      document.removeEventListener('visibilitychange', update);
      observer?.disconnect();
    };
  }, []);

  // One countdown per slide shown: a move by hand starts it afresh.
  React.useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setActive((current) => (current + 1) % count);
      // Quiet, and cleared so the visitor's next move is announced afresh.
      setSaid('');
    }, SLIDE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [playing, active, count]);

  return (
    <div
      ref={rootRef}
      data-hero-carousel=""
      data-playing={playing ? '' : undefined}
      className="relative"
      // A finger's tap is not a hover: on a phone a tap on a dot moves the
      // slide, and the slides go on from there.
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      // Keyboard focus only: a mouse click on an arrow focuses it too, and
      // that should not stop the slides for as long as the button keeps focus.
      onFocus={(event) => setFocused(isKeyboardFocus(event.target))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
    >
      <RailPauseToggle
        rail={{ canPlay, isPlaying: wanted && canPlay, toggle: () => setWanted((on) => !on) }}
        label="campaign slides"
        className="focus-visible:left-6 focus-visible:top-6 sm:focus-visible:left-7 sm:focus-visible:top-7"
      />

      <div className="border-border bg-surface shadow-elevated relative isolate grid overflow-hidden rounded-[1.25rem] border p-3 sm:p-4">
        {slides.map((slide, index) => {
          const showing = index === active;
          return (
            <div
              key={index}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}: ${labels[index] ?? ''}`}
              aria-hidden={showing ? undefined : true}
              inert={!showing}
              data-hero-slide={index}
              data-active={showing ? '' : undefined}
              className={cn(
                'transition-[opacity,visibility] duration-500 ease-out [grid-area:1/1] motion-reduce:transition-none',
                showing ? 'visible opacity-100' : 'pointer-events-none invisible opacity-0',
              )}
            >
              {slide}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => show(active - 1)}
          aria-label="Previous slide"
          className={CONTROL}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </button>
        <div role="group" aria-label="Choose a slide" className="flex items-center">
          {labels.map((label, index) => (
            <button
              key={index}
              type="button"
              onClick={() => show(index)}
              aria-label={`Slide ${index + 1}: ${label}`}
              aria-current={index === active ? 'true' : undefined}
              className="focus-visible:outline-ring group/dot grid h-11 w-7 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'h-2 rounded-full transition-all duration-300 motion-reduce:transition-none',
                  index === active
                    ? 'bg-primary w-5'
                    : 'bg-border-strong group-hover/dot:bg-muted-foreground w-2',
                )}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => show(active + 1)}
          aria-label="Next slide"
          className={CONTROL}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>

      {/* The slide a visitor moved to; nothing is said when the page opens or a slide changes by itself. */}
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}

/** Focus that arrived by keyboard (`:focus-visible`), not from a click. */
function isKeyboardFocus(target: EventTarget) {
  if (!(target instanceof Element)) return false;
  try {
    return target.matches(':focus-visible');
  } catch {
    return true;
  }
}

const CONTROL =
  'text-muted-foreground hover:text-primary hover:bg-primary/5 focus-visible:outline-ring grid size-11 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2';
