// What protects a flow, from its own facts: encryption (encrypted = true, or an encrypting protocol such as HTTPS:
// rules.js) and authentication (authenticated = true). Encryption counts against information disclosure on the way,
// and against tampering only when the flow is authenticated too (encryption alone stops a message being changed on
// the way, not one being forged by whoever sends it); authentication counts against spoofing. Three things use it: the threat register says which of a
// threat's flows protect against it ("Protected by"), the report's STRIDE coverage counts those categories as
// considered for a protected flow, and the diagrams mark protected flows (🛡️ TM_ENCRYPTED_MARK, 🔑 TM_AUTHENTICATED_MARK).
// None of it closes a threat: that still takes a mitigation, a control or a status.

const TM_ENCRYPTED_MARK = '\u{1F6E1}\uFE0F'; // 🛡️: text, so it shows in copied diagrams too (🔒 marks sensitive data)
const TM_AUTHENTICATED_MARK = '\u{1F511}'; // 🔑

/** What protects a flow: [{ by: 'encryption' | 'authentication', stride: [letters], text }] (none, one or both). */
function tmFlowProtection(f) {
  const out = [];
  const both = f.encrypted === true && f.authenticated === true;
  if (f.encrypted === true) out.push({ by: 'encryption', stride: both ? ['T', 'I'] : ['I'], text: f.protocol ? `encrypted (${f.protocol})` : 'encrypted' });
  if (f.authenticated === true) out.push({ by: 'authentication', stride: ['S'], text: 'authenticated' });
  return out;
}

/** The marks for a protected flow on a diagram: '🛡️', '🔑', both, or ''. */
function tmProtectionMarks(f) {
  return (f.encrypted === true ? TM_ENCRYPTED_MARK : '') + (f.authenticated === true ? TM_AUTHENTICATED_MARK : '');
}

/** The STRIDE letters a flow's own protection covers. */
function tmProtectedStride(f) {
  return [...new Set(tmFlowProtection(f).flatMap((p) => p.stride))];
}

/**
 * What protects against a threat, from the flows it applies to: lines such as "Flow 3 is encrypted (HTTPS)", for
 * those whose protection meets one of the threat's STRIDE categories (encryption: I, and T when the flow is
 * authenticated too; authentication: S).
 */
function tmThreatProtection(model, t) {
  if (!model || !t.targets) return [];
  const out = [];
  for (const x of t.targets) {
    if (x.type !== 'flow') continue;
    const f = model.flows.find((g) => g.n === x.n);
    if (!f) continue;
    const meets = tmFlowProtection(f).filter((p) => p.stride.some((l) => t.stride.includes(l)));
    if (meets.length) out.push(`Flow ${f.n} is ${meets.map((p) => p.text).join(' and ')}`);
  }
  return [...new Set(out)];
}
