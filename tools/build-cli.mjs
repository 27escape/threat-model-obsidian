// Build the toolkit for npm: dist/cli/, a package named threat-modelling with a command of the same name.
//   node tools/build-cli.mjs
// engine.js is the plugin's own source (the files under "js" in tools/files.json, in order), so the toolkit reads
// models exactly as the plugin and the web app do; the command's own files are src/cli/*.mjs. Its version is the
// plugin's (src/manifest.json). Publish with:  npm publish ./dist/cli   (the "./" matters: npm reads dist/cli as a GitHub repository)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const o = JSON.parse(fs.readFileSync('tools/files.json', 'utf8'));
const manifest = JSON.parse(fs.readFileSync(o.manifest, 'utf8'));
const out = 'dist/cli';
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(`${out}/engine.js`, `// The Threat Modelling plugin's source, ${manifest.version}: https://github.com/27escape/threat-model-obsidian\n` + o.js.map((f) => fs.readFileSync(f, 'utf8')).join('\n'));
// view's page: the web app, built now from the same source (it needs Pele and Lucide: npm ci)
execFileSync(process.execPath, ['tools/build-web.mjs'], { stdio: ['ignore', 'ignore', 'inherit'] });
fs.copyFileSync(JSON.parse(fs.readFileSync('tools/files.json', 'utf8')).web.out, `${out}/web.html`);
const own = fs.readdirSync('src/cli').filter((f) => f.endsWith('.mjs'));
for (const f of own) fs.copyFileSync(`src/cli/${f}`, `${out}/${f}`);
fs.chmodSync(`${out}/cli.mjs`, 0o755);
fs.copyFileSync('src/cli/README.md', `${out}/README.md`);
fs.copyFileSync('LICENSE', `${out}/LICENSE`);
const pkg = {
  name: 'threat-modelling',
  version: manifest.version,
  description: 'Check a folder of Threat Modelling notes, keep their links to the web app current, and view them as a set in the web app, with the plugin\'s own engine.',
  keywords: ['threat-model', 'threat-modelling', 'stride', 'c4', 'security', 'architecture'],
  homepage: 'https://27escape.github.io/threat-model-obsidian/',
  repository: { type: 'git', url: 'git+https://github.com/27escape/threat-model-obsidian.git' },
  bugs: 'https://github.com/27escape/threat-model-obsidian/issues',
  license: 'MIT',
  author: manifest.author,
  type: 'module',
  bin: { 'threat-modelling': 'cli.mjs' },
  files: ['engine.js', 'web.html', ...own, 'README.md', 'LICENSE'],
  engines: { node: '>=22' },
};
fs.writeFileSync(`${out}/package.json`, JSON.stringify(pkg, null, 2) + '\n');
// files an earlier build made that this one doesn't (written over, not cleared first, so a build never half-empties it)
for (const f of fs.readdirSync(out)) if (![...pkg.files, 'package.json'].includes(f)) fs.rmSync(`${out}/${f}`, { recursive: true, force: true });
console.log(`Built ${out}: threat-modelling ${pkg.version} (${own.length + 1} files, engine ${Math.round(fs.statSync(`${out}/engine.js`).size / 1024)} KB)`);
