// A page made by the toolkit's view command (threat-modelling view): the web app with a set built in. It opens on the
// set's front page, says the set came with the page, opens its models, and saves the set as the user's own; opened
// again, it puts the set back as it was. And a README's link with the whole set in it, from the toolkit's links.
export default async function ({ p, pause, fail, fs, path, pathToFileURL }) {
  const { execFileSync } = await import('node:child_process');
  const out = path.resolve('dist', 'view-check.html');
  execFileSync(process.execPath, ['tools/build-cli.mjs'], { stdio: 'ignore' });
  execFileSync(process.execPath, ['dist/cli/cli.mjs', 'view', 'docs/threat-model', '--out', out, '--name', 'Built in']);
  await p.goto(pathToFileURL(out).href);
  await pause(1000);
  if ((await p.textContent('.tw-set h1').catch(() => '')) !== 'Built in') return fail('view: the page does not open on its set\'s front page');
  if (!(await p.isVisible('.tw-set .tw-banner'))) fail('view: the front page does not say the set came with the page');
  if (!(await p.title()).startsWith('Built in')) fail('view: the page\'s title is not the set\'s name');
  await p.click('.tw-set-models a >> nth=1');
  await pause(700);
  if (!(await p.$('.tw-view .mermaid svg'))) fail('view: a model of the built-in set is not drawn');
  if (!(await p.isVisible('.tw-banner >> text=came with this page'))) fail('view: a model of the built-in set does not say so');
  // changed, then the page opened again: back as it was
  await p.fill('.tm-source-over', 'title = "Changed"\nperson x "X"\n');
  await pause(900);
  await p.goto(pathToFileURL(out).href);
  await pause(900);
  await p.click('.tw-set-models a >> nth=1');
  await pause(600);
  if ((await p.$eval('.tm-source-over', (t) => t.value)).startsWith('title = "Changed"')) fail('view: opening the page again does not put its set back');
  // saved as the user's own
  await p.click('.tw-banner button >> text=Save the set as your own');
  await pause(300);
  await p.fill('dialog input', 'Mine from the page');
  await p.click('dialog button.mod-cta');
  await pause(600);
  if ((await p.textContent('.tw-set h1').catch(() => '')) !== 'Mine from the page') fail('view: Save the set as your own does not open the copy');
  if (await p.isVisible('.tw-set .tw-banner')) fail('view: the saved copy still says it came with the page');
  fs.rmSync(out, { force: true });

  // a README's link with the whole set in it (made by the toolkit's links command, on a copy of the models)
  const copy = path.resolve('dist', 'set-link-check');
  const count = fs.readdirSync('docs/threat-model').filter((n) => /^\d .*\.md$/.test(n)).length;
  fs.rmSync(copy, { recursive: true, force: true });
  fs.cpSync('docs/threat-model', copy, { recursive: true });
  execFileSync(process.execPath, ['dist/cli/cli.mjs', 'links', copy], { stdio: 'ignore' });
  const url = /^\[set\]: (\S+)$/m.exec(fs.readFileSync(path.join(copy, 'README.md'), 'utf8'));
  if (!url) fail('set link: links did not add one to the README');
  else {
    await p.goto(pathToFileURL(path.resolve('dist/web/index.html')).href + url[1].slice(url[1].indexOf('#')));
    await pause(1000);
    if ((await p.textContent('.tw-set h1').catch(() => '')) !== 'set-link-check') fail('set link: it does not open the set\'s front page');
    if ((await p.$$('.tw-set-models tbody tr')).length !== count) fail(`set link: the set does not have its ${count} models`);
    if (await p.$('.tw-set-readme >> text=Open the whole set')) fail('set link: the README shows its own link line');
    if (p.url().includes('#set=')) fail('set link: the set stays in the address once opened');
  }
  fs.rmSync(copy, { recursive: true, force: true });
}
