// web-check.mjs, part: Building without typing (an element, a flow, a flow to a new element, a scenario), undo and redo, show in text, problems, then getting the model out: pictures, the register, a link, the report.

export default async function ({ p, ctx, page, shots, pause, fail, source, pick, dialogOpen, menuOpen, openMenu, fs, path, pathToFileURL, state }) {
  let text;
  const { examples } = state;
  // ---- building without typing: an element, a flow from it, a scenario; undo and redo; show in text
  await pick('Add', 'Element');
  await p.fill('.tw-panel .tm-form input[aria-label=Name]', 'Checked element');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(300);
  text = await source();
  if (!/\b(container|component) checked_element "Checked element"/.test(text)) fail('a new element was not written');
  if ((await p.textContent('.tw-panel-head h2')) !== 'Checked element') fail('the new element is not shown in the panel');
  await p.click('.tw-panel >> text=New flow from it');
  await pause(150);
  await p.fill('.tw-panel .tm-form input[aria-label="What it does"]', 'Checked flow');
  await p.fill('.tw-panel .tm-form input[aria-label=Protocol]', 'HTTPS');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(300);
  const withFlow = await source();
  if (!/checked_element -> \w+ "Checked flow" \{ protocol = "HTTPS" \}/.test(withFlow)) fail('a new flow was not written');
  await p.click('.tw-tools button[aria-label^=Undo]');
  await pause(300);
  if ((await source()).includes('Checked flow')) fail('Undo did not take the flow out');
  await p.click('.tw-tools button[aria-label^=Redo]');
  await pause(300);
  if ((await source()) !== withFlow) fail('Redo did not put the flow back');
  await p.click('.tw-brand');
  await p.keyboard.press('Control+z');
  await pause(300);
  if ((await source()).includes('Checked flow')) fail('Ctrl+Z did not undo');
  await p.keyboard.press('Control+Shift+z');
  await pause(300);
  if ((await source()) !== withFlow) fail('Ctrl+Shift+Z did not redo');
  // a flow to a new element: its fields show only for "A new element…"; both are written as one change, and the new
  // element is shown next, to fill in
  await pick('Add', 'Flow');
  const newRow = () => p.isVisible('.tw-panel .tm-form input[aria-label="New element: name"]');
  await p.selectOption('.tw-panel .tm-form select[aria-label=From]', 'checked_element');
  await p.selectOption('.tw-panel .tm-form select[aria-label=To]', { index: 0 });
  if (await newRow()) fail('the new element’s fields show with an existing element chosen');
  await p.selectOption('.tw-panel .tm-form select[aria-label=To]', '+new');
  if (!(await newRow())) fail('the new element’s fields do not show for “A new element…”');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(200);
  if (!/name/.test(await p.textContent('.tw-panel .tm-form-problem'))) fail('a new element without a name is not refused');
  await p.fill('.tw-panel .tm-form input[aria-label="New element: name"]', 'Checked target');
  await p.fill('.tw-panel .tm-form input[aria-label="What it does"]', 'Checked call');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(300);
  text = await source();
  if (!/\b(container|component|store) checked_target "Checked target"/.test(text) || !/checked_element -> checked_target "Checked call"/.test(text)) fail('the flow to a new element was not written');
  if ((await p.textContent('.tw-panel-head h2')) !== 'Checked target') fail('the new element is not shown after its flow is added');
  await p.click('.tw-tools button[aria-label^=Undo]');
  await pause(300);
  if ((await source()) !== withFlow) fail('one Undo does not take out both the new element and its flow');
  await pick('Model', 'Scenarios');
  await p.click('.tw-panel >> text=New scenario');
  await pause(150);
  await p.fill('.tw-panel .tm-form input[aria-label=Name]', 'Checked scenario');
  await p.click('.tw-panel >> text=Add a step');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(300);
  text = await source();
  if (!/scenario checked_scenario "Checked scenario" \{\n\s+\w+ -> \w+/.test(text)) fail('a new scenario was not written');
  if (await p.$('.tw-view .tm-errors')) fail('the new scenario left an error');
  await p.click('.tw-panel >> text=Show in text');
  await pause(300);
  if (!(await p.isVisible('.tw-edit'))) fail('Show in text does not show the text');
  const sel = await p.$eval('.tm-source-over', (t) => t.value.slice(t.selectionStart, t.selectionEnd));
  if (!sel.startsWith('scenario checked_scenario')) fail(`Show in text selected "${sel.slice(0, 40)}"`);

  // ---- problems: an error is counted, listed, and its line found from the diagram's list and the panel
  await p.click('.tm-source-over');
  await p.keyboard.press('Control+End');
  await p.keyboard.type('\nnowhere -> checked_element\n');
  await pause(1200);
  if (!(await p.isVisible('.tw-problems.is-error'))) fail('the problems badge does not show the error');
  const errLine = (await source()).split('\n').findIndex((l) => l.startsWith('nowhere')) + 1;
  await p.click('.tw-view .tm-errors li >> nth=0');
  await pause(200);
  const caretLine = await p.$eval('.tm-source-over', (t) => t.value.slice(0, t.selectionStart).split('\n').length);
  if (caretLine !== errLine) fail(`clicking the error went to line ${caretLine}, not ${errLine}`);
  await p.click('.tw-problems');
  await pause(200);
  if ((await p.textContent('.tw-panel-head h2')) !== 'Problems') fail('the problems badge does not open the list');
  if (!(await p.$('.tw-panel .tw-problem-error'))) fail('the error is not in the problems list');
  await p.keyboard.press('Escape');
  await p.click('.tw-brand');
  await p.keyboard.press('Control+z'); // the error typed, undone
  await pause(1200);
  if ((await source()).includes('nowhere')) fail('undoing the typing did not take it out');

  // ---- getting it out: pictures, the register, a link that brings the model back, the report
  await openMenu();
  const [svgFile] = await Promise.all([p.waitForEvent('download'), p.click('.tw-menu-panel .tw-action >> text=Download picture (SVG)')]);
  const svgText = fs.readFileSync(await svgFile.path(), 'utf8');
  if (!svgFile.suggestedFilename().endsWith('.svg') || !svgText.includes('<svg') || !svgText.includes('Checked element')) fail('the SVG picture is not right');
  await openMenu();
  const [pngFile] = await Promise.all([p.waitForEvent('download'), p.click('.tw-menu-panel .tw-action >> text=Download picture (PNG)')]);
  const png = fs.readFileSync(await pngFile.path());
  if (png.length < 1000 || png.toString('latin1', 1, 4) !== 'PNG') fail(`the PNG picture is not right (${png.length} bytes)`);
  await openMenu();
  const [csvFile] = await Promise.all([p.waitForEvent('download'), p.click('.tw-menu-panel .tw-action >> text=Download threat register')]);
  const csv = fs.readFileSync(await csvFile.path(), 'utf8');
  if (!/^ID,/.test(csv.replace(/^\uFEFF/, '')) || csv.split('\n').length < 3) fail('the threat register CSV is not right');
  const shared = await source();
  const link = await p.evaluate(([t]) => twShareLink(t, 'Checked link'), [shared]);
  const p2 = await ctx.newPage();
  p2.on('pageerror', (e) => problems.push(`page error (link): ${e.message}`));
  await p2.goto(link);
  await p2.waitForTimeout(800);
  if ((await p2.textContent('.tw-menu-label')) !== 'Shared: Checked link') fail('the link does not open as a shared model');
  if ((await p2.$eval('.tm-source-over', (t) => t.value)) !== shared) fail('the link does not bring the model back whole');
  await p2.close();
  await p.click('.tm-report-btn');
  await pause(1200);
  if (!(await dialogOpen('.tw-report-dialog'))) fail('the report does not open in the page');
  if (!(await p.$('.tw-report-dialog .tw-report h3'))) fail('the report has no headings');
  if (!(await p.$('.tw-report-dialog .mermaid svg'))) fail('the report has no diagrams');
  const [md] = await Promise.all([p.waitForEvent('download'), p.click('.tw-report-dialog >> text=Download Markdown')]);
  if (!/threat report\.md$/.test(md.suggestedFilename())) fail(`report downloaded as ${md.suggestedFilename()}`);
  await p.keyboard.press('Escape');
  await pause(200);
  if (await dialogOpen()) fail('Escape does not close the report');
}
