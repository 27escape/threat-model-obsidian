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

[web]: https://27escape.github.io/threat-model-obsidian/#model=zrVhtb9s4Ev4rA-dDGsB2Nm33DkjRA9q0dy12gy022cuHuujSEm1xI5ECScX1Bvnv98yQsmXHKW4P9ymyNJzXZ54Z5n5kR-ejF3Sj56TadjQeRfyOJtaaXtNsdF15rSJdulLXtbHLc4qVplWSno1m1q2s9iL6k74zli67unJ1rWzJX0NUsQvyufRqEeVd4dpe-UbVOTmrqVVLTUH7O13SfE3_MvFDN6dPeBvG5DtLMMD2O8gcB5p7t8LTmG61buEcNexmSFLwOn-fip9d_OoWX3vjn5P1LEEmBl0vZqMxvBpaPSbER5ULEepnoy8zq0LomjYaZ0NS86tWJS28ayj44hThnI4pOleH03ln6nKCN9Pmj0DICJWuCKfKF5WJuoid19OmJDj6w_Tl9Idknb3iNCC8C2ejtnFypYvOm7iefHK1Kda0cH5uykD6Tvs1Fc5aKIND9Cw_T-AJHVtk9PhEnC51KLwRr-H0770N8WnFmTKRUGfolECQq2BKfU6o-C0yj5RZVGRhaq5Dn7MQnYeSKX2MXJsglWnrbmksnEfeZhYwWHaQGdOd0auUA10aHISwd92yIgU9eD1BzRAX_TKHZaMQS6hMM_0jnEzprSpukVL6_Pks5eRb_PJl-juHtVBdHb-y8oQxFdWidisu-Mz-yZAykPdWR3z9mB9nI7qn6LsQ5VBn5VkDsPSQT0l2tsUYHwbeniKvQ_Sm2NVUu0LVWVU-Xbim7eKj4ztezGyrfUC5-Aw-_tabE6Wvs9qHjVjQyAYL3lSOccEvIpLLFRye26QDR5FHPEMNhxj2kH_wEAG2lXW1W67F5Q_X15-ueofDGu433MwHeGNLGXQ_s9RrZsv8E8CNyjCThAoHBqnvDzyyDWWAx5gabTt5SMCSx4wdhgGf3IX_bHSJI5DigjKY8sn0AuBbetWEV6m9YsXOG4sYdDkm69KL2qlS57YH4-hVpb1O5h7241EekjmgQXdApnw6ur3OQdeh4rdj4Rh29_Sp2NhMUI1O3TroSTLALRgpitcHfWUKEBD9DNRIs7KS_PpJV_W31vmY845gJ4w5-YkSTRIlf6cYRyLxWswd6W-qaWv9eo95pjHBKcXEkiiEDgeDaJS_LTm_TM3smcgDVa2k8skwvAhPWCbhKuv5jutXFWhAUuy3lvhnXz28XwAYttA8zmQeMHp0rYHaCCNWevXD9eXPm1geeGo6r3t-hZ23u4w7bE0hqkfgYXK42ggfxEjmojwxs-PGk1a-NrAFvwIPudTdyaOU_tnoHdLCHZDODafDQYoCSQnBTP6x6e4rnvEZnYMmb72LrnD1kFz4fS7_zYvrM3x4QxEo0dxWEj6AnXaGMYaZKSqAoatLga1Y2G4F2wQeXdPRxx4JtbnVtamcK2H4LL0zTasKJuYfB3VJJIs4Np3yRpBKKxN5lIklNmTiwZDYG1WWGBRI3QKkSkc9BoSvMeQUM2XAfpAi54mW9gyhUjoC0BeYzTYaVctsH2bnuXhU8KaF5Gy8SWMgDemEhH6etdtsvD-Yjed72XiZfg_2usZEs1QyuNK3_GIDNmZYlMjZek05VHRKEOp9JV5cXH0iVdfcTNYRKJaFkp_Bdb7QrxIfJB1IUhVj-yyckOwRfRQbLtjm44XkIzRQnlLQAYoFFEmiq26ZwZG4zmv95y4oj97REdzqM_MXov5NDHGzA3Nt4CXvjC7fDrs8ddMOmOwhwuMome56RG3DeynhSRgi-H-N4J_inuOCsecEZmc6A2-Uwyiy89LbedIlpHJ5WVAWmEHr32CV5TWydVgrEoMUWGtvhWWT0NPK8msIDGj-ekPAuyo2_HmlmGwGVDcgt_u_3mU_9m4FSUqN2wGIR6eO6rfjogaTBr5YDFkH1WgwvrvmQEFUUej26Xr0pCuXHVgGy7Xr1D-_vn_z7vI9xv56Y4wK7NBzndwYVGwYx984Na7RTNe8xGAmMGBjv0H0oYDCBF5BZ2ylTHI8H59C124wmT77yjyaI-c94AELIxcjAOTi6t_jTV33of93gX6ZFQASkO6bRxgvtHKhqbTOtxPF94umq1Xmu_-tKy4QQki3S5zCyGe23OqmJXMbHbMPWLNsHMY_s7yleMyCmwueY0_c786ZBLe3Ot4SXH8ly7QYcNWrdHGbrsnyyHfMEw4N2DYLgy_3UMJAh98yGh6G9p8PVuztZri9c79JttOGKyuNE3Nysx3nnQfYAmoYh-A3NHW6vRwZXuF4wXnkxNmuE4m_Vko4XaJIpsxdfz9dYqdDd8nczBZ27T6LkivOjT-R7eM79ngcyOWm_x-DzBMJUW3URrWkZ0vM824-SXuLtncGteSIAKVan_wXQfK_ObRV3jhBJQz_wn9UT2z9vUxWhJ3tiN_sLxr8bp9oRW6P6wRmo4f_AA
