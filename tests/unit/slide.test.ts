import { describe, it, expect } from 'vitest';
import { slideBox } from '../../src/scripts/slide';

const rect = (left: number, width: number) => ({ left, width }) as DOMRect;

describe('slideBox', () => {
  it('places the block on the link, measured from inside the list', () => {
    expect(slideBox(rect(530, 82), rect(500, 600))).toEqual({ x: 30, w: 82 });
  });

  it('measures from inside the list border', () => {
    expect(slideBox(rect(530, 82), rect(500, 600), 1)).toEqual({ x: 29, w: 82 });
  });
});
