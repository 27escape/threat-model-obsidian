# Status

Where Threat Modelling stands, what is decided, and what might come next. Read this before starting work in a new
chat; update it when something here changes.

## Release 0.5.2: checklist

Prepared on 14 December 2026: the AI skills as one zip on each release, the Claude Code plugin marketplace, the
getting-started guide, and the skills in other AI agents. No change to the plugin, the web app or the toolkit.
Ticked: done. Unticked: still to do.

### Before

- [x] Unit tests, `check.mjs` and the build: pass on Kevin's machine (14 December 2026).
- [x] Release notes: `docs/release-notes/0.5.2.md`; the README's note has 0.5.2 then 0.5.1, then the link to all
  releases.
- [x] In WSL: `tools/release.sh patch --dry-run`.

### Release

- [x] `tools/release.sh patch` (0.5.1 → 0.5.2), 14 December 2026.
- [x] npm doesn't publish by itself: on npmjs.com, wait for the staged 0.5.2's checks to finish, then approve it
  (two-factor sign-in).

### After

- [x] The release has `threat-modelling-skills.zip`, and the getting-started page's link to the latest zip works.
- [x] `npm view threat-modelling version` says 0.5.2 (approved on npmjs.com, 14 December 2026).
- [x] The Obsidian community listing picks up 0.5.2 (14 December 2026). Its review recommends against the extra
  release files (`threat-modelling-skills.zip`, `threat-modelling.html`): Obsidian ignores them; kept on purpose.

## Release 0.5.1: checklist

Prepared on 8 December 2026: click-through between models in Obsidian, and Ctrl+/ comments. The last of the work Kevin
wanted before the Obsidian community listing. Ticked: done. Unticked: still to do.

### Before

- [x] Unit tests (193), `check.mjs`, lint: pass on Kevin's machine; `web-check.mjs` (Ctrl+/ and its undo),
  `dom-check.mjs` and `a11y-check.mjs`: pass in the cloud workspace.
- [x] Tried in Kevin's own vault: Ctrl+/ in a threat block gives `//`, outside it `%%`; linked boxes click through.
- [x] No change to saved data, settings, file formats, command IDs (one added) or view types. `minAppVersion` 1.15.0.
- [x] Release notes: `docs/release-notes/0.5.1.md`; the README's note has 0.5.1 at the top.
- [x] In WSL: `tools/release.sh 0.5.1 --dry-run`.

### Release

- [x] `tools/release.sh 0.5.1` (8 December 2026); approve the toolkit on npm when it asks (or on npmjs.com).

### After

- [x] The website has the web app's Ctrl+/ (Kevin, 8 December 2026).
- [x] `npm view threat-modelling version` says 0.5.1: approved by hand on npmjs.com, as `npm stage` wasn't available
  in the terminal (npm older than 11.15; `npm install -g npm@latest` in WSL lets `release.sh` approve next time).
- [x] The Obsidian community listing updated to 0.5.1 (Kevin, 8 December 2026).

## Release 0.5.0: checklist

Prepared on 8 December 2026. The Obsidian community listing is left alone until the work in hand is finished (Kevin).
Ticked: done. Unticked: still to do.

### Before

