import { test, expect } from '@playwright/test';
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

test('portfolio shows 7 rows with links matching the data', async ({ page }) => {
  await page.goto('/portfolio');
  const rows = page.locator('#portfolio .row');
  await expect(rows).toHaveCount(7);
  for (let i = 0; i < projects.length; i++) {
    const hrefs = await rows.nth(i).locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    const expected = [projects[i].live, projects[i].repo].filter(Boolean);
    expect(hrefs).toEqual(expected);
    for (const a of await rows.nth(i).locator('a').all()) {
      await expect(a).toHaveAttribute('target', '_blank');
      await expect(a).toHaveAttribute('rel', /noopener/);
    }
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
  expect(await page.content()).not.toMatch(/\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}\b/);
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
  const texts = await page.locator('nav a').allInnerTexts();
  expect(texts.map((t) => t.trim()).filter((t) => !t.includes('@'))).toEqual([
    'Home', 'About', 'GitHub', 'Portfolio', 'Contact', 'Experiences', 'Resume', 'Skills', 'Education',
  ]);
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
});

test('education window shows the degree and coursework', async ({ page }) => {
  await page.goto('/education');
  const win = page.locator('#education');
  await expect(win.getByRole('heading', { name: 'Education' })).toBeVisible();
  await expect(win).toContainText('University of Texas at Arlington');
  await expect(win).toContainText('Bachelor of Science in Computer Science');
  await expect(win).toContainText('GPA 3.8');
  await expect(win).toContainText('May 2027');
  await expect(win.locator('.tags li')).toHaveCount(7);
});
