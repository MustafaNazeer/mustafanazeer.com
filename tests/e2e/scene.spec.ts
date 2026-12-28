import { test, expect, type Page } from './fixtures';
import { windowBox, zoomScale } from '../../src/lib/geometry';

const visibleWindowIds = (page: Page) =>
  page.locator('.win').evaluateAll((wins) =>
    wins.filter((w) => (w as HTMLElement).checkVisibility()).map((w) => w.id),
  );

/** Waits until the window has finished growing, so geometry checks see its final box. */
async function waitOpen(page: Page, id: string) {
  await expect(page.locator(`#${id} .back`)).toBeFocused();
  await settled(page, id);
}

/** Waits until the window has stopped moving or resizing. */
async function settled(page: Page, id: string) {
  await page.waitForFunction(
    (sel) => document.querySelector(sel)!.getAnimations({ subtree: true }).length === 0,
    `#${id}`,
  );
}

test.describe('desktop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('click screen opens window', async ({ page }) => {
    await page.goto('/');
    await page.click('a.hot[data-section=portfolio]');
    await expect(page.locator('#portfolio')).toBeVisible();
    await expect(page).toHaveURL(/\/portfolio$/);
    await expect(page.locator('#portfolio .back')).toBeFocused();
  });

  test('open window is a modal dialog, closed ones are not', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
    await page.click('a.hot[data-section=portfolio]');
    await waitOpen(page, 'portfolio');
    await expect(page.locator('[role="dialog"]')).toHaveCount(1);
    await expect(page.locator('#portfolio')).toHaveAttribute('role', 'dialog');
    await expect(page.locator('#portfolio')).toHaveAttribute('aria-modal', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  });

  test('nav opens and Esc closes', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('nav a[data-section=research]');
    await link.click();
    await waitOpen(page, 'research');
    await page.keyboard.press('Escape');
    await expect.poll(() => visibleWindowIds(page)).toEqual([]);
    await expect(page).toHaveURL(/\/$/);
    await expect(link).toBeFocused();
  });

  test('a click outside the window closes it, a click inside does not', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    const box = (await page.locator('#about').boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    expect(await visibleWindowIds(page)).toEqual(['about']);
    await page.mouse.click(box.x / 2, box.y + box.height / 2);
    await expect.poll(() => visibleWindowIds(page)).toEqual([]);
    await expect(page).toHaveURL(/\/$/);
  });

  test('selecting text and letting go outside the window keeps it open', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    const box = (await page.locator('#about').boundingBox())!;
    await page.mouse.move(box.x + 60, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x / 2, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    expect(await visibleWindowIds(page)).toEqual(['about']);
  });

  test('the menu still switches windows while one is open', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    await page.click('nav a[data-section=contact]');
    await waitOpen(page, 'contact');
    await expect(page).toHaveURL(/\/contact$/);
  });

  test('back button closes', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    await page.click('#about .back');
    await expect.poll(() => visibleWindowIds(page)).toEqual([]);
    await expect(page).toHaveURL(/\/$/);
  });

  test('the home cursor blinks even with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect.poll(() => page.locator('.cur').evaluate((c) => getComputedStyle(c).animationName)).toBe('blink');
  });

  test('the red dot closes the window', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    await page.click('#about .close');
    await expect.poll(() => visibleWindowIds(page)).toEqual([]);
    await expect(page).toHaveURL(/\/$/);
  });

  test('the green dot zooms the window to fill the browser and back', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    await page.click('#about .zoom');
    await settled(page, 'about');
    await expect.poll(() => page.locator('#about').boundingBox()).toEqual({ x: 0, y: 0, width: 1440, height: 900 });
    await expect(page.locator('#about .zoom')).toHaveAttribute('aria-label', 'Restore window size');
    // The window now covers the nav, so the nav is out of reach.
    await expect.poll(() => page.locator('nav').evaluate((n) => (n as HTMLElement).inert)).toBe(true);
    await page.click('#about .zoom');
    await settled(page, 'about');
    const usual = windowBox({ w: 1440, h: 900 }, 'about');
    await expect.poll(() => page.locator('#about').boundingBox()).toEqual({ x: usual.left, y: usual.top, width: usual.width, height: usual.height });
    await expect.poll(() => page.locator('nav').evaluate((n) => (n as HTMLElement).inert)).toBe(false);
  });

  test('the yellow dot minimizes to a dock tab that restores the window as it was', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=research]');
    await waitOpen(page, 'research');
    await page.locator('#research .body').evaluate((b) => (b.scrollTop = 200));
    const scrolled = await page.locator('#research .body').evaluate((b) => b.scrollTop);
    expect(scrolled).toBeGreaterThan(0);
    await page.click('#research .min');
    await expect.poll(() => visibleWindowIds(page)).toEqual([]);
    await expect(page).toHaveURL(/\/$/);
    const tab = page.locator('#dock button');
    await expect(tab).toHaveText('~/research');
    await expect(tab).toBeFocused();
    await tab.click();
    await waitOpen(page, 'research');
    await expect(page).toHaveURL(/\/research$/);
    await expect(page.locator('#dock')).toBeHidden();
    await expect.poll(() => page.locator('#research .body').evaluate((b) => b.scrollTop)).toBe(scrolled);
  });

  test('zooming scales the contents with the window, and restoring undoes it', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=contact]');
    await waitOpen(page, 'contact');
    const content = page.locator('#contact .content');
    const title = page.locator('#contact-title');
    const before = (await title.boundingBox())!.height;
    await page.click('#contact .zoom');
    await expect.poll(() => content.evaluate((c) => Number(getComputedStyle(c).zoom))).toBeCloseTo(zoomScale({ w: 1440, h: 900 }, 'contact'), 2);
    await settled(page, 'contact');
    const scale = zoomScale({ w: 1440, h: 900 }, 'contact');
    expect(Math.abs((await title.boundingBox())!.height / before - scale)).toBeLessThan(0.03);
    // The contents keep their usual width and sit in the middle of the screen.
    const box = (await content.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - 720)).toBeLessThan(2);
    expect(box.width).toBeLessThan(1440 * 0.85);
    // Contact still never scrolls when zoomed.
    const body = page.locator('#contact .body');
    expect(await body.evaluate((b) => b.scrollHeight <= b.clientHeight + 1)).toBe(true);
    await page.click('#contact .zoom');
    await expect.poll(() => content.evaluate((c) => getComputedStyle(c).zoom)).toBe('1');
  });

  test('a zoomed window stays zoomed after a refresh, and a restored one stays restored', async ({ page }) => {
    await page.goto('/about');
    await waitOpen(page, 'about');
    await page.click('#about .zoom');
    await expect.poll(() => page.locator('#about').boundingBox()).toEqual({ x: 0, y: 0, width: 1440, height: 900 });
    await page.reload();
    await waitOpen(page, 'about');
    await expect.poll(() => page.locator('#about').boundingBox()).toEqual({ x: 0, y: 0, width: 1440, height: 900 });
    await expect(page.locator('#about .zoom')).toHaveAttribute('aria-label', 'Restore window size');
    await page.click('#about .zoom');
    await page.reload();
    await waitOpen(page, 'about');
    const usual = windowBox({ w: 1440, h: 900 }, 'about');
    await expect.poll(() => page.locator('#about').boundingBox()).toEqual({ x: usual.left, y: usual.top, width: usual.width, height: usual.height });
  });

  test('zoom is remembered only for that window', async ({ page }) => {
    await page.goto('/about');
    await waitOpen(page, 'about');
    await page.click('#about .zoom');
    await page.click('#about .close');
    await page.goto('/contact');
    await waitOpen(page, 'contact');
    const usual = windowBox({ w: 1440, h: 900 }, 'contact');
    await expect.poll(() => page.locator('#contact').boundingBox()).toEqual({ x: usual.left, y: usual.top, width: usual.width, height: usual.height });
  });

  test('a zoomed window cannot be minimized until it is restored', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    await page.click('#about .zoom');
    await expect(page.locator('#about .min')).toBeDisabled();
    await page.locator('#about .min').click({ force: true });
    await expect.poll(() => visibleWindowIds(page)).toEqual(['about']);
    await expect(page.locator('#dock')).toBeHidden();
    await page.click('#about .zoom');
    await expect(page.locator('#about .min')).toBeEnabled();
  });

  test('a dock tab goes away when its window opens another way', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    await page.click('#about .min');
    await expect(page.locator('#dock button')).toHaveText('~/about');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    await expect(page.locator('#dock')).toBeHidden();
  });

  test('back and forward', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    await page.click('nav a[data-section=contact]');
    await waitOpen(page, 'contact');
    await expect(page).toHaveURL(/\/contact$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
    await expect.poll(() => visibleWindowIds(page)).toEqual(['about']);

    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(() => visibleWindowIds(page)).toEqual([]);

    await page.goForward();
    await expect(page).toHaveURL(/\/about$/);
    await expect.poll(() => visibleWindowIds(page)).toEqual(['about']);
  });

  test('rapid switching', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      (document.querySelector('nav a[data-section=portfolio]') as HTMLElement).click();
      setTimeout(() => (document.querySelector('nav a[data-section=experiences]') as HTMLElement).click(), 60);
    });
    await page.waitForTimeout(2000);
    expect(await visibleWindowIds(page)).toEqual(['experiences']);
    await expect(page).toHaveURL(/\/experiences$/);
  });

  test('resize while open', async ({ page }) => {
    await page.goto('/');
    await page.click('a.hot[data-section=portfolio]');
    await waitOpen(page, 'portfolio');
    await page.setViewportSize({ width: 1000, height: 800 });
    const want = windowBox({ w: 1000, h: 800 });
    await expect
      .poll(async () => {
        const b = (await page.locator('#portfolio').boundingBox())!;
        return Math.max(
          Math.abs(b.x - want.left),
          Math.abs(b.y - want.top),
          Math.abs(b.width - want.width),
          Math.abs(b.height - want.height),
        );
      })
      .toBeLessThanOrEqual(2);
  });

  test('focus trap', async ({ page }) => {
    await page.goto('/');
    await page.click('nav a[data-section=about]');
    await waitOpen(page, 'about');
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press(i % 5 === 4 ? 'Shift+Tab' : 'Tab');
      const inside = await page.evaluate(() => !!document.activeElement?.closest('#about'));
      expect(inside, `focus left #about after press ${i + 1}`).toBe(true);
    }
  });

  test('deep link', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.locator('#contact')).toBeVisible();
    await page.waitForTimeout(50);
    const running = await page.evaluate(
      () => document.getAnimations().filter((a) => a instanceof CSSTransition).length,
    );
    expect(running).toBe(0);
    expect(await visibleWindowIds(page)).toEqual(['contact']);
  });

  test('reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.click('a.hot[data-section=portfolio]');
    await expect(page.locator('#portfolio')).toBeVisible({ timeout: 100 });
    await expect.poll(() => visibleWindowIds(page), { timeout: 100 }).toEqual(['portfolio']);
  });

  test('the mark link closes and goes home', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('#about')).toBeVisible();
    await page.click('nav a.mark');
    await expect.poll(() => visibleWindowIds(page)).toEqual([]);
    await expect(page).toHaveURL(/\/$/);
  });
});

