# Villa review desk

Which Villa Market app reviews wait for an answer, which bugs are behind them, and whether it is getting better.
**https://villa-review-board.tenxor.sh**

| Address | View |
|---|---|
| `/` and `/dashboard/` | Today: what waits, the days since 1 September, all reviews, the daily files |
| `/dashboard/bugs.html` | Bugs: reviews sorted under five bugs |
| `/board/` | Replies: one review and its drafted reply at a time |
| `/dashboard/need-reply-<day>.csv`, `.json` | The daily lists, unchanged |

## Daily refresh

1. Write the new reviews to `data/reviews.json` and `board/data/reviews.json`, as before.
2. `python3 tools/build.py --out /tmp/villa-review-desk` counts everything, adds the day to `data/history.json`, writes `data/desk.json` and the four pages, and prints each number that does not add up. Commit what changed.
3. Publish `/tmp/villa-review-desk` to `https://villa-review-board.tenxor.sh/` using the demo-site publish workflow.

Do not edit `index.html`, `board/index.html`, `dashboard/index.html` or `dashboard/bugs.html`: they are built from `tools/shell.html`.
A push alone shows on no page a visitor opens. The github.io addresses forward to the address above.

## Files

- `app/`: the desk (`app.js`, `app.css`, `words.js` with all English and Thai text), fonts, mark
- `data/bugs.json`: the five bugs, their state on GitHub with the day it was read, and single reviews sorted by hand
- `data/history.json`: who waited on each day. `tools/history.py` made it once from the daily files and the git history
- `appearance/`: the appearance control
- `docs/design-book/README.md`: design direction

What people mark, move or write on the desk stays in their own browser. The desk sends nothing.
Bugs on GitHub: [#1 to #5](https://github.com/villa-market/villa-app-reviews-report/issues).
