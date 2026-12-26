import { test, expect } from './fixtures';
import { SECTIONS } from '../../src/data/sections';
import { projects } from '../../src/data/projects';
import { profile } from '../../src/data/profile';

test.use({ javaScriptEnabled: false });

for (const s of SECTIONS) {
  test(`route /${s.id} renders its section`, async ({ page }) => {
    const res = await page.goto(`/${s.id}`);
    expect(res?.status()).toBe(200);
    await expect(page).toHaveTitle(`${s.label} | Mustafa Nazeer`);
    await expect(page.locator(`#${s.id} h2`)).toHaveText(s.label);
    await expect(page.locator(`#${s.id}`)).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-initial', s.id);
  });
}

test('portfolio shows a card for every project, with links matching the data', async ({ page }) => {
  await page.goto('/portfolio');
  const cards = page.locator('#portfolio .repo');
  await expect(cards).toHaveCount(projects.length);
  const clean = (u: string | null) => (u ?? '').replace(/\/+$/, '').toLowerCase();
  const codeLinks = await cards.locator('a.pill[aria-label$=" code"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  for (const p of projects) {
    const i = codeLinks.findIndex((h) => clean(h) === clean(p.repo));
    expect(i, `a card for ${p.name}`).toBeGreaterThanOrEqual(0);
    const live = cards.nth(i).locator('a.pill[aria-label$=" live"]');
    if (p.live) await expect(live).toHaveAttribute('href', p.live);
    else await expect(live).toHaveCount(0);
    for (const a of await cards.nth(i).locator('a[href]').all()) {
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
  }
});

test('the old GitHub address forwards to Portfolio', async ({ page }) => {
  await page.goto('/github');
  await expect(page).toHaveURL(/\/portfolio$/);
});

test('experiences groups roles under the resume headings', async ({ page }) => {
  await page.goto('/experiences');
  const lead = page.locator('#experiences .exp-group').nth(1);
  await expect(page.locator('#experiences .exp-heading')).toHaveText(['Leadership & Programs']);
  await expect(lead.locator('.exp h4')).toHaveText(['Lead Systems Engineer', 'Software Intern', 'Research Officer']);
  await expect(lead).toContainText('Red Canyon Engineering & Software');
  // Bold runs from the resume come through as bold, with no stray asterisks.
  await expect(page.locator('#experiences .exp li strong').first()).toHaveText('NVIDIA Isaac Sim');
  await expect(page.locator('#experiences')).not.toContainText('**');
  // The simulation code is linked from Research, not here.
  await expect(page.locator('#experiences a')).toHaveCount(0);
});

test('research shows the write up and links to the simulation code', async ({ page }) => {
  await page.goto('/research');
  const w = page.locator('#research');
  await expect(w.locator('h2')).toHaveText('Research');
  await expect(w.locator('h3.title')).toHaveText('Learning how flocks interact');
  await expect(w.locator('article h3')).toHaveText('The full write up');
  await expect(w.locator('a.pill', { hasText: 'Simulation code on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/MustafaNazeer/Boids-Simulation-Research',
  );
});

test('research shows simulation clips and the poster', async ({ page, request }) => {
  await page.goto('/research');
  const w = page.locator('#research');
  await expect(w.locator('.shot video')).toHaveCount(4);
  for (const name of ['leaders', 'foraging', 'obstacles']) {
    await expect(w.locator(`video[src="/research/${name}.mp4"]`)).toHaveAttribute('poster', `/research/${name}.webp`);
  }
  await expect(w.locator('video[src="/projects/boids.mp4"]')).toHaveCount(1);
  await expect(w.locator('a.poster img')).toHaveAttribute('src', '/research/poster.webp');
  await expect(w.locator('a.poster')).toHaveAttribute('href', '/research/poster-full.webp');
  for (const f of ['leaders.mp4', 'leaders.webp', 'foraging.mp4', 'foraging.webp', 'obstacles.mp4', 'obstacles.webp', 'poster.webp', 'poster-full.webp']) {
    expect((await request.get(`/research/${f}`)).status(), f).toBe(200);
  }
});

test('contact shows details without a phone', async ({ page }) => {
  await page.goto('/contact');
  const text = await page.locator('#contact').innerText();
  expect(text).toContain(profile.contact.email);
  expect(text).toContain('LinkedIn');
  expect(text).toContain(profile.contact.location);
  await expect(page.locator('#contact a[href="/resume/Mustafa-Nazeer-Resume.pdf"]:not([download])')).toHaveCount(1);
  await expect(page.locator('#contact a[href="/resume/Mustafa-Nazeer-Resume.pdf"][download]')).toHaveCount(1);
  // Logo drawing data is only coordinates and can look like a number, so leave it out.
  const html = (await page.content()).replace(/ d="[^"]*"/g, '');
  expect(html).not.toMatch(/\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}\b/);
});

test('no-JS reads top to bottom', async ({ page }) => {
  await page.goto('/');
  let prev = (await page.locator('.hero .copy').boundingBox())!.y;
  for (const s of SECTIONS) {
    const win = page.locator(`#${s.id}`);
    await expect(win).toBeVisible();
    const box = (await win.boundingBox())!;
    expect(box.y).toBeGreaterThan(prev);
    prev = box.y;
  }
});

test('nav order', async ({ page }) => {
  await page.goto('/');
  const texts = await page.locator('nav a').allTextContents();
  expect(texts.map((t) => t.trim()).filter((t) => !t.includes('@'))).toEqual([
    'About', 'Research', 'Portfolio', 'Contact', 'Experiences', 'Resume', 'Skills',
  ]);
});

test('wide nav shows plain lowercase links without brackets', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const link = page.locator('nav ul a').first();
  await expect(link).toHaveAccessibleName('About');
  expect(await link.innerText()).toBe('about');
  const marks = await link.evaluate((a) => [getComputedStyle(a, '::before').content, getComputedStyle(a, '::after').content]);
  expect(marks).toEqual(['none', 'none']);
});

test('stage has one hotspot per section', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#stage .hot[data-section]')).toHaveCount(SECTIONS.length);
});

