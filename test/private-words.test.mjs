// The check that keeps private names out of this public repository (tools/private-words.mjs), with made-up names.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readWords, findWords, checkFiles } from '../tools/private-words.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const words = ['Zorb', 'Acme Widgets'];
const found = (text) => findWords(text, words).map((f) => `${f.line} ${f.word}`);

test('the list: one name to a line, without comments and blank lines', () => {
  assert.deepEqual(readWords('# names\r\nZorb\r\n\r\n  Acme Widgets  \n'), words);
});

test('names are found as whole words, in any case and however they are joined', () => {
  assert.deepEqual(found('fine\nthe ZORB vault'), ['2 Zorb']);
  for (const s of ['zorb_api', 'zorb-api', 'https://zorb.example', '(Zorb)', "Zorb's"]) assert.deepEqual(found(s), ['1 Zorb'], s);
  for (const s of ['Acme Widgets', 'AcmeWidgets', 'acme-widgets', 'acme_widgets']) assert.deepEqual(found(s), ['1 Acme Widgets'], s);
  for (const s of ['zorbing', 'azorb', 'Zorb2', 'Acme', 'widgets']) assert.deepEqual(found(s), [], s);
});

test('a name in a long run of encoded data is chance, and one beside it is not', () => {
  const data = `${'x9'.repeat(40)}-zorb-${'x9'.repeat(40)}`;
  assert.deepEqual(found(data), []);
  assert.deepEqual(found(`zorb ${data}`), ['1 Zorb']);
});

test('file names are checked too, and binary files only by name', () => {
  const files = { 'a.md': Buffer.from('ok\nzorb'), 'zorb.png': Buffer.from('\0zorb') };
  assert.deepEqual(checkFiles(Object.keys(files), (f) => files[f], words), ['a.md, line 2: "Zorb"', 'zorb.png: "Zorb" in the file\'s name']);
});

test('the list itself is ignored by git', () => {
  assert.match(fs.readFileSync(path.join(root, '.gitignore'), 'utf8'), /^\/\.private-words$/m);
});

test('the hooks stop a commit with a name in a file or the message, and let others through', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'private-words-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  // git's own variables, set when the tests run inside a hook, would point at the wrong repository
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  const git = (...args) => {
    const r = spawnSync('git', args, { cwd: dir, env, encoding: 'utf8' });
    return { ok: r.status === 0, said: r.stdout + r.stderr };
  };
  const write = (name, text) => (fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }), fs.writeFileSync(path.join(dir, name), text));
  for (const f of ['.githooks/pre-commit', '.githooks/commit-msg', 'tools/private-words.mjs']) {
    write(f, fs.readFileSync(path.join(root, f), 'utf8'));
    fs.chmodSync(path.join(dir, f), 0o755);
  }
  git('init', '-q');
  for (const [k, v] of [['user.name', 'Test'], ['user.email', 'test@example.com'], ['commit.gpgsign', 'false'], ['core.hooksPath', '.githooks'], ['core.autocrlf', 'false']]) git('config', k, v);
  write('.gitignore', '/.private-words\n');
  git('add', '-A');

  const first = git('commit', '-m', 'No list yet');
  assert.ok(first.ok, first.said);
  assert.match(first.said, /not checked/);

  write('.private-words', words.join('\n'));
  write('note.md', 'one\nMade for Zorb\n');
  git('add', '-A');
  const file = git('commit', '-m', 'A note');
  assert.ok(!file.ok);
  assert.match(file.said, /note\.md, line 2: "Zorb"/);

  // what is staged counts, not what is in the folder
  write('note.md', 'one\n');
  assert.ok(!git('commit', '-m', 'A note').ok);
  git('add', '-A');
  assert.match(git('commit', '-m', 'A note for acme-widgets').said, /commit message, line 1: "Acme Widgets"/);
  const good = git('commit', '-m', 'A note');
  assert.ok(good.ok, good.said);
  assert.equal(git('ls-files', '.private-words').said, '');
});
