[Open this model in the web app][web]: its diagrams, views and threat register. The link carries the model, so it is rebuilt whenever the model changes.

The command-line toolkit, `npx threat-modelling`: what it reads, runs and writes, by hand, in CI or run by an AI. Open it in the **Data flow** view; the *Add links to the web app* scenario shows where models leave the folder.

A draft, read from the code at 0.5.2 (see [the index](README.md)); a person still has to check it. How the package is built and published is in [4 Release and supply chain](4%20Release%20and%20supply%20chain.md).

**Questions for the owner:**

- K5T1: should `links` be the default advice for a private repository? It packs every model into the README.
- K5T2: the getting-started guide says to name a version in CI. Should the skills' commands name one too?

```threat
title = "Threat Modelling: the toolkit"
owner = "Kevin Mulholland"
status = "draft"
scope = "The threat-modelling command: check, links and view, with the engine and the page packed in it."
out_of_scope = ["Node.js and npm themselves", "The page view makes, once it is open (see [[3 Web app]])"]
assumptions = ["Read from src/cli/ and tools/build-cli.mjs at 0.5.2", "It makes no network requests; npx fetches it"]
description = `What the command reads, runs and writes. It has no other packages: the engine is the plugin's own code.
Back to [[1 Context]].`
default_view = "dataflow"

zone device "User's computer, or CI" { trust = "trusted" }
zone internet "Internet" { trust = "untrusted" }

person user "User, CI or an AI" { zone = device }
external npm "npm registry" { zone = internet  description = "Where npx fetches the toolkit from"  link = "[[4 Release and supply chain]]" }
external reader "Anyone given the README or page" { zone = internet }

system toolkit "Threat Modelling toolkit" {
  zone = device
  container engine "Engine" { technology = "engine.js: the plugin's own language and checks" }
  container check "check" { technology = "check.mjs"  description = "Errors, warnings, broken links, stale links" }
  container links "links" { technology = "links.mjs"  description = "Writes web app links into the notes and README" }
  container view "view" { technology = "view.mjs, web.html"  description = "Writes the web app as one page, with the set built in" }
}
store folder "Folder of models" { zone = device  technology = "Markdown and .threat files" }
container browser "Web app, in the browser" { zone = device  link = "[[3 Web app]]" }

npm -> engine "The package, when npx runs it" {
  protocol = "HTTPS"
  threat K5T2 "npx runs a harmful version of the toolkit" #T #E {
    likelihood = 2
    impact = 5  // 10, high: it runs as the user, or in CI (suggested)
    description = "The usual command takes whichever version npx has or fetches. R4T4 is about such a version being published; this is about running it unseen."
    mitigation = "Name a version in CI, as the getting-started guide says, and in the skills' commands"
  }
}
user -> check "Folder"
user -> links "Folder"
user -> view "Folder, and the file to write"
folder -> engine "Notes and models" {
  data = ["Model #confidential"]
  threat K5T4 "A very large or malformed note stops a check in CI" #D #low {
    description = "Not tried. The toolkit runs once and ends, so the harm is a failed check (suggested)."
  }
}
engine -> check "Errors and warnings"
engine -> links "Packed models" { data = ["Model #confidential"] }
engine -> view "Models" { data = ["Model #confidential"] }
check -> user "Problems, and an exit code"
links -> folder "Links in the notes and README" { data = ["Model #confidential"] }
view -> browser "One page with the set built in" {
  data = ["Model #confidential"]
  threat K5T3 "view leaves confidential models in a shared temporary folder" #I {
    likelihood = 2
    impact = 3  // 6, medium: only on a computer other people use (suggested)
    description = "Without --out, the page goes into a folder of a fixed name in the system's temporary folder, with ordinary permissions, and stays there."
    mitigation = "Make that folder readable by its owner only"
  }
}
folder -> reader "The README or page, passed on" {
  protocol = "HTTPS"
  data = ["Model #confidential"]
  threat K5T1 "One link copied from a private README gives away the whole set" #I {
    likelihood = 3
    impact = 3  // 9, medium: it looks like an address, not like data (suggested)
    description = "The set link carries every model and note, open weaknesses included."
    mitigation = "Have links say so when it writes a set link, and explain how to leave links out of a private folder"
  }
}

scenario checking "Check a folder, by hand or in CI" {
  npm -> engine
  user -> check
  folder -> engine
  engine -> check
  check -> user
}
scenario linking "Add links to the web app" {
  user -> links
  folder -> engine
  engine -> links
  links -> folder
  folder -> reader
}
scenario viewing "View a folder as one page" {
  user -> view
  folder -> engine
  engine -> view
  view -> browser
}
```

