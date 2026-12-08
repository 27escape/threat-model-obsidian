// view: the web app itself (web.html, the same page as the website) with a folder's models built in, so it opens on
// the set's front page: every diagram drawn by the real engine. Written to a file (in the system's temporary folder
// unless --out says where), and opened in the browser with --open: $BROWSER if set, else the system's opener (on WSL,
// wslview or Windows' own, with the path made a Windows one).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';

const SLOT = '<script type="application/json" id="tw-set"></script>';

/** The set the page carries: { name, readme, models: [{ name, text, note }] } from the folder's notes. */
export function setFrom(folder, notes, name) {
  const readmeFile = fs.readdirSync(folder).find((f) => /^readme\.md$/i.test(f));
  const readme = readmeFile ? fs.readFileSync(path.join(folder, readmeFile), 'utf8') : null;
  return {
    name: name || path.basename(path.resolve(folder)),
    readme: readme && !/^```threat/m.test(readme) ? readme : null,
    models: notes.map((n) => ({ name: n.name, text: n.source, note: n.file.toLowerCase().endsWith('.md') ? n.text : null })),
  };
}

/** The page with the set in its slot: JSON, with "<" written < so nothing in a note can end the slot early. */
export function pageWith(template, set) {
  if (template.split(SLOT).length !== 2) throw new Error('web.html has no place for a set: rebuild the toolkit');
  const json = JSON.stringify(set).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  const title = set.name.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  return template.replace(SLOT, () => `<script type="application/json" id="tw-set">${json}</script>`).replace('<title>Threat Modelling</title>', () => `<title>${title} – Threat Modelling</title>`);
}

/** Write the page; returns its path. out: a file to write, or by default one in the system's temporary folder. */
export function writeView(set, out) {
  const template = fs.readFileSync(new URL('./web.html', import.meta.url), 'utf8');
  const file = path.resolve(out || path.join(os.tmpdir(), 'threat-modelling', `${set.name.replace(/[^\w.-]+/g, '-') || 'models'}.html`));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, pageWith(template, set));
  return file;
}

const isWsl = () => {
  try {
    return process.platform === 'linux' && /microsoft/i.test(fs.readFileSync('/proc/version', 'utf8'));
  } catch {
    return false;
  }
};
const has = (cmd) => {
  try {
    execFileSync('sh', ['-c', `command -v ${cmd}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

/** Open a file in the browser, without waiting; returns how, or null when there's no way here. */
export function openInBrowser(file) {
  const go = (cmd, args) => (spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(), [cmd, ...args].join(' '));
  if (process.env.BROWSER) return go(process.env.BROWSER.split(':')[0], [file]);
  if (process.platform === 'darwin') return go('open', [file]);
  if (process.platform === 'win32') return go('cmd', ['/c', 'start', '""', file]);
  if (isWsl()) {
    if (has('wslview')) return go('wslview', [file]);
    const win = execFileSync('wslpath', ['-w', file], { encoding: 'utf8' }).trim();
    return go('explorer.exe', [win]);
  }
  if (has('xdg-open')) return go('xdg-open', [file]);
  return null;
}
