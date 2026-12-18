export type SectionId = 'about' | 'research' | 'portfolio' | 'contact' | 'experiences' | 'resume' | 'skills';

/** Percent of the hero image. */
export type Rect = { x: number; y: number; w: number; h: number };

/** A point in hero image pixels. */
export type Point = [number, number];

/**
 * outline: the visible part of the screen in image pixels, which is also what takes the pointer.
 * edge: where the glow is drawn when that differs from the outline (an open path).
 * fill: what brightens on hover when that differs from the outline.
 * liveFill: brighten only the screen's own pixels inside fill, redrawn every frame, because
 * the person in front of it moves in the loop.
 * screen: the outline's bounding box in percent of the image.
 */
export type Section = {
  id: SectionId;
  label: string;
  outline: Point[];
  edge?: Point[];
  fill?: Point[];
  liveFill?: boolean;
  screen: Rect;
};

export const IMAGE_W = 2752;
export const IMAGE_H = 1536;
export const IMAGE_ASPECT = IMAGE_W / IMAGE_H;
/** Top of the highest floating windows, as a fraction of the image height. */
export const ART_TOP = 149 / IMAGE_H;
/** How much of the image bottom (desk drawers, chair base) may run below the screen. */
export const BOTTOM_CROP = 0.08;

const pct = (v: number, of: number) => Math.round((v / of) * 10000) / 100;
const rectOf = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
type Box4 = [x0: number, y0: number, x1: number, y1: number];
/** Outline of two overlapping windows: the front one sits lower and to the right of the back one. */
const pairFrontRight = (back: Box4, front: Box4): Point[] => [
  [back[0], back[1]], [back[2], back[1]], [back[2], front[1]], [front[2], front[1]],
  [front[2], front[3]], [front[0], front[3]], [front[0], back[3]], [back[0], back[3]],
];
/** Outline of two overlapping windows: the front one sits lower and to the left of the back one. */
const pairFrontLeft = (back: Box4, front: Box4): Point[] => [
  [back[0], back[1]], [back[2], back[1]], [back[2], back[3]], [front[2], back[3]],
  [front[2], front[3]], [front[0], front[3]], [front[0], front[1]], [back[0], front[1]],
];

function section(id: SectionId, label: string, outline: Point[], edge?: Point[], fill?: Point[], liveFill?: boolean): Section {
  const xs = outline.map((p) => p[0]);
  const ys = outline.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return { id, label, outline, ...(edge && { edge }), ...(fill && { fill }), ...(liveFill && { liveFill }), screen: { x: pct(x0, IMAGE_W), y: pct(y0, IMAGE_H), w: pct(x1 - x0, IMAGE_W), h: pct(y1 - y0, IMAGE_H) } };
}

// Each outline skips whatever the art draws in front of that screen.
export const SECTIONS: Section[] = [
  // Laptop screen, cut where the right arm crosses it.
  section('about', 'About', [
    [720, 842], [1115, 838], [1115, 852], [1100, 880], [1080, 900], [1060, 940],
    [1045, 980], [1030, 1020], [1015, 1060], [1000, 1092], [736, 1098],
  ]),
  // Right monitor, around the Resume window's corner and the Skills window.
  section('research', 'Research', [
    [1850, 541], [2050, 541], [2050, 520], [2363, 505], [2363, 695], [2474, 695], [2474, 978], [1850, 938],
  ]),
  // Left monitor, around the laptop.
  section('portfolio', 'Portfolio', [[280, 490], [903, 529], [903, 828], [704, 828], [712, 952], [280, 979]]),
  section('contact', 'Contact', pairFrontRight([503, 149, 873, 420], [645, 227, 1017, 461])), // both top left terminals
  // Center monitor. The whole screen takes the pointer, even over the person, but the glow
  // skips the corners under the floating windows and the bottom edge, and the fill skips
  // the person.
  section('experiences', 'Experiences', rectOf(966, 376, 1788, 869), [
    [966, 828], [966, 461], [1017, 461], [1017, 376], [1637, 376], [1637, 541], [1788, 541], [1788, 869], [1660, 869],
  ], [
    // The screen minus the floating windows' corners and the laptop. The person is left out
    // per pixel at run time (liveFill), since the head turns in the loop.
    [1017, 376], [1637, 376], [1637, 541], [1788, 541], [1788, 869], [1127, 869],
    [1127, 828], [966, 828], [966, 461], [1017, 461],
  ], true),
  section('resume', 'Resume', pairFrontLeft([1843, 149, 2280, 390], [1637, 286, 2050, 541])), // both top right windows
  section('skills', 'Skills', rectOf(2363, 403, 2574, 695)), // small far right window
];

/** The outline's bounding box in image pixels: x0, y0, x1, y1. */
export function outlineBox(s: Section): [number, number, number, number] {
  const xs = s.outline.map((p) => p[0]);
  const ys = s.outline.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Points as SVG points, in percent of the section's own bounding box. */
export function localPoints(s: Section, points: Point[] = s.outline): string {
  const xs = s.outline.map((p) => p[0]);
  const ys = s.outline.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
  const r = (v: number) => Math.round(v * 100) / 100;
  return points.map(([x, y]) => `${r(((x - x0) / w) * 100)},${r(((y - y0) / h) * 100)}`).join(' ');
}

/**
 * Stacking order of a screen's hotspot. The art draws the smaller floating windows and the
 * laptop in front of the monitors, so a smaller screen sits above a larger one.
 */
export function layer(s: Section): number {
  const area = (r: Rect) => r.w * r.h;
  return 1 + SECTIONS.filter((o) => area(o.screen) > area(s.screen)).length;
}

/** The browser tab title: the site name at home, or the open window's name in front of it. */
export function pageTitle(id: SectionId | null): string {
  const s = id && SECTIONS.find((x) => x.id === id);
  return s ? `${s.label} | Mustafa Nazeer` : 'Mustafa Nazeer';
}
