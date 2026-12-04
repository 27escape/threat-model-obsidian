// The diagram and the threat register from the keyboard (WCAG 2.1.1): where a click opens something in the editor
// (the web app always; Obsidian while the block's Edit is on), every box, zone and arrow label that a click would
// open, and every row of the threat register, is in the tab order as a button named for what it is, and Enter or
// Space on it does what a click does. The parts are marked again whenever the diagram is drawn afresh.

Object.assign(TmBlock.prototype, {
  /** Whether a click on the diagram opens something here: always in the web app, while editing in Obsidian. */
  keysOn() {
    return !this.plugin.startEditing || !!this.editing;
  },

  /** Watch the block, marking its parts as they are drawn; once, from the constructor. Returns nothing. */
  watchKeys(el) {
    this.registerDomEvent(el, 'keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const part = e.target instanceof Element && e.target.closest('[data-tm-key]');
      if (!part) return;
      e.preventDefault();
      part.dispatchEvent(new MouseEvent('click', { bubbles: true })); // the click handlers then do the rest
    });
    const watch = new MutationObserver(() => this.markKeys());
    watch.observe(el, { childList: true, subtree: true });
    this.register(() => watch.disconnect());
  },

  /** Put the clickable parts in the tab order, named, or take them out when clicks do nothing here. */
  markKeys() {
    const root = this.containerEl;
    const on = this.keysOn() && this.model;
    const parts = on ? [...root.querySelectorAll('.mermaid svg :is(.pele-node, .pele-cluster, .pele-edge-label), tr[data-tm-threat]')] : [];
    const wanted = new Set();
    for (const part of parts) {
      const name = this.keyName(part);
      if (!name) continue;
      wanted.add(part);
      if (part.getAttribute('data-tm-key') === name) continue; // marked already: the observer sees its own changes
      part.setAttribute('data-tm-key', name);
      part.setAttribute('tabindex', '0');
      part.setAttribute('role', 'button');
      part.setAttribute('aria-label', name);
    }
    for (const old of root.querySelectorAll('[data-tm-key]')) {
      if (wanted.has(old)) continue;
      for (const a of ['data-tm-key', 'tabindex', 'role', 'aria-label']) old.removeAttribute(a);
    }
  },

  /** A part's spoken name: what it shows ("Zone: " before a zone's), else "Threat T01: …", "Web app (container)", "Flow 3: Signs in". */
  keyName(part) {
    if (part.matches('tr')) {
      const id = part.getAttribute('data-tm-threat');
      const t = this.model.threats.find((x) => x.id === id);
      return t ? `Threat ${id}: ${t.title}` : '';
    }
    const item = twClickedItem(this.model, part);
    if (!item) return '';
    // the words the part shows, when it shows some: a spoken name must contain them (WCAG 2.5.3)
    const shown = part.textContent.replace(/\s+/g, ' ').trim();
    if (shown) return item.type === 'zone' ? `Zone: ${shown}` : shown;
    if (item.type === 'zone') {
      const z = this.model.zones.find((x) => x.id === item.id);
      return z ? `Zone: ${z.title}` : '';
    }
    if (item.type === 'element') {
      const e = this.model.elements.find((x) => x.id === item.id);
      return e ? `${e.title} (${e.kind})` : '';
    }
    const flows = item.ns.map((n) => this.model.flows[n - 1]).filter(Boolean);
    return flows.map((f) => `Flow ${f.n}${f.label ? `: ${f.label}` : ''}`).join('; ');
  },
});
