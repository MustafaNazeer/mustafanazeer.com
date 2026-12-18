import { test, expect } from './fixtures';

test('home renders name', async ({ page }) => {
  await page.goto('/');
  const h1 = page.locator('h1');
  await expect(h1).toContainText('Mustafa');
  await expect(h1).toContainText('Nazeer');
  await expect(page).toHaveTitle('Mustafa Nazeer');
});

test('home shows the intro as now / prev / edu lines, and one cursor, blinking in the hint', async ({ page }) => {
  await page.goto('/');
  const lines = page.locator('.copy .lede .ln');
  await expect(lines).toHaveText([
    'now  = "Undergraduate AI Researcher @ UTA"',
    'prev = "Full-Stack SWE Intern @ Lawly"',
    'edu  = "Computer Science @ UT Arlington ’27"',
  ]);
  await expect(page.locator('.copy .cur')).toHaveCount(1);
  await expect(page.locator('.hint .cur')).toHaveCount(1);
  await expect(page.locator('h1 .cur, h1 .block')).toHaveCount(0);
});
