Where trust changes, and what each flow carries: zones, protocols, sensitive data and authentication. The model now raises its own findings, under the diagram, with no threats written yet. Try the **Data flow** view. [Try it live in the web app](https://27escape.github.io/threat-model-obsidian/#example=Step%203%20-%20Trust%20zones%20and%20data). The whole walk-through, with why each step adds what it does, is in [the step-by-step guide](https://github.com/27escape/threat-model-obsidian/blob/main/docs/step-by-step.md).

```threat
title = "Club bookings: step 3, trust zones and data"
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

member -> site "Books a court"
site -> api "Creates the booking" {
  protocol = "HTTPS"
  authenticated = true
  data = ["Name #pii", "Email #pii", "Session token #secret"]
}
api -> db "Saves the booking" { protocol = "SQL"  data = ["Name #pii", "Email #pii"] }
api -> pay "Takes the fee" { protocol = "HTTPS"  data = ["Payment token #secret"] }
staff -> site "Checks today's bookings"
site -> api "Lists bookings" { protocol = "HTTP"  data = ["Name #pii"] }
api -> db "Reads bookings" { protocol = "SQL" }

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
