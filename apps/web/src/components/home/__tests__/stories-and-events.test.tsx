import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { MediaFrameProps } from '@/components/media/media-frame';
import { events } from '@/lib/mock/events';
import { stories } from '@/lib/mock/stories';

/*
  "Stories of change" and "Upcoming events" share one homepage band: stories in
  two-thirds of the width, events in the last third. A column on its own takes
  the whole width (owner, 2026-11-29: "the corner side is completely empty, it's
  not aligned with the whole homepage" — with no upcoming events the stories
  kept their two-thirds and the right third of the band stood empty).
*/

const frames: MediaFrameProps[] = [];
vi.mock('@/components/media/media-frame', () => ({
  MediaFrame: (props: MediaFrameProps) => {
    frames.push(props);
    return <div data-testid="media-frame" />;
  },
}));

const { StoriesAndEvents } = await import('../stories-and-events');

const three = stories.slice(0, 3);
const someEvents = events.slice(0, 3);

function column(container: HTMLElement, name: 'stories' | 'events') {
  return container.querySelector<HTMLElement>(`[data-column="${name}"]`);
}

describe('StoriesAndEvents', () => {
  it('puts the stories in two-thirds and the events in the last third when it has both', () => {
    const { container } = render(<StoriesAndEvents stories={three} events={someEvents} />);

    expect(column(container, 'stories')).toHaveClass('lg:col-span-8');
    expect(column(container, 'events')).toHaveClass('lg:col-span-4');
    // The events are a stacked list beside the stories.
    expect(column(container, 'events')!.querySelector('ul')).toHaveClass('space-y-3.5');
  });

  it('spreads the stories across the whole width when there are no upcoming events', () => {
    frames.length = 0;
    const { container } = render(<StoriesAndEvents stories={three} events={[]} />);

    const storiesColumn = column(container, 'stories')!;
    expect(storiesColumn).toHaveClass('lg:col-span-12');
    expect(storiesColumn).not.toHaveClass('lg:col-span-8');
    expect(column(container, 'events')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Upcoming events' })).toBeNull();
    // Still three across, and their photographs fetched for the wider card.
    expect(storiesColumn.querySelector('ul')).toHaveClass('sm:grid-cols-3');
    expect(frames).toHaveLength(3);
    for (const frame of frames) expect(frame.sizes).toContain('400px');
  });

  it('spreads the events across the whole width, three across, when there are no stories', () => {
    const { container } = render(<StoriesAndEvents stories={[]} events={someEvents} />);

    const eventsColumn = column(container, 'events')!;
    expect(eventsColumn).toHaveClass('lg:col-span-12');
    expect(column(container, 'stories')).toBeNull();
    expect(eventsColumn.querySelector('ul')).toHaveClass(
      'grid',
      'sm:grid-cols-2',
      'lg:grid-cols-3',
    );
  });

  it('draws nothing when it has neither', () => {
    const { container } = render(<StoriesAndEvents stories={[]} events={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
