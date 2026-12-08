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
    residual_likelihood = 1
    status = "mitigated"
    controls = [RC7]
    mitigation = "Staged publishing: this workflow, in this repository, can only stage the package (npm's trusted publishing, stage-only); nothing is released until the maintainer approves it with two-factor sign-in, so neither a stolen workflow nor anything running as the maintainer can release alone. No npm token exists to steal, and provenance names the commit and the run. (0.4.0 was published by hand, before this; 0.5.0 was the first through it.)"
  }
}
npm -> toolusers "The toolkit (npx threat-modelling)" { protocol = "HTTPS" }

control RC1 "Tools locked by hash: package-lock.json, npm ci in both workflows (test: packages.test.mjs)" #verified { covers = R4T2 }
control RC2 "Release files attested (actions/attest-build-provenance)" #implemented { covers = [R4T2, R4T3] }
control RC3 "Pages deploys only from a release tag (github-pages environment rule)" #implemented { covers = R4T1 }
control RC4 "Two-factor sign-in on GitHub, and a passphrase on the SSH key (to confirm)" { covers = R4T1  owner = "Kevin Mulholland" }
control RC6 "Read what changes before updating a locked package" { covers = R4T2  owner = "Kevin Mulholland" }
control RC5 "Release checks before tagging: tests, check.mjs, lint (release.sh)" #implemented { covers = R4T2 }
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
scenario deploy "Deploy the web app" {
  repo -> pagesflow
  npm -> pagesflow
  pagesflow -> pages
  pages -> users
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=ztVhtb9s4Ev4rA_VDXEB2Xza9BRL0gF5u71pcexskOeyHKOjS0thiQ5E6chTHG-S_L4YvsiS7TQvcfUpMkZxn3p6Z4UOms5PsGC5QoXAIQlfgurZVWyhrIXWWZ5SdZCRJIbyFIruqLQqCT6ZCpaRen4D9ytEiK7TZaLT-3L_wTmr41KnaKCV0xV8dCeqc_1xZsSK_Vpo2SHpvNlCaCmGJpWnQwaYWBJ1D60DyWaVOgGqERkhNQmq0Rw4aUdZSYw7_lPS-W6a_8K4kabTLQbdN7o9F3DmcizU6D__XpZOVFPrIQWmaptOStqCko4VXpqPPZvU5IbwusnD3Ubj1aO8Os9HgsOyspG2R3RRaONc1rQcSLrhAUcHKmgbIGOVeREwLV-ewWEuqu-WLjbG3K2U27oW_vxXlrVjj4oszGgTBy8Xx4mXuP7FWum0gnQBRVViBWBFakFRkORTZr3posVPQBkxHTlYIbacUWPxvh44cCIvQoF1jBRtJtekILN5J3HhVKnSllV4XeAu__4N1EN5qkoAMCO-pI9fbwyNcWrNxaBdwVSO0qltL3SPf4BJE2_L_jUN1hwGC1HB9_RrO_eYbNqKu4Pr6J_gt7L-5OYWlKG9Z6PX1KzgzmvCebm4WvzPKlegUfWbYIc4ECTYN-7PQfxhvDB8xUGSfhoFUmqbt2HCz3y4_Pi8yeACynSN_jf8PqyKDx3hLcBakmJjst-jIynJ8RGpCq5GgyD7EfyfHOj0SVOgWLbu9wrsRXH_M3_m2V-ex0KWJ31Osu5qxTyLt0GEgLGttlFlvPZCl8PvGTi-ysxrLW5cDccDkoKSmHO7QOml0DstOqioHEusc2o5Duu2WSvqbvDaOjOU8bA1wKrTGSTJ2OwQUzTrFs-ZoHqsoQoL7mwIhpTT4jvvGJHFA07-xLjtNBVHIEV2Bpy43pJQptJYJxidkkcWo_T-A8whYVECFrTJbByEbPcVNYem2iaCGpPE_BsTRdispkJxIEYBVstWR4wAJxYM8EUsCowNNr4ydMLynlra15i5aOcVQcHmPbeeJPWWmYPnyxReXQyO0XKEjT605ONoqdIvSsdt91Zs3qeotampUCoOUnnjPSSxU8PcOSzL-FInPgf4Q-yB4wuJaOhrnQc8Ve_DPUWEOH7uSGXwmdBXMVsbUPFdiu7FyXVMO4h7npbGYwy-XH6Wm56dDF-1rOVFrVxKLrGf1cZ08CHl4RyjfRfYf_nt0sDi4Jy9hwOmiqxhf3VdPHrCYadlmZx-82HcfwN1KpRzYTmup16Db-z1bcExSjdL6qu6XXeIxpuP5X0cke9FpB2IXhv2m4OZ3IYRDivi4r5IbvA6tNWRKo0IjdHV1fllkAKKjGjXJUhBW8JYLhef5nWCPwtPpeedqdD5zQruztEKXdV9tSbB7HwoNY2GXl-8Z7WFhvB4MAxfHV694u2mQ7c0dwn4zFhNAlKXpNIGxcHn5Hm5x6-sBjiwEzy7h2VVABKDkLSpZG8OiX4c12bSi5ML4hn8_Ftqr3hrWesf-7zyfOBJ2Ssq73UNC3tsfmJO3s69Gd3OueQuGdDtowOitsalee0HcUljTSId9GwfS-TpJHK-mp3A2x_fZ4jj8tuhk1Qn1ebT51c5QUZeh5ge0ORx4j4VONtiFORTZ3_cq34gSH8Y2-MnbIJ1eSeWVdxvRtoMmtTdIMMEzhhrtMBgXGklyLbyY8C0upBT_RZR1LyJBguU2NJqx0p2C0FsO3pJ5jPmS5W9E8kjoy2vpfE6l3mQYe6O0S1Y5jyUuRlMYbH44p3eOSl5jg8eivguTHgVvGxI0N9hKsOI731ieNqIRerb-mscH9_Zc2zfteZrA2HO6gq6tRHT6Vy8MSkyuS01_DPrvgrPrW6KpmZ4HQZiSWVJM4mTGwL2Xoc2YEnweOMzzsha6fDK7nybI4wFBtn1UCKiFbVad2q8xZBjjD3Hh0_n_7cThdtAa5efRi7Ofbw6m02WoUG1v7pOQFymTOBymmZL7tDJabUOBi0EbWG8W5uU43QwuzsPmOZ97zsMpee_6m71zK-g0STVtC0UqqJzBvhZtzHwlSjIWnFzrOcesM6BRUs37wZFRqHezsjaW-SDIS52AcFNBrFT_4qGMxgX823sNyNyiBryXPBiQAUcoVBjMd0EFWjSRGeKsnAqy7fQCZn6a9xy065SXW6h9X7fEFTe7bOhTeLl4E3fy6ZW0jjigTLeuQdLi-ZCpIvmP-qZBbz471PA8_2Y6hjnCGgUXZ69iG-ZAmfI2AXb1SXL3nNdjV81QSsnxsjRU9-Z3MGOu6o-4Bf9cNF8c43h2h1auJFbwAKXhARPehrL6OATyejD8MfkPqH8WC9iLsDL3s-l85xcvRTatwgY1jQVds6Tcl7CbsUAuaeH1KI1bPt7jrJPChPuLWej554EEUd9JazSLAtupb0r3jdZIKtPK1V54c4Oa3rw4pgS0wrm2tgwhNK999zUjw4m_krYJbh5Lg289242x_AXiI5Z_nCtroVm_GKi-Kvg0SpERvbsn8_WPyHwzcHMYc_rMEOt1YKcwpvuvHEThbQJmu1ePJ0w-iayfw2h2MmCnA-SVOobxK1yeyKn6GjP5R7hAH43Ypgth5jCNwl_cojTNE5iPnzYiv6-iFlYaKDt-eDrraNSE-5IznWd4bW_GCIuj7puXxj2zr5N7reOB-6bro3Zmsh5GvfFarPIRwaDgD_SJv6Zk6BmyN0tI5L7XGr5MJvPsTRGDW0dr-z1cvzrQ47HQ2eOf
