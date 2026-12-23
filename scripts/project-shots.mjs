// Captures the preview images for the GitHub window's project cards from each live site.
// Run from anywhere: node scripts/project-shots.mjs. Needs Playwright's Chromium and ImageMagick.
// Paths come from this file's location, so moving the repo does not break it.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'projects');
const W = 1200;
const H = 750;
const tmp = mkdtempSync(join(tmpdir(), 'shots-'));
const magick = (...args) => execFileSync('magick', args, { stdio: 'inherit' });

const browser = await chromium.launch();
try {
  // Desktop sites: one 1280x800 screen, scaled to the card size.
  for (const [name, url, prepare] of [
    ['meridian', 'https://meridian-orderbook.pages.dev/', async () => {}],
    ['vega', 'https://vega-2rd.pages.dev/', async (p) => {
      // The pricing API can take a while to wake up; wait until the button is back.
      await p.getByRole('button', { name: /calculate/i }).click();
      await p.getByRole('button', { name: /^\s*calculate\s*$/i }).waitFor({ timeout: 90000 });
      await p.getByText(/calculating/i).first().waitFor({ state: 'hidden', timeout: 90000 });
    }],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await prepare(p);
    await p.waitForTimeout(5000);
    const png = join(tmp, `${name}.png`);
    await p.screenshot({ path: png });
    magick(png, '-resize', `${W}x${H}^`, '-gravity', 'north', '-extent', `${W}x${H}`, '-quality', '82', join(OUT, `${name}.webp`));
    await ctx.close();
  }
  // anabolicai.webp, adrenalineai.webp, baselinems.webp and the boids, spaceflux and safeeyes clips are made by hand, not by this script.
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
