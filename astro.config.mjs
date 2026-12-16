import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://mustafanazeer.com',
  output: 'static',
  // The GitHub window became the Research window; its project cards moved to Portfolio.
  redirects: { '/github': '/portfolio' },
});
