export type Experience = {
  /** Which heading it sits under, matching the resume: EXPERIENCE or LEADERSHIP & PROGRAMS. */
  group: 'experience' | 'leadership';
  role: string;
  org: string;
  dates: string;
  place: string;
  stack: string;
  /** Text between double asterisks is bold, matching the resume. */
  bullets: string[];
  link?: { label: string; href: string };
};

export const experiences: Experience[] = [
  {
    group: 'experience',
    role: 'Full Stack Software Engineer Intern',
    org: 'Lawly',
    dates: 'Aug 2026 to Dec 2026',
    place: 'Remote',
    stack: 'TypeScript, React, Next.js, Node.js, Fastify, Drizzle ORM, PostgreSQL, Vitest',
    bullets: [
      'Built production features for a law school admissions marketplace (payments, uploads, search visibility) via **CI/CD** on **Vercel**',
      'Built a **Qwen3** AI chat assistant on **Cloudflare Workers AI** that matches applicants to consultants and tutors; **125** tests',
      'Sped up first-visit headshots from up to **6.8 s** to under **0.7 s** by replacing on-demand resizing with stored thumbnails',
      'Synced Stripe Connect payouts into **PostgreSQL** across **4** event types, immune to duplicate and out-of-order webhooks',
      'Fixed uploads that failed silently in production by sharing one validation rule across **8 Next.js** API routes; **58** tests',
    ],
  },
  {
    group: 'experience',
    role: 'Undergraduate AI Researcher',
    org: 'University of Texas at Arlington',
    dates: 'Jun 2026 to Present',
    place: 'Arlington, TX',
    stack: 'Python, PyTorch, PyTorch Geometric, NumPy, SciPy',
    bullets: [
      'Used an **NVIDIA Isaac Sim** data schema and an **8**-behavior simulator to train AI that detects how agents in a flock interact',
      'Unmasked a shortcut where distance alone scored **0.999 AUC** via pre-training controls, then eliminated all position inputs',
      'Achieved **0.93** AUC detecting which agents interact with zero position data, using a **PyTorch Geometric GRU-GNN**',
      'Benchmarked LLMs from Anthropic, OpenAI, and Google on rediscovering flocking rules across **4,320** sandboxed candidates',
      'Recovered the exact flocking rule (**0.999** R²) from an LLM-proposed term library, beating a sparse regression baseline',
    ],
    link: {
      label: 'Boids simulation code',
      href: 'https://github.com/MustafaNazeer/Boids-Simulation-Research',
    },
  },
  {
    group: 'leadership',
    role: 'Lead Systems Engineer',
    org: "NASA L'SPACE Mission Concept Academy",
    dates: 'May 2026 to Sep 2026',
    place: 'Remote',
    stack: 'Python, Matplotlib, LaTeX, Excel, Google Sheets',
    bullets: [
      'Led systems engineering and a **10-person** subteam on a lunar rover concept through **4 NASA** lifecycle reviews (MCR to PDR)',
      'Quantified rover power draw and battery energy across sortie phases in a **3**-panel **Python**/**Matplotlib** figure',
    ],
  },
  {
    group: 'leadership',
    role: 'Software Intern',
    org: 'Red Canyon Engineering & Software',
    dates: 'Jun 2026 to Aug 2026',
    place: 'Remote',
    stack: 'C, cFS, Git, Linux',
    bullets: [
      "Trained on NASA's open source core Flight System (cFS), the C framework behind flight software on NASA spaceflight missions",
      'Analyzed cFE core services and 5 standard flight apps (Data Storage, File Manager, CFDP, Memory Manager, Stored Command) across a multi repository git submodule workflow',
    ],
  },
  {
    group: 'leadership',
    role: 'Research Officer',
    org: 'ACM at UT Arlington',
    dates: 'Feb 2026 to Mar 2026',
    place: 'Arlington, TX',
    stack: 'Python',
    bullets: [
      'Proposed a study of race and gender bias in **AI** age estimation, building on **NIST FRVT** findings',
      'Designed occlusion, blur, and pixelation probes to isolate which facial features drive age-estimation errors',
    ],
  },
];
