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

`GITHUB_TOKEN` is optional locally. Without it the GitHub window shows a fallback instead of my pinned repositories.

## Updating the resume

Copy the new PDF over `public/resume/Mustafa-Nazeer-Resume.pdf`, then run `npm run resume:preview` to redraw the preview image in the Resume window (it needs poppler and ImageMagick). The Skills window reads from `src/data/skills.ts`, which mirrors the resume's Skills section. Each skill also needs a line in `src/data/skill-icons.ts` naming its Simple Icons logo (or `null` for a generic code icon); the build stops with an error if one is missing.

## Deploy

The site is built with `npm run build` and deployed as a Cloudflare Worker: the `dist` folder is served as static assets, and `worker/` handles the contact form at `/api/contact`. The form needs the Worker secret `TURNSTILE_SECRET` and Cloudflare Email Routing with a verified destination address. A daily rebuild keeps the GitHub data fresh.
