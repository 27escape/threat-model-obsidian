// Boxes that link to another model (link = "[[2 Plugin]]"). Where a build can tell where a link leads
// (plugin.linkTarget(link, sourcePath): { label, tip, open(newTab), hover(event, el)? }, or null), each such box on a
// diagram gets a dashed ring in the accent colour (tm-linked), a tooltip saying where it leads, and, on hover, the
// build's preview (Obsidian's page preview). In Obsidian a click on it opens the note, Ctrl-click (Cmd-click) in a new
// tab, and while editing, its panel has an Open button (TmBlock.clicked, TmEditorView.linkTarget); in the web app,
// Ctrl-click and the panel's Open button (app-keys.js, set-open.js).

/** Watch a diagram (drawn now or later) and mark its linked boxes; a stop function, or null when none link anywhere. */
function tmMarkLinkedSoon(body, model, plugin, sourcePath) {
  if (!plugin.linkTarget) return null;
  const ids = tmMmIds(model);
  const targets = new Map(); // a box's Mermaid ID → where its link leads
  for (const e of model.elements) {
    const to = e.link && plugin.linkTarget(e.link, sourcePath);
    if (to) targets.set(ids.get(e.id), to);
  }
  if (!targets.size) return null;
  const run = () => {
    for (const [mm, to] of targets)
      for (const node of body.querySelectorAll(`.pele-node[data-id="${mm}"]`)) {
        if (node.classList.contains('tm-linked')) continue;
        node.classList.add('tm-linked');
        const tip = node.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'title');
        tip.textContent = to.tip || `Opens “${to.label}”`;
        node.prepend(tip);
        if (to.hover) node.addEventListener('mouseover', (ev) => to.hover(ev, node));
      }
  };
  run();
  let frame = 0;
  const watch = new MutationObserver(() => {
    if (!frame)
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        run();
      });
  });
  watch.observe(body, { childList: true, subtree: true });
  return () => {
    watch.disconnect();
    if (frame) window.cancelAnimationFrame(frame);
  };
}

/** Where the box a click on a diagram landed on links to, or null (not a box, no link, or one that leads nowhere). */
function tmLinkedClicked(model, plugin, sourcePath, target) {
  if (!plugin.linkTarget) return null;
  const item = twClickedItem(model, target);
  const e = item && item.type === 'element' && tmElement(model, item.id);
  return (e && e.link && plugin.linkTarget(e.link, sourcePath)) || null;
}

/** The note an element's [[link]] names: "[[2 Plugin|the plugin]]" → "2 Plugin"; '' when it isn't a [[link]]. */
function tmLinkPath(link) {
  const m = /^\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]$/.exec(String(link || '').trim());
  return m ? m[1].trim() : '';
}

// in Obsidian: a link leads to a note in the vault, found as Obsidian finds a [[link]] from the note it is in
Object.assign(ThreatModelPlugin.prototype, {
  linkTarget(link, sourcePath) {
    const path = tmLinkPath(link);
    const file = path && this.app.metadataCache.getFirstLinkpathDest(path, sourcePath || '');
    if (!file) return null;
    const from = sourcePath || '';
    return {
      label: file.basename,
      tip: `Opens “${file.basename}”: click, or Ctrl-click (Cmd-click on a Mac) for a new tab`,
      open: (newTab) => this.app.workspace.openLinkText(path, from, !!newTab),
      hover: (event, el) => this.app.workspace.trigger('hover-link', { event, source: TM_HOVER_SOURCE, hoverParent: { hoverPopover: null }, targetEl: el, linktext: path, sourcePath: from }),
    };
  },
});
