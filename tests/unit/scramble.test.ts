import { describe, it, expect } from 'vitest';
import { scrambleFrame } from '../../src/scripts/scramble';

describe('scrambleFrame', () => {
  it('ends on the real word', () => {
    expect(scrambleFrame('Research', 1)).toBe('Research');
    expect(scrambleFrame('Research', 1.4)).toBe('Research');
  });

  it('keeps the word length every frame, so the menu never shifts', () => {
    for (const t of [0, 0.1, 0.33, 0.5, 0.99]) expect(scrambleFrame('Experiences', t)).toHaveLength(11);
  });

  it('settles left to right', () => {
    const f = scrambleFrame('Portfolio', 0.5, () => 0);
    expect(f.slice(0, 4)).toBe('Port');
    expect(f.slice(4)).toBe('aaaaa');
  });

  it('copes with a random source that returns 1', () => {
    expect(scrambleFrame('About', 0, () => 1)).toHaveLength(5);
  });
});
