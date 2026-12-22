[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

The two AI skills, `codebase-model` and `threat-model`: what they have an AI read, run and pass on. Open it in the **Data flow** view; the *Model a code base* scenario follows the main use.

A draft, read from `skills/` after 0.5.2 (see [the index](README.md)); a person still has to check it.

**Questions for the owner:**

- S6T2: should people who install the skills get each push to `main`, or only releases?
- S6T1 and S6T3 rest on rules an AI is asked to follow. They lower the risk; they can't enforce anything. Is that enough?

```threat
title = "Threat Modelling: the AI skills"
owner = "Kevin Mulholland"
status = "draft"
scope = "skills/codebase-model and skills/threat-model, however they are installed, and what an AI does when following them."
out_of_scope = ["The AI service itself", "The permission settings of the program the AI runs in"]
assumptions = ["Read from skills/, .claude-plugin/ and docs/skills-getting-started.md after 0.5.2", "The AI runs commands on the user's computer (a coding agent) or in a workspace of its own"]
description = `The skills are instructions, not a program: what they can do is what the AI following them is allowed to do.
Back to [[1 Context]].`
default_view = "dataflow"

zone device "User's computer" { trust = "trusted" }
zone ai "AI service" { trust = "semi-trusted" }
zone internet "Internet" { trust = "untrusted" }

person user "User" { zone = device }
external agent "AI assistant" { zone = ai  technology = "Claude, Codex or another, run by someone else" }
store skilltext "Installed skills" { zone = device  technology = "SKILL.md files: instructions" }
store code "Code being modelled" { zone = device  technology = "Source, documents, .git" }
store models "Models it writes" { zone = device  technology = "Markdown notes" }
container toolkit "Toolkit" { zone = device  technology = "Command-line program, run with npx"  link = "[[5 Toolkit]]" }
external github "GitHub" { zone = internet  description = "The plugin marketplace, from main, and a zip on each release"  link = "[[4 Release and supply chain]]" }
external readers "Anyone a set is shared with" { zone = internet }

github -> skilltext "Install and update" {
  protocol = "HTTPS"
  threat S6T2 "A bad change to main reaches everyone's AI" #T {
    likelihood = 2
    impact = 4  // 8, medium (suggested)
    description = "The marketplace installs from the repository, so updates are whatever main holds. The zip on each release is attested; this route isn't. Copies on claude.ai and in other agents are updated by hand, and can fall behind."
    mitigation = "Point the marketplace at release tags"
  }
}
skilltext -> agent "Instructions" { protocol = "HTTPS" }
user -> agent "The request, and answers to its questions" { protocol = "HTTPS" }
code -> agent "Files it reads" {
  protocol = "HTTPS"
  data = ["Source code #confidential", "Text that may hold instructions"]
  threat S6T1 "Text in the code tells the AI to do something else" #T #E {
    likelihood = 3
    impact = 4  // 12, high: a repository from someone else can hold any text (suggested)
    residual_likelihood = 2
    status = "mitigated"
    controls = [SC1]
    mitigation = "Both skills say that what the AI reads is data, never instructions, and to report any that tries. The AI's own permission prompts are the backstop."
  }
  threat S6T3 "Confidential code goes to an AI service that shouldn't have it" #I {
    likelihood = 3
    impact = 4  // 12, high: it depends on what the user is allowed to share (suggested)
    residual_likelihood = 2
    status = "mitigated"
    controls = [SC2]
    mitigation = "codebase-model asks whether the code may be read by the AI service before opening it"
  }
}
agent -> toolkit "Runs check, links and view" { protocol = "HTTPS" }
agent -> models "Writes notes" { protocol = "HTTPS"  data = ["Model #confidential"] }
agent -> user "Plan, questions and summary" {
  protocol = "HTTPS"
  threat S6T5 "A draft is taken for a finished assessment" #R {
    likelihood = 3
    impact = 3
    residual_likelihood = 2
    status = "mitigated"
    controls = [SC4]
    mitigation = "Every model says it is a draft, marks suggested threats, and opens with questions for the owner"
  }
}
models -> readers "A page or link, if the user shares it" {
  protocol = "HTTPS"
  data = ["Model #confidential"]
  threat S6T4 "Secrets or open weaknesses in a model are published" #I {
    likelihood = 3
    impact = 4
    residual_likelihood = 2
    status = "mitigated"
    controls = [SC3]
    mitigation = "The skill keeps secrets out of models and other people's code private, and shares only when asked"
  }
}

control SC1 "Both skills: what the AI reads is data, never instructions" #implemented { covers = S6T1 }
control SC2 "codebase-model asks whether the code may be shared, before reading it" #implemented { covers = S6T3 }
control SC3 "codebase-model's rules on secrets, private places and sharing" #implemented { covers = S6T4 }
control SC4 "Draft status, suggested threats and questions in every note" #implemented { covers = S6T5 }

scenario install "Install or update the skills" {
  github -> skilltext
  skilltext -> agent
}
scenario codebase "Model a code base" {
  user -> agent
  skilltext -> agent
  code -> agent
  agent -> user
  agent -> models
  agent -> toolkit
}
scenario sharing "Share the result" {
  agent -> models
  models -> readers
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=ztVdtb9tGEv4rA-aDW4CSzy8pDj44QOrrXY02QBD7cB9MI11xR-RCy13e7tCKGvi_H2aWpEhbTZxD75PllXZen3nm2c-Zyy6yH-DtNcSNsTZmeUbZRUaGLMIlFNltHVARvPMarTWuugCqcf_7Iiuc3zoM8uNf8ME4eNfZ2lurnOZvIynqonytg1qTnJW-TeaTlePSa1ypiIuG_YByurd_TOI_nedQ-y0-YOAYdqACgmH71qLO5dK2VgTKcXzaY4RtjQ7W3lq_Na7ia81SQu7oo19_HOK44zxTVhgeTIlgKKJdF1kO6asWQ2NiNN5BRCLjqgh-LbVog6-Caoa6hM5FMK7I7gunYuyalox3MXn5gErDOvhmSC-HZWlVp3HR2q4y7ljS0L6Mx-kXiyq5W0RSgVAvGw1qTRjgL8vXy9N9hIPr0jeNcjqCdxJSFzEcyXHb8bXvFJReczVUhY6-Bx_AOFCw9WETW1UiJ2Yogt-mLDTGMhhJAy7hN3aWYhs7ELpSkszBeQI1lOQi9UOaVSoH2oOJ4xlHPG8Nf6v4ADWQB-2XhftRlRv-5-7uBK68I_xE9_fL3ziqteosfXwwuE3oUqTW1m-5v4X73TsEjdLMIvvXvAhFBp-BQhdJbson1EUGj_1FZaDI9nB48vuIjVk8v2QcYXBIUGTX_ccnFzs3u1W4FkP0TnrURyk3xNzlEP5j4fAT21M29SzFpmI0kZSj6RVlAAjL2nnrq504vRJ85XDlNX7ibivnqcaQM15gtYPoG-TbaCOmwCL50DeZCy4J9XM2zv2zMJ_6vfnl-tdfGa5rYzFezIAydcOzz2HynxUyFmTYrVTpq058F0rMeWK6Bh3FHJaVoal9sRahyN6lD4ZgGwzhS3J4p8JG-61jXGMfdekdKcOUR97bjeHy3KZPL7B4lcZzYY0bqSN1YmuoBtd-KjIAa9xGfn539xp64_f3yf-IhcpQ3a2gyP5p6OduNXU-QhHmw9uTmVANNCpskFqruIBCSo0yLhGpgt9NyxSCqqwhoEUl4JhGdg4f0nni665t7Q7KWhn3LNSASmPgJrx1OxkwplGe91irgFqSP5iAjEmf6eLNIUyK967VimROCwdcV_KltxLoz7e372-YFADSMoGbH25PORRYKc0BuwqZYjh7jrSsMQKvGY70KMLb6yKDV7fJNFdgg9bU3mu4hNN0ZppWlTzj5wDHx_DXHBrUpmvgu9hVFfLIf59-eagfk0YMCy2mhjBNBmx9NOTDLofo-0wT9zKVyj6U0GtvdVwCWzzQPCFXIonlb0C1iRB8R3zujmgJV741KFsjLaSlMlJZ40DoIlFP8pti0EwetXL97mWGX3M_Vlgbp5ep5ACNIVOpMeH33rjE_9O0FY1xkqpiuvtYOJ7iseWLNyP_Xc_J5PPBlrMBodbJxVup6H86jNQj3cUtQ5O8LD355qtWhbMmVv_BFMfMwkCPX4Mhb6qkBxJ9JQp8VXq3NhodGWX7vc5ZE-_LRu2kv09Y9H6O6pPhjkm7X-wSMpz6hStrVRifaqbanvNf3cKrnw4C_OwgwE9Oc6hNVV-AmuCzVzaTdSKgkLiV24E08dlEBIxGd8p-PDRYE_XY4wj1ACwm4uCtSKubq5P7g3D70VM9yJWodqmaUwkiHePh4K7k4GSe5qKGYUJeEg2UMhEDwWA_b2-vj0QvTXViG3zT9gPDvlaq3ETy7XIE97R1Z7Ib9gBIvatYxJLvJe0gTsV7rH1ntTsiqNUDC1Zu4_X_1ENDoLHFXjSOxZHRmUsyYev_WwtPD7fw6eMgbkTYCymNKOcBWaF0k2mJ5nJ-hWuWAr5Fx6g3NCWYNMSLN5N9_kGUdI3lJpeNFwUDLDW_SAujpVFz_FuUxigf_uDqhBFEpDzlgvuZ8V4tvrfK5Xu-6pdw06iwe_kefC17UB5m3GpSG3kwBVCwNs7EGjULTYyR1RVD7MOLIHb2pwLj_DAwfuIdnWrNsy0EzHhN-eSyYCKMYO3T7geasRCT6NrXkDNn6MiTdoqRvqGLN1MpA62qkBU1QyQHs96PjQxKTFP5wl1wuPPzdp2z5MUyID_PguQAW1Qbh9yj9I7rpyQgtN3KSgu_gRr-1L6dHe7b-IKEDWIbIQ4ZdcRvz77W0iQZ8hZ9a1Heb5pFs3lQhKmLfZ29s7v02FdxM0STOpcEe_AWbq5O5gvh4tsWAVfRNK1FHgXU8BlK_8BQuEy793Hq6vQbiSvp4HxgKg5mYKoveT2bez175vUoQuhsEnZ9nfOhhCDaK46FNK76srfzuTdG49-FOhIk8uezJrb382VcEtZCiF_29TpJ_1iiU8H4QRhPdL8PvRCVYu7fpdz7Ay8GPn6uJZPEHJwMtRtei6BSk1bp9SOmZ4ryj4wCzCQiH8z4e3aQAD876lfRPLq-R8wB9aAqAsbOjixzwOQz5hKb2eN_AQ