[web]: https://27escape.github.io/threat-model-obsidian/#model=znVdtb9tGDP4rhPqhKyA7fR2wDA3QdRkadOmKzls-REF7lmjp5tOddjzZ8Yr-94G8ky07ydLuSyLrXviQfPiQ-pzZ7Dh7ATPnzFKHLM9CdpwFHQzCSyiyWeNRBTh3FRqjbX0MoUEIcXeRFdatLXrZ-hZX2sJ5bxpnjLIVr1JQoSdZrrxayAkqXTdcjhDEwKQdDEDp2lbZ6hjKBstlDkbbJYGyFaw0rnNY69AICLS1tigr_LNTNf8pl1iBtqDDVOD14aNbfBxsXhbZO1fh9K94o-1aPtsSmhVSkeUJlNzF5qBVS6QcnC0RdABN4Dq08B0hwuXlM7jAOaiuu7p6VGRXhVVEfdsF7SxFax9QVbDwrgXy5VFp9FEE7Jyho3mvTTUpjZ62DCjA4-mL6dMI4yxE22AdWAxr55fg8e8eKdCPYLtrWGAoGyTgPFwVtkIqvRbb8BI-XTQqSFxSPMGjqigH39vo-9rrgDSFswCNEjMuNOglhKpGOh4HWVOMselrbR8SuLWFkgNZ2J9UuYTg4PLyCbx2NuB1uLqafmJAC9Wb8FHiKAxQQS2MW3NeCvuPswgVrnSJUGR_EPqHxGC7PqDPwXl4fVZk8BmC7ynIBfKEVZHBl3Re24DeYuCApceDM73dO1XYDj05Cz2hT3ZzeH3G9pSFV9Gk3P1yQPelsHjNlysjjCky_uux1hT8ZnxgCwf2s1FkFw163EvbqI6EIEUGwnXZfnn5HD6gQUWR4NR3ndlA2Shtr66iK1tMnFlx5pXdMI5ar9DK_R9OX_18fsq-MaNvRSoxoQ0FbLdwbpb9ruLhc2FhP0D8onQ2KM1SkBhTZKfyENOBZWOdcfVGvItbpn8lju2xyihb91x-7LZIAEV3xzbkPRSZ_L_NgixwVXFUD3Nx6r3zlMNaeattTTnMvVuijVKTAwVlMP64aTrKUZENyzdMy8Jdpi-k6GAdVSNdpm1wEgjreJEdj4m7aV1qqcj43222-T2bztnCtAmt-Q8QbHEAogg4o8ySkcISBmCNCqBtxPKFJd15hIUzkXO_xAe3AJFwuqV-DlGeK7-sONfs6TQ2AFhogyncO3fn3q1jnSadzVnaGVpauc3aqIhG-jyUP5fu5GTH0ij3Ink5rBu0UqSikju6d94FVzoj176Zzd7_zhoGqXnB2xezp6IK6aCCRvl20RtYoScOu1vs9014MIMHp_FyRrxEoxvnKngJT-M73XaqZAl7AXB0BE8e59DoujnmLhSNxAz2lNRSW5ax76iva2S9exTvOUz-TM70ymwbQ5A2s2502eCKOZYwszvcGZwfNGsKH57PnnMzUHPXB6C-bEBtD8yRlaLr50ZTg9WPEBpNu92-t1xu7EBvCdFOYxABWh10rbYQ36kWR9eKY_ngb40haFtPKCgfsIK61xUCqQ3lwqfED1pqY-jh4CRFU5HBIv2Tk62KRArzjmFlKPKbK6kA40K-HT6YvdwEpany_lQfY6a921b3rlIYFLfFOCyI3MKD0tmFrtAGrYy09jHRnrPOc2w2YJSvkdPTKrNwvsVKFAQouI5JGP2T8DHjfoYHxq0Hzh3y4p0LELzGagqzUWcSqsn0w8DR8ghBUa2Y45JdWChtMKn1mIHTcdRTHEZxjzoch5EkxXxgt3FIw_s41Y0E5r6YwZ7BlLTzbzsfYU5OhlHhvXdzg23imbKA1zrIFMSoI9bJyU4Zf03ifpe0fx0KwT45GUnhb0mo79Tp_8GqZ6l5gEG1Qp7DdptT3NkTBdQojxUEbDvnld8kd5lfZ18lZ89Ezr7PocVK9-0xOGs24PjuYfgbBlF0nRGBu1_VLnRoWGMmE9eHfPc9UDtM_VUNiXELftbXXC0sNINgyAj0kG64lvqh85W2_LZD32piZUpMoKA2ok0e71K0c7XkLx1ucxEEj2xqbhDmG9BBJh-GZs1mXDI7EdmOeLMbU10OnSLCCpy9r119GyeeJK5JPy1dpzF9ySjovF6psEXCAyeBWqtNHCoaZ4SUd7Pi2a2s-GHHCh3AOLckOcbFpqrKI1HOlRRfijdf1e-4PqIXynuNBCj6KbyO34EuYB6_7NaolhaJhDel6Sus7srqG7VKYyL3H5ZFmR90SN9WXC7JcmQKXndGaQuNW3OzkFpLFzB5hZlDaBfb1jOwgb-c0SqvXVRQ7qVF9lpUSm3JOt9Aw7aGiWDgxN7cwy_2uiC_OGxZ_O5AtGUYHctinAgHWOxKRPWqqpJjabRNg-aAZq_R3m98u-1AZfdPxiLZh8SiFiH9yfK2VYHRwHuISYbreyENuw70WaxnX_4F