test('long content scrolls inside', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 500 });
  await page.goto('/');
  await page.click('nav a[data-section=experiences]');
  await waitOpen(page, 'experiences');
  const body = page.locator('#experiences .body');
  const dims = await body.evaluate((b) => ({ sh: b.scrollHeight, ch: b.clientHeight }));
  expect(dims.sh).toBeGreaterThan(dims.ch);
  await body.hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => body.evaluate((b) => b.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('phones show green as a plain dot, since the window already fills the screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/about');
  await waitOpen(page, 'about');
  await expect(page.locator('#about .zoom')).toBeHidden();
  await expect(page.locator('#about i.green')).toBeVisible();
  await expect(page.locator('#about .close')).toBeVisible();
  await expect(page.locator('#about .min')).toBeVisible();
});

test('hovering a menu link makes it glow, and leaving turns the glow off', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const link = page.locator('nav ul a[data-section="research"]');
  const glow = () => link.evaluate((a) => getComputedStyle(a).textShadow);
  expect(await glow()).toBe('none');
  await link.hover();
  await expect.poll(glow).toContain('rgba(45, 212, 191, 0.9)');
  await page.mouse.move(700, 600);
  await expect.poll(glow).toBe('none');
});

test('the phone menu uses the same lettering as the wide menu', async ({ page }) => {
  const look = async (w: number) => {
    await page.setViewportSize({ width: w, height: 844 });
    await page.goto('/');
    if (w <= 700) await page.click('#menu-button');
    return page.locator('nav ul a').first().evaluate((a) => {
      const s = getComputedStyle(a);
      return [s.fontFamily, s.fontWeight, s.textTransform, s.color];
    });
  };
  expect(await look(390)).toEqual(await look(1440));
});

