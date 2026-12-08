// Ctrl+/ comments (comment.js) and boxes that link to another model (linked.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { tmToggleComment, tmInThreatBlock, tmCommentInEditor, tmCommentKeymap, tmTakeToggleComment, tmLinkPath, tmLinkedClicked, ThreatModelPlugin, tmBuildModel } = load([
  'tmToggleComment', 'tmInThreatBlock', 'tmCommentInEditor', 'tmCommentKeymap', 'tmTakeToggleComment', 'tmLinkPath', 'tmLinkedClicked', 'ThreatModelPlugin', 'tmBuildModel',
]);
const apply = (text, r) => text.slice(0, r.start) + r.insert + text.slice(r.end);

test('comments: the caret\'s line is commented and back, the caret moving with its text', () => {
  const text = 'a\n  user -> app "Uses"\nb';
  const at = text.indexOf('app');
  const r = tmToggleComment(text, at, at);
  const out = apply(text, r);
  assert.equal(out, 'a\n  // user -> app "Uses"\nb');
  assert.equal(out.slice(r.from, r.from + 3), 'app', 'the caret stays on the same word');
  const back = tmToggleComment(out, r.from, r.to);
  assert.equal(apply(out, back), text);
  assert.equal(apply(out, back).slice(back.from, back.from + 3), 'app');
});

test('comments: a selection\'s lines, at their least indent, blank lines left; all commented comes back out', () => {
  const text = 'zone a "A" {\n  person u "U"\n\n    system s "S"\n}\nnext';
  const from = text.indexOf('  person');
  const to = text.indexOf('next'); // ends at the start of a line: that line is left out
  const r = tmToggleComment(text, from, to);
  const out = apply(text, r);
  // the closing brace is at no indent, so the comments go at the start of each line
  assert.equal(out, 'zone a "A" {\n//   person u "U"\n\n//     system s "S"\n// }\nnext');
  assert.equal(out.slice(r.from, r.to), '//   person u "U"\n\n//     system s "S"\n// }\n');
  // without it, they go at the least indent of the lines chosen
  const two = tmToggleComment(text, from, text.indexOf('}'));
  assert.equal(apply(text, two), 'zone a "A" {\n  // person u "U"\n\n  //   system s "S"\n}\nnext');
  const back = tmToggleComment(out, r.from, r.to);
  assert.equal(apply(out, back), text);
});

test('comments: "//" with or without a space comes out; a mix of commented and not is commented', () => {
  assert.equal(apply('//a\n// b', tmToggleComment('//a\n// b', 0, 7)), 'a\nb');
  const mixed = '// a\nb';
  assert.equal(apply(mixed, tmToggleComment(mixed, 0, mixed.length)), '// // a\n// b');
  assert.equal(tmToggleComment('a\n\n  \nb', 2, 5), null, 'only blank lines: nothing to do');
});

test('comments in a note: only inside a threat block, by the key and by the command', () => {
  const note = 'Intro text\n\n```threat\nperson u "U"\nsystem s "S"\n```\n\nAfter\n';
  const inside = note.indexOf('system');
  assert.equal(tmInThreatBlock(note, inside, inside), true);
  assert.equal(tmInThreatBlock(note, 2, 2), false);
  assert.equal(tmInThreatBlock(note, 2, inside), false, 'a selection reaching outside is not');
  // the CodeMirror key: lets Obsidian have it outside a block, does the work inside
  const { bindings } = tmCommentKeymap();
  assert.equal(bindings[0].key, 'Mod-/');
  const view = (at) => ({ state: { doc: { toString: () => note }, selection: { main: { from: at, to: at } } }, dispatch(t) { this.done = t; } });
  const outside = view(2);
  assert.equal(bindings[0].run(outside), false);
  assert.equal(outside.done, undefined);
  const v = view(inside);
  assert.equal(bindings[0].run(v), true);
  assert.equal(apply(note, { start: v.done.changes.from, end: v.done.changes.to, insert: v.done.changes.insert }), note.replace('system s', '// system s'));
  // the command, on an Obsidian editor
  let value = note;
  const pos = (o) => ({ o });
  const editor = { getValue: () => value, getCursor: () => pos(inside), posToOffset: (p) => p.o, offsetToPos: pos, replaceRange(t, a, b) { value = value.slice(0, a.o) + t + value.slice(b.o); }, setSelection() {} };
  assert.equal(tmCommentInEditor(true, editor), true);
  tmCommentInEditor(false, editor);
  assert.equal(value, note.replace('system s', '// system s'));
  assert.equal(tmCommentInEditor(true, { ...editor, getCursor: () => pos(2) }), false, 'the command isn\'t offered outside a block');
});

