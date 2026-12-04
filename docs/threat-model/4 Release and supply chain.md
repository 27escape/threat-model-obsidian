How code becomes what users install: the maintainer's machine, GitHub, its Actions, npm, the release, Pages and Obsidian's community list. Open it in the **Data flow** view, with the *Cut a release* and *Deploy the web app* scenarios.

A draft, read from the code at 0.4.0 (see [the index](README.md)); a person still has to check it.

**Questions for the owner:**

- Two-factor sign-in on GitHub and a passphrase on the SSH key (RC4): confirm, then mark implemented.
- R4T2 (a compromised package) is lowered by the lockfile but not closed: a package can be bad at the version locked. RC6 is the habit that closes the gap.

```threat
title = "Threat Modelling: release and supply chain"
owner = "Kevin Mulholland"
status = "draft"
scope = "How code becomes what users install: the maintainer's machine, GitHub, GitHub Actions, npm, the release, Pages and Obsidian's community list."
out_of_scope = ["GitHub's, npm's and Obsidian's own security"]
assumptions = ["Read from tools/release.sh, .github/workflows/ and package.json at 0.4.0", "One maintainer; no outside pull requests are merged without review"]
description = `From a commit to a user's Obsidian and browser. The plugin and the web app themselves are in [[2 Plugin]]
and [[3 Web app]]; back to [[1 Context]].`
default_view = "dataflow"

zone machine "Maintainer's computer (WSL)" { trust = "trusted" }
zone github "GitHub" { trust = "restricted" }
zone internet "Internet" { trust = "untrusted" }

person dev "Maintainer" { zone = machine }
container releasesh "tools/release.sh" { zone = machine  technology = "bash" description = "Checks, tests, lint, version, build, tag, push, publish" }

store repo "Repository" { zone = github  technology = "git" }
container actions "Release workflow" { zone = github  technology = "GitHub Actions" description = "Builds, tests, attests and drafts the release" }
container pagesflow "Web app workflow" { zone = github  technology = "GitHub Actions" description = "Builds the page and deploys it to Pages" }
store release "GitHub release" { zone = github  description = "main.js, manifest.json, styles.css, threat-modelling.html, attested" }
external pages "GitHub Pages" { zone = github }

external npm "npm registry" { zone = internet  description = "Pele, Lucide (and, for checks, Playwright, axe-core, ESLint)" }
external community "Obsidian community list" { zone = internet }
external users "Users' Obsidian and browsers" { zone = internet }

dev -> releasesh "Runs a release"
releasesh -> repo "Pushes main, the branch and the tag" {
  protocol = "SSH"
  authenticated = true
  threat R4T1 "Someone with the maintainer's GitHub account or SSH key pushes a release" #S #T {
    likelihood = 2
    impact = 5
  }
}
repo -> actions "A tag starts the release"
repo -> pagesflow "A tag starts the deploy"
npm -> actions "Pele and Lucide" {
  protocol = "HTTPS"
  threat R4T2 "A compromised package is built into the page" #T {
    likelihood = 2
    impact = 4
    residual_likelihood = 1
  }
}
npm -> pagesflow "Pele and Lucide" { protocol = "HTTPS" }
actions -> release "Drafts the release, attested" {
  threat R4T3 "A release file is swapped after it is built" #T #low {
    status = "mitigated"
    mitigation = "Each file is attested by the workflow; anyone can check it was built from this repository"
  }
}
releasesh -> release "Publishes the draft" { protocol = "HTTPS"  authenticated = true }
pagesflow -> pages "Deploys the page"
release -> community "The latest release, read by the list" { protocol = "HTTPS" }
release -> users "The plugin, installed and updated" { protocol = "HTTPS" }
pages -> users "The web app page" { protocol = "HTTPS" }

control RC1 "Tools locked by hash: package-lock.json, npm ci in both workflows (test: packages.test.mjs)" #verified { covers = R4T2 }
control RC2 "Release files attested (actions/attest-build-provenance)" #implemented { covers = [R4T2, R4T3] }
control RC3 "Pages deploys only from a release tag (github-pages environment rule)" #implemented { covers = R4T1 }
control RC4 "Two-factor sign-in on GitHub, and a passphrase on the SSH key (to confirm)" { covers = R4T1  owner = "Kevin Mulholland" }
control RC6 "Read what changes before updating a locked package" { covers = R4T2  owner = "Kevin Mulholland" }
control RC5 "Release checks before tagging: tests, check.mjs, lint (release.sh)" #implemented { covers = R4T2 }

scenario cut "Cut a release" {
  dev -> releasesh
  releasesh -> repo
  repo -> actions
  npm -> actions
  actions -> release
  releasesh -> release
  release -> community
  release -> users
}
scenario deploy "Deploy the web app" {
  repo -> pagesflow
  npm -> pagesflow
  pagesflow -> pages
  pages -> users
}
```
