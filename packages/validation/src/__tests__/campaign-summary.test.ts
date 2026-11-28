import { describe, expect, it } from 'vitest';

import {
  CAMPAIGN_STORY_HEAD,
  CAMPAIGN_SUMMARY_LENGTH,
  campaignStorySummary,
  isCampaignFormLabel,
} from '../index.js';

/*
  A campaign's summary is the first lines of its story (owner, 2026-11-29:
  "Story's first lines", when the "Short description" field left the admin).
*/

/** The local sample story's shape: an opening, then chapters with bold, quotes and names. */
const STORY = [
  'Every evening after her shift at a garment unit in Ranchi, Meena walks two streets to the community centre.',
  '',
  'She is one of thirty young people in the second cohort of this course.',
  '',
  '## A family that needed her to work',
  '',
  'Meena left college to earn **₹6,000 a month** stitching shirts.',
  '',
  '> I didn’t want to stop studying.',
  '',
  '— Meena',
].join('\r\n');

describe('campaignStorySummary', () => {
  it('is the opening, in plain words, cut on a word with an ellipsis', () => {
    const summary = campaignStorySummary(STORY)!;
    expect(summary).toBe(
      'Every evening after her shift at a garment unit in Ranchi, Meena walks two streets to the community centre. She is one of thirty young people in the second…',
    );
    expect(Array.from(summary).length).toBeLessThanOrEqual(CAMPAIGN_SUMMARY_LENGTH);
  });

  it('is the whole opening when it is short, with no ellipsis', () => {
    expect(campaignStorySummary('Kits for 500 children.\n\n## Why\n\nMore text.')).toBe(
      'Kits for 500 children.',
    );
  });

  it('does not run on into the next chapter once it has words', () => {
    expect(campaignStorySummary('Short opening.\n\n# Chapter\n\nChapter text.')).toBe(
      'Short opening.',
    );
  });

  it('takes the first chapter’s words when the story starts with a heading', () => {
    expect(campaignStorySummary('# A chapter\n\nIts **first** line.\n\n# Next\n\nLater.')).toBe(
      'Its first line.',
    );
  });

  it('leaves out headings, quotes, the speaker’s name, lists and images', () => {
    const story = [
      '![Meena at the centre](https://media.test/media/2026/11/a.webp)',
      '> A quote is not a summary.',
      '— Meena',
      '- a list item',
      '1. another',
      'The words: a [link’s text](https://example.org), `code` and _italic_.',
    ].join('\n\n');
    expect(campaignStorySummary(story)).toBe('The words: a link’s text, code and italic.');
  });

  it('reads the speaker’s name on the line straight after a quote, too', () => {
    expect(campaignStorySummary('> The quote.\n— Meena\n\nThe story goes on.')).toBe(
      'The story goes on.',
    );
  });

  it('keeps a long paragraph that only starts with a dash after a quote', () => {
    const long = `— ${'This is ordinary text that happens to start with a dash. '.repeat(3)}`;
    expect(campaignStorySummary(`> A quote.\n\n${long}`)).toMatch(/^— This is ordinary text/);
  });

  it('keeps an underscore or asterisk inside a word', () => {
    expect(campaignStorySummary('Use snake_case_names and 5*3*2 here.')).toBe(
      'Use snake_case_names and 5*3*2 here.',
    );
  });

  it('skips a paragraph that is only an admin form label', () => {
    expect(campaignStorySummary('Why This Campaign? (The Story)\n\nThe real words.')).toBe(
      'The real words.',
    );
  });

  it('is null when there is nothing to take', () => {
    for (const story of [null, undefined, '', '   ', '# Only a heading', '> Only a quote']) {
      expect(campaignStorySummary(story)).toBeNull();
    }
    expect(campaignStorySummary('![Only](https://media.test/a.webp)')).toBeNull();
  });

  it('never cuts a character in half, and cuts one very long word', () => {
    const emoji = '🙂'.repeat(200);
    const summary = campaignStorySummary(emoji, 20)!;
    expect(summary).toBe(`${'🙂'.repeat(19)}…`);
    expect(Array.from(summary)).toHaveLength(20);
  });

  it('treats Hindi as words like any other', () => {
    const hindi = 'मीना हर शाम सामुदायिक केंद्र जाती है। '.repeat(10);
    const summary = campaignStorySummary(hindi)!;
    expect(Array.from(summary).length).toBeLessThanOrEqual(CAMPAIGN_SUMMARY_LENGTH);
    expect(summary.endsWith('…')).toBe(true);
    // Cut on a word: what is kept is the story's start, and a space follows it there.
    const kept = summary.slice(0, -1);
    expect(hindi.startsWith(kept)).toBe(true);
    expect(hindi.charAt(kept.length)).toBe(' ');
  });
});

