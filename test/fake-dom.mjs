// A tiny stand-in for the DOM helpers the plugin's code uses (Obsidian's createEl and friends, which the web app's
// shim.js gives real elements): enough to test code that builds elements, without a browser. html() writes the tree
// out as HTML-like text, with text escaped, so a test can see exactly what was made.
export class FakeEl {
  constructor(tag = 'div', o = {}) {
    this.tag = tag;
    this.children = [];
    this.attrs = {};
    this.classes = new Set();
    this.listeners = {};
    if (o.cls) for (const c of String(o.cls).split(/\s+/).filter(Boolean)) this.classes.add(c);
    if (o.href) this.attrs.href = o.href;
    if (o.attr) for (const [k, v] of Object.entries(o.attr)) this.attrs[k] = String(v);
    if (o.text !== undefined) this.children.push(String(o.text));
  }
  createEl(tag, o = {}) {
    const el = new FakeEl(tag, o);
    el.parent = this;
    this.children.push(el);
    return el;
  }
  createDiv(o = {}) {
    return this.createEl('div', o);
  }
  createSpan(o = {}) {
    return this.createEl('span', o);
  }
  appendText(t) {
    this.children.push(String(t));
  }
  setText(t) {
    this.children = [String(t)];
  }
  empty() {
    this.children = [];
  }
  addClass(c) {
    this.classes.add(c);
  }
  removeClass(c) {
    this.classes.delete(c);
  }
  toggleClass(c, on) {
    if (on) this.classes.add(c);
    else this.classes.delete(c);
  }
  hasClass(c) {
    return this.classes.has(c);
  }
  setAttr(k, v) {
    this.attrs[k] = String(v);
  }
  getAttribute(k) {
    return k in this.attrs ? this.attrs[k] : null;
  }
  addEventListener(type, f) {
    (this.listeners[type] = this.listeners[type] || []).push(f);
  }
  get textContent() {
    return this.children.map((c) => (typeof c === 'string' ? c : c.textContent)).join('');
  }
  /** Every element in the tree (this one first) that has `tag`. */
  all(tag) {
    const out = this.tag === tag ? [this] : [];
    for (const c of this.children) if (typeof c !== 'string') out.push(...c.all(tag));
    return out;
  }
  html() {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const attrs = [...(this.classes.size ? [`class="${[...this.classes].join(' ')}"`] : []), ...Object.entries(this.attrs).map(([k, v]) => `${k}="${v}"`)];
    return `<${this.tag}${attrs.length ? ` ${attrs.join(' ')}` : ''}>${this.children.map((c) => (typeof c === 'string' ? esc(c) : c.html())).join('')}</${this.tag}>`;
  }
}
