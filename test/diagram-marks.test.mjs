// What the diagrams carry beyond boxes and arrows: threat IDs and their ratings and colours, report links back to the register, and icons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';
import { V, model, PORTAL } from './views-common.mjs';

const { tmCvss, tmBuildModel, tmStructure, tmSequence, tmDataflow, tmReport, tmMmText, tmFirstBlock, tmCoverageGaps } = V;

test('report links: every threat gets a block ID it can be linked to, even without an ID of its own', () => {
  const { tmThreatAnchors } = load(['tmThreatAnchors']);
  const m = model('threat SHOP-01 "a" #S\nthreat "No ID" #T\nthreat Shop_01 "b" #I');
  // deepEqual can't compare a Map across the sandbox, so read its values
  assert.deepEqual([...tmThreatAnchors(m.threats).values()], ['shop-01', 'threat-2', 'shop-01-x']);
});

test('threat IDs on the diagram: most serious first, formatted by risk, the rest counted', () => {
  const { tmThreatIdsText, tmThreatMarks } = load(['tmThreatIdsText', 'tmThreatMarks']);
  const m = model(`
    container a {
      threat L1 "Low one" #S #low
      threat C1 "Critical one" #T #critical
      threat M1 "Medium one" #R #medium
      threat H1 "High but mitigated" #I #high { status = mitigated }
      threat H2 "High one" #D #high
      threat "No ID" #E #low
    }
  `);
  const a = m.elements[0];
  assert.equal(tmThreatIdsText(a.threats), '<b><i><u>C1</u></i></b> <b><u>H2</u></b> <b>M1</b> <i>L1</i> +2');
  assert.equal(tmThreatIdsText(a.threats, 10), '<b><i><u>C1</u></i></b> <b><u>H2</u></b> <b>M1</b> <i>L1</i> <i>?</i> H1');
  assert.match(tmThreatMarks(a.threats), /^🆂 🆃 🆁 🅸 🅳 🅴 <b><i><u>C1/);
  assert.equal(tmThreatMarks([]), '');
});

test('threat ID colours: by risk while open, muted once closed, none without an ID', () => {
  const { tmThreatIdInfo } = load(['tmThreatIdInfo']);
  const m = model(`
    container a {
      threat T1 "One" #S #high
      threat T2 "Two" #T #low { status = accepted }
      threat "Three" #R #medium
    }
  `);
  assert.deepEqual(
    [...tmThreatIdInfo(m.threats)],
    [
      ['T1', { cls: 'tm-tid-high', tip: 'T1 [S] High — One' }],
      ['T2', { cls: 'tm-tid-closed', tip: 'T2 [T] Low (accepted) — Two' }],
    ]
  );
});

test('a saved report threat register is read back, so the IDs on its diagrams link to it', () => {
  const { tmRegisterIndex } = load(['tmRegisterIndex']);
  const m = model(`
    container a {
      threat T-1 "One — with a dash" #S #high
      threat T2 "Two" #T #low { status = accepted }
      threat "No ID" #R #medium
    }
    threat SHOP_3 "Whole model" #I #critical
  `);
  const ids = tmRegisterIndex(tmReport(m, []));
  assert.deepEqual(Object.fromEntries(ids), {
    SHOP_3: { cls: 'tm-tid-critical', anchor: 'shop-3' },
    'T-1': { cls: 'tm-tid-high', anchor: 't-1' },
    T2: { cls: 'tm-tid-closed', anchor: 't2' },
  });
  assert.equal(tmRegisterIndex('# A note\n\n- **T1** just a list').size, 0);
});