test('comments in a note: Obsidian\'s own Toggle comment does ours inside a threat block, its own outside, and is put back', () => {
  const note = 'Intro text\n\n```threat\nperson u "U"\nsystem s "S"\n```\n\nAfter\n';
  const inside = note.indexOf('system');
  let value = note;
  const pos = (o) => ({ o });
  const editor = (at) => ({ getValue: () => value, getCursor: () => pos(at), posToOffset: (p) => p.o, offsetToPos: pos, replaceRange(t, a, b) { value = value.slice(0, a.o) + t + value.slice(b.o); }, setSelection() {} });
  const own = [];
  const original = function (checking, ed) { if (!checking) own.push(ed); return true; };
  const cmd = { id: 'editor:toggle-comments', editorCheckCallback: original };
  const undo = [];
  const plugin = { app: { commands: { commands: { 'editor:toggle-comments': cmd } } }, register: (f) => undo.push(f) };
  assert.equal(tmTakeToggleComment(plugin), true);
  cmd.editorCheckCallback(false, editor(inside));
  assert.equal(value, note.replace('system s', '// system s'), 'inside a block: "// "');
  assert.equal(own.length, 0, 'and not Obsidian\'s %%');
  value = note;
  cmd.editorCheckCallback(false, editor(2));
  assert.equal(value, note, 'outside: left to Obsidian');
  assert.equal(own.length, 1);
  undo.forEach((f) => f());
  assert.equal(cmd.editorCheckCallback, original, 'put back when the plugin is switched off');
  // an editorCallback command, and none at all
  const plain = [];
  const cmd2 = { editorCallback: (ed) => plain.push(ed) };
  tmTakeToggleComment({ app: { commands: { commands: { 'editor:toggle-comments': cmd2 } } }, register() {} });
  value = note;
  cmd2.editorCallback(editor(inside));
  assert.equal(value, note.replace('system s', '// system s'));
  assert.equal(plain.length, 0);
  assert.equal(tmTakeToggleComment({ app: {}, register() {} }), false);
});

test('links: a [[link]] names its note; in Obsidian it leads where Obsidian finds it, and opens, in a new tab with Ctrl', () => {
  assert.deepEqual(['[[2 Plugin]]', '[[2 Plugin|the plugin]]', '[[2 Plugin#Threats]]', ' [[A/B]] ', 'https://x', '2 Plugin', ''].map(tmLinkPath), ['2 Plugin', '2 Plugin', '2 Plugin', 'A/B', '', '', '']);
  const calls = [];
  const plugin = Object.create(ThreatModelPlugin.prototype);
  plugin.app = {
    metadataCache: { getFirstLinkpathDest: (path, from) => (path === '2 Plugin' ? { basename: '2 Plugin', path: `docs/${path}.md`, from } : null) },
    workspace: { openLinkText: (...a) => calls.push(['open', ...a]), trigger: (name, o) => calls.push([name, o.linktext, o.sourcePath]) },
  };
  assert.equal(plugin.linkTarget('[[Missing]]', 'docs/1 Context.md'), null);
  const to = plugin.linkTarget('[[2 Plugin]]', 'docs/1 Context.md');
  assert.equal(to.label, '2 Plugin');
  to.open(false);
  to.open(true);
  to.hover({}, {});
  assert.deepEqual(calls, [['open', '2 Plugin', 'docs/1 Context.md', false], ['open', '2 Plugin', 'docs/1 Context.md', true], ['hover-link', '2 Plugin', 'docs/1 Context.md']]);
  // a click on a box: its link's target, through the plugin
  const { model } = tmBuildModel('system a "A" { link = "[[2 Plugin]]" }\nsystem b "B"\na -> b "x"');
  const node = (id) => ({ closest: () => ({ getAttribute: () => id, matches: () => false }) });
  assert.equal(tmLinkedClicked(model, plugin, 'docs/1 Context.md', node('e1')).label, '2 Plugin');
  assert.equal(tmLinkedClicked(model, plugin, 'docs/1 Context.md', node('e2')), null, 'a box with no link');
  assert.equal(tmLinkedClicked(model, {}, '', node('e1')), null, 'a build that can\'t follow links');
});
