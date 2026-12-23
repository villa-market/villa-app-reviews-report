# Villa review desk: design direction

**Who it is for.** The support and product people of a Thai supermarket. They open it each morning with three questions: what needs an answer now, which bug is behind it, is it getting better.

**The one idea.** Every waiting review is one small block. The blocks stack up day by day, so the trend chart is the list of people who wait. Point at one and see how long that person has waited. Pull the time line and the whole page goes back to that morning.

**One desk, three views.** `/` Today, `/dashboard/bugs.html` Bugs, `/board/` Replies. `/dashboard/` opens Today. Same frame, same words, same parts.

| View | What a visitor does |
|---|---|
| Today | Pull or play the time line, open a waiting review, sort and filter all reviews, take the list of any day as a file |
| Bugs | See which bug has most reviews, drag a review (or press 0 to 5) to another bug, open a bug: months, reviews, GitHub issue |
| Replies | One review and its draft side by side. Edit, copy, mark as done, next. Keys J K E C D |
| Everywhere | `/` or Cmd+K searches reviews, bugs, days and actions |

**Colour.** Ink on cool paper. Two colours carry meaning and nothing else uses them: orange `#e25822` waits, green `#006b3f` is done (and the mark). A pale step of orange shows the other days. Orange and green differ in lightness and place too, for people who mix them up; each also has a word. Dark has its own steps, not an inversion.

**Type.** Anuphan (Cadson Demak, OFL), one family for Thai and Latin, hosted here. 44 / 34 / 26 / 22 / 18 / 16 / 15, nothing below 13. Weight 400, 500, 600. Reviews are set largest where one is answered.

**Layout.** 228 px frame on the left, content on one grid. Phone: a bar with three tabs at the thumb, actions of Replies fixed above it, bugs as rows of cards to swipe, panels from the bottom.

**Motion.** The day you pull to, a card that changes its column, the next review coming in, the tick when all is done. Nothing else moves. With reduced motion all of it is instant.

**True.** All numbers are counted from the data files by `tools/build.py`, which prints each one that does not add up. The date of the newest data is always in sight. Days without a list stay empty in the chart. Done, moved and edited things stay in the visitor's browser, and the page says so. It never says that something was sent.

**References.** Linear board and issue peek ([1](https://mobbin.com/screens/fc208a44-dbf9-4f79-b9b0-db57f9840964), [2](https://mobbin.com/screens/f00cc4fb-4083-43fc-a0fb-703a6c4ef771)): quiet columns, dense cards. Upwork messages ([3](https://mobbin.com/screens/25ac71f0-3756-463d-b2e5-b009f8dcbfe5)) and Mailchimp inbox ([4](https://mobbin.com/screens/ad483236-1d33-4791-a597-cbcce5a70f42)): list, item, action in one row. Unit charts of the newspaper kind for the time line.
