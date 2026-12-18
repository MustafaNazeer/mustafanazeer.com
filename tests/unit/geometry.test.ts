import { describe, it, expect } from 'vitest';
import { SECTIONS, IMAGE_ASPECT } from '../../src/data/sections';
import {
  stageSize,
  homeTransform,
  zoomTransform,
  windowBox,
  zoomScale,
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

  it('keeps cover when the art already clears the nav', () => {
    const v = { w: 1440, h: 900 };
    const t = homeTransform(v, stageSize(v, IMAGE_ASPECT), 75, 149 / 1536);
    expect(t).toEqual(homeTransform(v, stageSize(v, IMAGE_ASPECT)));
  });

  it('zooms out so the top of the art clears the nav, bottom aligned', () => {
    const v = { w: 1366, h: 657 };
    const stage = stageSize(v, IMAGE_ASPECT);
    const top = 149 / 1536;
    const t = homeTransform(v, stage, 75, top);
    expect(t.k).toBeLessThan(1);
    expect(t.ty + top * stage.h * t.k).toBeCloseTo(75, 6);
    expect(t.ty + stage.h * t.k).toBeCloseTo(657, 6);
    expect(t.tx + (stage.w * t.k) / 2).toBeCloseTo(683, 6);
  });

  it('with a bottom crop, zooms out less and lets that much run below the screen', () => {
    const v = { w: 1366, h: 657 };
    const stage = stageSize(v, IMAGE_ASPECT);
    const top = 149 / 1536;
    const t = homeTransform(v, stage, 75, top, 0.08);
    expect(t.k).toBeGreaterThan(homeTransform(v, stage, 75, top).k);
    expect(t.ty + top * stage.h * t.k).toBeCloseTo(75, 6);
    expect(t.ty + stage.h * t.k - 657).toBeCloseTo(0.08 * stage.h * t.k, 6);
  });
});

describe('zoomTransform', () => {
  const vp = { w: 1440, h: 900 };

  it('zoom centers the screen', () => {
    const stage = stageSize(vp, IMAGE_ASPECT);
    const screen = section('experiences');
    const { t } = zoomTransform(screen, vp, stage);
    const cx = ((screen.x + screen.w / 2) / 100) * stage.w;
    const cy = ((screen.y + screen.h / 2) / 100) * stage.h;
    expect(cx * t.k + t.tx).toBeCloseTo(720, 6);
    expect(cy * t.k + t.ty).toBeCloseTo(450, 6);
    expect(t.k).toBeCloseTo(1.8692, 3);
  });

  it('zoomed stage always covers the viewport', () => {
    for (const v of [{ w: 1440, h: 900 }, { w: 1280, h: 720 }, { w: 1920, h: 1080 }, { w: 1024, h: 768 }]) {
      const stage = stageSize(v, IMAGE_ASPECT);
      for (const s of SECTIONS) {
        const { t, screenBox } = zoomTransform(s.screen, v, stage);
        expect(t.tx, `${s.id} left edge at ${v.w}x${v.h}`).toBeLessThanOrEqual(1e-9);
        expect(t.ty, `${s.id} top edge at ${v.w}x${v.h}`).toBeLessThanOrEqual(1e-9);
        expect(t.tx + stage.w * t.k, `${s.id} right edge at ${v.w}x${v.h}`).toBeGreaterThanOrEqual(v.w - 1e-9);
        expect(t.ty + stage.h * t.k, `${s.id} bottom edge at ${v.w}x${v.h}`).toBeGreaterThanOrEqual(v.h - 1e-9);
        expect(screenBox.left).toBeCloseTo((s.screen.x / 100) * stage.w * t.k + t.tx, 6);
        expect(screenBox.top).toBeCloseTo((s.screen.y / 100) * stage.h * t.k + t.ty, 6);
      }
    }
  });

  it('zoom clamps', () => {
    const stage = stageSize(vp, IMAGE_ASPECT);
    const { t } = zoomTransform(section('about'), vp, stage);
    expect(t.k).toBe(3.2);
  });

  it('screenBox matches the transform', () => {
    const stage = stageSize(vp, IMAGE_ASPECT);
    const screen = section('experiences');
    const { t, screenBox } = zoomTransform(screen, vp, stage);
    const rw = (screen.w / 100) * stage.w;
    expect(screenBox.width).toBeCloseTo(rw * t.k, 9);
    expect(screenBox.left).toBeCloseTo(720 - (rw * t.k) / 2, 9);
  });

  it('resize recomputes', () => {
    const screen = section('experiences');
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

  it('the Portfolio and Research windows may grow larger on big screens', () => {
    expect(windowBox({ w: 1440, h: 900 }, 'portfolio')).toEqual({ left: 120, top: 80, width: 1200, height: 780 });
    // Zoomed with the green dot: the whole viewport, whatever the window.
    expect(windowBox({ w: 1440, h: 900 }, 'about', true)).toEqual({ left: 0, top: 0, width: 1440, height: 900 });
    expect(windowBox({ w: 1440, h: 900 }, 'portfolio', true)).toEqual({ left: 0, top: 0, width: 1440, height: 900 });
    expect(windowBox({ w: 1920, h: 1080 }, 'portfolio')).toEqual({ left: 360, top: 90, width: 1200, height: 900 });
    expect(windowBox({ w: 1440, h: 900 }, 'research')).toEqual(windowBox({ w: 1440, h: 900 }, 'portfolio'));
    expect(windowBox({ w: 1440, h: 900 }, 'about')).toEqual(windowBox({ w: 1440, h: 900 }));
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

describe('zoomScale', () => {
  it('grows the contents by an eighth of the window growth, capped at 1.08', () => {
    // About: 1040 x 680 becomes 1440 x 900, so the height (900 / 680) limits the growth.
    expect(zoomScale({ w: 1440, h: 900 }, 'about')).toBeCloseTo(1 + (900 / 680 - 1) / 8);
    // Portfolio is already 1200 x 780: limited by the height again.
    expect(zoomScale({ w: 1440, h: 900 }, 'portfolio')).toBeCloseTo(1 + (900 / 780 - 1) / 8);
    expect(zoomScale({ w: 1920, h: 1080 }, 'about')).toBeCloseTo(1 + (1080 / 680 - 1) / 8);
    // Very big screens hit the cap.
    expect(zoomScale({ w: 3840, h: 2160 }, 'about')).toBe(1.08);
  });

  it('makes Contact and Resume a little smaller and Skills a little bigger', () => {
    const base = zoomScale({ w: 1440, h: 900 }, 'about');
    expect(zoomScale({ w: 1440, h: 900 }, 'contact')).toBeLessThan(base);
    expect(zoomScale({ w: 1440, h: 900 }, 'resume')).toBeLessThan(base);
    expect(zoomScale({ w: 1440, h: 900 }, 'skills')).toBeGreaterThan(base);
  });

  it('does nothing on phones, where the window already fills the screen', () => {
    expect(zoomScale({ w: 390, h: 844 }, 'about')).toBe(1);
    expect(zoomScale({ w: 390, h: 844 }, 'contact')).toBe(1);
  });
});