test('a tapped phone menu link glows before the menu closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.click('#menu-button');
  const link = page.locator('#menu a[data-section=skills]');
  await link.click();
  await expect(link).toHaveClass(/tapped/);
  expect(await link.evaluate((a) => getComputedStyle(a).textShadow)).not.toBe('none');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(link).not.toHaveClass(/tapped/);
  await waitOpen(page, 'skills');
});

test('the SafeEyes badge sits in the card corner and follows the clip', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/portfolio');
  const shot = page.locator('#portfolio .repo').filter({ hasText: 'SafeEyes' }).first().locator('.shot');
  const badge = shot.locator('.clip-badge');
  await expect(badge.locator('.cb-state')).toHaveText('Alert');
  const s = (await shot.boundingBox())!;
  const b = (await badge.boundingBox())!;
  expect(Math.round(b.x - s.x)).toBe(10);
  expect(Math.round(b.y - s.y)).toBe(10);
  for (const [t, text] of [[3, 'Low vigilance'], [6.5, 'Drowsy'], [0.5, 'Alert']] as const) {
    await shot.locator('video').evaluate(
      (v: HTMLVideoElement, t) =>
        new Promise((r) => {
          v.preload = 'auto';
          v.pause();
          v.addEventListener('seeked', r, { once: true });
          v.currentTime = t;
        }),
      t,
    );
    await expect(badge.locator('.cb-state')).toHaveText(text);
  }
});

