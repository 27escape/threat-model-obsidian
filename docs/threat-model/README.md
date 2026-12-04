# Threat models of Threat Modelling

The plugin and its web app, modelled in their own language: four linked models, each small enough to read, each
answering one question. Open this folder in Obsidian with the plugin, or paste a model into the
[web editor](https://27escape.github.io/threat-model-obsidian/).

| Model | The question it answers | Best view |
| --- | --- | --- |
| [1 Context](1%20Context.md) | What does it touch, and where does trust change? | Structure, *Context* |
| [2 Plugin](2%20Plugin.md) | What does the plugin read, draw and write inside Obsidian? | Structure, *Component* |
| [3 Web app](3%20Web%20app.md) | What does the page read from outside, and what does it keep? | Data flow |
| [4 Release and supply chain](4%20Release%20and%20supply%20chain.md) | How does code become what users install? | Data flow |

Each is a draft (`status = "draft"`), read from the code, `docs/architecture.md`, the workflows and the code review
in `docs/status.md`, at 0.4.0. Each lists its questions for the owner at the top. Keep them with the code: when a
change adds a part, a flow or a way in, change the model in the same commit, and the diff shows what changed.

## How they were made

A trial of drafting models from a code base, to learn what a skill for it needs. The steps:

1. **Inventory:** what runs where, from `tools/files.json` (the two builds and their files), `manifest.json`,
   `package.json`, `.github/workflows/` and `tools/release.sh`.
2. **The edges:** every way in or out, from the code and its rules: `tools/check.mjs` (no network; only two files
   write notes), the web app's Content-Security-Policy, the share link and `#example=` readers, opened files,
   browser storage, downloads, the clipboard, and the release pipeline's network steps.
3. **Split by question,** not by size: context first, then one model per deployable thing (plugin, web app), then
   the pipeline that builds them. At most a dozen boxes each; components only where the risk is.
4. **Zones from trust, not from folders:** the user's computer, the page's sandbox, GitHub, the open internet.
5. **Threats from what is known:** the code review's findings (fixed ones as mitigated, with what fixed them), the
   controls that exist (checks, tests, attestation, the lockfile), and STRIDE per part for the rest.
6. **Checked by the plugin itself:** each model builds with no errors or warnings; the findings left are questions.

## What we learnt, for a skill

- **A code base has more edges than a picture shows.** The useful sources were the rules the code enforces
  (`check.mjs`, the CSP) and the files that list what is built (`files.json`, `package.json`), more than reading
  every source file.
- **Existing documents carry most of the meaning:** `architecture.md` gave the containers; the code review gave the
  threats and their controls. A skill should look for these first.
- **Mark what is confirmed and what is assumed,** and ask: two controls here (two-factor sign-in, an SSH key
  passphrase) can't be known from code at all.
- **The model language tripped twice,** both caught by the plugin: an element and a scenario can't share an ID, and
  a flow that only *reads* from a store must point from the store, or the rules take it for a write.
- **Local hand-offs need care:** a flow between two parts on the same computer, put across a zone boundary, raises
  "is it encrypted?" findings that don't help. Zones should follow trust, and one zone for a computer was clearer.
- **Links between models** (`link = "[[…]]"`) make the set navigable, but they show only in the report today, not as
  a click on the diagram.
