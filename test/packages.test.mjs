// The tools' packages (package.json, package-lock.json): exact versions, each with a hash in the lockfile, and the
// workflows and the release script install them with npm ci, never by name (code review D2, S4).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the packages are pinned, and the lockfile has a hash for each', () => {
  const pkg = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  assert.equal(pkg.private, true);
  assert.deepEqual(Object.keys(pkg.dependencies || {}), [], 'the plugin has no runtime dependencies');
  for (const [name, version] of Object.entries({ ...pkg.devDependencies, ...pkg.optionalDependencies })) {
    assert.match(version, /^\d+\.\d+\.\d+$/, `${name} is pinned to one version`);
    const entry = lock.packages[`node_modules/${name}`];
    assert.ok(entry, `${name} is in the lockfile`);
    assert.equal(entry.version, version, `${name}: the lockfile has the same version`);
    assert.match(entry.integrity || '', /^sha512-/, `${name} has a hash`);
  }
});

test('the workflows and the release script install with npm ci, not by name', () => {
  for (const f of ['.github/workflows/release.yml', '.github/workflows/pages.yml', 'tools/release.sh']) {
    const s = read(f);
    assert.doesNotMatch(s, /npm install/, `${f} installs by name`);
    assert.match(s, /npm ci --omit=optional/, `${f} doesn't use npm ci`);
  }
});
