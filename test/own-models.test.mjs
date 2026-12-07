// The project's own threat models (docs/threat-model/): each builds with no errors or warnings, so a change to the
// language that breaks one shows up here, and the models are kept up with it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './load.mjs';

const { tmBuildModel, tmFirstBlock } = load(['tmBuildModel', 'tmFirstBlock']);
const dir = new URL('../docs/threat-model/', import.meta.url);

test('the project\'s own threat models build cleanly, and link to each other by name', () => {
  const notes = fs.readdirSync(dir).filter((n) => /^\d .*\.md$/.test(n));
  assert.ok(notes.length >= 4);
  const names = new Set(notes.map((n) => n.replace(/\.md$/, '')));
  for (const n of notes) {
    const { model, errors, warnings } = tmBuildModel(tmFirstBlock(fs.readFileSync(new URL(n, dir), 'utf8')));
    assert.deepEqual([...errors, ...warnings], [], n);
    for (const e of model.elements) {
      const m = /^\[\[(.+)\]\]$/.exec(e.link || '');
      if (m) assert.ok(names.has(m[1]), `${n}: ${e.id} links to [[${m[1]}]], which isn't there`);
    }
  }
});

test('each of the project\'s own models has a current link to the web app (tools/model-links.py)', async () => {
  const { inflateRawSync } = await import('node:zlib');
  for (const n of fs.readdirSync(dir).filter((n) => /^\d .*\.md$/.test(n))) {
    const s = fs.readFileSync(new URL(n, dir), 'utf8');
    assert.match(s, /\]\[web\]/, `${n}: no "Open this model in the web app" line`);
    const m = /^\[web\]: https:\/\/27escape\.github\.io\/threat-model-obsidian\/#model=z([A-Za-z0-9_-]+)$/m.exec(s);
    assert.ok(m, `${n}: no [web] link`);
    const got = JSON.parse(inflateRawSync(Buffer.from(m[1], 'base64url')).toString('utf8'));
    assert.equal(got.n, n.replace(/\.md$/, ''), n);
    assert.equal(got.t, tmFirstBlock(s), `${n}: the link is stale: run python3 tools/model-links.py docs/threat-model`);
  }
});