test('phone menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect.poll(() => page.locator('#stage img').evaluate((i) => i.getBoundingClientRect().width)).toBe(390);
  const menu = page.locator('#menu');
  await expect(menu).toBeHidden();
  await page.click('#menu-button');
  await expect(menu).toBeVisible();
  await expect(page.locator('#menu-button')).toHaveAttribute('aria-expanded', 'true');
  await page.click('#menu a[data-section=portfolio]');
  await expect(menu).toBeHidden();
  await waitOpen(page, 'portfolio');
  const b = (await page.locator('#portfolio').boundingBox())!;
  expect([b.x, b.y, b.width, b.height]).toEqual([0, 0, 390, 844]);
  expect(await page.locator('#stage img').evaluate((i) => i.getBoundingClientRect().width)).toBe(390);
});

test('copy button writes the email', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/contact');
  const btn = page.locator('#contact button.copy-email');
  const email = await btn.getAttribute('data-copy');
  await btn.click();
  await expect(btn).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(email);
});

test('copy label survives a quick second click', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/contact');
  const btn = page.locator('#contact button.copy-email');
  const original = (await btn.textContent())!.trim();
  await btn.click();
  await expect(btn).toHaveText('Copied');
  await btn.click();
  await expect(btn).toHaveText('Copied');
  await expect(btn).toHaveText(original, { timeout: 5000 });
  await page.waitForTimeout(2500);
  await expect(btn).toHaveText(original);
});

test('js class is set before the module runs', async ({ page }) => {
  await page.goto('/contact');
  const inHead = await page.evaluate(() =>
    [...document.head.querySelectorAll('script:not([type="module"]):not([src])')].some((s) =>
      s.textContent!.includes("classList.add('js')"),
    ),
  );
  expect(inHead).toBe(true);
});

test.describe('with the scene script blocked', () => {
  test.use({ allowFailedAssets: true });

  test('falls back to the static layout if the scene script fails', async ({ page }) => {
    await page.route('**/_astro/*.js', (route) => route.abort());
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/\bjs\b/, { timeout: 5000 });
    let prev = 0;
    for (const id of ['about', 'research', 'portfolio', 'contact', 'experiences']) {
      const win = page.locator(`#${id}`);
      await expect(win).toBeVisible();
      await expect(win).toHaveCSS('position', 'static');
      const y = (await win.boundingBox())!.y;
      expect(y).toBeGreaterThan(prev);
      prev = y;
    }
  });
});

test('scene marks itself ready and keeps the js class', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'ready');
  await page.waitForTimeout(3200);
  await expect(page.locator('html')).toHaveClass(/\bjs\b/);
});

