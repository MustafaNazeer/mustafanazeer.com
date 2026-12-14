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

/** Centers the stage in the viewport at scale 1. */
export function homeTransform(viewport: Size, stage: Size): Transform {
  return {
    tx: (viewport.w - stage.w) / 2,
    ty: (viewport.h - stage.h) / 2,
    k: 1,
  };
}

/**
 * Transform that zooms the stage so a screen rect is centered in the viewport.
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
  return {
    t: { tx: viewport.w / 2 - cx * k, ty: viewport.h / 2 - cy * k, k },
    screenBox: {
      left: viewport.w / 2 - (rw * k) / 2,
      top: viewport.h / 2 - (rh * k) / 2,
      width: rw * k,
      height: rh * k,
    },
  };
}

/** Window placement: full viewport on phones, otherwise a centered window. */
export function windowBox(viewport: Size): Box {
  if (viewport.w <= 700) {
    return { left: 0, top: 0, width: viewport.w, height: viewport.h };
  }
  const width = Math.min(viewport.w - 32, 1040);
  const height = Math.min(viewport.h - 120, 680);
  return {
    left: (viewport.w - width) / 2,
    top: Math.max(80, (viewport.h - height) / 2),
    width,
    height,
  };
}

export function isPortraitLayout(viewport: Size): boolean {
  return viewport.w / viewport.h <= 1.2;
}