- [x] Unit tests (187), `check.mjs`, `npm run lint`, `threat-modelling check docs/threat-model`: pass on Kevin's machine;
  `web-check.mjs` (sets, zips, click-through, view pages, set links), `dom-check.mjs` (45 diagrams settle) and
  `a11y-check.mjs` (a set's front page and a note too): pass in the cloud workspace, on the same source.
- [x] No change to saved data that needs a migration: the web app's store is still `version: 1`, with an optional
  `sets` and a model's optional `note`; models saved by 0.4.0 open as before (tested). The plugin's settings, file
  formats, command IDs and view types are unchanged.
- [x] `minAppVersion` stays 1.15.0.
- [x] Release notes: `docs/release-notes/0.5.0.md`; the README's note has 0.5.0 then 0.4.0, then the link to all releases.
- [x] npm: trusted publisher set up on npmjs.com, stage-only (no boxes ticked).
- [ ] In WSL: `npm ci`, then `tools/release.sh minor --dry-run`.
- [ ] npm 11.15 or later in WSL to approve from the terminal (`npm install -g npm@latest`), or approve on npmjs.com.

### Release

- [x] `tools/release.sh minor` (0.4.0 → 0.5.0): checks, version, build, web page, main, tag, push; the GitHub draft
  published; then it waits for the npm workflow to stage the toolkit and offers to approve it.
- [ ] Not submitted to the Obsidian community listing for now. Note: Obsidian offers a plugin's latest GitHub release
  to everyone who has it installed, so users get 0.5.0 anyway; the plugin itself is unchanged in use.

### After

- [x] The website (GitHub Pages) has the new web app: *Open folder*, and the README's set link opens the set.
- [x] `npx threat-modelling@0.5.0 view docs/threat-model --open` works from npm; `npm view threat-modelling version` says 0.5.0.
  The first npm run failed (E401): the trusted publisher form on npmjs.com had been filled in but never saved. Saved,
  the workflow staged 0.5.0 (with provenance) and Kevin approved it on npmjs.com, 8 December 2026. The workflow no
  longer sets registry-url, whose placeholder token hid the reason, and stages verbosely.
- [x] npmjs.com: Publishing access set to "Require two-factor authentication and disallow tokens" (8 December 2026).
- [x] Model 4: RC7 to `#implemented`, R4T4 to `status = "mitigated"`; then `threat-modelling links docs/threat-model`.
- [x] The two skill cards (codebase-model, threat-model) saved, and checked against `skills/`.

## Release 0.4.0: checklist

Run through on 4 December 2026 (code review step 9). Released and published on 4 December 2026, after Kevin tried the
new things in Obsidian by hand. Ticked: done. Unticked: still to do.

### Before

- [x] Unit tests (171), `check.mjs`, `web-check.mjs` (9 examples, 75 diagrams, keyboard, narrow screen, links),
  `dom-check.mjs` (45 diagrams settle), `a11y-check.mjs` (no WCAG 2.1/2.2 AA problems axe finds), `npm run lint`:
  all pass at 6d750ef.
- [x] Code review steps 1 to 8 done; every finding fixed or written down above (open: T2's browser check of the
  plugin build, for later).
- [x] No change to saved data: the web app's store is still `version: 1`; the plugin's settings, file formats,
  command IDs and view types are unchanged (no migration needed). Reports and saved models from 0.3.x open as before.
- [x] `minAppVersion` stays 1.15.0; nothing new needs a later Obsidian.
- [x] The sample vault has no stray changes (its `.obsidian` and `Reports/` are git-ignored; `release.sh` resets them).
- [x] Sample vault's Welcome note links the step-by-step models.
- [x] Release notes: `docs/release-notes/0.4.0.md` (needed by `release.sh`); a 0.4.0 line at the top of the README's
  note, the oldest line taken out (two kept, then the link to all releases).
- [x] In WSL: `npm ci` (ESLint is new), then `tools/release.sh 0.4.0 --dry-run` to see every step pass.
- [x] Try the build in the sample vault and in Kevin's own vault once more: the Tools menu, Edit and the sidebar editor, Tab
  through a diagram while editing, Report (open a saved report: HTML in a threat title shows as text).

### Release

- [x] `tools/release.sh minor` (0.3.6 → 0.4.0): checks, lint, version bump, build, web page, main, tag, push.
- [ ] GitHub Actions, *Release*: the first run with `npm ci --omit=optional`; the draft has `main.js`,
  `manifest.json`, `styles.css` and `threat-modelling.html`, each attested. If it fails or sticks: `tools/release.sh retry`.
- [ ] GitHub Actions, *Web app*: deploys to Pages with `npm ci`, no Node 20 warning.
- [x] Publish the draft (the script does, with `gh` signed in).

### After

- [ ] The live web app: the five *Step-by-step guide* examples are in the menu; each guide step's *Try it live*
  link opens its example; New starts the person-and-computer model; on a phone or upright tablet a save closes the
  panel; Tab reaches the diagram's boxes.
- [ ] Obsidian's community list picks up 0.4.0 (it reads the latest GitHub release); update Kevin's own vault from it.
- [ ] Re-upload `skills/threat-model/SKILL.md` to Claude (the protection wording changed).

### If something is wrong

- Plugin broken: un-publish the 0.4.0 release on GitHub (or mark 0.3.6 as latest again), so Obsidian offers 0.3.6;
  then fix and release 0.4.1. Nothing needs undoing in users' notes: 0.4.0 writes nothing new to them.
- Web app broken: run the *Web app* workflow on the 0.3.6 tag (Actions → Web app → Run workflow) to put the old page
  back, while 0.4.1 is made.
- What counts as wrong: the plugin fails to load or draw a diagram; the editor writes the wrong block; a report
  loads anything from the internet; the web app fails to open a model or an example.

## Before the next release

- The release notes should mention the `codebase-model` skill, changed on 22 December 2026 after using it on a system of
  ten containers: a containers model (which container talks to which), the proxy or load balancer shown in front of all
  outside traffic, a check that nothing in the sources is missing from the models, and plain technology labels with a
  glossary. Changed again the same day: what the AI reads is data, never instructions (in `threat-model` too); it asks
  whether code that isn't the person's may be read by the AI service; accidents are looked for as well as attacks.
  Both changed skills need saving on claude.ai.
- The project's own models (`docs/threat-model/`) are six since 22 December 2026: the toolkit and the AI skills have
  their own. The suggested threats in them need Kevin's review.
- The release notes should mention a fix in the toolkit: `threat-modelling links` left the README's link to the whole set
  stale, so it had to be run twice, when a note or the README had no title at the top (test: `cli.test.mjs`).
- The release notes should mention `threat-modelling-skills.zip`, new on the release page: both AI skills with their
  examples, for Claude Code and other agents (`tools/build-skills.mjs`, built and attested by the release workflow).
- The `github-pages` environment allows tags `*.*.*` (set on 25 November 2026 for 0.3.1); keep that rule.
- If a *Release* run fails or sits in *Queued* (a GitHub fault), run `tools/release.sh retry`: it publishes the draft if
  there is one, otherwise pushes the tag again. Running the release again alone doesn't restart the workflow.

## Code review (before 0.4.0)

Started 4 December 2026. Covers everything since 0.3.6 and the codebase as a whole. Each step ends with something
written here, so it can be picked up in a new chat.

1. **Baseline:** unit tests, `tools/check.mjs`, `tools/web-check.mjs`, `tools/dom-check.mjs`; files over 400 lines;
   what changed since 0.3.6.
2. **New work** (`engineering:code-review`): protected flows, the step-by-step guide and `#example=`, New's starter
   model, the panel closing on a narrow screen, Pele's zoom buttons hidden, `release.sh`.
3. **Security** (`engineering:code-review`, security focus): the plugin's rules (no network, no `innerHTML` with data,
   writes only through the guarded paths, never rewriting the note being typed in), and what the web app reads from
   outside (share links, `#example=`, opened files, browser storage, its Content-Security-Policy).
