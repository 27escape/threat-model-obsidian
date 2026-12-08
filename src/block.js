// What a threat block shows: a bar with the scenario list (when the model has scenarios: one scenario's part of the
// model, on every view) and a list of the three diagrams (then the C4 level list,
// and the Threats and Compact switches) and, last, the Report button, then the chosen diagram, its threat register (the threats it
// shows: threat-table.js) and its key (legend.js). Diagrams are Mermaid, drawn by Obsidian's own Markdown renderer.
// The report is never shown in the block: its button saves it as a note and opens that in a new tab (report-note.js).
// In Obsidian, an Edit switch before Report opens the model in the Threat model editor (editor-view.js); while it is
// on, a click on a box, a zone, an arrow, a threat ID or a row of the threat register opens that there. A box whose
// link names another note is ringed (linked.js): a click opens that note (while editing, Ctrl-click does).
// Used for "threat" code blocks and, inside TmFileView, for .threat files.

class TmBlock extends MarkdownRenderChild {
  /** ctx: the code block's context in a note (to find its lines when the editor writes a change), if it is one. */
  constructor(plugin, el, source, sourcePath, ctx) {
    super(el);
    this.ctx = ctx || null;
    this.plugin = plugin;
    this.source = source;
    this.sourcePath = sourcePath || '';
    this.inner = null; // the Component holding what the renderer made for the current view
  }

  onload() {
    const built = tmBuildModel(this.source);
    this.model = built.model;
    this.errors = built.errors;
    this.warnings = built.warnings;
    const el = this.containerEl;
    el.empty();
    el.addClass('tm-block');
    if (!this.model || this.errors.length) return this.showErrors();

    const s = this.plugin.settings;
    const key = `${this.sourcePath}\u0000${this.model.title}`;
    const was = this.plugin.blockState.get(key) || {};
    this.state = {
      key,
      view: [was.view, this.model.defaultView, s.defaultView].find((v) => TM_DIAGRAM_VIEWS.includes(v)) || 'structure',
      level: was.level || this.model.level || s.defaultLevel,
      // all scenarios ('') unless the model names one to open with (scenario = …), or it was chosen while this was open
      scenario: was.scenario !== undefined ? was.scenario : this.model.scenarioId || '',
      overlay: was.overlay !== undefined ? was.overlay : true, // threats on the Structure view
      compact: was.compact !== undefined ? was.compact : false, // short labels, the detail in the table
      zones: was.zones !== undefined ? was.zones : true, // zones on the Structure view
      zoom: was.zoom !== undefined ? was.zoom : null, // the diagram's zoom: null (as drawn), 'fit' or a number (diagram-zoom.js)
    };
    if (this.state.scenario && !this.model.scenarios.some((x) => x.id === this.state.scenario)) this.state.scenario = '';

    // the title on a line of its own, so a long one never squeezes the controls below it
    if (this.model.title) el.createDiv({ cls: 'tm-title', text: this.model.title });
    this.bar = el.createDiv({ cls: 'tm-bar' });
    // the scenario list first, for every view, when the model has scenarios
    if (this.model.scenarios.length) {
      const sel = this.bar.createEl('select', { cls: 'dropdown tm-select tm-scenario-select' });
      sel.setAttr('aria-label', 'Scenario');
      sel.createEl('option', { value: '', text: 'All scenarios' });
      for (const sc of this.model.scenarios) sel.createEl('option', { value: sc.id, text: sc.title });
      sel.value = this.state.scenario;
      // the list keeps to a sensible width; the whole name of the one chosen shows on hover
      const named = () => sel.setAttr('title', sel.selectedOptions[0] ? sel.selectedOptions[0].text : '');
      named();
      this.registerDomEvent(sel, 'change', () => {
        named();
        this.choose({ scenario: sel.value });
      });
    }
    this.viewSelect = this.bar.createEl('select', { cls: 'dropdown tm-select tm-view-select' });
    this.viewSelect.setAttr('aria-label', 'Diagram');
    for (const id of TM_DIAGRAM_VIEWS) this.viewSelect.createEl('option', { value: id, text: TM_VIEW_NAMES[id] });
    this.registerDomEvent(this.viewSelect, 'change', () => this.choose({ view: this.viewSelect.value }));
    this.extra = this.bar.createDiv({ cls: 'tm-group tm-extra' });
    // at the right of the bar, kept together when the bar wraps: the switches (drawExtra), then the menu or Report
    const right = this.bar.createDiv({ cls: 'tm-bar-right' });
    this.switches = right.createDiv({ cls: 'tm-switches' });
    if (this.plugin.startEditing) {
      // in Obsidian: one menu, last in the bar, for Edit, Report and getting the model out (block-menu.js)
      this.editBtn = this.blockMenuButton(right);
      this.setEditing(false);
      this.registerDomEvent(el, 'click', (e) => this.clicked(e));
    } else {
      const report = right.createEl('button', { cls: 'tm-btn tm-report-btn', text: TM_VIEW_NAMES.report });
      report.setAttr('aria-label', tmNameFor(TM_VIEW_NAMES.report, 'Open the report as a note in a new tab, ready to print or export to PDF'));
      this.registerDomEvent(report, 'click', () => tmSaveReportNote(this.plugin, this.model, this.warnings, this.sourcePath));
    }
    // the diagram, with the zoom buttons floating in its top right corner (diagram-zoom.js)
    const stage = el.createDiv({ cls: 'tm-stage' });
    this.zoomBar(stage);
    this.body = stage.createDiv({ cls: 'tm-body' });
    this.table = el.createDiv({ cls: 'tm-table' });
    this.findings = el.createDiv({ cls: 'tm-findings-box' });
    this.legend = el.createDiv({ cls: 'tm-legend' });
    if (this.warnings.length && this.plugin.settings.showWarnings) this.showWarnings(el);
    this.watchKeys(el); // the diagram's parts and the register's rows from the keyboard (keyboard-parts.js)
    this.draw();
    if (this.plugin.editingRedrawn) this.plugin.editingRedrawn(this);
  }