test('hotspots are clickable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  for (const s of SECTIONS) {
    const hit = await page.evaluate((id) => {
      const hot = document.querySelector(`a.hot[data-section="${id}"]`)!;
      const r = hot.getBoundingClientRect();
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!el && hot.contains(el);
    }, s.id);
    expect(hit, `hotspot ${s.id} center is covered`).toBe(true);
  }
});

test('empty corners of the merged window pairs are not clickable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  // Image pixels inside each pair's bounding box but outside both windows.
  for (const [id, x, y] of [['contact', 520, 445], ['contact', 1000, 180], ['resume', 1660, 200], ['resume', 2260, 520]] as const) {
    const hit = await page.evaluate(([id, x, y]) => {
      const img = document.querySelector('#stage img')!.getBoundingClientRect();
      const el = document.elementFromPoint(img.left + (x / 2752) * img.width, img.top + (y / 1536) * img.height);
      return !!el && !!el.closest(`a.hot[data-section="${id}"]`);
    }, [id, x, y] as const);
    expect(hit, `${id} at ${x},${y}`).toBe(false);
  }
});

test('hint says click with a mouse', async ({ page }) => {
  await page.goto('/');
  expect((await page.locator('.hint').innerText()).trim()).toBe('$ click any screen to explore');
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test('hint says tap', async ({ page }) => {
    await page.goto('/');
    expect((await page.locator('.hint').innerText()).trim()).toBe('$ tap any screen to explore');
  });
});

test('hovering a screen lights its whole shape', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hit = page.locator('a.hot[data-section="research"] .fill');
  await expect(hit).toHaveCSS('fill', 'rgba(0, 0, 0, 0)');
  await page.locator('a.hot[data-section="research"]').hover();
  await expect(hit).toHaveCSS('fill', 'rgba(200, 232, 250, 0.16)');
});

test('pointing at the person still selects Experiences', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const at = async (x: number, y: number) =>
    page.evaluate(([x, y]) => {
      const img = document.querySelector('#stage img')!.getBoundingClientRect();
      const el = document.elementFromPoint(img.left + (x / 2752) * img.width, img.top + (y / 1536) * img.height);
      return el?.closest('a.hot')?.getAttribute('data-section') ?? null;
    }, [x, y]);
  expect(await at(1380, 600)).toBe('experiences'); // head
  expect(await at(1150, 600)).toBe('experiences'); // screen beside the head
});

