import { describe, expect, it } from 'vitest';

import {
  hasStory,
  splitStory,
  storyPlainParagraphs,
  storySource,
  type StoryPiece,
} from '../campaign-story';

/*
  A campaign's story read into an opening and chapters (owner, 2026-11-28):
  every heading starts a chapter card, the text before the first heading is the
  opening, and a story with no heading — every story written before — has no
  chapters at all, so the page keeps its "Why this campaign?" card.
*/

/** The text of a paragraph piece, or the kind of anything else, for short assertions. */
function describePiece(piece: StoryPiece): string {
  if (piece.kind === 'block') {
    return piece.block.type === 'paragraph' ? piece.block.text : piece.block.type;
  }
  if (piece.kind === 'quote') return `quote:${piece.text}${piece.name ? ` / ${piece.name}` : ''}`;
  return `image:${piece.text}`;
}

describe('splitStory', () => {
  it('reads a story with no heading as an opening and no chapters', () => {
    const story = splitStory('First paragraph.\n\nSecond paragraph.\n\nThird.');
    expect(story.chapters).toEqual([]);
    expect(story.opening.map(describePiece)).toEqual([
      'First paragraph.',
      'Second paragraph.',
      'Third.',
    ]);
    expect(hasStory(story)).toBe(true);
  });

  it('splits a story saved from a browser textarea (CRLF) into its paragraphs', () => {
    // How every story typed in the old admin textarea is stored.
    const story = splitStory('One.\r\n\r\nTwo.\r\n\r\nThree.');
    expect(story.opening.map(describePiece)).toEqual(['One.', 'Two.', 'Three.']);
  });

  it('starts a chapter at a heading that comes first, with no opening', () => {
    const story = splitStory('# A life of loss\n\nShe lost her husband in 2019.');
    expect(story.opening).toEqual([]);
    expect(story.chapters).toHaveLength(1);
    expect(story.chapters[0]!.heading).toBe('A life of loss');
    expect(story.chapters[0]!.pieces.map(describePiece)).toEqual(['She lost her husband in 2019.']);
  });

  it('keeps the text before the first heading as the opening, then one chapter per heading', () => {
    const story = splitStory(
      [
        'Sunita lives in Ranchi.',
        'She has three children.',
        '# A life of loss and unending responsibility',
        'Paragraph one.',
        '## Her only goal: the children’s future',
        'Paragraph two.',
        'Paragraph three.',
        '### A fundraiser to secure their tomorrow',
        'Paragraph four.',
      ].join('\n\n'),
    );

    expect(story.opening.map(describePiece)).toEqual([
      'Sunita lives in Ranchi.',
      'She has three children.',
    ]);
    // Every heading starts a chapter, whatever its level.
    expect(story.chapters.map((chapter) => chapter.heading)).toEqual([
      'A life of loss and unending responsibility',
      'Her only goal: the children’s future',
      'A fundraiser to secure their tomorrow',
    ]);
    expect(story.chapters.map((chapter) => chapter.pieces.map(describePiece))).toEqual([
      ['Paragraph one.'],
      ['Paragraph two.', 'Paragraph three.'],
      ['Paragraph four.'],
    ]);
  });

  it('keeps a heading exactly as written, and bold as Markdown for the renderer', () => {
    const story = splitStory('# her ONLY goal\n\nShe earns **₹150 a day** stitching.');
    expect(story.chapters[0]!.heading).toBe('her ONLY goal');
    expect(story.chapters[0]!.pieces.map(describePiece)).toEqual([
      'She earns **₹150 a day** stitching.',
    ]);
  });

  it('keeps a quote with the speaker’s name written after it, in any dash', () => {
    for (const nameLine of ['— Sunita Devi', '– Sunita Devi', '-- Sunita Devi', '—Sunita Devi']) {
      const story = splitStory(`# Her words\n\n> I want them to study.\n\n${nameLine}`);
      expect(story.chapters[0]!.pieces).toEqual([
        { kind: 'quote', text: 'I want them to study.', name: 'Sunita Devi' },
      ]);
    }
  });

  it('reads a one-item bulleted line after a quote as the name: the editor turns "- " into a list', () => {
    const story = splitStory('> I want them to study.\n\n- Sunita Devi, mother of three');
    expect(story.opening).toEqual([
      { kind: 'quote', text: 'I want them to study.', name: 'Sunita Devi, mother of three' },
    ]);
  });

  it('leaves a quote without a name, and does not take ordinary text after it as one', () => {
    const story = splitStory(
      [
        '> Words with no name.',
        'An ordinary paragraph after the quote.',
        '> Another quote.',
        '- one item\n- two items',
        '> A third quote.',
        `— ${'A very long line that is a paragraph, not a name. '.repeat(4)}`,
      ].join('\n\n'),
    );
    expect(story.opening.map(describePiece)).toEqual([
      'quote:Words with no name.',
      'An ordinary paragraph after the quote.',
      'quote:Another quote.',
      'list',
      'quote:A third quote.',
      `— ${'A very long line that is a paragraph, not a name. '.repeat(4).trim()}`,
    ]);
  });

  it('marks a paragraph of library images, so it can take the card’s width', () => {
    const story = splitStory(
      '# At the centre\n\n![Children with their kits](/uploads/kits.webp)\n\nText with ![an icon](/uploads/i.webp) inside.',
    );
    expect(story.chapters[0]!.pieces).toEqual([
      { kind: 'image', text: '![Children with their kits](/uploads/kits.webp)' },
      {
        kind: 'block',
        block: { type: 'paragraph', text: 'Text with ![an icon](/uploads/i.webp) inside.' },
      },
    ]);
  });

  it('drops a paragraph that is only an admin form label, as before', () => {
    const story = splitStory('Why This Campaign? (The Story)\n\nThe real story.');
    expect(story.opening.map(describePiece)).toEqual(['The real story.']);
    expect(hasStory(splitStory('Why This Campaign? (The Story)'))).toBe(false);
  });

  it('has no story when there is no text', () => {
    expect(hasStory(splitStory(''))).toBe(false);
    expect(hasStory(splitStory(null))).toBe(false);
    expect(hasStory(splitStory('   \n\n  '))).toBe(false);
  });
});

describe('storySource', () => {
  it('joins the page’s paragraphs back into the story as written', () => {
    expect(storySource(['# A heading', 'A paragraph.'])).toBe('# A heading\n\nA paragraph.');
    expect(splitStory(storySource(['# A heading', 'A paragraph.'])).chapters).toHaveLength(1);
  });
});

describe('storyPlainParagraphs', () => {
  it('gives plain words: no heading marks, bold markers, quote marks or images', () => {
    const story = splitStory(
      [
        'She earns **₹150 a day**.',
        '# A chapter',
        '> I want them to __study__.',
        '— Sunita Devi',
        '![A photograph](/uploads/a.webp)',
        'See [our programmes](/programs).',
      ].join('\n\n'),
    );
    const paragraphs = storyPlainParagraphs(story);
    expect(paragraphs).toEqual([
      'She earns ₹150 a day.',
      'I want them to study.',
      'See our programmes.',
    ]);
    for (const paragraph of paragraphs) expect(paragraph).not.toMatch(/[#*_>[\]!]/);
  });
});
