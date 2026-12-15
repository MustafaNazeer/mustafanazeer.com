import { test as base, expect } from '@playwright/test';

export { expect };
export type { Page } from '@playwright/test';

const ASSETS = new Set(['stylesheet', 'script', 'font', 'image', 'media']);

/**
 * Every test also fails if one of the site's own files (CSS, scripts, fonts, images, video)
 * did not load, and names the file. A missing or half deployed file then shows up as itself,
 * instead of as a confusing failure somewhere else, like a hover color that never appears.
 * A test that breaks a file on purpose sets `allowFailedAssets`.
 */
export const test = base.extend<{ allowFailedAssets: boolean; assetCheck: void }>({
  allowFailedAssets: [false, { option: true }],
  assetCheck: [
    async ({ page, baseURL, allowFailedAssets }, use) => {
      const origin = new URL(baseURL!).origin;
      const failed: string[] = [];
      const ours = (url: string, type: string) => url.startsWith(origin) && ASSETS.has(type);
      page.on('response', (res) => {
        if (ours(res.url(), res.request().resourceType()) && res.status() >= 400) {
          failed.push(`${res.status()} ${res.url()}`);
        }
      });
      page.on('requestfailed', (req) => {
        const error = req.failure()?.errorText ?? 'failed';
        // Aborted means the page moved on before the file finished, not that it was broken.
        if (ours(req.url(), req.resourceType()) && !error.includes('ERR_ABORTED')) {
          failed.push(`${error} ${req.url()}`);
        }
      });
      await use();
      if (!allowFailedAssets) expect(failed, 'site files that failed to load').toEqual([]);
    },
    { auto: true },
  ],
});
