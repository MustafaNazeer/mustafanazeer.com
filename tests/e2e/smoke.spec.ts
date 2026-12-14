import { test, expect } from '@playwright/test';

test('home renders name', async ({ page }) => {
  await page.goto('/');
  const h1 = page.locator('h1');
  await expect(h1).toContainText('Mustafa');
  await expect(h1).toContainText('Nazeer');
  await expect(page).toHaveTitle('Mustafa Nazeer');
});