test('no dialog roles without JS', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[role="dialog"], [aria-modal]')).toHaveCount(0);
});

test('unknown paths serve the 404 page', async ({ page }) => {
  await page.goto('/nope');
  await expect(page).toHaveTitle('Not found | Mustafa Nazeer');
  await expect(page.getByText('This page does not exist.')).toBeVisible();
  await expect(page.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/');
});

test('resume window shows the page with open and download links', async ({ page }) => {
  await page.goto('/resume');
  const win = page.locator('#resume');
  await expect(win.getByRole('link', { name: 'Open PDF' })).toHaveAttribute('href', '/resume/Mustafa-Nazeer-Resume.pdf');
  await expect(win.locator('a[download]')).toHaveAttribute('download', 'Mustafa-Nazeer-Resume.pdf');
  const img = win.locator('img');
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBe(1700);
});

test('skills window lists every group', async ({ page }) => {
  await page.goto('/skills');
  const win = page.locator('#skills');
  await expect(win.locator('dt')).toHaveText(['Languages', 'Frameworks', 'Machine Learning & Data', 'Databases & Testing', 'Developer Tools']);
  await expect(win.locator('.tags li')).toHaveCount(48);
  await expect(win.locator('.tags li svg')).toHaveCount(48);
  await expect(win.locator('.tags li', { hasText: 'Python' })).toHaveCSS('background-color', 'rgb(55, 118, 171)');
});


test('the whole space between two nav bars is clickable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const cells = await page.evaluate(() => {
    const bar = document.querySelector('nav ul')!.getBoundingClientRect();
    const links = [...document.querySelectorAll('nav ul a')].map((a) => a.getBoundingClientRect());
    return { barH: bar.height, linkH: links.map((r) => r.height), gaps: links.slice(1).map((r, i) => r.left - links[i].right) };
  });
  // Each link fills the bar top to bottom (less its 1px border), and the only space between
  // two links is the bar character itself.
  for (const h of cells.linkH) expect(h).toBeGreaterThanOrEqual(cells.barH - 2);
  for (const g of cells.gaps) expect(g).toBeLessThan(9);
});

test('contact labels and the name and email fields are bold, the typed text is not', async ({ page }) => {
  await page.goto('/contact');
  const w = page.locator('#contact');
  for (const k of await w.locator('.contact-list .k').all()) await expect(k).toHaveCSS('font-weight', '700');
  await expect(w.locator('label', { hasText: 'Name' })).toHaveCSS('font-weight', '700');
  await expect(w.locator('label', { hasText: 'Email' }).first()).toHaveCSS('font-weight', '700');
  await expect(w.locator('label', { hasText: 'Message' })).toHaveCSS('font-weight', '700');
  await expect(w.locator('input[name="email"]')).toHaveCSS('font-weight', '400');
  await expect(w.locator('textarea')).toHaveCSS('font-weight', '400');
});

test('skills group titles are bold', async ({ page }) => {
  await page.goto('/skills');
  const titles = page.locator('#skills .skills dt');
  await expect(titles.first()).toBeVisible();
  for (const t of await titles.all()) await expect(t).toHaveCSS('font-weight', '700');
});

