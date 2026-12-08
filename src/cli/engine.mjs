// The plugin's own engine for Node: every source file of the plugin, in build order (engine.js, joined by
// tools/build-cli.mjs), run with a stand-in for Obsidian, as the unit tests run it (test/load.mjs). So the toolkit
// reads a model exactly as the plugin and the web app do. Nothing here draws, and nothing reaches the network.
import fs from 'node:fs';
import vm from 'node:vm';

const stub = new Proxy({}, { get: () => class {} });
const code = fs.readFileSync(new URL('./engine.js', import.meta.url), 'utf8');
const names = ['tmBuildModel', 'tmFirstBlock', 'tmShareLink', 'tmReadShareLink', 'tmSetLink', 'tmReadSetLink'];
const globals = { TextEncoder, TextDecoder, Blob, Response, CompressionStream, DecompressionStream, btoa, atob };

/** { tmBuildModel, tmFirstBlock, tmShareLink, tmReadShareLink, tmSetLink, tmReadSetLink } from the plugin's source */
export const engine = vm.runInNewContext(`${code}\n;({ ${names.join(', ')} })`, {
  require: () => stub,
  module: {},
  window: { setTimeout, clearTimeout },
  setTimeout,
  clearTimeout,
  console,
  ...globals,
});