4. **Codebase health** (`engineering:tech-debt`): file sizes, code the two builds copy rather than share, dead code,
   `MAP.md` and `docs/architecture.md` against the code.
5. **Test gaps** (`engineering:testing-strategy`).
6. **Usability and accessibility** (`design:accessibility-review`): keyboard, labels, contrast, touch targets.
7. **Triage** (`superpowers:receiving-code-review`): each finding fix now, later, or not, with the reason, below.
8. **Fixes** in small commits, each bug with a test or a check; `superpowers:verification-before-completion`.
9. **Release 0.4.0** after `engineering:deploy-checklist`.

### Baseline (step 1, 4 December 2026)

- All green at 0f91898: 149 unit tests, `check.mjs`, `web-check.mjs` (9 examples, 75 diagrams), `dom-check.mjs`
  (45 diagrams settle after one pass). No linter in the repo.
- Over the 400-line target (soft cap 500): `src/edit/edit-panel.js` 422, `src/styles.css` 515 (over the cap),
  `test/views.test.mjs` 557, `tools/web-check.mjs` 524. Source in all: about 10,200 lines; tests about 3,000.
- New since 0.3.6: protected flows (`protection.js` and its uses in model, rules, report, threat table, legend and
  the three views), the step-by-step guide and `#example=` (`export.js`, `app.js`, `menu.js`, `build-web.mjs`),
  New's starter (`new-model.js`), the panel closing after a save on a narrow screen (`edit-panel.js`,
  `panel-more.js`), Pele's zoom buttons hidden (`app.css`).

### Findings

Step 2, the new work since 0.3.6 (4 December 2026): nothing critical; no regressions found; edge cases tried
(odd model names in New, a threat on several flows, `encrypted` with no protocol, a flow both encrypted and
authenticated, a scenario that leaves the protected flows out).

- **R1 (medium, meaning), fixed: "Protected by" could overstate.** Now encryption counts against I only, and T only when the flow is authenticated too (test, docs, skill). Encryption counts against tampering (T) on its flow, so
  step 5's T02 ("Forged payment confirmation") says *Protected by: Flow 4 is encrypted (HTTPS)*. TLS keeps a message
  from being changed on the way, but not from being forged by whoever sends it. Options: count encryption only
  against I, and T only when the flow is also authenticated; or word it as *On an encrypted flow (HTTPS)* rather
  than *Protected by*. `protection.js`.
- **R2 (low), fixed: links were read only when the page loads.** `hashchange` now opens them, asking about unsaved changes (web-check). Pasting a `#example=` or `#model=` link into a tab that
  already has the web app open changes the address and nothing else. A `hashchange` listener would open it.
  `app.js`, `export.js`.
