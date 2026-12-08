[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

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
    technology = "export.js, share-link.js, app-models.js, set-open.js, zip.js"
    description = "#model= and #example= links, opened .threat files and notes, folders and zips of them (sets), and a set built into a page by threat-modelling view"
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
files -> reader "An opened .threat file or note, a folder or a zip of them" {
  threat W3T4 "A huge file freezes the page" #D #low {
    status = "mitigated"
    mitigation = "Files over 1 MB are refused"
  }
  threat W3T8 "A crafted zip unpacks to far more than it claims and freezes the page" #D #low {
    status = "mitigated"
    mitigation = "zip.js: zips over 20 MB, more than 2,000 entries, Zip64 and encrypted entries are refused; each entry stops unpacking past 1 MB, whatever its header says (test zip.test.mjs)"
  }
  threat W3T9 "A note or README in a set carries markup that runs in the page" #T #E #low {
    status = "mitigated"
    mitigation = "Notes and READMEs are drawn by markdown.js, which builds elements and never HTML, and links only to web addresses, places in the page and notes of the set; a page made by view carries its set as JSON with every < escaped, never run (tests markdown.test.mjs, cli.test.mjs)"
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

[web]: https://27escape.github.io/threat-model-obsidian/#model=zrVhtbxu5Ef4rg9UH28BKcV7u2jp1gLy1SXu-BGdfAzQb5CjuSMuYSy44XCtK4P9ezJArrRQ56B3uk1Z8m_dnHvJr4Yqz4iG8wzmorivKIhZnRTTRIpxDVVw1AVWEC1-jtcYtzyA2CKu0uioq51cOgyz9N94YBxe9bby1ytU8S1HFnmS6DmoRZUz7bjh8c9QZeIfQqSUCYbjBGuZr-KeJr_o5vFVLpBJC78A4kd8ThiOCefArwlDCNWJn3BJaVpPSKhWH-Zno2cePfvFxEP4-Sc8rwERCu6iKEqpiLPUI_MpB4ykat6yKD5VTRH3bReMdpWN-QVXDIvgWKOh7K5zfKyF6b-nevDe2nq5wPms_EShXQ-013VNBNyaijn3AWVuDinA6ezQ7TdJZK3bDEcFz7yK6OL1E3QcT19O33hq9hoUPc1MT4A2GNWjvHGpWCI7z95SChiPnHR6diNI1kg5GtIZz-G2QITqt2FMmQkBVUzLE95FMjWdgjbumEnyHDmtYGMtxGHxG0Qe1xBm8jhwbksh0tl8ad0Tst8pZ5Za9WmIJNwZXyQdYm-gDxCb4ftmAAorK1VPj2C54MydTG-XgmBrTzj7RyQyeKX0N0cP79_eTTz7HDx9mv7FZC9Xb-JEPTzmmolpYv-KAV-4Lp5RxEYPDCFXxOn9WBXyFGHqKsql38o11VcBt3iXe2QajPJx4ewcFpBiM3j3Jeq1sPirv1r7t-vjN9h0tKtdhIO9kD1TFr4M4OfQ8H3u7WUboaln4rvGcFzwQQUkEx_s27ritHH7mb2XFRNrL_IObIKJunLd-uRaVX11dvb0cFKY1RWy5mA_gxhYy4GvlYDiZJfNf7V1UhpGEGrR25PphwzeyVdfNPlEJLbpePlJiyWfOHU4D3rmb_lVxga6nUgLKyZR3poHaqGVQLT1O5RUbVt44axzWJTifBqxXNeayR0u4ajBgEne7b48KWA8GjaoDtK_vtm6vckqYW6-vS8EYVvfeXbaxGFItpmod1SQYAkakKFof1JUhQJLoJ-OupVj5kDx8p6r4ufMhZr-rgFPOOfmrum6aIDnNYpwylMifL6b7ToQmsu1cdJjgZ9V2Fs_34GgWU44lQ3ml85EBauFtjSENfTEdgV-wH1o4Jox0UsqEYnWyQ4yLHlQq-vka0rlJc8ldDsFBh7UqXNccS24D7AU5ukHb5T13uCzI4imvSTmcz_mORy4bv0rhDFtJ_HfIFAi4wIBOiw3Se1h3tNiii1SCE1x4dXXx08aWW-7QPuCA5VAVz3bRfQwD4p9vEpWB6HKz-GA-ZtzL3TkrbgKgCtZggBsMxA01IUnSKEW1Kl74leNqS_vGneggHFYugdn0yQZJLplP5EoYAUoXfPTa2zGQ8XjOqncPr-5DVTyFqNoOuYTFfEOZn5SwaoxuQPve1lIiImHLQLYOnFzB5PWQCdZcozWN9zWcw_00ZtpOaW4CP4zikgB9-mRblU-lAGBlIrdNkcSCTDxoEmuj6jogEahFxACTIQekN0jKr3BOJmbk4u6ZOI3ANky0dwtTo4tGWeERY-88EI00szqst9qklpMIQcqEoXd2W2-8POiNB3veeJT-jzhka6JZKmmSaS4PbJKN0dwQeGfXkE2NoEhg_rFo8fzyLShruZicBx8bXpT0JN8HjY8TzKQzoocmxu6YTkA4y2DFBgu2_ngo_qBWWZtc0LtO6WtKjm76ZU6OhKsB8ctuUk5ewMT61eCZ32H1ryKIi52i74gJ5X24eDau8lRNO8nkDuEoW8koWoLKMMojimF0QNEh2baWPxLLxUI540817h-iuedYslGggiBdT8OOvTD8dSctWe9RHBYqQMvoEhvFhQPaKtPSnx-S1N3Ocvth5R-cwsWzciT9QXl6egroYjDctP5ruh8fJYLsdFh3rH2eHNv8GFDpRmbWOdz9JvydohT6Uli9FICJBE0KOqk1wXFEitJ9-YNvJicH_fg38SPnAmfALy-fvrh4meqbS0qrIJpx4-q7dNuSkj9U63_Qhz9zNxePJOnJD3VQK8cdbtQzByyWpkeblpc4wabrpb6_W9zCShNIchA6qzTuGLHlFTn_2fzHA1loVS3dVi4gg0_Y4xl2_nX55ueE1-mu9ndA0qoTJil68Z1WIkJbe4a4lKCtORCl28rlKpYml-llgmzGOV4ot4ZRD3wXjFCjzpvBMdoafS10Iy26-7A8PH0y5jtXGyaye8SGSFwq7rqjnj_q8l9_f7v5YVArpYH1FGHVYIrUcCXVFlXIEdi23xcwabE2fXsgCZXW2N2dgwP7kBcGAgXad-vUSHJJSFENVmvlYI5JjTvw6Ud2jW-ReQvfHKAnLt040PbBlC54AVPCjEnJk2zP67sqateYzCOGyHxDqM4G5C-hM_IaQSU8v_xPuYnrPtD_RTChzgdgzauHLpKgoZNXhAYxwwF3kdD2VmUw-GNI8BytpQQyFFWIQhu2Z8OSqw2OWIdF8C6O7a8c0_XgLbx7zoTujkeVM2YD26cUpst-eAfJ_IDgWDeor9PblHzmwoTJDQazMFjDV9AM92yXcKTbsfwHo3vt9jq2feh6mmSna6Vwey_i5DmpzOTfoiKUPAQVGR3kyWBi-IrEsPeNEvd3lUjdeqUE_8SKJMrcDIi3VMZRlNFBwq7c4yi-Yt-EE6Hh35HHvEheFIaHPcFeMVFtjo1qCcdLE5t-Pk0EHt2NCd6xRRB6iyf_h5H8tohOBeMlK6Eq3vCPGoBteAwRrrxzTeCRfcbNY_tAK-v2sE7SrLj9Hw