  onunload() {
    if (this.plugin.liveBlocks) this.plugin.liveBlocks.delete(this);
    if (this.plugin.editingGone) this.plugin.editingGone(this);
  }

  /** The Edit switch, on or off (the plugin keeps which block is being edited: editor-view.js). */
  setEditing(on) {
    this.editing = !!on;
    this.containerEl.toggleClass('tm-editing', this.editing);
    if (this.model) this.markKeys(); // the diagram's parts in the tab order while editing (keyboard-parts.js)
    if (!this.editBtn) return;
    this.editBtn.toggleClass('is-active', this.editing);
    this.editBtn.setAttr('aria-pressed', String(this.editing));
  }

  /**
   * A click on the block: on a box whose link leads to a note, that note (Ctrl-click: in a new tab; while editing, only
   * Ctrl-click, as a click opens the box's panel); while editing, a row of the threat register, or a box, zone or
   * arrow on the diagram, in the Threat model editor.
   */
  clicked(e) {
    if (!(e.target instanceof Element)) return;
    const mod = e.ctrlKey || e.metaKey;
    const to = e.target.closest('.mermaid svg') && (!this.editing || mod) && tmLinkedClicked(this.model, this.plugin, this.sourcePath, e.target);
    if (to) {
      e.preventDefault();
      return to.open(mod);
    }
    if (!this.editing) return;
    const view = this.plugin.editorViewIfOpen();
    if (!view || !view.panel) return;
    const row = e.target.closest('tr[data-tm-threat]');
    if (row) return view.panel.showThreat({ id: row.getAttribute('data-tm-threat') });
    if (!e.target.closest('.mermaid svg')) return;
    const item = twClickedItem(this.model, e.target);
    if (item) view.panel.showItem(item);
  }

  choose(change) {
    Object.assign(this.state, change);
    const { view, level, scenario, overlay, compact, zones, zoom } = this.state;
    this.plugin.blockState.set(this.state.key, { view, level, scenario, overlay, compact, zones, zoom });
    if (Object.keys(change).length === 1 && 'zoom' in change) return this.applyZoomNow(); // the same picture, sized again
    this.draw();
  }

  /** The Mermaid text of the current diagram (its colours come from styles.css and the theme). */
  text() {
    const { view, level, scenario, overlay, compact, zones } = this.state;
    if (view === 'sequence') return tmSequence(this.model, scenario, { compact });
    const defaultIcons = this.plugin.settings.defaultIcons;
    const shown = this.shownModel();
    if (view === 'dataflow') return tmDataflow(shown, { compact, defaultIcons });
    // the level is the whole model's, so choosing a scenario doesn't change it
    return tmStructure(shown, tmLevelFor(this.model, level), { overlay, compact, zones, defaultIcons });
  }

