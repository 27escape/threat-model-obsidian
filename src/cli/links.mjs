// Links that open models in the web app, kept in the notes themselves. Each Markdown model note gets a line under its
// title, "[Open this model in the web app][web]", and at its end "[web]: https://…#model=z…"; the folder's README, if
// it has one, gets "[Open the whole set in the web app][set]" and "[set]: https://…#set=z…", which opens every model
// at once on the set's front page. The models travel in the links, after the "#", which a browser never sends to a
// website. A link is a copy, so it is made again whenever what it carries changes; one still current is left alone.
import fs from 'node:fs';
import path from 'node:path';
import { engine } from './engine.mjs';

export const WEB = 'https://27escape.github.io/threat-model-obsidian/';
const LINE = {
  web: '[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.',
  set: '[Open the whole set in the web app][set]: every model, and the set\'s front page. The link carries the models, so it is rebuilt whenever one changes.',
};

/** Text without the links this file adds (so a set's link doesn't carry the notes' own links, or itself). */
export const withoutLinks = (text) =>
  text
    .replace(/^\[Open (this model|the whole set) in the web app\]\[(web|set)\].*\n?/gm, '')
    .replace(/^\[(web|set)\]: .*\n?/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\n+$/, '\n');

/** The folder's README.md: { file, text }, or null when it has none. */
export function readmeOf(folder) {
  const f = fs.readdirSync(folder).find((n) => /^readme\.md$/i.test(n));
  return f ? { file: path.join(folder, f), text: fs.readFileSync(path.join(folder, f), 'utf8') } : null;
}

/** What the README's link carries: the set, named after the folder, its README and notes without their own links. */
export function setOf(folder, notes, readme) {
  return {
    name: path.basename(path.resolve(folder)),
    readme: readme ? withoutLinks(readme.text) : null,
    models: notes.map((n) => ({ name: n.name, text: n.source, note: n.file.toLowerCase().endsWith('.md') ? withoutLinks(n.text) : null })),
  };
}

/** The URL a text's [key] link points to, or null. */
const target = (text, key) => {
  const m = new RegExp(`^\\[${key}\\]: (\\S+)[ \\t]*$`, 'm').exec(text);
  return m && text.includes(`][${key}]`) ? m[1] : null;
};

/** Whether the note's [web] link opens this model under this name: true, false, or null when there is no link */
export async function linkIsCurrent(note) {
  const url = target(note.text, 'web');
  if (!url) return null;
  try {
    const got = await engine.tmReadShareLink(url.slice(url.indexOf('#')));
    return !!got && got.name === note.name && got.text === note.source;
  } catch {
    return false;
  }
}

/** Whether the README's [set] link opens this set as it is now: true, false, or null when there is no link */
export async function setLinkIsCurrent(readme, set) {
  const url = target(readme.text, 'set');
  if (!url) return null;
  try {
    return JSON.stringify(await engine.tmReadSetLink(url.slice(url.indexOf('#')))) === JSON.stringify(set);
  } catch {
    return false;
  }
}

/** text with its key line under its title (or at the top) and its [key]: url at the end, current. */
function withRef(text, key, url) {
  let body = text.replace(new RegExp(`\\n*^\\[${key}\\]: .*\\n?`, 'gm'), '\n').replace(/\n+$/, '') + '\n';
  if (!body.includes(`][${key}]`)) {
    const title = /^# .*\n/.exec(body);
    body = title ? `${title[0]}\n${LINE[key]}\n${body.slice(title[0].length)}` : `${LINE[key]}\n\n${body}`;
  }
  return `${body}\n[${key}]: ${url}\n`;
}

/** The note's text with its link line and [web] link made current */
export async function withLink(note) {
  return withRef(note.text, 'web', await engine.tmShareLink(note.source, note.name, WEB));
}

/**
 * Make every Markdown note's link current, and the README's set link (or, with check, only list the stale ones);
 * returns the stale names ("README" for the set's link).
 */
export async function links(notes, { check = false, folder } = {}) {
  const stale = [];
  for (const note of notes.filter((n) => n.file.toLowerCase().endsWith('.md'))) {
    if (await linkIsCurrent(note)) continue;
    stale.push(note.name);
    if (check) continue;
    note.text = await withLink(note); // kept, as the set's link carries the note as it is now
    fs.writeFileSync(note.file, note.text);
  }
  const readme = folder && readmeOf(folder);
  if (readme && engine.tmFirstBlock(readme.text) === null) {
    if (!(await setLinkIsCurrent(readme, setOf(folder, notes, readme)))) {
      stale.push('README');
      // the link carries the README as it will be once the link is in it: adding the line can move its blank lines
      const set = setOf(folder, notes, { text: withRef(readme.text, 'set', WEB) });
      if (!check) fs.writeFileSync(readme.file, withRef(readme.text, 'set', await engine.tmSetLink(set, WEB)));
    }
  }
  return stale;
}
