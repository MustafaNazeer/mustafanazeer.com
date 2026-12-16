# mustafanazeer.com

This is my personal site, live at https://mustafanazeer.com. It is one illustrated desk scene, and each screen on the desk opens a piece of my work: about me, my GitHub, my portfolio, how to contact me, my experiences, my resume, and my skills.

## Run it

```
npm install
npm run dev
npm test
npm run e2e
```

`npm run dev` starts the site locally, `npm test` runs the unit tests, and `npm run e2e` runs the browser tests.

`GITHUB_TOKEN` is optional locally. Without it the Portfolio window builds its cards from local detail only, without the contribution graph or my pinned repositories' descriptions.

## Updating the resume

Copy the new PDF over `public/resume/Mustafa-Nazeer-Resume.pdf`, then run `npm run resume:preview` to redraw the preview image in the Resume window (it needs poppler and ImageMagick). The Skills window reads from `src/data/skills.ts`, which mirrors the resume's Skills section. Each skill also needs a line in `src/data/skill-icons.ts` naming its Simple Icons logo (or `null` for a generic code icon); the build stops with an error if one is missing.

The Portfolio window shows my pinned repos as cards, followed by any project in `src/data/repo-cards.ts` that is not pinned (give those a `description`). Each repo's logos, tagline and preview image are set in `src/data/repo-cards.ts`; logos for tech that is not a skill go in `EXTRA_ICONS` in `src/data/skill-icons.ts`. Live links come from `src/data/projects.ts`. To refresh the screenshots of the live sites, run `node scripts/project-shots.mjs` (it needs ImageMagick), which rewrites the images in `public/projects/`.

The Research window is written directly in `src/components/sections/Research.astro`. The old `/github` address forwards to `/portfolio`, set in `astro.config.mjs`.

## Deploy

The site is built with `npm run build` and deployed as a Cloudflare Worker: the `dist` folder is served as static assets, and `worker/` handles the contact form at `/api/contact`. The form needs the Worker secret `TURNSTILE_SECRET` and Cloudflare Email Routing with a verified destination address. A daily rebuild keeps the GitHub data fresh.

Every push to `main` deploys through Cloudflare Workers Builds: build command `npm run build`, deploy command `npm run deploy`. That runs `scripts/deploy.mjs`, which deploys in two steps so a visitor never gets a page whose CSS or script is missing while the new version spreads across Cloudflare: first the live pages with both the old and the new build files, then, once the new files answer, the new pages with the old files still kept. If the live site cannot be read, it does one ordinary deploy and says so in the build log. To check it without uploading anything, run `npm run build && npm run deploy -- --dry-run`.
