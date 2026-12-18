import { test, expect } from './fixtures';
import { profile } from '../../src/data/profile';

const SITE = 'https://mustafanazeer.com';

for (const path of ['/', '/portfolio']) {
  test(`og tags on ${path}`, async ({ page }) => {
    await page.goto(path);
    const meta = (p: string) =>
      page.locator(`meta[property="${p}"], meta[name="${p}"]`).first().getAttribute('content');
    expect(await meta('og:title')).toBe(await page.title());
    expect(await meta('og:description')).toBe(profile.intro);
    expect(await meta('og:image')).toBe(`${SITE}/og.jpg`);
    expect(await meta('og:url')).toBe(`${SITE}${path}`);
    expect(await meta('twitter:card')).toBe('summary_large_image');
  });
}

test('section titles', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Mustafa Nazeer');
  await page.goto('/portfolio');
  await expect(page).toHaveTitle('Portfolio | Mustafa Nazeer');
});

test('the tab title follows the window as you move around', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page).toHaveTitle('Mustafa Nazeer');
  await page.click('nav a[data-section=contact]');
  await expect(page).toHaveTitle('Contact | Mustafa Nazeer');
  await page.click('nav a[data-section=about]');
  await expect(page).toHaveTitle('About | Mustafa Nazeer');
  await page.keyboard.press('Escape');
  await expect(page).toHaveTitle('Mustafa Nazeer');
  await page.goBack();
  await expect(page).toHaveTitle('About | Mustafa Nazeer');
  await page.goto('/contact');
  await expect(page).toHaveTitle('Contact | Mustafa Nazeer');
  await page.click('#contact .close');
  await expect(page).toHaveTitle('Mustafa Nazeer');
});

test('favicon is linked and served', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
  expect(hrefs).toEqual(['/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png']);
  for (const href of hrefs) expect((await request.get(href!)).status()).toBe(200);
});

test('resume link resolves', async ({ page, request }) => {
  await page.goto('/contact');
  const href = await page.locator('#contact').getByRole('link', { name: 'Resume (PDF)' }).getAttribute('href');
  const res = await request.get(href!);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('application/pdf');
});

test('scene image is responsive', async ({ page }) => {
  await page.goto('/');
  const img = page.locator('#stage img');
  const srcset = (await img.getAttribute('srcset')) ?? '';
  expect(srcset).toContain('1600w');
  expect(srcset).toContain('2752w');
  expect(((await img.getAttribute('alt')) ?? '').length).toBeGreaterThan(0);
});
