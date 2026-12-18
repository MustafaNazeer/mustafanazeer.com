import type { Rect } from '../data/sections';

export type Size = { w: number; h: number };
export type Box = { left: number; top: number; width: number; height: number };
export type Transform = { tx: number; ty: number; k: number };

/** Smallest stage (same aspect as the hero image) that covers the viewport. */
export function stageSize(viewport: Size, aspect: number): Size {
  return {
    w: Math.max(viewport.w, viewport.h * aspect),
    h: Math.max(viewport.h, viewport.w / aspect),
  };
}

/**
 * Centers the stage in the viewport at scale 1. If that puts the top of the art (artTop,
 * a fraction of the stage height) above `clear` pixels from the top, as on short wide
 * windows where the nav would cover it, the stage moves down and zooms out just enough to
 * put the top of the art at `clear`, letting up to `crop` (a fraction of the stage height)
 * of the bottom of the image, the desk drawers and chair base, run below the viewport.
 */
export function homeTransform(viewport: Size, stage: Size, clear = 0, artTop = 0, crop = 0): Transform {
  const cover = { tx: (viewport.w - stage.w) / 2, ty: (viewport.h - stage.h) / 2, k: 1 };
  if (cover.ty + artTop * stage.h >= clear) return cover;
  const k = Math.min(1, (viewport.h - clear) / ((1 - artTop - crop) * stage.h));
  const ty = clear - artTop * stage.h * k;
  return { tx: (viewport.w - stage.w * k) / 2, ty, k };
}

/**
 * Transform that zooms the stage so a screen rect is centered in the viewport,
 * shifted only as far as needed to keep the image covering the viewport.
 * The stage is positioned at 0,0 with transform-origin 0 0.
 */
export function zoomTransform(
  screen: Rect,
  viewport: Size,
  stage: Size,
): { t: Transform; screenBox: Box } {
  const rw = (screen.w / 100) * stage.w;
  const rh = (screen.h / 100) * stage.h;
  const cx = ((screen.x + screen.w / 2) / 100) * stage.w;
  const cy = ((screen.y + screen.h / 2) / 100) * stage.h;
  const k = Math.min((viewport.w * 0.7) / rw, (viewport.h * 0.6) / rh, 3.2);
  // Center the screen, but never pull an edge of the image into view.
  // When the zoomed image is smaller than the viewport there is no edge to protect.
  const clamp = (v: number, min: number) => (min > 0 ? v : Math.min(0, Math.max(min, v)));
  const tx = clamp(viewport.w / 2 - cx * k, viewport.w - stage.w * k);
  const ty = clamp(viewport.h / 2 - cy * k, viewport.h - stage.h * k);
  return {
    t: { tx, ty, k },
    screenBox: {
      left: cx * k + tx - (rw * k) / 2,
      top: cy * k + ty - (rh * k) / 2,
      width: rw * k,
      height: rh * k,
    },
  };
}

/** Window placement: full viewport on phones, otherwise a centered window. */
/** The largest size a window grows to on a big screen. */
const WINDOW_MAX: Size = { w: 1040, h: 680 };
/** Windows allowed to grow larger, because their content needs the room. */
const WINDOW_MAX_FOR: Record<string, Size> = {
  // Project cards: two at a readable size need more than the standard window.
  portfolio: { w: 1200, h: 900 },
  // Long form reading: a wider column and more lines per screen.
  research: { w: 1200, h: 900 },
};

/** `zoomed` is the green dot's state: the window then fills the whole viewport, as on phones. */
export function windowBox(viewport: Size, id?: string, zoomed = false): Box {
  if (zoomed || viewport.w <= 700) {
    return { left: 0, top: 0, width: viewport.w, height: viewport.h };
  }
  const max = (id && WINDOW_MAX_FOR[id]) || WINDOW_MAX;
  const width = Math.min(viewport.w - 32, max.w);
  const height = Math.min(viewport.h - 120, max.h);
  return {
    left: (viewport.w - width) / 2,
    top: Math.max(80, (viewport.h - height) / 2),
    width,
    height,
  };
}

/** The most a zoomed window scales its contents, so text never gets oversized on big screens. */
const ZOOM_SCALE_MAX = 1.08;
/** Per window adjustments on top of that, set by eye: some read better smaller or bigger. */
const ZOOM_SCALE_ADJUST: Record<string, number> = {
  contact: 0.9,
  resume: 0.9,
  skills: 1.12,
};

/**
 * How much a zoomed window scales its contents: an eighth of how much the window grew (in the
 * smaller of the two directions), and never more than ZOOM_SCALE_MAX. Scaling by the full
 * growth, or even a quarter of it, made the text too big; the extra room mostly shows more.
 */
export function zoomScale(viewport: Size, id?: string): number {
  const usual = windowBox(viewport, id);
  const full = windowBox(viewport, id, true);
  const grew = Math.min(full.width / usual.width, full.height / usual.height);
  // Phones: the window already fills the screen, so zoom changes nothing.
  if (grew <= 1) return 1;
  const adjust = (id && ZOOM_SCALE_ADJUST[id]) || 1;
  return Math.min(ZOOM_SCALE_MAX, 1 + (grew - 1) / 8) * adjust;
}

export function isPortraitLayout(viewport: Size): boolean {
  return viewport.w / viewport.h <= 1.2;
}
