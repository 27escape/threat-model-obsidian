# threat-modelling

The command-line toolkit for [Threat Modelling](https://github.com/27escape/threat-model-obsidian): check a folder of
model notes, and keep each note's link to the [web app](https://27escape.github.io/threat-model-obsidian/) current.
It uses the plugin's own engine, so a model reads here exactly as it does in Obsidian and in the web app.

```sh
npx threat-modelling check docs/threat-model
npx threat-modelling links docs/threat-model
```

- **check** `<folder>` `[--no-links]`: each model builds with no errors or warnings; every `[[…]]` link names a
  note in the folder; no threat appears in two models; each Markdown note's link to the web app is current
  (`--no-links` skips that). Exit code 1 when there are problems, so it can run in CI.
- **links** `<folder>` `[--check]`: adds "Open this model in the web app" under each Markdown note's title, and the
  link itself at the end of the note; refreshes links whose model has changed. `--check` only lists stale ones.

A model note is a Markdown note with a ` ```threat ` block (the first one counts), or a `.threat` file. The link
carries the model after the `#`, which a browser never sends to a website; it does stay in the browser's history.

Needs Node 22 or later. No dependencies, and no network access.