- **R3 (low, keyboard), fixed: after a save closed the panel on a narrow screen, focus was left nowhere.** It goes to the diagrams, not the text (which would bring up a tablet's keyboard) (web-check). Move it to the
  model's text or the diagram. `edit-panel.js` (for step 6 too).
- **R4 (low, upkeep), fixed: the examples' group came from a folder name.** An example in `tools/files.json` can now be `{ file, group }`. (`Step by step`, hard-coded in
  `build-web.mjs`). Naming the group in `tools/files.json` would say it where the examples are listed.
- **R5 (low, upkeep), fixed: `edit-panel.js` was 422 lines.** Zones and controls moved to `panel-zones-controls.js`; it is now 327., over the 400 target, after the close-after-save logic.
  For step 4.

What looks good: the new pieces each have one job (`protection.js`, `new-model.js`); every new behaviour has a unit
test or a browser check; nothing new reads the user's text into HTML; `#example=` only opens names that are in the
examples list, so it can't load anything else.

Step 3, security (4 December 2026). The plugin's rules hold: no network, `eval`, `Function`, `innerHTML` or system
notifications anywhere in `src/`; the only HTML parsing is the diagram's own SVG (`mermaid-draw.js`), whose labels
are escaped first (`tmMmText`); the plugin writes only the report note (`report-note.js`) and the model's own block
(`editor-view.js`), as `check.mjs` enforces; in the block, the model's text is only ever set as text, never rendered
as Markdown or HTML. The web app's Content-Security-Policy forbids every connection; its Markdown (help, report)
builds elements, links only to http(s) or the page itself, and passes through no HTML but the report's own chips;
stored data and links are parsed inside try/catch; `#example=` opens only names in the examples list; opened files
are capped at 1 MB; downloaded file names are cleaned.

- **S1 (medium), fixed: a saved report could make Obsidian load something from the internet.** The report now writes `<` as `&lt;` and `![` as `!&#91;` in the model's text (`tmReportSafe`); links stay links, the note's properties stay as written (test). The report puts the model's
  text into Markdown as it is, and Obsidian shows HTML and images in notes. A model from someone else (a shared
  link, or text pasted into a note) with `<img src="https://…">` or `![](https://…)` in a threat's title would load
  that address each time the report is opened: a tracking image, breaking the plugin's local-only promise without
  the user knowing. Fix: in the report, show `<` as text and turn `![` into `!\[`, keeping ordinary links.
  `report.js` and what it calls.
- **S2 (low), fixed: a share link had no size limit once unpacked.** It now stops at 1 MB, reading a piece at a time (test). A small, crafted link can expand to hundreds of
  megabytes and freeze the tab. Fix: stop at 1 MB, as for an opened file. `share-link.js`.
- **S3 (low), fixed: the CSV's formula guard missed a leading tab or carriage return** (test). (the OWASP list is `= + - @`, tab and
  CR). Fix: add them. `export-files.js`.
- **S4 (low), fixed: the release and Pages workflows installed Pele and Lucide by exact version with no lockfile.** Now `npm ci --omit=optional` from `package-lock.json`, which checks each package's hash (test). npm doesn't
  let a published version change, so the risk is small; a `package-lock.json` with `npm ci` would also check each
  package's hash. `.github/workflows/`.

Step 4, codebase health (4 December 2026). No copied code between files (no six-line run of code appears twice),
and only two unused names. Scored (impact + risk) × (6 − effort), highest first:

