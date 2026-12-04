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
