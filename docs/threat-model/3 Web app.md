The web app: one page served by GitHub Pages, run in the browser, keeping models in the browser. Open it in the **Data flow** view; the *Open a shared link* scenario follows a link in.

A draft, read from the code at 0.4.0 (see [the index](README.md)); a person still has to check it.

**Questions for the owner:**

- W3T1 (a tampered page) stays open: a user has no way to check the live page against the attested release copy (WC4, to consider).
- W3T5 and W3T6 (storage cleared; a shared browser profile) are accepted: confirm.

```threat
title = "Threat Modelling: the web app"
owner = "Kevin Mulholland"
status = "draft"
scope = "The web app: one page served by GitHub Pages, run in the user's browser, keeping models in that browser."
out_of_scope = ["The browser itself", "GitHub Pages' own hosting"]
assumptions = ["Read from src/web/, tools/build-web.mjs and docs/architecture.md at 0.4.0", "The page's Content-Security-Policy forbids every connection (connect-src 'none')"]
description = `The page and what it reads from outside: links, opened files, browser storage. It runs the plugin's own
language, views and editor through a stand-in for Obsidian (shim.js). Back to [[1 Context]].`
default_view = "dataflow"

zone internet "Internet" { trust = "untrusted" }
zone page "The page, in the user's browser" { trust = "restricted" }
zone local "The user's computer" { trust = "trusted" }

person user "User" { zone = local }
person sender "Whoever sent a link" { zone = internet }
external pages "GitHub Pages" { zone = internet  technology = "HTTPS" }

system app "Threat Modelling web app" {
  zone = page
  container shell "The page" {
    technology = "app.js, menu.js, editor.js, shim.js"
    description = "Menus, the text editor, the diagrams; everything inlined, nothing loaded from elsewhere"
  }
  container shared "The plugin's own code" {
    technology = "language, views, block, src/edit/"
    description = "The same files the plugin is built from"
  }
  container reader "Link and file reader" {
    technology = "export.js, share-link.js, app-models.js"
    description = "#model= and #example= links, opened .threat files and notes"
  }
  container markdown "Report and help view" {
    technology = "report-view.js, markdown.js"
    description = "Shows the report and the language reference by building elements, never HTML"
  }
}
store storage "Browser storage" { zone = page  technology = "localStorage"  description = "The user's models and their earlier versions" }
store files "Downloads and opened files" { zone = local }

pages -> shell "Serves the page" {
  protocol = "HTTPS"
  threat W3T1 "A tampered page is served, which could read the models in storage" #T #I {
    likelihood = 1
    impact = 5
  }
}
sender -> reader "A link with a model in it" {
  protocol = "the address after #, never sent to a website"
  data = ["Model #confidential"]
  threat W3T2 "A crafted model in a link runs script in the page" #T #E {
    likelihood = 2
    impact = 4
    status = "mitigated"
    mitigation = "Text is only ever set as text; the CSP allows no other script source; links only to http(s) or the page"
  }
  threat W3T3 "A small link unpacks to a huge model and freezes the page" #D #low {
    status = "mitigated"
    mitigation = "Unpacking stops at 1 MB"
  }
}
files -> reader "An opened .threat file or note" {
  threat W3T4 "A huge file freezes the page" #D #low {
    status = "mitigated"
    mitigation = "Files over 1 MB are refused"
  }
}
reader -> shared "Model text"
user -> shell "Writes, points and clicks"
shell -> shared "Model text"
shared -> markdown "The report"
shell -> storage "Saves models and versions" {
  data = ["Model #confidential"]
  threat W3T5 "Models are lost when the browser clears its storage" #D #medium {
    status = "accepted"
    mitigation = "Download keeps a copy; the README says storage can be cleared"
  }
  threat W3T6 "Someone else using the same browser profile sees the models" #I #low {
    status = "accepted"
  }
}
shell -> files "Downloads: .threat, pictures, CSV, report" {
  threat W3T7 "A downloaded CSV opened in a spreadsheet runs a formula" #T #low {
    status = "mitigated"
    mitigation = "Cells that start like a formula get a ' in front"
  }
}

control WC1 "Content-Security-Policy: no connections, no outside scripts (checked by check.mjs)" #verified { covers = W3T2 }
control WC2 "The page is built by GitHub Actions from the locked tools, the release copy attested" #implemented { covers = W3T1 }
control WC4 "A way to check the live page against the attested release copy (to consider)" { covers = W3T1 }
control WC3 "Pages served only from a release tag (github-pages environment rule)" #implemented { covers = W3T1 }

scenario open "Open a shared link" {
  pages -> shell
  sender -> reader
  reader -> shared
  shell -> storage
}
```
