[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

Who and what Threat Modelling touches, and where trust changes. Open it in the **Structure** view at the *Context* level; the plugin, the web app and GitHub each link to the model that opens them up.

A draft, read from the code at 0.4.0 (see [the index](README.md)); a person still has to check it.

**Questions for the owner:**

- Is two-factor sign-in on for the GitHub account (control CC4)? If so, mark it implemented.
- Should Claude, with the skill, be in scope? Models described to it leave the computer (flow 12).

```threat
title = "Threat Modelling: context"
owner = "Kevin Mulholland"
status = "draft"
scope = "The Threat Modelling plugin and its web app, the people who use them, and the services they depend on to be built, released and installed."
out_of_scope = ["Obsidian itself", "The browser itself", "GitHub's and npm's own security"]
assumptions = ["Read from the code and docs at 0.4.0; a person still has to check it", "The plugin makes no network requests (tools/check.mjs enforces it)"]
description = `Who and what Threat Modelling touches, and where trust changes. Each of our own systems links to the
model that opens it up.`
default_view = "structure"
level = "context"

zone device "User's computer" { trust = "trusted" }
zone internet "Internet" { trust = "untrusted" }

person user "User" { zone = device  description = "Writes threat models in notes or in the web app" }
person recipient "Someone sent a link" { zone = internet  description = "Opens a model shared as a link" }
person dev "Maintainer" { zone = device  description = "Kevin: writes the code and releases it" }

system plugin "Threat Modelling plugin" {
  zone = device
  description = "Runs inside Obsidian: draws models, edits them, saves reports"
  link = "[[2 Plugin]]"
}
system webapp "Threat Modelling web app" {
  zone = device
  description = "One page, run in the user's browser; nothing leaves it"
  link = "[[3 Web app]]"
}
external obsidian "Obsidian" { zone = device  description = "The app the plugin runs in, and its vault on disk" }
external github "GitHub" {
  zone = internet
  description = "The repository, Actions, releases and Pages"
  link = "[[4 Release and supply chain]]"
}
external npm "npm registry" { zone = internet  description = "Pele and Lucide, used to build the web app" }
external claude "Claude, with the threat-model skill" { zone = internet  description = "Drafts models from a photo or a description" }

user -> plugin "Writes and edits models in notes"
plugin -> obsidian "Reads models; writes reports and edits" { protocol = "Obsidian API"  data = ["Model #confidential"] }
user -> webapp "Writes and edits models"
plugin -> webapp "Open in the web editor" {
  protocol = "a link opened in the browser; the model stays on the computer, after #"
  data = ["Model #confidential"]
  threat C1T1 "The model in a link reaches anyone the link is passed to, and stays in browser history" #I #medium {
    mitigation = "The model is after #, which browsers never send to a website; links say so where they are made"
  }
}
user -> recipient "Shares a link" {
  data = ["Model #confidential"]
  threat C1T2 "A shared link is forwarded or pasted somewhere public" #I #medium {
    owner = "User"
    mitigation = "The user decides who gets a link; the web app shows a shared model as one to save a copy of"
  }
}
recipient -> webapp "Opens the link"
github -> webapp "Serves the page" { protocol = "HTTPS" }
obsidian -> github "Downloads the plugin's release" {
  protocol = "HTTPS"
  threat C1T3 "A tampered release reaches users through the community list" #T {
    likelihood = 2
    impact = 5
  }
}
dev -> github "Pushes code and tags releases" { protocol = "SSH"  authenticated = true }
github -> npm "Installs the build tools" { protocol = "HTTPS" }
user -> claude "Asks for a model" { protocol = "HTTPS"  data = ["System description #confidential"] }

threat C1T4 "A model received from someone else is crafted to do harm when drawn or reported" #T #I #medium {
  on = [recipient -> webapp, plugin]
  status = "mitigated"
  mitigation = "The text is only ever shown as text; reports show HTML and images as text; links can't exceed 1 MB"
}

control CC1 "Release files attested by GitHub Actions" #implemented { covers = C1T3 }
control CC2 "Build tools locked by hash (package-lock.json, npm ci)" #implemented { covers = C1T3 }
control CC4 "Two-factor sign-in on the maintainer's GitHub account (to confirm)" { covers = C1T3  owner = "Kevin Mulholland" }
control CC3 "Report and web app show model text only as text (tmReportSafe, CSP)" #verified { covers = C1T4 }

scenario share "Share a model" {
  user -> webapp
  user -> recipient
  recipient -> webapp
}
scenario release "Release a version" {
  dev -> github
  github -> npm
  obsidian -> github
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=zlVhbbxNHFP4rI-cBkJyUQPqSKJVCqJqojYhwKh7iCMa7Y-_g3ZntXGzcKP-935nL7joxNDwA67mc63e-c4b7kRodjw7ZuVZOfHOj8cjht5OuFuyUTUc3lRHcsStdirqWanHMinhyOpoqvVbChGN_ipVU7MrXla5rrkratY47b8N2afg83LCFbrNgwR4LZ23tF5ADAUw6y9ZixnjbjpnD4VboFkatK828FbTUjMNJ2rTCrGQhLP3YsFK0AhtaMafZTLCZl7UbMyNqwa0oo3yyr65FeRA88e6znn_O5t1ORx9mVpaSKzJE1PPpaJyMnhm9hrqt9T-ku_CzFzZIVm2DL8QGVhXeSLeZju6milvrm9ZJrWzU8FHwks2NboIHBYIQrpe6gBzHXh8cHbw-YRyOGwtXrJN1zSpuyamiEsUSJvRmpdA1fIkoKM2UcGttlnD6Hy8sgvnSaV3bX8LNg-arZULNtaGYSfcqWFgKWxgZTISFXz4h0mTQuoI1T1LltIcoO05HhEFKjLcOpnG1EPaA_c6Liuk5097EaGysE41luL4MTsDtqWpIIj4hHLFXZA3z7cEXMmfOfe0-r6RYB8hYKCicN4IyVosV7tHyAJBT9a9WAvknMGDrbyQKuSh003onzHTE7pOVdDF8CWCVPaSLEpIMIofNy_T56I5XW7emKmXHEySiwnAjiDvNlrDt0E5HnwCLgNYQ1RADeK6QOFrWhr4JFakCorKkyohCtlIosnKiG0GaLP3kIbRD9Z0_Twz4EGLNo2pmK26oLmwvo9cHH3DhikMY_jzPv8AHx2yd3RzgO1WhDeiNMYzIyBB-SjpphxRPFdvWTQuPtX_0hCOFAhYs1_ExAwmtbYr1mImSGCayiOUr2GNEq42zhCMWohBk3d6-YddB_d0dbT105iI3SM0uc_usPc_eD9hv-UKAorzKqfcRu4luTggaFQlH9FYpeo8Mfcs-RcWdpSgL5J_XTGc264ntOWkkYiEfXU8wJsZ23JH0ioqUuLaUNgGnU7uQrvKzjiAfBSSjc1dISDMlxEqnzWbMzorAnOMePqT_GkF7mrAj9jEeCmesb9t6Q7Q0SGFnIcgad-hvIxYSDLN5Xv1cQ0MQ_5cvALMxpasM7Qa9pnxau53Coua-JG46Dx9jtkaMwvlIBvupIpdg--eZ8p6aawZ2bChoGpWGMSASPjyfCy6w1f5vfcUlPiKHYmE8oiQKWzqMawM0URPLp09yvadK6sUFR1oDkwodSbtrr2fXl9hlJXc8tsVQRmwPrD5HYJWTHHG4I7uz1V3hfcfqbWO700R5Q16lK9pkTG5ZF1kwNCRR5jtdJdKPlCXHNzbMGYHhYpdBaczxD9uLwPw_z-hM6gPnhzeHCftRPs1C0RTsU7uFrxvCA-kL69KCOWzEXqzJaBNu5kGlAqx1wPXeJdtr4LZvos-MNdLJBd-quqTZZi-A0EqikydxGC7QeQ11nIB3TrFElYqT1Ngt3zCr80hA4xh6C-aSUsR4PIQCzLncambUhQYt6P7nw_cGYs5yO8sBwpiz5qbECuoB0UL3hoWNiCa2flbLYmd0-vk29vXvxix4UwpiAhsm1IVw2ZGTIRnANEQRO8nEGGxOGBIUTepE2MUYusHoNAxYH6jHmLYdGuh8otzhoQmG49SFqcs8LcaLm5vrSeSGrrQhoGPv9whEranQ-0bwwmYq3llBSeR2dt6G7DjeYLIQ3STQYdsHeOG49osql1TjFSZouGdpXNi7ybmp5VLUstK6hL43cU02LS9oTvu1jxtNL0Nfrr0lXd044vii82QHT00mF0RP3MMcQK7gBJ5TGggFKeijHRvJZXxVxEClVkBj9w9jnmuhaw1ndhlQm-ez798elMckTiXD7rCLRKeqz8dRyEfEIPAl5EqkF4lNcyXYVFAJFdRjYoMrNR4hpqECV2GmUlRWkfLDWIwcPS6lUCq3OyA8TmgKZTx4MKYaE2WE0I6So5GfLNMKzT0yUkWvDHofYeuka0K0zC5urv6KE0tDI0N_KnJWwdULx8S3QsDHQ3b1Lo0JU0WPC4Ogn58fhm4XETuXNQlx6D4UldmGxQEnjykUBYCxFg28xYF74G1F4D6NZfAwFEyc9a6HCqt1sYxC8dir2Etgegmj92n94Csm8nEAWyFf_ZQaSvbNWu_PUSJImJULtY8ukZpX0433KOzkDC8KjfcOvRxZQJJpXgUobmthP_pvgG0b3oYYUl7is3FAigmGIa0hpylF0N7EKxM-x7h0PrkOfsMCOZdPnD5KL4pCKG6kjjybe8uwnghW2wPFcKWDKi3uwG18B2Qlmch6gHBGJsWJK7axIQ3RwhZzhBp5wrxByejhPw
