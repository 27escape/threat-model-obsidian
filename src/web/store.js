// The user's own models, kept in this browser's local storage under one key, with a version number so the format
// can change later without losing anything: { version: 1, models: { "<name>": { text, updated, versions } } }, where
// versions are earlier texts kept as they are saved over ([{ text, at }], newest first, at most one every ten minutes
// and the last ten). Plus the model
// that was open last. A set of models opened together (a folder of notes) keeps each under "<set>/<name>", which a
// name typed here can't clash with (names can't contain "/"), with the whole note it came from (note) as well as its
// model; the set's own README, if it had one, is in sets: { "<set>": { readme, updated } }. Storage can be missing, full or switched off (some browsers, private windows, pages opened from
// disk): every call copes, and says so, rather than failing.

const TW_STORE_KEY = 'threat-modelling:models';
const TW_LAST_KEY = 'threat-modelling:last';
const TW_PREFS_KEY = 'threat-modelling:ui'; // how the page is laid out, such as whether the text is shown
const TW_NAME_MAX = 80;
const TW_VERSIONS_MAX = 10;
const TW_VERSION_EVERY = 10 * 60 * 1000; // ms

class TwStore {
  constructor(storage) {
    this.storage = storage || null;
    this.ok = this.works();
    this.data = this.read();
  }

  /** Whether storage can be written here (it may be switched off, or throw in a private window). */
  works() {
    try {
      if (!this.storage) return false;
      const k = `${TW_STORE_KEY}:test`;
      this.storage.setItem(k, '1');
      this.storage.removeItem(k);
      return true;
    } catch {
      return false;
    }
  }

  read() {
    try {
      const raw = this.ok && this.storage.getItem(TW_STORE_KEY);
      const d = raw ? JSON.parse(raw) : null;
      if (d && d.version === 1 && d.models && typeof d.models === 'object') return { ...d, sets: d.sets && typeof d.sets === 'object' ? d.sets : {} };
    } catch {
      // unreadable: start empty, and don't overwrite it until something is saved
    }
    return { version: 1, models: {}, sets: {} };
  }

  /** Write everything back; false (with the reason in this.error) if the browser refused. */
  write() {
    if (!this.ok) {
      this.error = 'This browser isn’t letting the page save. Use Download to keep a copy.';
      return false;
    }
    try {
      this.storage.setItem(TW_STORE_KEY, JSON.stringify(this.data));
      this.error = '';
      return true;
    } catch (e) {
      this.error = /quota/i.test(String(e && e.name)) ? 'The browser’s storage for this page is full. Download and delete some models.' : `Couldn’t save: ${e.message}`;
      return false;
    }
  }

  /** The names of the user's models, A to Z. */
  names() {
    return Object.keys(this.data.models).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  }

  get(name) {
    const m = this.data.models[name];
    return m ? m.text : null;
  }

  has(name) {
    const n = name.toLowerCase();
    return Object.keys(this.data.models).some((k) => k.toLowerCase() === n);
  }

