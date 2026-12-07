#!/usr/bin/env node
// threat-modelling: the Threat Modelling toolkit for a folder of model notes, using the plugin's own engine.
//   threat-modelling check <folder> [--no-links]   each model builds cleanly, links resolve, no threat twice
//   threat-modelling links <folder> [--check]      add or refresh each note's link to the web app
import fs from 'node:fs';
import { readNotes } from './notes.mjs';
import { check } from './check.mjs';
import { links } from './links.mjs';

const version = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
const HELP = `threat-modelling ${version}: check and link a folder of Threat Modelling notes

  threat-modelling check <folder> [--no-links]
      Each model builds with no errors or warnings, every [[…]] link names a note in the folder, no threat
      appears in two models, and each Markdown note's link to the web app is current (--no-links: skip that).
  threat-modelling links <folder> [--check]
      Add or refresh each Markdown note's "Open this model in the web app" link (--check: only list stale ones).

A model note is a Markdown note with a \`\`\`threat block, or a .threat file. Exit code 1 when there are problems.
Web app: https://27escape.github.io/threat-model-obsidian/`;

async function main(argv) {
  const [cmd, folder, ...flags] = argv;
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') return console.log(HELP), 0;
  if (cmd === '--version' || cmd === '-v') return console.log(version), 0;
  if (!['check', 'links'].includes(cmd) || !folder) return console.error(HELP), 2;
  const notes = readNotes(folder);
  if (!notes.length) return console.error(`No model notes in ${folder}`), 1;
  if (cmd === 'links') {
    const stale = await links(notes, { check: flags.includes('--check') });
    console.log(`${flags.includes('--check') ? 'Stale' : 'Updated'}: ${stale.join(', ') || 'none'}`);
    return flags.includes('--check') && stale.length ? 1 : 0;
  }
  const problems = await check(notes, { needLinks: !flags.includes('--no-links') });
  for (const p of problems) console.log(`${p.name}${p.line ? `, line ${p.line}` : ''}: ${p.message}`);
  console.log(problems.length ? `${problems.length} problem${problems.length > 1 ? 's' : ''} in ${notes.length} models` : `${notes.length} models: no problems`);
  return problems.length ? 1 : 0;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (e) => (console.error(e.message || e), process.exit(1)),
);
