import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './load.mjs';

const { tmBuildModel, tmFirstBlock } = load(['tmBuildModel', 'tmFirstBlock']);
const dir = new URL('../sample vault/Step by step/', import.meta.url);
const files = JSON.parse(fs.readFileSync(new URL('../tools/files.json', import.meta.url), 'utf8')).web.examples.map((e) => (typeof e === 'string' ? e : e.file));

test('the step-by-step guide: five models, each building on the last, without warnings, all in the web app', () => {
  const names = fs.readdirSync(dir).filter((n) => n.endsWith('.md')).sort();
  assert.equal(names.length, 5);
  let before = null;
  names.forEach((n, i) => {
    assert.match(n, new RegExp(`^Step ${i + 1} - `));
    assert.ok(files.includes(`sample vault/Step by step/${n}`), `${n} is not in the web app's examples`);
    const { model, errors, warnings } = tmBuildModel(tmFirstBlock(fs.readFileSync(new URL(n, dir), 'utf8')));
    assert.deepEqual(errors, [], n);
    assert.deepEqual(warnings, [], n);
    if (before) {
      for (const e of before.elements) assert.ok(model.elements.some((x) => x.id === e.id), `${n} drops ${e.id}`);
      assert.ok(model.flows.length >= before.flows.length && model.threats.length >= before.threats.length, `${n} has less than the step before`);
    }
    before = model;
  });
  assert.ok(fs.existsSync(new URL('../docs/step-by-step.md', import.meta.url)));
});

test("the guide's Try it live links each open one of the web app's examples", () => {
  const doc = fs.readFileSync(new URL('../docs/step-by-step.md', import.meta.url), 'utf8');
  const links = [...doc.matchAll(/#example=([^)\s]+)\)/g)].map((m) => decodeURIComponent(m[1]));
  assert.equal(links.length, 5);
  const examples = files.map((f) => f.split('/').pop().replace(/\.(md|threat)$/, ''));
  for (const name of links) assert.ok(examples.includes(name), `no example called ${name}`);
});
