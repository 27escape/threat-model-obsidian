import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const script = fs.readFileSync(new URL('../tools/release.sh', import.meta.url), 'utf8');

test('the release script writes its logs in a folder of its own, not to fixed names in /tmp', () => {
  // a fixed name made Neon Work's release stop without a word when a log from another run was in the way
  assert.match(script, /^TMP=\$\(mktemp -d /m);
  assert.doesNotMatch(script, /^TMP=\$\{TMPDIR/m);
  for (const line of script.split('\n').filter((l) => />\s*"?\/tmp\//.test(l))) assert.fail(`writes to a fixed path: ${line.trim()}`);
});
