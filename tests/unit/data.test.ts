import { describe, it, expect } from 'vitest';
import { profile } from '../../src/data/profile';
import { projects } from '../../src/data/projects';
import { experiences } from '../../src/data/experiences';
import { SECTIONS, IMAGE_ASPECT } from '../../src/data/sections';
import { skills } from '../../src/data/skills';
import { education } from '../../src/data/education';

describe('profile', () => {
  it('about is verbatim', () => {
    expect(profile.about).toHaveLength(3);
    expect(profile.about[0]).toBe(
      "I'm a computer science student at the University of Texas at Arlington, graduating in May 2027, with interests in software engineering, artificial intelligence, and high performance systems.",
    );
    expect(profile.about[1]).toContain('full-stack software engineering');
  });

  it('headline', () => {
    expect(profile.intro).toBe('Full-Stack SWE Intern @ Lawly | Undergraduate AI Researcher @ UTA | Computer Science @ UT Arlington ’27');
  });

  it('contact', () => {
    expect(profile.contact).toEqual({
      email: 'Mustafa.nazeer06@gmail.com',
      linkedin: 'https://linkedin.com/in/mustafa-nazeer',
      github: 'https://github.com/MustafaNazeer',
      resume: '/resume/Mustafa-Nazeer-Resume.pdf',
      location: 'Grand Prairie, Texas',
    });
  });

  it('no phone number', () => {
    expect(JSON.stringify({ profile, projects, experiences })).not.toMatch(/\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}\b/);
  });
});

describe('projects', () => {
  it('lists the projects in order with repos and live links', () => {
    expect(projects.map((p) => p.name)).toEqual([
      'Meridian',
      'Vega',
      'BaselineMS',
      'SafeEyes',
      'AdrenalineAI',
      'AnabolicAI',
      'Boids Simulation Research',
    ]);
    for (const p of projects) expect(p.repo.startsWith('https://github.com/MustafaNazeer/')).toBe(true);
    const live = Object.fromEntries(projects.filter((p) => p.live).map((p) => [p.name, p.live]));
    expect(live).toEqual({
      Meridian: 'https://meridian-orderbook.pages.dev/',
      Vega: 'https://vega-2rd.pages.dev/',
      AdrenalineAI: 'https://adrenalineai.streamlit.app/',
      AnabolicAI: 'https://onyx-kappa-five.vercel.app',
    });
  });
});

describe('experiences', () => {
  it('orders orgs and carries the key details', () => {
    expect(experiences.map((e) => e.org)).toEqual([
      'Lawly',
      'University of Texas at Arlington',
      "NASA L'SPACE Mission Concept Academy",
      'ACM at UT Arlington',
    ]);
    expect(experiences[0].dates).toBe('Aug 2026 to present');
    expect(experiences[1].link?.href).toBe('https://github.com/MustafaNazeer/Boids-Simulation-Research');
    expect(experiences.map((e) => e.bullets.length)).toEqual([5, 5, 2, 2]);
  });
});

describe('sections', () => {
  it('ids in nav order with the constraint rects', () => {
    expect(SECTIONS.map((s) => s.id)).toEqual(['about', 'github', 'portfolio', 'contact', 'experiences', 'resume', 'skills', 'education']);
    const rect = (id: string) => SECTIONS.find((s) => s.id === id)!.screen;
    expect(rect('portfolio')).toEqual({ x: 35.1, y: 24.5, w: 29.8, h: 32.2 });
    expect(rect('experiences')).toEqual({ x: 10.2, y: 31.9, w: 22.5, h: 31.9 });
    expect(rect('github')).toEqual({ x: 67.2, y: 32.6, w: 22.8, h: 31.2 });
    expect(rect('contact')).toEqual({ x: 26.0, y: 54.4, w: 14.4, h: 15.9 });
    expect(rect('about')).toEqual({ x: 18.3, y: 9.6, w: 13.4, h: 17.4 });
    expect(rect('resume')).toEqual({ x: 67.0, y: 9.6, w: 15.8, h: 15.6 });
    expect(rect('skills')).toEqual({ x: 59.4, y: 18.5, w: 15.0, h: 16.8 });
    expect(rect('education')).toEqual({ x: 85.9, y: 26.2, w: 7.6, h: 19.0 });
    for (const s of SECTIONS) {
      const r = s.screen;
      expect(r.x).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.x + r.w).toBeLessThanOrEqual(100);
      expect(r.y + r.h).toBeLessThanOrEqual(100);
    }
    expect(IMAGE_ASPECT).toBeCloseTo(1.7917, 4);
  });
});

describe('skills', () => {
  it('matches the resume Skills section', () => {
    expect(skills.map((g) => g.label)).toEqual([
      'Languages', 'Frameworks', 'Machine Learning & Data', 'Databases & Testing', 'Developer Tools',
    ]);
    expect(skills.map((g) => g.items.length)).toEqual([10, 10, 8, 10, 10]);
    expect(skills[0].items[0]).toBe('Python');
    expect(skills[4].items.at(-1)).toBe('Fly.io');
  });
});

describe('education', () => {
  it('matches the resume', () => {
    expect(education).toEqual({
      school: 'University of Texas at Arlington',
      location: 'Arlington, TX',
      degree: 'Bachelor of Science in Computer Science',
      gpa: '3.8',
      graduation: 'May 2027',
      coursework: [
        'Data Structures and Algorithms',
        'Object-Oriented Programming',
        'Software Engineering',
        'Software Testing and Maintenance',
        'Database Programming',
        'Operating Systems',
        'Computer Networks',
      ],
    });
  });
});
