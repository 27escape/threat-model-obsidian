// Check a set of models: each builds with no errors or warnings (the plugin's own checks), every [[…]] link names a
// note in the set, no threat appears in two models, and each Markdown note's web app link is current.
import { engine } from './engine.mjs';
import { linkIsCurrent, setLinkIsCurrent, readmeOf, setOf } from './links.mjs';

// a threat's title for comparing: no review numbers in brackets, no punctuation, one case
const plain = (t) => t.toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// review numbers such as R2.9 or R2.4 in a title: the same finding in two models is one threat twice
const refs = (t) => t.match(/\bR\d+(?:\.\d+)+\b/g) || [];

/** Problems with the set, as { name, line, message }; needLinks: report a note with no web app link */
export async function check(notes, { needLinks = true, folder } = {}) {
  const problems = [];
  const say = (name, message, line) => problems.push({ name, line, message });
  const names = new Set(notes.map((n) => n.name));
  const seen = new Map(); // plain title or review number -> [note name, threat id]
  for (const note of notes) {
    const { model, errors, warnings } = engine.tmBuildModel(note.source);
    for (const e of [...errors, ...warnings]) say(note.name, e.message || String(e), e.line);
    for (const el of model.elements || []) {
      const m = /^\[\[([^\]|#]+)/.exec(el.link || '');
      if (m && !names.has(m[1].trim())) say(note.name, `${el.id} links to [[${m[1].trim()}]], which isn't in this folder`);
    }
    for (const t of model.threats || []) {
      for (const key of [plain(t.title || ''), ...refs(t.title || '')]) {
        if (!key) continue;
        const first = seen.get(key);
        if (first && first[0] !== note.name) say(note.name, `${t.id} "${t.title}" is also in ${first[0]} (${first[1]}): keep it in one model`);
        else if (!first) seen.set(key, [note.name, t.id]);
      }
    }
    if (note.file.toLowerCase().endsWith('.md')) {
      const current = await linkIsCurrent(note);
      if (current === false) say(note.name, 'its web app link is stale: run  threat-modelling links <folder>');
      else if (current === null && needLinks) say(note.name, 'it has no web app link: run  threat-modelling links <folder>');
    }
  }
  // the README's link to the whole set, when the folder has a README
  const readme = folder && readmeOf(folder);
  if (readme && engine.tmFirstBlock(readme.text) === null) {
    const current = await setLinkIsCurrent(readme, setOf(folder, notes, readme));
    if (current === false) say('README', 'its link to the whole set is stale: run  threat-modelling links <folder>');
    else if (current === null && needLinks) say('README', 'it has no link to the whole set: run  threat-modelling links <folder>');
  }
  return problems;
}
