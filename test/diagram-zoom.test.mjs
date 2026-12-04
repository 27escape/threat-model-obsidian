// The zoom buttons over a diagram (diagram-zoom.js): stepping in and out from what is shown, within limits, and Fit,
// which fits the whole diagram in the width it has and the height of the pane it is in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { TmBlock } = load(['TmBlock']);
const Z = TmBlock.prototype;

/** A drawn diagram: its own size (width, height), the width it is shown at, and the box around it. */
const diagram = (own, shown) => {
  const box = { classes: new Set(), style: { w: null, setProperty: (k, v) => (box.style.w = v), removeProperty: () => (box.style.w = null) }, addClass: (c) => box.classes.add(c), removeClass: (c) => box.classes.delete(c) };
  const attrs = { width: String(own.w), height: String(own.h) };
  const svg = { parentElement: box, getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => (attrs[k] = v), getBoundingClientRect: () => ({ width: shown }) };
  return { svg, box };
};
const blockWith = (svg, o = {}) => {
  const chosen = [];
  return {
    chosen,
    state: { zoom: null, ...o.state },
    body: { querySelector: () => svg, clientWidth: o.width || 800, closest: () => (o.pane ? { clientHeight: o.pane } : null) },
    zoomLabel: { text: '', name: '', setText(t) { this.text = t; }, setAttr(k, v) { if (k === 'aria-label') this.name = v; } },
    choose: (c) => chosen.push(c),
    zoomNow: Z.zoomNow,
  };
};

test('zoom in and out step from what is shown now, kept between 10% and 400%', () => {
  const { svg } = diagram({ w: 500, h: 400 }, 250); // shown at half its own size
  const b = blockWith(svg);
  Z.zoomBy.call(b, 1.25);
  assert.deepEqual({ ...b.chosen.pop() }, { zoom: 0.63 });
  const big = blockWith(diagram({ w: 100, h: 100 }, 380).svg);
  Z.zoomBy.call(big, 1.25);
  assert.deepEqual({ ...big.chosen.pop() }, { zoom: 4 });
  const tiny = blockWith(diagram({ w: 1000, h: 100 }, 110).svg);
  Z.zoomBy.call(tiny, 0.8);
  assert.deepEqual({ ...tiny.chosen.pop() }, { zoom: 0.1 });
});

test('Fit: the whole diagram in the width it has and the height of its pane, less room for the bar', () => {
  const { svg, box } = diagram({ w: 1000, h: 2000 }, 500);
  // 800 wide (0.8 of its width), the pane 1100 high, so 1000 for the diagram (0.5 of its height): 0.5 wins
  Z.applyZoom.call(blockWith(svg, { state: { zoom: 'fit' }, width: 800, pane: 1100 }), svg);
  assert.equal(box.style.w, '500px');
  assert.ok(box.classes.has('tm-zoomed'));
  const wide = diagram({ w: 2000, h: 500 }, 800);
  Z.applyZoom.call(blockWith(wide.svg, { state: { zoom: 'fit' }, width: 800, pane: 1100 }), wide.svg);
  assert.equal(wide.box.style.w, '800px'); // the width decides
});

test('a chosen zoom sizes the box; none puts the diagram back as drawn; the label says the zoom', () => {
  const { svg, box } = diagram({ w: 600, h: 300 }, 900);
  const b = blockWith(svg, { state: { zoom: 1.5 } });
  Z.applyZoom.call(b, svg);
  assert.equal(box.style.w, '900px');
  assert.equal(b.zoomLabel.text, '150%');
  assert.match(b.zoomLabel.name, /^150%: /); // its spoken name starts with what it shows
  b.state.zoom = null;
  Z.applyZoom.call(b, svg);
  assert.equal(box.style.w, null);
  assert.ok(!box.classes.has('tm-zoomed'));
});
