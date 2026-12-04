Threats, each with its STRIDE categories and a rating, on the part of the system they are about. They colour the diagrams and fill the threat register. [Try it live in the web app](https://27escape.github.io/threat-model-obsidian/#example=Step%204%20-%20Threats). The whole walk-through, with why each step adds what it does, is in [the step-by-step guide](https://github.com/27escape/threat-model-obsidian/blob/main/docs/step-by-step.md).

```threat
title = "Club bookings: step 4, threats"
default_view = "dataflow"

zone internet "Internet" { trust = "untrusted" }
zone cloud "Cloud hosting" { trust = "restricted" }
zone data "Data tier" { trust = "trusted" }

person member "Member" { zone = internet  description = "A club member with an account" }
person staff "Club staff" { zone = internet }

system club "Club bookings" {
  container site "Booking website" { technology = "React"  zone = internet }
  container api "Bookings API" { technology = "Node.js"  zone = cloud }
  store db "Bookings database" {
    technology = "PostgreSQL"
    zone = data
    threat T03 "Database backups copied off the server unencrypted" #I {
      likelihood = 2
      impact = 4
    }
  }
}
external pay "Payment provider" { zone = internet  description = "Takes card payments for the club" }

member -> site "Books a court" {
  threat T05 "Bots book every court the moment slots open" #D #low
}
site -> api "Creates the booking" {
  protocol = "HTTPS"
  authenticated = true
  data = ["Name #pii", "Email #pii", "Session token #secret"]
  threat T01 "Stolen session token used to book as someone else" #S {
    likelihood = 3
    impact = 3
  }
}
api -> db "Saves the booking" { protocol = "SQL"  data = ["Name #pii", "Email #pii"] }
api -> pay "Takes the fee" {
  protocol = "HTTPS"
  data = ["Payment token #secret"]
  threat T02 "Forged payment confirmation marks an unpaid booking as paid" #T {
    likelihood = 3
    impact = 4
  }
}
staff -> site "Checks today's bookings"
site -> api "Lists bookings" {
  protocol = "HTTP"
  data = ["Name #pii"]
  threat T04 "Members' names read on the way over plain HTTP" #I {
    likelihood = 4
    impact = 3
  }
}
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
