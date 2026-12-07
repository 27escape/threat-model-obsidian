[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

The plugin inside Obsidian, grouped as `docs/architecture.md` describes it: what it reads, what it draws, what it writes, and how a model leaves it. Open it at the *Component* level, and try the *Edit from the sidebar* and *Save a report* scenarios.

A draft, read from the code at 0.4.0 (see [the index](README.md)); a person still has to check it.

**Questions for the owner:**

- P2T2 (a huge model freezing Obsidian) is open: is a size limit worth having, as the web app has for links and files?
- The clipboard and the browser are outside Obsidian, and the model goes there in the clear: the two findings ask whether that matters.

```threat
title = "Threat Modelling: the plugin"
owner = "Kevin Mulholland"
status = "draft"
scope = "The plugin inside Obsidian: what it reads, what it draws, what it writes, and how a model leaves it."
out_of_scope = ["Obsidian's own Mermaid renderer (Pele) and its API", "The web app (see [[3 Web app]])"]
assumptions = ["Read from src/ and docs/architecture.md at 0.4.0", "tools/check.mjs holds: no network, eval, shell, notifications or HTML strings; only report-note.js and editor-view.js write notes"]
description = `The plugin's parts, grouped as docs/architecture.md describes them, and the ways a model enters and
leaves. Back to [[1 Context]].`
default_view = "structure"
level = "component"

zone app "Obsidian and the vault, on the user's computer" { trust = "trusted" }
zone outside "Outside Obsidian" { trust = "untrusted" }

person user "User" { zone = app }
store vault "Notes and .threat files" { zone = app  technology = "Markdown files" }
external pele "Obsidian's Mermaid renderer (Pele)" { zone = app }
external clipboard "Clipboard and save dialog" { zone = outside  icon = "clipboard" }
external browser "Browser, with the web app" { zone = outside  link = "[[3 Web app]]" }

system plugin "Threat Modelling plugin" {
  zone = app
  container lang "The language" {
    technology = "lex.js, parse.js, model.js, rules.js, protection.js"
    description = "Text to a model, with errors, warnings and findings; no Obsidian, no DOM"
  }
  container views "The views and the report" {
    technology = "structure.js, sequence.js, dataflow.js, report.js"
    description = "The model to Mermaid text and to Markdown"
  }
  container block "The threat block" {
    technology = "block.js, block-menu.js, keyboard-parts.js"
    description = "The bar, the diagram, the register, the Tools menu"
  }
  container editor "The Threat model editor" {
    technology = "editor-view.js, src/edit/"
    description = "Point and click in the right sidebar"
  }
  container writers "The writers" {
    technology = "note-write.js, report-note.js"
    description = "The only code that writes notes"
  }
}

vault -> block "Model text" {
  protocol = "Obsidian API"
  data = ["Model #confidential"]
  threat P2T1 "A model from someone else, pasted into a note, makes Obsidian load something from the internet" #I #T {
    likelihood = 2
    impact = 3
    status = "mitigated"
    mitigation = "Text set only as text in the block; labels escaped for Mermaid; the report shows HTML and images as text"
  }
  threat P2T2 "A very large or deeply nested model freezes Obsidian while it is drawn" #D #low
}
block -> lang "Builds the model"
lang -> views "Model"
views -> pele "Mermaid text" {
  threat P2T3 "Redrawing what has already been drawn loops for ever and hangs Obsidian" #D {
    likelihood = 2
    impact = 4
    status = "mitigated"
    mitigation = "Each pass leaves alone what it already did; dom-check.mjs checks every sample settles after one pass"
  }
}
user -> block "Views, switches, Tools"
user -> editor "Points, clicks and fills in forms"
editor -> writers "A changed model"
writers -> vault "Writes the block, or a report note" {
  protocol = "Obsidian API"
  data = ["Model #confidential"]
  threat P2T4 "An edit is written to the wrong block, or over text the user is typing" #T {
    likelihood = 2
    impact = 4
    status = "mitigated"
    mitigation = "The block is found by its code; nothing is written if the code is no longer what the editor read; writes go one at a time"
  }
  threat P2T5 "A report overwrites a note" #T #low {
    status = "mitigated"
    mitigation = "A new report never replaces a note: it is numbered instead"
  }
}
block -> clipboard "Copies a code block or a link; downloads pictures and the CSV" {
  data = ["Model #confidential"]
  threat P2T6 "A downloaded CSV opened in a spreadsheet runs a formula from a threat's title" #T {
    likelihood = 2
    impact = 3
    status = "mitigated"
    mitigation = "Cells starting with = + - @, a tab or CR get a ' in front"
  }
}
block -> browser "Open in the web editor" {
  protocol = "a link; the model after #"
  data = ["Model #confidential"]
}

control PC1 "Local-only rules enforced by tools/check.mjs" #verified { covers = [P2T1, P2T4] }
control PC2 "Report text made safe (tmReportSafe), with a test" #verified { covers = P2T1 }

scenario edit "Edit from the sidebar" {
  vault -> block
  user -> editor
  editor -> writers
  writers -> vault
}
scenario report "Save a report" {
  vault -> block
  block -> lang
  lang -> views
  writers -> vault
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=ztVddcxM3FP0rGucBmNoOBNqHZOg0hM6UKSkZSOEBZ0Delb1qdqWtpI0xmfz3nnslre3EpuSBp92VtPfz3HOvrgdmcDg4EGd1N9dmMBwEfAYdaiWei8ngvHJKBnFqS1XX2swPRaiUaPnwZDAxdmGU45N_qittxGlXV7aupSlp1wcZOs_bpZOzwGuFbbPsLElo43WpxJspHlqaQ7GooFUHAe2lH_afkLJY-1w4HRS-oU5UdiGkaMhQUSt5pTxOjNnGLnyys09Z8cfJIOt54AUcEKfKNVKXUGZK5eDPwzNVq0csVgcvjs9eTQbDZPFCTYVsW_HQKyU-fnwqPsSFi4tHk8HFxEjvu6YN2hoflb2FC2LmbCO8K_ZZaGkLvy9dUcH8InROjZtSwKXH42fjx1FVsLb2-0Wlistx84-He3XpD4WxwqiwsO5yKNSVrIfCV8jMEBtBz3Qho2LrxB_np6-FDw5J80fCmnoJ_1rrwghH1RgiyRJV6mDd6EqrBS1xQEmW8uxMqXzhNHsDZz6vMobItdIFxH7ubNcqmO-3uxVFTJEOIKeJuSIMLeTS9wlTJijHFk1MTN5YvJDFpQgWMX4iTiwOfAkXF-PPZNRMdnX4REYzkOBlx_oo27W6gkBaLmzTWgPRtDwxX_HOmVvlvzfmigQOESX-6rxycJD-72DXZCCuBVT4wGL5TQHf4iYJBcAYvhCc3rKCW792ZuPniWnhNZSSQmz_7ZMylvqcjb2hKrIumYhDf1Fy2PBxiMU50zWla_M_gRRUxtZ2vmTVp9JdlgT2fBqCEVHljKxFC7iLjbLYURJbrOuFFLVup1a6EpJO-ncy1COhAoJhzLqAHDahC4YXMpZ_u2Xf1NlFDNGL-AYK0KGKOIrlt1UwGOuSBW_UaQ6-XyIVTaagu1zX05y4nhix5jZ9weQgNZEfyG6euIFeOzlX-Zc7WajVF5TZkGrHK35j_POb65CYuOssFRCKDp8EXpK0WYrQh-hQeaQSShFRzllHDCmdocrn-M-0KSMNgD5ykokyxMs3p1H-zaZPVFo-ORXfc6VEDtnpYF-K7IhX_3bKFPGjlEHOaruIzrKYb7kHXZEb4GNGI3FAtARrCdBb7Z_WFuQRpaQq4aWddvMuW8Zvo0aZjj8v1ZIROWK6-x-DpxLIpCghwHMnm2EK2VwDaWnrnIhdkPytlkdCTvISIhNH8s5ODzaZfMjNhtb2dxl8ZrWJ0UTZIVo6kp_T8yoIqh94s9VEbhIuwyN97bSLmsmID60lPvegbwWTW1YB12GWzL0-96ZkFtdxZMbRr33WTyNuAJZsFVWULWzsCz37c1-nbYJmbNbx1z04O0METABpcSMUGUZnB-dPIOM4JSX2ddsoIgdVe0W1TQyPcHJxkr2ocnkJ23vFtcVIQH-FiniGhVDsNbVB9HeYvfdK7J3nkNb6UtW6sraElQdxTTetLKitPI3fa7NWo4OeS24zcS8tbFCHVyGGGI2b6yrln4N4BCqbwh2BvEjq7jNgMlXh0RoPYPoAH8dZg6elBuzns8g19Kyid8DRu1JuCR1urmhWKZVqYYlRHLkcWaW-rgdtUaFz0dSnPc-BRMx7L8UeKIWBELMPGCRCftFpjExsLEvk4YC2cCTz22neiAvYSa1wnXEyiFY-PBU01pERlD6eRiv4LGsaV5diqpSJJiLTtvUcPYwlLg6qknh5bUKAE9-T52f3zvPvsqgIjj4PxOjAgGmenrO5JeW0tM1oNW3ym2ebl2jfTYugADC4FUDIDCAVJIhEr5cijzFrdfieggomQmeCQLwx99Ef-WTPdkxGOMFUlLtWDQAClYhew3-l0_hvRUHHsBUBzbChY3mT8pyGpg-RPHp8Dwl1MoOYavSHMMUzMtCwl4RaMiwAGiAGnlycBXpW9lhCCJdiHkLpp7BsATKCyfkPgsl5jgqpm9kOsZ8u-eJD7EtDQ6SpNQ_0jG1kdtZEygA6kuAitmgr5YoQdpS5e24ZNjghRdCN2soPP3NSU2YoJOlnmdOEOFDN52Dcw9FjMMyiTzoXJD5qWfTiDxO_mK6ZYuwlFgclyXId5T3PbAy8ttUshUMSjzDEaASl6loYIn3cmjSPR6uB6uTd-4y9-4HrF_YoS4atkCRwxTVsNlT7lm_PlQLTu86QdVRKXS1jx5FJGMZ9vvB_P8bu33JOFBUzfnCBKZNm1efiJzESvw3JEDmlcJ28FXNF6HjAdY_6CFsjv7oPvGkJjaa_CWwOSRvFnHPRN4TEZHvfW9k8bNAY5CDx7ITGgNe2kPUoXq5pfMdFFiEuFFfQrSs8hReQwy0d29cAyhWRFDTSSDFkurggR1caDrjNMFqZFhqkGWw8U-JhaOLGO3w9SrM_wogGuksNDy7x3lMoI522kZfQJujRzyD95BdDuDlc0comd9PKHV6mxdsszPHrVacinAze0d1Q3rpW3FW60dxpYaOT79Q3uPkP
