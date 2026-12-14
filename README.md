# mustafanazeer.com

This is my personal site, live at https://mustafanazeer.com. It is one illustrated desk scene, and each screen on the desk opens a piece of my work: about me, my GitHub, my portfolio, how to contact me, my experiences, my resume, my skills, and my education.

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

Copy the new PDF over `public/resume/Mustafa-Nazeer-Resume.pdf`, then run `npm run resume:preview` to redraw the preview image in the Resume window (it needs poppler and ImageMagick). The Skills window reads from `src/data/skills.ts`, which mirrors the resume's Skills section, and the Education window reads from `src/data/education.ts`, which mirrors its Education section.

## Deploy

The site is built with `npm run build` and deployed as a Cloudflare Worker: the `dist` folder is served as static assets, and `worker/` handles the contact form at `/api/contact`. The form needs the Worker secret `TURNSTILE_SECRET` and Cloudflare Email Routing with a verified destination address. A daily rebuild keeps the GitHub data fresh.
