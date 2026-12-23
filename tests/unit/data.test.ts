import { existsSync } from 'node:fs';
import { REPO_CARDS, liveFor } from '../../src/data/repo-cards';
import { describe, it, expect } from 'vitest';
import { profile } from '../../src/data/profile';
import { projects } from '../../src/data/projects';
import { experiences } from '../../src/data/experiences';
import { SECTIONS, IMAGE_ASPECT, layer, localPoints, pageTitle } from '../../src/data/sections';
import { skills } from '../../src/data/skills';
import { badge, inkFor, CODE_PATH } from '../../src/lib/badges';
import { isScreenPixel } from '../../src/scripts/livefill';

describe('profile', () => {
  it('about is verbatim', () => {
    expect(profile.about).toHaveLength(2);
    expect(profile.about[0]).toBe(
      "I'm a computer science student at the University of Texas at Arlington, graduating in May 2027, and I'm from the DFW area. I like understanding how things work under the hood, and I spend most of my time on full-stack software engineering, machine learning research and performance critical systems.",
    );
    expect(profile.about[1]).toBe(
      "What drives me is curiosity and a desire to keep improving, and that carries over outside of code. When I'm not building something, I'm usually at the gym lifting or traveling somewhere new.",
    );
  });

  it('headline', () => {
    expect(profile.intro).toBe('Undergraduate AI Researcher @ UTA | Prev. Full-Stack SWE Intern @ Lawly | Computer Science @ UT Arlington ’27');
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
      'SpaceFlux',
      'SafeEyes',
      'AdrenalineAI',
      'AnabolicAI',
      'Boids Simulation Research',
      'Rootflake',
    ]);
    for (const p of projects) expect(p.repo.startsWith('https://github.com/MustafaNazeer/')).toBe(true);
    const live = Object.fromEntries(projects.filter((p) => p.live).map((p) => [p.name, p.live]));
    expect(live).toEqual({
      Meridian: 'https://meridian-orderbook.pages.dev/',
      Vega: 'https://vega-2rd.pages.dev/',
      AdrenalineAI: 'https://adrenalineai.streamlit.app/',
      AnabolicAI: 'https://anabolicai.app',
    });
  });
});

describe('experiences', () => {
  it('orders orgs and carries the key details', () => {
    expect(experiences.map((e) => e.org)).toEqual([
      'University of Texas at Arlington',
      'Lawly',
      "NASA L'SPACE Mission Concept Academy",
      'Red Canyon Engineering & Software',
      'ACM at UT Arlington',
    ]);
    expect(experiences.map((e) => e.group)).toEqual(['experience', 'experience', 'leadership', 'leadership', 'leadership']);
    expect(experiences[3]).toMatchObject({ role: 'Software Intern', dates: 'Jun. 2026 – Aug. 2026', stack: 'C, cFS, Git, Linux' });
    expect(experiences[1].dates).toBe('Aug. 2026 – Dec. 2026');
    expect(experiences[0].dates).toBe('Jun. 2026 – Present');
    expect(experiences.map((e) => e.bullets.length)).toEqual([5, 5, 2, 2, 2]);
  });

  it('has a badge for every technology', () => {
    for (const e of experiences) {
      for (const name of e.stack.split(',').map((s) => s.trim()).filter(Boolean)) {
        expect(() => badge(name), name).not.toThrow();
      }
    }
  });
});

