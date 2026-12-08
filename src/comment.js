// Ctrl+/ (Cmd+/ on a Mac) comments lines out with "// ", or back in when every line already is, as most code editors
// do: the caret's line, or every line a selection touches (a selection ending at a line's start leaves that line out),
// with "// " at the least indent among them, so a block stays lined up; blank lines are left alone. In the web app's
// text and the .threat file view (textareas: tmCommentKey), and in a note inside a ```threat block only (a
// CodeMirror key, tmCommentKeymap, ahead of Obsidian's own Ctrl+/, which comments with %% for the whole note; outside a
// threat block it lets that run), and as the command "Toggle comment in a threat model" (tmCommentInEditor).

/**
 * The change that toggles comments on the lines from..to of text touch: { start, end, insert, from, to } (replace
 * text[start, end) with insert, then select from..to), or null when they are all blank.
 */
function tmToggleComment(text, from, to) {
  const start = text.lastIndexOf('\n', from - 1) + 1;
  const last = to > from && text[to - 1] === '\n' ? to - 1 : to;
  let end = text.indexOf('\n', last);
  if (end < 0) end = text.length;
  const lines = text.slice(start, end).split('\n');
  const full = lines.filter((l) => l.trim());
  if (!full.length) return null;
  const off = full.every((l) => /^\s*\/\//.test(l));
  const indent = Math.min(...full.map((l) => /^\s*/.exec(l)[0].length));
  // each line's change: at pos, `gone` characters taken out and `added` put in
  const edits = lines.map((l) => {
    if (!l.trim()) return { line: l, pos: 0, gone: 0, added: 0 };
    if (!off) return { line: `${l.slice(0, indent)}// ${l.slice(indent)}`, pos: indent, gone: 0, added: 3 };
    const m = /^(\s*)\/\/ ?/.exec(l);
    return { line: l.slice(0, m[1].length) + l.slice(m[0].length), pos: m[1].length, gone: m[0].length - m[1].length, added: 0 };
  });
  const insert = edits.map((e) => e.line).join('\n');
  // where a place in the old text is in the new: moved with the text around it on its line
  const moved = (at) => {
    if (at > end) return at + insert.length - (end - start); // past the lines (a selection ending at the next line's start)
    const i = text.slice(start, at).split('\n').length - 1;
    const col = at - (text.lastIndexOf('\n', at - 1) + 1);
    const e = edits[i];
    const before = edits.slice(0, i).reduce((n, x) => n + x.line.length + 1, start);
    const c = col <= e.pos ? col : col >= e.pos + e.gone ? col - e.gone + e.added : e.pos;
    return before + c;
  };
  return { start, end, insert, from: moved(from), to: from === to ? moved(from) : moved(to) };
}

/** Ctrl+/ (Cmd+/) pressed? */
const tmIsCommentKey = (e) => (e.ctrlKey || e.metaKey) && !e.altKey && (e.key === '/' || e.code === 'Slash');

/**
 * A key pressed in a model's textarea: Ctrl+/ toggles comments, as typing would change the text (so its undo and the
 * page's history both see it). Returns whether it did.
 */
function tmCommentKey(ta, e) {
  if (!tmIsCommentKey(e)) return false;
  e.preventDefault();
  const r = tmToggleComment(ta.value, ta.selectionStart, ta.selectionEnd);
  if (!r) return true;
  ta.focus();
  ta.setSelectionRange(r.start, r.end);
  // insertText keeps the browser's own undo, and fires beforeinput and input as typing does
  if (!document.execCommand('insertText', false, r.insert)) {
    ta.setRangeText(r.insert, r.start, r.end);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  ta.setSelectionRange(r.from, r.to);
  return true;
}

/** The ```threat block a stretch of a note's text is inside: true when from..to are both in one. */
const tmInThreatBlock = (text, from, to) => tmThreatFences(text).some((f) => from >= f.from && to <= f.to);

/** For notes: Mod-/ inside a threat block toggles "// " comments; elsewhere it leaves the key to Obsidian. */
function tmCommentKeymap() {
  return Prec.highest(
    keymap.of([
      {
        key: 'Mod-/',
        run: (view) => {
          const text = view.state.doc.toString();
          const sel = view.state.selection.main;
          if (!tmInThreatBlock(text, sel.from, sel.to)) return false;
          const r = tmToggleComment(text, sel.from, sel.to);
          if (r) view.dispatch({ changes: { from: r.start, to: r.end, insert: r.insert }, selection: { anchor: r.from, head: r.to } });
          return true;
        },
      },
    ])
  );
}

/** The command's work on an Obsidian editor: whether it can (checking), or toggling comments in its threat block. */
function tmCommentInEditor(checking, editor) {
  const text = editor.getValue();
  const from = editor.posToOffset(editor.getCursor('from'));
  const to = editor.posToOffset(editor.getCursor('to'));
  if (!tmInThreatBlock(text, from, to)) return false;
  if (checking) return true;
  const r = tmToggleComment(text, from, to);
  if (!r) return true;
  editor.replaceRange(r.insert, editor.offsetToPos(r.start), editor.offsetToPos(r.end));
  editor.setSelection(editor.offsetToPos(r.from), editor.offsetToPos(r.to));
  return true;
}

/**
 * Obsidian's own Toggle comment (Ctrl+/ unless the user changed it) wraps the word in %%; its hotkey runs before an
 * editor keymap does. Inside a threat block, it toggles "// " comments instead; anywhere else it is left as it was,
 * and whatever key the user gave it works. Put back when the plugin is switched off.
 */
function tmTakeToggleComment(plugin) {
  const cmd = plugin.app.commands && plugin.app.commands.commands && plugin.app.commands.commands['editor:toggle-comments'];
  if (!cmd) return false;
  let on = true;
  const key = typeof cmd.editorCheckCallback === 'function' ? 'editorCheckCallback' : typeof cmd.editorCallback === 'function' ? 'editorCallback' : null;
  if (!key) return false;
  const was = cmd[key];
  const ours =
    key === 'editorCheckCallback'
      ? function (checking, editor, ctx) {
          if (on && editor && tmCommentInEditor(checking, editor)) return true;
          return was.call(this, checking, editor, ctx);
        }
      : function (editor, ctx) {
          if (on && editor && tmCommentInEditor(false, editor)) return;
          return was.call(this, editor, ctx);
        };
  cmd[key] = ours;
  plugin.register(() => {
    on = false; // if another plugin wrapped it since, ours stays in its chain but only passes through
    if (cmd[key] === ours) cmd[key] = was;
  });
  return true;
}
