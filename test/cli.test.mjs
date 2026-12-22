// The toolkit for npm (src/cli, built by tools/build-cli.mjs): check and links on real folders, as a user runs them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

execFileSync(process.execPath, ['tools/build-cli.mjs']);
const run = (...args) => {
  const r = spawnSync(process.execPath, ['dist/cli/cli.mjs', ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};
const folder = (notes) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-cli-'));
  for (const [name, text] of Object.entries(notes)) fs.writeFileSync(path.join(dir, name), text);
  return dir;
};
const note = (title, body) => `# ${title}\n\nA model.\n\n\`\`\`threat\ntitle = "${title}"\n${body}\n\`\`\`\n`;
const base = 'person u "User"\nsystem s "System"\nu -> s "Uses"';

test('the built package names its command and carries the plugin\'s version', () => {
  const pkg = JSON.parse(fs.readFileSync('dist/cli/package.json', 'utf8'));
  assert.equal(pkg.name, 'threat-modelling');
  assert.equal(pkg.version, JSON.parse(fs.readFileSync('src/manifest.json', 'utf8')).version);
  assert.deepEqual(pkg.bin, { 'threat-modelling': 'cli.mjs' });
  for (const f of pkg.files) assert.ok(fs.existsSync(`dist/cli/${f}`), f);
  assert.equal(run('--help').code, 0);
  assert.equal(run('nonsense').code, 2);
});

test('check passes the project\'s own models, and their links (the notes\' and the README\'s)', () => {
  const r = run('check', 'docs/threat-model');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^6 models: no problems/);
});

