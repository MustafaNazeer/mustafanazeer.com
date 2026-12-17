export type Profile = {
  name: string;
  intro: string;
  about: string[];
  contact: { email: string; linkedin: string; github: string; resume: string; location: string };
};

export const profile: Profile = {
  name: 'Mustafa Nazeer',
  intro: 'Undergraduate AI Researcher @ UTA | Prev. Full-Stack SWE Intern @ Lawly | Computer Science @ UT Arlington ’27',
  about: [
    "I'm a computer science student at the University of Texas at Arlington, graduating in May 2027, and I'm from the DFW area. I like understanding how things work under the hood, and I spend most of my time on full-stack software engineering, machine learning research and performance critical systems.",
    "What drives me is curiosity and a desire to keep improving, and that carries over outside of code. When I'm not building something, I'm usually at the gym lifting or traveling somewhere new.",
  ],
  contact: {
    email: 'Mustafa.nazeer06@gmail.com',
    linkedin: 'https://linkedin.com/in/mustafa-nazeer',
    github: 'https://github.com/MustafaNazeer',
    resume: '/resume/Mustafa-Nazeer-Resume.pdf',
    location: 'Grand Prairie, Texas',
  },
};

/** Public Turnstile site key for the contact form (the secret lives only in the Worker). */
export const TURNSTILE_SITE_KEY = '0x4AAAAAAGvfnmySc5pN22c8';
