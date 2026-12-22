// Keeps private names out of this public repository. The names are in .private-words at the top of the repository,
// one to a line, which git ignores: listing them in a tracked file would publish them.
//   node tools/private-words.mjs                 every tracked file, as it is now
//   node tools/private-words.mjs staged          what is about to be committed (.githooks/pre-commit)
//   node tools/private-words.mjs message FILE    a commit message (.githooks/commit-msg)
// Exit code 1 when a name is found. With no list there is nothing to look for: it says so, and passes.
// Limits: it can't read pictures, or a model packed inside a web app link (the note beside the link is checked).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const LIST = '.private-words';

/** The names in a list's text: one to a line; blank lines and lines starting with # are left out. */
export const readWords = (text) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

/**
 * What finds a name: whole words in any case, so "Acme" is found in ACME-portal and acme_api but not in Acmeist. A
 * name of several words is found however they are joined: "Acme Widgets" in AcmeWidgets and acme-widgets.
 */
export const wordPattern = (word) => {
  const parts = word.split(/[\s_-]+/).filter(Boolean).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`(?<![\\p{L}\\p{N}])${parts.join('[\\s_-]*')}(?![\\p{L}\\p{N}])`, 'iu');
};

/** Long runs of encoded data (web app links, fonts, hashes) hold short names by chance, so they are left out. */
const withoutData = (line) => line.replace(/[A-Za-z0-9+/_=-]{80,}/g, ' ');

/** [{ line, word }] for each name in text, by line number from 1 */
export function findWords(text, words) {
  const patterns = words.map((word) => ({ word, re: wordPattern(word) }));
  const found = [];
  text.split(/\r?\n/).forEach((l, i) => {
    const line = withoutData(l);
    for (const { word, re } of patterns) if (re.test(line)) found.push({ line: i + 1, word });
  });
  return found;
}

/** Problems in files, as text: a name in a file's path or its contents (contents only when it is a text file) */
export function checkFiles(files, read, words) {
  const problems = [];
  for (const f of files) {
    for (const { word } of findWords(f, words)) problems.push(`${f}: "${word}" in the file's name`);
    const data = read(f);
    if (data.includes(0)) continue; // a picture or other binary file
    for (const { line, word } of findWords(data.toString('utf8'), words)) problems.push(`${f}, line ${line}: "${word}"`);
  }
  return problems;
}

/** A commit message without the lines git takes out: its comments, and the diff that git commit -v adds */
const messageText = (text) => text.split(/^# -+ >8 -+$/m)[0].replace(/^#.*$/gm, '');

function main([mode = 'all', file]) {
  const git = (...args) => execFileSync('git', args, { maxBuffer: 1 << 28 });
  if (!['all', 'staged', 'message'].includes(mode) || (mode === 'message' && !file)) {
    console.error('Usage: node tools/private-words.mjs [staged | message FILE]');
    return 2;
  }
  // a hook runs at the top of the repository; by hand it may be anywhere in it
  const message = file && path.resolve(file);
  process.chdir(git('rev-parse', '--show-toplevel').toString().replace(/\r?\n$/, ''));
  const words = fs.existsSync(LIST) ? readWords(fs.readFileSync(LIST, 'utf8')) : [];
  if (!words.length) {
    console.error(`Private names not checked: no names in ${LIST} (one to a line; git ignores the file).`);
    return 0;
  }
  const list = (...args) => git(...args).toString('utf8').split('\0').filter(Boolean);
  let problems;
  if (mode === 'message') {
    problems = findWords(messageText(fs.readFileSync(message, 'utf8')), words).map(({ line, word }) => `the commit message, line ${line}: "${word}"`);
  } else if (mode === 'staged') {
    const files = list('diff', '--cached', '--name-only', '--no-renames', '--diff-filter=ACMT', '-z');
    problems = checkFiles(files, (f) => git('show', `:${f}`), words);
  } else {
    const files = list('ls-files', '-z').filter((f) => fs.existsSync(f) && fs.statSync(f).isFile());
    problems = checkFiles(files, (f) => fs.readFileSync(f), words);
  }
  if (!problems.length) {
    if (mode === 'all') console.log('No private names in the tracked files.');
    return 0;
  }
  console.error(`${mode === 'all' ? 'Private names found' : 'Stopped: this repository is public, and this has a private name in it'}:`);
  for (const p of problems) console.error(`  ${p}`);
  if (mode !== 'all') console.error('Take it out and commit again. If it is a false alarm: git commit --no-verify');
  return 1;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) process.exitCode = main(process.argv.slice(2));