test('check finds errors, a link to a missing note, and a threat in two models', () => {
  const dir = folder({
    '1 Context.md': note('1 Context', `${base}\nsystem t "T" { link = "[[2 Missing]]" }\nthreat T1 "Settings saved without a merge (R2.9)" { on = [s] }`),
    '2 Part.md': note('2 Part', `${base}\nthreat T1 "A save without a merge (R2.9)" { on = [s] }\nthreat T2 "Notes LEAVE the computer!" { on = [s] }`),
    '3 More.threat': `title = "3"\n${base}\nthreat T1 "notes leave the computer" { on = [s] }\nperson u "Again"`,
    'README.md': '# Index\n\nNo model here.\n',
  });
  const r = run('check', dir, '--no-links');
  assert.equal(r.code, 1);
  assert.match(r.out, /1 Context: t links to \[\[2 Missing\]\], which isn't in this folder/);
  assert.match(r.out, /2 Part: T1 "A save without a merge \(R2\.9\)" is also in 1 Context \(T1\)/);
  assert.match(r.out, /3 More: T1 "notes leave the computer" is also in 2 Part \(T2\)/);
  assert.match(r.out, /3 More, line \d+: "u" is used twice/);
  assert.doesNotMatch(r.out, /README/);
});

test('links adds the line and the link, is safe to run again, and check then wants them current', () => {
  const dir = folder({ 'A.md': note('A', base), 'B.md': `No title here.\n\n\`\`\`threat\n${base}\n\`\`\`\n`, 'C.threat': base });
  assert.equal(run('check', dir).code, 1);
  assert.match(run('links', dir).out, /Updated: A, B/);
  assert.match(run('links', dir).out, /Updated: none/);
  assert.equal(run('links', dir, '--check').code, 0);
  const a = fs.readFileSync(path.join(dir, 'A.md'), 'utf8');
  assert.match(a, /^# A\n\n\[Open this model in the web app\]\[web\]/);
  assert.match(a, /\n\[web\]: https:\/\/27escape\.github\.io\/threat-model-obsidian\/#model=z[A-Za-z0-9_-]+\n$/);
  assert.match(fs.readFileSync(path.join(dir, 'B.md'), 'utf8'), /^\[Open this model in the web app\]\[web\]/);
  assert.equal(fs.readFileSync(path.join(dir, 'C.threat'), 'utf8'), base);
  assert.equal(run('check', dir).code, 0);
  fs.writeFileSync(path.join(dir, 'A.md'), a.replace('"Uses"', '"Uses it"'));
  const stale = run('check', dir);
  assert.equal(stale.code, 1);
  assert.match(stale.out, /A: its web app link is stale/);
});

test('view writes the web app with the set built in: its notes, README and name, and nothing that can end the slot', () => {
  const dir = folder({
    '1 A.md': note('1 A', base) + '\nNote text </script><script>alert(1)</script> \u2028 end\n',
    'B.threat': base,
    'README.md': '# Index\n\nSee [1 A](1%20A.md). </script><img src=x onerror=alert(1)>\n',
  });
  const out = path.join(dir, 'page', 'view.html');
  const r = run('view', dir, '--out', out, '--name', 'My <set>');
  assert.equal(r.code, 0, r.out);
  assert.equal(r.out.trim(), out);
  const html = fs.readFileSync(out, 'utf8');
  const m = /<script type="application\/json" id="tw-set">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(m, 'the set is in its slot');
  assert.doesNotMatch(m[1], /</, 'no "<" inside the slot, so nothing can end it early');
  const set = JSON.parse(m[1]);
  assert.equal(set.name, 'My <set>');
  assert.match(set.readme, /<\/script><img/);
  assert.deepEqual(set.models.map((x) => [x.name, x.text, x.note === null]), [['1 A', `title = "1 A"\n${base}\n`, false], ['B', base, true]]);
  assert.match(set.models[0].note, /\u2028 end/);
  assert.match(html, /<title>My &lt;set&gt; – Threat Modelling<\/title>/);
  assert.equal(html.split('id="tw-set">{').length, 2, 'one set, in one slot');
  // by default, the system's temporary folder, named after the folder
  const def = run('view', dir).out.trim();
  assert.equal(path.dirname(def), path.join(os.tmpdir(), 'threat-modelling'));
  assert.ok(fs.existsSync(def));
});

test('links leaves everything current in one run, however the notes and the README are laid out', () => {
  const model = `\`\`\`threat\n${base}\n\`\`\``;
  const layouts = {
    'no title': `Some text.\n\n${model}\n`,
    'no blank line under the title': `# A\nSome text.\n\n${model}\n`,
    'no line end at the end': `# A\n\nSome text.\n\n${model}`,
    'blank lines at the start': `\n\nSome text.\n\n${model}\n`,
  };
  const check = (what, notes) => {
    const dir = folder(notes);
    assert.match(run('links', dir).out, /Updated: A, README/, what);
    const r = run('check', dir);
    assert.equal(r.code, 0, `${what}: ${r.out}`);
    assert.match(run('links', dir).out, /Updated: none/, `${what}: running it again changes nothing`);
  };
  for (const [what, text] of Object.entries(layouts)) {
    check(`a note with ${what}`, { 'README.md': '# The set\n\nSee [A](A.md).\n', 'A.md': text });
    check(`a README with ${what}`, { 'README.md': text.replace(model, 'See [A](A.md).'), 'A.md': note('A', base) });
  }
});

test('links gives the README a link to the whole set, carrying the notes without their own links; check wants it current', async () => {
  const dir = folder({ 'README.md': '# The set\n\nSee [A](A.md).\n', 'A.md': note('A', base), 'B.threat': base });
  const first = run('check', dir);
  assert.equal(first.code, 1);
  assert.match(first.out, /README: it has no link to the whole set/);
  assert.match(run('links', dir).out, /Updated: A, README/);
  assert.match(run('links', dir).out, /Updated: none/, 'running it again changes nothing');
  assert.equal(run('check', dir).code, 0);
  const readme = fs.readFileSync(path.join(dir, 'README.md'), 'utf8');
  assert.match(readme, /^# The set\n\n\[Open the whole set in the web app\]\[set\]/);
  const url = /^\[set\]: (https:\/\/27escape\.github\.io\/threat-model-obsidian\/#set=z[A-Za-z0-9_-]+)$/m.exec(readme)[1];
  const { inflateRawSync } = await import('node:zlib');
  const set = JSON.parse(inflateRawSync(Buffer.from(url.split('#set=z')[1], 'base64url')).toString('utf8'));
  assert.equal(set.name, path.basename(dir));
  assert.equal(set.readme, '# The set\n\nSee [A](A.md).\n', 'the README as written, without its own link');
  assert.deepEqual(set.models.map((m) => m.name), ['A', 'B']);
  assert.doesNotMatch(set.models[0].note, /\[web\]/, 'a note without its own link');
  assert.equal(set.models[1].note, null);
  // a change to one model makes its link and the set's stale
  fs.writeFileSync(path.join(dir, 'B.threat'), `${base}\nperson v "Visitor"`);
  const stale = run('check', dir);
  assert.match(stale.out, /README: its link to the whole set is stale/);
  assert.match(run('links', dir).out, /Updated: README/);
});
