import { describe, it, expect } from 'vitest';
import { stateAt } from '../../src/scripts/clipbadge';
import { REPO_CARDS } from '../../src/data/repo-cards';

const states = REPO_CARDS.SafeEyes.states!;

describe('stateAt', () => {
  it('follows the SafeEyes clip from alert to low vigilance to drowsy and back', () => {
    expect(stateAt(states, 0).text).toBe('Alert');
    expect(stateAt(states, 1.34).text).toBe('Alert');
    expect(stateAt(states, 1.35).text).toBe('Low vigilance');
    expect(stateAt(states, 5.9).text).toBe('Drowsy');
    expect(stateAt(states, 7.5).text).toBe('Alert');
  });

  it('lists states in time order, starting at 0', () => {
    expect(states[0].at).toBe(0);
    for (let i = 1; i < states.length; i++) expect(states[i].at).toBeGreaterThan(states[i - 1].at);
  });
});
