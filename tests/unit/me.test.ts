import { describe, it, expect } from 'vitest';
import { handleMe } from '../../worker/me';
import { introFields, introReply } from '../../src/lib/intro';
import { profile } from '../../src/data/profile';

describe('introFields', () => {
  it('names the three intro lines and drops the Prev. prefix', () => {
    expect(introFields('A | Prev. B | C')).toEqual({ now: 'A', prev: 'B', edu: 'C' });
  });
});

describe('GET /api/me', () => {
  it('serves exactly the three lines the home page shows', async () => {
    const res = handleMe(new Request('https://x/api/me'));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    expect(await res.text()).toBe(
      '  "now": "Undergraduate AI Researcher @ UTA",\n' +
        '  "prev": "Full-Stack SWE Intern @ Lawly",\n' +
        '  "edu": "Computer Science @ UT Arlington ’27"\n',
    );
    expect(introReply(introFields(profile.intro))).toHaveLength(3);
  });

  it('refuses other methods', () => {
    expect(handleMe(new Request('https://x/api/me', { method: 'POST' })).status).toBe(405);
  });
});
