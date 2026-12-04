// What the view tests share: the functions they load, a model builder that insists on no errors, and the Portal model.
import assert from 'node:assert/strict';
import { load } from './load.mjs';

export const V = load(['tmCvss', 'tmBuildModel', 'tmStructure', 'tmSequence', 'tmDataflow', 'tmReport', 'tmMmText', 'tmFirstBlock', 'tmCoverageGaps']);

export const model = (src) => {
  const r = V.tmBuildModel(src);
  assert.deepEqual(r.errors, []);
  return r.model;
};

export const PORTAL = `
title = "Portal"
zone net "Internet" { trust = "untrusted" }
zone dmz "DMZ"
person user "User" { zone = net }
external idp "IdP" { zone = net }
system app "App" {
  container web "Web" { technology = "React"  zone = net
    component form "Login form"
  }
  container api "API" { zone = dmz }
  store db "DB" { technology = "Postgres"  zone = dmz
    threat T3 "Open to the network" #I #high
  }
}
user -> form "Types; then #submits" { data = ["Password #secret"] }
web -> api "POST" { protocol = "HTTPS"  threat T1 "Stuffing" #S { likelihood = 5  impact = 4 } }
api -> db "Query"
api -> idp "Check"
scenario s "Sign in" { user -> form  web -> api  api -> db  api -> web "Missing" }
`;
