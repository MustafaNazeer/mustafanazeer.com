// Deploys the site in two steps so no visitor ever gets a page whose CSS or script is missing.
//
// Right after a deploy, Cloudflare can briefly answer a page from the new version while the
// browser's request for that page's hashed CSS reaches a server still on the old version,
// which does not have the file (Cloudflare calls this version skew). So:
//   1. Deploy the live (old) pages with both the old and the new build files.
//   2. Wait until the new files answer from the live site several times in a row.
//   3. Deploy the new pages, still carrying the old files for tabs left open on the old pages.
// If the live site cannot be read, it does one ordinary deploy instead and says so.
//
// Runs after `npm run build`, as the Workers Builds deploy command: npm run deploy.
// `npm run deploy -- --dry-run` prepares both steps and checks them with wrangler without uploading;
// add --keep to leave the two prepared folders in place and print where they are.
// Paths come from this file's location, so moving the repo does not break it.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetRefs, oldOnly, urlPathFor } from './deploy-plan.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE = (process.env.SITE_URL ?? 'https://mustafanazeer.com').replace(/\/+$/, '');
const DRY = process.argv.includes('--dry-run');
const KEEP = process.argv.includes('--keep');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (msg) => console.log(`[deploy] ${msg}`);

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [relative(DIST, join(dir, e.name)).replace(/\\/g, '/')],
  );
}

async function get(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { cache: 'no-store', headers: { 'cache-control': 'no-cache' } });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      if (i >= tries) throw new Error(`status ${res.status}`);
    } catch (err) {
      if (i >= tries) throw err;
    }
    await sleep(2000);
  }
}

function deploy(assets, message) {
  const args = ['wrangler', 'deploy', '--assets', assets, '--message', message];
  if (DRY) args.push('--dry-run');
  log(`${DRY ? 'checking' : 'deploying'}: ${message}`);
  execFileSync('npx', args, { cwd: ROOT, stdio: 'inherit' });
}

/** Waits until every file answers 200 from the live site on several checks in a row. */
async function waitForLive(refs) {
  const started = Date.now();
  let streak = 0;
  for (let round = 1; Date.now() - started < 5 * 60_000; round++) {
    const codes = await Promise.all(
      refs.map((ref) => fetch(`${SITE}${ref}`, { cache: 'no-store' }).then((r) => r.status, () => 0)),
    );
    streak = codes.every((c) => c === 200) ? streak + 1 : 0;
    if (streak >= 4 && Date.now() - started >= 30_000) {
      log(`new files are live (${round} checks)`);
      return;
    }
    await sleep(10_000);
  }
  log('warning: new files were still not answering everywhere after 5 minutes; going on to step 2');
}

const files = walk(DIST);
const pages = files.filter((f) => f.endsWith('.html'));
const newRefs = [...new Set(pages.flatMap((p) => assetRefs(readFileSync(join(DIST, p), 'utf8'))))].sort();

// The live (old) version of every page that exists now, and the build files those pages use.
const livePages = new Map();
let oldFiles = new Map();
try {
  for (const page of pages) {
    if (page === '404.html') continue;
    livePages.set(page, (await get(`${SITE}${urlPathFor(page)}`)).toString('utf8'));
  }
  const missing = oldOnly([...livePages.values()].flatMap(assetRefs), files.map((f) => `/${f}`));
  for (const ref of missing) oldFiles.set(ref, await get(`${SITE}${ref}`));
} catch (err) {
  log(`could not read the live site (${err.message}); doing one ordinary deploy instead`);
  deploy(DIST, 'single step deploy');
  process.exit(0);
}

// If the live pages and the new pages load exactly the same build files, nothing can go
// missing mid deploy (the usual daily rebuild, where only text changes), so one step is enough.
const liveRefs = new Set([...livePages.values()].flatMap(assetRefs));
const sameFiles = oldFiles.size === 0 && newRefs.every((ref) => liveRefs.has(ref));
log(`${pages.length} pages, ${newRefs.length} new build files, ${oldFiles.size} old build files carried`);

const work = mkdtempSync(join(tmpdir(), 'deploy-'));
try {
  const stage = (name, withOldPages) => {
    const dir = join(work, name);
    cpSync(DIST, dir, { recursive: true });
    for (const [ref, body] of oldFiles) {
      mkdirSync(dirname(join(dir, ref)), { recursive: true });
      writeFileSync(join(dir, ref), body);
    }
    if (withOldPages) for (const [page, html] of livePages) writeFileSync(join(dir, page), html);
    return dir;
  };

  if (sameFiles) {
    log('the live pages use the same build files as this build; one deploy is enough');
  } else {
    deploy(stage('step1', true), 'step 1 of 2: old pages with old and new files');
    if (!DRY) await waitForLive(newRefs);
  }
  deploy(stage('step2', false), sameFiles ? 'single step deploy: build files unchanged' : 'step 2 of 2: new pages, old files kept');
} finally {
  if (KEEP) log(`prepared folders kept in ${work}`);
  else rmSync(work, { recursive: true, force: true });
}
