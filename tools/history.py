#!/usr/bin/env python3
"""One time only: rebuild the day by day waiting list from the daily files and the git history of data/reviews.json.
Writes data/history.json. After that, tools/build.py adds each new day itself."""
import csv, json, re, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
now = {str(r["id"]): r for r in json.loads((ROOT / "data/reviews.json").read_text())["reviews"]}
people = {}
for k, r in now.items():
    people.setdefault(r["author"].strip(), []).append(k)
days, unmatched = {}, []
for path in sorted((ROOT / "dashboard").glob("need-reply-*.csv")):
    day, ids = path.stem[-10:], []
    for row in csv.DictReader(path.open(encoding="utf-8")):
        rid = (row.get("review_id") or "").strip()
        if rid not in now:
            hit = [k for k in people.get(row["author"].strip(), []) if now[k]["date"][:10] == row["date"][:10] or len(people[row["author"].strip()]) == 1]
            if not hit:
                unmatched.append((day, row["author"], row["date"][:10])); continue
            rid = hit[0]
        ids.append(rid)
    days[day] = {"waiting": ids, "from": "file"}
log = subprocess.check_output(["git", "log", "--reverse", "--format=%h %ad", "--date=short", "--", "data/reviews.json"], cwd=ROOT, text=True)
for line in log.splitlines():
    sha, day = line.split()
    if day in days: continue
    x = json.loads(subprocess.check_output(["git", "show", f"{sha}:data/reviews.json"], cwd=ROOT))
    days[day] = {"waiting": [str(r["id"]) for r in x["reviews"] if r["reply_status"] == "need_reply"], "from": "snapshot",
                 "said": x["meta"]["need_reply"], "written": x["meta"]["written_total"], "scraped": x["meta"].get("scrape_date")}
(ROOT / "data/history.json").write_text(json.dumps({"days": dict(sorted(days.items()))}, ensure_ascii=False, indent=0) + "\n")
print("not matched:", unmatched)
