import { projects } from './projects';

/**
 * Extra detail for each project's card in the Portfolio window. Keyed by the repo name
 * on GitHub. `tech` comes from each repo's own dependency files and is drawn with the
 * same badges as the Skills window. Repos with a live site show its screenshot
 * (public/projects/<image>.webp; meridian and vega come from scripts/project-shots.mjs); the rest show a
 * title card built from `tagline`. `video` names a silent looping clip
 * (public/projects/<video>.mp4, with <video>.webp as its still frame) shown in place of a picture. `description` is the plain wording shown on the card,
 * in place of the repo's GitHub description.
 */
export type RepoCard = {
  tech: string[];
  tagline: string;
  image?: string;
  video?: string;
  description?: string;
  /** 'contain' shows the whole picture at every card shape instead of cropping it to fill. */
  fit?: 'contain';
  /** Fills the space around a contained picture, so it matches the picture's own background. */
  fitBg?: string;
  /**
   * A status badge pinned to the card's top left corner over a clip. Each entry starts at `at`
   * seconds into the clip and lasts until the next, so the badge follows what the clip shows.
   */
  states?: { at: number; text: string; color: string }[];
};

export const REPO_CARDS: Record<string, RepoCard> = {
  Meridian: {
    tech: ['C++', 'CMake', 'React', 'TypeScript', 'Docker'],
    tagline: 'Limit order book and matching engine in C++20',
    image: 'meridian',
    description:
      'A simulated stock exchange that matches buy and sell orders the way real markets do, with a live page where you can watch it trade.',
  },
  Vega: {
    tech: ['Python', 'FastAPI', 'PostgreSQL', 'React', 'TypeScript', 'Tailwind CSS'],
    tagline: 'Options pricer: Black Scholes, Greeks, Monte Carlo',
    image: 'vega',
    description:
      'A web app that works out what a stock option should be worth and shows how that value changes as the market moves.',
  },
  SafeEyes: {
    tech: ['Python', 'OpenCV', 'MediaPipe', 'PyTorch', 'ONNX', 'Raspberry Pi'],
    tagline: 'On device drowsiness detection on a Raspberry Pi 4B',
    video: 'safeeyes',
    states: [
      { at: 0, text: 'Alert', color: '#27c164' },
      { at: 1.35, text: 'Low vigilance', color: '#ea9807' },
      { at: 5.8, text: 'Drowsy', color: '#e6433d' },
      { at: 7.4, text: 'Alert', color: '#27c164' },
    ],
    description:
      'A dashboard camera that warns drivers when they start to look drowsy or take their eyes off the road, running entirely on a Raspberry Pi with no internet needed.',
  },
  AnabolicAI: {
    tech: ['Next.js', 'TypeScript', 'Supabase', 'Tailwind CSS', 'Claude API'],
    tagline: 'Strength progress tracker, installable as an app',
    image: 'anabolicai',
    description:
      'A strength training mobile app that logs your workouts, times your rest and shows how your lifts are progressing over time, with optional AI to make logging faster.',
  },
  BaselineMS: {
    tech: ['Kotlin', 'Jetpack Compose', 'Room'],
    tagline: 'Weekly five test battery for MS, no internet permission',
    image: 'baselinems',
    fit: 'contain',
    fitBg: '#eae4f8',
    description:
      'An Android app that gives people with multiple sclerosis a short weekly check of their walking, hands, vision, thinking and speech, with results kept private on their phone.',
  },
  SpaceFlux: {
    tech: ['Go', 'Java', 'Spring Boot', 'Kafka', 'MySQL', 'Docker', 'Angular'],
    tagline: 'Live satellite and space weather risk alerts',
    video: 'spaceflux',
    fit: 'contain',
    fitBg: '#000000',
    description:
      'A system that watches live satellite and space weather data as it arrives. It spots satellites on course to pass dangerously close to the space station, and solar storms that could affect them.',
  },
  'Boids-Simulation-Research': {
    tech: ['Python', 'NumPy', 'SciPy', 'Matplotlib', 'PyTorch'],
    tagline: 'Boids flocking and emergent multi agent behavior',
    video: 'boids',
    description:
      'A flocking simulation from my undergraduate AI research, used to train a machine learning model on how groups of agents move together.',
  },
  AdrenalineAI: {
    tech: ['Python', 'pandas', 'scikit-learn', 'XGBoost', 'Streamlit'],
    tagline: 'UFC fight prediction with an XGBoost classifier',
    image: 'adrenalineai',
    fit: 'contain',
    fitBg: '#0e0e10',
    description:
      'Predicts the outcome of simulated UFC fights from actual fighter statistics. Each prediction comes with a confidence rating and a side by side comparison of the two fighters.',
  },
  Rootflake: {
    tech: ['Python', 'Docker', 'pytest'],
    tagline: 'Finds and fixes flaky tests in open source Java projects',
    image: 'rootflake',
    fit: 'contain',
    description:
      'Uses AI agents to find tests in open source Java projects that randomly fail, figure out why, and fix them. Each fix must pass hundreds of reruns in a sealed sandbox before it counts.',
  },
};

/** The order the project cards show in, by repo name. Projects not listed here follow, in GitHub's order. */
export const CARD_ORDER = [
  'Rootflake',
  'SafeEyes',
  'Meridian',
  'SpaceFlux',
  'BaselineMS',
  'Vega',
  'AnabolicAI',
  'Boids-Simulation-Research',
  'AdrenalineAI',
];

/** The live site for a repo, taken from the Portfolio data so the two never disagree. */
export function liveFor(repoUrl: string): string | undefined {
  const clean = (u: string) => u.replace(/\/+$/, '').toLowerCase();
  return projects.find((p) => clean(p.repo) === clean(repoUrl))?.live;
}
