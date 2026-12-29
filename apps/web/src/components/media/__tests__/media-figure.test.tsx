import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MediaFigure } from '../media-frame';

/*
  No image caption on the public website (owner, 2026-12-07: "it should be not
  show in public website of the image caption"). The media library keeps an
  image's caption; a gallery figure — a story page's photographs — shows the
  photograph alone.
*/
describe('MediaFigure', () => {
  it('shows the photograph and never its caption', () => {
    const { container } = render(
      <MediaFigure
        media={{
          seed: 'story-gallery',
          alt: 'Children at a school kit handover',
          caption: 'Kits handed out in Ranchi.',
        }}
        aspect="photo"
      />,
    );
    expect(container.querySelector('figure')).not.toBeNull();
    expect(container.querySelector('figcaption')).toBeNull();
    expect(container).not.toHaveTextContent('Kits handed out in Ranchi.');
  });
});
