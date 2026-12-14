export type SectionId = 'about' | 'github' | 'portfolio' | 'contact' | 'experiences' | 'resume' | 'skills' | 'education';

/** Percent of the hero image. */
export type Rect = { x: number; y: number; w: number; h: number };

export type Section = { id: SectionId; label: string; screen: Rect };

export const IMAGE_ASPECT = 2752 / 1536;

export const SECTIONS: Section[] = [
  { id: 'about', label: 'About', screen: { x: 18.3, y: 9.6, w: 13.4, h: 17.4 } },
  { id: 'github', label: 'GitHub', screen: { x: 67.2, y: 32.6, w: 22.8, h: 31.2 } },
  { id: 'portfolio', label: 'Portfolio', screen: { x: 35.1, y: 24.5, w: 29.8, h: 32.2 } },
  { id: 'contact', label: 'Contact', screen: { x: 26.0, y: 54.4, w: 14.4, h: 15.9 } },
  { id: 'experiences', label: 'Experiences', screen: { x: 10.2, y: 31.9, w: 22.5, h: 31.9 } },
  // The two floating windows top right; skills is drawn in front of resume, so it comes last.
  { id: 'resume', label: 'Resume', screen: { x: 67.0, y: 9.6, w: 15.8, h: 15.6 } },
  { id: 'skills', label: 'Skills', screen: { x: 59.4, y: 18.5, w: 15.0, h: 16.8 } },
  // The small floating window at the far right edge, drawn in front of the GitHub monitor.
  { id: 'education', label: 'Education', screen: { x: 85.9, y: 26.2, w: 7.6, h: 19.0 } },
];
