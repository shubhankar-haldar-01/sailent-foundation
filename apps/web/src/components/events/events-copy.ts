/**
 * The /events hero's words, shared by the page and its `loading.tsx`, so the
 * page does not change under the reader when the data arrives. (A Next.js page
 * module may export only what Next expects, so they live here.)
 */
export const EVENTS_EYEBROW = 'Come join us';
/** The h1's two lines; read together, "Come together. Make a difference." */
export const EVENTS_TITLE_LINES = ['Come together.', 'Make a difference.'] as const;
export const EVENTS_LEAD = 'Field days, drives and open sessions you can join.';
