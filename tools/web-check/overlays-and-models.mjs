// web-check.mjs, part: Every overlay closing three ways, zoom, hiding the text, and a model of your own saved, reloaded, renamed, downloaded and deleted.

export default async function ({ p, ctx, page, shots, pause, fail, source, pick, dialogOpen, menuOpen, openMenu, fs, path, pathToFileURL, state }) {
  const { examples } = state;
  // ---- every overlay closes the same ways: Escape, a click outside, its close button
  const overlays = [
    ['About', async () => p.click('.tw-tools button[aria-label^="What this page is"]'), () => dialogOpen()],
    ['Help', async () => p.click('.tw-tools >> text=Help'), () => dialogOpen('.tw-help-dialog')],
    ['the Add menu', async () => p.click('.tw-dropdown > button >> text=Add'), () => p.$('.tw-dropdown-menu:not(.tw-hidden)').then(Boolean)],
    ['the Model menu', async () => p.click('.tw-dropdown > button >> text=Model'), () => p.$('.tw-dropdown-menu:not(.tw-hidden)').then(Boolean)],
  ];
  for (const [what, open, isOpen] of overlays) {
    for (const how of ['Escape', 'outside', 'button']) {
      if (how === 'button' && what.endsWith('menu')) continue;
      await open();
      await pause(200);
      if (!(await isOpen())) {
        fail(`${what} does not open`);
        break;
      }
      if (how === 'Escape') await p.keyboard.press('Escape');
      else if (how === 'outside') await p.mouse.click(8, 880);
      else await p.click('dialog[open] .tw-dialog-tools .tw-menu-close');
      await pause(200);
      if (await isOpen()) fail(`${what} does not close with ${how === 'outside' ? 'a click outside' : how === 'button' ? 'its close button' : 'Escape'}`);
    }
  }
  await p.click('.tw-brand');
  await p.keyboard.press('?');
  await pause(200);
  if (!(await dialogOpen('.tw-help-dialog'))) fail('? does not open Help');
  if (!(await p.$('.tw-help-dialog .tw-help-nav a'))) fail('Help has no sections');
  await p.keyboard.press('Escape');
  await openMenu();
  await p.click(`.tw-menu-panel .tw-group:last-child .tw-item >> nth=1`); // leave the changed example
  await pause(150);
  if (await p.$('dialog[open]')) await p.click('dialog button.mod-warning');
  await pause();

  // ---- zoom: Fit makes the diagram fit, + and − change it, the % goes back to its own size; Pele's own buttons are off
  {
    const width = () => p.$eval('.tw-view .mermaid svg', (svg) => svg.getBoundingClientRect().width);
    const label = () => p.textContent('.tm-zoom-label');
    if (await p.$('.tw-view .pele-zoom')) fail('Pele’s own zoom buttons show beside the block’s');
    const own = await width();
    await p.click('.tm-zoom-btn[aria-label="Zoom in"]');
    await pause(300);
    const bigger = await width();
    if (!(bigger > own * 1.1)) fail(`Zoom in did not make the diagram bigger (${own} → ${bigger})`);
    await p.click('.tm-zoom-btn[aria-label="Zoom out"]');
    await p.click('.tm-zoom-btn[aria-label="Zoom out"]');
    await pause(300);
    if (!((await width()) < bigger)) fail('Zoom out did not make the diagram smaller');
    await p.click('.tm-zoom-btn[aria-label="Fit the whole diagram in view"]');
    await pause(300);
    const fit = await p.$eval('.tw-view .mermaid svg', (svg) => {
      const r = svg.getBoundingClientRect();
      const v = svg.closest('.tw-view').getBoundingClientRect();
      return r.width <= v.width + 1 && r.height <= v.height;
    });
    if (!fit) fail('Fit does not fit the diagram in view');
    await p.click('.tm-zoom-label');
    await pause(300);
    if (Math.abs((await width()) - own) > 2) fail('the % does not go back to the diagram as first drawn');
    if (!/^\d+%$/.test(await label())) fail('the zoom is not shown as a %');
  }

  // ---- hiding the text gives the diagrams the whole width, and is remembered
  const width = () => p.$eval('.tw-view', (el) => el.getBoundingClientRect().width);
  const before = await width();
  await p.click('.tw-code-button');
  await pause();
  if (await p.isVisible('.tw-edit')) fail('Code does not hide the text');
  if ((await width()) < before * 1.3) fail('the diagrams do not take the width when the text is hidden');
  await p.reload();
  await pause(800);
  if (await p.isVisible('.tw-edit')) fail('hiding the text is not remembered');
  await p.click('.tw-code-button');
  await pause();
  if (!(await p.isVisible('.tw-edit'))) fail('Code does not show the text again');

  // ---- a model of your own: save a copy, change it, reload, rename, download, delete
  await openMenu();
  await p.click('.tw-menu-panel .tw-group:last-child .tw-item >> nth=0');
  await pause();
  await p.click('.tw-banner button');
  await p.fill('dialog input', 'Checked model');
  await p.click('dialog button.mod-cta');
  await pause();
  if ((await p.textContent('.tw-menu-label')) !== 'Checked model') fail('Save a copy did not open the copy');
  await p.click('.tm-source-over');
  await p.keyboard.press('Control+End');
  await p.keyboard.type('\n// a change\n');
  await pause(1200);
  await p.reload();
  await pause(800);
  if ((await p.textContent('.tw-menu-label')) !== 'Checked model') fail('the last model was not reopened');
  if (!(await p.inputValue('.tm-source-over')).includes('// a change')) fail('the change was not saved');
  await openMenu();
  await p.click('.tw-menu-panel .tw-action >> text=Rename');
  await p.fill('dialog input', 'Renamed model');
  await p.click('dialog button.mod-cta');
  await pause();
  await openMenu();
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('.tw-menu-panel .tw-action >> text=Download')]);
  if (dl.suggestedFilename() !== 'Renamed model.threat') fail(`downloaded as ${dl.suggestedFilename()}`);
  await openMenu();
  await p.click('.tw-menu-panel .tw-action >> text=Earlier versions');
  await pause(200);
  if (!(await dialogOpen())) fail('Earlier versions does not open');
  await p.keyboard.press('Escape');
  await openMenu();
  await p.click('.tw-menu-panel .tw-action >> text=Delete');
  await p.click('dialog button.mod-warning');
  await pause();
  await openMenu();
  if ((await p.$$('.tw-menu-panel .tw-group:nth-child(3) .tw-item')).length) fail('the model was not deleted');
  await p.keyboard.press('Escape');
}
