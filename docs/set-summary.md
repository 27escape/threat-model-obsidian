# Show a set's open threats outside the web app

A request, written 22 December 2026 against 0.5.2. Not started. Listed in [`docs/status.md`](status.md), under *Ideas to consider*.

## The problem

A set's front page in the web app shows three useful things that are not in the files themselves: the table of models with their counts, one risk grid of every open threat, and the threats that matter most. `twDrawSet` works them out each time the page opens.

Anywhere else, they are missing:

- **On GitHub**, the README shows only what its author wrote. A reader must follow the set link to see the threats.
- **In Obsidian**, the plugin draws one model at a time. A set copied into a vault has no view of its threats as a whole, and nothing says something is missing.

Someone reading the index there could reasonably think it has no threats worth looking at.

## What I'd like

Two parts. The first is useful on its own.

### Part 1: the toolkit writes the tables into the index

```text
threat-modelling summary <folder> [--index FILE] [--wikilinks] [--check]
```

It adds or refreshes one section in the folder's index, between two markers, and leaves the rest of the file alone:

```markdown
<!-- threat-summary:start -->
## Threats that matter most
…
## Open threats
…
## The models
…
<!-- threat-summary:end -->
```

- **Threats that matter most:** every open threat rated high or critical, not just the first ten, with its rating, title, `mitigation` and a link to its model. If none is high, the ten highest. The front page's limit of ten can hide a high threat just because others score more.
- **Open threats:** the likelihood and impact grid, each threat linked to its model, then a line for any without a rating.
- **The models:** threats, open and high, for each model.
- **Where it goes:** where the markers are. The first time, after the first table in the file, or at the end if there isn't one.
- **`--index FILE`:** for an index that isn't `README.md`. In a vault, many notes called README are awkward to link to.
- **`--wikilinks`:** `[[2 Plugin\|T01]]` instead of `[T01](2%20Plugin.md)`, for a vault.
- **`--check`:** says whether the section is out of date and changes nothing, like `links --check`.

`threat-modelling check` should also report a section that is out of date, but not a missing one, so existing sets still pass.

### Part 2: the plugin draws a set in a note

A new code block, drawn live from the notes in a folder:

````markdown
```threat-set
folder = "docs/threat-model"
```
````

- With no `folder`, it uses the folder the note is in.
- It shows the same three sections, and choosing a threat opens its model's note.
- It redraws when a model in the folder changes, so it can't go out of date.
- It only reads. It never writes to a note.

## How it could be built

Most of the pieces exist:

| Need | Already there |
|---|---|
| The grid as Markdown | `tmRiskMatrix` in `src/risk-matrix.js`, used by saved reports. It takes a `link` function, so it can name threats from several models |
| The order of threats | `tmSortThreats` in `src/report.js` |
| Reading a folder of models | `readNotes` in `src/cli/notes.mjs` |
| Finding the README | `readmeOf` in `src/cli/links.mjs` |
| The front page | `twDrawSet` and `twSetGrid` in `src/web/set-view.js` |

A new shared file, say `src/set-summary.js`, could work out the figures once. The toolkit, the front page and the plugin would then agree. The functions the toolkit needs must be added to `names` in `src/cli/engine.mjs`.

## Things to watch

- **The front page would show everything twice**, because it draws the README and then its own tables. It should leave out the marked section, as `twWithoutLinks` does for links.
- **The set link carries the README.** Leave the section out of what the link carries, or refreshing it would make the link out of date and longer. If it stays in, `summary` must run before `links`.
- **The grid's colours** use `tm-cell` classes, which GitHub removes. The Markdown needs something that shows without them, such as a symbol for each risk level with a line saying what they mean.
- **Titles and mitigations go into table cells**, so `|`, line breaks and Markdown in them must be escaped.
- **`mitigation` can be long.** Shorten it in the table; the model has it in full.
- **The index may have been edited since.** Write only between the markers. If only one marker is found, stop and say so.

## Done when

- [ ] `summary docs/threat-model` adds the section to this repository's own README, and a second run changes nothing.
- [ ] Text outside the markers is exactly as it was, including line endings.
- [ ] Changing a threat's rating makes `summary --check` and `check` report the section as out of date.
- [ ] The counts match the web app's front page for the same set.
- [ ] The front page shows each section once.
- [ ] Links work on GitHub, and with `--wikilinks` in Obsidian, where file names have spaces.
- [ ] A set with no open threats says so instead of showing empty tables.
- [ ] A title containing `|` or `[[` doesn't break a table.
- [ ] Unit tests for the figures and the writing; a sample vault note for `threat-set`.
- [ ] The toolkit's README, `docs/language.md` and `skills/codebase-model/SKILL.md` describe it. The skill runs `summary`, then `links`, after writing the models.

## Suggested order

1. Move the figures into a shared file, with no change to what the front page shows.
2. Add the `summary` command and the check.
3. Update the skill to use it.
4. Add the `threat-set` block.

Steps 1 to 3 fix GitHub, and any set copied to a vault as well. Step 4 is what stops the tables going out of date in Obsidian.
