import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { tmNameFor } = load(['tmNameFor']);

test("a button's spoken name starts with the words it shows (WCAG label in name), the tip after them", () => {
  assert.equal(tmNameFor('Code', 'Show the model’s text, to edit it'), 'Code: show the model’s text, to edit it');
  assert.equal(tmNameFor('', 'Zoom in'), 'Zoom in'); // an icon alone: the tip is the name
  assert.equal(tmNameFor('Help', 'Help and the language reference'), 'Help and the language reference'); // already starts with it
  assert.equal(tmNameFor('S', 'Spoofing'), 'S: spoofing');
  assert.equal(tmNameFor('Save', ''), 'Save');
});
