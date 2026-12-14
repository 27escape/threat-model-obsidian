// tools/build-skills.mjs: one zip of both AI skills with their examples, attached to each release.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url);
const zipPath = new URL('../dist/threat-modelling-skills.zip', import.meta.url);

/** The zip's entries from its central directory: { name: contents }, each checked against its CRC. */
function unzip(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buf.readUInt16LE(end + 10);
  let at = buf.readUInt32LE(end + 16);
  const files = {};
  for (let i = 0; i < count; i++) {
    assert.equal(buf.readUInt32LE(at), 0x02014b50);
    const method = buf.readUInt16LE(at + 10);
    const crc = buf.readUInt32LE(at + 16);
    const size = buf.readUInt32LE(at + 20);
    const nameLen = buf.readUInt16LE(at + 28);
    const extra = buf.readUInt16LE(at + 30);
    const comment = buf.readUInt16LE(at + 32);
    const local = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    const data = method === 8 ? zlib.inflateRawSync(raw) : raw;
    assert.equal(zlib.crc32(data) >>> 0, crc, `${name}: CRC`);
    files[name] = data.toString('utf8');
    at += 46 + nameLen + extra + comment;
  }
  return files;
}

test('skills zip: both skills drop into a skills folder, with their examples, the getting-started page and a README', () => {
  execFileSync(process.execPath, ['tools/build-skills.mjs'], { cwd: root, stdio: 'ignore' });
  const first = fs.readFileSync(zipPath);
  const files = unzip(first);
  const names = Object.keys(files);
  for (const skill of ['codebase-model', 'threat-model']) {
    assert.equal(files[`${skill}/SKILL.md`], fs.readFileSync(new URL(`../skills/${skill}/SKILL.md`, import.meta.url), 'utf8'), `${skill}: SKILL.md as in skills/`);
  }
  assert.ok(names.some((n) => n.startsWith('threat-model/examples/') && n.endsWith('.threat')), 'example models');
  assert.ok(names.some((n) => /^threat-model\/examples\/Step 1 /.test(n)), 'the step-by-step guide');
  assert.ok(names.includes('codebase-model/examples/threat-model/README.md'), 'a worked codebase run, with its index');
  // every top-level entry is a skill folder or a file named so as not to overwrite what a skills folder holds
  for (const top of new Set(names.map((n) => n.split('/')[0]))) assert.match(top, /^(codebase-model|threat-model|threat-modelling-[\w-]+\.md)$/);
  // the page's links into the repository are made absolute, as the zip doesn't hold their targets
  assert.doesNotMatch(files['threat-modelling-getting-started.md'], /\]\(\.\.\//);
  // the same source gives the same file: nothing in it depends on when or where it was built
  execFileSync(process.execPath, ['tools/build-skills.mjs'], { cwd: root, stdio: 'ignore' });
  assert.ok(first.equals(fs.readFileSync(zipPath)), 'reproducible');
});

test('skills zip: attached to each release, and each skill mentions its examples only "if" they are there', () => {
  const workflow = fs.readFileSync(new URL('../.github/workflows/release.yml', import.meta.url), 'utf8');
  assert.match(workflow, /node tools\/build-skills\.mjs/);
  assert.equal(workflow.match(/dist\/threat-modelling-skills\.zip/g).length, 2, 'attested and attached');
  for (const skill of ['codebase-model', 'threat-model']) {
    assert.match(fs.readFileSync(new URL(`../skills/${skill}/SKILL.md`, import.meta.url), 'utf8'), /If an `examples\/[^`]*` folder sits\s+beside this file/);
  }
});
