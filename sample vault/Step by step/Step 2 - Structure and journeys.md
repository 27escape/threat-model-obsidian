What the parts are made of: a system around its containers, their technology (which gives their icons), and scenarios for the main journeys. Try the level list in **Structure**, and the scenario list. [Try it live in the web app](https://27escape.github.io/threat-model-obsidian/#example=Step%202%20-%20Structure%20and%20journeys). The whole walk-through, with why each step adds what it does, is in [the step-by-step guide](https://github.com/27escape/threat-model-obsidian/blob/main/docs/step-by-step.md).

```threat
title = "Club bookings: step 2, structure and journeys"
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
