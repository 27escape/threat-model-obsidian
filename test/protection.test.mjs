import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './load.mjs';

const { tmBuildModel, tmThreatProtection, tmCoverageGaps, tmDataflow, tmStructure, tmSequence, tmReport, tmThreatTableMarkdown } = load([
  'tmBuildModel', 'tmThreatProtection', 'tmCoverageGaps', 'tmDataflow', 'tmStructure', 'tmSequence', 'tmReport', 'tmThreatTableMarkdown',
]);

const MODEL = `title = "P"
zone net "Internet" { trust = "untrusted" }
zone dc "Data centre" { trust = "trusted" }
person user "User" { zone = net }
container app "App" { zone = dc }
store db "DB" { zone = dc }
user -> app "Signs in" {
  protocol = "HTTPS"
  authenticated = true
  threat T1 "Password read on the way" #I #medium
  threat T2 "Someone else signs in" #S #high
  threat T3 "Too many requests" #D #low
}
app -> db "Reads" { encrypted = false }
`;

test('encrypted = true on a plain protocol, or false on an encrypting one, is a warning', () => {
  const w = (attrs) => tmBuildModel(`person a "A"\nperson b "B"\na -> b "x" { ${attrs} }\n`).warnings.map((x) => x.message).join(' | ');
  assert.match(w('protocol = "HTTP"  encrypted = true'), /encrypted = true, but HTTP isn't encrypted/);
  assert.match(w('protocol = "HTTPS"  encrypted = false'), /encrypted = false, but HTTPS is encrypted/);
  assert.equal(w('protocol = "HTTPS"  encrypted = true'), '');
  assert.equal(w('protocol = "HTTP"  encrypted = false'), '');
  assert.equal(w('encrypted = true'), '');
});

test("a threat on a protected flow says what protects it, when that meets the threat's STRIDE categories", () => {
  const { model } = tmBuildModel(MODEL);
  const by = (id) => tmThreatProtection(model, model.threats.find((t) => t.id === id));
  assert.deepEqual(by('T1'), ['Flow 1 is encrypted (HTTPS)']);
  assert.deepEqual(by('T2'), ['Flow 1 is authenticated']);
  assert.deepEqual(by('T3'), []); // denial of service: neither helps
  assert.match(tmThreatTableMarkdown(model.threats, model).join('\n'), /Protected by: Flow 1 is encrypted \(HTTPS\)/);
  assert.match(tmReport(model), /- Protected by: Flow 1 is authenticated/);
});

test("the report's STRIDE coverage counts a flow's own protection as considered", () => {
  const { model } = tmBuildModel(MODEL.replace(/  threat T[12].*\n/g, ''));
  const gaps = tmCoverageGaps(model);
  const flow = gaps.find((g) => g.kind === 'flow across a boundary');
  assert.deepEqual(flow ? flow.missing : [], []); // T and I by encryption, D by T3
  const app = gaps.find((g) => g.what === 'App');
  assert.ok(app && !app.missing.includes('S'), 'spoofing: every flow into App from another zone is authenticated');
});

test('the diagrams mark encrypted and authenticated flows, unless default icons are off', () => {
  const { model } = tmBuildModel(MODEL);
  assert.match(tmDataflow(model), /\(1\) \u{1F6E1}\u{FE0F}\u{1F511} Signs in/u);
  assert.doesNotMatch(tmDataflow(model), /\(2\) \u{1F6E1}\u{FE0F}/u);
  assert.match(tmStructure(model), /\u{1F6E1}\u{FE0F}\u{1F511} Signs in \[HTTPS\]/u);
  assert.doesNotMatch(tmDataflow(model, { defaultIcons: false }), /\u{1F6E1}\u{FE0F}/u);
});

test('encryption alone counts against information disclosure, not tampering; with authentication, against both', () => {
  const src = (auth) => `person a "A"\ncontainer b "B"\na -> b "Pays" {\n  protocol = "HTTPS"\n  ${auth ? 'authenticated = true' : ''}\n  threat T1 "Forged message" #T #high\n  threat T2 "Read on the way" #I #high\n}\n`;
  const plain = tmBuildModel(src(false)).model;
  const by = (m, id) => tmThreatProtection(m, m.threats.find((t) => t.id === id));
  assert.deepEqual(by(plain, 'T1'), []); // a forged message: encryption alone doesn't stop it
  assert.deepEqual(by(plain, 'T2'), ['Flow 1 is encrypted (HTTPS)']);
  const authed = tmBuildModel(src(true)).model;
  assert.deepEqual(by(authed, 'T1'), ['Flow 1 is encrypted (HTTPS)']);
});
