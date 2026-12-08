// Zip files, in the page and with nothing added: reading one (a folder of model notes, zipped by hand, by Windows'
// "Compress to ZIP file" or as GitHub's "Download ZIP") and writing one (a set, to keep or pass on). Reading copes
// with what such tools write: entries stored or deflated (unpacked by the browser's own DecompressionStream), names
// in UTF-8. It refuses what could swamp the page: a file over 20 MB, more than 2,000 entries, an entry that unpacks
// to more than 1 MB (checked as it unpacks, so a small crafted file can't fill memory), and encrypted or Zip64 files.

const TW_ZIP_MAX = 20 * 1024 * 1024;
const TW_ZIP_ENTRIES_MAX = 2000;
const TW_ZIP_ENTRY_MAX = 1000000;

/** The text files in a zip: [{ path, name, text }] (folders, and Mac and hidden files, left out); throws if unreadable. */
async function twZipRead(file) {
  if (file.size > TW_ZIP_MAX) throw new Error('That zip is too big (over 20 MB) to be a set of models.');
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let end = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--)
    if (dv.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0) throw new Error('That isn’t a zip file.');
  const count = dv.getUint16(end + 10, true);
  let at = dv.getUint32(end + 16, true);
  if (count === 0xffff || at === 0xffffffff) throw new Error('That zip is in the Zip64 format, which isn’t read here.');
  if (count > TW_ZIP_ENTRIES_MAX) throw new Error(`That zip has more than ${TW_ZIP_ENTRIES_MAX} files.`);
  const utf8 = new TextDecoder();
  const out = [];
  for (let n = 0; n < count; n++) {
    if (at + 46 > buf.length || dv.getUint32(at, true) !== 0x02014b50) throw new Error('That zip file is damaged.');
    const flags = dv.getUint16(at + 8, true);
    const method = dv.getUint16(at + 10, true);
    const packed = dv.getUint32(at + 20, true);
    const size = dv.getUint32(at + 24, true);
    const nameLen = dv.getUint16(at + 28, true);
    const skip = nameLen + dv.getUint16(at + 30, true) + dv.getUint16(at + 32, true);
    const local = dv.getUint32(at + 42, true);
    const path = utf8.decode(buf.subarray(at + 46, at + 46 + nameLen)).replace(/\\/g, '/');
    at += 46 + skip;
    const base = path.split('/').pop();
    if (!base || path.startsWith('__MACOSX/') || base.startsWith('.')) continue;
    if (!/\.(md|threat|txt)$/i.test(base)) continue; // only what could be a note or a model
    if (flags & 1) throw new Error(`${path} is encrypted: zip the folder again without a password.`);
    if (size > TW_ZIP_ENTRY_MAX) continue; // too big to be a model: left out, as with a folder
    if (local + 30 > buf.length || dv.getUint32(local, true) !== 0x04034b50) throw new Error('That zip file is damaged.');
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const data = buf.subarray(start, start + packed);
    let bytes;
    if (method === 0) bytes = data;
    else if (method === 8) bytes = await twInflateCapped(data, TW_ZIP_ENTRY_MAX);
    else throw new Error(`${path} is packed in a way that isn’t read here (method ${method}).`);
    if (!bytes) continue;
    out.push({ path, name: base, text: utf8.decode(bytes) });
  }
  return out;
}

/** Deflated bytes unpacked, or null when they unpack to more than max (stopped as soon as they do). */
async function twInflateCapped(bytes, max) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      reader.cancel().catch(() => {});
      return null;
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let i = 0;
  for (const p of parts) all.set(p, (i += p.length) - p.length);
  return all;
}

const TW_CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function twCrc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = TW_CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A zip (a Blob) of text files [{ path, text }], stored as they are (text this small gains little from packing). */
function twZipMake(files) {
  const enc = new TextEncoder();
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.path);
    const data = enc.encode(f.text);
    const crc = twCrc32(data);
    const head = (sig, extra) => {
      const h = new DataView(new ArrayBuffer(extra));
      h.setUint32(0, sig, true);
      return h;
    };
    const l = head(0x04034b50, 30);
    [[4, 20], [6, 0x0800], [8, 0], [10, time], [12, date]].forEach(([o, v]) => l.setUint16(o, v, true));
    [[14, crc], [18, data.length], [22, data.length]].forEach(([o, v]) => l.setUint32(o, v, true));
    l.setUint16(26, name.length, true);
    parts.push(l, name, data);
    const c = head(0x02014b50, 46);
    [[4, 20], [6, 20], [8, 0x0800], [10, 0], [12, time], [14, date]].forEach(([o, v]) => c.setUint16(o, v, true));
    [[16, crc], [20, data.length], [24, data.length], [42, offset]].forEach(([o, v]) => c.setUint32(o, v, true));
    c.setUint16(28, name.length, true);
    central.push(c, name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((n, p) => n + p.byteLength, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, size, true);
  e.setUint32(16, offset, true);
  return new Blob([...parts, ...central, e], { type: 'application/zip' });
}