test.describe('desk loop', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('plays over the still without blocking the screens', async ({ page }) => {
    await page.goto('/');
    const video = page.locator('#stage video.loop');
    await expect(video).toHaveClass(/playing/, { timeout: 8000 });
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
    const box = (await page.locator('a.hot[data-section=portfolio]').boundingBox())!;
    const hit = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest('a.hot')?.getAttribute('data-section'),
      [box.x + box.width / 2, box.y + box.height / 2],
    );
    expect(hit).toBe('portfolio');
  });

  test('pauses and hides while a window is open', async ({ page }) => {
    await page.goto('/');
    const video = page.locator('#stage video.loop');
    await expect(video).toHaveClass(/playing/, { timeout: 8000 });
    await page.click('a.hot[data-section=portfolio]');
    await expect(video).toHaveClass(/hidden/);
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(video).not.toHaveClass(/hidden/);
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
  });

  test('never loads with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForTimeout(1000);
    const srcs = await page.locator('#stage video.loop source').evaluateAll((s) => s.map((e) => e.getAttribute('src')));
    expect(srcs).toEqual([null, null]);
  });
});

test.describe('hover labels', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('every screen label is visible on hover, clear of the nav', async ({ page }) => {
    await page.goto('/');
    const navBottom = (await page.locator('nav').boundingBox())!;
    for (const id of ['about', 'research', 'portfolio', 'contact', 'experiences', 'resume', 'skills']) {
      const hot = page.locator(`a.hot[data-section=${id}]`);
      await hot.hover();
      const label = hot.locator('span');
      await expect(label).toHaveCSS('opacity', '1');
      const box = (await label.boundingBox())!;
      expect(box.y, `${id} label hidden under the nav`).toBeGreaterThanOrEqual(navBottom.y + navBottom.height);
      expect(box.y + box.height).toBeLessThanOrEqual(900);
      await expect(page.locator('.shade')).toHaveCSS('opacity', '0.35');
    }
  });
});

