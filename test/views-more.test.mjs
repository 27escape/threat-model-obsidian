// The settings page, the starter model, and one scenario on every view.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { V, model, PORTAL } from './views-common.mjs';

const { tmCvss, tmBuildModel, tmStructure, tmSequence, tmDataflow, tmReport, tmMmText, tmFirstBlock, tmCoverageGaps } = V;

test('the settings page shows every setting (a bracket out of place once hid all after "Show warnings")', () => {
  const { TmSettingTab, TM_DEFAULTS, Setting } = load(['TmSettingTab', 'TM_DEFAULTS', 'Setting']);
  const names = (settings) => {
    Setting.made.length = 0;
    const tab = Object.assign(Object.create(TmSettingTab.prototype), {
      containerEl: { empty() {} },
      plugin: { settings: { ...TM_DEFAULTS, ...settings }, saveSettings: async () => {} },
    });
    tab.display();
    return Setting.made.map((x) => x.name);
  };
  const always = ['First view', 'First C4 level', 'Show warnings', 'Default icons', 'Reports', 'Save reports', 'Include the diagrams'];
  assert.deepEqual(names({ reportLocation: 'reports' }), always);
  assert.deepEqual(names({ reportLocation: 'folder' }), [...always.slice(0, 6), 'Report folder', 'Include the diagrams']);
});

test('the example a new model starts from (the Insert command, and New in the web app) has no errors, warnings or findings', () => {
  const { tmBuildModel, TM_STARTER } = load(['tmBuildModel', 'TM_STARTER']);
  const { model, errors, warnings } = tmBuildModel(TM_STARTER);
  assert.deepEqual([...errors, ...warnings], []);
  assert.deepEqual(model.findings, []);
});

test('one scenario on the Structure and Data flow views: only its flows, the elements at their ends (and around them), their zones', () => {
  const { tmScenarioModel, tmDataflow, tmStructure, tmMmIds } = load(['tmScenarioModel', 'tmDataflow', 'tmStructure', 'tmMmIds']);
  const m = model(`
    zone net "Internet"
    zone dc "Data centre"
    person user "User" { zone = net }
    system shop "Shop" {
      zone = dc
      container web "Web"
      container api "API"
      store db "DB"
    }
    external bank "Bank"
    user -> web "Visits"
    web -> api "Calls"
    api -> db "Saves" { threat T1 "Leak" #I }
    api -> bank "Pays"
    scenario browse "Browsing" { user -> web  web -> api }
    scenario pay "Paying" { api -> bank }
  `);
  const s = tmScenarioModel(m, 'browse');
  assert.deepEqual(s.flows.map((f) => f.n), [1, 2]);
  assert.deepEqual(s.elements.map((e) => e.id), ['user', 'shop', 'web', 'api']); // the system around them too
  assert.deepEqual(s.elements.find((e) => e.id === 'shop').children, ['web', 'api']);
  assert.deepEqual(s.zones.map((z) => z.id), ['net', 'dc']);
  assert.deepEqual(s.threats, []);
  // the diagrams keep the whole model's IDs (e2 is still the shop, z2 the data centre), so clicks still find things
  assert.deepEqual(tmMmIds(s), tmMmIds(m));
  const df = tmDataflow(s);
  assert.doesNotMatch(df, /DB|Bank|Saves|Pays/);
  assert.match(df, /e3 tmnone2@-->\|"\(2\) Calls"\| e4/);
  const pay = tmDataflow(tmScenarioModel(m, 'pay'));
  assert.doesNotMatch(pay, /subgraph z1/, 'the internet zone has nothing in it here');
  assert.match(pay, /\(4\) Pays/);
  assert.match(tmStructure(tmScenarioModel(m, 'browse'), 'container'), /subgraph e2 /);
  // no scenario, or one that isn't there: the whole model
  assert.deepEqual(tmScenarioModel(m, ''), m);
  assert.deepEqual(tmScenarioModel(m, 'nope'), m);
});
