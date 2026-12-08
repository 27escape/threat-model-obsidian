// Opening a set: several model files chosen together, or a folder of them (the models of a code base, say
// docs/threat-model/). Each Markdown note with a ```threat block, and each .threat file, becomes one of the set's
// models, kept with its whole note (its prose and questions for the owner); a README.md without a model becomes the
// set's front page. Opening the same folder again replaces the set, after asking. A single file opens as before; a
// zip opens the folder in it that holds the models (zip.js). A set can be downloaded as a zip, each note with its
// model as it is now.

const TW_SET_FILES_MAX = 200;

/**
 * The set built into this page (threat-modelling view puts it in <script type="application/json" id="tw-set">):
 * { name, readme, models: [{ name, text, note }] }, or null. It is data, never run; anything malformed is ignored.
 */
function twBuiltinSet() {
  try {
    const el = document.getElementById('tw-set');
    const raw = el && el.textContent.trim();
    return raw ? twCheckSet(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** The set in the page's address ("#set=…", a README's link made by the toolkit), checked; or null. */
async function twSetFromAddress() {
  try {
    const d = await tmReadSetLink(location.hash);
    if (!d) return null;
    const set = twCheckSet(d);
    if (!set) throw new Error('nothing usable');
    return set;
  } catch {
    new Notice('That link’s set couldn’t be read: it may have been cut short.');
    return null;
  }
}

/** A set from outside the page (built in, or from a link), with only what may be in one: { name, readme, models } or null. */
function twCheckSet(d) {
  try {
    const str = (v, max) => typeof v === 'string' && v.length <= max;
    if (!d || !str(d.name, TW_NAME_MAX) || !Array.isArray(d.models) || !d.models.length || d.models.length > TW_SET_FILES_MAX) return null;
    const models = d.models
      .filter((m) => m && str(m.name, TW_NAME_MAX) && str(m.text, 1000000) && (m.note == null || str(m.note, 1000000)))
      .map((m) => ({ name: m.name.replace(/[\\/:*?"<>|#^[\]]/g, '-'), text: m.text, note: m.note || null }));
    const name = d.name.replace(/[\\/:*?"<>|#^[\]]/g, '-').trim();
    return models.length && name ? { name, readme: str(d.readme, 1000000) ? d.readme : null, models } : null;
  } catch {
    return null;
  }
}

Object.assign(TwApp.prototype, {
  /** Files chosen together (fromFolder: a folder's files, each with its webkitRelativePath); a zip on its own. */
  async openFiles(files, fromFolder) {
    const all = [...(files || [])];
    if (!fromFolder && all.length === 1 && /\.zip$/i.test(all[0].name)) return this.openZip(all[0]);
    // a folder's own files only, not its subfolders' (a vault has many); README first wherever it sorts
    const top = all.filter((f) => !fromFolder || (f.webkitRelativePath || f.name).split('/').length <= 2);
    const wanted = top.filter((f) => /\.(md|threat)$/i.test(f.name) && f.size <= 1000000).slice(0, TW_SET_FILES_MAX);
    if (!fromFolder && wanted.length === 1) return this.openFile(wanted[0]);
    const models = [];
    let readme = null;
    for (const f of wanted) {
      const text = await f.text();
      const name = f.name.replace(/\.(md|threat)$/i, '').replace(/[\\/:*?"<>|#^[\]]/g, '-');
      if (/\.threat$/i.test(f.name)) models.push({ name, text, note: null });
      else {
        const block = tmFirstBlock(text);
        if (block !== null) models.push({ name, text: block, note: text });
        else if (/^readme$/i.test(name)) readme = text;
      }
    }
    const folder = fromFolder && all[0] && (all[0].webkitRelativePath || '').split('/')[0];
    return this.offerSet(models, readme, folder || 'Models');
  },

  /** A zip: the folder in it with the most models (a whole repository's zip has its docs/threat-model deep inside). */
  async openZip(file) {
    let entries;
    try {
      entries = await twZipRead(file);
    } catch (e) {
      return this.say(e.message, true);
    }
    const dirs = new Map(); // folder -> { models, readme }
    for (const e of entries) {
      const dir = e.path.slice(0, e.path.length - e.name.length);
      const d = dirs.get(dir) || { models: [], readme: null };
      const name = e.name.replace(/\.(md|threat|txt)$/i, '').replace(/[\\/:*?"<>|#^[\]]/g, '-');
      if (/\.threat$/i.test(e.name)) d.models.push({ name, text: e.text, note: null });
      else if (/\.md$/i.test(e.name)) {
        const block = tmFirstBlock(e.text);
        if (block !== null) d.models.push({ name, text: block, note: e.text });
        else if (/^readme$/i.test(name)) d.readme = e.text;
      }
      dirs.set(dir, d);
    }
    const best = [...dirs.entries()].filter(([, d]) => d.models.length).sort((a, b) => b[1].models.length - a[1].models.length || a[0].length - b[0].length)[0];
    if (!best) return this.say(`No models in ${file.name}: a model is a Markdown note with a threat code block, or a .threat file.`, true);
    const [dir, d] = best;
    d.models.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    return this.offerSet(d.models, d.readme, dir.split('/').filter(Boolean).pop() || file.name.replace(/\.zip$/i, ''));
  },

  /** Ask for a set's name (offering wish), and keep the models [{ name, text, note }] and README as that set. */
  async offerSet(models, readme, wish) {
    if (!models.length) return this.say(`No models there: a model is a Markdown note with a threat code block, or a .threat file.`, true);
    if (this.changed && !(await this.leaveChanges())) return;
    const set = await twAskName('Open as a set', {
      value: wish.replace(/[\\/:*?"<>|#^[\]]/g, '-').slice(0, TW_NAME_MAX) || 'Models',
      action: 'Open',
      help: `${tmCount(models.length, 'model')}${readme ? ' and the folder’s README' : ''}, saved in this browser together as a set under this name. Opening it again later replaces it.`,
      check: (n) => this.store.problem(n, n), // a set's name follows a model's rules, and may be one already used
    });
    if (!set) return;
    if (this.store.hasSet(set) && !(await twConfirm('Replace the set?', `There is already a set called “${set}”. Its models will be replaced by these, and their earlier versions dropped.`, 'Replace'))) return;
    this.flush();
    if (!this.store.saveSet(set, models, readme)) return this.say(this.store.error, true);
    this.changed = false;
    this.open('set', set, true);
    this.say(`Opened ${tmCount(models.length, 'model')} as “${set}”`);
  },

  /**
   * Keep the set this page was built with, replacing the copy kept last time it opened (a set of the same name opened
   * by the user is left alone: this one is called "… (this page)"), and show its front page. Kept in memory if the
   * browser won't store it.
   */
  openBuiltin(set) {
    let name = set.name;
    if (this.store.hasSet(name) && !this.store.isBuiltin(name)) name = `${name} (this page)`.slice(0, TW_NAME_MAX);
    this.store.saveSet(name, set.models, set.readme, { builtin: true });
    this.open('set', name, true);
  },

  /** Save a set that came with the page as one of the user's own, under a new name, and open it. */
  async saveSetCopy() {
    const from = this.cur.kind === 'set' ? this.cur.name : twSetOf(this.cur.name);
    this.flush();
    const to = await twAskName('Save the set as your own', {
      value: from.replace(/ \(this page\)$/, ''),
      help: 'A copy of the whole set, kept in this browser under this name: your changes stay when the page is opened again.',
      check: (n) => this.store.problem(n, n) || (this.store.hasSet(n) ? 'There is already a set with that name.' : ''),
    });
    if (!to) return;
    const models = this.store.inSet(from).map((k) => ({ name: twShortName(k), text: this.store.get(k), note: this.store.note(k) }));
    if (!this.store.saveSet(to, models, this.store.readme(from))) return this.say(this.store.error, true);
    this.open('set', to, true);
    this.say(`Saved as “${to}”`);
  },

  /** The set as a zip: a folder of its notes (each with its model as it is now; a model with no note as a .threat file) and README. */
  downloadSet() {
    const set = this.cur.name;
    const files = [];
    const readme = this.store.readme(set);
    if (readme) files.push({ path: `${set}/README.md`, text: readme });
    for (const key of this.store.inSet(set)) {
      const text = this.store.get(key);
      const body = text.endsWith('\n') ? text : `${text}\n`;
      const note = this.store.note(key);
      const fresh = note && note.replace(/^(`{3,})threat([^\n]*)\n[\s\S]*?^\1[ \t]*$/m, (m, fence, rest) => `${fence}threat${rest}\n${body}${fence}`);
      files.push(fresh ? { path: `${set}/${twShortName(key)}.md`, text: fresh } : { path: `${set}/${twShortName(key)}.threat`, text: body });
    }
    twDownloadBlob(`${set}.zip`, twZipMake(files));
    this.say('Downloaded');
  },

  async renameSet() {
    const from = this.cur.name;
    const to = await twAskName('Rename the set', { value: from, action: 'Rename', check: (n) => this.store.problem(n, n) || (n !== from && this.store.hasSet(n) ? 'There is already a set with that name.' : '') });
    if (!to || to === from) return;
    const models = this.store.inSet(from).map((k) => ({ name: twShortName(k), text: this.store.get(k), note: this.store.note(k) }));
    const readme = this.store.readme(from);
    if (!this.store.saveSet(to, models, readme) || !this.store.removeSet(from)) return this.say(this.store.error, true);
    this.open('set', to, true);
  },

  async removeSet() {
    const set = this.cur.name;
    const yes = await twConfirm('Delete this set?', `“${set}” and its ${tmCount(this.store.inSet(set).length, 'model')} will be deleted from this browser. This can’t be undone; the files you opened it from aren’t touched.`, 'Delete');
    if (!yes) return;
    if (!this.store.removeSet(set)) return this.say(this.store.error, true);
    this.cur = null;
    const next = this.store.names().find((n) => !twSetOf(n));
    this.open(next ? 'mine' : 'example', next || TW_EXAMPLES[0].name, true);
    this.say(`Deleted “${set}”`);
  },

  /** For the edit panel: { label, open() } for the model a box's link names, or null (edit-panel.js, host). */
  linkTarget(link) {
    const key = this.linked(link);
    return key && { label: twShortName(key), open: () => this.open('mine', key) };
  },

  /** Mark the boxes on the diagram shown whose link opens another model: a ring, and a tooltip saying so. */
  markLinks() {
    const model = this.block && this.block.model;
    if (!model) return;
    const ids = tmMmIds(model);
    for (const e of model.elements) {
      const key = e.link && this.linked(e.link);
      if (!key) continue;
      for (const node of this.view.querySelectorAll(`.mermaid .pele-node[data-id="${ids.get(e.id)}"]`)) {
        if (node.hasClass('tw-linked')) continue;
        node.addClass('tw-linked');
        const tip = node.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'title');
        tip.textContent = `Opens “${twShortName(key)}”: Ctrl-click (Cmd-click on a Mac), or click it for its panel`;
        node.prepend(tip);
      }
    }
  },

  /** The stored model a [[link]] from the model shown names: in its own set first, then the user's own; or null. */
  linked(link) {
    const m = /^\[\[([^\]|#]+)/.exec(String(link || '').trim());
    if (!m) return null;
    const target = m[1].trim();
    const set = this.cur && this.cur.kind === 'mine' ? twSetOf(this.cur.name) : this.cur && this.cur.kind === 'set' ? this.cur.name : '';
    if (set && this.store.get(`${set}/${target}`) !== null) return `${set}/${target}`;
    if (this.store.get(target) !== null) return target;
    return null;
  },
});