test.describe('skills fit', () => {
  for (const [w, h] of [[1280, 720], [375, 553], [320, 568], [844, 390], [667, 375]]) {
    test(`skills window never scrolls at ${w}x${h}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/skills');
      const body = page.locator('#skills .body');
      await expect(body).toBeVisible();
      await expect
        .poll(() => body.evaluate((e) => e.scrollHeight - e.clientHeight), { timeout: 4000 })
        .toBeLessThanOrEqual(0);
      await expect(page.locator('#skills .tags li').last()).toBeInViewport();
    });
  }
});

for (const motion of ['reduce', 'no-preference'] as const) {
  test(`the center monitor tint skips the person (motion: ${motion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    if (motion === 'no-preference') await expect(page.locator('#stage video.loop')).toHaveClass(/playing/, { timeout: 8000 });
    await page.locator('a.hot[data-section="experiences"]').hover();
    // Canvas pixels are half image pixels from the box corner (966, 376).
    const alpha = (x: number, y: number) =>
      page.$eval('canvas.live-fill', (c: HTMLCanvasElement, [x, y]) => c.getContext('2d')!.getImageData(x, y, 1, 1).data[3], [
        Math.round((x - 966) / 2),
        Math.round((y - 376) / 2),
      ]);
    await expect.poll(() => alpha(1640, 700)).toBe(41); // plain screen
    expect(await alpha(1380, 600)).toBe(0); // head
  });
}

test.describe('short wide window', () => {
  test.use({ viewport: { width: 1366, height: 657 } });
  test('the picture zooms out so the menu does not cover the floating windows', async ({ page }) => {
    await page.goto('/');
    const at = (x: number, y: number) =>
      page.evaluate(([x, y]) => {
        const img = document.querySelector('#stage img')!.getBoundingClientRect();
        const el = document.elementFromPoint(img.left + (x / 2752) * img.width, img.top + (y / 1536) * img.height);
        return el?.closest('a.hot')?.getAttribute('data-section') ?? el?.tagName ?? null;
      }, [x, y]);
    // The picture zooms out so the floating windows start below the menu.
    const [artTop, navBottom] = await page.evaluate(() => {
      const img = document.querySelector('#stage img')!.getBoundingClientRect();
      return [img.top + (149 / 1536) * img.height, document.querySelector('nav ul')!.getBoundingClientRect().bottom];
    });
    expect(artTop).toBeGreaterThan(navBottom);
    await expect(page.locator('html')).toHaveClass(/\bfit\b/);
    expect(await at(530, 200)).toBe('contact'); // back terminal, under the nav bar
    expect(await at(1900, 190)).toBe('resume'); // back Resume window, under the nav bar
    // The nav links still work.
    await page.getByRole('link', { name: 'Skills', exact: true }).click();
    await expect(page).toHaveURL(/\/skills$/);
  });
});

test('the menu box fits on narrow windows', async ({ page }) => {
  for (const w of [701, 740, 781, 820, 900, 960, 1024]) {
    await page.setViewportSize({ width: w, height: 700 });
    await page.goto('/');
    const [right, height, markRight, left] = await page.evaluate(() => {
      const u = document.querySelector('nav ul')!.getBoundingClientRect();
      const m = document.querySelector('nav .mark')!.getBoundingClientRect();
      return [u.right, u.height, m.right, u.left];
    });
    expect(right, `menu right edge at ${w}`).toBeLessThanOrEqual(w);
    expect(left, `menu clears the mark at ${w}`).toBeGreaterThan(markRight);
    expect(height, `menu on one line at ${w}`).toBeLessThan(45);
  }
});

test('tall windows keep the full size picture', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/\bfit\b/);
  expect(await page.locator('#stage').evaluate((e) => e.style.transform)).toContain('scale(1)');
});

test('the Portfolio window shows a card per project', async ({ page }) => {
  await page.goto('/portfolio');
  const cards = page.locator('#portfolio .repo');
  expect(await cards.count()).toBeGreaterThanOrEqual(7);
  await expect(cards.filter({ hasText: 'AdrenalineAI' })).toHaveCount(1);
  for (const card of await cards.all()) {
    expect(await card.locator('.shot img, .shot video, .shot .cover').count()).toBe(1);
    expect(await card.locator('a.pill', { hasText: 'code' }).count()).toBe(1);
  }
  await expect(page.locator('#portfolio .langs')).toHaveCount(0);
  await expect(page.locator('#portfolio')).not.toContainText(/\bstars?\b/);
  // The profile button sits above the project cards.
  const [btn, first] = await Promise.all([
    page.locator('#portfolio a.pill', { hasText: 'Open GitHub profile' }).boundingBox(),
    cards.first().boundingBox(),
  ]);
  expect(btn!.y).toBeLessThan(first!.y);
  const meridian = cards.filter({ hasText: 'Meridian' });
  await expect(meridian.locator('.badges li', { hasText: 'C++' })).toHaveCount(1);
  await expect(meridian.locator('a.pill', { hasText: 'live' })).toHaveAttribute('href', 'https://meridian-orderbook.pages.dev/');
});

test('the Portfolio window fits two cards on wide screens', async ({ page }) => {
  for (const [w, h] of [[1920, 1080], [1440, 900], [1366, 768], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/portfolio');
    await expect(page.locator('#portfolio')).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const body = document.querySelector('#portfolio .body')!;
          const second = document.querySelector('#portfolio .repo:nth-child(2)')!;
          return second.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom + 1;
        }),
        { message: `second card in view at ${w}x${h}` },
      )
      .toBe(true);
    const zoom = await page.locator('#portfolio .gh').evaluate((e) => parseFloat((e as HTMLElement).style.zoom) || 1);
    expect(zoom, `text stays readable at ${w}x${h}`).toBeGreaterThanOrEqual(0.8);
  }
});

test('the Contact window never scrolls, on any screen', async ({ page }) => {
  for (const [w, h] of [[1920, 1080], [1440, 900], [1366, 768], [1280, 720], [1536, 730], [1280, 620], [800, 900], [390, 844], [375, 667]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/contact');
    await expect(page.locator('#contact')).toBeVisible();
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const body = document.querySelector('#contact .body')!;
            const send = document.querySelector('#contact-form button[type=submit]')!;
            return (
              body.scrollHeight <= body.clientHeight + 1 &&
              send.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom + 1
            );
          }),
        { message: `no scrolling and Send button in view at ${w}x${h}` },
      )
      .toBe(true);
  }
});

