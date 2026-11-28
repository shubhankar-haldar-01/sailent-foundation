import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CampaignAbout, hasAboutContent } from '../campaign-about';
import { campaigns } from '@/lib/mock/campaigns';
import type { Campaign } from '@/lib/mock/types';

/*
  "About this campaign" with the story in chapters (owner, 2026-11-28: the
  competitor's cards, "Video first"; then "Exactly like my picture": every line
  of a chapter card centred, and a small orange sparkle in its top-right
  corner). A story with no heading keeps the "Why this campaign?" card it
  always had.
*/

const base = campaigns[0]!;

/** `story` as the page receives it: the stored text split on blank lines. */
const asStory = (markdown: string) => markdown.split(/\n{2,}/);

const CHAPTERED = [
  'Sunita lives in a one-room home in **Ranchi**.',
  'Her three children walk six kilometres to school.',
  '# A life of loss and unending responsibility',
  'She lost her husband in 2019 and now earns **₹150 a day** stitching.',
  '> I don’t want them to stop studying because of me.',
  '— Sunita Devi',
  '![Sunita with her children](/uploads/sunita.webp)',
  '# Her only goal: the children’s future',
  'Every rupee goes to their schooling.',
  '# A fundraiser to secure their tomorrow',
  'Your gift buys a year of books.',
].join('\n\n');

function renderAbout(overrides: Partial<Campaign>) {
  const campaign = { ...base, ...overrides };
  return render(<CampaignAbout campaign={campaign} />);
}

const chapterCards = () =>
  screen
    .getAllByRole('article')
    .filter((article) => article.getAttribute('aria-labelledby')?.startsWith('about-chapter-'));

describe('a story with no headings (every story written before)', () => {
  it('stays one "Why this campaign?" card, its first paragraph the lead', () => {
    renderAbout({ story: ['First paragraph.', 'Second paragraph.', 'Third paragraph.'] });

    const why = screen.getByRole('article', { name: 'Why this campaign?' });
    const paragraphs = within(why).getAllByText(/paragraph\./);
    expect(paragraphs.map((p) => p.textContent)).toEqual([
      'First paragraph.',
      'Second paragraph.',
      'Third paragraph.',
    ]);
    expect(paragraphs[0]).toHaveClass('text-body-lg', 'font-medium');
    expect(paragraphs[1]).toHaveClass('text-body', 'text-muted-foreground-strong');
    expect(chapterCards()).toHaveLength(0);
  });

  it('draws bold as bold, not as asterisks', () => {
    renderAbout({ story: ['Kits cost **₹900** each.'] });
    const why = screen.getByRole('article', { name: 'Why this campaign?' });
    expect(within(why).getByText('₹900').tagName).toBe('STRONG');
    expect(why).not.toHaveTextContent('**');
  });
});