describe('sections', () => {
  it('ids in nav order with traced outlines', () => {
    expect(SECTIONS.map((s) => s.id)).toEqual(['about', 'research', 'portfolio', 'contact', 'experiences', 'resume', 'skills']);
    const sec = (id: string) => SECTIONS.find((s) => s.id === id)!;
    // Traced in image pixels: monitor and laptop screens are four corners, the merged
    // window pairs follow both windows' edges.
    expect(sec('portfolio').outline).toEqual([[280, 490], [903, 529], [903, 828], [704, 828], [712, 952], [280, 979]]);
    expect(sec('research').outline).toHaveLength(8);
    expect(sec('about').outline).toHaveLength(11);
    expect(sec('experiences').edge).toHaveLength(9);
    expect(SECTIONS.filter((s) => s.edge).map((s) => s.id)).toEqual(['experiences']);
    expect(sec('contact').outline).toEqual([[503, 149], [873, 149], [873, 227], [1017, 227], [1017, 461], [645, 461], [645, 420], [503, 420]]);
    expect(sec('resume').outline).toEqual([[1843, 149], [2280, 149], [2280, 390], [2050, 390], [2050, 541], [1637, 541], [1637, 286], [1843, 286]]);
    // The screen rect is the outline's bounding box, in percent of the image.
    expect(sec('experiences').screen).toEqual({ x: 35.1, y: 24.48, w: 29.87, h: 32.1 });
    expect(sec('skills').screen).toEqual({ x: 85.86, y: 26.24, w: 7.67, h: 19.01 });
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


describe('layer', () => {
  it('puts smaller screens in front, as the art draws them', () => {
    const z = (id: string) => layer(SECTIONS.find((s) => s.id === id)!);
    expect(z('contact')).toBeGreaterThan(z('experiences'));
    expect(z('resume')).toBeGreaterThan(z('experiences'));
    expect(z('resume')).toBeGreaterThan(z('research'));
    expect(z('skills')).toBeGreaterThan(z('research'));
    expect(z('about')).toBeGreaterThan(z('portfolio'));
    expect(z('about')).toBeGreaterThan(z('experiences'));
    expect(new Set(SECTIONS.map(layer)).size).toBe(SECTIONS.length);
  });
});

describe('skill badges', () => {
  it('every skill has a badge with a logo', () => {
    for (const g of skills) for (const s of g.items) expect(badge(s).path.length).toBeGreaterThan(10);
  });
  it('borrowed logos and the generic icon', () => {
    expect(badge('Java').bg).toBe('#000000');
    expect(badge('Alembic').path).toBe(badge('SQLAlchemy').path);
    for (const s of ['XGBoost', 'Playwright', 'fast-check']) expect(badge(s).path).toBe(CODE_PATH);
  });
  it('text picks the more readable of black and white', () => {
    expect(inkFor('#000000')).toBe('#ffffff');
    expect(inkFor('#F7DF1E')).toBe('#000000');
  });
  it('unknown skills fail the build', () => {
    expect(() => badge('Cobol')).toThrow();
  });
});

describe('localPoints', () => {
  it('maps the outline into its bounding box, in percent', () => {
    const skills = SECTIONS.find((s) => s.id === 'skills')!;
    expect(localPoints(skills)).toBe('0,0 100,0 100,100 0,100');
    for (const s of SECTIONS) {
      for (const v of localPoints(s).split(/[ ,]/).map(Number)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
      if (s.edge) for (const v of localPoints(s, s.edge).split(/[ ,]/).map(Number)) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
    }
  });
});

describe('experiences fill', () => {
  // Ray casting point-in-polygon.
  const inside = (pt: [number, number], poly: [number, number][]) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i];
      const [xj, yj] = poly[j];
      if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  it('covers the screen, including behind the person, but not the floating windows or laptop', () => {
    const exp = SECTIONS.find((s) => s.id === 'experiences')!;
    expect(exp.liveFill).toBe(true);
    expect(inside([1380, 600], exp.fill!)).toBe(true); // behind the head: left out per pixel instead
    expect(inside([990, 400], exp.fill!)).toBe(false); // under the Contact window
    expect(inside([1700, 450], exp.fill!)).toBe(false); // under the Resume window
    expect(inside([1050, 850], exp.fill!)).toBe(false); // laptop
    expect(SECTIONS.filter((s) => s.liveFill).map((s) => s.id)).toEqual(['experiences']);
  });
  it('tells screen pixels from the person', () => {
    expect(isScreenPixel(224, 242, 252)).toBe(true); // ice blue screen
    expect(isScreenPixel(252, 234, 204)).toBe(false); // the old cream, no longer on screen
    expect(isScreenPixel(12, 16, 38)).toBe(false); // hair
    expect(isScreenPixel(196, 128, 88)).toBe(false); // skin
    expect(isScreenPixel(236, 241, 250)).toBe(false); // white shirt
  });
});

describe('repo cards', () => {
  it('every tech has a badge and every image exists', () => {
    for (const [name, c] of Object.entries(REPO_CARDS)) {
      expect(c.tech.length, name).toBeGreaterThan(0);
      for (const t of c.tech) expect(() => badge(t)).not.toThrow();
      if (c.image) expect(existsSync(`public/projects/${c.image}.webp`), name).toBe(true);
    }
  });

  it('live links come from the Portfolio data', () => {
    expect(liveFor('https://github.com/MustafaNazeer/AnabolicAI')).toBe('https://anabolicai.app');
    expect(liveFor('https://github.com/MustafaNazeer/SafeEyes')).toBeUndefined();
  });
});

describe('pageTitle', () => {
  it('names the window, or just the site at home', () => {
    expect(pageTitle(null)).toBe('Mustafa Nazeer');
    expect(pageTitle('contact')).toBe('Contact | Mustafa Nazeer');
  });
});