  /** The model as the Structure and Data flow views draw it: one scenario's part of it, or all of it. */
  shownModel() {
    return this.state.view === 'sequence' ? this.model : tmScenarioModel(this.model, this.state.scenario);
  }

  draw() {
    const { view, scenario, overlay, zones } = this.state;
    this.viewSelect.value = view;
    this.drawExtra();

    if (this.inner) this.removeChild(this.inner);
    this.inner = this.addChild(new Component());
    this.body.empty();
    const body = this.body;
    const inner = this.inner;
    // watched from the start, as Obsidian may draw the diagram only once it is scrolled into view; stops with this view
    const links = {
      ids: tmThreatIdInfo(this.model.threats),
      // the threat's footprint on the diagram, and its row in the table
      open: (id) => {
        if (tmShowFootprint(body, id)) tmShowTableRow(this.table, id);
        if (this.plugin.openThreat) this.plugin.openThreat(id, this); // the web app's form for it
      },
      clear: () => tmShowFootprint(body, null),
    };
    inner.register(tmColourStrideSoon(body, links, true));
    const linked = tmMarkLinkedSoon(body, this.model, this.plugin, this.sourcePath);
    if (linked) inner.register(linked);
    this.watchZoom(body, inner);
    tmDrawMermaid(this.text(), body, { app: this.plugin.app, sourcePath: this.sourcePath, component: inner });
    tmThreatTableInto(this.table, view === 'structure' && !overlay ? [] : tmViewThreats(this.model, view, { scenario }), this.model);
    tmFindingsInto(this.findings, this.shownModel().findings);
    tmLegendInto(this.legend, this.shownModel(), view, overlay, this.plugin.settings.defaultIcons !== false, zones);
  }

  /**
   * The C4 level list (Structure; the scenario list is before the view list, for every view), then the Threats switch (Structure) and the
   * Compact switch. The level list offers only the levels that show something different, and isn't there when there
   * is only one (a model with nothing inside its systems).
   */
  drawExtra() {
    this.extra.empty(); // its controls are made afresh each time, so plain listeners go with them
    const levels = tmLevels(this.model);
    if (this.state.view === 'structure' && levels.length > 1) {
      const sel = this.extra.createEl('select', { cls: 'dropdown tm-select' });
      sel.setAttr('aria-label', 'C4 level');
      for (const id of levels) sel.createEl('option', { value: id, text: TM_LEVEL_NAMES[id] });
      sel.value = tmLevelFor(this.model, this.state.level);
      sel.addEventListener('change', () => this.choose({ level: sel.value }));
    }
    const switches = this.switches;
    switches.empty();
    const toggle = (name, key, tip) => {
      const b = switches.createEl('button', { cls: 'tm-btn tm-small tm-toggle', text: name });
      b.toggleClass('is-active', !!this.state[key]);
      b.setAttr('aria-label', tmNameFor(name, tip));
      b.setAttr('aria-pressed', String(!!this.state[key]));
      b.addEventListener('click', () => this.choose({ [key]: !this.state[key] }));
    };
    if (this.state.view === 'structure' && this.model.threats.length) toggle('Threats', 'overlay', 'Show the threats on the boxes and arrows');
    if (this.state.view === 'structure' && this.model.zones.length) toggle('Zones', 'zones', 'Show the zones (trust boundaries) around the boxes');
    toggle('Compact', 'compact', 'Short labels: no descriptions or data, the detail in the threat register below');
  }


  showWarnings(el) {
    const d = el.createEl('details', { cls: 'tm-warnings' });
    d.createEl('summary', { text: `${this.warnings.length} warning${this.warnings.length === 1 ? '' : 's'}` });
    const ul = d.createEl('ul');
    for (const w of this.warnings) ul.createEl('li', { text: `Line ${w.line}: ${w.message}` });
  }

  showErrors() {
    const box = this.containerEl.createDiv({ cls: 'tm-errors' });
    box.createDiv({ cls: 'tm-errors-title', text: 'This threat model has errors' });
    const ul = box.createEl('ul');
    for (const e of this.errors) ul.createEl('li', { text: `Line ${e.line}: ${e.message}` });
  }
}