describe('a story with headings: the opening, then one card per chapter', () => {
  it('shows one card per heading, named by it, and no "Why this campaign?" card', () => {
    renderAbout({ story: asStory(CHAPTERED) });

    expect(chapterCards().map((card) => within(card).getByRole('heading').textContent)).toEqual([
      'A life of loss and unending responsibility',
      'Her only goal: the children’s future',
      'A fundraiser to secure their tomorrow',
    ]);
    expect(screen.queryByRole('article', { name: 'Why this campaign?' })).toBeNull();
  });

  it('shows the opening plainly, outside every card, before the chapters', () => {
    const { container } = renderAbout({ story: asStory(CHAPTERED) });

    const opening = container.querySelector<HTMLElement>('[data-story="opening"]')!;
    expect(opening).toHaveTextContent('Sunita lives in a one-room home in Ranchi.');
    expect(opening.closest('article')).toBeNull();
    // Plain, left-aligned text in the reading column, with no mark.
    expect(opening).toHaveClass('prose-measure');
    expect(opening.className).not.toMatch(/text-center/);
    expect(opening.querySelector('svg')).toBeNull();
    expect(
      opening.compareDocumentPosition(chapterCards()[0]!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('centres every line of a chapter: the heading, the paragraphs, the quote and its name', () => {
    renderAbout({ story: asStory(CHAPTERED) });

    for (const card of chapterCards()) {
      expect(within(card).getByRole('heading', { level: 3 })).toHaveClass('text-center');
      // The text's wrapper centres everything in it; nothing inside sets it back.
      const text = card.querySelector<HTMLElement>('h3 + div')!;
      expect(text).toHaveClass('text-center');
      expect(text.innerHTML).not.toMatch(/text-(left|start)/);
    }
    const [first] = chapterCards();
    expect(first!.querySelector('figure')!.closest('.text-center')).not.toBeNull();
  });

  it('marks each chapter with one sparkle, top right, in the Donate orange, hidden from screen readers', () => {
    renderAbout({ story: asStory(CHAPTERED) });

    for (const card of chapterCards()) {
      expect(card).toHaveClass('relative');
      // One mark and no other ornament: the sparkle is the card's only icon.
      const icons = card.querySelectorAll('svg');
      expect(icons).toHaveLength(1);
      const sparkle = icons[0]!;
      expect(sparkle).toHaveClass('lucide-sparkle', 'text-action', 'absolute', 'right-4', 'top-4');
      expect(sparkle).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('puts no mark on any other card', () => {
    // With chapters, the chapters are the section's only cards (no "Our goal"
    // since 2026-11-29).
    renderAbout({ story: asStory(CHAPTERED) });
    expect(screen.getAllByRole('article')).toEqual(chapterCards());

    renderAbout({ story: ['A story with no heading.'] });
    const why = screen.getByRole('article', { name: 'Why this campaign?' });
    expect(why.querySelector('.lucide-sparkle')).toBeNull();
    expect(why.querySelector('.text-center')).toBeNull();
  });

  it('is the white-to-cream wash, a hairline and 16px corners, with no shadow', () => {
    // The cream is the owner's one exception to "no warm surfaces" (2026-11-28).
    renderAbout({ story: asStory(CHAPTERED) });

    for (const card of chapterCards()) {
      expect(card).toHaveClass(
        'bg-gradient-to-br',
        'from-surface',
        'to-surface-cream',
        'border',
        'rounded-2xl',
      );
      expect(card.className).not.toMatch(/\bshadow/);
    }
  });

  it('draws bold, the quote with its speaker, and a library image', () => {
    renderAbout({ story: asStory(CHAPTERED) });
    const [first] = chapterCards();

    expect(within(first!).getByText('₹150 a day').tagName).toBe('STRONG');

    const figure = first!.querySelector('figure')!;
    expect(within(figure).getByText(/I don’t want them to stop studying/).tagName).toBe(
      'BLOCKQUOTE',
    );
    expect(figure.querySelector('figcaption')).toHaveTextContent('— Sunita Devi');
    // The article's quote: never italic.
    expect(figure.closest('[class]')!.className).not.toMatch(/\bitalic\b/);

    const image = within(first!).getByRole('img', { name: 'Sunita with her children' });
    expect(image).toHaveAttribute('src', '/uploads/sunita.webp');
    // A paragraph of images takes the card's width, not the reading measure.
    expect(image.closest('p')).toHaveAttribute('data-wide');
    expect(first).not.toHaveTextContent('**');
    expect(first).not.toHaveTextContent('#');
  });

  it('ends with the last chapter: no "Our goal" card (owner, 2026-11-29)', () => {
    const { container } = renderAbout({ story: asStory(CHAPTERED) });

    expect(screen.queryByRole('article', { name: 'Our goal' })).toBeNull();
    const cards = container.querySelectorAll('#campaign-about article');
    expect(cards[cards.length - 1]).toBe(chapterCards().at(-1));
  });

  it('puts the video first: it leads the section, before the opening and the chapters', () => {
    const { container } = renderAbout({
      story: asStory(CHAPTERED),
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });

    const slides = container.querySelectorAll('ul[aria-label$="gallery"] > li');
    // The video is the first slide; the photographs follow it.
    expect(slides[0]!.querySelector('iframe')).not.toBeNull();
    expect(slides.length).toBe(1 + base.gallery.length);

    const video = container.querySelector('iframe')!;
    const opening = container.querySelector('[data-story="opening"]')!;
    expect(video.compareDocumentPosition(opening) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      video.compareDocumentPosition(chapterCards()[0]!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('renders markup in a story as words, never as elements', () => {
    const { container } = renderAbout({
      story: asStory('# <img src=x onerror=alert(1)>\n\n<script>alert(1)</script>'),
    });
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img[src="x"]')).toBeNull();
    expect(chapterCards()[0]).toHaveTextContent('<script>alert(1)</script>');
  });

  it('counts a story told only in chapters as About content', () => {
    expect(
      hasAboutContent({
        ...base,
        story: ['# A chapter', 'Its text.'],
        videoUrl: null,
        products: [],
        goalAmount: 0,
        beneficiaryContext: '',
        beneficiariesReached: 0,
        documents: [],
        gallery: [],
      }),
    ).toBe(true);
  });
});

/*
  "What will your support provide?" removed (owner, 2026-11-29: "remove this
  section", "Both: admin box and public card"). The products stay listed, with
  their prices, under "Choose how you want to help".
*/
describe('no "What will your support provide?" card', () => {
  it('is not shown, though the campaign has products, with or without chapters', () => {
    expect(base.products.some((product) => product.status === 'active')).toBe(true);

    for (const story of [asStory(CHAPTERED), ['A story with no heading.']]) {
      const { unmount } = renderAbout({ story });
      expect(screen.queryByRole('article', { name: 'What will your support provide?' })).toBeNull();
      expect(screen.queryByText(/what will your support provide/i)).toBeNull();
      expect(screen.queryByRole('link', { name: 'See the items and their prices' })).toBeNull();
      // The section goes: media, then the story ("Our goal" went the same day).
      expect(screen.queryByRole('article', { name: 'Our goal' })).toBeNull();
      unmount();
    }
  });

  it('does not count products alone as About content', () => {
    expect(base.progress).toBeUndefined();
    const nothingElse = {
      ...base,
      story: [],
      videoUrl: null,
      goalAmount: 0,
      beneficiaryContext: '',
      beneficiariesReached: 0,
      documents: [],
      gallery: [],
    };
    expect(hasAboutContent(nothingElse)).toBe(false);
    const { container } = renderAbout(nothingElse);
    expect(container).toBeEmptyDOMElement();
  });

  it('does not count a goal, the people helped or who it serves as About content', () => {
    // They reached About only through "Our goal", removed on 2026-11-29.
    const figuresOnly = {
      ...base,
      story: [],
      videoUrl: null,
      products: [],
      goalAmount: 5_000_000,
      beneficiariesReached: 64,
      beneficiaryContext: 'Who the campaign serves.',
      documents: [],
      gallery: [],
    };
    expect(hasAboutContent(figuresOnly)).toBe(false);
    const { container } = renderAbout(figuresOnly);
    expect(container).toBeEmptyDOMElement();
  });
});
