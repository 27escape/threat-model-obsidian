// A set's front page, in the diagrams' place: its README (if the folder had one), a table of its models with what
// each holds, one risk grid of the open threats across them all, and the open threats that matter most. Every model
// name, chip and threat opens the model, and a threat opens in its form. Also each model's own note, shown on asking
// (its prose and questions for the owner, around the model the diagrams show).

/** Draw the set's front page into app.view. */
function twDrawSet(app, set) {
  const view = app.view;
  view.empty();
  const page = view.createDiv({ cls: 'tw-set tm-vars' });
  const keys = app.store.inSet(set);
  const built = keys.map((key) => ({ key, ...tmBuildModel(app.store.get(key)) }));
  const head = page.createDiv({ cls: 'tw-set-head' });
  head.createEl('h1', { text: set });
  head.createEl('p', { cls: 'tw-help', text: `A set of ${tmCount(keys.length, 'model')}, kept in this browser. Choose a model to see its diagrams; the models menu has them all.` });
  if (app.store.isBuiltin(set)) {
    const note = head.createDiv({ cls: 'tw-banner' });
    note.createSpan({ text: 'This set came with this page, or the link that opened it. You can change its models; opening that again puts them back as they were, so save the set as your own to keep your changes.' });
    note.createEl('button', { type: 'button', text: 'Save the set as your own' }).addEventListener('click', () => app.saveSetCopy());
  }

  const go = (key, threatId) => {
    app.open('mine', key, true);
    if (threatId) setTimeout(() => app.panel.showThreat({ id: threatId }));
  };
  // links to notes in the README, and every [data-key] button below
  page.addEventListener('click', (e) => {
    const a = e.target instanceof Element && e.target.closest('a.tw-md-note, [data-key]');
    if (!a) return;
    e.preventDefault();
    const key = a.dataset.key || (a.dataset.note && app.store.get(`${set}/${a.dataset.note}`) !== null ? `${set}/${a.dataset.note}` : null);
    if (key) go(key, a.dataset.threat);
    else app.say(`“${a.dataset.note}” isn’t in this set`, true);
  });

  const readme = app.store.readme(set);
  if (readme) twMarkdownInto(page.createDiv({ cls: 'tw-set-readme' }), twWithoutLinks(readme).replace(/^# .*\n/, ''), { notes: true });

  page.createEl('h2', { text: 'The models' });
  const table = page.createDiv({ cls: 'tw-scroll' }).createEl('table', { cls: 'tw-set-models' });
  const hr = table.createEl('thead').createEl('tr');
  for (const h of ['Model', 'What it shows', 'Elements', 'Flows', 'Threats', 'Open']) hr.createEl('th', { text: h, attr: { scope: 'col' } });
  const body = table.createEl('tbody');
  for (const b of built) {
    const tr = body.createEl('tr');
    const name = tr.createEl('th', { attr: { scope: 'row' } });
    name.createEl('a', { href: '#', text: twShortName(b.key), attr: { 'data-key': b.key } });
    if (b.errors.length) name.createDiv({ cls: 'tw-help is-error', text: tmCount(b.errors.length, 'error') });
    tr.createEl('td', { text: twSetModelSays(b) });
    const m = b.model || { elements: [], flows: [], threats: [] };
    for (const n of [m.elements.length, m.flows.length, m.threats.length]) tr.createEl('td', { cls: 'tw-num', text: String(n) });
    tr.createEl('td', { cls: 'tw-num', text: String(m.threats.filter((t) => t.status === 'open').length) });
  }

  const open = [];
  for (const b of built) for (const t of (b.model && b.model.threats) || []) if (t.status === 'open') open.push({ key: b.key, t });
  page.createEl('h2', { text: 'Open threats' });
  if (!open.length) {
    page.createEl('p', { text: 'None: every threat in the set is mitigated, accepted or transferred.' });
    return;
  }
  twSetGrid(page, open);
  page.createEl('h3', { text: 'Those that matter most' });
  const list = page.createEl('ol', { cls: 'tw-set-top' });
  const sorted = tmSortThreats(open.map((o) => Object.assign(Object.create(o.t), { _key: o.key })));
  for (const t of sorted.slice(0, 10)) {
    const li = list.createEl('li');
    const a = li.createEl('a', { href: '#', attr: { 'data-key': t._key, 'data-threat': t.id } });
    a.createSpan({ cls: 'tw-set-id', text: `${twShortName(t._key)} · ${t.id}` });
    a.appendText(` ${t.title}`);
    if (t.risk) li.createSpan({ cls: `tw-set-risk tw-set-${t.risk}`, text: `${tmCap(t.risk)}${t.rating ? ` ${t.likelihood}×${t.impact}` : ''}` });
  }
  if (sorted.length > 10) page.createEl('p', { cls: 'tw-help', text: `And ${tmCount(sorted.length - 10, 'more open threat')}, in the models’ threat registers.` });
}

/** What a model says it shows: its description, or its scope, or its title. */
function twSetModelSays(b) {
  const m = b.model;
  if (!m) return '';
  const text = String(m.description || (m.meta && m.meta.scope) || m.title || '').replace(/\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, '$1');
  const first = text.split(/(?<=[.!?])\s/)[0];
  return first.length > 160 ? `${first.slice(0, 157)}…` : first;
}

/** The risk grid: likelihood (rows, most likely at the top) against impact, each open threat a chip in its cell. */
function twSetGrid(page, open) {
  const rated = open.filter((o) => o.t.likelihood && o.t.impact);
  const wrap = page.createDiv({ cls: 'tw-scroll' });
  const table = wrap.createEl('table', { cls: 'tw-set-grid', attr: { 'aria-label': 'Open threats by likelihood and impact' } });
  const hr = table.createEl('thead').createEl('tr');
  hr.createEl('th', { text: 'Likelihood \\ Impact', attr: { scope: 'col' } });
  for (let i = 1; i <= 5; i++) hr.createEl('th', { text: `${i} ${TM_IMPACT_NAMES[i - 1]}`, attr: { scope: 'col' } });
  const body = table.createEl('tbody');
  for (let l = 5; l >= 1; l--) {
    const tr = body.createEl('tr');
    tr.createEl('th', { text: `${l} ${TM_LIKELIHOOD_NAMES[l - 1]}`, attr: { scope: 'row' } });
    for (let i = 1; i <= 5; i++) {
      const td = tr.createEl('td', { cls: `tw-set-cell tw-set-${tmRiskFromRating(l * i)}` });
      for (const o of rated.filter((x) => x.t.likelihood === l && x.t.impact === i)) {
        td.createEl('a', { href: '#', cls: 'tw-set-chip', text: `${twShortName(o.key).split(' ')[0]}·${o.t.id}`, attr: { title: `${twShortName(o.key)}: ${o.t.title}`, 'data-key': o.key, 'data-threat': o.t.id } });
      }
    }
  }
  const unrated = open.length - rated.length;
  page.createEl('p', { cls: 'tw-help', text: `Each chip is an open threat: the start of its model’s name, then its ID.${unrated ? ` ${tmCount(unrated, 'open threat')} without a likelihood and impact ${unrated === 1 ? 'isn’t' : 'aren’t'} placed.` : ''}` });
}

/** The note a model came from: its prose and questions, with the model itself left to the diagrams. */
function twShowNote(app, key) {
  const note = app.store.note(key);
  if (!note) return;
  const set = twSetOf(key);
  const text = twWithoutLinks(note.replace(/^(`{3,})threat[^\n]*\n[\s\S]*?^\1\s*$/m, '*(The model: shown in the diagrams.)*'));
  twDialog(twShortName(key), (body, close) => {
    const doc = body.createDiv({ cls: 'tw-report tw-note' });
    twMarkdownInto(doc, text.replace(/^# .*\n/, ''), { notes: true });
    doc.addEventListener('click', (e) => {
      const a = e.target instanceof Element && e.target.closest('a.tw-md-note');
      if (!a) return;
      e.preventDefault();
      // the folder's README is the set's front page
      if (set && /^readme$/i.test(a.dataset.note)) return close(), app.open('set', set);
      const to = set ? `${set}/${a.dataset.note}` : a.dataset.note;
      if (app.store.get(to) === null) return app.say(`“${a.dataset.note}” isn’t here`, true);
      close();
      app.open('mine', to);
    });
  }, { wide: true });
}

/** A note or README without the toolkit's links to the web app (the page you are on): their lines and definitions. */
function twWithoutLinks(text) {
  return text.replace(/^\[Open (this model|the whole set) in the web app\]\[(web|set)\].*\n?/gm, '').replace(/^\[(web|set)\]: .*\n?/gm, '');
}
