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

[web]: https://27escape.github.io/threat-model-obsidian/#model=ztVdRb9s2EP4rB_chKSA7bZruIUUHdFm3DGvRIMnQhzhIaZm22NCkRlJ2vSD_fd-RkiXZTrc97CGOTVJ33328--70MDCD08EJXUothZckzJR8VZZ6TXkhlBlkg4ADQQUt6S2NB9eFkyLQRzuVWiszPyX3xKPjwdjYlZEuPve7XCpDHytdWK1xlHd9EKHycXvqxCzEtdyWydO5XVEONzSRuV1IT6sCjisvnSfFz2p9SqGQtICzgD_pDjx-5AW-ZvSrCufVpPlP7_KgrPEZmXKRxcdq3BldiDmsM_xPE6-mShjYgctFZVRYk1Y-jGIwVbizs7sG4c14kGwfJKsHOzYQPXmZVw5mxoPbsRHeV4syAkkGLqWY0szZBQVrtT-qMY18kdForkJRTY5W1t3PtF35o2i_FPk9AI--emsIhLwYnYxejAcZGPtkumS8IWMJmAFHUllpjYj_rKQPwOlwULq5nNIKTnAIe0slVxHlVPrcqQgTKL_8wvBEJEQF4MR3vgTE14QacU0cIEo3omtwW-pqrtI6U72SExJlyd8XXuqlTBBw4ubmmC7i4VvmB-dvbl7R53T-9vYNTRAuO725eUln1gT5Ldzejr4wypmodLhj2CmFRBDME1_V2PxlIxkxGbD5sZsjCKWsAhLz8PPVh-fjAT1QcJUP0Uz8JpGf9FhbSfdAzXVvnXdg1Km8_wicSWdkwP5v9detxyrTczQ2JfIahE_lsgc3PhZtvt2Eg_O5rfebNPYFY99Kon0PU5B5Yay283UEMhHxXP_Sx4OzQub3SOzACZOhCEzIaAmMOJDRpFJ6ik0xz5BanK1lNUGhFE00PljHJVZa4iwvrVdYWXcB1bRu48FyMtKGKFLtRktJa5qa-Bf2-vW_J9KfOJY2UhFCqhHkYlQl31WLbWglawcjgaE6a_8HcBEBu0qoZKntGiIYqzGqV4LVkJ442lhvoe_A2XbH6gFlyZAtRs3AQ5SZjHxYa-lHuWeeYgcYLpoOMCrCQje8NfmMMkXWC50IarE0aLeRxKTZPAQ1xSP86eQc8ttPnE1x7cC_QKQZfahylrxDcJXRzDq0o5TLF1qsV07NC6Sy-CaHOejK6P3VB1h8voW71X_oaqNz_aawF1PXRupV48Ef_P9gr1z6p4ywwC1p-GOvvi8rVIFoL3Rs2t14NJbbBQpS-tgJUqebOGHyYqPGqFr2OjZEpbPB5lZH9q6uztkkkahwzASVC9wntqBUktfTzdPlyfVLPo6mzLi5g-z24fq-RZ5bSB3hFmCe7uU66oXshUHPrujZdUJEoPZealVYy66P05paoO2xcL7m36DnkUNHtIi6VYd3HBpyVbjtom1Pdwt253yqLD7OudezzakVGUzZtZfA8-vri6tEYUvVcXTELQd9VHm56eCkfNTRwPduNyXOdPw7Lk7SbzQgNa2EvusdftkSVcfSjXxPNHtDYQsNB20uYv_nHWXsKcBDn4NXkYPm6ZnSMXi_glqCD1iCkkLNGkISBc8Yas1DZ1LEEKLmIrpJe_VCowHv0ec2LhpINFmnQaSW5jcIfs3Jm3NVszyw_5VobiSNZAUsuE7v6uZer-waVi5SE5R1NqWZ9ilq95YZ228vqrk1JrwW_TZNNij4WFeueADTggNv78bxoFmTsNGup268Y7eRsHaoy5rhm28OGVSVU1Ff-pMGUxBb5pqhsE76p59O_dZh4_KMheeapxzSNr9PF1tggjltqmrI63XX4sTPFY-ZEwuN2gzSdMjkbB7xI_45Wnz13ASeYchRMwXTD2CVJx7giXX82AVy3JlGONs6uXZYV8xRWhnGYWmI6JYSE24uoxdUsZYLXH_f0Q17ymLN3PYdcg2lN5Wm_1uDV61Zms6bK2NBO0w9dZhYl2apnDXsilylv-s9KnvP6wnzvbLDGWKChns1N0PwiVpr3q84BwSo9L4sHEPAHmdZI_eH0DbYmym3SKN23xt97xWxj-UHql-Y4osg3jENxzeRM556YhpiGgGWOjPq293xefxffL7uXHMaIxqHYHoe33_ruTHuchKlYZkO2zH8Hyg_rkfmHOnhFNiq-L3hDJ_dHhmVcHsm4LWdESAt9pojL_VbWuzzO8q-x972ek9tttZjeUeB3ASTknUjYN3XwSaondbcQdtb2xXGzWrf--Dxbw
