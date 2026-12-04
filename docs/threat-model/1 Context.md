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
