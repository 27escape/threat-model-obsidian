// The web app's zip reading and writing (src/web/zip.js): what zip tools write (deflated entries, a repository's
// nested folders, Mac and hidden files) is read; what could swamp the page (an entry that unpacks too far, whatever
// its header says) is left out; damaged, encrypted and non-zip files are refused; and a set written out reads back.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';

const code = fs.readFileSync(new URL('../src/web/zip.js', import.meta.url), 'utf8');
const { twZipRead, twZipMake } = vm.runInNewContext(`${code};({ twZipRead, twZipMake })`, {
  Blob, DecompressionStream, TextDecoder, TextEncoder, Date, Error, Math,
});
const plain = (v) => JSON.parse(JSON.stringify(v)); // results come from another realm: copy them into this one
const asFile = (bytes) => ({ size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });

/** A zip as zip tools make it: each entry deflated (or stored), with sizes as given (say lies to make a bomb). */
function zipOf(entries) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.path);
    const raw = Buffer.from(e.text || '');
    const data = e.stored ? raw : zlib.deflateRawSync(raw);
    const size = e.says ?? raw.length;
    const l = Buffer.alloc(30);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(e.flags || 0, 6); l.writeUInt16LE(e.stored ? 0 : 8, 8);
    l.writeUInt32LE(zlib.crc32(raw), 14); l.writeUInt32LE(data.length, 18); l.writeUInt32LE(size, 22); l.writeUInt16LE(name.length, 26);
    parts.push(l, name, data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(e.flags || 0, 8); c.writeUInt16LE(e.stored ? 0 : 8, 10);
    c.writeUInt32LE(zlib.crc32(raw), 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(size, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
    central.push(c, name);
    offset += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...parts, cd, end]));
}

test('zip: a repository\'s zip is read, folders and all; Mac, hidden and non-text files are left out', async () => {
  const bytes = zipOf([
    { path: 'repo-main/', text: '' },
    { path: 'repo-main/README.md', text: '# Repo' },
    { path: 'repo-main/docs/threat-model/1 Context.md', text: '# 1\n\n```threat\ntitle = "1"\n```\n' },
    { path: 'repo-main/docs/threat-model/Café ä.threat', text: 'title = "ä"', stored: true },
    { path: '__MACOSX/repo-main/._README.md', text: 'junk' },
    { path: 'repo-main/.hidden.md', text: 'x' },
    { path: 'repo-main/picture.png', text: 'png' },
  ]);
  const got = await twZipRead(asFile(bytes));
  assert.deepEqual(plain(got.map((e) => [e.path, e.name, e.text])), [
    ['repo-main/README.md', 'README.md', '# Repo'],
    ['repo-main/docs/threat-model/1 Context.md', '1 Context.md', '# 1\n\n```threat\ntitle = "1"\n```\n'],
    ['repo-main/docs/threat-model/Café ä.threat', 'Café ä.threat', 'title = "ä"'],
  ]);
});

test('zip: an entry that unpacks past 1 MB is left out, even when its header claims it is small', async () => {
  const big = 'a'.repeat(3000000);
  const got = await twZipRead(asFile(zipOf([
    { path: 'bomb.md', text: big, says: 10 }, // the header lies: caught while unpacking
    { path: 'honest.md', text: big }, // the header tells: skipped unread
    { path: 'ok.md', text: 'fine' },
  ])));
  assert.deepEqual(plain(got.map((e) => e.name)), ['ok.md']);
});

test('zip: not a zip, an encrypted entry, Zip64 and damage are refused with a reason', async () => {
  await assert.rejects(twZipRead(asFile(new Uint8Array(100))), /isn’t a zip file/);
  await assert.rejects(twZipRead(asFile(zipOf([{ path: 'secret.md', text: 'x', flags: 1 }]))), /encrypted/);
  const z64 = zipOf([{ path: 'a.md', text: 'x' }]);
  new DataView(z64.buffer).setUint16(z64.length - 22 + 10, 0xffff, true);
  await assert.rejects(twZipRead(asFile(z64)), /Zip64/);
  const broken = zipOf([{ path: 'a.md', text: 'x' }]);
  new DataView(broken.buffer).setUint32(broken.length - 22 + 16, 3, true); // the central directory pointed elsewhere
  await assert.rejects(twZipRead(asFile(broken)), /damaged/);
  await assert.rejects(twZipRead({ size: 30 * 1024 * 1024, arrayBuffer: async () => new ArrayBuffer(0) }), /too big/);
});

test('zip: a set written out reads back the same, and other zip tools can read it', async () => {
  const files = [{ path: 'Shop/README.md', text: '# Shop\n' }, { path: 'Shop/1 Café.md', text: '# 1\n\n```threat\ntitle = "é"\n```\n' }, { path: 'Shop/2 Two.threat', text: 'title = "2"\n' }];
  const blob = twZipMake(files);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const got = await twZipRead(asFile(bytes));
  assert.deepEqual(plain(got.map((e) => [e.path, e.text])), files.map((f) => [f.path, f.text]));
  // its checksums are right: zlib's crc32 of each stored file is in its header
  const dv = new DataView(bytes.buffer);
  assert.equal(dv.getUint32(14, true), zlib.crc32(Buffer.from(files[0].text)));
});
