// web-check.mjs, part: A link to an example (#example=), at load and pasted into the open page, and a narrow screen, where saving closes the panel.

export default async function ({ p, ctx, page, shots, pause, fail, source, pick, dialogOpen, menuOpen, openMenu, fs, path, pathToFileURL, state }) {
  const { examples } = state;
  // ---- a link to an example (the step-by-step guide's Try it live): #example=<its name> opens it
  {
    const name = examples[examples.length - 1];
    const p3 = await ctx.newPage();
    p3.on('pageerror', (e) => fail(`page error (example link): ${e.message}`));
    await p3.goto(`${pathToFileURL(path.resolve(page)).href}#example=${encodeURIComponent(name)}`);
    await p3.waitForTimeout(800);
    if ((await p3.textContent('.tw-menu-label')) !== name) fail(`#example= does not open the example ${name}`);
    if (/#example=/.test(p3.url())) fail('#example= stays in the address once the example is open');
    // pasted into the tab once the page is open
    const other = examples[0];
    await p3.evaluate((n) => { location.hash = `example=${encodeURIComponent(n)}`; }, other);
    await p3.waitForTimeout(800);
    if ((await p3.textContent('.tw-menu-label')) !== other) fail('a #example= link pasted into an open page does not open the example');
    await p3.close();
  }

  // ---- a narrow screen (a phone, a tablet held upright): the panel covers the text, so saving closes it
  await p.setViewportSize({ width: 700, height: 1000 });
  await pause(300);
  await pick('Add', 'Element');
  await p.fill('.tw-panel .tm-form input[aria-label=Name]', 'Narrow element');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(300);
  if (!/container narrow_element "Narrow element"|component narrow_element "Narrow element"/.test(await source())) fail('narrow screen: the new element was not written');
  if (await p.isVisible('.tw-panel')) fail('narrow screen: saving does not close the panel');
  if (!(await p.evaluate(() => document.activeElement && document.activeElement.matches('.tw-view')))) fail('narrow screen: the focus is lost when saving closes the panel');
  if (!/Added Narrow element/.test(await p.textContent('.tw-status'))) fail('narrow screen: no word of what was added');
  // a flow to a new element: that element's form stays open, its details still to fill in
  await pick('Add', 'Flow');
  await p.selectOption('.tw-panel .tm-form select[aria-label=To]', '+new');
  await p.fill('.tw-panel .tm-form input[aria-label="New element: name"]', 'Narrow end');
  await p.fill('.tw-panel .tm-form input[aria-label="What it does"]', 'Narrow flow');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(300);
  if (!(await p.isVisible('.tw-panel')) || (await p.textContent('.tw-panel-head h2')) !== 'Narrow end') fail('narrow screen: a flow to a new element does not keep the new element open to fill in');
  await p.click('.tw-panel-head button');
  await p.setViewportSize({ width: 1400, height: 900 });

  // the text never shuts a keyboard user in: Tab indents, Esc then Tab moves on (WCAG 2.1.2)
  await p.setViewportSize({ width: 1400, height: 900 });
  if (!(await p.isVisible('.tm-source-over'))) await p.click('.tw-code-button');
  await p.click('.tm-source-over');
  const before = await source();
  await p.keyboard.press('Tab');
  if ((await source()).length !== before.length + 2) fail('Tab in the text does not indent');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Tab');
  if (await p.evaluate(() => document.activeElement && document.activeElement.matches('.tm-source-over'))) fail('Esc then Tab does not leave the text: a keyboard user is shut in');
  await p.keyboard.press('Control+z');

  // Ctrl+/ comments the caret's line out, and back in; the page's Undo takes it back
  await p.click('.tm-source-over');
  const plain = await source();
  // the caret at the start of the first line that is neither blank nor a comment already
  const at = plain.split('\n').findIndex((l) => l.trim() && !l.trim().startsWith('//'));
  const lineStart = plain.split('\n').slice(0, at).reduce((n, l) => n + l.length + 1, 0);
  const indent = /^\s*/.exec(plain.split('\n')[at])[0].length;
  await p.$eval('.tm-source-over', (t, i) => t.setSelectionRange(i, i), lineStart);
  await p.keyboard.press('Control+/');
  await pause(200);
  const commented = await source();
  const want = plain.slice(0, lineStart + indent) + '// ' + plain.slice(lineStart + indent);
  if (commented !== want) fail('Ctrl+/ does not comment the line out');
  await p.keyboard.press('Control+/');
  await pause(200);
  if ((await source()) !== plain) fail('Ctrl+/ again does not bring the line back');
  await p.$eval('.tm-source-over', (t, i) => t.setSelectionRange(i, i), lineStart);
  await p.keyboard.press('Control+/');
  await pause(200);
  await p.click('.tw-tools button[aria-label^="Undo"]');
  await pause(200);
  if ((await source()) !== plain) fail('Undo does not take back a Ctrl+/ comment');

  // the diagram and the register from the keyboard: their parts are buttons, named, and Enter opens them (WCAG 2.1.1)
  if (await p.isVisible('.tw-panel')) await p.click('.tw-panel-head button');
  const part = await p.$('.tw-view .mermaid [data-tm-key][role=button]');
  if (!part) fail('keyboard: the diagram\'s boxes and arrows are not in the tab order');
  else {
    if (!(await part.getAttribute('aria-label'))) fail('keyboard: a part of the diagram has no name');
    await part.focus();
    await p.keyboard.press('Enter');
    await pause(300);
    if (!(await p.isVisible('.tw-panel'))) fail('keyboard: Enter on a part of the diagram does not open it');
    await p.click('.tw-panel-head button');
  }
  const row = await p.$('.tw-view tr[data-tm-threat][data-tm-key]');
  if (row) {
    await row.focus();
    await p.keyboard.press('Enter');
    await pause(300);
    if (!/^Threat /.test((await p.textContent('.tw-panel-head h2')) || '')) fail('keyboard: Enter on a row of the register does not open its threat');
    await p.click('.tw-panel-head button');
  }
}
