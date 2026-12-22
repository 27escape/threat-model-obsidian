[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

How code becomes what users install: the maintainer's machine, GitHub, its Actions, npm, the release, Pages and Obsidian's community list. Open it in the **Data flow** view, with the *Cut a release* and *Deploy the web app* scenarios.

A draft, read from the code at 0.4.0 and added to at 0.5.2 (see [the index](README.md)); a person still has to check it.

**Questions for the owner:**

- Two-factor sign-in on GitHub and a passphrase on the SSH key (RC4): confirm, then mark implemented.
- R4T2 (a compromised package) is lowered by the lockfile but not closed: a package can be bad at the version locked. RC6 is the habit that closes the gap. `npm ci` also runs in the job that can write releases and make attestations: is it worth a job of its own?
- Are `main` and the release tags protected on GitHub? It doesn't show in the repository.

```threat
title = "Threat Modelling: release and supply chain"
owner = "Kevin Mulholland"
status = "draft"
scope = "How code becomes what users install: the maintainer's machine, GitHub, GitHub Actions, npm, the release, Pages and Obsidian's community list."
out_of_scope = ["GitHub's, npm's and Obsidian's own security"]
assumptions = ["Read from tools/release.sh, .github/workflows/ and package.json at 0.4.0, and the npm workflow added after it; the workflows, hooks and skills again at 0.5.2", "One maintainer; no outside pull requests are merged without review"]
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
container npmflow "npm workflow" { zone = github  technology = "GitHub Actions" description = "Builds the toolkit from a published release's tag and stages it on npm, for the maintainer to approve" }
store release "GitHub release" { zone = github  description = "main.js, manifest.json, styles.css, threat-modelling.html, threat-modelling-skills.zip, attested" }
external pages "GitHub Pages" { zone = github }

external npm "npm registry" { zone = internet  description = "Pele, Lucide (and, for checks, Playwright, axe-core, ESLint); the toolkit, threat-modelling" }
external community "Obsidian community list" { zone = internet }
external users "Users' Obsidian and browsers" { zone = internet }
external toolusers "Toolkit users" { zone = internet  description = "People, CI and AI skills running npx threat-modelling on their own models" }

dev -> releasesh "Runs a release"
dev -> npm "Approves the staged toolkit" { protocol = "HTTPS"  authenticated = true }
releasesh -> repo "Pushes main, the branch and the tag" {
  protocol = "SSH"
  authenticated = true
  threat R4T1 "Someone with the maintainer's GitHub account or SSH key pushes a release" #S #T {
    likelihood = 2
    impact = 5
  }
  threat R4T6 "A change reaches main without being tested" #T {
    likelihood = 3
    impact = 3  // 9, medium: no workflow runs on a push or a pull request (suggested)
    description = "Tests run in release.sh and again on a tag. The skills are installed from main, so for them there is no later check."
    mitigation = "Run the tests on every push and pull request"
  }
  threat R4T7 "Private names are committed to the public repository" #I {
    likelihood = 3
    impact = 3
    residual_likelihood = 2
    status = "mitigated"
    mitigation = "The git hooks refuse names on a private list, in files and in commit messages; pictures are checked by eye"
  }
}
repo -> actions "A tag starts the release" {
  threat R4T5 "A step of a workflow is changed under the same version name" #T {
    likelihood = 1
    impact = 5  // 5, medium: every action used is GitHub's own, named by version, not by commit (suggested)
    mitigation = "Name each action by its commit"
  }
}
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
release -> npmflow "Publishing the release starts it"
npmflow -> npm "Stages threat-modelling, with provenance" {
  protocol = "HTTPS"
  authenticated = true
  threat R4T4 "Someone publishes a harmful threat-modelling to npm" #S #T {
    likelihood = 2
    impact = 4
    residual_likelihood = 1
    status = "mitigated"
    controls = [RC7]
    mitigation = "Staged publishing: this workflow, in this repository, can only stage the package (npm's trusted publishing, stage-only); nothing is released until the maintainer approves it with two-factor sign-in, so neither a stolen workflow nor anything running as the maintainer can release alone. No npm token exists to steal, and provenance names the commit and the run. (0.4.0 was published by hand, before this; 0.5.0 was the first through it.)"
  }
}
npm -> toolusers "The toolkit (npx threat-modelling)" { protocol = "HTTPS" }
repo -> toolusers "The AI skills, installed from main" { protocol = "HTTPS" }

control RC1 "Tools locked by hash: package-lock.json, npm ci in both workflows (test: packages.test.mjs)" #verified { covers = R4T2 }
control RC2 "Release files attested (actions/attest-build-provenance)" #implemented { covers = [R4T2, R4T3] }
control RC3 "Pages deploys only from a release tag (github-pages environment rule)" #implemented { covers = R4T1 }
control RC4 "Two-factor sign-in on GitHub, and a passphrase on the SSH key (to confirm)" { covers = R4T1  owner = "Kevin Mulholland" }
control RC6 "Read what changes before updating a locked package" { covers = R4T2  owner = "Kevin Mulholland" }
control RC5 "Release checks before tagging: tests, check.mjs, lint (release.sh)" #implemented { covers = R4T2 }
control RC8 "Private names refused by the commit hooks (tools/private-words.mjs)" #implemented { covers = R4T7 }
control RC7 "npm: stage-only trusted publishing from the npm workflow, approved with two-factor sign-in; no token may publish (set on npmjs.com)" #implemented { covers = R4T4  owner = "Kevin Mulholland" }

scenario cut "Cut a release" {
  dev -> releasesh
  releasesh -> repo
  repo -> actions
  npm -> actions
  actions -> release
  releasesh -> release
  release -> community
  release -> users
  release -> npmflow
  npmflow -> npm
  dev -> npm
  npm -> toolusers
}
scenario skills "Install the AI skills" {
  releasesh -> repo
  repo -> toolusers
}
scenario deploy "Deploy the web app" {
  repo -> pagesflow
  npm -> pagesflow
  pagesflow -> pages
  pages -> users
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=ztVlbb9s4Fv4rB-pDHEB2pmk6nUnQBbrZ2W2x7UyQZDEPUdChJVpiQ5EakorrCfLfF-eQ1M120gK7L4lNi-d--c7RQ6KS0-QELrnkzHJgqgDbNo3cQF4xoZI0cclp4oSTHN5CllxXhjMHn3TBpRSqPAWz52qWZEqvFTd079_8Xij41MpKS8lUgb9ax1xr6efCsJWjs1w3ntN7vYZcFxyWPNc1t7CumIPWcmNB4F0pT8FVHGomlGNCcXNgoWZ5JRRP4V_CvW-X8T-8y53Qyqagmjqla0HuFC5YyS2J_9vSikIwdWAh13XdKuE2IIV1C1KmdZ_16nOU8CZLPO0DT_Vgi4ZeK7A8b41wmyy5zRSztq0bEsQTuOSsgJXRNTitpT0KMi1slcKiFK5ql0drbe5WUq_tEdFvWH7HSr74YrUC5uCHxcnih5R-Qq1UU0O8AawoeAFs5bgB4c7ogY5cCpXWd15oeyektMBKJgLR14vjLEkhS35TQwufgdKgW2dFwaFppQTD_2y5dRaY4VBzU_IC1sJVunVg-L3ga1K94DY3gnSHt_DHP1FnRlYWDpwGRp49sJ39SK6l0WvLzQKuKw6NbEuhOk3XfAmsafBzbbm8514EoeDm5hgu6OFbNLoq4ObmFfzun7-9PYMly--Q6c3NSzjXyvGv7vZ28QdKuWKtdJ9RbB-XzDG0Fvo_U39pMgZFGGTJp2Hg5bpuWjT07Perj4dZAg_gTGsdkaFPvMgSeAxUvHMhxtDkecOtMyIfXxHKcaO4gyz5ED5OrrVqxChTDTcYJgW_H4lL14jm206dx0zlOvwec8NWKPskMnddBsfzSmmpyw0JsmT03NjpWXJe8fzOpuAwYFKQQrkU7rmxQqsUlq2QRQqOlSk0LaZA0y6lIEqkjXXaYN42GjB1Gm2F02YzFCiYdSpPKZwn0qvIfEEgSr6Axcz4BnrjorJD07-jLr2mzDmfI6oAKnV2WIKmojVYkCiBsyRE7f9BOJIAWXmpeCP1xoLPRiqJU7FUUwehhkXmfywQRtudcL4oshgBvIi2OrAYIL5oOSrcwoFWvqyvtJl0BCotTWP0fbByjCHv8k623hNbykyFReKLLzaFmimx4tZRKU7Buo3kdpFbdDt1yXkdu-SicrXcPp77urv4SzQxRmLu8q-Y4Uz6YOgFjZ6ZikkJ0l1CB3k3GV4K68ZJ0hWSLd0uuOQpfGxzLO8zpgpv0zzk7YVkm7URZeVSYF_5PNeGp_DL1Ueh3OHZ0H_buk7U6vtrlnQlf9x0d4o8pOGxQJb8B_8f7Owc9lkiKHAkdB2Cr917c4fFdIM2O_9AbN99iL3UtEoJVYJqvm7ZAgPWVVwYggh0bGORw1o9_9uoAl-2ygLrY7R7yLv5nY9vnz-UFEV0A-nQGO10rqVHVdfXF1dZAsBaV3HlRM4cL-AtdhFqAj1jkoJq7UVrK24prTx2Whqm8qprxY6hex8yBWNmV1fvUdrdzPDcGwYuT65f4uO65mhvhA_byC4kAMtz3SoH2sDV1Xu44xtqFnxkIXhxBS-uvUQAUtxxKSqtkfWxPxN1w3Lsmq_x--NYmB_RqohiVYm1guVR-w7ZLDm6sUvYPbxeTXi9Ajg6gp9TqHkh2voUwVQH1gx6GTEd6YP6sRHCgplty5I4Hnq601i8ph5jWoUgqG_Y5CYP7Yi8Y6UHVBH1EWoiQM0DGvWetjpW1Br_4GMWRZYMcQ4VhYX3L0AtnChZJ8plq3xkkEhaAb_nxnvKo9iBYp7ExAVvMOyMuGeOg2J1AHceLzoKcN-_sD_kFKcdGHjx4duc4b8bbkXRMvl5V5QMJpSgIC_2aIwGLYULoNrwVWuj5N6pQRmsbCk6aCVkGDuEikC45tZigT-DRuSuNVFtNDUvYLkBvuGdvShbG42J2qOZd9QfrWNmC2Q8jE38mp62jjegV8D6SBQ2xH4BrSq476mW1TxiNdJrf9i_nKYYhf3rPux9MHiZsdgWyDIOU1gTU-JACnfwUGmH34OltpJh4o5fUVzM3MhmuQHhbLi-y4RD1LVlRA-P8BrW3JHBsWeSG33b3FkIQ9Ud2__YVxldN0bXAq0QZju0BoJhh31Hdzhtv8GnNe3kqdB-2asedBlqvkOb3Q3kMVPRBn27giz5xxa8HUGbSQy-IhvE25gSqLxds6YZTK6dQbwJXqCoD9-dob9gNEQWUSSMi-FYfAZMbbAJ5YhHMO-Q_5pFj_hhvRJ2VHOG0TRqn9EqFwHHhmjy247v7s29o6LX0OABufdh0kmBjw2BFtYoLN7W9b4xuIIIRuhQ1z6PD-h2mKmbzNNBF8EIapuCBafvJeiVmJCLk30I-m8Spx9OgqmpP_dBGJPZ5358usNQV36WmAK11GMRwleKqfzZ7H4e6JwMgE7TRQWDipl61cptrOg0yvhdmOb5_H86cXDmM1rSkury_M3tznS68kiz6cx96vMiZhI1uUmmpJRWWsmNB6ohaH3Vm_klWlhhDAin_uE53jvEDZQj7xJlci72KSfkdPZjERhjBhOmXOv5iuVOG7CiVPMAchQXCG-AgXVactV3QoUoTG08v4jomZ0yQqW6NajUii_gV_IaOH3HFfCvAmGQ09htmfTbuj6oAkxAoqG7RWBtWrWAGa34qAb14_ByAxXNZ0u-wokWDX1Gezv_JN5eCWMdBpRuywqEWxwOK1Uo_qP5ZzCAz3YNLofPpKPvpFOS3VCU7sKZT5L0-wejJVyevwwTmgWpIxyqmK1OYwTN8TxM46hdLjAEl9pV_dYTZlj-uit2gV8X9ReLqr2450asBC_gAXKNyAPe-k79OBTkeLA0CigudpNZ6IlH_mROO61572riIupG8porN2Z0g5xS6oq3Y4bYJf2WOq5pKIXCjiRGHkKWmV8HzH1d5epeGK2QFZhWPsmdZrARV6xU11sZg2g27tZpsICGWdtUBkXwc203mM2cxlqyEqb2kTPmBk-9HhjL8iOEZTm9BPDo1MbYp0ZDmRkjI3h3i-fx9_B8PXCz34B0ycbK0hc8v97zo1D9Jew0YdYPX8-YfBJZP21NPX6Q6Dp0qA9-yJj51WyYLOZrbQrbhfJ-nm_GPN_4TdHpoMjuqMER-IzfMKSxxhb7Ciy9MPBVsGabSBBmlse13Re7yHX9jMwnzzsO3x1xxYzQkLe4JD9v3WgnQJ1zul7Bs62Vhz8cTVZ4NIb-1O63EPAOetPzESqbnPvN0_gsgJUgwQC3DPQJ36Y1nQp9Z5Yw7-PrA6rC5M6uOEcLPWmNPZR9WerA6PD9TE92MmYN5B2dbYPc7nRgocdMJY__BQ
