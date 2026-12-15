// Pure helpers for scripts/deploy.mjs, kept apart so they can be unit tested.

/** Hashed build files (under /_astro/) a page loads, from its href, src and srcset attributes. */
export function assetRefs(html) {
  const refs = new Set();
  for (const m of html.matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)) {
    for (const part of m[1].split(',')) {
      const url = part.trim().split(/\s+/)[0];
      if (url.startsWith('/_astro/')) refs.add(url.split(/[?#]/)[0]);
    }
  }
  return [...refs].sort();
}

/** The URL path a built HTML file is served at: index.html is /, about/index.html is /about. */
export function urlPathFor(file) {
  const clean = file.replace(/\\/g, '/');
  if (clean === 'index.html') return '/';
  if (clean.endsWith('/index.html')) return `/${clean.slice(0, -'/index.html'.length)}`;
  return `/${clean.replace(/\.html$/, '')}`;
}

/**
 * Which old files must be added to a deploy: those the live pages use that the new build
 * does not have. Both steps of the deploy carry them.
 */
export function oldOnly(liveRefs, newFiles) {
  const have = new Set(newFiles);
  return [...new Set(liveRefs)].filter((ref) => !have.has(ref)).sort();
}
