export type Profile = {
  name: string;
  intro: string;
  about: string[];
  contact: { email: string; linkedin: string; github: string; resume: string; location: string };
};

export const profile: Profile = {
  name: 'Mustafa Nazeer',
  intro: 'Full-Stack SWE Intern @ Lawly | Undergraduate AI Researcher @ UTA | Computer Science @ UT Arlington ’27',
  about: [
    "I'm a computer science student at the University of Texas at Arlington, graduating in May 2027, with interests in software engineering, artificial intelligence, and high performance systems.",
    "I enjoy solving challenging problems, understanding how things work under the hood, and engineering software that has a meaningful impact. My experience spans full-stack software engineering, machine learning research, and performance critical applications.",
    "What drives me is curiosity and a desire to continuously improve. Whether I'm developing production software, experimenting with machine learning models, or optimizing an application, I approach my work with an emphasis on performance, reliability, and measurable results.",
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
