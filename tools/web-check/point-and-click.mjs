// web-check.mjs, part: Point and click: every threat's form saved unchanged changes nothing; a threat added to a box, changed and deleted; a box's form, icon suggestions, an arrow, zones, controls, CVSS.

export default async function ({ p, ctx, page, shots, pause, fail, source, pick, dialogOpen, menuOpen, openMenu, fs, path, pathToFileURL, state }) {
  const { examples } = state;
  // ---- point and click: every threat of every example saved from its form unchanged leaves the text as it was; a
  // box opens its panel, a new threat is added to it, changed and deleted
  for (const name of examples) {
    await openMenu();
    await p.click(`.tw-menu-panel .tw-group:last-child .tw-item >> text="${name}"`);
    await pause();
    const before = await p.$eval('.tm-source-over', (t) => t.value);
    const ids = await p.$$eval('.tw-view tr[data-tm-threat]', (rs) => rs.map((r) => r.getAttribute('data-tm-threat')));
    for (const id of ids) {
      await p.click(`.tw-view tr[data-tm-threat="${id}"] td.tm-threat-id`);
      await pause(120);
      if ((await p.textContent('.tw-panel-head h2')) !== `Threat ${id}`) fail(`${name}: ${id}'s row does not open its form`);
      await p.click('.tm-form button[type=submit]');
      await pause(120);
      const said = await p.textContent('.tm-form-problem');
      if (said) fail(`${name}: saving ${id} unchanged says "${said}"`);
    }
    if ((await p.$eval('.tm-source-over', (t) => t.value)) !== before) fail(`${name}: saving its threats unchanged changed the text`);
    await p.keyboard.press('Escape');
  }
  await openMenu();
  await p.click(`.tw-menu-panel .tw-group:last-child .tw-item >> nth=1`);
  await pause();
  const box = await p.$('.tw-view .mermaid .pele-node');
  await box.click({ position: { x: 12, y: 12 } });
  await pause();
  if (!(await p.isVisible('.tw-panel'))) fail('a box does not open the panel');
  if (await p.isVisible('.tw-edit')) fail('the text is still shown beside the panel');
  await p.click('.tw-panel >> text=New threat here');
  await pause(150);
  const newId = (await p.textContent('.tm-form-id')).trim();
  await p.fill('.tm-form input[type=text]', 'Checked threat');
  await p.click('.tm-form-letter >> text=T');
  await p.selectOption('.tm-form select[aria-label=Likelihood]', '2');
  await p.selectOption('.tm-form select[aria-label=Impact]', '3');
  await p.click('.tm-form button[type=submit]');
  await pause();
  let text = await p.$eval('.tm-source-over', (t) => t.value);
  if (!text.includes(`threat ${newId} "Checked threat" #T`)) fail(`the new threat ${newId} is not in the text`);
  if (!(await p.$(`.tw-view tr[data-tm-threat="${newId}"]`))) fail(`the new threat ${newId} is not in the threat register`);
  await p.selectOption('.tm-form select[aria-label=Status]', 'mitigated');
  await p.click('.tm-form button[type=submit]');
  await pause();
  text = await p.$eval('.tm-source-over', (t) => t.value);
  if (!/status = "mitigated"/.test(text.slice(text.indexOf(`threat ${newId}`)))) fail(`${newId}'s status was not saved`);
  await p.click('.tm-form-delete');
  await p.click('dialog button.mod-warning');
  await pause();
  if ((await p.$eval('.tm-source-over', (t) => t.value)).includes(`threat ${newId}`)) fail(`${newId} was not deleted`);
  // a box's own form saved unchanged changes nothing, and a change to it is written
  const kept = await p.$eval('.tm-source-over', (t) => t.value);
  await (await p.$('.tw-view .mermaid .pele-node')).click({ position: { x: 12, y: 12 } });
  await pause(200);
  await p.click('.tw-panel .tw-panel-details .tm-form button[type=submit]');
  await pause(200);
  if ((await p.$eval('.tm-source-over', (t) => t.value)) !== kept) fail('saving a box\'s form unchanged changed the text');
  await p.fill('.tw-panel .tw-panel-details textarea[aria-label=Description]', 'Checked description');
  await p.click('.tw-panel .tw-panel-details .tm-form button[type=submit]');
  await pause(300);
  if (!(await p.$eval('.tm-source-over', (t) => t.value)).includes('description = "Checked description"')) fail('a box\'s description was not written');
  // the Icon field suggests icons as you type: drawn beside their names, chosen with the keys
  await p.click('.tw-panel .tw-panel-details input[aria-label=Icon]');
  await p.fill('.tw-panel .tw-panel-details input[aria-label=Icon]', 'data');
  await pause(150);
  const offered = await p.$$eval('.tw-panel .tw-suggest:not(.tw-hidden) .tw-suggest-item', (els) => els.map((e) => [e.textContent, !!e.querySelector('svg')]));
  if (!offered.length || !offered.every(([name, drawn]) => name.includes('data') && drawn)) fail(`the Icon field does not suggest icons (${JSON.stringify(offered.slice(0, 3))})`);
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  if ((await p.inputValue('.tw-panel .tw-panel-details input[aria-label=Icon]')) !== offered[0][0]) fail('choosing a suggested icon does not fill the field');
  if (await p.isVisible('.tw-panel .tw-suggest')) fail('the suggestions stay open after choosing');
  await p.fill('.tw-panel .tw-panel-details input[aria-label=Icon]', '');
  await p.keyboard.press('Escape');
  // an arrow opens its flows
  await p.selectOption('.tm-view-select', 'dataflow');
  await pause();
  await p.click('.tw-view .pele-edge-label >> nth=0');
  await pause(200);
  if (!/flow/i.test(await p.textContent('.tw-panel-head h2'))) fail('an arrow does not open its flow');
  // the Structure view's zones: a zone box opens the zone; the Zones switch takes them away
  if (await p.isVisible('.tw-panel')) await p.click('.tw-panel-head button');
  await p.selectOption('.tm-view-select', 'structure');
  await pause();
  const zoneBox = await p.$('.tw-view .pele-cluster.tmZone > rect');
  if (!zoneBox) fail('the Structure view draws no zones');
  else {
    await zoneBox.scrollIntoViewIfNeeded();
    const zb = await zoneBox.boundingBox();
    await p.mouse.click(zb.x + 6, zb.y + 40);
    await pause(200);
    if (!(await p.isVisible('.tw-panel')) || !/Zone/.test(await p.textContent('.tw-panel .tw-panel-kind'))) fail('a zone on the Structure view does not open the zone');
    if (await p.isVisible('.tw-panel')) await p.click('.tw-panel-head button');
    await p.click('.tm-toggle >> text=Zones');
    await pause();
    if (await p.$('.tw-view .pele-cluster.tmZone')) fail('the Zones switch does not take the zones away');
    await p.click('.tm-toggle >> text=Zones');
    await pause();
  }
  // controls: a new one, then deleted
  await pick('Model', 'Controls');
  await pause(200);
  await p.click('.tw-panel >> text=New control');
  await pause(150);
  await p.fill('.tw-panel .tm-form input[type=text] >> nth=0', 'Checked control');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(300);
  if (!(await p.$eval('.tm-source-over', (t) => t.value)).includes('"Checked control"')) fail('a new control was not written');
  await p.click('.tw-panel .tm-form-delete');
  await p.click('dialog button.mod-warning');
  await pause(300);
  if ((await p.$eval('.tm-source-over', (t) => t.value)).includes('"Checked control"')) fail('the control was not deleted');
  // zones: a new one, then deleted
  await pick('Model', 'Zones');
  await pause(200);
  await p.click('.tw-panel >> text=New zone');
  await pause(150);
  await p.fill('.tw-panel .tm-form input[aria-label=Name]', 'Checked zone');
  await p.click('.tw-panel .tm-form button[type=submit]');
  await pause(300);
  if (!(await p.$eval('.tm-source-over', (t) => t.value)).includes('zone checked_zone "Checked zone"')) fail('a new zone was not written');
  await p.click('.tw-panel .tm-form-delete');
  await p.click('dialog button.mod-warning');
  await pause(300);
  if ((await p.$eval('.tm-source-over', (t) => t.value)).includes('checked_zone')) fail('the zone was not deleted');
  // a threat rated by a CVSS vector instead
  const firstId = await p.$eval('.tw-view tr[data-tm-threat]', (r) => r.getAttribute('data-tm-threat'));
  await p.click(`.tw-view tr[data-tm-threat="${firstId}"] td.tm-threat-id`);
  await pause(200);
  await p.selectOption('.tw-panel select[aria-label="Rated by"]', 'cvss');
  await p.fill('.tw-panel input[aria-label="CVSS vector"]', 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H');
  await p.click('.tm-form button[type=submit]');
  await pause(300);
  text = await p.$eval('.tm-source-over', (t) => t.value);
  if (!/cvss = "CVSS:3\.1\/AV:N\/AC:L\/PR:N\/UI:N\/S:U\/C:H\/I:H\/A:H"/.test(text)) fail('the CVSS vector was not written');
  if (!/CVSS 9\.8/.test(await p.textContent('.tw-view .tm-table'))) fail('the threat register does not show the CVSS score');
  await p.click('.tw-panel-head button');
  await pause(150);
  if (await p.isVisible('.tw-panel')) fail('the panel does not close');
}
