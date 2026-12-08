// A link to the web editor with a model in it, for both builds: the web app's Copy a link to share (web/export.js)
// and the plugin's Open in the web editor (editor-view.js). The model goes after "#", which a browser never sends to
// a website, deflated and in base64url: "#model=z…" (or "#model=p…" where the browser can't compress).

const TM_SHARE_KEY = 'model';
const TM_WEB_EDITOR = 'https://27escape.github.io/threat-model-obsidian/';

const tmB64url = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const tmFromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// the most a link's model may unpack to: as for an opened file (app-models.js), so a small crafted link can't fill memory
const TM_SHARE_MAX = 1000000;

async function tmSqueeze(bytes, how) {
  const stream = new Blob([bytes]).stream().pipeThrough(how === 'in' ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw'));
  if (how === 'in') return new Uint8Array(await new Response(stream).arrayBuffer());
  // unpacking: a piece at a time, stopping once it is too big
  const reader = stream.getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > TM_SHARE_MAX) {
      reader.cancel().catch(() => {});
      throw new Error('the model in the link is too big');
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** base (an address without "#") with the model, and a name for it, in it. */
async function tmShareLink(text, name, base) {
  const json = new TextEncoder().encode(JSON.stringify({ n: name, t: text }));
  const packed = typeof CompressionStream === 'function' ? `z${tmB64url(await tmSqueeze(json, 'in'))}` : `p${tmB64url(json)}`;
  return `${base.replace(/#.*$/, '')}#${TM_SHARE_KEY}=${packed}`;
}

/** The model in an address's "#…" part: { name, text }, null when there is none, or throws when it can't be read. */
async function tmReadShareLink(hash) {
  const m = new RegExp(`^#${TM_SHARE_KEY}=([zp])([A-Za-z0-9_-]+)$`).exec(hash || '');
  if (!m) return null;
  const bytes = tmFromB64url(m[2]);
  if (bytes.length > TM_SHARE_MAX) throw new Error('the model in the link is too big');
  const json = JSON.parse(new TextDecoder().decode(m[1] === 'z' ? await tmSqueeze(bytes, 'out') : bytes));
  if (typeof json.t !== 'string') throw new Error('no model in the link');
  return { name: String(json.n || 'model'), text: json.t };
}

// ---- a whole set of models in one link (the toolkit's links command puts one in a folder's README): "#set=z…"
const TM_SET_KEY = 'set';

/** base with a set in it: { name, readme, models: [{ name, text, note }] }, packed as a model's link is. */
async function tmSetLink(set, base) {
  return `${base.replace(/#.*$/, '')}#${TM_SET_KEY}=z${tmB64url(await tmSqueeze(new TextEncoder().encode(JSON.stringify(set)), 'in'))}`;
}

/** The set in an address's "#set=…" part as it was packed (the reader checks what is in it), null if none; throws if unreadable. */
async function tmReadSetLink(hash) {
  const m = new RegExp(`^#${TM_SET_KEY}=z([A-Za-z0-9_-]+)$`).exec(hash || '');
  if (!m) return null;
  const bytes = tmFromB64url(m[1]);
  if (bytes.length > TM_SHARE_MAX) throw new Error('the set in the link is too big');
  return JSON.parse(new TextDecoder().decode(await tmSqueeze(bytes, 'out')));
}
