import { test, expect, type Page } from './fixtures';

/** Stands in for the Turnstile script so the test runs offline and always gets a token. */
async function fakeTurnstile(page: Page) {
  await page.route('https://challenges.cloudflare.com/**', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: `window.turnstile = { render(el, o) { setTimeout(() => o.callback('tok'), 50); return 'w'; }, reset() {} };
             window.onTurnstileLoad();`,
    }),
  );
}

test.use({ viewport: { width: 1440, height: 900 } });

test('resume download button saves the PDF', async ({ page }) => {
  await page.goto('/contact');
  const link = page.locator('#contact a[download]');
  await expect(link).toHaveText('Download');
  await expect(link).toHaveAttribute('href', '/resume/Mustafa-Nazeer-Resume.pdf');
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toBe('Mustafa-Nazeer-Resume.pdf');
});

test('form sends a message with a spam token', async ({ page }) => {
  await fakeTurnstile(page);
  let sent: Record<string, string> | null = null;
  await page.route('**/api/contact', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto('/contact');
  const form = page.locator('#contact-form');
  await form.getByLabel('Name').fill('Ada');
  await form.getByLabel('Email').fill('ada@example.com');
  await form.getByLabel('Message').fill('Hello');
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(form.locator('.status')).toHaveText(/message was sent/);
  expect(sent).toMatchObject({ name: 'Ada', email: 'ada@example.com', message: 'Hello', token: 'tok', website: '' });
  await expect(form.getByLabel('Name')).toHaveValue('');
});

test('form explains a missing field and shows server errors', async ({ page }) => {
  await fakeTurnstile(page);
  await page.route('**/api/contact', (route) => route.fulfill({ status: 403, json: { ok: false, error: 'The spam check failed.' } }));
  await page.goto('/contact');
  const form = page.locator('#contact-form');
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(form.locator('.status')).toHaveText(/fill in your name/);
  await form.getByLabel('Name').fill('Ada');
  await form.getByLabel('Email').fill('ada@example.com');
  await form.getByLabel('Message').fill('Hello');
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(form.locator('.status')).toHaveText('The spam check failed.');
  await expect(form.locator('.status')).toHaveClass(/error/);
});

test('form is hidden without scripting, the email stays', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/contact');
  await expect(page.locator('#contact-form')).toBeHidden();
  await expect(page.locator('#contact .email')).toBeVisible();
  await ctx.close();
});

test('closing the window clears the message under the form', async ({ page }) => {
  await fakeTurnstile(page);
  await page.route('**/api/contact', (route) => route.fulfill({ json: { ok: true } }));
  await page.goto('/contact');
  const form = page.locator('#contact-form');
  const status = form.locator('.status');
  const reopen = async () => {
    await page.locator('#contact .back').click();
    await expect(page.locator('#contact')).not.toHaveClass(/\bopen\b/);
    await expect(status).toHaveText('');
    await page.locator('nav a[href="/contact"]').click();
    await expect(page.locator('#contact')).toHaveClass(/\bopen\b/);
    await expect(status).toHaveText('');
  };

  await form.getByRole('button', { name: 'Send' }).click();
  await expect(status).toHaveText(/fill in your name/);
  await reopen();

  await form.getByLabel('Name').fill('Ada');
  await form.getByLabel('Email').fill('ada@example.com');
  await form.getByLabel('Message').fill('Hello');
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(status).toHaveText(/message was sent/);
  await reopen();
});

test('an error clears once they start typing', async ({ page }) => {
  await page.goto('/contact');
  const form = page.locator('#contact-form');
  await form.getByRole('button', { name: 'Send' }).click();
  await expect(form.locator('.status')).toHaveText(/fill in your name/);
  await form.getByLabel('Name').pressSequentially('A');
  await expect(form.locator('.status')).toHaveText('');
});

test('a message clears on its own after 10 seconds', async ({ page }) => {
  await page.clock.install();
  await page.goto('/contact');
  const form = page.locator('#contact-form');
  await form.getByRole('button', { name: 'Send' }).click();
  const status = form.locator('.status');
  await expect(status).toHaveText(/fill in your name/);
  await page.clock.runFor(9_000);
  await expect(status).toHaveText(/fill in your name/);
  await page.clock.runFor(1_500);
  await expect(status).toHaveText('');
});

test('contact buttons lift and links turn teal on hover', async ({ page }) => {
  await fakeTurnstile(page);
  await page.goto('/contact');
  const send = page.locator('#contact button[type="submit"]');
  await expect(send).toBeVisible();
  const before = await send.evaluate((e) => getComputedStyle(e).backgroundColor);
  await send.hover();
  await expect(send).not.toHaveCSS('transform', 'none');
  await expect(send).not.toHaveCSS('box-shadow', 'none');
  await expect.poll(() => send.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(before);
  // Send and esc flip to the window's light fill with dark text.
  const body = await page.evaluate(() => getComputedStyle(document.querySelector('#contact')!).getPropertyValue('--window-body').trim());
  expect(body).toBe('#f5ecd9');
  await expect(send).toHaveCSS('background-color', 'rgb(245, 236, 217)');
  const esc = page.locator('#contact .bar .back');
  // The window focuses esc on open; it stays dark until the pointer is on it.
  await page.mouse.move(5, 450);
  await expect(esc).toHaveCSS('background-color', 'rgb(10, 26, 46)');
  await expect(esc).toHaveCSS('outline-style', 'none');
  await esc.hover();
  await expect(esc).toHaveCSS('background-color', 'rgb(245, 236, 217)');
  await expect(esc).not.toHaveCSS('transform', 'none');
  const copy = page.locator('#contact .copy-email');
  await copy.hover();
  await expect(copy).not.toHaveCSS('transform', 'none');
  const link = page.locator('#contact .contact-list a.v').first();
  await link.hover();
  await expect(link).toHaveCSS('color', 'rgb(13, 148, 136)');
});

test('esc shows a focus ring only after the keyboard is used', async ({ page }) => {
  await page.goto('/contact');
  const esc = page.locator('#contact .bar .back');
  await expect(esc).toBeFocused();
  await expect(esc).toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(esc).toBeFocused();
  await expect(esc).toHaveCSS('outline-style', 'solid');
});
