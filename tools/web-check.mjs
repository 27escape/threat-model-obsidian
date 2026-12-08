// Tries the built web app in a real browser, in parts (tools/web-check/, run in this order, each starting where the
// last left the page): the models menu and every example in every view; point and click; building without typing
// and getting a model out; every overlay, zoom, hiding the text and a model of your own; links to examples and a
// narrow screen; sets of models opened together; a page made by the toolkit's view command. Fails on any error in the page.
//   npm ci && node tools/build-web.mjs && node tools/web-check.mjs [--shots DIR]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

let playwright;
try {
  playwright = await import('playwright');
} catch {
  console.log('Playwright isn\'t installed here: npm ci');
  process.exit(0);
}
const page = 'dist/web/index.html';
if (!fs.existsSync(page)) {
  console.error(`${page} is missing: node tools/build-web.mjs first`);
  process.exit(1);
}
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shots) fs.mkdirSync(shots, { recursive: true });

const browser = await (playwright.chromium || playwright.default.chromium).launch();
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true });
const p = await ctx.newPage();
const problems = [];
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${m.type()}: ${m.text()}`));
p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
const pause = (ms = 350) => p.waitForTimeout(ms);
const fail = (what) => problems.push(what);
const source = () => p.$eval('.tm-source-over', (t) => t.value);
/** Choose an item from one of the top bar's small menus (Add, Model). */
const pick = async (menu, item) => {
  await p.click(`.tw-dropdown > button >> text=${menu}`);
  await pause(100);
  await p.click(`.tw-dropdown-menu button >> text=${item}`);
  await pause(250);
};
const dialogOpen = (cls = '') => p.$(`dialog${cls}[open]`).then(Boolean);
await p.goto(pathToFileURL(path.resolve(page)).href);
await pause(800);


const menuOpen = () => p.$eval('.tw-menu-panel', (el) => !el.classList.contains('tw-hidden'));
const openMenu = async () => {
  if (!(await menuOpen())) await p.click('.tw-menu-button');
  await pause(100);
};

const state = {}; // what one part leaves for the next: the examples' names, how many diagrams were drawn
const c = { p, ctx, page, shots, pause, fail, source, pick, dialogOpen, menuOpen, openMenu, fs, path, pathToFileURL, state };
for (const part of ['menu-and-examples', 'point-and-click', 'build-and-export', 'overlays-and-models', 'links-and-narrow', 'sets', 'view']) {
  await (await import(`./web-check/${part}.mjs`)).default(c);
}
const { examples, drawn } = state;

await browser.close();
for (const x of problems) console.log(`problem: ${x}`);
console.log(problems.length ? `${problems.length} problem(s)` : `web app checked: the models menu, ${examples.length} examples, ${drawn} diagrams, every threat's form, a threat added, changed and deleted, a box's form, icon suggestions, an arrow, zones on the Structure view, a control and a zone added and deleted, a threat rated by CVSS, an element, flow and scenario added, a flow to a new element, undo and redo, show in text, problems, pictures, the register, a link, the report, every overlay closing three ways, help, zoom, hiding the text, saving closing the panel on a narrow screen, Ctrl+/ comments and their undo, a link to an example, a model saved, reloaded, renamed, downloaded and deleted, and a set opened from a folder (its front page, links, chips, Set and Note), reopened, downloaded as a zip and opened from it, made from two files, renamed and deleted, a page made by view (its set's front page, put back when opened again, saved as your own), and a README's link to the whole set`);
process.exit(problems.length ? 1 : 0);
