"""Add or refresh an "Open in the web app" link in each model note of a folder (--check: only report stale links)."""
import base64, json, pathlib, re, sys, zlib

BASE = 'https://27escape.github.io/threat-model-obsidian/'
BLOCK = re.compile(r'^```threat[^\n]*\n(.*?)^```', re.S | re.M)
TOP = ('[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the '
       'model, so it is rebuilt whenever the model changes.')

def link(name, text):
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    raw = c.compress(json.dumps({'n': name, 't': text}, ensure_ascii=False, separators=(',', ':')).encode()) + c.flush()
    return BASE + '#model=z' + base64.urlsafe_b64encode(raw).decode().rstrip('=')

def refresh(note):
    s = note.read_text(encoding='utf-8')
    m = BLOCK.search(s)
    if not m:
        return s
    body = re.sub(r'\n*^\[web\]: .*\n?', '\n', s, flags=re.M).rstrip('\n') + '\n'
    if '][web]' not in body:
        title = re.match(r'# .*\n', body)
        body = (title.group(0) + '\n' + TOP + '\n' + body[title.end():]) if title else TOP + '\n\n' + body
    return body + '\n[web]: ' + link(note.stem, m.group(1)) + '\n'

folder, check = pathlib.Path(sys.argv[1]), '--check' in sys.argv
stale = []
for note in sorted(folder.glob('*.md')):
    new = refresh(note)
    if new != note.read_text(encoding='utf-8'):
        stale.append(note.name)
        if not check:
            note.write_text(new, encoding='utf-8')
print(('Stale: ' if check else 'Updated: ') + (', '.join(stale) or 'none'))
sys.exit(1 if check and stale else 0)
