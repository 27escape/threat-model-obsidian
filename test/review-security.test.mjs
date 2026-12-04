import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { load } from './load.mjs';

const { tmBuildModel, tmReport, twRegisterCsv } = load(['tmBuildModel', 'tmReport', 'twRegisterCsv']);
// share-link.js needs the browser's streams, which the test realm (load.mjs) doesn't have
const code = fs.readFileSync(new URL('../src/share-link.js', import.meta.url), 'utf8');
const g = { TextEncoder, TextDecoder, Blob, Response, CompressionStream, DecompressionStream, btoa, atob, Uint8Array, String, JSON, RegExp, Error };
const { tmShareLink, tmReadShareLink, TM_SHARE_MAX } = vm.runInNewContext(`${code};({ tmShareLink, tmReadShareLink, TM_SHARE_MAX })`, g);

const MODEL = `title = "Shop <b>x</b>"
person a "A"
container b "B"
a -> b "Buys" {
  threat T1 "Bad <img src=https://example.com/p.png> and ![x](https://example.com/q.png)" #I #high {
    mitigation = "See [the docs](https://example.com/docs)"
  }
  threat T2 "\tcmd" #T #low
}
`;

test("a saved report can't show the model's HTML or load its images; ordinary links stay", () => {
  const rep = tmReport(tmBuildModel(MODEL).model);
  assert.doesNotMatch(rep, /<img|<b>/);
  assert.doesNotMatch(rep, /!\[x\]/);
  assert.match(rep, /&lt;img src=https:\/\/example\.com\/p\.png>/);
  assert.match(rep, /!&#91;x\]\(https:\/\/example\.com\/q\.png\)/);
  assert.match(rep, /\[the docs\]\(https:\/\/example\.com\/docs\)/);
  assert.match(rep, /<span class="tm-chip tm-chip-I">I<\/span>/); // the report's own chips are untouched
});

test('a share link that unpacks to more than 1 MB is refused', async () => {
  const big = await tmShareLink('x'.repeat(TM_SHARE_MAX + 10), 'big', 'https://e/');
  assert.ok(big.length < 10000, 'it packs small');
  await assert.rejects(() => tmReadShareLink(big.slice(big.indexOf('#'))), /too big/);
  const ok = await tmShareLink('person a "A"\n', 'small', 'https://e/');
  assert.equal((await tmReadShareLink(ok.slice(ok.indexOf('#')))).text, 'person a "A"\n');
});

test("the CSV keeps a cell starting with a tab from being a spreadsheet formula", () => {
  const csv = twRegisterCsv(tmBuildModel(MODEL).model);
  assert.match(csv, /"'\tcmd"/);
});

test("the report's properties keep the model's text as written (Obsidian shows them as plain text)", () => {
  const rep = tmReport(tmBuildModel(MODEL).model, [], { properties: true, date: '2026-12-04' });
  assert.match(rep, /^model: "Shop <b>x<\/b>"$/m);
});
