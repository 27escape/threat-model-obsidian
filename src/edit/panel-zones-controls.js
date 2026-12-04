// The edit panel's lists of zones and of controls, and the forms to add or change one (edit-panel.js): moved out of
// that file to keep it to one job, showing an item and its threats.

Object.assign(TwEditPanel.prototype, {
  // ---- zones

  showZones(said) {
    const m = this.models();
    if (!m) return;
    const { model } = m;
    this.showing = { kind: 'zones' };
    this.open('Zones', said);
    this.body.createEl('p', { cls: 'tw-note', text: 'Trust boundaries: areas where everything is trusted to the same degree. The Data flow view draws them as boxes; click one there to change it. Put a box in a zone from the box\u2019s own form.' });
    const list = this.body.createEl('ul', { cls: 'tw-threats' });
    if (!model.zones.length) this.body.createEl('p', { cls: 'tw-note', text: 'No zones yet.' });
    for (const z of model.zones) {
      const b = list.createEl('li').createEl('button', { type: 'button', cls: 'tw-threat' });
      b.createSpan({ cls: 'tm-threat-id', text: z.id });
      b.createSpan({ cls: 'tw-threat-title', text: z.title });
      if (z.trust) b.createSpan({ cls: 'tw-panel-kind', text: z.trust });
      b.addEventListener('click', () => this.showItem({ type: 'zone', id: z.id }));
    }
    twButton(this.body, 'New zone', 'Add a zone', () => this.newZone(), 'plus').addClass('mod-cta');
  },

  newZone() {
    const m = this.models();
    if (!m) return;
    this.open('New zone');
    twFormInto(this.body.createDiv(), [{ key: 'id', label: 'ID', type: 'text', value: '', placeholder: 'Made from the name if left empty', help: 'How boxes name it (zone = …): letters, digits, _ and -' }, ...twZoneSpec({ attrs: {}, title: '' })], {
      submit: 'Add zone',
      onSave: (v) => {
        let added = null;
        return this.apply(
          () => {
            added = twAddZone(this.host.text, v);
            return added.text;
          },
          () => this.showItem({ type: 'zone', id: added.id }, `Added ${v.title.trim()}`)
        );
      },
      onCancel: () => this.showZones(),
    });
  },

  // ---- controls

  showControls(said) {
    const m = this.models();
    if (!m) return;
    const { model } = m;
    this.showing = { kind: 'controls' };
    this.open('Controls', said);
    this.body.createEl('p', { cls: 'tw-note', text: 'What is done, or planned, about the threats. One control can cover several threats.' });
    const list = this.body.createEl('ul', { cls: 'tw-threats' });
    if (!model.controls.length) this.body.createEl('p', { cls: 'tw-note', text: 'No controls yet.' });
    for (const c of model.controls) {
      const b = list.createEl('li').createEl('button', { type: 'button', cls: 'tw-threat' });
      b.createSpan({ cls: 'tm-threat-id', text: c.id });
      b.createSpan({ cls: 'tw-threat-title', text: c.title });
      b.createSpan({ cls: `tm-status tm-status-${c.status}`, text: c.status });
      b.addEventListener('click', () => this.showControl(c.id));
    }
    twButton(this.body, 'New control', 'Add a control', () => this.showControl(null), 'plus').addClass('mod-cta');
  },

  /** A control's form; id null for a new one. */
  showControl(id, said) {
    const m = this.models();
    if (!m) return;
    const { raw, model } = m;
    const rawC = id ? raw.controls.find((c) => c.id === id) : null;
    if (id && !rawC) return this.showControls();
    this.showing = id ? { kind: 'control', id } : { kind: 'controls' };
    this.open(id ? `Control ${id}` : `New control ${twNextId(raw.controls.map((c) => c.id), 'C')}`, said);
    if (id) this.inText({ type: 'control', id });
    twFormInto(this.body.createDiv(), twControlSpec(rawC, model), {
      submit: id ? 'Save' : 'Add control',
      onSave: (v) => {
        if (id) return this.apply(() => twEditControl(this.host.text, id, v), () => this.showControl(id, 'Saved'));
        let added = null;
        return this.apply(
          () => {
            added = twAddControl(this.host.text, v);
            return added.text;
          },
          () => this.showControl(added.id, `Added ${added.id}`)
        );
      },
      onCancel: () => this.showControls(),
      onDelete: id
        ? async () => {
            if (!(await twConfirm(`Delete ${id}?`, `“${rawC.title}” will be taken out of the model, and out of the threats that name it.`, 'Delete'))) return;
            const said2 = this.apply(() => twDeleteControl(this.host.text, id), () => this.showControls(`Deleted ${id}`));
            if (said2) this.say(said2);
          }
        : null,
    });
  },
});
