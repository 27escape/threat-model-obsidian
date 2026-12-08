// Accessibility check of the built web app with axe-core, in a real browser: the page as it opens, with the code
// shown, the models menu and the edit panel open, a set's front page and a model's note, and on a narrow screen. Lists each problem axe finds (WCAG 2.1 A
// and AA rules, and 2.2 AA's, such as target size), with how many elements it affects; fails if there is any. Needs axe-core and Playwright:
//   npm ci && node tools/build-web.mjs && node tools/a11y-check.mjs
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
const axePath = 'node_modules/axe-core/axe.min.js';
if (!fs.existsSync(axePath)) {
  console.log('axe-core isn\'t installed here: npm ci');
  process.exit(0);
}
const page = 'dist/web/index.html';
if (!fs.existsSync(page)) {
  console.error(`${page} is missing: node tools/build-web.mjs first`);
  process.exit(1);
}

const browser = await (playwright.chromium || playwright.default.chromium).launch();
const found = new Map(); // rule id: { impact, help, where: Set of states, nodes: count, examples }
const check = async (p, where) => {
  await p.addScriptTag({ content: fs.readFileSync(axePath, 'utf8') });
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
  for (const v of r.violations) {
    const f = found.get(v.id) || { impact: v.impact, help: v.help, where: new Set(), nodes: 0, examples: [] };
    f.where.add(where);
    f.nodes += v.nodes.length;
    for (const n of v.nodes.slice(0, 2)) if (f.examples.length < 3) f.examples.push(n.target.join(' ') + (n.failureSummary ? ` (${n.failureSummary.split('\n').slice(1).join(' ').trim()})` : ''));
    found.set(v.id, f);
  }
};

for (const [label, viewport] of [['desktop', { width: 1400, height: 900 }], ['narrow', { width: 700, height: 1000 }]]) {
  const p = await browser.newPage({ viewport });
  await p.goto(pathToFileURL(path.resolve(page)).href);
  await p.waitForTimeout(1200);
  await check(p, `${label}: as it opens`);
  await p.click('.tw-menu-button');
  await p.waitForTimeout(200);
  await check(p, `${label}: models menu`);
  await p.keyboard.press('Escape');
  const box = await p.$('.tw-view .mermaid .pele-node');
  if (box) {
    await box.click();
    await p.waitForTimeout(400);
    await check(p, `${label}: edit panel`);
    await p.keyboard.press('Escape');
  }
  // a set: the project's own models opened as a folder, its front page, then a model's note
  await p.click('.tw-menu-button');
  await p.setInputFiles('.tw-menu-panel input[webkitdirectory]', path.resolve('docs/threat-model'));
  await p.waitForTimeout(400);
  if (((await p.textContent('dialog[open] h2').catch(() => '')) || '').startsWith('Leave')) await p.click('dialog[open] button.mod-warning');
  await p.click('dialog[open] button.mod-cta');
  await p.waitForTimeout(600);
  await check(p, `${label}: a set's front page`);
  await p.click('.tw-set-models a >> nth=0');
  await p.waitForTimeout(600);
  await p.click('.tw-tools button[aria-label^="Note"]');
  await p.waitForTimeout(300);
  await check(p, `${label}: a model's note`);
  await p.close();
}
await browser.close();

const order = { critical: 0, serious: 1, moderate: 2, minor: 3 };
const list = [...found.entries()].sort((a, b) => order[a[1].impact] - order[b[1].impact]);
for (const [id, f] of list) {
  console.log(`${f.impact}: ${id}: ${f.help} (${f.nodes} element(s); ${[...f.where].join(', ')})`);
  for (const e of f.examples) console.log(`    ${e}`);
}
console.log(list.length ? `${list.length} accessibility problem(s)` : 'accessibility checked: no WCAG 2.1 A or AA (or 2.2 AA) problems axe can find, desktop and narrow, menus and panel open, a set\'s front page and a note');
process.exit(list.length ? 1 : 0);
