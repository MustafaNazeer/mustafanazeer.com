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

for (const width of [1440, 1024, 390]) {
  test(`last name lines up under the first name at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const [first, last] = await page.evaluate(() => {
      const name = document.querySelector('h1 .name')!;
      const a = document.createRange();
      a.setStart(name.childNodes[1], 0);
      a.setEnd(name.childNodes[1], 1);
      const b = document.createRange();
      b.selectNodeContents(document.querySelector('h1 em')!);
      return [a.getBoundingClientRect().left, b.getBoundingClientRect().left];
    });
    expect(Math.abs(first - last)).toBeLessThan(1);
  });
}