test('icons: a Lucide name, with optional colours, carried to the diagram as class names', () => {
  const { tmBuildModel, tmIconClassColour } = load(['tmBuildModel', 'tmIconClassColour']);
  const { model: m, errors, warnings } = tmBuildModel(`
    person visitor "Visitor" { zone = net, icon = "user" }
    zone net "Internet"
    container api "API" { icon = "lucide:server"  icon_colour = "#FFD166"  icon_background = "navy" }
    store db "DB" { icon = "database"  icon_color = "white" }
    external idp "IdP" { icon = "fa:fa-key" }
    container web "Web" { icon = "Not an icon!" }
    container plain "Plain" { icon_background = "red" }
    container off "Off" { icon = "none" }
    container bad "Bad colour" { icon = "user"  icon_colour = "url(x)" }
    visitor -> api "Calls"
    api -> db "Reads"
  `);
  assert.deepEqual(errors, []);
  const icon = (id) => m.elements.find((e) => e.id === id).icon;
  assert.deepEqual(icon('visitor'), { name: 'user', fg: null, bg: null });
  assert.deepEqual(icon('api'), { name: 'server', fg: '#ffd166', bg: 'navy' });
  assert.deepEqual(icon('db'), { name: 'database', fg: 'white', bg: null });
  assert.equal(icon('idp'), null);
  assert.equal(icon('web'), null);
  assert.equal(icon('off'), null);
  assert.deepEqual(icon('bad'), { name: 'user', fg: null, bg: null });
  const said = warnings.map((w) => w.message).join('\n');
  assert.match(said, /Font Awesome icons aren't available in Obsidian; use a Lucide icon name, such as "key"/);
  assert.match(said, /icon = "not an icon!" isn't an icon name/);
  assert.match(said, /plain has an icon colour but no icon/);
  assert.match(said, /icon_colour = "url\(x\)" isn't a colour/);
  assert.equal(m.elements.find((e) => e.id === 'visitor').extra.icon, undefined); // not listed as an extra attribute

  const s = tmStructure(m, 'container');
  assert.match(s, /\(" <br\/><b>Visitor<\/b><br\/>\[Person\]"\)/);
  assert.match(s, /class e\d+ tmIcon_server\n\s+class e\d+ tmIconFg_xffd166\n\s+class e\d+ tmIconBg_navy/);
  assert.doesNotMatch(s, /tmIcon_key/);
  assert.match(s, /classDef tmIcon_server opacity:1/);
  const d = tmDataflow(m);
  assert.match(d, /\[\(" <br\/>DB"\)\]/);
  assert.match(d, /class e\d+ tmIcon_database/);
  assert.match(d, /classDef tmIcon_database opacity:1/);
  assert.equal(tmIconClassColour('xffd166'), '#ffd166');
  assert.equal(tmIconClassColour('xabc'), '#abc');
  assert.equal(tmIconClassColour('white'), 'white');
  assert.equal(tmIconClassColour('x1'), null);
});

test('threat IDs on the diagram carry the rating: likelihood × impact, or a CVSS score; nothing for a tag', () => {
  const { tmThreatIdsText } = load(['tmThreatIdsText']);
  const m = model(`
    container a {
      threat G1 "Rated" #S { likelihood = 4  impact = 3 }
      threat V1 "From a vector" #T { cvss = "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H" }
      threat N1 "A tag" #R #low
    }
  `);
  assert.equal(tmThreatIdsText(m.elements[0].threats), '<b><i><u>V1 (9.8)</u></i></b> <b><u>G1 (4×3)</u></b> <i>N1</i>');
});

test('default icons: a person, external, store or queue without an icon gets its kind\'s; icon = "none" or the setting leaves it off', () => {
  const { model: m, errors, warnings } = tmBuildModel(`
    person user "User" { icon_colour = "teal" }
    person bot "Bot" { icon = "none" }
    person admin "Admin" { icon = "shield" }
    store db "DB"
    queue q "Jobs"
    container api "API"
    external idp "IdP"
  `);
  assert.deepEqual(errors, []);
  const icon = (id) => m.elements.find((e) => e.id === id).icon;
  assert.deepEqual(icon('user'), { name: 'user', fg: 'teal', bg: null, isDefault: true });
  assert.equal(icon('bot'), null);
  assert.deepEqual(icon('admin'), { name: 'shield', fg: null, bg: null });
  assert.equal(icon('db').name, 'database');
  assert.equal(icon('q').name, 'list-ordered');
  assert.equal(icon('api'), null);
  assert.equal(icon('idp').name, 'building-2');
  assert.deepEqual(warnings, []);

  const on = tmStructure(m, 'container');
  assert.match(on, /class e\d+ tmIcon_list_ordered/);
  assert.match(on, /class e\d+ tmIcon_shield/);
  const off = tmStructure(m, 'container', { defaultIcons: false });
  assert.doesNotMatch(off, /tmIcon_user|tmIcon_database|tmIcon_list_ordered/);
  assert.match(off, /class e\d+ tmIcon_shield/); // an icon the model names is always drawn
  assert.doesNotMatch(tmDataflow(m, { defaultIcons: false }), /tmIcon_database/);
  assert.match(tmDataflow(m), /tmIcon_database/);
});

test('default icons from the technology, the untrusted-zone shield and the padlock on sensitive data', () => {
  const { tmTechIcon } = load(['tmTechIcon']);
  assert.equal(tmTechIcon('React, TypeScript'), 'globe');
  assert.equal(tmTechIcon('React Native'), 'smartphone');
  assert.equal(tmTechIcon('Node.js'), 'server');
  assert.equal(tmTechIcon('ASP.NET Core'), 'server');
  assert.equal(tmTechIcon('PostgreSQL 15'), 'database');
  assert.equal(tmTechIcon('Amazon SQS'), 'list-ordered');
  assert.equal(tmTechIcon('Azure Blob Storage'), 'archive');
  assert.equal(tmTechIcon('SMTP relay'), 'mail');
  assert.equal(tmTechIcon('Entra ID'), 'key-round');
  assert.equal(tmTechIcon('JavaScript'), 'globe'); // not "java"
  assert.equal(tmTechIcon('Google Cloud'), null); // not "go"
  assert.equal(tmTechIcon(''), null);

  const { model: m, errors } = tmBuildModel(`
    zone net "Internet" { trust = "untrusted" }
    zone dc "Data centre" { trust = "trusted" }
    person user "User" { zone = net  technology = "Web browser" }
    container web "Web" { zone = dc  technology = "React" }
    container odd "Odd" { zone = dc  technology = "COBOL" }
    store files "Files" { zone = dc  technology = "S3" }
    external idp "IdP" { technology = "Auth0" }
    user -> web "Signs in" { data = ["Password #secret", "Name"] }
    web -> files "Saves"
  `);
  assert.deepEqual(errors, []);
  const icon = (id) => m.elements.find((e) => e.id === id).icon;
  assert.equal(icon('user').name, 'user'); // a person is always "user"
  assert.equal(icon('web').name, 'globe');
  assert.equal(icon('odd'), null);
  assert.equal(icon('files').name, 'archive');
  assert.equal(icon('idp').name, 'key-round');

  const d = tmDataflow(m);
  assert.match(d, /classDef tmIcon_shield_alert opacity:1/);
  assert.equal((d.match(/class z\d+ tmIcon_shield_alert/g) || []).length, 1);
  assert.match(d, /\u{1F512} Password #35;secret, Name/u);
  const off = tmDataflow(m, { defaultIcons: false });
  assert.doesNotMatch(off, /shield_alert|\u{1F512}|tmIcon_/u);
});

test('a .threat file\'s tab has the plugin\'s icon, not the untrusted-zone shield', () => {
  const { TmFileView, TM_UNTRUSTED_ICON } = load(['TmFileView', 'TM_UNTRUSTED_ICON']);
  assert.equal(TmFileView.prototype.getIcon(), 'shield-half');
  assert.notEqual(TmFileView.prototype.getIcon(), TM_UNTRUSTED_ICON);
});
