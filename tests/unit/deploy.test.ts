import { describe, it, expect } from 'vitest';
// @ts-expect-error plain JavaScript module without type declarations
import { assetRefs, urlPathFor, oldOnly } from '../../scripts/deploy-plan.mjs';

describe('deploy plan', () => {
  it('finds the hashed build files a page loads', () => {
    const html = `<link rel="stylesheet" href="/_astro/Site.A1.css">
      <script type="module" src="/_astro/Site.B2.js"></script>
      <img src="/scene.jpg" srcset="/_astro/a.C3.webp 1x, /_astro/b.D4.webp 2x">
      <a href="https://example.com/_astro/x.css">x</a><a href="/_astro/Site.A1.css?v=1">dup</a>`;
    expect(assetRefs(html)).toEqual(['/_astro/Site.A1.css', '/_astro/Site.B2.js', '/_astro/a.C3.webp', '/_astro/b.D4.webp']);
  });

  it('maps built files to the paths they are served at', () => {
    expect(urlPathFor('index.html')).toBe('/');
    expect(urlPathFor('github/index.html')).toBe('/github');
    expect(urlPathFor('404.html')).toBe('/404');
  });

  it('carries only the old files the new build lacks', () => {
    expect(oldOnly(['/_astro/old.css', '/_astro/same.js', '/_astro/old.css'], ['/_astro/new.css', '/_astro/same.js'])).toEqual([
      '/_astro/old.css',
    ]);
  });
});
