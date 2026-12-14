// Build the AI skills as one zip for Claude Code and other coding agents: dist/threat-modelling-skills.zip.
//   node tools/build-skills.mjs
// Unzipped into a skills folder (~/.claude/skills/, ~/.codex/skills/, .github/skills/ and so on), it gives:
//   codebase-model/SKILL.md, with examples/threat-model/: this repository's own set of models, a worked codebase run
//   threat-model/SKILL.md, with examples/: the sample vault's example models and the step-by-step guide's notes
//   threat-modelling-README.md and threat-modelling-getting-started.md, beside them (named so as not to overwrite
//   anything already in the folder)
// The examples go only in the zip: the skills in skills/ (the Claude Code plugin, claude.ai uploads) stay small, and
// each SKILL.md says to look in examples/ only if it is there. No dependencies: the zip is written here, with fixed
// dates, so the same source always gives the same file. The release workflow attaches it to each release.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const REPO = 'https://github.com/27escape/threat-model-obsidian';
const o = JSON.parse(fs.readFileSync('tools/files.json', 'utf8'));
const version = JSON.parse(fs.readFileSync(o.manifest, 'utf8')).version;
const out = 'dist/threat-modelling-skills.zip';

/** Every file under dir, as paths relative to it, sorted. */
const walk = (dir, rel = '') =>
  fs
    .readdirSync(path.join(dir, rel), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((d) => (d.isDirectory() ? walk(dir, path.posix.join(rel, d.name)) : [path.posix.join(rel, d.name)]));

/** The zip's entries: [name in the zip, contents]. */
function entries() {
  const list = [];
  const add = (name, data) => list.push([name, Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8')]);
  for (const skill of ['codebase-model', 'threat-model']) {
    for (const f of walk(`skills/${skill}`)) add(`${skill}/${f}`, fs.readFileSync(`skills/${skill}/${f}`));
  }
  // threat-model: the web app's own examples (tools/files.json), whole models to learn the language from
  for (const e of o.web.examples) {
    const file = typeof e === 'string' ? e : e.file;
    add(`threat-model/examples/${path.basename(file)}`, fs.readFileSync(file));
  }
  // codebase-model: a whole set drafted from a code base (this one), with its index and web app links
  for (const f of walk('docs/threat-model')) add(`codebase-model/examples/threat-model/${f}`, fs.readFileSync(`docs/threat-model/${f}`));
  add('threat-modelling-getting-started.md', gettingStarted());
  add('threat-modelling-README.md', readme(list));
  return list;
}

/** The getting-started page, with its links into the repository made absolute, as they no longer sit beside it. */
function gettingStarted() {
  const text = fs.readFileSync('docs/skills-getting-started.md', 'utf8');
  return text.replace(/\]\(\.\.\/([^)#\s]+)(#[^)\s]*)?\)/g, (all, p, hash = '') => `](${REPO}/blob/main/${p}${hash})`);
}

function readme(list) {
  const count = (prefix) => list.filter(([n]) => n.startsWith(prefix)).length;
  return `# Threat Modelling: the AI skills (${version})

Two skills (instructions an AI follows), with examples, for Claude Code and other AI coding agents (OpenAI Codex,
GitHub Copilot, Gemini CLI, Cursor and others that read \`SKILL.md\` folders):

- **codebase-model/**: reads a repository and drafts a set of linked architecture and threat models of it.
  \`examples/threat-model/\` is a set it made: ${count('codebase-model/examples/')} notes modelling Threat Modelling itself.
- **threat-model/**: drafts one model from a photo of a diagram or a description of a system.
  \`examples/\` holds ${count('threat-model/examples/')} example models and the step-by-step guide's notes.

## Install

Unzip this file into your skills folder, so that \`codebase-model/\` and \`threat-model/\` sit directly in it:

| Agent | For you | In one repository |
| --- | --- | --- |
| Claude Code | \`~/.claude/skills/\` | \`.claude/skills/\` |
| OpenAI Codex | \`~/.codex/skills/\` | \`.agents/skills/\` |
| GitHub Copilot | \`~/.copilot/skills/\` | \`.github/skills/\` |
| Gemini CLI | \`~/.gemini/skills/\` | \`.gemini/skills/\` |
| Cursor | \`~/.cursor/skills/\` | \`.cursor/skills/\` |

For example: \`unzip threat-modelling-skills.zip -d ~/.claude/skills/\`
(PowerShell: \`Expand-Archive threat-modelling-skills.zip -DestinationPath $HOME\\.claude\\skills\`).
Then start a new session. To update, download the latest zip and unzip it over the old one.

The skills check, link and show models with the toolkit, \`npx threat-modelling\` (Node.js 22 or later).
\`threat-modelling-getting-started.md\` covers that, the first run, and what to send back. For claude.ai, upload each
skill on its own instead: see that page.

Latest: ${REPO}/releases/latest/download/threat-modelling-skills.zip
Source: ${REPO}
`;
}

// --- a zip (deflated entries, CRC-32), with every date the same so the file is reproducible
const crc32 =
  zlib.crc32 ||
  ((buf) => {
    let c = ~0;
    for (const b of buf) {
      c ^= b;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    }
    return ~c >>> 0;
  });
const DOS_TIME = 0; // 00:00:00
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1; // 1 January 2026

function zip(list) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const [name, data] of list) {
    const nameBuf = Buffer.from(name, 'utf8');
    const packed = zlib.deflateRawSync(data, { level: 9 });
    const crc = crc32(data) >>> 0;
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4); // version needed
    head.writeUInt16LE(0x0800, 6); // names are UTF-8
    head.writeUInt16LE(8, 8); // deflate
    head.writeUInt16LE(DOS_TIME, 10);
    head.writeUInt16LE(DOS_DATE, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(packed.length, 18);
    head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(nameBuf.length, 26);
    head.writeUInt16LE(0, 28);
    locals.push(head, nameBuf, packed);
    const dir = Buffer.alloc(46);
    dir.writeUInt32LE(0x02014b50, 0);
    dir.writeUInt16LE(0x0314, 4); // made by: Unix, zip 2.0
    dir.writeUInt16LE(20, 6);
    dir.writeUInt16LE(0x0800, 8);
    dir.writeUInt16LE(8, 10);
    dir.writeUInt16LE(DOS_TIME, 12);
    dir.writeUInt16LE(DOS_DATE, 14);
    dir.writeUInt32LE(crc, 16);
    dir.writeUInt32LE(packed.length, 20);
    dir.writeUInt32LE(data.length, 24);
    dir.writeUInt16LE(nameBuf.length, 28);
    dir.writeUInt32LE((0o100644 << 16) >>> 0, 38); // a plain file, rw-r--r--
    dir.writeUInt32LE(offset, 42);
    central.push(dir, nameBuf);
    offset += head.length + nameBuf.length + packed.length;
  }
  const dirBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(list.length, 8);
  end.writeUInt16LE(list.length, 10);
  end.writeUInt32LE(dirBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dirBuf, end]);
}

const list = entries();
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, zip(list));
console.log(`Built ${out}: ${list.length} files, ${Math.round(fs.statSync(out).size / 1024)} KB (skills ${version})`);
