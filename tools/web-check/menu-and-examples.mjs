// web-check.mjs, part: The models menu (and the ways it closes), then every example in every view and choice.

export default async function ({ p, ctx, page, shots, pause, fail, source, pick, dialogOpen, menuOpen, openMenu, fs, path, pathToFileURL, state }) {
  // ---- the models menu: opens, and closes with Escape, a click outside, or its close button
  await openMenu();
  if (!(await menuOpen())) fail('the models menu does not open');
  await p.keyboard.press('Escape');
  if (await menuOpen()) fail('Escape does not close the models menu');
  await openMenu();
  await p.mouse.click(700, 600);
  if (await menuOpen()) fail('a click outside does not close the models menu');
  await openMenu();
  await p.click('.tw-menu-close');
  if (await menuOpen()) fail('the close button does not close the models menu');

  // ---- every example, every view and choice in it
  await openMenu();
  const examples = await p.$$eval('.tw-menu-panel .tw-group:last-child .tw-item', (els) => els.map((e) => e.textContent));
  await p.keyboard.press('Escape');
  if (examples.length < 3) fail(`only ${examples.length} examples`);
  let drawn = 0;
  for (const name of examples) {
    await openMenu();
    await p.click(`.tw-menu-panel .tw-group:last-child .tw-item >> text="${name}"`);
    await pause();
    if (await menuOpen()) fail('choosing a model does not close the menu');
    if ((await p.textContent('.tw-menu-label')) !== name) fail(`the menu button doesn't say ${name}`);
    if (await p.$('.tw-view .tm-errors')) fail(`${name}: the example has errors`);
    for (const view of ['structure', 'sequence', 'dataflow']) {
      await p.selectOption('.tm-view-select', view);
      await pause();
      const choices = await p.$$eval('.tm-extra select option', (os) => os.map((o) => o.value));
      for (const c of choices.length ? choices : [null]) {
        if (c !== null) {
          await p.selectOption('.tm-extra select', c);
          await pause(250);
        }
        const svg = await p.$('.tw-view .mermaid svg');
        if (!svg) fail(`${name}, ${view}${c ? ` (${c})` : ''}: no diagram`);
        else drawn++;
        // Pele adds its own zoom buttons to a large diagram even when asked not to: the block has its own
        if (await p.isVisible('.tw-view .tm-body .pele-zoom')) fail(`${name}, ${view}${c ? ` (${c})` : ''}: Pele's own zoom buttons show beside the block's`);
        if (shots) await p.screenshot({ path: `${shots}/${name}-${view}${c ? `-${c}` : ''}.png`.replace(/\s+/g, '_') });
      }
    }
    // one scenario at a time, on every view: the list comes before the view list, and starts on All scenarios
    const scenarios = await p.$$eval('.tm-scenario-select option', (os) => os.map((o) => o.value));
    if (scenarios.length) {
      if ((await p.inputValue('.tm-scenario-select')) !== '') fail(`${name}: the scenario list does not start on All scenarios`);
      if (!(await p.$eval('.tm-bar', (bar) => bar.querySelector('.tm-scenario-select').compareDocumentPosition(bar.querySelector('.tm-view-select')) & Node.DOCUMENT_POSITION_FOLLOWING))) fail(`${name}: the scenario list is not before the view list`);
      for (const view of ['structure', 'sequence', 'dataflow']) { // ending on Data flow, as the loop above does
        await p.selectOption('.tm-view-select', view);
        for (const sc of scenarios.slice(1)) {
          await p.selectOption('.tm-scenario-select', sc);
          await pause(250);
          if (!(await p.$('.tw-view .mermaid svg'))) fail(`${name}, ${view}, scenario ${sc}: no diagram`);
          else drawn++;
        }
      }
      await p.selectOption('.tm-scenario-select', '');
      await pause(250);
    }
    const register = await p.$$('.tw-view .tm-table tr');
    const threats = (await p.inputValue('.tm-source-over')).match(/^\s*threat\b/gm);
    if (threats && !register.length) fail(`${name}: no threat register`);
  }
  state.examples = examples;
  state.drawn = drawn;
}
