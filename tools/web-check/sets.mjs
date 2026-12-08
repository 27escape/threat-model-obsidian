// Sets: a folder of model notes opened together (the project's own docs/threat-model), its front page (the README
// with links that open models, the table, the risk grid and its chips, the top threats), a model's Set and Note
// buttons, clicking through from a box that links to another model, the set kept across a reload, opened again (replacing it),
// downloaded as a zip and opened from it, several files chosen at once, renamed, deleted.
export default async function ({ p, pause, fail, dialogOpen, openMenu, fs, path }) {
  const folder = path.resolve('docs/threat-model');
  const notes = fs.readdirSync(folder).filter((n) => /^\d .*\.md$/.test(n));
  const openFolder = async () => {
    await openMenu();
    await p.setInputFiles('.tw-menu-panel input[webkitdirectory]', folder);
    await pause(500);
    // the last part left an example changed: leaving it is asked about first
    if (((await p.textContent('dialog[open] h2').catch(() => '')) || '').startsWith('Leave')) {
      await p.click('dialog[open] button.mod-warning');
      await pause(400);
    }
  };
  await openFolder();
  if (!(await dialogOpen())) return fail('sets: opening a folder does not ask for the set\'s name');
  if ((await p.inputValue('dialog input')) !== 'threat-model') fail('sets: the set is not named after the folder');
  await p.click('dialog button.mod-cta');
  await pause(500);
  if ((await p.textContent('.tw-set h1')) !== 'threat-model') return fail('sets: the front page does not show');
  if ((await p.$$('.tw-set-models tbody tr')).length !== notes.length) fail(`sets: the table does not list the ${notes.length} models`);
  if ((await p.$$('.tw-set-readme a.tw-md-note')).length < notes.length) fail('sets: the README\'s links to the models are not links');
  if (await p.isVisible('.tw-edit')) fail('sets: the text is shown on the front page');
  if (await p.isVisible('.tw-tools .tw-edit-tool')) fail('sets: the editing tools are shown on the front page');
  const chips = await p.$$('.tw-set-chip');
  if (!chips.length) fail('sets: the risk grid has no open threats');
  if (!(await p.$('.tw-set-top li a[data-threat]'))) fail('sets: no top threats');

  // a README link opens its model, with Set and Note
  await p.click('.tw-set-readme a.tw-md-note >> nth=0');
  await pause(500);
  const label = await p.textContent('.tw-menu-label');
  if (!/^threat-model › /.test(label)) fail(`sets: a README link does not open its model (${label})`);
  if (!(await p.isVisible('.tw-tools button[aria-label^="Set"]'))) fail('sets: a model in a set has no Set button');
  if (!(await p.isVisible('.tw-tools button[aria-label^="Note"]'))) fail('sets: a model from a note has no Note button');
  if (!(await p.$('.tw-view .mermaid svg'))) fail('sets: the model\'s diagram is not drawn');
  await p.click('.tw-tools button[aria-label^="Note"]');
  await pause(300);
  const note = await p.textContent('dialog[open] .tw-note');
  if (!note || note.length < 40) fail('sets: the note is empty');
  if (/```threat|\[web\]:/.test(note || '')) fail('sets: the note shows the model\'s code or the web link');
  await p.keyboard.press('Escape');
  await pause(200);

  // click through: 1 Context's boxes link to the other models; marked, an Open button in a box's panel, Ctrl-click
  await p.click('.tw-tools button[aria-label^="Set"]');
  await pause(400);
  await p.click('.tw-set-models a >> text=1 Context');
  await pause(800);
  const linked = await p.$$('.tw-view .mermaid .pele-node.tw-linked');
  if (!linked.length) fail('click through: no box on 1 Context is marked as linking to another model');
  else {
    await linked[0].click();
    await pause(400);
    const open = await p.$('.tw-panel button:has-text("Open “")');
    if (!open) fail('click through: a linked box\'s panel has no Open button');
    else {
      const to = ((await open.textContent()) || '').replace(/^Open “|”$/g, '');
      await open.click();
      await pause(600);
      if ((await p.textContent('.tw-menu-label')) !== `threat-model › ${to}`) fail(`click through: Open does not open ${to}`);
    }
    await p.click('.tw-set-models a >> text=1 Context').catch(() => {});
    await p.click('.tw-tools button[aria-label^="Set"]');
    await pause(400);
    await p.click('.tw-set-models a >> text=1 Context');
    await pause(800);
    const again = await p.$('.tw-view .mermaid .pele-node.tw-linked');
    await again.click({ modifiers: ['ControlOrMeta'] });
    await pause(600);
    if ((await p.textContent('.tw-menu-label')) === 'threat-model › 1 Context') fail('click through: Ctrl-click on a linked box does not open its model');
  }

  // back to the front page; a chip opens its model and its threat
  await p.click('.tw-tools button[aria-label^="Set"]');
  await pause(400);
  if (!(await p.$('.tw-set h1'))) fail('sets: Set does not go back to the front page');
  const chip = await p.$('.tw-set-chip');
  const want = chip && (await chip.getAttribute('data-threat'));
  if (chip) {
    await chip.click();
    await pause(600);
    const head = (await p.textContent('.tw-panel-head h2').catch(() => '')) || '';
    if (!head.includes(want)) fail(`sets: a chip does not open its threat ${want} (${head})`);
    await p.click('.tw-panel-head button');
  }

  // kept across a reload, and listed in the menu
  await p.reload();
  await pause(800);
  await openMenu();
  const items = await p.$$eval('.tw-menu-panel .tw-list li', (lis) => lis.map((li) => li.textContent));
  if (!items.includes('threat-model') || !items.includes('Front page')) fail('sets: the menu does not list the set after a reload');
  await p.click('.tw-menu-panel .tw-item >> text=Front page');
  await pause(400);
  if ((await p.textContent('.tw-set h1')) !== 'threat-model') fail('sets: the menu\'s Front page does not open it');

  // opened again: replaces it, after asking
  await openFolder();
  await p.click('dialog button.mod-cta');
  await pause(300);
  if (!(await dialogOpen())) fail('sets: opening the same folder again does not ask before replacing');
  else await p.click('dialog button.mod-warning');
  await pause(400);

  // downloaded as a zip, and that zip opened again: the same set back
  await openMenu();
  const [download] = await Promise.all([p.waitForEvent('download'), p.click('.tw-menu-panel .tw-action >> text=Download the set')]);
  const zip = path.resolve('dist', 'set-check.zip');
  await download.saveAs(zip);
  await openMenu();
  await p.setInputFiles('.tw-menu-panel input[type=file][multiple]', zip);
  await pause(600);
  if (!(await dialogOpen())) fail('zip: opening a set\'s zip does not ask for its name');
  else {
    if ((await p.inputValue('dialog input')) !== 'threat-model') fail('zip: the set is not named after the folder in the zip');
    await p.click('dialog button.mod-cta');
    await pause(300);
    if (await dialogOpen()) await p.click('dialog button.mod-warning'); // replacing the set of that name
    await pause(500);
    if ((await p.$$('.tw-set-models tbody tr')).length !== notes.length) fail('zip: the set from the zip does not have its models');
    if (!(await p.$('.tw-set-readme'))) fail('zip: the set from the zip has lost its README');
  }
  fs.rmSync(zip, { force: true });

  // several files at once make a set too
  await openMenu();
  await p.setInputFiles('.tw-menu-panel input[type=file][multiple]', notes.slice(0, 2).map((n) => path.join(folder, n)));
  await pause(500);
  if (!(await dialogOpen())) fail('sets: choosing two files does not ask for a set name');
  else {
    await p.fill('dialog input', 'Two models');
    await p.click('dialog button.mod-cta');
    await pause(400);
    if ((await p.$$('.tw-set-models tbody tr')).length !== 2) fail('sets: two files do not make a set of two');
  }

  // renamed, then deleted
  await openMenu();
  await p.click('.tw-menu-panel .tw-action >> text=Rename the set');
  await pause(200);
  await p.fill('dialog input', 'Pair');
  await p.click('dialog button.mod-cta');
  await pause(400);
  if ((await p.textContent('.tw-set h1')) !== 'Pair') fail('sets: renaming the set does not');
  await openMenu();
  await p.click('.tw-menu-panel .tw-action >> text=Delete the set');
  await pause(200);
  await p.click('dialog button.mod-warning');
  await pause(400);
  await openMenu();
  const after = await p.$$eval('.tw-menu-panel .tw-list li', (lis) => lis.map((li) => li.textContent));
  if (after.includes('Pair')) fail('sets: a deleted set is still in the menu');
  await p.keyboard.press('Escape');
}
