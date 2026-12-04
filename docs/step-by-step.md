# From a sketch to a threat model, step by step

A model doesn't have to start complete. Its first version can be a few lines naming who talks to what, and that is already a useful diagram. From there you add only what you need: what the parts are made of, where trust changes, what can go wrong, and what is being done about it. Stop at whichever step answers your question. Step 1 on its own is a perfectly good interaction diagram, and many models never need to go further than step 2 or 3.

This guide follows one small system through five steps: a sports club where members book courts online. Each step's model is the last one with a little added, and each says why. All five are in the plugin's sample vault (*Step by step*) and in the [web app](https://27escape.github.io/threat-model-obsidian/)'s examples list, under *Step-by-step guide*, so you can open each one and try the views as you read. Each step below has a *Try it live* link that opens its model in the web app.

| Step | What it adds | What you get |
| --- | --- | --- |
| [1. Who talks to what](#step-1-who-talks-to-what) | People, systems and arrows | An interaction diagram |
| [2. Structure and journeys](#step-2-structure-and-journeys) | What the parts are made of; scenarios | A C4-style architecture, and each journey on its own |
| [3. Trust zones and data](#step-3-trust-zones-and-data) | Zones, protocols, sensitive data | A data-flow diagram, and findings the model raises by itself |
| [4. Threats](#step-4-threats) | Threats, with STRIDE and a rating | A threat register, and diagrams coloured by risk |
| [5. Controls and the report](#step-5-controls-and-the-report) | Controls, residual risk, document details | A finished threat model, and its report |

## One model, three views

Every model can be drawn three ways, from the same text. Each answers a different question, and moving between them is often how you spot what is missing.

- **Structure** asks *what is the system made of?* It is a C4-style diagram: people, systems, and the containers and components inside them. The level list beside it (*Context*, *Container*, *Component*) chooses how far inside to look, so you can show a manager the whole thing on one page and a developer the parts they work on.
- **Sequence** asks *what happens, in what order?* It walks through a scenario one step at a time, with each element in a column grouped by its trust zone, and each threat as a note at the step where it matters. It is the easiest view to talk someone through.
- **Data flow** asks *where does data cross a trust boundary, and what could go wrong there?* It is the classic threat-modelling diagram: trust zones as boxes, processes as circles, stores as cylinders, and numbered flows with their data. Most threats are found here.

![Step 4 in the Sequence view, with the Member books a court scenario chosen: each step in order, with its threats as notes](images/step-by-step/views-sequence.png)

![Step 4 in the Structure view at the Container level: the system with its containers, zones inside it, and threat IDs on boxes and arrows](images/step-by-step/views-structure.png)

The bar above each diagram changes what it shows, without changing the model:

- **The scenario list** (when the model has scenarios) shows one journey at a time, on every view. *All scenarios* shows everything; choosing *Staff check the day* shows only the flows that journey uses, and the elements and zones around them. A busy diagram becomes a few readable ones, and a reviewer can check one journey at a time.
- **The view list** switches between Structure, Sequence and Data flow, keeping the scenario you chose, so you can look at one journey each way.
- **The level list** (Structure only) zooms out to *Context* to see the system among the people and systems it works with, or in to *Container* or *Component* to see inside it.
- **Threats** (Structure) puts the STRIDE letters and threat IDs on the boxes and arrows, or takes them off for a plain architecture picture.
- **Zones** (Structure) draws the trust zones, or leaves them off to see only what is part of what.
- **Compact** drops descriptions and keeps labels short: handy for a big model, or a slide.
- **The zoom buttons** (over the diagram, at its top right) make a long diagram fit the window, or let you look closer.

![Step 4 in the Data flow view with the Staff check the day scenario chosen: only that journey's flows and the zones they cross](images/step-by-step/views-dataflow-scenario.png)

## Step 1: Who talks to what

**[Try step 1 live in the web app →](https://27escape.github.io/threat-model-obsidian/#example=Step%201%20-%20Who%20talks%20to%20what)** Change it, switch views, and see what happens; nothing you do there is saved unless you save a copy.

**What is added:** the people and things involved, and an arrow for each thing one does with another.

**Why:** this is the conversation you have at a whiteboard. Before anything else, agree on what is in the picture and how the parts connect. Four things and three arrows are enough, and the plugin draws them straight away.

<table>
<tr>
<td valign="top">

```threat
title = "Club bookings: step 1, who talks to what"

person member "Member"
container site "Booking website"
store db "Bookings database"
external pay "Payment provider"

member -> site "Books a court"
site -> db "Saves the booking"
site -> pay "Takes the fee"
```

</td>
<td valign="top">

<img src="images/step-by-step/step-1.png" alt="Step 1 in the Structure view: Member, Booking website, Bookings database and Payment provider, joined by three labelled arrows" width="380">

</td>
</tr>
</table>

- `person`, `container`, `store` and `external` are the kinds of thing; each gets a short ID (`member`) for arrows to use, and a name to show.
- `->` is a flow, with a label saying what it does.

If all you need is to show who talks to what, you can stop here.

## Step 2: Structure and journeys

**[Try step 2 live in the web app →](https://27escape.github.io/threat-model-obsidian/#example=Step%202%20-%20Structure%20and%20journeys)** Change it, switch views, and see what happens; nothing you do there is saved unless you save a copy.

**What is added:**

- Club staff, who use the same website.
- A Bookings API between the website and the database, and a *Club bookings* system around the club's own parts.
- The technology of each part (React, Node.js, PostgreSQL), which also picks its icon.
- Two scenarios: the journeys the system exists for.

**Why:** "the website saves the booking" hid a second part, the API, where the work is done and where most threats will land. Grouping the club's parts in a system separates what the club runs from what it relies on (the payment provider). Technology matters later: threats to a React front end are not those to a PostgreSQL database. Scenarios name the journeys that matter, so each can be checked on its own.

The additions to step 1:

<table>
<tr>
<td valign="top">

```threat
level = "container"

person member "Member" { description = "A club member with an account" }
person staff "Club staff"

system club "Club bookings" {
  container site "Booking website" { technology = "React" }
  container api "Bookings API" { technology = "Node.js" }
  store db "Bookings database" { technology = "PostgreSQL" }
}
external pay "Payment provider" { description = "Takes card payments for the club" }

member -> site "Books a court"
site -> api "Creates the booking"
api -> db "Saves the booking"
api -> pay "Takes the fee"
staff -> site "Checks today's bookings"
site -> api "Lists bookings"
api -> db "Reads bookings"

scenario book "Member books a court" {
  member -> site
  site -> api "Creates the booking"
  api -> pay
  api -> db "Saves the booking"
}

scenario check "Staff check the day" {
  staff -> site
  site -> api "Lists bookings"
  api -> db "Reads bookings"
}
```

</td>
<td valign="top">

<img src="images/step-by-step/step-2.png" alt="Step 2 in the Structure view at the Container level: the Club bookings system holding the website, API and database, with the people above and the payment provider below" width="380">

</td>
</tr>
</table>

- Things written inside `system club { … }` are part of it.
- `level = "container"` makes the Structure view open at the Container level, inside the system.
- A scenario lists its steps as flows; where two flows join the same pair (`site -> api`), the label says which.

Try the level list: *Context* shows the club's system as one box among the people and the payment provider; *Container* opens it up. Then choose a scenario, and switch to **Sequence** to see the journey step by step.

## Step 3: Trust zones and data

**[Try step 3 live in the web app →](https://27escape.github.io/threat-model-obsidian/#example=Step%203%20-%20Trust%20zones%20and%20data)** Change it, switch views, and see what happens; nothing you do there is saved unless you save a copy.

**What is added:**

- Three trust zones: the Internet (untrusted), the cloud hosting the API (restricted) and the data tier (trusted). Each part says which zone it is in.
- What each flow carries, with sensitive data tagged `#pii` (personal data) or `#secret`.
- How each flow travels (`protocol`), and that the booking flow is `authenticated`.

**Why:** threats live where trust changes. A flow from the Internet into the cloud is where someone can listen in, pretend to be someone else, or send something they shouldn't. Knowing what each flow carries says how much that matters: a member's email address across the Internet is worth protecting, a list of court numbers less so. With these facts, the model starts to check itself.

The additions to step 2 (the zones, and what changes on the parts and flows):

<table>
<tr>
<td valign="top">

```threat
default_view = "dataflow"

zone internet "Internet" { trust = "untrusted" }
zone cloud "Cloud hosting" { trust = "restricted" }
zone data "Data tier" { trust = "trusted" }

person member "Member" { zone = internet  description = "A club member with an account" }
person staff "Club staff" { zone = internet }

system club "Club bookings" {
  container site "Booking website" { technology = "React"  zone = internet }
  container api "Bookings API" { technology = "Node.js"  zone = cloud }
  store db "Bookings database" { technology = "PostgreSQL"  zone = data }
}
external pay "Payment provider" { zone = internet  description = "Takes card payments for the club" }

site -> api "Creates the booking" {
  protocol = "HTTPS"
  authenticated = true
  data = ["Name #pii", "Email #pii", "Session token #secret"]
}
api -> db "Saves the booking" { protocol = "SQL"  data = ["Name #pii", "Email #pii"] }
api -> pay "Takes the fee" { protocol = "HTTPS"  data = ["Payment token #secret"] }
site -> api "Lists bookings" { protocol = "HTTP"  data = ["Name #pii"] }
api -> db "Reads bookings" { protocol = "SQL" }
```

</td>
<td valign="top">

<img src="images/step-by-step/step-3.png" alt="Step 3 in the Data flow view: three zones, numbered flows with their data, 🔒 on sensitive data and a dashed unencrypted flow" width="440">

</td>
</tr>
</table>

- HTTPS counts as encrypted and HTTP as not; `encrypted = true` or `false` says so when the protocol doesn't.
- The website is in the Internet zone because it runs in the member's browser.
- `default_view = "dataflow"` makes the model open in the Data flow view, where zones matter most.

The **Data flow** view now shows it all: 🔒 on sensitive data, 🛡️ on encrypted flows, 🔑 on the authenticated one, and a dashed arrow for the plain HTTP flow. Under the diagram (in the plugin and the web app), the model raises two **findings** without a single threat written: staff list members' names over plain HTTP across a boundary (high), and the flow saving members' details to the database doesn't say whether it is encrypted (low). Findings are prompts: each is worth a threat, a fix to the model, or both.

## Step 4: Threats

**[Try step 4 live in the web app →](https://27escape.github.io/threat-model-obsidian/#example=Step%204%20-%20Threats)** Change it, switch views, and see what happens; nothing you do there is saved unless you save a copy.

**What is added:** five threats, each on the part of the system it is about, with its STRIDE categories and a rating.

**Why:** STRIDE is a checklist of what can go wrong: **S**poofing (pretending to be someone), **T**ampering (changing something), **R**epudiation (denying having done something), **I**nformation disclosure (seeing what you shouldn't), **D**enial of service (stopping it working) and **E**levation of privilege (doing more than you should). Going through the parts and flows with it, starting with those that cross a zone, turns the findings and the diagram into a list of specific risks. Rating each (here, likelihood × impact, each 1 to 5) says which to deal with first.

The additions to step 3 (each threat goes inside the part or flow it is about):

<table>
<tr>
<td valign="top">

```threat
member -> site "Books a court" {
  threat T05 "Bots book every court the moment slots open" #D #low
}

site -> api "Creates the booking" {
  // …as in step 3, then:
  threat T01 "Stolen session token used to book as someone else" #S {
    likelihood = 3
    impact = 3
  }
}

api -> pay "Takes the fee" {
  // …as in step 3, then:
  threat T02 "Forged payment confirmation marks an unpaid booking as paid" #T {
    likelihood = 3
    impact = 4
  }
}

site -> api "Lists bookings" {
  // …as in step 3, then:
  threat T04 "Members' names read on the way over plain HTTP" #I {
    likelihood = 4
    impact = 3
  }
}

store db "Bookings database" {
  // …as in step 3, then:
  threat T03 "Database backups copied off the server unencrypted" #I {
    likelihood = 2
    impact = 4
  }
}
```

</td>
<td valign="top">

<img src="images/step-by-step/step-4.png" alt="Step 4 in the Data flow view: flows coloured by their most serious threat, with STRIDE letters and threat IDs on them" width="440">

</td>
</tr>
</table>

- `#S`, `#T`, `#I`, `#D` are the STRIDE categories; a threat can have more than one.
- A threat is rated one way: likelihood × impact (as most are here), a risk tag (`#low`, as T05 is), or a CVSS vector for a known vulnerability.
- T04 is the high finding from step 3, written up as a threat.

Every view now carries the threats: coloured letters and IDs on the boxes and arrows, coloured by the most serious open risk, and the **threat register** under the diagram. In **Sequence** each threat is a note at its step; in **Structure**, the **Threats** switch turns them on and off. T01 already says *Protected by: Flow 2 is authenticated*: what the model knows about a flow counts towards its threats, though it doesn't close them.

## Step 5: Controls and the report

**[Try step 5 live in the web app →](https://27escape.github.io/threat-model-obsidian/#example=Step%205%20-%20Controls%20and%20the%20report)** Change it, switch views, and see what happens; nothing you do there is saved unless you save a copy.

**What is added:**

- Four controls, each covering a threat, with its status (planned, implemented or verified), and an owner or a due date where known.
- The risk left once a control is in place (`residual_likelihood`), and `status = "mitigated"` on the two threats whose controls are done.
- "SQL over TLS" on the database flows, which answers the low finding from step 3.
- The model's own details for the report: who owns it, its status, and what is in and out of scope.

**Why:** a threat model is only useful if it leads to action. Controls record what is being done about each threat and who is doing it; residual risk shows what is left once they are in place, which is the risk the club is actually taking. Marking threats mitigated keeps the register honest about what is still open. The report then turns the model into something to share: what the top risks are, what needs doing, and by whom.

The additions to step 4:

<table>
<tr>
<td valign="top">

```threat
title = "Club bookings: step 5, controls and the report"
owner = "Club IT volunteer"
status = "in-review"
scope = "Booking a court online, and staff checking the day's bookings."
out_of_scope = ["The payment provider's own systems"]

// on the threats:
//   T02: residual_likelihood = 1, status = "mitigated"
//   T03: status = "mitigated"
//   T04: residual_likelihood = 1
// on both api -> db flows: protocol = "SQL over TLS"

control C01 "Short-lived session tokens, bound to the device" { covers = T01  owner = "Club IT volunteer" }
control C02 "Check the provider's signature on every payment callback" #implemented { covers = T02 }
control C03 "Serve the API over HTTPS only" { covers = T04  due = "2027-01-31" }
control C04 "Encrypt database backups" #verified { covers = T03 }
```

</td>
<td valign="top">

<img src="images/step-by-step/step-5.png" alt="Step 5 in the Data flow view: mitigated threats struck through, and the plain HTTP flow still open" width="440">

</td>
</tr>
</table>

- A control without a status tag is planned.
- With a residual likelihood, the register shows the risk before and after (T04: high → low), and the report's risk matrix shows both.

Two threats are now struck through as mitigated, and the register shows each control with its status. One high finding is still there on purpose: C03, serving the API over HTTPS, is only planned, so the flow is still plain HTTP. That is exactly what the report's *Needs action* section is for.

**Report** (in the **Tools** menu in Obsidian, or the button in the web app) writes it all up: a summary of the open threats and top risks, what needs action and who owns it, the risk matrix before and after controls, the diagrams, the flows crossing each boundary, and the STRIDE categories not yet considered. In Obsidian it is saved as a note, ready to print or export to PDF.

## Next

- [The language reference](language.md) has everything a model can say, with examples.
- The [README](../README.md) covers the plugin's settings, the editor, and the web app.
- Ask an AI to do steps 1 to 3 for you from a photo of a whiteboard: see the skill in [`skills/threat-model/`](../skills/threat-model/SKILL.md).
