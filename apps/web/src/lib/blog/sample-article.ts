import type { BlogPostDetail, BlogPostSummary } from '@/lib/content';

/**
 * A sample article for the development preview (`app/dev/article/page.tsx`)
 * and the tests — never shown in production.
 *
 * `full` exercises every construct the renderer draws and its awkward edges:
 * a `#` straight after `##`'s parent, headings followed by a list and by a
 * quote, a wrapping inline code chip, internal, external and mailto links, a
 * link around bold, a paragraph opening with a quotation mark, an unbroken
 * 60-character URL as link text, a long list item, ten numbered items, a quote
 * with its attribution, and an image on its own line and inside a sentence.
 * `short` is what most real posts are; `bare` has nothing optional at all.
 *
 * Placeholder words about a placeholder organisation, like every page on the
 * development site: nothing here describes a real programme.
 */
const FULL_MARKDOWN = [
  '# What a kit holds',
  '',
  '## Bought in one order',
  '',
  'A kit holds **notebooks**, a slate, pencils and a bag. We buy them in *one order*, so the unit price is what a school pays and not what a family pays. The order number is written as `kit-order-2026-jharkhand-batch-07`, which is long enough to wrap on a phone.',
  '',
  '“We came back in March and the bags had not survived the monsoon,” a teacher told us, which is why the list below changed.',
  '',
  '### What went into the bag',
  '',
  '- Notebooks and a slate',
  '- Pencils, a sharpener and an eraser, bought from the same supplier in the district so a replacement is a short walk away rather than a week of waiting',
  '- A bag that survives a monsoon',
  '- A water bottle',
  '',
  '## How a kit reaches a school',
  '',
  '1. The school sends its numbers.',
  '2. We confirm the class lists.',
  '3. The supplier packs the kits.',
  '4. A staff member checks each box.',
  '5. The boxes travel by road.',
  '6. The headteacher signs for them.',
  '7. Each child receives a kit.',
  '8. We photograph the receipt.',
  '9. The receipt goes on the campaign page.',
  '10. Donors receive the update by email.',
  '',
  'Each step has a name against it. When a box goes missing, the headteacher’s signature tells us which leg of the journey to look at, and the supplier’s packing list tells us what was inside. That record is what lets a donor see where a gift went, rather than taking our word for it.',
  '',
  'In the second year we asked the schools what they would change. Most asked for sturdier bags and fewer notebooks; two asked for a torch, because the winter evenings are short and homework happens by whatever light there is. The kit changed accordingly, and the price per child stayed within a few rupees of the first year.',
  '',
  '## What the teachers said',
  '',
  '> The children stopped sharing one pencil between three. — Asha Kumari, teacher, Ranchi',
  '',
  'You can see the [open campaigns](/campaigns), read [the guidance we follow](https://example.org/guidance), [write to us](mailto:hello@example.org), or [read **this note** first](https://example.org/note). The full report sits at [https://example.org/reports/school-kits-2026-annual-summary](https://example.org/reports/school-kits-2026-annual-summary).',
  '',
  '![Women in a village courtyard with the textiles and baskets they make](/images/campaign-women-livelihoods-ranchi.webp)',
  '',
  'The last photograph, ![Children at their classroom desks with new school bags](/images/campaign-school-kits-jharkhand.webp), shows one kit as it arrives.',
].join('\n');

const SHORT_MARKDOWN = [
  '# Collective responsibility',
  '',
  'A community’s strength shows in how it looks after the people with the least. Our field workers spend their days in the districts where nutrition, basic healthcare and schooling are hardest to reach.',
  '',
  'This short note is what most posts on the blog look like: one heading and two paragraphs.',
].join('\n');

function relatedPost(title: string, slug: string, publishedAt: string): BlogPostSummary {
  return {
    title,
    slug,
    excerpt: null,
    categoryName: null,
    categorySlug: null,
    authorName: 'Sample author',
    featuredImageUrl: null,
    featuredImageAlt: null,
    publishedAt,
    updatedAt: publishedAt,
  };
}

/** The sample post: `full` (the default), `short` or `bare`. */
export function samplePost(variant?: string): BlogPostDetail {
  const base: BlogPostDetail = {
    title: 'Why a School Kit Changes a Whole Year for a Child in Rural Jharkhand',
    slug: 'sample-article',
    excerpt:
      'What goes into a kit, what it costs when a school buys it rather than a family, and what we changed after the first monsoon showed us which bags did not last the year.',
    categoryName: null,
    categorySlug: null,
    authorName: 'Sample author',
    featuredImageUrl: '/images/campaign-school-kits-jharkhand.webp',
    featuredImageAlt: 'Children in a classroom holding their new school kits',
    publishedAt: '2026-01-26T04:30:00.000Z',
    updatedAt: '2026-01-27T04:30:00.000Z',
    content: FULL_MARKDOWN,
    metaTitle: null,
    metaDescription: null,
    canonicalUrl: null,
    tags: [
      { name: 'Education', slug: 'education' },
      { name: 'Health', slug: 'health' },
    ],
    related: [
      relatedPost(
        'How Women in Ranchi Turned One Sewing Machine Each Into a Cooperative That Pays Each Month',
        'sample-related-cooperative',
        '2026-02-15T04:30:00.000Z',
      ),
      relatedPost(
        'Resolutions That Matter: Making Compassion a 2026 Commitment',
        'sample-related-resolutions',
        '2026-01-24T04:30:00.000Z',
      ),
      relatedPost(
        'Stories of Hope: Education Creating Brighter Futures',
        'sample-related-hope',
        '2026-01-10T04:30:00.000Z',
      ),
    ],
  };

  if (variant === 'short') {
    return {
      ...base,
      title: 'Why Caring for Vulnerable Communities Defines a Strong Republic',
      content: SHORT_MARKDOWN,
    };
  }

  if (variant === 'bare') {
    return {
      ...base,
      excerpt: null,
      authorName: null,
      featuredImageUrl: null,
      featuredImageAlt: null,
      tags: [],
      related: [],
      content: SHORT_MARKDOWN,
    };
  }

  return base;
}

/** The full sample's Markdown, for the editor round-trip corpus. */
export const SAMPLE_ARTICLE_MARKDOWN = FULL_MARKDOWN;
