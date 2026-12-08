// The web app's small Markdown reader (src/web/markdown.js), which shows the report and the help in the page. It is a
// security boundary (the report carries the model's text): it must make elements, never HTML from the text; link
// only to web addresses and places in the page; and let through no HTML but the report's own chips.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { FakeEl } from './fake-dom.mjs';

const { twMarkdownInto, twInline } = load(['twMarkdownInto', 'twInline'], ['src/web/markdown.js']);
const inline = (text) => {
  const el = new FakeEl('p');
  twInline(el, text);
  return el;
};

test('HTML in the text stays text: no element is made from it', () => {
  const el = inline('Bad <img src=https://example.com/p.png> <script>alert(1)</script> <b>x</b>');
  assert.deepEqual(el.all('img').concat(el.all('script'), el.all('b')), []);
  assert.equal(el.textContent, 'Bad <img src=https://example.com/p.png> <script>alert(1)</script> <b>x</b>');
});

test('only the report\'s own chips get through, as spans with their tm- class', () => {
  const el = inline('<span class="tm-chip tm-chip-I">I</span> and <span class="evil" onclick="x">no</span>');
  const spans = el.all('span');
  assert.equal(spans.length, 1);
  assert.deepEqual([...spans[0].classes], ['tm-chip', 'tm-chip-I']);
  assert.match(el.textContent, /<span class="evil" onclick="x">no<\/span>/);
});

test('links: web addresses open in a new tab, places in the page stay, anything else is just its text', () => {
  const el = inline('[a](https://example.com/x) [b](#threat-register) [c](javascript:alert) [d](docs/language.md) [e](data:text/html,x)');
  const links = el.all('a').map((a) => [a.textContent, a.attrs.href, a.attrs.target || '']);
  assert.deepEqual(links, [
    ['a', 'https://example.com/x', '_blank'],
    ['b', '#threat-register', ''],
  ]);
  for (const a of el.all('a')) if (a.attrs.target) assert.equal(a.attrs.rel, 'noopener');
  assert.match(el.textContent, /c d e/);
});

test('entities, including the report\'s "![" made safe, show as their characters; an image is never made', () => {
  const el = inline('a &lt;b&gt; &amp; !&#91;x](https://example.com/q.png) ![y](https://example.com/r.png)');
  assert.equal(el.all('img').length, 0);
  assert.match(el.textContent, /^a <b> & !\[x\]/);
});

test('links to a block in a saved report become links to the place in the page', () => {
  const el = inline('see [[#^t01|T01]]');
  assert.deepEqual(el.all('a').map((a) => [a.textContent, a.attrs.href]), [['T01', '#t01']]);
});

test('a whole report: headings, lists, tables and code, with the model\'s text as text', () => {
  const el = new FakeEl('div');
  twMarkdownInto(el, '---\nmodel: x\n---\n# Title <i>\n\n- one\n- two <img src=x>\n\n| A | B |\n| --- | --- |\n| <b>1</b> | 2 |\n\n```\n<script>\n```\n');
  assert.equal(el.all('h2').length, 1);
  assert.equal(el.all('li').length, 2);
  assert.equal(el.all('td').length, 2);
  assert.deepEqual(el.all('img').concat(el.all('script'), el.all('i'), el.all('b')), []);
  assert.doesNotMatch(el.textContent, /model: x/); // the properties aren't shown
});

test('notes: with opts.notes, a link to a note beside this one becomes a data-note link; nothing else changes', () => {
  const el = new FakeEl('p');
  twInline(el, '[one](1%20Context.md) [two](2%20Web%20app.threat) [up](../x.md) [sub](docs/y.md) [js](javascript:x.md) [w](https://e.com/z.md)', { notes: true });
  const notes = el.all('a').filter((a) => a.attrs['data-note']).map((a) => [a.textContent, a.attrs['data-note'], a.attrs.href]);
  assert.deepEqual(notes, [
    ['one', '1 Context', '#'],
    ['two', '2 Web app', '#'],
  ]);
  assert.deepEqual(el.all('a').map((a) => a.attrs.href), ['#', '#', 'https://e.com/z.md']);
  assert.equal(inline('[one](1%20Context.md)').all('a').length, 0, 'without opts.notes it stays text, as before');
});

test('notes: Obsidian links, [[1 Context]], [[2 Plugin|the plugin]] and [[3 X\\|x]] in a table, lead to their notes too', () => {
  const el = new FakeEl('p');
  twInline(el, 'See [[1 Context]], [[2 Plugin|the plugin]], [[3 Writing\\|writing]], [[4 Release#Threats]], [[docs/x]] and [[#^t01|T01]].', { notes: true });
  const notes = el.all('a').filter((a) => a.attrs['data-note']).map((a) => [a.textContent, a.attrs['data-note']]);
  assert.deepEqual(notes, [
    ['1 Context', '1 Context'],
    ['the plugin', '2 Plugin'],
    ['writing', '3 Writing'],
    ['4 Release', '4 Release'],
  ]);
  assert.match(el.textContent, /docs\/x and T01\.$/, 'a path is left as text; a block reference stays a reference');
  const plain = inline('[[1 Context|the context]]');
  assert.equal(plain.all('a').length, 0, 'without opts.notes: its text');
  assert.equal(plain.textContent, 'the context');
});