test('phones keep the Portfolio window at full size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/portfolio');
  await expect(page.locator('#portfolio')).toBeVisible();
  expect(await page.locator('#portfolio .gh').evaluate((e) => (e as HTMLElement).style.zoom)).toBe('');
  // On phones every picture frame has the pictures' own 338:175 shape, so none is cropped.
  for (const box of await page.locator('#portfolio .shot').evaluateAll((s) => s.map((e) => e.getBoundingClientRect().toJSON()))) {
    expect(box.width / box.height).toBeCloseTo(338 / 175, 1);
  }
});

test('closing runs the opening backwards', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/about');
  const about = page.locator('#about');
  await expect(about).toHaveClass(/open/);
  // Watch every frame from the start of the close until the window is hidden.
  const frames = page.evaluate(
    () =>
      new Promise<{ win: number; text: number; w: number }[]>((done) => {
        const e = document.getElementById('about')!;
        const body = e.querySelector('.body')!;
        const seen: { win: number; text: number; w: number }[] = [];
        const tick = () => {
          if (getComputedStyle(e).display === 'none') return done(seen);
          if (e.classList.contains('closing'))
            seen.push({
              win: parseFloat(getComputedStyle(e).opacity),
              text: parseFloat(getComputedStyle(body).opacity),
              w: e.getBoundingClientRect().width,
            });
          requestAnimationFrame(tick);
        };
        tick();
      }),
  );
  await page.locator('#about .close').click();
  const seen = await frames;
  expect(seen.length).toBeGreaterThan(5);
  // The window stays solid until it is nearly on the screen and fades away only at the very
  // end, clear by the time it is hidden.
  const landed = seen[seen.length - 1].w;
  const fadeStart = seen.findIndex((f) => f.win < 1);
  expect(fadeStart).toBeGreaterThan(0.65 * seen.length);
  expect(seen[seen.length - 1].win).toBeLessThan(0.02);
  // The text is gone while the window is still more than half its size.
  const full = seen[0].w;
  const clear = seen.find((f) => f.text < 0.05)!;
  expect(clear.w).toBeGreaterThan(full / 2);
  // The shrink speeds up into the screen: the last stretch moves more than the first.
  const firstStep = seen[0].w - seen[Math.min(3, seen.length - 1)].w;
  const moving = seen.filter((f) => f.w > landed + 1);
  const lastStep = moving[Math.max(0, moving.length - 4)].w - landed;
  expect(lastStep).toBeGreaterThan(firstStep);
});

test('a minimized window grows back out of its dock tab without moving the camera', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/about');
  await expect(page.locator('#about')).toHaveClass(/open/);
  await page.locator('#about .min').click();
  const tab = page.locator('#dock button[data-section="about"]');
  await expect(tab).toBeVisible();
  await expect(page.locator('#about')).toBeHidden();
  const stage = page.locator('#stage');
  const home = await stage.evaluate((e) => e.style.transform);
  await tab.click();
  // Just after the click the window starts near the tab at the bottom, not at its screen.
  const start = await page.locator('#about').evaluate((e) => e.getBoundingClientRect().top);
  expect(start).toBeGreaterThan(600);
  await expect(page.locator('#about')).toHaveClass(/open/);
  await page.waitForTimeout(900);
  expect(await stage.evaluate((e) => e.style.transform)).toBe(home);
  // Closing it leaves the camera where it is too, and the window is hidden afterwards.
  await page.locator('#about .close').click();
  await expect(page.locator('#about')).toBeHidden();
  expect(await stage.evaluate((e) => e.style.transform)).toBe(home);
});

test('screen hover labels are lowercase, like the nav', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const hot = page.locator('a.hot[data-section="portfolio"]');
  await hot.hover();
  await expect(hot.locator('span')).toHaveCSS('opacity', '1');
  expect(await hot.locator('span').innerText()).toBe('portfolio');
});

test('every window uses the same hover: buttons lift, dark ones flip, titles turn teal', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/resume');
  await waitOpen(page, 'resume');
  const esc = page.locator('#resume .bar .back');
  // The window focuses esc on open; it stays dark with no ring until hovered.
  await expect(esc).toHaveCSS('background-color', 'rgb(10, 26, 46)');
  await expect(esc).toHaveCSS('outline-style', 'none');
  await esc.hover();
  await expect(esc).toHaveCSS('background-color', 'rgb(245, 236, 217)');
  const open = page.locator('#resume a.pill', { hasText: 'Open PDF' });
  await open.hover();
  await expect(open).not.toHaveCSS('transform', 'none');
  const dl = page.locator('#resume a.pill.filled');
  await dl.hover();
  await expect(dl).toHaveCSS('background-color', 'rgb(245, 236, 217)');

  await page.goto('/portfolio');
  await waitOpen(page, 'portfolio');
  const title = page.locator('#portfolio .info h3 a').first();
  await title.hover();
  await expect(title).toHaveCSS('color', 'rgb(13, 148, 136)');

  // A minimized window's dock tab lifts too.
  await page.click('#portfolio .min');
  const tab = page.locator('#dock button');
  await expect(tab).toBeVisible();
  await tab.hover();
  await expect(tab).not.toHaveCSS('transform', 'none');
});

