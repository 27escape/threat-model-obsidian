// Opening a set: several model files chosen together, or a folder of them (the models of a code base, say
// docs/threat-model/). Each Markdown note with a ```threat block, and each .threat file, becomes one of the set's
// models, kept with its whole note (its prose and questions for the owner); a README.md without a model becomes the
// set's front page. Opening the same folder again replaces the set, after asking. A single file opens as before.

const TW_SET_FILES_MAX = 200;

Object.assign(TwApp.prototype, {
  /** Files chosen together (fromFolder: a folder's files, each with its webkitRelativePath). */
  async openFiles(files, fromFolder) {
    const all = [...(files || [])];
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
    if (!models.length) return this.say(`No models there: a model is a Markdown note with a threat code block, or a .threat file.`, true);
    if (this.changed && !(await this.leaveChanges())) return;
    const folder = fromFolder && all[0] && (all[0].webkitRelativePath || '').split('/')[0];
    const set = await twAskName('Open as a set', {
      value: folder || 'Models',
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
