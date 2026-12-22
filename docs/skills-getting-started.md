# Getting started with the AI skills

Two skills (instructions an AI such as Claude follows) come with Threat Modelling. They are written to the open [Agent Skills](https://agentskills.io/) standard, so other AI coding agents can use them too (see [Other AI agents](#other-ai-agents)):

| Skill | What it does | Ask it, for example |
| --- | --- | --- |
| [`codebase-model`](../skills/codebase-model/SKILL.md) | Reads a repository and drafts a small set of linked models of it: the context it sits in, each part that is deployed, and how it is built and released. Threats too, if you ask for a security review. | "Analyse this codebase", "threat-model this repository" |
| [`threat-model`](../skills/threat-model/SKILL.md) | Drafts one model from a photo of a whiteboard or diagram, or from you describing the system. | "Turn this whiteboard photo into a threat model" |

Install both: `codebase-model` uses `threat-model` for the language. What they write is always a **draft for a person to check**, with the questions only the owner can answer at the top of each note.

You don't need Obsidian. The models are Markdown notes in the repository, read on GitHub or in the [web app](https://27escape.github.io/threat-model-obsidian/); the toolkit (below) checks them and shows a set of them as one page.

## 1. Check Node.js and npm

The skills check, link and show models with the toolkit, `npx threat-modelling`, which needs **Node.js 22 or later**. Nothing else to install: `npx` fetches the toolkit when it runs, and comes with npm, which comes with Node.

Open a terminal (macOS: *Terminal*; Linux: your usual terminal; Windows: PowerShell, or a WSL terminal if you work in WSL) and run:

```sh
node -v        # v22.0.0 or later
npm -v
npx --version
```

The same commands work on all three. If `node` isn't found, or is older than v22, install the current LTS (long-term support) version:

| | Simplest | With a version manager (switch versions without admin rights) |
| --- | --- | --- |
| **macOS** | The installer from [nodejs.org](https://nodejs.org/), or [Homebrew](https://brew.sh/): `brew install node` | [nvm](https://github.com/nvm-sh/nvm): `nvm install --lts` |
| **Linux** | [nodejs.org](https://nodejs.org/en/download) lists the package for your distribution. The `nodejs` in Debian's or Ubuntu's own repositories is often too old: check `node -v` after installing | [nvm](https://github.com/nvm-sh/nvm): `nvm install --lts` |
| **Windows** | The installer from [nodejs.org](https://nodejs.org/), or `winget install OpenJS.NodeJS.LTS` | [nvm-windows](https://github.com/coreybutler/nvm-windows): `nvm install lts`, then `nvm use lts` |
| **WSL** | As Linux: WSL has its own Node, separate from Windows' | [nvm](https://github.com/nvm-sh/nvm): `nvm install --lts` |

Open a new terminal afterwards, so it finds the new `node`, and run the three commands again.

**npm up to date:** `npm install -g npm@latest`. With Node from a version manager, or on Windows, that is all; with Node installed system-wide on macOS or Linux it may need `sudo` in front.

Then try the toolkit, and check you have the latest:

```sh
npx --yes threat-modelling@latest --version   # the version it ran
npm view threat-modelling version              # the latest on npm: the two should match
npx threat-modelling@latest --help
```

`@latest` makes `npx` fetch a newer version rather than use one it has cached. In CI, name a version instead (`threat-modelling@0.5.1`), so a new release can't change your pipeline unseen.

## 2. Add the skills to Claude, or another AI

### Claude Code: straight from GitHub

The repository is a Claude Code plugin marketplace. In a Claude Code session, run these two commands one at a time:

```text
/plugin marketplace add 27escape/threat-model-obsidian
/plugin install threat-modelling@threat-modelling
```

From the `/plugin` menu instead: **Marketplaces → Add marketplace**, and when it asks for the source, type only `27escape/threat-model-obsidian`; then find *threat-modelling* under **Discover** and install it. Run `/reload-plugins`, or start a new session, before using the skills.

Or from your shell: `claude plugin marketplace add 27escape/threat-model-obsidian`, then `claude plugin install threat-modelling@threat-modelling`.

- Both skills arrive together, named `threat-modelling:codebase-model` and `threat-modelling:threat-model`. Claude uses them when a request fits; you can also type `/threat-modelling:codebase-model`.
- **Updates:** `/plugin marketplace update threat-modelling` fetches the latest from GitHub, or turn on auto-update for the marketplace under **Marketplaces** in `/plugin`.
- Without a GitHub SSH key, set `CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` before starting Claude Code, so the clone uses HTTPS: `export CLAUDE_CODE_PLUGIN_PREFER_HTTPS=1` on macOS and Linux, `$env:CLAUDE_CODE_PLUGIN_PREFER_HTTPS = "1"` in PowerShell.
- To share it with everyone working in one repository: `claude plugin marketplace add 27escape/threat-model-obsidian --scope project` there, and commit the `.claude/settings.json` it writes.

### Claude Code: by hand

**One zip, with examples.** Each release has [`threat-modelling-skills.zip`](https://github.com/27escape/threat-model-obsidian/releases/latest/download/threat-modelling-skills.zip): both skills, each with examples the AI can learn from (the sample models and step-by-step guide for `threat-model`; a finished set of models of this repository for `codebase-model`), and this page. Unzip it into your skills folder, for you (`~/.claude/skills/`) or for one repository (`.claude/skills/` in it):

```sh
unzip -o threat-modelling-skills.zip -d ~/.claude/skills/
```

In PowerShell: `Expand-Archive threat-modelling-skills.zip -DestinationPath $HOME\.claude\skills -Force`. To update, unzip the latest over it.

**Or from a clone**, copy the two folders (without the examples) into your skills folder:

```sh
git clone --depth 1 https://github.com/27escape/threat-model-obsidian.git
cp -r threat-model-obsidian/skills/codebase-model threat-model-obsidian/skills/threat-model ~/.claude/skills/
```

In PowerShell, the last line is `Copy-Item -Recurse threat-model-obsidian\skills\codebase-model, threat-model-obsidian\skills\threat-model $HOME\.claude\skills\`.

To update, pull the clone and copy them again.

### Claude on the web, desktop or Cowork: upload them

claude.ai takes a skill as a zip with the skill's folder at its top level (`codebase-model/SKILL.md`, not a bare `SKILL.md`). From a clone, as above:

```sh
cd threat-model-obsidian/skills   # macOS and Linux
zip -r ../../codebase-model.zip codebase-model
zip -r ../../threat-model.zip threat-model
```

In PowerShell: `Compress-Archive -Path skills\codebase-model -DestinationPath codebase-model.zip` (and the same for `threat-model`).

Then in Claude, **Customize → Skills**, upload each zip and turn it on. Skills you upload are yours alone: on a Team or Enterprise plan you can share them with colleagues if an owner has turned sharing on, or an owner can provision them for everyone. Skills on your Claude account also load in Claude Code when you sign in with the same account.

To update, make the zips again from a fresh pull and upload them over the old ones.

### Other AI agents

Most AI coding agents read the same `SKILL.md` folders: OpenAI's Codex, GitHub Copilot (including in VS Code), Google's Gemini CLI, Cursor, JetBrains' Junie, Goose and OpenCode among them. The toolkit works the same whichever AI runs it.

**One command for all of them:** the [`skills`](https://github.com/vercel-labs/skills) command (from Vercel Labs, not part of Threat Modelling) copies the skills into each agent it finds on your machine:

```sh
npx skills add 27escape/threat-model-obsidian
```

**Or unzip the skills zip, or copy the two folders** (as in *Claude Code: by hand*, above), into the agent's skills folder:

| Agent | In one repository | For you |
| --- | --- | --- |
| OpenAI Codex | `.agents/skills/` | `~/.codex/skills/` |
| GitHub Copilot | `.github/skills/` (it also reads `.claude/skills/`) | `~/.copilot/skills/` |
| Gemini CLI | `.gemini/skills/` | `~/.gemini/skills/` |
| Cursor | `.cursor/skills/` | `~/.cursor/skills/` |

Agents move these folders now and then: if a skill isn't picked up, check the agent's own documentation.

**Chat products without skills** (ChatGPT, the Gemini app, Copilot in the browser): paste the skill's `SKILL.md` into a project's or custom assistant's instructions, and attach your photo, description or code. Their sandboxes usually can't reach npm, so the models are checked in the [web app](https://27escape.github.io/threat-model-obsidian/) instead, and they can't read a whole repository as a coding agent can: `threat-model` works well there, `codebase-model` less so.

**Private or local models:** Codex, Goose and OpenCode can run against a model on your own hardware, so the code never leaves your network. `codebase-model` is long and reads a lot of code, so it needs a capable model; try `threat-model` on a small example first.

The skills ask their questions with a question tool where there is one, otherwise as a numbered list, and show a set of models as a Claude artifact or, in a terminal, by opening the page in your browser.

## 3. Check the AI can run the toolkit

Where the AI runs commands matters:

- **Claude Code, and other coding agents in a terminal or editor** (Codex, Gemini CLI, Copilot, Cursor): on your own machine, so step 1 covers it.
- **Claude on the web, desktop or Cowork:** in its own sandbox, which needs *Code execution* turned on and network access to npm's registry (`registry.npmjs.org`). Your organisation's owner controls both in the admin settings.

Ask it, before anything else:

> Run `node -v` and `npx --yes threat-modelling@latest --version`, and tell me what you get.

If it can't run the toolkit, the skills still work: the AI checks each model in the [web app](https://27escape.github.io/threat-model-obsidian/) instead. But the notes get no links to the web app and there is no page of the whole set, so it is better to fix it first.

## 4. The first run

1. **Open the repository** in Claude Code, or attach its folder to a Claude project.
2. **Start with little detail:** "analyse this codebase". The skill does a quick read-only scan and hands back a prompt to start the real work: what it is, a proposed set of models, the questions it can already see, where the results could go. Edit the prompt and send it.
3. **Answer its questions.** It asks before reading much code: architecture only or threats too; which parts; **where to store the results** (beside the code in `docs/threat-model/`, a private folder, or only in the chat); whether to commit them. On a later run it offers to reuse your earlier answers.
4. **Mind whose code it is.** What the skill reads goes to the AI service it runs on, so for code that isn't yours or public it asks first whether you may share it. A client's or employer's code is modelled somewhere private, never in a public repository, and the models should carry no secrets, keys, internal host names or personal data. Check that they don't.
5. **Let it play the plan back** before it writes, and correct it there: that is the cheapest moment.

It finishes with a folder of notes and a README, runs `links` and `check` on them, and offers you a page of the whole set to look through.

## 5. Read the result

- `npx threat-modelling view docs/threat-model --open`: every model as one page in your browser, opening on a front page with the README, a risk grid across the set, and the threats that matter most. Nothing leaves your machine.
- On GitHub: the README's *Open the whole set in the web app* link, and each note's *Open this model in the web app*.
- `npx threat-modelling check docs/threat-model`: errors, warnings, links that lead nowhere, a threat in two models, stale links. It exits with 1 when there are problems, so it can run in CI.
- After changing a model: `npx threat-modelling links docs/threat-model`, in the same commit.

## 6. Tell us how it went

The skills improve from real runs. While it runs, note:

- questions you couldn't answer or didn't understand, and any jargon;
- what it got wrong about the code, and what it missed;
- how long it took;
- whether you could open and read the result without Obsidian;
- which threats were useful, and which were noise.

Send these, with the folder of models if you can share it, to the maintainer, or open an [issue](https://github.com/27escape/threat-model-obsidian/issues).
