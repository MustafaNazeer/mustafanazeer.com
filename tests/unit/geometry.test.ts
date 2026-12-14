import { describe, it, expect } from 'vitest';
import { SECTIONS, IMAGE_ASPECT } from '../../src/data/sections';
import {
  stageSize,
  homeTransform,
  zoomTransform,
  windowBox,
  isPortraitLayout,
} from '../../src/lib/geometry';

const section = (id: string) => {
  const s = SECTIONS.find((x) => x.id === id);
  if (!s) throw new Error(`missing section ${id}`);
  return s.screen;
};

describe('stageSize', () => {
  it('stage covers 1440x900', () => {
    const s = stageSize({ w: 1440, h: 900 }, IMAGE_ASPECT);
    expect(s.w).toBeCloseTo(1612.5, 1);
    expect(s.h).toBe(900);
  });
});

describe('homeTransform', () => {
  it('home centers', () => {
    const stage = stageSize({ w: 1440, h: 900 }, IMAGE_ASPECT);
    const t = homeTransform({ w: 1440, h: 900 }, stage);
    expect(t.tx).toBeCloseTo(-86.25, 1);
    expect(t.ty).toBe(0);
    expect(t.k).toBe(1);
  });
});

describe('zoomTransform', () => {
  const vp = { w: 1440, h: 900 };

  it('zoom centers the screen', () => {
    const stage = stageSize(vp, IMAGE_ASPECT);
    const screen = section('portfolio');
    const { t } = zoomTransform(screen, vp, stage);
    const cx = ((screen.x + screen.w / 2) / 100) * stage.w;
    const cy = ((screen.y + screen.h / 2) / 100) * stage.h;
    expect(cx * t.k + t.tx).toBeCloseTo(720, 6);
    expect(cy * t.k + t.ty).toBeCloseTo(450, 6);
    expect(t.k).toBeCloseTo(1.8634, 3);
  });

  it('zoom clamps', () => {
    const stage = stageSize(vp, IMAGE_ASPECT);
    const { t } = zoomTransform(section('contact'), vp, stage);
    expect(t.k).toBe(3.2);
  });

  it('screenBox matches the transform', () => {
    const stage = stageSize(vp, IMAGE_ASPECT);
    const screen = section('portfolio');
    const { t, screenBox } = zoomTransform(screen, vp, stage);
    const rw = (screen.w / 100) * stage.w;
    expect(screenBox.width).toBeCloseTo(rw * t.k, 9);
    expect(screenBox.left).toBeCloseTo(720 - (rw * t.k) / 2, 9);
  });

  it('resize recomputes', () => {
    const screen = section('portfolio');
    const wide = { w: 1440, h: 900 };
    const tall = { w: 900, h: 1440 };
    for (const v of [wide, tall]) {
      const stage = stageSize(v, IMAGE_ASPECT);
      const { t } = zoomTransform(screen, v, stage);
      const cx = ((screen.x + screen.w / 2) / 100) * stage.w;
      const cy = ((screen.y + screen.h / 2) / 100) * stage.h;
      expect(cx * t.k + t.tx).toBeCloseTo(v.w / 2, 6);
      expect(cy * t.k + t.ty).toBeCloseTo(v.h / 2, 6);
    }
  });
});

describe('windowBox', () => {
  it('window desktop', () => {
    expect(windowBox({ w: 1440, h: 900 })).toEqual({
      left: 200,
      top: 110,
      width: 1040,
      height: 680,
    });
  });

  it('window short viewport', () => {
    const b = windowBox({ w: 1440, h: 500 });
    expect(b.height).toBe(380);
    expect(b.top).toBe(80);
  });

  it('window phone', () => {
    expect(windowBox({ w: 390, h: 844 })).toEqual({
      left: 0,
      top: 0,
      width: 390,
      height: 844,
    });
  });
});

describe('isPortraitLayout', () => {
  it('portrait', () => {
    expect(isPortraitLayout({ w: 390, h: 844 })).toBe(true);
    expect(isPortraitLayout({ w: 1440, h: 900 })).toBe(false);
    expect(isPortraitLayout({ w: 768, h: 1024 })).toBe(true);
  });
  it('treats exactly 6:5 as portrait, matching the inclusive CSS max-aspect-ratio', () => {
    expect(isPortraitLayout({ w: 1200, h: 1000 })).toBe(true);
    expect(isPortraitLayout({ w: 1201, h: 1000 })).toBe(false);
  });
});
