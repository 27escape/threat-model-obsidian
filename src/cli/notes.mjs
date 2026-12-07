// The model notes in a folder: each Markdown note with a ```threat block (its first), and each .threat file (all
// of it). A note's name is its file name without the extension, the name [[…]] links use.
import fs from 'node:fs';
import path from 'node:path';
import { engine } from './engine.mjs';

/** [{ file, name, source, model }] for the notes in folder, by name; source is the model's text, or null */
export function readNotes(folder) {
  if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) throw new Error(`${folder} isn't a folder`);
  return fs
    .readdirSync(folder)
    .filter((f) => /\.(md|threat)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((f) => {
      const file = path.join(folder, f);
      const text = fs.readFileSync(file, 'utf8');
      const source = f.toLowerCase().endsWith('.threat') ? text : engine.tmFirstBlock(text);
      return { file, name: f.replace(/\.(md|threat)$/i, ''), text, source: source === null || source === undefined ? null : source };
    })
    .filter((n) => n.source !== null);
}
