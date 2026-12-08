# threat-modelling

The command-line toolkit for [Threat Modelling](https://github.com/27escape/threat-model-obsidian): check a folder of
model notes, keep each note's link to the [web app](https://27escape.github.io/threat-model-obsidian/) current, and see a
folder of models as one page in your browser.
It uses the plugin's own engine, so a model reads here exactly as it does in Obsidian and in the web app.

```sh
npx threat-modelling check docs/threat-model
npx threat-modelling links docs/threat-model
npx threat-modelling view docs/threat-model --open
```

- **check** `<folder>` `[--no-links]`: each model builds with no errors or warnings; every `[[…]]` link names a
  note in the folder; no threat appears in two models; each Markdown note's link to the web app, and the README's
  link to the whole set, is current (`--no-links` skips those). Exit code 1 when there are problems, so it can run in CI.
- **links** `<folder>` `[--check]`: adds "Open this model in the web app" under each Markdown note's title, and the
  link itself at the end of the note; and, when the folder has a README, "Open the whole set in the web app": one
  link with every model in it, which opens the set's front page. It refreshes links whose models have changed;
  `--check` only lists stale ones. On GitHub, a reader then needs nothing but the links.

- **view** `<folder>` `[--out FILE]` `[--name NAME]` `[--open]`: writes one page, the web app itself, with the
  folder's models and its README built in. It opens on the set's front page (the README, the models, one risk grid
  of the open threats, the threats that matter most) with every diagram drawn as on the website, and links between
  the models to click through. The page goes in the system's temporary folder unless `--out` names a file, and its
  path is printed; `--open` opens it in the browser (`$BROWSER` if set; on WSL, `wslview` or Windows' own). Nothing
  in it reaches the network. In the page, the set can be saved as your own, in that browser.

A model note is a Markdown note with a ` ```threat ` block (the first one counts), or a `.threat` file. The link
carries the model after the `#`, which a browser never sends to a website; it does stay in the browser's history.

Needs Node 22 or later. No dependencies, and no network access.
