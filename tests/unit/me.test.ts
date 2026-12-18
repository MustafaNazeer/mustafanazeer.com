import { describe, it, expect } from 'vitest';
import { handleMe } from '../../worker/me';
import { introFields } from '../../src/lib/intro';
import { profile } from '../../src/data/profile';

describe('introFields', () => {
  it('names the three intro lines and drops the Prev. prefix', () => {
    expect(introFields('A | Prev. B | C')).toEqual({ now: 'A', prev: 'B', edu: 'C' });
  });
});

describe('GET /api/me', () => {
  it('serves the same intro the home page shows, as pretty JSON', async () => {
    const res = handleMe(new Request('https://x/api/me'));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/json');
    const text = await res.text();
    expect(JSON.parse(text)).toEqual(introFields(profile.intro));
    expect(text).toBe(`${JSON.stringify(introFields(profile.intro), null, 2)}\n`);
  });

  it('refuses other methods', () => {
    expect(handleMe(new Request('https://x/api/me', { method: 'POST' })).status).toBe(405);
  });
});
