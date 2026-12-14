export type SectionId = 'about' | 'github' | 'portfolio' | 'contact' | 'experiences' | 'resume' | 'skills';

/** Percent of the hero image. */
export type Rect = { x: number; y: number; w: number; h: number };

export type Section = { id: SectionId; label: string; screen: Rect };

export const IMAGE_ASPECT = 2752 / 1536;

export const SECTIONS: Section[] = [
  { id: 'about', label: 'About', screen: { x: 26.0, y: 54.4, w: 14.4, h: 15.9 } }, // laptop
  { id: 'github', label: 'GitHub', screen: { x: 67.2, y: 32.6, w: 22.8, h: 31.2 } }, // right monitor
  { id: 'portfolio', label: 'Portfolio', screen: { x: 10.2, y: 31.9, w: 22.5, h: 31.9 } }, // left monitor
  { id: 'contact', label: 'Contact', screen: { x: 18.3, y: 9.6, w: 18.7, h: 20.5 } }, // both top left terminals
  { id: 'experiences', label: 'Experiences', screen: { x: 35.1, y: 24.5, w: 29.8, h: 32.2 } }, // center monitor
  { id: 'resume', label: 'Resume', screen: { x: 59.4, y: 9.6, w: 23.4, h: 25.7 } }, // both top right windows
  { id: 'skills', label: 'Skills', screen: { x: 85.9, y: 26.2, w: 7.6, h: 19.0 } }, // small far right window
];

/**
 * Stacking order of a screen's hotspot. The art draws the smaller floating windows and the
 * laptop in front of the monitors, so a smaller screen sits above a larger one.
 */
export function layer(s: Section): number {
  const area = (r: Rect) => r.w * r.h;
  return 1 + SECTIONS.filter((o) => area(o.screen) > area(s.screen)).length;
}
