#!/usr/bin/env python3
"""Build the Villa review desk from the data files in this repository.

  python3 tools/build.py               writes data/desk.json, adds today's list to data/history.json, writes the four pages
  python3 tools/build.py --out <dir>   the same, then copies only the public files to <dir> (publish that folder)

Reads data/reviews.json (the daily refresh writes it), data/history.json, data/bugs.json. Prints every number that does not add up.
"""
import hashlib, html, json, re, shutil, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
read = lambda name: json.loads((ROOT / name).read_text(encoding="utf-8"))
# Words that name one bug. The first line that matches wins; data/bugs.json corrects single reviews by hand.
RULES = [
    (2, r"develop(er|ment)\s*(mode|option)|dev\s*mode|โหมดนักพัฒนา"),
    (1, r"(first|home|start|opening|openning|loading|splash|open|top)\s?(screen|page)|won.?t (even )?(open|start)|(can|could)\s?(not|n.?t) (even )?open|does.?n.?t open|never loads|has.?n.?t opened|no open|not start|app (has )?(froz|freez)|(not |im)possible to open|too long to open|nicht (mehr )?öffnen|white sc|ค้าง|öppna|起動画面"),
    (3, r"\bot\w?p\b|sms|verif|password|passworrd|log\s?in|logged out|sign(ing)?\s?(up|in)\b|ลงทะเบียน|รหัส"),
    (5, r"cannot pay|can.?t pay|processing payment|my card|after payment|problem to pay|ชำระเงิน"),
    (4, r"items? .{0,20}out of stock|entire store is out|out of stock now|select the (brach|branch)|other stores|shopping cart|เลือกสาขา"),
]


def bug_of(review, by_hand):
    rid = str(review["id"])
    for key, number in by_hand.items():
        if rid.startswith(key):
            return number
    if review.get("fix"):
        return review["fix"]
    if review["stars"] > 3:
        return 0
    text = f"{review['title']} {review['body']}".lower().replace("’", "'")
    return next((number for number, words in RULES if re.search(words, text)), 0)


def build():
    data, bugs, history = read("data/reviews.json"), read("data/bugs.json"), read("data/history.json")
    meta, rows = data["meta"], data["reviews"]
    waiting = [str(r["id"]) for r in rows if r["reply_status"] == "need_reply"]
    today = meta["scrape_date"]
    if today not in history["days"]:
        history["days"][today] = {"waiting": waiting, "from": "snapshot", "said": meta["need_reply"], "written": meta["written_total"], "scraped": today}
        history["days"] = dict(sorted(history["days"].items()))
        (ROOT / "data/history.json").write_text(json.dumps(history, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    state = {"need_reply": "waiting", "answered": "answered", "removed_unavailable": "removed"}
    reviews = []
    for r in rows:
        item = {"id": str(r["id"]), "by": r["author"].strip(), "shop": "iOS" if r["platform"].lower() == "ios" else "Android",
                "land": [c for part in r["countries"] for c in part.split(",")], "stars": r["stars"], "date": r["date"][:10],
                "title": r["title"].strip(), "body": r["body"].strip(), "state": state.get(r["reply_status"], "none"), "bug": bug_of(r, bugs["sorted_by_hand"])}
        if r.get("suggested_reply"): item["draft"] = r["suggested_reply"].strip()
        if r.get("developer_reply"): item["answer"] = r["developer_reply"].strip()
        if r.get("developer_reply_date"): item["answered"] = r["developer_reply_date"][:10]
        reviews.append(item)
    reviews.sort(key=lambda r: (r["date"], r["id"]), reverse=True)
    for bug in bugs["bugs"]:
        bug["url"] = next(f["url"] for f in data["fixes"] if f["number"] == bug["number"])
    files = {}
    for path in sorted((ROOT / "dashboard").glob("*-2026-*")):
        files.setdefault(path.stem[-10:], []).append(path.name)
    days = {day: {"waiting": d["waiting"], "files": files.get(day, [])} for day, d in history["days"].items()}
    desk = {"newest": data["generated_at"], "day": today, "bugs": bugs["bugs"], "bugs_read": bugs["read_on"], "days": days, "reviews": reviews}
    (ROOT / "data/desk.json").write_text(json.dumps(desk, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    notes, by_id = [], {r["id"]: r for r in reviews}
    def same(what, said, counted):
        if said != counted: notes.append(f"{what}: the file says {said}, the reviews in it give {counted}")
    same("written reviews", meta["written_total"], len(rows))
    same("Android", meta["written_android"], sum(r["shop"] == "Android" for r in reviews))
    same("iOS", meta["written_ios"], sum(r["shop"] == "iOS" for r in reviews))
    same("waiting for a reply", meta["need_reply"], len(waiting))
    same("answered in the shops", meta["store_replies"], sum(r["state"] == "answered" for r in reviews))
    same("sum of the countries", meta["written_total"], sum(c["count"] for c in meta["countries"]))
    same("tagged as a fault", meta["fix_tagged"], sum(r["issue_tag"] != "other" for r in rows))
    same("drafted replies", meta["suggested_replies_filled"], sum("draft" in r for r in reviews))
    for day, d in history["days"].items():
        if "said" in d: same(f"waiting on {day}", d["said"], len(d["waiting"]))
        if d.get("scraped") and d["scraped"] != day: notes.append(f"{day}: the file still holds the data of {d['scraped']}")
    missing = [i for d in history["days"].values() for i in d["waiting"] if i not in by_id]
    if missing: notes.append(f"on a daily list but not in the reviews: {sorted(set(missing))}")
    for bug in bugs["bugs"]:
        if bug["github"] == "closed": notes.append(f"bug {bug['number']} is closed on GitHub since {bug['closed']}, the data file still lists it to fix")
    none = [r for r in reviews if r["state"] == "none"]
    notes.append(f"no reply and not on the waiting list: {len(none)}, of them {sum(r['stars'] < 3 for r in none)} with 1 or 2 stars")
    print("voices by bug:", dict(sorted(Counter(r["bug"] for r in reviews if r["stars"] < 4).items())))
    print("\n".join(notes))


PAGES = {"index.html": ("", "today"), "dashboard/index.html": ("../", "today"), "dashboard/bugs.html": ("../", "bugs"), "board/index.html": ("../", "replies")}


def pages():
    shell = (ROOT / "tools/shell.html").read_text(encoding="utf-8")
    mark = lambda name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:8]
    for name, (up, view) in PAGES.items():
        page = shell.replace("{{up}}", up).replace("{{view}}", view)
        page = re.sub(r"\{\{v:([^}]+)\}\}", lambda m: f"{m[1]}?v={mark(m[1])}", page)
        (ROOT / name).write_text(page, encoding="utf-8")


def copy(out):
    out = Path(out)
    for name in ["index.html", "app", "appearance", "data", "board", "dashboard"]:
        source = ROOT / name
        shutil.copytree(source, out / name, dirs_exist_ok=True) if source.is_dir() else (out.mkdir(parents=True, exist_ok=True), shutil.copy2(source, out / name))


if __name__ == "__main__":
    build()
    pages()
    if "--out" in sys.argv: copy(sys.argv[sys.argv.index("--out") + 1])
