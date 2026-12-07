// Each Markdown model note gets a link that opens its model in the web app: a line under its title,
// "[Open this model in the web app][web]", and at its end "[web]: https://…#model=z…". The model travels in the link,
// after the "#", which a browser never sends to a website. The link is a copy of the model, so it is made again
// whenever the model changes; a link that still opens the same model is left as it is.
import fs from 'node:fs';
import { engine } from './engine.mjs';

export const WEB = 'https://27escape.github.io/threat-model-obsidian/';
const TOP =
  '[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.';
const DEF = /^\[web\]: (\S+)[ \t]*$/m;

/** Whether the note's [web] link opens this model under this name: true, false, or null when there is no link */
export async function linkIsCurrent(note) {
  const m = DEF.exec(note.text);
  if (!m || !note.text.includes('][web]')) return null;
  try {
    const got = await engine.tmReadShareLink(m[1].slice(m[1].indexOf('#')));
    return !!got && got.name === note.name && got.text === note.source;
  } catch {
    return false;
  }
}

/** The note's text with its link line and [web] link made current */
export async function withLink(note) {
  let body = note.text.replace(/\n*^\[web\]: .*\n?/gm, '\n').replace(/\n+$/, '') + '\n';
  if (!body.includes('][web]')) {
    const title = /^# .*\n/.exec(body);
    body = title ? `${title[0]}\n${TOP}\n${body.slice(title[0].length)}` : `${TOP}\n\n${body}`;
  }
  return `${body}\n[web]: ${await engine.tmShareLink(note.source, note.name, WEB)}\n`;
}

/** Make every Markdown note's link current (or, with check, only list the stale ones); returns the stale names */
export async function links(notes, { check = false } = {}) {
  const stale = [];
  for (const note of notes.filter((n) => n.file.toLowerCase().endsWith('.md'))) {
    if (await linkIsCurrent(note)) continue;
    stale.push(note.name);
    if (!check) fs.writeFileSync(note.file, await withLink(note));
  }
  return stale;
}