test('experience lines put the dates on the right, and under the place on phones', async ({ page }) => {
  await page.goto('/experiences');
  const meta = page.locator('#experiences .meta').first();
  await expect(meta.locator('.where')).toHaveText('University of Texas at Arlington, Arlington, TX');
  await expect(meta.locator('.when')).toHaveText('Jun. 2026 – Present');
  // Measured in the line's own layout, so the window's opening animation does not matter.
  const layout = () =>
    meta.evaluate((m) => {
      const [where, when] = [m.querySelector('.where')!, m.querySelector('.when')!].map((e) => e as HTMLElement);
      return { rightGap: m.clientWidth - (when.offsetLeft - m.offsetLeft + when.offsetWidth), drop: when.offsetTop - where.offsetTop };
    });
  await expect.poll(async () => (await layout()).rightGap).toBeLessThan(2);
  expect((await layout()).drop).toBe(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/experiences');
  await expect.poll(async () => (await layout()).drop).toBeGreaterThan(5);
});

test('portfolio cards use the site wording, not the GitHub description', async ({ page }) => {
  await page.goto('/portfolio');
  const card = page.locator('#portfolio .repo', { has: page.locator('h3', { hasText: 'Meridian' }) });
  await expect(card.locator('.desc')).toHaveText(
    'A simulated stock exchange that matches buy and sell orders the way real markets do, with a live page where you can watch it trade.',
  );
});

test('portfolio has a SpaceFlux card with its code link', async ({ page }) => {
  await page.goto('/portfolio');
  const card = page.locator('#portfolio .repo', { has: page.locator('h3', { hasText: 'SpaceFlux' }) });
  await expect(card.locator('.desc')).toHaveText(
    'A system that watches live satellite and space weather data as it arrives. It spots satellites on course to pass dangerously close to the space station, and solar storms that could affect them.',
  );
  await expect(card.locator('a.pill', { hasText: 'code' })).toHaveAttribute('href', 'https://github.com/MustafaNazeer/SpaceFlux');
});

test('portfolio cards show in the chosen order', async ({ page }) => {
  await page.goto('/portfolio');
  await expect(page.locator('#portfolio .repo h3')).toHaveText([
    'Rootflake',
    'SafeEyes',
    'Meridian',
    'SpaceFlux',
    'BaselineMS',
    'Vega',
    'AnabolicAI',
    'Boids Simulation Research',
    'AdrenalineAI',
  ]);
});

test('portfolio has a Rootflake card with its code link', async ({ page }) => {
  await page.goto('/portfolio');
  const card = page.locator('#portfolio .repo', { has: page.locator('h3', { hasText: 'Rootflake' }) });
  await expect(card.locator('.desc')).toHaveText(
    'Uses AI agents to find tests in open source Java projects that randomly fail, figure out why, and fix them. Each fix must pass hundreds of reruns in a sealed sandbox before it counts.',
  );
  await expect(card.locator('a.pill', { hasText: 'code' })).toHaveAttribute('href', 'https://github.com/MustafaNazeer/Rootflake');
});

test('AdrenalineAI, AnabolicAI, BaselineMS and Rootflake cards show their pictures, Boids, SpaceFlux and SafeEyes show clips', async ({ page, request }) => {
  await page.goto('/portfolio');
  const card = (name: string) => page.locator('#portfolio .repo', { has: page.locator('h3', { hasText: name }) });
  await expect(card('AdrenalineAI').locator('.shot img')).toHaveAttribute('src', '/projects/adrenalineai.webp');
  await expect(card('AnabolicAI').locator('.shot img')).toHaveAttribute('src', '/projects/anabolicai.webp');
  await expect(card('BaselineMS').locator('.shot img')).toHaveAttribute('src', '/projects/baselinems.webp');
  await expect(card('Rootflake').locator('.shot img')).toHaveAttribute('src', '/projects/rootflake.webp');
  await expect(card('Rootflake').locator('.shot img')).toHaveCSS('object-fit', 'contain');
  await expect(card('AdrenalineAI').locator('.shot img')).toHaveCSS('object-fit', 'contain');
  await expect(card('BaselineMS').locator('.shot img')).toHaveCSS('object-fit', 'contain');
  await expect(card('SpaceFlux').locator('.shot video')).toHaveCSS('object-fit', 'contain');
  const clip = card('Boids Simulation Research').locator('.shot video');
  await expect(clip).toHaveAttribute('src', '/projects/boids.mp4');
  await expect(clip).toHaveAttribute('poster', '/projects/boids.webp');
  for (const attr of ['muted', 'loop', 'playsinline']) await expect(clip).toHaveAttribute(attr, '');
  await expect(card('SpaceFlux').locator('.shot video')).toHaveAttribute('src', '/projects/spaceflux.mp4');
  await expect(card('SafeEyes').locator('.shot video')).toHaveAttribute('src', '/projects/safeeyes.mp4');
  await expect(card('SafeEyes').locator('.shot video')).toHaveAttribute('poster', '/projects/safeeyes.webp');
  for (const f of ['adrenalineai.webp', 'anabolicai.webp', 'boids.mp4', 'boids.webp', 'spaceflux.mp4', 'spaceflux.webp', 'safeeyes.mp4', 'safeeyes.webp', 'baselinems.webp', 'rootflake.webp']) {
    expect((await request.get(`/projects/${f}`)).status()).toBe(200);
  }
});
