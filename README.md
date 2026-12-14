# mustafanazeer.com

This is my personal site, live at https://mustafanazeer.com. It is one illustrated desk scene, and each screen on the desk opens a piece of my work: about me, my GitHub, my portfolio, how to contact me, and my experiences.

## Run it

```
npm install
npm run dev
npm test
npm run e2e
```

`npm run dev` starts the site locally, `npm test` runs the unit tests, and `npm run e2e` runs the browser tests.

`GITHUB_TOKEN` is optional locally. Without it the GitHub window shows a fallback instead of my pinned repositories.

## Deploy

The site is static. It is built with `npm run build` and deployed on Cloudflare Pages from the `dist` folder. A daily rebuild keeps the GitHub data fresh.
