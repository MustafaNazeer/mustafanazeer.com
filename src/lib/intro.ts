/**
 * The home intro as named fields. The hero shows them as the reply to `curl
 * mustafanazeer.com/api/me`, and the site serves that same reply at /api/me, so the page
 * and the endpoint always agree.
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

/** The reply as plain lines, `  "now": "...",` and so on: what /api/me prints and the hero shows. */
export function introReply(intro: Intro): string[] {
  return INTRO_KEYS.map((key, i) => `  ${JSON.stringify(key)}: ${JSON.stringify(intro[key])}${i < INTRO_KEYS.length - 1 ? ',' : ''}`);
}
