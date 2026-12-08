// The codebase-model skill (skills/codebase-model): front matter Claude needs, and every whole model in it valid.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load } from './load.mjs';

const text = fs.readFileSync(new URL('../skills/codebase-model/SKILL.md', import.meta.url), 'utf8');

test('codebase-model skill: a name and a description', () => {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert.ok(front, 'SKILL.md starts with front matter');
  assert.match(front[1], /^name: codebase-model$/m);
  assert.match(front[1], /^description: .{40,200}$/m); // claude.ai refuses an uploaded skill whose description is longer
});

test('codebase-model skill: its example model builds with no errors or warnings', () => {
  const { tmBuildModel } = load(['tmBuildModel']);
  const models = [...text.matchAll(/^```threat\n([\s\S]*?)^```/gm)];
  assert.ok(models.length >= 1);
  for (const m of models) {
    const { errors, warnings } = tmBuildModel(m[1]);
    assert.deepEqual([...errors, ...warnings], []);
  }
});
