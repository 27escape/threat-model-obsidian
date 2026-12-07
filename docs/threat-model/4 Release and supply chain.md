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
container npmflow "npm workflow" { zone = github  technology = "GitHub Actions" description = "Builds the toolkit from a published release's tag and publishes it to npm" }
store release "GitHub release" { zone = github  description = "main.js, manifest.json, styles.css, threat-modelling.html, attested" }
external pages "GitHub Pages" { zone = github }

external npm "npm registry" { zone = internet  description = "Pele, Lucide (and, for checks, Playwright, axe-core, ESLint); the toolkit, threat-modelling" }
external community "Obsidian community list" { zone = internet }
external users "Users' Obsidian and browsers" { zone = internet }
external toolusers "Toolkit users" { zone = internet  description = "People, CI and AI skills running npx threat-modelling on their own models" }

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
release -> npmflow "Publishing the release starts it"
npmflow -> npm "Publishes threat-modelling, with provenance" {
  protocol = "HTTPS"
  authenticated = true
  threat R4T4 "Someone publishes a harmful threat-modelling to npm" #S #T {
    likelihood = 2
    impact = 4
    mitigation = "npm's trusted publishing: only this workflow, in this repository, can publish; no npm token exists to steal; provenance names the commit and the run. (0.4.0 was published by hand, before this.)"
  }
}
npm -> toolusers "The toolkit (npx threat-modelling)" { protocol = "HTTPS" }

