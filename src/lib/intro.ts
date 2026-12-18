/**
 * The home intro as named fields. The hero shows them as a JSON reply, and the site serves
 * the same object at /api/me, so the page and the endpoint always agree.
 */
export type Intro = { now: string; prev: string; edu: string };

export const INTRO_KEYS = ['now', 'prev', 'edu'] as const;

/** Splits the profile intro on ' | '. "Prev." is dropped because the prev key already says it. */
export function introFields(intro: string): Intro {
  const parts = intro.split(' | ');
  return {
    now: parts[0] ?? '',
    prev: (parts[1] ?? '').replace(/^Prev\. /, ''),
    edu: parts[2] ?? '',
  };
}