| # | Debt | Impact | Risk | Effort | Score |
| --- | --- | --- | --- | --- | --- |
| D1 (fixed) | `docs/architecture.md` was behind: it never names 20 source files (among them `protection.js`, `block-menu.js`, `diagram-zoom.js`, `export-files.js`, `new-model.js`, `panel-zones-controls.js`, the web app's CSS) and names `web/threat-form.js`, now `edit/threat-form.js` | 3 | 3 | 2 | 24 |
| D2 (fixed) | Pele's and Lucide's versions were written in eight places; now only in `package.json` (with Playwright and axe-core as optional), locked in `package-lock.json`, installed with `npm ci` everywhere (test: `packages.test.mjs`). Lucide now 1.87.0 (2177 icons; every name the plugin and examples use is there, some through Lucide's old names) (both workflows, `release.sh`, `build-web.mjs` twice, `web-check.mjs`, the README, `CLAUDE.md`); one `package.json` with `npm ci` would hold them once, with a lockfile (also S4). Lucide is at 1.87.0, the app uses 1.77.0 | 3 | 3 | 2 | 24 |
| D3 (fixed) | Dead code: `tmThreatTableMarkdown` (`threat-table.js`) was used only by tests, and is gone (`TM_STRIDE_COLOURS` is used, by `tools/doc-images.mjs`) | 1 | 1 | 1 | 10 |
| D4 (fixed) | `src/styles.css` was 515 lines; now 241, with `diagram.css` (216) and `register.css` (62), in the same order, over the 500 cap: the diagram colours (STRIDE, risk, zones, the key) could be a file of their own | 2 | 1 | 2 | 12 |
| D5 (fixed) | `test/views.test.mjs` (557) and `tools/web-check.mjs` (524) were over the cap: now `views.test.mjs` (258), `diagram-marks.test.mjs` and `views-more.test.mjs` sharing `views-common.mjs`; `web-check.mjs` (62) runs five parts in `tools/web-check/`, each under 150 | 2 | 1 | 2 | 12 |
| D6 (fixed) | `CLAUDE.md` didn't say an example in `tools/files.json` can be `{ file, group }` | 1 | 1 | 1 | 10 |
| D7 (fixed) | No linter: now ESLint (`eslint.config.mjs`, `npm run lint`, run by `release.sh` when installed). Its first run found a real bug: two `web-check` parts reported page errors through a name they didn't have, so such an error would have crashed the check rather than being listed; also unused names in tests, and needless escapes. Was:: unused variables and the like are found only by reading. Small, but it would need a `package.json` (see D2) | 2 | 2 | 3 | 12 |

Suggested order: D1 and D3 and D6 now (documentation and deletions, no behaviour change); D2 with S4 after the
release, since it changes how the workflows build; D4 and D5 as those files are next touched; D7 after D2.

Step 5, test gaps (4 December 2026). What is well covered: the language, the views, the report and the edit engine
(154 unit tests, every sample model built and drawn, every element and flow of every sample edited and put back);
the web app end to end (`web-check.mjs`: every example and view, the forms, undo, exports, links, a narrow screen);
diagrams settling (`dom-check.mjs`); the editor's own undo, note writing and the guide's models. The gaps, by what a
miss would cost:

- **T1 (high, quick), fixed: `web/markdown.js` had no unit test.** `test/markdown.test.mjs` (with a small stand-in for elements, `test/fake-dom.mjs`): HTML stays text, only the report's chips pass, only web and in-page links, entities, never an image., though it is where the web app turns the report and help
  into the page, and so a security boundary (S1): only http(s) and in-page links, no HTML but the report's chips,
  the entities (`&lt;`, `&#91;`). A table of inputs and the elements they must make.
- **T2 (medium), quick part fixed: nothing tested the plugin's own UI.** `test/block-menu.test.mjs`: the Tools menu in a note and a `.threat` file, file names, Copy as code block, phones told rather than sent a download (the stand-in Obsidian now records menus and notices). Still to do, later: a browser check of `dist/threat-model/main.js`. The *Tools* menu (`block-menu.js`: which items a
  note and a `.threat` file get, the file names, Copy as code block's text, no downloads on mobile), the zoom's
  *Fit* in an Obsidian pane, the sidebar editor's panel. Today these are checked by hand in the sample vault. Two
  steps: unit tests for `block-menu.js`'s choices and texts with the stand-in (quick); later, a browser check that
  loads `dist/threat-model/main.js` with the web app's Obsidian stand-in (larger).
- **T3 (medium), fixed: `diagram-zoom.js`'s sums** are now unit-tested (`test/diagram-zoom.test.mjs`): steps and limits, Fit by width or by the pane's height, back as drawn. (zoom in and out steps, *Fit* from the box and the pane) are checked only
  through the web app. A unit test with a stand-in diagram would cover the plugin's pane too.
- **T4 (low), fixed: no automated accessibility check.** `tools/a11y-check.mjs` runs axe-core over the web app (with axe-core installed); its first findings are in step 6. Not yet in the release checks: it fails until step 6 is done. An axe-core pass in `web-check.mjs` would catch missing labels and
  contrast as they creep in; it needs a dependency (with D2). Step 6 covers it by hand first.

Step 6, accessibility (4 December 2026), with `tools/a11y-check.mjs` (axe-core, WCAG 2.1 A and AA and 2.2 AA, desktop
and narrow, menus and panel open) and a keyboard walk through the page:

- **A1 (serious), fixed: the model's text shut keyboard users in.** Tab indents, and *Esc then Tab* to leave was in
  Help but never written. Now it works (web-check).
- **A2 (serious), fixed: buttons' spoken names didn't contain their words** (50 elements: *Code*, the menu items,
  the switches, Report, Tools, the zoom %, the STRIDE letters). `tmNameFor` (`a11y.js`) puts the words first and the
  tip after ("Code: show the model's text"), in both builds (test).
- **A3 (serious), fixed: too little contrast**: the zoom % and buttons (faded to 35%), the web app's line numbers,
  and its red Delete button (4.2:1). The zoom buttons are now quiet by their see-through background and muted
  borders, their text always readable; line numbers use the muted colour; Delete is a darker red.
- **A4 (moderate), fixed: small targets.** The switches, Report and the zoom buttons were 21 px high; now at least
  24 by 24 (WCAG 2.2), and 32 on a touch screen.
- **A5 (moderate), fixed: the diagram couldn't be used from the keyboard.** `keyboard-parts.js`: wherever a click opens something (the web app; Obsidian while editing), the diagram's boxes, zones and arrow labels and the register's rows are in the tab order as buttons named by what they show, with a focus ring, and Enter or Space opens them (web-check). Was: A box, zone, arrow or threat ID is opened
  only by clicking it; a keyboard user can reach the same things through the text, *Model* (zones, controls,
  scenarios, problems) and *Add*, but not an element's or flow's form, nor a threat's from the register. Making the
  register's rows focusable (Enter opens the threat) is small; the diagram's boxes would need Pele's SVG made
  focusable, which is larger.

`a11y-check.mjs` now finds nothing; it can join the release checks once axe-core is in a `package.json` (D2).

## Released

- **Published on GitHub** (27escape/threat-model-obsidian): 0.1.0, 0.2.0, 0.2.1, 0.2.2 and 0.2.3. 0.2.0 dropped the `.flow` kind
  names and added default icons, the untrusted-zone shield and the padlock on sensitive data; 0.2.1 fixed the settings
  page (only the first three settings showed in 0.2.0; now tested) and gave `.threat` tabs the plugin's own icon,
  `shield-half`.
- **In Obsidian's community plugin list** since 0.2.0: https://community.obsidian.md/plugins/threat-model (review
  passed). The listing shows no plugin icon; the plugin's own icon (`shield-half`) is on the tab of a `.threat` file.
- **0.2.2** (`docs/release-notes/0.2.2.md`): the AI skill (`skills/threat-model/`, idea 11), the web app (idea 12,
  first stage, live on GitHub Pages: `.github/workflows/pages.yml` publishes it for each release tag), the starter
  model without warnings, and icon names that survive Lucide's renames.
- **0.3.2 (released 26 November 2026, and in the community list)** (`docs/release-notes/0.3.2.md`): the *Tools* menu (Edit, Report and the web app's exports), icon suggestions, a calmer bar with floating zoom buttons. First release with the workflows on Node 24.
- **0.3.1 (released)** (`docs/release-notes/0.3.1.md`): scenarios on every view, zoom buttons, nested-zone ratings, the web app page attached to releases and in `web/`, and the skill writing scenarios.
- **0.3.0 (released)** (`docs/release-notes/0.3.0.md`): editing from the diagram in Obsidian (the *Edit* switch and the Threat model editor in the right sidebar, with Add and Model menus, undo and redo, problems, *Show in text*, *Open in the web editor*); zones on the Structure view; a flow to a new element; deleting a box takes its flows.
- **0.2.3 (released):** point and click for elements, zones, flows
  and controls; then adding elements, flows and scenarios from forms (*Add*, *Model*), undo and redo, line numbers
  and errors that go to their line, a problems list, *Show in text*, the report shown in the page (print or save as
  PDF), pictures (SVG, PNG), the threat register as CSV, a share link with the model in it, earlier versions in the
  browser, full screen, Help with the language reference and keyboard shortcuts, and every overlay closing with Esc,
  a click outside or its ✕. Release notes: `docs/release-notes/0.2.3.md`, with the plugin's fix for diagrams not drawn when another plugin's Markdown post-processor throws (Embedded Code Title 0.5.5); release with `tools/release.sh 0.2.3`.

## Decided

- **Point and click in Obsidian** (24 November 2026, built for 0.3.0): the editor panel in the right sidebar, an *Edit*
  switch on each block (off unless turned on), with the problems list, *Show in text* and *Open in the web editor*;
  the editor's own undo as well as Obsidian's. How it went, in stages: [`docs/editor-in-obsidian.md`](editor-in-obsidian.md);
  how it works: `docs/architecture.md`.
- **Web app first, then point-and-click in Obsidian** (ideas 9 and 12). Built: the web app's first
  stage (diagrams, text, the models menu, export), the edit engine (`edit.js`, `edit-threat.js`) and point and click
  in the web app for threats (rated by likelihood × impact, a risk tag or a CVSS vector), elements, zones (with new zones), flows and controls (`threat-form.js`, `web/edit-panel.js`,
  `web/item-forms.js`, `web/item-edits.js`). Since then: adding elements, flows and scenarios (`web/add-edits.js`, `web/panel-more.js`).
  Not yet: the panel in
  Obsidian (held back for now: move `item-edits.js` into the engine when it comes). One repo, one build
  with a second file list. Order: a standalone page (text editor, live diagrams, threat register, export as a
  `.threat` file or a `threat` code block, report as Markdown); then an edit engine (source positions; change, add or
  remove one statement, keeping comments and layout) as a plain module; then point-and-click forms in the page; then
  the same engine and forms in Obsidian (forms draw into any container, styled with Obsidian's CSS variable names).
  The page offers example models to try (Newsletter sign-up, Customer portal sign-in, Online shop), and keeps the
  user's own, named, in the browser's local storage, with download and open to move them in and out. Nothing is sent
  anywhere. Its limits are stated in the page (an *About* panel, and a one-line note by *My models*) and in a README
  section: models stay in one browser on one device, clearing site data or a private window loses them, *Download*
  is the backup, and it is best used from its web address (GitHub Pages) rather than opened from disk.

- **Rating threats:** one way per threat. Likelihood × impact is the main way (with a residual rating after controls);
  a risk tag (`#high`) is the quick way; a CVSS vector is only for a threat that is a known vulnerability. `score = …`
  from the `.flow` format is still read, with a warning. A threat rated more than one way gets a warning.
- **The `.flow` kind names** (`io`, `function`, `database`, `boundary`) are gone; a model using one gets an error that
  names the word to write.
- **Closed threats** (mitigated, accepted, transferred) colour nothing, and their IDs are struck through. The plugin
  never closes a threat itself: when all of an open threat's controls are in place it only suggests doing so.
- **"Threat register"** is the name for the list of threats everywhere (under each diagram and in the report); the
  **risk matrix** is the grid of likelihood against impact, a different thing.
- **Dropped:** a numeric trust level on zones and information value on elements and data (stride-plantuml's
  `$TrustValueRatio`, "idea C"). The revised rating covers what was wanted from it.
- **Default icons** (the *Default icons* setting, on; `icon = "none"` for one element): a person is `user`; otherwise
  a known word in `technology` (`TM_TECH_ICONS` in `icons.js`), then the kind: external `building-2`, store
  `database`, queue `list-ordered`. Systems, containers and components have none; the language reference suggests
  some. The Data flow view also marks untrusted zones with `shield-alert` after the title and sensitive data with 🔒
  (text, so it survives copying); the same setting turns those off. Portable data-flow diagrams style zones with
  `classDef tmZone`, not `style`, because `style` on a subgraph drops its other classes (the icon).

## Ideas to consider

Reviewed with Kevin on 25 November 2026, one by one. Held ideas want a conversation before any work.

### To investigate

1. **A set's open threats outside the web app:** the front page's risk grid, model counts and the threats that matter
   most, written into a set's index by the toolkit (`summary`) and drawn in a note by the plugin (a `threat-set`
   block). Today only the web app shows them, so on GitHub or in a vault they are missing without a word. The request,
   with what can be reused and when it is done: [`docs/set-summary.md`](set-summary.md).
2. **Bug: a stray `rgba(128,128,128,0.08)` in the Sequence view** before a zone's title, when the title ends with a
   closing bracket. `zone c "Cloud (private)"` shows it; `"Cloud (private"`, `"Cloud, private"` and `"Cloud"` don't.
   Seen in the web app, which draws with Pele; not tried in Obsidian. The line is `box rgba(128,128,128,0.08) <title>`
   in `sequence.js`, so the colour is probably read as reaching to the last `)`. To try: writing the title's brackets
   as Mermaid entities, there only. Needs a test with a title ending in `)`.
3. **A clearer warning for SMTP sent over TLS:** `protocol = "SMTP"  encrypted = true` warns that SMTP isn't encrypted
   and suggests HTTPS or TLS, so people lose the word SMTP. `"SMTP with TLS"` and `"SMTPS"` already work: name one of
   them in the warning (and the same for IMAP and LDAP), and in `docs/language.md`. `"STARTTLS"` alone isn't
   recognised as encrypted (`TM_ENCRYPTING` in `rules.js`): decide whether it should be.
4. **`threat-modelling check` doesn't mention findings:** it can say "no problems" while the web app's problems list
   shows many, because it reports errors and warnings only. That is what its help says, but it surprises people. Add a
   line with the number of findings for each model, or a `--findings` flag that lists them, without changing the exit
   code (`tmFindings` in `rules.js`, added to `names` in `src/cli/engine.mjs`).

### Held for the future

1. **Filters on a busy diagram:** only threats of high risk and above, or of one STRIDE category. Scenarios, the
   footprint of one threat and the *Threats* switch cover much of it for now.
2. **References on threats:** CWE or CAPEC numbers and ticket links (`refs = […]`), shown as links in the register,
   the report and the CSV, with a field in the threat form. No requirement yet.
3. **Data assets as things of their own:** each piece of data declared once (how confidential, how important its
   integrity) and referred to from flows and stores, so the model knows where each travels; today sensitive data is
   marked with hashtags. A language change, one to two days. Kevin wants to understand how it affects things first:
   start with a short note showing a model both ways, and what changes in the diagrams, report and findings.

### No longer required

- **A compact sequence diagram in saved reports:** *Compact*, the zoom buttons and one scenario at a time cover long
  diagrams.
- **A left-to-right layout option:** zoom, *Fit* and scenarios do the job.
- **What changed since the last report:** models live in git (GitHub or similar), whose history shows what changed;
  the diagrams are the point of reference.
- **A command-line tool for diagrams and reports:** the web app exports pictures, the register and the report.

### Done

- **Click through between models** (after 0.5.0): a box whose `link` names another note is ringed in a dashed accent
  line, in a note and in a `.threat` file as in the web app (`linked.js`, shared): a click opens that note (Ctrl-click
  in a new tab; while editing, only Ctrl-click, as a click opens the box's panel), hovering shows it with *Page
  preview*, and the editor's panel has *Open*. The web app since 8 December 2026.
- **Toggle comments with Ctrl+/ (Cmd+/ on a Mac)** (after 0.5.0): `// ` on the line, or every line selected, or taken
  away when they all have it (`comment.js`, shared). In the web app's text (its own undo step, and in Help's
  shortcuts), in the `.threat` file view, and inside a threat block in a note, where Obsidian's own *Toggle comment* (whatever its hotkey) does it, wrapped
  while the plugin is on, and still comments with `%%` outside threat blocks (its hotkey runs before an editor keymap,
  so a keymap alone wasn't enough: Kevin found `%%default_view%%`); also the command *Toggle comment in a threat
  model*.
- **Icon suggestions in the editor's Icon field** (after 0.3.1): both builds, the technology's icon first
  (`edit/icon-suggest.js`; Obsidian's suggestion list in `obsidian-ui.js`, a small list in `web/icon-suggest.js`).
- **The web app's export options in the plugin** (after 0.3.1): the block's **Tools** menu (`block-menu.js`) holds Edit,
  Report, *Download as .threat file* (from a note) or *Copy as code block* (from a `.threat` file), *Copy a link to
  share*, *Open in the web editor*, SVG and PNG pictures and the CSV register (`export-files.js`, shared with the web
  app), downloads through the computer's save dialog (not on mobile).
- **Trust zones in the Structure view:** 0.3.0 (nested-zone ratings in 0.3.1).
- **A visual editor for threats, controls and elements:** the web app in 0.2.3, Obsidian in 0.3.0 (the Threat model
  editor). An out-of-scope flag on single elements wasn't built; a model's `scope` and `out_of_scope` describe it.
- **CSV export of the threat register:** in the web app, and in the plugin (below).
- **An AI skill to draft models from a photo or a description:** `skills/threat-model/`, 0.2.2; scenarios and nested
  zones in 0.3.1.
- **A standalone web app:** https://27escape.github.io/threat-model-obsidian/, since 0.2.2; also attached to each
  release and committed as `web/threat-modelling.html`.

## Checks to run

- Always: `node tools/build.mjs`, `node --test test/*.test.mjs`, `node tools/check.mjs`.
- After changing what is drawn, or the colouring of drawn diagrams (`stride-colour.js`, `icon-draw.js`,
  `id-links.js`): `npm ci && node tools/dom-check.mjs` (the second colouring pass must
  change nothing; once it didn't, and Obsidian hung) and `node tools/render-check.mjs`.
- On every commit, `.githooks` refuses a private name in a file or the message (`tools/private-words.mjs`; run it alone
  to check every tracked file). The names are in `.private-words`, one to a line, which git ignores, so each copy of
  the repository needs its own, and `git config core.hooksPath .githooks` once (`tools/setup-repo.sh` does it).
  It can't read pictures: look at those yourself.
- After changing an example in `docs/language.md`: `npm ci && node tools/doc-images.mjs`.

## Known limits

- Nothing tests drawing inside Obsidian itself. Pele (`render-check.mjs`) and a browser (`dom-check.mjs`) come close,
  but Obsidian's own version of Pele can behave differently: it wraps sequence-diagram text and ignores an `init`
  directive that turns that off, which is why no note sits over a single participant. Check new drawing work in the
  sample vault before releasing.
- Obsidian draws a diagram only once it is scrolled into view, so anything done to drawn diagrams watches for them
  (a `MutationObserver`) rather than running once.
- In Live Preview, Obsidian runs no post-processors on a note's own diagrams; `diagram-editor.js` covers that.
- Page preview (hovering over a link) needs Ctrl (Cmd on a Mac) in Live Preview.