  /** What is wrong with a name for a new model (or for renaming `except`), or '' if it is fine. */
  problem(name, except) {
    const n = String(name || '').trim();
    if (!n) return 'Give it a name.';
    if (n.length > TW_NAME_MAX) return `Keep the name under ${TW_NAME_MAX} characters.`;
    if (/[\\/:*?"<>|#^[\]]/.test(n)) return 'A name can’t contain \\ / : * ? " < > | # ^ [ or ].';
    if (this.has(n) && (!except || except.toLowerCase() !== n.toLowerCase())) return 'There is already a model with that name.';
    return '';
  }

  /** A name not yet used, from a wish: "Shop" → "Shop 2" → "Shop 3". */
  free(wish) {
    const base = String(wish || 'Untitled').trim().replace(/[\\/:*?"<>|#^[\]]/g, '-').slice(0, TW_NAME_MAX - 4) || 'Untitled';
    if (!this.has(base)) return base;
    for (let i = 2; ; i++) if (!this.has(`${base} ${i}`)) return `${base} ${i}`;
  }

  save(name, text) {
    const now = new Date().toISOString();
    const was = this.data.models[name];
    const versions = (was && was.versions) || [];
    // what is saved over is kept as an earlier version, at most one every ten minutes
    if (was && was.text !== text && (!versions.length || Date.parse(now) - Date.parse(versions[0].at) >= TW_VERSION_EVERY)) this.addVersion(versions, was.text, was.updated || now);
    this.data.models[name] = { ...was, text, updated: now, versions };
    return this.write();
  }

  /** The note a model came from, whole (its prose and questions), or null for a model typed here. */
  note(name) {
    const m = this.data.models[name];
    return (m && m.note) || null;
  }

  /** The sets, A to Z. */
  sets() {
    return [...new Set(Object.keys(this.data.models).filter((n) => n.includes('/')).map(twSetOf))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  }

  /** The names of a set's models ("<set>/<name>"), in the order their files sort (1 Context, 2 …, 10 …). */
  inSet(set) {
    return Object.keys(this.data.models)
      .filter((n) => twSetOf(n) === set)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }

  hasSet(set) {
    return this.inSet(set).length > 0;
  }

  /** A set's README, or null. */
  readme(set) {
    const s = this.data.sets[set];
    return (s && s.readme) || null;
  }

  /**
   * Keep a set, in place of one of that name: models [{ name, text, note }], and its README (or null). extra: more
   * about the set, such as { builtin: true } for one that came with the page (set-open.js).
   */
  saveSet(set, models, readme, extra = {}) {
    for (const n of this.inSet(set)) delete this.data.models[n];
    const now = new Date().toISOString();
    for (const m of models) this.data.models[`${set}/${m.name}`] = { text: m.text, note: m.note || null, updated: now, versions: [] };
    this.data.sets[set] = { readme: readme || null, updated: now, ...extra };
    return this.write();
  }

  /** Whether a set came with the page (and is replaced each time the page opens), not opened by the user. */
  isBuiltin(set) {
    const s = this.data.sets[set];
    return !!(s && s.builtin);
  }

  removeSet(set) {
    for (const n of this.inSet(set)) delete this.data.models[n];
    delete this.data.sets[set];
    return this.write();
  }

  addVersion(versions, text, at) {
    if (versions.length && versions[0].text === text) return;
    versions.unshift({ text, at });
    versions.length = Math.min(versions.length, TW_VERSIONS_MAX);
  }

  /** Keep the model as it is now as a version (when leaving it), unless the newest version is the same. */
  keepVersion(name) {
    const m = this.data.models[name];
    if (!m) return;
    m.versions = m.versions || [];
    const before = m.versions.length && m.versions[0].text;
    this.addVersion(m.versions, m.text, m.updated || new Date().toISOString());
    if (m.versions[0].text !== before) this.write();
  }

  /** Earlier versions of a model, newest first: [{ text, at }]. */
  versions(name) {
    const m = this.data.models[name];
    return (m && m.versions) || [];
  }

  rename(from, to) {
    if (!this.data.models[from]) return false;
    const m = this.data.models[from];
    delete this.data.models[from];
    this.data.models[to] = m;
    return this.write();
  }

  remove(name) {
    delete this.data.models[name];
    return this.write();
  }

  /** The model (or set) open last: { kind: 'example' | 'mine' | 'set', name }, or null. */
  last() {
    try {
      const l = this.ok && JSON.parse(this.storage.getItem(TW_LAST_KEY) || 'null');
      return l && ['example', 'mine', 'set'].includes(l.kind) && typeof l.name === 'string' ? l : null;
    } catch {
      return null;
    }
  }

  /** A layout preference, or `fallback` when none is kept. */
  pref(key, fallback) {
    try {
      const p = this.ok && JSON.parse(this.storage.getItem(TW_PREFS_KEY) || '{}');
      return p && Object.prototype.hasOwnProperty.call(p, key) ? p[key] : fallback;
    } catch {
      return fallback;
    }
  }

  setPref(key, value) {
    try {
      if (!this.ok) return;
      const p = JSON.parse(this.storage.getItem(TW_PREFS_KEY) || '{}') || {};
      p[key] = value;
      this.storage.setItem(TW_PREFS_KEY, JSON.stringify(p));
    } catch {
      // a layout preference isn't worth troubling anyone about
    }
  }

  setLast(kind, name) {
    try {
      if (this.ok) this.storage.setItem(TW_LAST_KEY, JSON.stringify({ kind, name }));
    } catch {
      // not worth troubling anyone about
    }
  }
}

/** The set a stored model belongs to ("Neon Work" for "Neon Work/1 Context"), or '' for one of the user's own. */
function twSetOf(name) {
  const i = name.indexOf('/');
  return i < 0 ? '' : name.slice(0, i);
}

/** A stored model's name as shown: without its set. */
function twShortName(name) {
  return name.slice(name.indexOf('/') + 1);
}

/** A model's name for the menu button and the tab: "Neon Work › 1 Context". */
function twShownName(name) {
  const set = twSetOf(name);
  return set ? `${set} \u203a ${twShortName(name)}` : name;
}
