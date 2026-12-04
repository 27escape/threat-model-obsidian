// The Tools menu on a threat block in Obsidian (block-menu.js): what it offers in a note and in a .threat file, the
// names its files get, the text it copies, and that a phone or tablet is told rather than sent a download.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, obsidianStub } from './load.mjs';

const { TmBlock } = load(['TmBlock']);
const M = TmBlock.prototype;

/** A block as the menu sees it: its source, model, note and whether it is a .threat file's view or being edited. */
const block = (o = {}) => ({
  source: 'title = "Shop"\nperson a "A"',
  model: { title: 'Shop' },
  sourcePath: 'Models/Shop notes.md',
  fileView: false,
  editing: false,
  plugin: {},
  ...o,
  fileName: M.fileName,
  codeText: M.codeText,
  downloadFile: M.downloadFile,
});
const button = { getBoundingClientRect: () => ({ left: 10, bottom: 20 }) };
const titles = (b) => {
  obsidianStub.Menu.made.length = 0;
  M.blockMenu.call(b, null, button);
  const menu = obsidianStub.Menu.made[0];
  return { menu, list: menu.items.map((i) => (i.separator ? '—' : i.title)) };
};

test('in a note: Edit, Report, then the .threat file, a link, the web editor, the pictures and the register', () => {
  const { menu, list } = titles(block());
  assert.deepEqual(list, [
    'Edit in the Threat model editor',
    'Report (opens as a new note)',
    '—',
    'Download as .threat file',
    'Copy a link to share',
    'Open in the web editor',
    '—',
    'Download picture (SVG)',
    'Download picture (PNG)',
    'Download threat register (CSV)',
  ]);
  assert.equal(menu.items[0].checked, false);
  assert.deepEqual({ ...menu.shownAt }, { x: 10, y: 24 }); // under the button
});

test('in a .threat file: Copy as code block instead of the .threat download; Edit ticked while editing', () => {
  const { menu, list } = titles(block({ fileView: true, editing: true }));
  assert.ok(list.includes('Copy as code block'));
  assert.ok(!list.includes('Download as .threat file'));
  assert.equal(menu.items[0].checked, true);
});

test('file names: the title, else the note\'s name, without characters a file system refuses', () => {
  assert.equal(M.fileName.call(block()), 'Shop');
  assert.equal(M.fileName.call(block({ model: { title: 'A/B: "C" #1?' } })), 'A-B- -C- -1-');
  assert.equal(M.fileName.call(block({ model: { title: '' } })), 'Shop notes');
  assert.equal(M.fileName.call(block({ model: null, sourcePath: 'x/Model.threat' })), 'Model');
});

test('Copy as code block copies the model in a threat block, ending with a line end', async () => {
  let copied = '';
  const b = block({ copyText: async (t) => (copied = t) });
  await M.copyAsBlock.call(b);
  assert.equal(copied, '```threat\ntitle = "Shop"\nperson a "A"\n```\n');
});

test('on a phone or tablet, a download says why it can\'t, and downloads nothing', async () => {
  obsidianStub.Platform.isMobile = true;
  obsidianStub.Notice.said.length = 0;
  try {
    M.downloadFile.call(block(), 'Shop.threat', 'x', 'text/plain'); // would need a browser's document if it went on
    await M.downloadPicture.call(block({ state: { view: 'structure' } }), 'png');
    assert.equal(obsidianStub.Notice.said.length, 2);
    for (const said of obsidianStub.Notice.said) assert.match(said, /isn’t possible in Obsidian on a phone or tablet/);
  } finally {
    obsidianStub.Platform.isMobile = false;
  }
});
