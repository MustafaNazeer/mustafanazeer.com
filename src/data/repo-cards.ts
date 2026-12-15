import { projects } from './projects';

/**
 * Extra detail for each pinned repo's card in the GitHub window. Keyed by the repo name
 * on GitHub. `tech` comes from each repo's own dependency files and is drawn with the
 * same badges as the Skills window. Repos with a live site show its screenshot
 * (public/projects/<image>.webp, made by scripts/project-shots.mjs); the rest show a
 * title card built from `tagline`.
 */
export type RepoCard = { tech: string[]; tagline: string; image?: string };

export const REPO_CARDS: Record<string, RepoCard> = {
  Meridian: {
    tech: ['C++', 'CMake', 'React', 'TypeScript', 'Docker'],
    tagline: 'Limit order book and matching engine in C++20',
    image: 'meridian',
  },
  Vega: {
    tech: ['Python', 'FastAPI', 'PostgreSQL', 'React', 'TypeScript', 'Tailwind CSS'],
    tagline: 'Options pricer: Black Scholes, Greeks, Monte Carlo',
    image: 'vega',
  },
  SafeEyes: {
    tech: ['Python', 'OpenCV', 'MediaPipe', 'PyTorch', 'ONNX', 'Raspberry Pi'],
    tagline: 'On device drowsiness detection on a Raspberry Pi 4B',
  },
  AnabolicAI: {
    tech: ['Next.js', 'TypeScript', 'Supabase', 'Tailwind CSS', 'Claude API'],
    tagline: 'Strength progress tracker, installable as an app',
    image: 'anabolicai',
  },
  BaselineMS: {
    tech: ['Kotlin', 'Jetpack Compose', 'Room'],
    tagline: 'Weekly five test battery for MS, no internet permission',
  },
  'Boids-Simulation-Research': {
    tech: ['Python', 'NumPy', 'SciPy', 'Matplotlib', 'PyTorch'],
    tagline: 'Boids flocking and emergent multi agent behavior',
  },
};

/** The live site for a repo, taken from the Portfolio data so the two never disagree. */
export function liveFor(repoUrl: string): string | undefined {
  const clean = (u: string) => u.replace(/\/+$/, '').toLowerCase();
  return projects.find((p) => clean(p.repo) === clean(repoUrl))?.live;
}