/*
  From the review of 2026-11-29: shapes that read badly or cost too much.
*/
describe('campaignStorySummary, the harder shapes', () => {
  it('puts a full stop where a paragraph ends without one', () => {
    expect(campaignStorySummary('**The challenge**\n\nChildren in Ranchi walk 6 km.')).toBe(
      'The challenge. Children in Ranchi walk 6 km.',
    );
    expect(campaignStorySummary('[Donate here](https://example.org)\n\nThe real story.')).toBe(
      'Donate here. The real story.',
    );
    // A sentence that already ends — a full stop, a question, a Hindi danda — is left as it is.
    expect(campaignStorySummary('Why now?\n\nBecause.')).toBe('Why now? Because.');
    expect(campaignStorySummary('पहला वाक्य।\n\nदूसरा वाक्य।')).toBe('पहला वाक्य। दूसरा वाक्य।');
  });

  it('keeps what is inside code as written', () => {
    expect(campaignStorySummary('Run `__init__` and **go**.')).toBe('Run __init__ and go.');
  });

  it('pairs a quote with its speaker across an admin form label between them, as the page does', () => {
    const story = '> A quote.\n\nWhy This Campaign? (The Story)\n\n— Meena\n\nThe story goes on.';
    expect(campaignStorySummary(story)).toBe('The story goes on.');
  });

  it('measures in characters, so a paragraph of emoji does not end it early', () => {
    const story = `${'🙂'.repeat(100)}\n\n${'word '.repeat(40)}`;
    const summary = campaignStorySummary(story)!;
    expect(summary).toContain('word');
    expect(summary.endsWith('…')).toBe(true);
    expect(Array.from(summary).length).toBeLessThanOrEqual(CAMPAIGN_SUMMARY_LENGTH);
  });

  it('never cuts a flag in half', () => {
    expect(campaignStorySummary('🇮🇳'.repeat(100), 20)).toBe(`${'🇮🇳'.repeat(9)}…`);
  });

  it('reads only the story’s first 4,000 characters, as the API’s lists do', () => {
    const images = '![x](https://media.test/a.webp)\n\n'.repeat(
      Math.ceil(CAMPAIGN_STORY_HEAD / 30),
    );
    expect(campaignStorySummary(`${images}Words after the head.`)).toBeNull();
    expect(campaignStorySummary(`Words first.\n\n${images}`)).toBe('Words first.');
    // What a list reads — one character more than the head — gives the same as the whole story.
    const story = `${images}More.`;
    expect(
      campaignStorySummary(
        Array.from(story)
          .slice(0, CAMPAIGN_STORY_HEAD + 1)
          .join(''),
      ),
    ).toBe(campaignStorySummary(story));
  });

  it('shows no bold marker whose pair lies past what is read', () => {
    const summary = campaignStorySummary(`Intro **${'x '.repeat(3000)}** end`)!;
    expect(summary).toMatch(/^Intro x x x/);
    expect(summary).not.toContain('*');
  });

  it('stays quick on a long paragraph full of markers left open', () => {
    const started = performance.now();
    expect(campaignStorySummary('*a '.repeat(13_000))).not.toBeNull();
    expect(campaignStorySummary('**a '.repeat(10_000))).not.toBeNull();
    expect(campaignStorySummary('![a '.repeat(10_000))).not.toBeNull();
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe('isCampaignFormLabel', () => {
  it('knows the form’s labels whatever their case or quotes, and nothing else', () => {
    expect(isCampaignFormLabel('  Why This Campaign? (The Story) ')).toBe(true);
    expect(isCampaignFormLabel('“What Will Your Support Provide?”')).toBe(true);
    expect(isCampaignFormLabel('Campaign story')).toBe(true);
    expect(isCampaignFormLabel('Children walk 6 km to school.')).toBe(false);
    expect(isCampaignFormLabel('')).toBe(false);
    expect(isCampaignFormLabel(null)).toBe(false);
  });
});