control RC1 "Tools locked by hash: package-lock.json, npm ci in both workflows (test: packages.test.mjs)" #verified { covers = R4T2 }
control RC2 "Release files attested (actions/attest-build-provenance)" #implemented { covers = [R4T2, R4T3] }
control RC3 "Pages deploys only from a release tag (github-pages environment rule)" #implemented { covers = R4T1 }
control RC4 "Two-factor sign-in on GitHub, and a passphrase on the SSH key (to confirm)" { covers = R4T1  owner = "Kevin Mulholland" }
control RC6 "Read what changes before updating a locked package" { covers = R4T2  owner = "Kevin Mulholland" }
control RC5 "Release checks before tagging: tests, check.mjs, lint (release.sh)" #implemented { covers = R4T2 }
control RC7 "npm trusted publishing from the npm workflow, with provenance (set on npmjs.com)" #planned { covers = R4T4  owner = "Kevin Mulholland" }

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
  npm -> toolusers
}
scenario deploy "Deploy the web app" {
  repo -> pagesflow
  npm -> pagesflow
  pagesflow -> pages
  pages -> users
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=ztVjbbuM2EP2VgfIQLyB7u2naAglSYJtesuguGiQp-hAFW5oaW1xTpEpScdwg_14ML7rYzmYLtE9xKHF45szMmaEeM5WdZMdwhRKZRWCqBNs2jdwAr5hQWZ657CRzwkmEMyiym8ogc_BBlyilUMsTMM9sLbJC6bVC4_f9ivdCwYdWVlpKpkp6ah1zrfWPS8MWzq9x3YSTLvQauC4R5sh1jRbWFXPQWjQWBO2V8gRchVAzoRwTCs2hhZrxSijM4RfhLtp5-gtvuRNa2RxUU-d-W8SdwyVbovXwf5tbUQqmDi1wXdetEm4DUlg388607qNefEwIb4ss2D4MVg93bOi1Aou8NcJtiuyuUMzatm48kGDgClkJC6NrcFpL-zpimtkqh9lSuKqdv15rs1pIvbavvf2G8RVb4uyT1QqYg69mx7Ovcv-IvFJNDWkHsLLEEtjCoQHhiiyHIvtNDRk7BaVBt86KEqFppQSDf7VonQVmEGo0SyxhLVylWwcG7wWuvSslWm6E9wXO4M-fyQfmWRMOnAbmI3VoOz48wrnRa4tmBjcVQiPbpVAd8jXOgTUN_a4tynsMEISC29sjuPQv3xGJqoTb26_hj_D-3d0pzBlf0aG3t2_gXCuHD-7ubvYnoVywVrqPBDvkGXOMqKF4Fupv7cnwGQNF9mGYSFzXTUvETf64fv-qyOARnGmt82b8LyyLDJ6ilRAsSDmx9b5B64zg4y1COTQKHRTZu_hza1urRgcVqkFDYS_xfgTXb_M2zzp3ngrFdXyect1WhH0r0_ZtBoe8Ulrq5cYDmTP_3jjoRXZeIV_ZHBwlTA5SKJfDPRortMph3gpZ5uDYMoempZRu2rkU3pL3xjptqA4bDVQKjbbCabMZAoq0buNZUjaPXWShwL2lIEipDL7A3lgk9nj6A_nSe8qcCzWiSvDSZYeSsg2tIYHxBVlkMWv_B3AeAR0VUGEj9cZCqEYvcduwVFNHUEPR-I8BUbathAsix1IGYJm4OrSUIEHZ4rMEWjV1gJzyJIS1O79newfwNiASvNknm0PNlFigdV4-c7BuI9HOuKXQ-s42rVNnm1WulinUqQTxgQqVyRDTHksieBuJz_NuE_Ec2Da4FNaNc73Tgx34lygxh_ctJ5WeMFXmsNAGeCy_S8k2ayOWlcuBPeCUa4M5_HT9Xij36nQYhl0vt9zq216Rdco97oV7IQ9thBZdZL_T38O9DcC-aIQAJ0M3MYfaZ3fuYUw3xNn5O3_s23dgV0JKC6ZVSqglqOZhhwvQisgSxnduv2yTVpHkTr8fCelVqyywPg0L1T_1r3pdu2x9SlMGhrljbpjiVdf2HKMYPBYKoDHaaa6l9-D6-oJMArDWVaic4MxhCWfUHpDWA3q4Or55Q6_rGokUatW7U1HMUsa5bpUDbeD6-gJWuPHCjCM34OAaDm4CIgApVihFpTUdfRTWRN0wTh3qG_r_qVBP5Hqjyeteht_6wraOmW117N8eKuPO-0HC6HWqmJFtKgjPYKiJvQRe3NxcXgcKe6qO_EHU242uhcVungJhfcNylFS601Ki48u4OA7_G7SibJn8OHr5TU9U9GXo-R5v9rpCFhIHfS5Ckf2404JGuvU45uBrz0HavRDSO2_XrGkG02JHSKDggKBGHgZzey2cWDJ_THgWF1Id_sR41R2RIMF8Eya-2HJOgakNJS8nsSFRo_PXLEUkDMiVsL6m0pAwzL1R2SVWLrt-4rMp3DCeo3ZvmZH9PlApakR47K59mnQo6LWhitKkKxk53sfG0NgfSegk9bmID-x2gthNz3m6ClHkVAltU7IY9GcNBie2zKXpOyb9F8HpB4hINWnoIAlTMQsXizjRGPrgMD5jIc6DjDVG36Niir9Y4C9r5PFAI_tBg0HFTL1o5W4v6AaQL5fD470lEK6GcZBPZ_ubs1ZyE_I6VQKFczvTc18WcZ-_rxF9Tq9QAT4IGkOdBuuQydMBZaBYHVM_3spSxzGtmsHE3xt9kfUz2XwDlZ8u5rigkYuQzF4NSy2q16g7D6a8yb62-uqz-RQmUqMlXJ2_ic3egtR8lQDZ6iSp9JTW4-xGULggwubaVR2FFiZUbN0WO6N_Z_UnSzgO7tGIhcASHoFruqrAWegLT0MgR4NrBKnXQLsmUYFfh5Wpv-VMe979KaJuJNao3PigWzop9xp8Nz6QNDl8h0iDu0-OODWneqIGOQmT5TRUMap7YbSio8C08rOn-0lhdCoVxc1aTxeMO23AiqWaCkVjUPp6QjnDoGHWNpUhCGFE6saHidPAtVoIU4cwj0-Dz30AGmP5FuLnEP-Zh1dMkX8xEb2sUVWylBkxujtnHv2bM78ZhDkM013ms-XS12i88PmnlEThlguT_v78AuVbmfVdvADs6kFqc-NvODtSCBOLjsKgmvqTnXHtiT9oJFNq5_Djl9mgT26omBEaeEvfIs5bNxoHvfJtj7-0tjPthsXRHEhL4-nNy_XOELPH3vb6qLFurYebwXgt9puIYNB6Bpg6HfPi1hERarDr88PPU4mQnQl2YHW0tjs_dKsD5E-Fyp7-AQ