test('portfolio descriptions wrap before the live and code buttons on wide screens', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/portfolio');
  await waitOpen(page, 'portfolio');
  const card = page.locator('#portfolio .repo').first();
  const right = await card.locator('.desc').evaluate((d) => {
    const r = document.createRange();
    r.selectNodeContents(d);
    return Math.max(...[...r.getClientRects()].map((x) => x.right));
  });
  const live = await card.locator('.links').boundingBox();
  expect(right).toBeLessThanOrEqual(live!.x);
});

test('the Boids clip plays, and stays on its still frame for reduced motion', async ({ browser }) => {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const ctx = await browser.newContext({ reducedMotion, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/portfolio');
    await waitOpen(page, 'portfolio');
    const clip = page.locator('#portfolio .repo', { has: page.locator('h3', { hasText: 'Boids' }) }).locator('.shot video');
    await clip.scrollIntoViewIfNeeded();
    if (reducedMotion === 'reduce') {
      await page.waitForTimeout(1000);
      expect(await clip.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    } else {
      await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0)).toBe(true);
    }
    await ctx.close();
  }
});

test('project clips wait for the page to finish loading before downloading', async ({ page }) => {
  const times: number[] = [];
  page.on('request', (r) => { if (r.url().endsWith('.mp4')) times.push(Date.now()); });
  const html = await (await page.request.get('/')).text();
  expect(html).toContain('preload="none"');
  await page.goto('/');
  const loadedAt = await page.evaluate(() => new Promise<number>((r) => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (document.readyState === 'complete') r(performance.timeOrigin + nav.loadEventStart);
    else addEventListener('load', () => r(Date.now()), { once: true });
  }));
  await expect.poll(() => times.length).toBeGreaterThan(0);
  expect(Math.min(...times)).toBeGreaterThanOrEqual(Math.floor(loadedAt) - 5);
});

test('the full write up link scrolls to the write up', async ({ page }) => {
  await page.goto('/research');
  const body = page.locator('#research .body');
  await page.locator('#research a[href="#research-more"]').click();
  await expect.poll(() => body.evaluate((b) => b.scrollTop)).toBeGreaterThan(200);
  await expect(page).toHaveURL(/\/research(#research-more)?$/);
});

test('the write up contents list jumps to each part and stays in view', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/research');
  const toc = page.locator('#research .toc');
  const links = toc.locator('a');
  await expect(links).toHaveCount(await page.locator('#research article h4').count());
  await links.filter({ hasText: 'Can language models rediscover the rule?' }).click();
  await expect(page.locator('#rw-can-language-models-rediscover-the-rule')).toBeInViewport();
  await expect(toc).toBeInViewport();
});

test('research results sit beside the main clip, with the clips and poster in one row', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/research');
  await expect(page.locator('#research .stats li')).toHaveCount(3);
  const tops = await page.locator('#research .tiles > li').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(tops).toHaveLength(4);
  expect(new Set(tops).size).toBe(1);
});

test('a project clip on screen is playing once the page has loaded', async ({ page }) => {
  await page.goto('/portfolio');
  await page.evaluate(() => new Promise((r) => (document.readyState === 'complete' ? r(0) : addEventListener('load', r, { once: true }))));
  const clip = page.locator('#portfolio .repo', { has: page.locator('h3', { hasText: 'SafeEyes' }) }).locator('video');
  await clip.scrollIntoViewIfNeeded();
  await expect.poll(() => clip.evaluate((v) => !v.paused && v.currentTime > 0.3), { timeout: 15000 }).toBe(true);
  await page.waitForTimeout(2500);
  expect(await clip.evaluate((v) => !v.paused && v.currentTime > 0.3)).toBe(true);
});
