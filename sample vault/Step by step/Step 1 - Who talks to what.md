The simplest model: the people and things involved, and arrows for what each does with the next. Enough for an interaction diagram; nothing else is needed. [Try it live in the web app](https://27escape.github.io/threat-model-obsidian/#example=Step%201%20-%20Who%20talks%20to%20what). The whole walk-through, with why each step adds what it does, is in [the step-by-step guide](https://github.com/27escape/threat-model-obsidian/blob/main/docs/step-by-step.md).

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
