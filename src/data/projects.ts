export type Project = {
  name: string;
  blurb: string;
  tags: string[];
  live?: string;
  repo: string;
};

const GH = 'https://github.com/MustafaNazeer/';

export const projects: Project[] = [
  {
    name: 'Meridian',
    blurb:
      'A stock-exchange-style C++20 order matching engine handling 4.80M events/sec at 151 ns median latency, with a live web visualization.',
    tags: ['C++20', 'lock free', 'React'],
    live: 'https://meridian-orderbook.pages.dev/',
    repo: GH + 'Meridian',
  },
  {
    name: 'Vega',
    blurb: 'Options pricer: Black Scholes, Greeks, Monte Carlo and a backtest engine.',
    tags: ['FastAPI', 'React', 'Postgres'],
    live: 'https://vega-2rd.pages.dev/',
    repo: GH + 'Vega',
  },
  {
    name: 'BaselineMS',
    blurb:
      'Android app for people with MS: a weekly five test battery tracked on device, no internet permission.',
    tags: ['Kotlin', 'Compose', 'Room'],
    repo: GH + 'BaselineMS',
  },
  {
    name: 'SpaceFlux',
    blurb:
      'A system that watches live satellite and space weather data as it arrives. It spots satellites on course to pass dangerously close to the space station, and solar storms that could affect them.',
    tags: ['Go', 'Java', 'Kafka'],
    repo: GH + 'SpaceFlux',
  },
  {
    name: 'SafeEyes',
    blurb:
      'A Raspberry Pi camera system that flags driver fatigue and distraction in real time at 10.3 fps using ONNX.',
    tags: ['computer vision', 'Raspberry Pi'],
    repo: GH + 'SafeEyes',
  },
  {
    name: 'AdrenalineAI',
    blurb: 'UFC fight prediction: scraping, an XGBoost classifier and a Streamlit UI.',
    tags: ['Python', 'XGBoost', 'Streamlit'],
    live: 'https://adrenalineai.streamlit.app/',
    repo: GH + 'AdrenalineAI',
  },
  {
    name: 'AnabolicAI',
    blurb: 'iPhone first strength progress tracker, installable as a PWA.',
    tags: ['Next.js', 'Supabase', 'PWA'],
    live: 'https://anabolicai.app',
    repo: GH + 'AnabolicAI',
  },
  {
    name: 'Boids Simulation Research',
    blurb:
      'Pure Python boids flocking simulation for undergraduate research on emergent multi agent behavior.',
    tags: ['Python', 'simulation'],
    repo: GH + 'Boids-Simulation-Research',
  },
  {
    name: 'Rootflake',
    blurb:
      'Uses AI agents to find tests in open source Java projects that randomly fail, figure out why, and fix them. Each fix must pass hundreds of reruns in a sealed sandbox before it counts.',
    tags: ['Python', 'Docker'],
    repo: GH + 'Rootflake',
  },
];
