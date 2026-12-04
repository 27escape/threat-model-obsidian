// The three views and the report: what each draws from a model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { V, model, PORTAL } from './views-common.mjs';

const { tmCvss, tmBuildModel, tmStructure, tmSequence, tmDataflow, tmReport, tmMmText, tmFirstBlock, tmCoverageGaps } = V;

test('CVSS 3.1 base scores match the specification', () => {
  assert.equal(tmCvss('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H').score, 9.8);
  assert.equal(tmCvss('CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N').score, 6.1);
  assert.equal(tmCvss('CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N').score, 8.1);
  assert.equal(tmCvss('CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H').score, 7.8);
  assert.equal(tmCvss('CVSS:3.0/AV:N/AC:H/PR:N/UI:N/S:U/C:H/I:N/A:N/E:P').score, 5.9);
  assert.equal(tmCvss('CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N').score, 0);
  assert.match(tmCvss('CVSS:4.0/AV:N').error, /4\.0/);
  assert.match(tmCvss('AV:N/AC:L').error, /isn't a CVSS 3\.1 vector/);
  assert.match(tmCvss('CVSS:3.1/AV:X/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H').error, /AV:X/);
  assert.match(tmCvss('CVSS:3.1/AV:N/AC:L').error, /missing PR/);
});

test('Mermaid text: syntax characters become entity codes; <sub> survives in flowcharts only', () => {
  assert.equal(tmMmText('a "b" #c; <d>'), 'a #quot;b#quot; #35;c#59; #lt;d#gt;');
  assert.equal(tmMmText('IP<sub>user</sub>'), 'IP<sub>user</sub>');
  assert.equal(tmMmText('IP<sub>user</sub>', false), 'IPuser');
  assert.equal(tmMmText('one\ntwo'), 'one<br/>two');
});

test('Structure view: levels show more inside each box, and flows move to the nearest visible box', () => {
  const m = model(PORTAL);
  const ctx = tmStructure(m, 'context');
  assert.match(ctx, /^flowchart TB/);
  assert.doesNotMatch(ctx, /subgraph e/); // no system boxes at this level (zone boxes, z1 and so on, are)
  assert.match(ctx, /Software system/);
  assert.doesNotMatch(ctx, /Login form/);
  // user -> form becomes user -> app; app -> idp from api -> idp; flows inside app are left out
  const ids = new Map(m.elements.map((e, i) => [e.id, `e${i + 1}`]));
  assert.match(ctx, new RegExp(`${ids.get('user')} tmnones\\d+(?:f\\d+)+@-->\\|"Types#59; then #35;submits"\\| ${ids.get('app')}`));
  assert.match(ctx, new RegExp(`${ids.get('app')} tmnones\\d+(?:f\\d+)+@-->\\|"Check"\\| ${ids.get('idp')}`));
  assert.doesNotMatch(ctx, /POST/);

  const cont = tmStructure(m, 'container', { defaultIcons: false });
  assert.match(cont, new RegExp(`subgraph ${ids.get('app')} `));
  assert.match(cont, /Container: React/);
  assert.match(cont, /POST \[HTTPS\]/);
  assert.match(cont, /\[\("<b>DB<\/b><br\/>\[Database: Postgres\]<br\/>🅸 <b><u>T3<\/u><\/b>"\)\]/);
  assert.doesNotMatch(cont, /Login form/);

  assert.match(cont, /classDef tmPerson stroke-width:1px/);
  assert.doesNotMatch(cont, /fill:/);
  assert.match(tmStructure(m, 'container', { portable: true }), /classDef tmPerson fill:#08427b/);

  const comp = tmStructure(m, 'component');
  assert.match(comp, /Login form/);
  assert.match(comp, new RegExp(`subgraph ${ids.get('web')} `));
});

test('Structure view: zones drawn within each level, split across systems when the model says so, and switched off', () => {
  const m = model(`
zone net "Internet" { trust = "untrusted" }
zone dc "Data centre" {
  zone dmz "DMZ"
}
person user "User" { zone = net }
system shop "Shop" {
  zone = dc
  container web "Web" { zone = dmz }
  container api "API"
}
system crm "CRM" {
  container ui "UI" { zone = dmz }
}
user -> web "Visits"
web -> api "Calls"
api -> ui "Syncs"
`);
  const text = tmStructure(m, 'container', { overlay: false });
  const lines = text.split('\n').map((l) => l.trim());
  // the user in Internet, with the untrusted shield's room after its title; Shop in Data centre at the top level
  assert.ok(lines.includes('subgraph z1 ["Internet (untrusted)\u2003\u2003\u200b"]'), text);
  assert.ok(lines.includes('subgraph z2 ["Data centre"]'), text);
  // inside Shop (in Data centre), only Web is in another zone: DMZ, inside Data centre already, so no second Data centre box
  const shop = text.slice(text.indexOf('subgraph e2 '), text.indexOf('subgraph e5 '));
  assert.match(shop, /subgraph z3 \["DMZ"\]\n\s+e3\[/);
  assert.ok(!/subgraph z2/.test(shop), shop);
  // CRM has no zone: it is outside the zone boxes, and its UI is in DMZ inside Data centre, each drawn a second time
  const crm = text.slice(text.indexOf('subgraph e5 '));
  assert.match(crm, /subgraph z2r2 \["Data centre"\]\n\s+subgraph z3r2 \["DMZ"\]\n\s+e6\[/);
  for (const id of ['z1', 'z2', 'z3', 'z2r2', 'z3r2']) assert.ok(lines.includes(`class ${id} tmZone`), id);
  // every subgraph is closed
  assert.equal(lines.filter((l) => l.startsWith('subgraph')).length, lines.filter((l) => l === 'end').length);
  // switched off: no zone boxes, as before
  const off = tmStructure(m, 'container', { overlay: false, zones: false });
  assert.ok(!/subgraph z/.test(off) && !/tmZone/.test(off), off);
  // portable (saved reports): the zone's look is written in
  assert.match(tmStructure(m, 'context', { portable: true }), /classDef tmZone fill:none,stroke:#777,stroke-width:2px,stroke-dasharray:2 3/);
  // a model without zones gets nothing extra
  assert.ok(!/tmZone/.test(tmStructure(model('person a "A"\nsystem b "B"\na -> b'), 'context')));
});

test('Data flow view: zones as boxes, numbered flows with data and STRIDE, coloured by risk', () => {
  const m = model(PORTAL);
  const d = tmDataflow(m, { defaultIcons: false });
  assert.match(d, /subgraph z1 \["Internet \(untrusted\)"\]/);
  assert.match(d, /\(1\) Types#59; then #35;submits<br\/>Password #35;secret/);
  assert.match(d, /\(2\) POST<br\/>🆂 <b><i><u>T1 \(5×4\)<\/u><\/i><\/b>"/);
  // in Obsidian the colour comes from styles.css through the edge ID; copied diagrams carry it in linkStyle
  assert.match(d, /e\d+ tmcritical2@-->\|"\(2\) POST/);
  assert.doesNotMatch(d, /linkStyle|style z|fill:/);
  const p = tmDataflow(m, { portable: true });
  assert.match(p, /linkStyle 1 stroke:#982C35/);
  assert.doesNotMatch(p, /linkStyle 0 /);
  assert.doesNotMatch(p, /@-->/);
  assert.match(p, /classDef tmProc fill:#E2EAF9/);
  assert.match(d, /\(\("API"\)\)/);
  assert.match(d, /\[\("DB"\)\]/);
});

test('Sequence view: a scenario, zone boxes, dashed steps with no flow, threat notes', () => {
  const m = model(PORTAL);
  const s = tmSequence(m, 's');
  assert.match(s, /^sequenceDiagram\n/);
  assert.match(s, /box rgba\(128,128,128,0\.08\) Internet/);
  assert.match(s, /actor e\d+ as User/);
  assert.match(s, /participant e\d+ as DB \[store\]/);
  assert.match(s, /-->>e\d+: Missing/);
  assert.match(s, /Note over e\d+,e\d+: T1 🆂 <b><i><u>CRITICAL<\/u><\/i><\/b> 5×4<br\/>Stuffing/);
  assert.match(s, /Note over e\d+,e\d+: On DB:<br\/>T3 🅸 <b><u>High<\/u><\/b>/); // across the step, never over one participant
  assert.doesNotMatch(s, /Note over e\d+:/);
  assert.match(s, /rect rgba\(205,40,55,0\.36\)/);
  const every = tmSequence(m, '');
  assert.equal((every.match(/->>/g) || []).length, 4);
});

test('Sequence view: the risk word gets louder as the risk rises, and is plain once a threat is closed', () => {
  const m = model(`
    container a
    container b
    a -> b {
      threat L "l" #T #low
      threat M "m" #T #medium
      threat H "h" #T #high
      threat C "c" #T #critical
      threat X "x" #T #critical #mitigated
    }
  `);
  const s = tmSequence(m, '');
  assert.match(s, /L 🆃 <i>Low<\/i>/);
  assert.match(s, /M 🆃 <b>Medium<\/b>/);
  assert.match(s, /H 🆃 <b><u>High<\/u><\/b>/);
  assert.match(s, /C 🆃 <b><i><u>CRITICAL<\/u><\/i><\/b>/);
  assert.match(s, /X 🆃 Critical \(mitigated\)/);
});

test('Report: register order, crossings with sensitive data, STRIDE gaps', () => {
  const m = model(PORTAL);
  const r = tmReport(m, [{ line: 3, message: 'something' }]);
  assert.doesNotMatch(r, /^# /m);
  assert.match(r, /^## Summary/);
  assert.match(r, /- \*\*T1\*\* <span class="tm-chip tm-chip-S">S<\/span> Critical · 5 × 4 = 20 · Open — Stuffing \^t1\n    - Applies to: \(2\) Web → API\n/);
  assert.doesNotMatch(r, /\| 1 \| User/); // user and form are both on the internet: not a crossing
  assert.match(r, /\| 2 \| Web \(Internet\) \| API \(DMZ\) \| POST \| HTTPS \|/);
  assert.match(r, /## Warnings\n\n- Line 3: something/);
  // STRIDE letters in the report are coloured boxes, in the gaps table and its key too
  assert.match(r, /\| DB \| data store \| <span class="tm-chip tm-chip-T">T<\/span> <span class="tm-chip tm-chip-D">D<\/span> \|/);
  assert.match(r, /<span class="tm-chip tm-chip-S">S<\/span> spoofing, /);
  const gaps = tmCoverageGaps(m);
  const db = gaps.find((g) => g.what === 'DB');
  assert.deepEqual(db.missing, ['T', 'D']);
});

test('the first threat block in a note', () => {
  assert.equal(tmFirstBlock('# Note\n\n```threat\nperson p\n```\n'), 'person p\n');
  assert.equal(tmFirstBlock('```js\nx\n```'), null);
});

test('C4 levels: only the ones that show something different for the model', () => {
  const { tmLevels, tmLevelFor } = load(['tmLevels', 'tmLevelFor']);
  const flat = model('person p\nsystem s\np -> s');
  assert.deepEqual(tmLevels(flat), ['context']);
  assert.equal(tmLevelFor(flat, 'component'), 'context');
  const two = model('system s { container c  store d }');
  assert.deepEqual(tmLevels(two), ['context', 'container']);
  assert.equal(tmLevelFor(two, 'component'), 'container');
  assert.equal(tmLevelFor(two, 'context'), 'context');
  assert.deepEqual(tmLevels(model(PORTAL)), ['context', 'container', 'component']);
  // a model written inside zones only is flat too: zones aren't C4 levels
  assert.deepEqual(tmLevels(model('zone z { container a  container b }')), ['context']);
});

test('Structure overlay: STRIDE squares and risk on boxes and arrows, hidden threats shown on the box holding them', () => {
  const m = model(PORTAL);
  const ids = new Map(m.elements.map((e, i) => [e.id, `e${i + 1}`]));
  const ctx = tmStructure(m, 'context');
  // at Context the app box holds DB's threat (T3, high) and the web -> api flow's (T1, critical)
  assert.match(ctx, new RegExp(`${ids.get('app')}\\["<b>App<\\/b><br\\/>\\[Software system\\]<br\\/>🆂 🅸 <b><i><u>T1 \\(5×4\\)<\\/u><\\/i><\\/b> <b><u>T3<\\/u><\\/b>"\\]`));
  assert.match(ctx, new RegExp(`class ${ids.get('app')} tmRiskCritical`));
  const cont = tmStructure(m, 'container');
  assert.match(cont, new RegExp(`${ids.get('web')} tmcriticals\\d+(?:f\\d+)+@-->\\|"🛡️ POST \\[HTTPS\\]<br\\/>🆂 <b><i><u>T1 \\(5×4\\)<\\/u><\\/i><\\/b>"\\| ${ids.get('api')}`));
  assert.match(cont, new RegExp(`class ${ids.get('db')} tmRiskHigh`));
  // off: no squares, no risk classes, no edge IDs
  const off = tmStructure(m, 'container', { overlay: false });
  assert.doesNotMatch(off, /🆂|🅸|tmRisk|tm(?:critical|high|medium|low)/);
  // portable: risk written in, no edge IDs
  const p = tmStructure(m, 'container', { portable: true });
  assert.match(p, /classDef tmRiskCritical stroke:#982C35,stroke-width:3px/);
  assert.match(p, /linkStyle \d+ stroke:#982C35/);
  assert.doesNotMatch(p, /@-->/);
});

test('compact labels: short text, then the threat marks', () => {
  const m = model(PORTAL);
  assert.match(tmStructure(m, 'container', { compact: true }), /-->\|"🛡️ POST \[HTTPS\]<br\/>🆂 <b><i><u>T1 \(5×4\)<\/u><\/i><\/b>"\|/);
  assert.doesNotMatch(tmStructure(m, 'container', { compact: true }), /<i>[A-Z][a-z]/); // no descriptions
  const d = tmDataflow(m, { compact: true });
  assert.match(d, /\|"\(2\) 🛡️<br\/>🆂 <b><i><u>T1 \(5×4\)<\/u><\/i><\/b>"\|/);
  assert.match(d, /\|"\(1\)"\|/);
  assert.doesNotMatch(d, /Password/);
  const s = tmSequence(m, 's', { compact: true });
  assert.match(s, /Note over e\d+,e\d+: T1 🆂 <b><i><u>CRITICAL<\/u><\/i><\/b> 5×4\n/);
  assert.doesNotMatch(s, /Stuffing|Password/);
});

test('the threats each view lists in its table', () => {
  const { tmViewThreats } = load(['tmViewThreats']);
  const m = model(`
    zone z "Z" { threat Z1 "On the zone" #D }
    person p
    container a { zone = z  threat A1 "On a" #T #high }
    container b
    p -> a "One" { threat F1 "On flow 1" #S #critical }
    a -> b "Two" { threat F2 "On flow 2" #I #low }
    threat M1 "Whole model" #R #medium
    scenario s "S" { p -> a }
  `);
  const ids = (view, opts) => tmViewThreats(m, view, opts).map((t) => t.id);
  assert.deepEqual(ids('dataflow'), ['F1', 'A1', 'M1', 'F2', 'Z1']);
  assert.deepEqual(ids('structure'), ['F1', 'A1', 'M1', 'F2', 'Z1']); // zones are drawn on the Structure view too
  // one scenario on the Structure and Data flow views: what its flows touch, their zones, and the whole model's
  assert.deepEqual(ids('dataflow', { scenario: 's' }), ['F1', 'A1', 'M1', 'Z1']);
  assert.deepEqual(ids('structure', { scenario: 's' }), ['F1', 'A1', 'M1', 'Z1']);
  assert.deepEqual(ids('sequence', { scenario: 's' }), ['F1', 'A1', 'M1']); // only what the scenario touches
  assert.deepEqual(ids('sequence', { scenario: '' }), ['F1', 'A1', 'M1', 'F2']);
});

test('register order: open first, then by risk, then by rating; a threat without one goes last in its risk', () => {
  const { tmSortThreats } = load(['tmSortThreats']);
  const m = model(`
    threat A "a" #S { likelihood = 1  impact = 3 }
    threat B "b" #S #medium
    threat C "c" #S { likelihood = 2  impact = 4 }
    threat D "d" #S #critical #mitigated
    threat E "e" #S { cvss = "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N" }
    threat F "f" #S { likelihood = 3  impact = 3 }
  `);
  // E: CVSS 9.1, critical; F: 9 and C: 8 are medium, F first; B: a medium tag, no rating; A: 3, low
  assert.deepEqual(tmSortThreats(m.threats).map((t) => t.id), ['E', 'F', 'C', 'B', 'A', 'D']);
});
