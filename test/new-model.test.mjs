import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { twNewModel, tmBuildModel } = load(['twNewModel', 'tmBuildModel'], ['src/web/new-model.js']);

test('a new model in the web app is a person using a computer, not a copy of an example', () => {
  const text = twNewModel('My "first" model');
  assert.match(text, /^title = "My ”first” model"$/m);
  const { model, errors, warnings } = tmBuildModel(text);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  assert.equal(model.elements.length ?? Object.keys(model.elements).length, 2);
  assert.equal(model.flows.length, 1);
  assert.doesNotMatch(text, /sign-in|Our app/);
});

test("the new model's commented-out lines build without problems once uncommented", () => {
  const text = twNewModel('Try').replace(/^\/\/ ?(?!.*(remove the|Help has|A person using))/gm, '');
  const { model, errors, warnings } = tmBuildModel(text);
  assert.deepEqual(errors, []);
  assert.deepEqual(warnings, []);
  assert.equal(model.flows.length, 2);
  assert.equal(model.scenarios.length, 1);
});
