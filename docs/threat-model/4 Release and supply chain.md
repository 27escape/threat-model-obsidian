[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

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
assumptions = ["Read from tools/release.sh, .github/workflows/ and package.json at 0.4.0, and the npm workflow added after it", "One maintainer; no outside pull requests are merged without review"]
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
store release "GitHub release" { zone = github  description = "main.js, manifest.json, styles.css, threat-modelling.html, attested" }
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
release -> npmflow "Publishing the release starts it"
npmflow -> npm "Stages threat-modelling, with provenance" {
  protocol = "HTTPS"
  authenticated = true
  threat R4T4 "Someone publishes a harmful threat-modelling to npm" #S #T {
    likelihood = 2
    impact = 4
    mitigation = "Staged publishing: this workflow, in this repository, can only stage the package (npm's trusted publishing, stage-only); nothing is released until the maintainer approves it with two-factor sign-in, so neither a stolen workflow nor anything running as the maintainer can release alone. No npm token exists to steal, and provenance names the commit and the run. (0.4.0 was published by hand, before this.)"
  }
}
npm -> toolusers "The toolkit (npx threat-modelling)" { protocol = "HTTPS" }

control RC1 "Tools locked by hash: package-lock.json, npm ci in both workflows (test: packages.test.mjs)" #verified { covers = R4T2 }
control RC2 "Release files attested (actions/attest-build-provenance)" #implemented { covers = [R4T2, R4T3] }
control RC3 "Pages deploys only from a release tag (github-pages environment rule)" #implemented { covers = R4T1 }
control RC4 "Two-factor sign-in on GitHub, and a passphrase on the SSH key (to confirm)" { covers = R4T1  owner = "Kevin Mulholland" }
control RC6 "Read what changes before updating a locked package" { covers = R4T2  owner = "Kevin Mulholland" }
control RC5 "Release checks before tagging: tests, check.mjs, lint (release.sh)" #implemented { covers = R4T2 }
control RC7 "npm: stage-only trusted publishing from the npm workflow, approved with two-factor sign-in (set on npmjs.com)" #planned { covers = R4T4  owner = "Kevin Mulholland" }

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
scenario deploy "Deploy the web app" {
  repo -> pagesflow
  npm -> pagesflow
  pagesflow -> pages
  pages -> users
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=ztVhtb9y4Ef4rA-WD14C8ufh8PcCBC6TutQma9AzbxX2wjBxXml0xpkgdSXm9NfzfDzMktZJ2HSdA-8leipzXZ54Z8jHT2Wl2ApeoUDgEoStwXduqDZS1kDrLM5-dZl56hXAGRXZdWxQePpkKlZJ6dQr2maNFVmiz1mj53L_wXmr41KnaKCV0RV-dF75z_LmyYul5rTRt0PTerKE0FcICS9Ogg3UtPHQOrQNJZ5U6BV8jNEJqL6RGe-CgEWUtNebwT-nfd4v0F96VXhrtctBtk_OxaHcOF2KFjs3_deFkJYU-cFCapum09BtQ0vk5O9P5z2b5OVl4U2RB9kGQerAjw6w1OCw7K_2myG4LLZzrmpYNCQIuUVSwtKYBb4xyr6NNc1fnMF9JX3eL12tj75bKrN1rlt-K8k6scP7FGQ3Cww_zk_kPOX8ir3TbQDoBoqqwArH0aEH6IsuhyH7Vw4i9BW3AdN7JCqHtlAKLf3TovANhERq0K6xgLX1tOg8W7yWu2ZUKXWkl-wJn8Ps_yAfBUZMevAHBmTpwfTzYwoU1a4d2Dtc1Qqu6ldS95WtcgGhb-r9xqO4xmCA13NwcwwVvvqUg6gpubn6E38L-29u3sBDlHSm9uXkD50Z7fPC3t_Pfycql6JT_TGYHnAkvKDSUz0L_13AwGDFQZJ-GQCpN03YUuNlvVx8PiwwewdvOeRbD_2FVZPAUpYRkQcLEZL9F560sx0ek9mg1eiiyD_HfybFOjxQVukVLaa_wfmQuH2OZZ707T4UuTfyesO5qsn2CtH2HwWNZa6PMasOGLATvGye9yM5rLO9cDp4Ak4OS2udwj9ZJo3NYdFJVOXixyqHtCNJtt1CSJbE3zhtLddgaoFJojZPe2M3QoBjWqT0rQvPYRREKnCUFQkpl8A3yxiSxx9O_kS9bT4X3oUZ0BUxdbkgpU9NaIhguyCKLqP0_GMcWkKpgFbbKbByEamSKm5ql2yYaNSSN_7FBhLY76QPJiYQArFKsDhwBJDQPz0QsPRgdaHpp7IThmVra1pr7GOWEoZDy3rZtJnacmRpLwudfXA6N0HKJzjO15uD8RqGbl47Szl3vqEldb177RiUYpPLEBypioUK-t7ak4E8t4RroD1EOQiYsrqTz4zrouWLH_AtUmMPHriQGnwldhbCVsTQvlNisrVzVPgfxgEelsZjDL1cfpfaHb4cp2vVy4ta2JRZZz-rjPrnX5KGM0L6L7D_092Bvc3AvCiGDk6DriK_u2ZN7ImZaitn5B1b77gO4O6mUA9tpLfUKdPuwEwvCpK9RWu7qvOwSjxEdH_11RLKXnXYgtjDsN4U0vwsQDiXCuK9SGtiH1hpvSqPCIHR9fXFVZACi8zVqL0vhsYIzahTM81vFbAXT6UXnanRcOWHcWVihy7rvtl5Qeh8LDWNlV1fvydr9ymg9BAYuT67f0HbTIMWbJoTdYSwWgChL02kPxsLV1Xu4ww33AxxFCF5dwavrYBGAkneoZG0MqT4Oa7JpRUmN8Sf6_VRodr015PWW_d8xnzgv7JSUt7uHhLyzPzAnbadcjWRTrXEEQ7ntDWDM1jhUx6yIRgprGumwH-NAOu6TnvBqegqncHxbLE7Cb4tOVp1Qn0eb32wDFX0Zer7Hm_3Aeyp0isEW5lBkf9_pfCNKfBzH4EeOQTq9lIqdd2vRtoMhtQ9ICMErMjXGYXBdaKSXK8Fqwre4kEr8F1HWvYpkEiw2YdCMne4tCL0h8JbEY8SXpH8tUkbCXF5LxzWVZpMh9kZll6JyEVtcRFO42Hx3TW8TlbJGAY9NfQuT3graNiRoGrCVIMe3ubF024hB6Nn6uYwP5PZc2w_tebqBUeZ0BV1biZj0ZwUGJybi0tAfQf9N5mznlhhqoucBCFMxSx-LOIUxcO9VGDOmBJ8HDmNe1kKXL1b3ywR5MiDItkeFgFrYZtmp3R7jDdn4XVx4shf_V6GltH18TgOQE_Qpf1No51wHRqtN6EgRZYGmZuGCG68jA8F52HxE5w7pNuk5HSyZs1FBp71U0zlOpA5IJcfNY22OlqL0xoKTK31EIHMGNEpf035w3ijU28utNpYKOOhLrVu4qSJyqn-iUEbjHP7NYQZv7lADPkia5L0B51GocJPeogC0aGIpx8tt6qC203OY8fWbSWM72i42UPMgtsAlTacU6PnhkDoiG48GmcGwPNs3gRx-tT7CYG-NgsvzN3EucqBMeZcMcvVpSucRrccxl0wpJeFhYXzdh9fBjMijP-Lm9HPefHFkx6t7tHIpsYJHKA3d-OAs9LmnoSHHg9sYsfGAi2exo7wOK0d8WTzaxp21yKZV2KD2Y0U3pCnnnnI7Vkg9JjznpPsP4zlePhIMqOHPwhB-FFgJ9b20RpMqsJ36qnaefEZaqc6vd-BLE2N6hCLMCGiFc21tyYQwTfbj0MwbKI1eStuENI-1wdfe0ca2_AXiqxK_lpW10ORfBCLTNJdJQkbM7o7O4-_R-dMgzeHe0SNfrFaBfcK9mb8SiMJjAcy2zxAvhHyCrJ_DXel0wD57yCm18PGzWJ7Ip3qOeWDmMN1Cv7h5aTgrr1oltN6x7OTlUNGzJmphpYGyo_ee886PZl9m-uk1gtZ2RvuwOBp6aWk8qnJ72pnY9sibro-miMl6uGGN12JzjRYM-uzAn_hrSnnMg31YQrn2I87wQTCFZ2d4H0gdre2OTv3qwI-nQmdPfwI
