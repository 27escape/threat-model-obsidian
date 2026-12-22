[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

The web app: one page served by GitHub Pages, run in the browser, keeping models in the browser. Open it in the **Data flow** view; the *Open a shared link* scenario follows a link in.

A draft, read from the code at 0.4.0 and added to at 0.5.2 (see [the index](README.md)); a person still has to check it.

**Questions for the owner:**

- W3T1 (a tampered page) stays open: a user has no way to check the live page against the attested release copy (WC4, to consider).
- W3T10: do any other GitHub Pages sites run under the same account? They would share this page's browser storage.
- W3T5 and W3T6 (storage cleared; a shared browser profile) are accepted: confirm.

```threat
title = "Threat Modelling: the web app"
owner = "Kevin Mulholland"
status = "draft"
scope = "The web app: one page served by GitHub Pages, run in the user's browser, keeping models in that browser."
out_of_scope = ["The browser itself", "GitHub Pages' own hosting"]
assumptions = ["Read from src/web/, tools/build-web.mjs and docs/architecture.md at 0.4.0, and the storage and set links again at 0.5.2", "The page's Content-Security-Policy forbids every connection (connect-src 'none')"]
description = `The page and what it reads from outside: links, opened files, browser storage. It runs the plugin's own
language, views and editor through a stand-in for Obsidian (shim.js). Back to [[1 Context]].`
default_view = "dataflow"

zone internet "Internet" { trust = "untrusted" }
zone page "The page, in the user's browser" { trust = "restricted" }
zone local "The user's computer" { trust = "trusted" }

person user "User" { zone = local }
person sender "Whoever sent a link" { zone = internet }
external pages "GitHub Pages" { zone = internet  technology = "HTTPS" }
external otherpages "Other pages at the same address" { zone = internet  description = "Any other GitHub Pages site under the same account" }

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
  threat W3T12 "The page is shown inside another site's page, to trick clicks out of the user" #S {
    likelihood = 2
    impact = 2  // 4, low: a policy written in the page can't forbid framing, and Pages allows no headers (suggested)
    mitigation = "Refuse to start when framed"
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
reader -> shell "A set from a link, saved" {
  data = ["Model #confidential"]
  threat W3T11 "A set link replaces an earlier linked set of the same name" #T #D {
    likelihood = 2
    impact = 2  // 4, low: tried at 0.5.2; a set the user saved as their own is left alone (suggested)
    description = "Opening a #set= link saves its models at once. A banner says that opening it again undoes changes and offers to save the set as the user's own, but a different link with the same set name replaces it too."
    mitigation = "Ask before replacing a linked set that has been changed"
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
storage -> otherpages "Readable by them" {
  protocol = "HTTPS"
  data = ["Model #confidential"]
  threat W3T10 "Another page at the same address reads or changes the saved models" #I #T {
    likelihood = 2
    impact = 4  // 8, medium: needs another Pages site under the account, and a flaw in it (suggested)
    description = "Browsers keep storage by address, and every GitHub Pages site of one account shares one. This page's own policy doesn't bind the others."
    mitigation = "Give the web app its own domain, or publish no other site under the account"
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

[web]: https://27escape.github.io/threat-model-obsidian/#model=zrVltbxs3Ev4rA_mDbWAlvyTp9ZxLAOfl2tzVTVC7F-CqIKV2Z7WsueSC5FpRAv_3w8yQ0kqWem3Qb9KKO5zXZ54ZfRnZ0cXoEbzHGaiuGxWjOLoYRR0NwjOYjm4ajyrClavQGG3nFxAbhIWcno6m1i0sej76b7zTFq560zhjlK3o1xBV7AP_XHlVR35Wui4LX4m6AGcROjVHCOjvsILZEr7T8ft-Bu_UHEMBvregLd_fB_SHAWbeLQL6Am4RO23n0JKaQU6pmH-fsJ59_Ojqj_nyX-T2dAJ0DGjq6aiA6Wh46yG4hYXGhajtfDr6MLUqhL7tonY2iJifUFVQe9dC8OXJAmcnBUTnTDiZ9dpU4wXOJu1vAZStoHJlOFG-bHTEMvYeJ20FKsLp5PHktOAjZF6IzpMn6HvACEbb2wBqrrSV008m56Ir2UBOOwzw0tmINo6vsey9jsvxO2d0uYTa-ZmuAuAd-iWUzlosSX04Sp_HwZdwaJ3Fw2M2scJQes02wjP4Nd_B6izIrzqCR1UFMdv1MegKL0TNAlyHFiuotaGoZQ8nmybwJlIkAxvamX6u7WEgL0-tUXbeqzkWcKdxIR7DSkfnITbe9fMGFISobDXWluyCt7OgK60sHIVGt5PfwvEEXqjyFqKDX345E598ih8-TH4ls2rVm_iRhEtGqqhq4xaUHlP7mRJQ24jeYoTp6E36OB3BF4i-D5Ff6i1_xmo6gvv0FntnHYxid5puCfIYotflpiTjSmWSqPR26dqujw9e39Biajv0wVl-B6ajn_N1LPRZEnu_OhbQVnzwfeMoL-hBBMURHL63csf91OIn-qwMmxi26mTnSxCxbKwzbr5klb-_uXl3LQqvhLnYoM8S39KXJF9FKQXVIqiq8hj2XLKZrdPRpV2K1A34gKAjQs9mr-WWpettzD4MyxCxJTTaAXxrzIMvUwtZD1KWvpbORqUJCkODxgyyIb_wwB2q6ya_hQJatD1_kFznjymdKTPpzW0br9D2oWBDKL_Tm_Kg0mruVRueSsXHhpTX1miLVQHWyQPjVIUJt9AEXDToUa6737ZHeayyQYOChdJV-63bKuYCZsaVtwWDJKl7ss-2mxwdBpABTIAOQJAaWeuduhIqcV7_oO0t4wcJSY_3qoqfOudj8rvyOKYy4K-q68bSU-RXjGNCN_7yWXe_E6EDfu0Z63CAn1TbGXy2hZCTKDkmhtJJ6yJhZu1MhV4efdZdAFeTH1o4ChjDsTQKxa1BHKJtdKAEh2ZLELmiOecuhWCnw1rlbyuKJfUx8gKLbtB06Z09LvN8eExnJIeTnN_xyHXjFhJOv76JvuZMAY81erQl28DNk3RHgy3aGAqwDFXf31z9sLLlniiG8-uWOR292Gw4Q9Bg_zxIVMLG69XhnfmYoDjRi6S49oDKG40e7tAHYgSCJKKRRHU6euUWlqpN3hs2x50IPbWCf-PnKyS5JkKUKmEAKJ130ZXODLGVnqesev_o5ozgEKJqO6QSZvN1SASrgEWjywZK15uKS4RvWFOotQMPbuDgTc4Eo2_R6Ma5Cp7BmTzTbadK6ktPVjk20OJ8gIZ8f0MZpy2xBlBWwJrw-TCk_hkdUG-8hdLo8jYQxUg1wKEgla536nO-pc85wMkJPC7AuMUFVYhwooXXMeKKTrJipbKHMbElqL1qtZ1LpUkDUcZQAlsHDcNJgKPQz-dIXfhYrm111HO1ypyfsO4DkjEhKh9h0aBlyVhtJLA04_HzNXxdMlLAQkeiPBwS0lXHnbEnE1KLBFVH9HCQi4X7OmPDAmfkYrmYmI-wV-5vcFA6W-sKbdTKMAccBvCcNSqJv2O11kbogpA5KZmhP1PavP5DYXos3wfTQnJl9tQD395Q29MBnDVLSKZGUIH74VPW4uX1u0HQUpaJnsH1vsSniVizjOigibE7Csfg_MCKHQn9iP0RWmWMuKC3naI0ZUc3_TxVkTQgj_h5s3oPXsGBcYvsmT9h9c98EaFiiK5jknQGVy-G2SSws5FMdlfDISup3RSgUr-hJ4r6TW43OdnWlj9my9lClvGXGvdP1txRLMkoUJ5bQh8G5TJU5tuNtCS9B3GolYeWYDg2igoHSqN0G_76kAgNuEh9mpQ_P4WrF8Xg9vPi9PQU0Eavqbv_V3ffPJbhxpZ-2ZH26cehzU8BVdnwL8sU7n4V_k4FCX3BExkXgI4hQRMEtQxwFDFEpin0gWbQ451-_Dv7kXKBMuCn15evrl5LfVNJlcqzZtTh-07mai75XbX-lT78kWgPe0RuFz9UXi0sUYEBuchNi9lBWHEDIU8reiCwvVncTN8FJCkInVElbhixJmC51QSMTzOralXFtISHx-wT8niCnX9dv_1R8Frm7H8AhlJ1TLlZL9pecETC2p4cl4L63I4o3U9tquIBG7jkK5m4CwIXENQdT4Jf_jy2n52tRAqaY_KMsit2Qz-gbCKyZ4ifW9XmyL_6imZMCV-t1hlPU7rlFi82MaAz02LGEMBgHUEZ4kwPuu82cXvboaVaUXAQMAr5ZrESuEzmIjhb4gQuYaaszcXDee6SBB3T8qW3lcMAZaPsPGWsq2viAtTk1R3mvEmKZ-LoFraAWU8jdqVrZrlx0OJXLqU3ya3rMGhq326yp3Auwy3MsHY-vyH2DgLGdjQqwAzRJsWrfQmWBj3JG2qkdJCjMci_917zkNI5nStPWBrv9vjQfmHp8fj5cPK4Wc0EmyJWlP6agzZg3wO-_RU5_ySrJThjXEjcLA42gqVB5VOJr4nwKzhosdJ9uwPlVFlitx_k8hzAy8oACkrXLYWpJMzlxMtWl8rCDEWNPQ3wG3KNa5GqgWZ46APFf5VN2ZTOO-7WAVPTE0-SPW_2QfamMetJi1QbP99c29AGVM1MGj3XvGHfgPInEeqUOYxb7YZ2rYbSPtL5VW3KibtMWLO1N3-MjzJSfUu7GQr2BVhEHuBEi50bpbRMysN5bdRCOPv_R6o0sgZOjVUGzJbZOpEpjeXhUsvVvDtP90vlUd_DCdw0OuT9MNVaGn8IxGjYmek0grNZYR_KfKcTsKUVGBcFiatcq7QtyO1dPzM6NAOmvdM7G-mUC_3BpHyRmWoBneY9eSjg5fV_ihVMbBPTv3EXq5IArOh0Zr1CZTrOkAYx0Rdivb7tjUot7OuYy0s0JjULmfEordayYU6tAA5Jh9q7TfunlvYw3hl4_5K68J4F_gX5dL22pz2Iyzv3NM8EOCobLG_lXxP-mIgEHNyh1zV12i9QEj0lu3imux_evz2iy1pp_RfMpdwttIOXNo6v4z86irTVMagCMqyBihHTevpA0-6LaNoDJc42lZDpYqGYr7EVchWlnxQ-NeEg1Z9v2Lz3KLKvyDf-mPcrv3MfzXGpjuQvJ-aKiVllsVHN4WiuY9PPxgJ4aO-0d5YsAt8bPP4DRtK_XmiV146zMrETyktpiHnxzrC5sf-hJ9sbAnq23bf53Fbr5DQb3f8P
