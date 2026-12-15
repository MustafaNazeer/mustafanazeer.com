import * as simpleIcons from 'simple-icons';
import { SKILL_ICONS, EXTRA_ICONS } from '../data/skill-icons';

export type Badge = { name: string; path: string; bg: string; fg: string };

/** Generic code icon (</>) on a 24x24 grid, for skills with no related logo. */
export const CODE_PATH =
  'M8.7 6.3 3 12l5.7 5.7 1.4-1.4L5.8 12l4.3-4.3zm6.6 0-1.4 1.4 4.3 4.3-4.3 4.3 1.4 1.4L21 12zM13.2 4l-4.4 16h2L15.2 4z';
const CODE_BG = '#555555';

const byTitle = new Map(
  Object.values(simpleIcons)
    .filter((v): v is simpleIcons.SimpleIcon => typeof v === 'object' && v !== null && 'path' in v)
    .map((i) => [i.title, i]),
);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Black or white, whichever reads better on the badge color. */
export function inkFor(bg: string): string {
  const l = luminance(bg);
  return (l + 0.05) / 0.05 >= 1.05 / (l + 0.05) ? '#000000' : '#ffffff';
}

/** README style badge for a skill or project tech: its logo on its brand color. */
export function badge(name: string): Badge {
  const icons = name in SKILL_ICONS ? SKILL_ICONS : EXTRA_ICONS;
  if (!(name in icons)) throw new Error(`No icon entry for skill "${name}"`);
  const title = icons[name];
  if (title === null) return { name, path: CODE_PATH, bg: CODE_BG, fg: '#ffffff' };
  const icon = byTitle.get(title);
  if (!icon) throw new Error(`Simple Icons has no "${title}" (for skill "${name}")`);
  const bg = `#${icon.hex}`;
  return { name, path: icon.path, bg, fg: inkFor(bg) };
}
