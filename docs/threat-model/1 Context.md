[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

Who and what Threat Modelling touches, and where trust changes. Open it in the **Structure** view at the *Context* level; the plugin, the web app, GitHub, the toolkit and the AI assistant each link to the model that opens them up.

A draft, read from the code at 0.4.0 and added to at 0.5.2 (see [the index](README.md)); a person still has to check it.

**Questions for the owner:**

- Is two-factor sign-in on for the GitHub account (control CC4)? If so, mark it implemented.
- Which AI services do people use the skills with? What they describe, and the code the AI reads, goes to that service.

```threat
title = "Threat Modelling: context"
owner = "Kevin Mulholland"
status = "draft"
scope = "The Threat Modelling plugin, its web app, toolkit and AI skills, the people who use them, and the services they depend on to be built, released and installed."
out_of_scope = ["Obsidian itself", "The browser itself", "GitHub's and npm's own security", "The AI service itself"]
assumptions = ["Read from the code and docs at 0.4.0, the toolkit and skills at 0.5.2; a person still has to check it", "The plugin makes no network requests (tools/check.mjs enforces it)"]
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
system toolkit "Threat Modelling toolkit" {
  zone = device
  technology = "Command-line program for Node.js"
  description = "npx threat-modelling: checks, links and shows a folder of models, by hand or in CI"
  link = "[[5 Toolkit]]"
}
store folder "Folder of models" { zone = device  technology = "Markdown and .threat files, often in a repository" }
external obsidian "Obsidian" { zone = device  description = "The app the plugin runs in, and its vault on disk" }
external github "GitHub" {
  zone = internet
  description = "The repository, Actions, releases and Pages"
  link = "[[4 Release and supply chain]]"
}
external npm "npm registry" { zone = internet  description = "Pele and Lucide, used to build the web app; the toolkit, for people to run" }
external claude "An AI assistant, with our skills" {
  zone = internet
  description = "Claude or another: drafts models from a photo, a description or a code base"
  link = "[[6 AI skills]]"
}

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
user -> claude "Asks for a model" { protocol = "HTTPS"  data = ["System description #confidential", "Source code #confidential"] }
github -> claude "The skills' text" { protocol = "HTTPS" }
claude -> folder "Writes models" { protocol = "HTTPS"  data = ["Model #confidential"] }
npm -> toolkit "The package, when npx runs it" { protocol = "HTTPS" }
user -> toolkit "Checks, links and views a folder"
folder -> toolkit "Reads models" { data = ["Model #confidential"] }
toolkit -> folder "Adds links to the web app" { data = ["Model #confidential"] }
toolkit -> webapp "One page with the set built in" { data = ["Model #confidential"] }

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
scenario codebase "An AI models a code base" {
  github -> claude
  user -> claude
  claude -> folder
  npm -> toolkit
  folder -> toolkit
  toolkit -> folder
  toolkit -> webapp
}
scenario release "Release a version" {
  dev -> github
  github -> npm
  obsidian -> github
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=zlVjbbhs5Ev2VQvvBCdDWjHPZBxs24PFeYux4Y8Qe5CEdZKhmSc2ITfaSbCnawP--qCL7JskZ582mSNbt1KnD_p6Z7Cw7hWtrAn4LWZ6F7CwLKmiECyiyh8qhCHBrJWqtzPIMyrizyApjNwYdb_s3rpWB21ZXVmthJP3qgwit55-lEws-4UvbdBcj7F4OjW6XyuSggocNzkE0TQ7BWr1SAYSRcHUDfqW09jmECqFB22iETWWh9UhLdc776EePbq1K9PTPFiQ2aCRYA8HCHGHeKh1ycKhReJR8SpHPWqOccXRt-GIXXzqXPxXZ-7lXUglD_qFeFFmeApk7u_HoJuv_UuFdOz_2fLNp6mMPdmPAY9k6FbbDYYoputqf_1wY4X1bN0FZ46PxDygkLJytObjSSuSbpS09iAC_zt7Mfo1ZGScsZitueDt7dQ4CGnTeGvBBaQ2V8JSQssJyBSoMXsVSQC1W6MFYMBg21q3A4X9b9MHDCzLjf-GTs_qrBzQL6yjfKrzkECT60imOAS7gz4-VZZc2lQj7pQ-2LSv0edqCDiG41gcoK2GW6GfwD1FWYBdgWxczufUBaw9amRUHESosTE03QiAbtkFD3kDbzP4kdxai1eHLWuGGIeiDa8vQOqRqa1yj5uURwAvzP2sQJHJ1iuwPj-7YQ2nrpg3oigy-Jy_pIP-FssjgMR1UJqAzGKDIbtKfO2daMzlVmFSdluAUDfIJvu6i8wSmqS2yj04FRjpnlXPgQRkwlpato78JGqmporFkymGpGoWGvLy3NZIlT_8KTu3YfB_PngPvOdcimgZfCUc95Yc7BnsS11Bkt0KZIJR5XnzML2ew6cIcNUDqYM_ojTmMyOggvE9i6RcyXBiY2qaFXesfWsKR8UoidBxwBtKJjU-5zgElkVZkIC_W6MFhY13whCPgLPBdnz69gjs2__kz_fTYu7vBuWiaQ-4OVXuev-8NQiOWmINrTVf6NmI3UdU5QaOiyzWytyrsOfoaPkbDu552BHPA1fTTk64GLCtjtV1u2ci1rWth5IlW5LKzSydqWFgH_7ESZ19T8nbjM823BPWTejSYiIl8nviAya-yG4LgwmqJjrijq9Z8CxXtiJ1xfbMX-1t4iJEMsQfrsLuqyP65c-chFO8EeyvcShJzkeVZ6tWF0sR6dhGQSyUYN14F67YRz_iNmk5osN34GSbRc3qH2JyAFQZWdxHQkWwJt2tiRhqOUvnVjtmlClU77yfaTmk7SjhUJ7I8RJPDVcnzLB96luzfiSXud8kb-BA3xUq2TaO3NAtGfdN7aJqaUVGDw6XygTP3DNK6Qx2v_70tlcScekSyPmiVlmPCPB8P1pwRmrRHsJTNnZSVWrSSBsaVofEuvFc-CBNy2KhQ8QSLg_knknkd77QOBLUuOmagRegoKGoDAU1lg81BTC6gU5Ey58LjXrL_NgirPruF4Rl0cjnwaJoylLFIdzuDhk6mzSeXY7iSdul2n3csnvhxuI6L1jgbbGnjKO4F19XdTZEBSBFEVEPMOHBUWrNQEk1QQhfZZypC53VPp094PXW2302DbDwt6Yh1XZ0m3sXZxjIDZXem51f6J03DILaelSfPragdchCLgA6OEsX9RWTMnZExrk8fTlNzxfuZNdgVh4JEFAizJUCRPV5XHhrhI7hj00eflOmla6V8opyjGziqUaq2jjED1CqopZi0dbLsuyhy2FSqrLrrPBhcoyMdwQ0lKJdeBTxP9OzFFrzthB4JdOEQaiETOB8Zg10tJxKFtMVIWHz_-fS9os7sREqXoIV1G-Ek8lBoBGky8LbG6GLTzrUqD2ZneAVFtfZkzjgaiUQ1nt8sSwxdIOdjtukHV3IxJlsQhphwSF9wPzdbsItxwoZE7WLa92ig_YnTx5vu0a2TtiLtsN-M7x4e7u4j0fWtfXI5jIe_243Rlhp9mDTHvuP6gx2UrpxW5zVXJ4i6QQo-ne-x3TK8QuVsu6y6lqpbo8IWtPIkPY4eutpotUKtKmslXMCruKbqRpSkvt8OeSNNOo7lrvVkqxeZQSz7SA7w1P39O6In0YaKIFcKAs8FyXwkA0O246S6ie_MmKg0a-gx9cOcd70wzBa_YtR2qvvp06P2uI8Kbjwbdnol52dA68qksQ9x7BBQ7w0BPE6QY4jPpx_Ekk6dXA56KrH0SEz9VShPjwDK8snlRKYSqMsVa-JNhQZIQkYV9GNPu6wPd13vyUx6UA4yk-CcopqcG89ANvmcSLrj40xdSTl99I7fBz9768AR6c0QFUr8fhLiVxKIT6VnXV2YoZHfcCNH8nJYolpj-oLh0zMTtUfi3pKETJRe0kIlXB2rRE8sFi9RK_Ar-ehhj4OZYz8d4L480RDz_-h7VCJnlJF7DnA1QZg8s0ZvIY6yiqW755_Oe_VCy_Du4fb3qKVrErPDrlimUpjjAPitRJRwCre_9RKLvjU4q-H6-pQhEqmO3wQgQkCeQvMtROndCWjKgqobjTUa2vAdSrsmVryI_Pk4vpiG3W8Dx4C25SpeWglfwYvUFye0PvvqrcmZpUr18qfMULEfNvZkIcpgHXi1NCfKdKqn7l_7x74LRpSlbU2gD0nASHL1S8bZ1Ar86Cvj1IfXnEOqS_yKNJqmCYZcVq5pKhG8CHU8ci8WmMP1_R3HvUanFmov6DfpA0OJRjhl44DuRMmYiAlWUyU6XumhSosHcBsfnJ0RomGS7f17IsnuiaKPJneJeWx0WNmlX1qbciat7JEYj-ldQtpZPOR_N8EHgAuglCrbf4KZzN9pIKapucf3JAcbyR7_Dw
