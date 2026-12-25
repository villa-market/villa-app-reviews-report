// Villa review desk: one page, three views, read from data/desk.json. No framework, no server.
(async () => {
  const me = document.querySelector("script[data-view]"), ROOT = new URL(me.dataset.up || "./", location.href)
  const root = document.documentElement, desk = document.getElementById("desk")
  const $ = (q, from = document) => from.querySelector(q), $$ = (q, from = document) => [...from.querySelectorAll(q)]
  const store = {
    get: (k, or) => { try { return JSON.parse(localStorage.getItem("villa-desk-" + k)) ?? or } catch { return or } },
    set: (k, v) => { try { localStorage.setItem("villa-desk-" + k, typeof v === "string" ? v : JSON.stringify(v)) } catch {} },
  }
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), phone = matchMedia("(max-width: 860px)")
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

  let D
  const word = (k, v = {}) => (window.DESK_WORDS[root.lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "")
  const t = (k, v) => esc(word(k, v))
  try {
    const answer = await fetch(new URL(me.dataset.desk, location.href)); if (!answer.ok) throw 0
    D = await answer.json()
  } catch {
    desk.innerHTML = `<div class="fail"><p>${t("loadFail")}</p><button class="btn main" onclick="location.reload()">${t("reload")}</button></div>`; return
  }

  // ---------- facts
  const R = D.reviews, byId = new Map(R.map((r) => [r.id, r])), BUG = new Map(D.bugs.map((b) => [b.number, b])), LAST = D.day, DAYS = Object.keys(D.days), FIRST = DAYS[0]
  const noon = (d) => new Date(d + "T12:00:00Z"), gap = (a, b) => Math.round((noon(b) - noon(a)) / 864e5), plus = (d, n) => new Date(+noon(d) + n * 864e5).toISOString().slice(0, 10)
  const ALLDAYS = Array.from({ length: gap(FIRST, LAST) + 1 }, (_, i) => plus(FIRST, i))
  const fmt = (d, o) => new Intl.DateTimeFormat(root.lang === "th" ? "th-TH" : "en-GB", { timeZone: "UTC", ...o }).format(noon(d))
  const long = (d) => fmt(d, { day: "numeric", month: "long" }), short = (d) => fmt(d, { day: "numeric", month: "short" }), full = (d) => fmt(d, { day: "numeric", month: "short", year: "numeric" })
  const land = (c) => { try { return new Intl.DisplayNames([root.lang], { type: "region" }).of(c.toUpperCase()) } catch { return c } }
  const SHOP = { iOS: { name: "App Store", place: "App Store Connect", url: "https://appstoreconnect.apple.com/", limit: 5970 }, Android: { name: "Google Play", place: "Google Play Console", url: "https://play.google.com/console/", limit: 350 } }
  const dayFacts = {}
  DAYS.forEach((d, i) => {
    const now = new Set(D.days[d].waiting), before = i ? D.days[DAYS[i - 1]].waiting : D.days[d].waiting
    const left = before.filter((x) => !now.has(x))
    dayFacts[d] = { now, answered: left.filter((x) => byId.get(x)?.state === "answered"), gone: left.filter((x) => byId.get(x)?.state !== "answered"), fresh: i ? [...now].filter((x) => !before.includes(x)) : [] }
  })
  const span = new Map(); DAYS.forEach((d) => D.days[d].waiting.forEach((x) => span.set(x, { from: span.get(x)?.from ?? d, to: d })))
  // The reviews that wait longest lie at the bottom, so one review is one line through the days.
  const lineOrder = [...span.keys()].sort((a, b) => span.get(b).to.localeCompare(span.get(a).to) || span.get(a).from.localeCompare(span.get(b).from) || byId.get(a).date.localeCompare(byId.get(b).date))

  // ---------- state
  const S = {
    view: me.dataset.view, day: LAST, id: null, wide: false, range: "m12", bugQ: "",
    done: store.get("done", {}), text: store.get("text", {}), move: store.get("move", {}), status: store.get("status", {}), extra: store.get("extra", []),
    f: { q: "", stars: "", shop: "", state: "", sort: "date", dir: -1, n: 12 },
  }
  S.extra = S.extra.filter((x) => byId.has(x))
  const bugOf = (r) => S.move[r.id] ?? r.bug
  const statusOf = (b) => S.status[b.number] ?? (b.github === "closed" ? "fixed" : "open")
  const queue = () => [...D.days[LAST].waiting, ...S.extra.filter((x) => !D.days[LAST].waiting.includes(x))].map((x) => byId.get(x)).sort((a, b) => a.date.localeCompare(b.date))
  const left = () => queue().filter((r) => !S.done[r.id])
  const read = () => {
    const p = location.pathname, q = new URLSearchParams(location.search)
    S.view = /bugs\.html$/.test(p) ? "bugs" : /\/board\/?(index\.html)?$/.test(p) ? "replies" : "today"
    S.day = D.days[q.get("day")] ? q.get("day") : LAST
    if (byId.has(q.get("review"))) S.id = q.get("review")
  }
  const href = (view, q = {}) => { const u = new URL({ today: "", bugs: "dashboard/bugs.html", replies: "board/" }[view], ROOT); for (const k in q) if (q[k]) u.searchParams.set(k, q[k]); return u.href }
  const address = (push) => { const u = href(S.view, S.view === "today" ? { day: S.day === LAST ? "" : S.day } : S.view === "replies" ? { review: S.id } : {}); if (u !== location.href) { try { history[push ? "pushState" : "replaceState"](null, "", u) } catch {} } }
  const change = (fn) => { if (document.startViewTransition && !calm.matches && !document.hidden) document.startViewTransition(fn); else fn() }

  // ---------- small parts
  const star = `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 .9 7.6 4.3l3.7.5-2.7 2.5.7 3.7L6 9.2 2.7 11l.7-3.7L.7 4.8l3.7-.5z"/></svg>`
  const stars = (n) => `<span class="stars" role="img" aria-label="${t("outOf", { n })}">${Array.from({ length: 5 }, (_, i) => star.replace("<svg", `<svg class="${i < n ? "on" : ""}"`)).join("")}</span>`
  const I = {
    today: '<path d="M3 13.5V9M7 13.5V5M11 13.5V7.5M15 13.5V11"/>', bugs: '<rect x="2.5" y="3" width="3.6" height="12" rx="1"/><rect x="7.2" y="3" width="3.6" height="8" rx="1"/><rect x="11.9" y="3" width="3.6" height="5" rx="1"/>', replies: '<path d="M15.5 9c0 3-2.9 5.3-6.5 5.3-.9 0-1.800-.1-2.500-.4L3 15l.9-2.800C3 11.300 2.500 10.200 2.500 9c0-3 2.900-5.300 6.500-5.300S15.500 6 15.500 9z"/>',
    search: '<circle cx="8" cy="8" r="4.800"/><path d="m11.700 11.700 3.300 3.300"/>', moon: '<path d="M14.800 10.800A6.300 6.300 0 0 1 7.200 3.200a6.300 6.300 0 1 0 7.600 7.600z"/>', sun: '<circle cx="9" cy="9" r="3"/><path d="M9 1.800v1.700M9 14.500v1.700M1.800 9h1.700M14.500 9h1.700M3.900 3.900l1.200 1.200M12.900 12.900l1.200 1.200M3.900 14.100l1.200-1.200M12.900 5.100l1.200-1.200"/>',
    close: '<path d="m4.500 4.500 9 9M13.500 4.500l-9 9"/>', check: '<path d="m3.800 9.500 3.400 3.700 7-8.200"/>', copy: '<rect x="6" y="6" width="9" height="9" rx="2"/><path d="M12 6V4.500A1.500 1.500 0 0 0 10.500 3h-6A1.500 1.500 0 0 0 3 4.500v6A1.500 1.500 0 0 0 4.500 12H6"/>', play: '<path d="M5.500 3.800v10.400L14 9z" fill="currentColor"/>', stop: '<rect x="5" y="5" width="8" height="8" rx="1" fill="currentColor"/>', up: '<path d="m4.500 11 4.500-4.500L13.500 11"/>', down: '<path d="M4.500 7 9 11.500 13.500 7"/>', out: '<path d="M7 4H4.500A1.500 1.500 0 0 0 3 5.500v8A1.500 1.500 0 0 0 4.500 15h8a1.500 1.500 0 0 0 1.500-1.500V11M10 3h5v5M15 3 8.500 9.500"/>',
  }
  const icon = (n) => `<svg class="i" viewBox="0 0 18 18" aria-hidden="true">${I[n]}</svg>`
  const quote = (r) => r.title && r.body ? `<b>${esc(r.title)}</b> ${esc(r.body)}` : esc(r.body || r.title)
  const clip = (s, n) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s
  const outcome = (r) => {
    if (r.state === "answered") return `<span class="st done">${icon("check")}${r.answered ? t("answeredOn", { day: short(r.answered) }) : t("isDone")}</span>`
    if (S.done[r.id]) return `<span class="st done">${icon("check")}${t("isDone")}</span>`
    if (r.state === "waiting" || S.extra.includes(r.id)) return `<span class="st wait">${t("stillWaits")}</span>`
    return `<span class="st">${t(r.state === "removed" ? "gone" : "notAnswered")}</span>`
  }
  const seg = (name, now, options) => `<div class="seg" role="group" aria-label="${t(name === "lang" ? "language" : name)}">${options.map(([v, label]) => `<button type="button" data-seg="${name}" data-v="${v}" aria-pressed="${v === now}">${label}</button>`).join("")}</div>`
  let toastTimer
  const toast = (text, undo) => {
    const box = $("#toast"); box.innerHTML = `<span>${esc(text)}</span>${undo ? `<button type="button">${t("undo")}</button>` : ""}`; box.classList.add("on")
    if (undo) $("button", box).onclick = () => { undo(); box.classList.remove("on") }
    clearTimeout(toastTimer); toastTimer = setTimeout(() => box.classList.remove("on"), 4200)
  }

  // ---------- frame
  const age = () => Math.max(0, Math.floor((Date.now() - new Date(D.newest)) / 864e5))
  const clock = () => new Intl.DateTimeFormat(root.lang === "th" ? "th-TH" : "en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Bangkok" }).format(new Date(D.newest))
  const nav = (cls) => `<nav class="${cls}" aria-label="${t("views")}">${["today", "bugs", "replies"].map((v) => `<a href="${href(v)}" data-go="${v}" ${v === S.view ? 'aria-current="page"' : ""}>${icon(v)}<span>${t(v)}</span>${v === "replies" ? `<b class="n" id="${cls}-n"></b>` : ""}</a>`).join("")}</nav>`
  const frame = () => {
    const dark = root.dataset.theme === "dark"
    desk.innerHTML = `
    <aside class="rail">
      <a class="mark" href="${href("today")}" data-go="today"><img src="${new URL("app/mark.svg", ROOT)}" width="28" height="28" alt=""><span>${t("name")}</span></a>
      <button class="find" type="button" data-do="search" aria-label="${t("search")}">${icon("search")}<span>${t("search")}</span><kbd>/</kbd></button>
      ${nav("nav")}
      <div class="data"><span>${t("newest")}</span><strong>${full(LAST)}, ${clock()}</strong>${age() > 1 ? `<em>${t("ago", { n: age() })}</em>` : ""}</div>
      <div class="set">${seg("lang", root.lang, [["en", "EN"], ["th", "ไทย"]])}<button class="ib" type="button" data-do="theme" aria-label="${t(dark ? "toLight" : "toDark")}">${icon(dark ? "sun" : "moon")}</button></div>
    </aside>
    <main id="main" tabindex="-1"></main>
    ${nav("tabs")}
    <dialog id="panel" class="panel"></dialog><dialog id="find" class="cmd"></dialog><div id="toast" role="status"></div><div id="tip" aria-hidden="true"></div>`
  }
  const counts = () => { const n = left().length; for (const k of ["nav", "tabs"]) { const b = $(`#${k}-n`); if (b) { b.textContent = n || ""; b.hidden = !n } } }

  // ---------- today
  const headline = () => {
    const past = S.day !== LAST, n = past ? dayFacts[S.day].now.size : left().length, first = left()[0], did = queue().length - left().length
    return `<h1>${past ? t("then", { day: long(S.day), n }) : n === 0 ? t("wait0") : n === 1 ? t("wait1") : t("waitN", { n })}</h1>
      <p>${past ? pastLine() : first ? t("oldest", { by: first.by, n: gap(first.date, LAST) }) : t("allDone")} ${!past && did && first ? t("doneHere", { n: did }) : ""}</p><p class="fresh-to">${t("newest")}: ${full(LAST)}${age() > 1 ? `, ${t("ago", { n: age() })}` : ""}</p>
      ${past ? `<button class="btn main" type="button" data-day="${LAST}">${t("back", { day: long(LAST) })}</button>` : `<a class="btn main" href="${href("replies")}" data-go="replies" data-id="${first?.id ?? ""}">${t(first ? "start" : "go")}</a>`}`
  }
  const pastLine = () => { const on = [...dayFacts[S.day].now].map((x) => byId.get(x)), a = on.filter((r) => r.state === "answered").length, w = on.filter((r) => r.state === "waiting").length; return t("since", { a, w }) }
  const waitRow = (r, day) => `<li><button type="button" class="row" data-open="${r.id}" data-line="${r.id}">${stars(r.stars)}<span class="say" >${quote(r)}</span><span class="who">${esc(r.by)}</span><span class="for">${gap(r.date, day) === 1 ? t("day1") : t("days", { n: gap(r.date, day) })}</span>${outcome(r)}</button></li>`
  const waitList = () => {
    const rows = [...dayFacts[S.day].now].map((x) => byId.get(x)).sort((a, b) => a.date.localeCompare(b.date)), cut = S.wide ? rows : rows.slice(0, 7)
    return `<h2>${t("waitingOn", { day: long(S.day) })}</h2><ul class="rows">${cut.map((r) => waitRow(r, S.day)).join("")}</ul>${rows.length > 7 ? `<button class="btn" type="button" data-do="wide">${S.wide ? t("showLess") : t("showAll", { n: rows.length })}</button>` : ""}`
  }
  const FILTERS = { stars: [["", "any"], ["low", "low"], ["mid", "mid"], ["high", "high"]], shop: [["", "any"], ["Android", "Google Play"], ["iOS", "App Store"]], state: [["", "any"], ["waiting", "stillWaits"], ["answered", "answers"], ["none", "notAnswered"]] }
  const picked = () => {
    const f = S.f, q = f.q.trim().toLowerCase()
    const key = { stars: (r) => r.stars, date: (r) => r.date, by: (r) => r.by.toLowerCase(), shop: (r) => r.shop, state: (r) => r.state + (r.answered ?? ""), bug: (r) => bugOf(r) || 9 }[f.sort]
    return R.filter((r) => (!f.stars || (f.stars === "low" ? r.stars < 3 : f.stars === "high" ? r.stars > 3 : r.stars === 3)) && (!f.shop || r.shop === f.shop) && (!f.state || r.state === f.state) && (!q || `${r.by} ${r.title} ${r.body}`.toLowerCase().includes(q)))
      .sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : b.date.localeCompare(a.date) * -f.dir) * f.dir)
  }
  const table = () => {
    const rows = picked(), f = S.f, cut = rows.slice(0, f.n)
    const th = (k, label) => `<th scope="col" class="c-${k}" aria-sort="${f.sort === k ? (f.dir > 0 ? "ascending" : "descending") : "none"}"><button type="button" data-sort="${k}">${t(label)}${icon(f.sort === k && f.dir > 0 ? "up" : "down")}</button></th>`
    $("#table").innerHTML = rows.length ? `<table><thead><tr>${th("stars", "stars")}<th scope="col" class="c-say">${t("review")}</th>${th("by", "from")}${th("shop", "shop")}${th("bug", "bug")}${th("date", "date")}${th("state", "state")}</tr></thead><tbody>${cut.map((r) => `<tr data-open="${r.id}"><td class="c-stars">${stars(r.stars)}</td><td class="c-say"><button type="button" data-open="${r.id}">${quote(r)}</button></td><td class="c-by">${esc(r.by)}</td><td class="c-shop">${SHOP[r.shop].name}</td><td class="c-bug">${bugOf(r) ? esc(BUG.get(bugOf(r)).title[root.lang]) : ""}</td><td class="c-date">${full(r.date)}</td><td class="c-state">${outcome(r)}</td></tr>`).join("")}</tbody></table>
      <div class="under"><span>${t("found", { n: rows.length })}</span>${rows.length > f.n ? `<button class="btn" type="button" data-do="more">${t("more", { n: Math.min(40, rows.length - f.n) })}</button>` : ""}</div>`
      : `<div class="empty"><p>${t("none")}</p><button class="btn" type="button" data-do="clear">${t("clear")}</button></div>`
  }
  const filters = () => `<input id="q" type="search" placeholder="${t("find")}" aria-label="${t("find")}" value="${esc(S.f.q)}">${Object.entries(FILTERS).map(([k, o]) => `<label class="pick"><span>${t(k)}</span><select data-filter="${k}">${o.map(([v, l]) => `<option value="${v}" ${S.f[k] === v ? "selected" : ""}>${t(l)}</option>`).join("")}</select></label>`).join("")}`
  const today = () => {
    const fresh = R.filter((r) => r.date >= FIRST), quiet = R.filter((r) => r.state === "none")
    $("#main").innerHTML = `
    <section class="lead"><div id="head">${headline()}</div>
      <figure class="chart"><figcaption><span>${t("chart")}</span><span class="key"><span><i class="w"></i>${t("waiting")}</span><span><i class="a"></i>${t("answeredSince")}</span><span><i class="r"></i>${t("removed")}</span></span></figcaption><div id="plot"></div>
      <div class="scrub"><button class="ib" type="button" data-do="play" aria-label="${t("play", { day: long(FIRST) })}">${icon("play")}</button><input id="day" type="range" min="0" max="${ALLDAYS.length - 1}" aria-label="${t("dayPick")}"></div></figure></section>
    <div class="two"><section id="waits"></section>
      <section class="fresh"><h2>${t("newVoices", { day: long(FIRST) })}</h2><p class="sum">${t("newSum", { n: fresh.length, good: fresh.filter((r) => r.stars > 3).length, bad: fresh.filter((r) => r.stars < 3).length })}</p>
      <ol>${fresh.map((r) => `<li><button type="button" data-open="${r.id}"><span class="meta">${stars(r.stars)}<time datetime="${r.date}">${short(r.date)}</time></span><q>${quote(r)}</q><span class="meta"><span>${esc(r.by)}, ${SHOP[r.shop].name}</span>${outcome(r)}</span></button></li>`).join("")}</ol></section></div>
    <section class="allr" id="all"><header><h2>${t("all", { n: R.length })}</h2><p>${t("quiet", { n: quiet.length, bad: quiet.filter((r) => r.stars < 3).length })} <button type="button" class="link" data-do="quiet">${t("showThem", { n: quiet.filter((r) => r.stars < 3).length })}</button></p></header><div class="filters">${filters()}</div><div id="table"></div></section>
    <section class="files"><header><h2>${t("files")}</h2><p>${t("filesText")}</p><button class="btn" type="button" data-do="csv" id="csv"></button></header><div class="sheet"><table><thead><tr><th scope="col">${t("dayPick")}</th><th scope="col" class="num">${t("waits")}</th><th scope="col" class="num">${t("new")}</th><th scope="col" class="num">${t("answers")}</th><th scope="col">${t("file")}</th></tr></thead><tbody>
      ${[...ALLDAYS].reverse().map((d) => { const x = D.days[d], k = dayFacts[d]; return x ? `<tr data-row="${d}"><td><button type="button" class="link" data-day="${d}">${long(d)}</button></td><td class="num">${k.now.size}</td><td class="num">${k.fresh.length || ""}</td><td class="num ${k.answered.length ? "good" : ""}">${k.answered.length || ""}</td><td>${x.files.length ? x.files.map((n) => `<a href="${new URL("dashboard/" + n, ROOT)}">${n.split(".").pop().toUpperCase()}</a>`).join(" ") : `<button type="button" class="link" data-csv="${d}">CSV</button>`}</td></tr>` : `<tr class="off"><td>${long(d)}</td><td colspan="4">${t("noList")}</td></tr>` }).join("")}</tbody></table></div></section>
    <footer>${t("foot")}</footer>`
    plot(); showDay(); table()
  }

  // One square is one review on one day. Height is the number waiting; the scale starts at zero.
  let G
  const plot = () => {
    const box = $("#plot"); if (!box) return
    const W = box.clientWidth, L = 26, n = ALLDAYS.length, cw = (W - L) / n, tall = Math.max(...DAYS.map((d) => dayFacts[d].now.size + dayFacts[d].answered.length + dayFacts[d].gone.length))
    const rh = phone.matches ? 6.5 : Math.max(6.5, Math.min(9.5, (innerHeight - 440) / tall)), top = 12, H = top + tall * rh, w = Math.max(3, cw - (cw > 12 ? 3 : 1.4)), h = rh - 1.6, y = (k) => H - k * rh, x = (i) => L + i * cw
    let s = `<svg width="${W}" height="${H + 26}" viewBox="0 0 ${W} ${H + 26}" aria-hidden="true">`
    for (const g of [10, 20, 30]) s += `<path class="grid" d="M${L} ${y(g)}H${W}"/><text class="ax" x="${L - 8}" y="${y(g) + 4}" text-anchor="end">${g}</text>`
    s += `<path class="base" d="M${L} ${H + 1}H${W}"/><rect class="band" id="band" x="0" y="${top - 8}" width="${cw}" height="${H - top + 8}" rx="3"/>`
    let peak = DAYS[0]
    ALLDAYS.forEach((d, i) => {
      const k = dayFacts[d], left = x(i) + (cw - w) / 2
      if (!k) { s += `<circle class="none" cx="${x(i) + cw / 2}" cy="${H - 4}" r="1.6"/>`; return }
      if (k.answered.length > dayFacts[peak].answered.length) peak = d
      let up = 0; s += `<g class="col" data-d="${d}">`
      const cell = (cls, id) => { up++; s += `<rect class="${cls}" data-line="${id}" x="${left.toFixed(1)}" y="${(y(up) + .8).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.500"/>` }
      lineOrder.filter((id) => k.now.has(id)).forEach((id) => cell("w", id)); k.answered.forEach((id) => cell("a", id)); k.gone.forEach((id) => cell("g", id)); s += "</g>"
    })
    ALLDAYS.forEach((d, i) => { const day = +d.slice(8), at = phone.matches ? [1, 15].includes(day) : [1, 8, 15, 22].includes(day); if (at) s += `<text class="ax" x="${x(i) + cw / 2 - (i ? 0 : 3)}" y="${H + 20}" text-anchor="${i ? (i > n - 4 ? "end" : "middle") : "start"}">${esc(short(d))}</text>` })
    const pi = ALLDAYS.indexOf(peak), pk = dayFacts[peak], dates = pk.answered.map((id) => byId.get(id).answered).sort()
    if (pk.answered.length > 4) { const sx = x(pi + 1) + 10, sy = y(pk.now.size + pk.answered.length) + (phone.matches ? 24 : 28); s += `<text class="say1" x="${sx}" y="${sy}"><tspan class="big">${esc(word("peak", { n: pk.answered.length }))}</tspan><tspan x="${sx}" dy="20">${esc(word("peakDays", { a: fmt(dates[0], { day: "numeric" }), b: long(dates.at(-1)) }))}</tspan></text>` }
    box.innerHTML = s + "</svg>"; G = { L, cw, W }
  }
  const snap = (i) => { i = Math.max(0, Math.min(ALLDAYS.length - 1, i)); for (let k = 0; k < 9; k++) for (const j of [i - k, i + k]) if (D.days[ALLDAYS[j]]) return ALLDAYS[j]; return LAST }
  const showDay = () => {
    const i = ALLDAYS.indexOf(S.day), input = $("#day"); if (!input) return
    $("#head").innerHTML = headline(); $("#waits").innerHTML = waitList(); $("#csv").textContent = word("dayCsv", { day: long(S.day) })
    input.value = i; input.setAttribute("aria-valuetext", `${long(S.day)}, ${dayFacts[S.day].now.size}`); input.style.setProperty("--at", i / (ALLDAYS.length - 1))
    $("#band").setAttribute("x", G.L + i * G.cw); $$(".col").forEach((g) => g.classList.toggle("on", g.dataset.d === S.day)); $$("[data-row]").forEach((r) => r.classList.toggle("on", r.dataset.row === S.day))
    $("#plot").parentElement.classList.toggle("past", S.day !== LAST)
  }
  const setDay = (d) => { if (d === S.day) return; S.day = d; S.wide = false; showDay(); address() }
  let playing = 0
  const play = (on) => {
    clearInterval(playing); playing = 0; const b = $("[data-do=play]")
    if (on) { let k = 0; setDay(DAYS[0]); playing = setInterval(() => { if (++k >= DAYS.length || S.view !== "today") return play(false); setDay(DAYS[k]) }, 130) }
    if (b) { b.innerHTML = icon(on ? "stop" : "play"); b.setAttribute("aria-label", on ? word("stop") : word("play", { day: long(FIRST) })) }
  }
  const hot = (id) => { $$("rect.hot").forEach((c) => c.classList.remove("hot")); $("#plot svg")?.classList.toggle("dim", !!id); if (id) $$(`rect[data-line="${CSS.escape(id)}"]`).forEach((c) => c.classList.add("hot")) }

  // ---------- bugs
  const since = () => S.range === "ever" ? "0" : plus(LAST, S.range === "m3" ? -92 : -365)
  const critical = () => R.filter((r) => (r.stars < 4 || bugOf(r)) && r.date > since())
  const card = (r) => `<li><article class="card" tabindex="0" draggable="true" data-card="${r.id}" style="view-transition-name:c${r.id.slice(0, 8)}">${stars(r.stars)}<time datetime="${r.date}">${short(r.date)}${r.date.slice(0, 4) !== LAST.slice(0, 4) ? ` ${fmt(r.date, { year: "numeric" }).replace(/[^\d]/g, "")}` : ""}</time><p>${quote(r)}</p><span>${esc(r.by)}</span></article></li>`
  const statusPick = (b) => `<select class="status ${statusOf(b)}" data-status="${b.number}" aria-label="${t("status")}: ${esc(b.title[root.lang])}">${["open", "doing", "fixed"].map((v) => `<option value="${v}" ${statusOf(b) === v ? "selected" : ""}>${t(v)}</option>`).join("")}</select>`
  const board = () => {
    const rows = critical(), q = S.bugQ.trim().toLowerCase(), hit = rows.filter((r) => !q || `${r.by} ${r.title} ${r.body}`.toLowerCase().includes(q)), most = Math.max(...D.bugs.map((b) => rows.filter((r) => bugOf(r) === b.number).length), 1)
    $("#bughead").innerHTML = `<h1>${t("bugsHead", { a: rows.filter(bugOf).length, b: rows.length })}</h1><p>${t("bugsSub")} ${t(phone.matches ? "bugsTap" : "bugsDrag")}</p>`
    const col = (b) => { const n = b?.number ?? 0, all = rows.filter((r) => bugOf(r) === n), mine = hit.filter((r) => bugOf(r) === n)
      return `<section class="bcol ${n ? "" : "loose"}" data-col="${n}"><header>${b ? `<button type="button" class="bt" data-bug="${n}">${esc(b.title[root.lang])}</button><div class="load"><b>${all.length}</b><i style="--w:${all.length / most}"></i></div>${statusPick(b)}` : `<h2 class="bt">${t("noBug")}</h2><div class="load"><b>${all.length}</b></div>`}</header>${mine.length ? `<ul>${mine.map(card).join("")}</ul>` : `<p class="mute">${t("emptyCol")}</p>`}</section>` }
    const keep = document.activeElement?.dataset?.card, at = $$(".bcol ul").map((u) => [u.closest(".bcol").dataset.col, u.scrollTop])
    $("#board").innerHTML = D.bugs.slice().sort((a, b) => rows.filter((r) => bugOf(r) === b.number).length - rows.filter((r) => bugOf(r) === a.number).length).map(col).join("") + col(null)
    at.forEach(([c, y]) => { const u = $(`.bcol[data-col="${c}"] ul`); if (u) u.scrollTop = y }); if (keep) $(`[data-card="${keep}"]`)?.focus({ preventScroll: true })
  }
  const bugs = () => {
    $("#main").innerHTML = `<section class="bugs"><header><div id="bughead"></div><div class="tools">${seg("range", S.range, [["m3", t("m3")], ["m12", t("m12")], ["ever", t("ever")]])}<input id="bq" type="search" placeholder="${t("find")}" aria-label="${t("find")}" value="${esc(S.bugQ)}"></div></header><div id="board"></div><p class="mute hint">${t("saved")}</p></section>`; board()
  }
  const moveTo = (id, n) => {
    const r = byId.get(id), was = S.move[id]; if (!r || bugOf(r) === n) return
    const set = (v) => { if (v === undefined || v === r.bug) delete S.move[id]; else S.move[id] = v; store.set("move", S.move); change(() => { if (S.view === "bugs") board() }) }
    set(n); toast(word("moved", { bug: n ? BUG.get(n).title[root.lang] : word("noBug") }), () => set(was))
  }

  // ---------- replies
  const textOf = (r) => S.text[r.id] ?? r.draft ?? ""
  const replies = () => {
    const list = queue(), open = left(); let r = byId.get(S.id); if (!r || !list.includes(r)) r = open[0]; S.id = r?.id ?? null
    const did = list.length - open.length, at = list.indexOf(r)
    const bar = `<div class="prog"><span>${t("of", { a: did, b: list.length })}</span><i>${list.map((x) => `<b class="${S.done[x.id] ? "on" : ""}"></b>`).join("")}</i></div>`
    if (!r) { $("#main").innerHTML = `<section class="clear"><svg viewBox="0 0 120 120" aria-hidden="true"><path d="M22 62 50 96 100 26"/></svg><h1>${t("noQueue")}</h1><p>${t("noQueueText")}</p><div><button class="btn main" type="button" data-do="restart">${t("again")}</button><a class="btn" href="${href("bugs")}" data-go="bugs">${t("bugs")}</a></div></section>`; return }
    const held = document.activeElement?.dataset?.do, shop = SHOP[r.shop], b = BUG.get(bugOf(r)), did1 = !!S.done[r.id]
    $("#main").innerHTML = `<div class="desk3">
      <aside class="ql"><h2>${t("stepList")}</h2>${bar}<ol>${list.map((x) => `<li><button type="button" data-id="${x.id}" aria-current="${x === r}" class="${S.done[x.id] ? "done" : ""}"><span class="tick">${S.done[x.id] ? icon("check") : ""}</span><span class="who">${esc(x.by)}</span><span class="for">${t("days", { n: gap(x.date, LAST) })}</span><span class="say">${esc(x.body || x.title)}</span></button></li>`).join("")}</ol></aside>
      <article class="said"><div class="ptop">${bar}<span><button class="ib" type="button" data-do="prev" aria-label="${t("prev")}"${at ? "" : " disabled"}>${icon("up")}</button><button class="ib" type="button" data-do="next" aria-label="${t("next")}"${at < list.length - 1 ? "" : " disabled"}>${icon("down")}</button></span></div>
        ${stars(r.stars)}${r.title ? `<h1>${esc(r.title)}</h1>` : ""}<blockquote class="${(r.body.length > 260) ? "long" : ""}">${esc(r.body)}</blockquote>
        <p class="sign">${esc(r.by)}<br><span>${full(r.date)}, ${shop.name}, ${r.land.map((c) => esc(land(c))).join(", ")}</span></p>
        ${b ? `<button type="button" class="names" data-bug="${b.number}"><span>${t("namesBug")}</span><strong>${esc(b.title[root.lang])}</strong><em>${t(statusOf(b))}</em></button>${others(r, b)}` : ""}</article>
      <section class="write"><header><label for="reply">${t("yourReply")}</label><span id="from"></span></header>
        <textarea id="reply" spellcheck="true" placeholder="${t("noDraft")}">${esc(textOf(r))}</textarea>
        <div class="len"><span id="len"></span><button type="button" class="link" data-do="reset" id="reset">${t("reset")}</button></div>
        <div class="acts"><button class="btn main" type="button" data-do="copy">${icon("copy")}${t("copy")}<kbd>C</kbd></button><button class="btn ok ${did1 ? "on" : ""}" type="button" data-do="done">${icon("check")}${t(did1 ? "undone" : "done")}<kbd>D</kbd></button></div>
        <p class="where">${t("nothingSent")} <a href="${shop.url}" target="_blank" rel="noopener">${t("place", { place: shop.place })}${icon("out")}</a></p>
        ${before(r)}<dl class="keys"><div><dt><kbd>J</kbd><kbd>K</kbd></dt><dd>${t("next")}, ${t("prev").toLowerCase()}</dd></div><div><dt><kbd>E</kbd></dt><dd>${t("kEdit")}</dd></div><div><dt><kbd>?</kbd></dt><dd>${t("keys")}</dd></div></dl></section></div>`
    length(); address(); if (held) $(`main [data-do=${held}]`)?.focus({ preventScroll: true })
  }
  const others = (r, b) => { const list = R.filter((x) => x !== r && bugOf(x) === b.number && x.stars < 4).slice(0, r.body.length > 260 ? 1 : 3); return list.length ? `<ul class="alike">${list.map((x) => `<li><button type="button" data-open="${x.id}"><q>${quote(x)}</q><span>${esc(x.by)}, ${full(x.date)}</span></button></li>`).join("")}</ul>` : "" }
  const before = (r) => {
    const n = bugOf(r), like = R.filter((x) => x.answer && x.stars < 4 && x.id !== r.id), same = like.filter((x) => n && bugOf(x) === n).sort((a, b) => (b.answered ?? "").localeCompare(a.answered ?? "")), x = same[0]
    return x ? `<div class="before"><h2>${t("before")}</h2><button type="button" data-open="${x.id}"><p>${esc(x.answer.replace(/\s*\n+\s*/g, " "))}</p><span class="meta"><span>${t("to", { by: x.by })}</span><span class="st done">${icon("check")}${t("answeredOn", { day: short(x.answered) })}</span></span></button></div>` : ""
  }
  const length = () => {
    const r = byId.get(S.id), box = $("#reply"), n = [...box.value].length, shop = SHOP[r.shop], over = n > shop.limit, own = S.text[r.id] !== undefined
    $("#len").textContent = over ? word("over", { n: n - shop.limit, place: shop.name }) : word("limit", { a: n, b: shop.limit.toLocaleString("en") }); $(".len").classList.toggle("over", over)
    $("#from").textContent = word(own ? "yourText" : r.draft ? "draftFrom" : ""); $("#reset").hidden = !own || !r.draft
    box.style.height = "auto"; box.style.height = Math.max(phone.matches ? 150 : 190, box.scrollHeight + 2) + "px"
  }
  const turn = () => { replies(); if (phone.matches) scrollTo(0, 0) }
  const step = (n) => { const list = queue(), i = list.findIndex((x) => x.id === S.id), to = list[i + n]; if (to) { S.id = to.id; change(turn) } }
  const copyText = async () => {
    const text = $("#reply").value, r = byId.get(S.id); if (!text.trim()) return $("#reply").focus()
    try { await navigator.clipboard.writeText(text) } catch { $("#reply").select(); let ok = false; try { ok = document.execCommand("copy") } catch {} if (!ok) return toast(word("copyFail")) }
    toast(word("copied", { place: SHOP[r.shop].place }))
  }
  const finish = () => {
    const id = S.id, was = !!S.done[id], list = queue(), i = list.findIndex((x) => x.id === id)
    if (was) delete S.done[id]; else S.done[id] = Date.now()
    store.set("done", S.done)
    if (!was) { const nextOne = [...list.slice(i + 1), ...list.slice(0, i)].find((x) => !S.done[x.id]); S.id = nextOne?.id ?? null; toast(`${byId.get(id).by}: ${word("isDone")}`, () => { delete S.done[id]; store.set("done", S.done); S.id = id; change(replies); counts() }) }
    change(was ? replies : turn); counts()
  }

  // ---------- side panel
  const openPanel = (html) => { const p = $("#panel"); p.innerHTML = `<button class="ib x" type="button" data-do="shut" aria-label="${t("close")}">${icon("close")}</button>${html}`; if (!p.open) p.showModal(); p.scrollTop = 0 }
  const seeReview = (id) => {
    const r = byId.get(id), b = BUG.get(bugOf(r)), inQueue = queue().includes(r)
    openPanel(`<div class="pr">${stars(r.stars)}${r.title ? `<h2>${esc(r.title)}</h2>` : ""}<blockquote>${esc(r.body)}</blockquote>
      <dl><div><dt>${t("from")}</dt><dd>${esc(r.by)}</dd></div><div><dt>${t("date")}</dt><dd>${full(r.date)}</dd></div><div><dt>${t("shop")}</dt><dd>${SHOP[r.shop].name}</dd></div><div><dt>${t("country")}</dt><dd>${r.land.map((c) => esc(land(c))).join(", ")}</dd></div><div><dt>${t("state")}</dt><dd>${outcome(r)}</dd></div>
      <div><dt><label for="mv">${t("bug")}</label></dt><dd><select id="mv" data-move="${r.id}"><option value="0">${t("noBug")}</option>${D.bugs.map((x) => `<option value="${x.number}" ${x === b ? "selected" : ""}>${esc(x.title[root.lang])}</option>`).join("")}</select></dd></div></dl>
      ${r.answer ? `<div class="ans"><h3>${t("storeSaid")}${r.answered ? `, ${full(r.answered)}` : ""}</h3><p>${esc(r.answer)}</p></div>` : ""}
      ${r.state === "removed" ? "" : r.answer ? "" : `<button class="btn main" type="button" data-answer="${r.id}">${t(inQueue ? "go" : "answerThis")}</button>`}</div>`)
  }
  const seeBug = (n) => {
    const b = BUG.get(n), rows = R.filter((r) => bugOf(r) === n), end = LAST.slice(0, 7), months = []
    for (let y = +end.slice(0, 4), m = +end.slice(5), i = 0; i < 24; i++) { months.unshift(`${y}-${String(m).padStart(2, "0")}`); if (--m === 0) { m = 12; y-- } }
    const per = months.map((m) => rows.filter((r) => r.date.startsWith(m)).length), top = Math.max(...per, 1), after = b.closed ? rows.filter((r) => r.date > b.closed).length : 0
    openPanel(`<div class="pb"><h2>${esc(b.title[root.lang])}</h2><p class="sym">${esc(b.symptom[root.lang])}</p>
      <div class="pbar">${statusPick(b)}<a class="btn" href="${b.url}" target="_blank" rel="noopener">${t("ghLink", { n })}${icon("out")}</a></div>
      <p class="mute">${t("ghRead", { state: word(b.github === "closed" ? "closedGh" : "openGh"), day: full(D.bugs_read) })} ${b.closed ? t(after ? "sinceClosed" : "sinceClosed0", { n: after, day: long(b.closed) }) : rows[0] ? t("lastVoice", { day: full(rows[0].date) }) : ""}</p>
      <h3>${t("perMonth")}</h3><div class="months" role="img" aria-label="${t("perMonth")}: ${per.reduce((a, c) => a + c, 0)}">${per.map((c, i) => `<i title="${fmt(months[i] + "-01", { month: "long", year: "numeric" })}: ${c}"><b style="height:${(c / top) * 100}%"></b>${c && c === top && per.indexOf(top) === i ? `<em style="bottom:${(c / top) * 100}%">${c}</em>` : ""}</i>`).join("")}</div><div class="mx"><span>${fmt(months[0] + "-01", { month: "short", year: "numeric" })}</span><span>${fmt(months.at(-1) + "-01", { month: "short", year: "numeric" })}</span></div>
      <h3>${t("saysWho")}</h3><ul class="vs">${rows.map((r) => `<li><button type="button" data-open="${r.id}"><span class="meta">${stars(r.stars)}<time>${full(r.date)}</time></span><q>${quote(r)}</q><span class="meta"><span>${esc(r.by)}, ${SHOP[r.shop].name}</span>${outcome(r)}</span></button></li>`).join("")}</ul></div>`)
  }
  const seeKeys = () => openPanel(`<div class="pk"><h2>${t("keys")}</h2><dl>${[["/", "kFind"], ["T B R", "kViews"], ["J", "kNext"], ["K", "kPrev"], ["E", "kEdit"], ["C", "kCopy"], ["D", "kDone"], ["← →", "kDay"], ["0–5", "kMove"]].map(([k, w]) => `<div><dt>${k.split(" ").map((x) => `<kbd>${x}</kbd>`).join("")}</dt><dd>${t(w)}</dd></div>`).join("")}</dl></div>`)

  // ---------- search over everything
  let hits = [], pick = 0
  const seek = (q) => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), all = (s) => words.every((w) => s.toLowerCase().includes(w)), lit = (s) => { let e = esc(s); for (const w of words) if (w.length > 1) e = e.replace(new RegExp(esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![^<]*>)", "gi"), "<mark>$&</mark>"); return e }
    const cut = (r) => { const s = [r.title, r.body].filter(Boolean).join(". "), at = words.length ? s.toLowerCase().indexOf(words[0]) : 0; return at > 50 ? "…" + s.slice(at - 30, at + 110) : s.slice(0, 140) }
    const acts = [["replies", () => go("replies")], ["today", () => go("today")], ["bugs", () => go("bugs")], ["theme", theme], ["otherLang", () => language(root.lang === "en" ? "th" : "en")], ["keys", seeKeys]].filter(([k]) => all(word(k)))
    const groups = [
      ["hitBugs", D.bugs.filter((b) => words.length && all(`${b.title.en} ${b.title.th} ${b.symptom[root.lang]} #${b.number}`)).map((b) => ({ html: `<b>${lit(b.title[root.lang])}</b><span>${t(statusOf(b))}</span>`, run: () => seeBug(b.number) }))],
      ["hitDays", !words.length ? [] : DAYS.filter((d) => all(`${long(d)} ${d} ${short(d)}`)).slice(-4).map((d) => ({ html: `<b>${lit(long(d))}</b><span>${dayFacts[d].now.size} ${t("waiting").toLowerCase()}</span>`, run: () => go("today", { day: d }) }))],
      ["hitReviews", R.filter((r) => all(`${r.by} ${r.title} ${r.body}`)).slice(0, words.length ? 20 : 4).map((r) => ({ html: `${stars(r.stars)}<b>${lit(r.by)}</b><q>${lit(cut(r))}</q><span>${full(r.date)}</span>`, cls: "rv", run: () => seeReview(r.id) }))],
      ["actions", acts.map(([k, run]) => ({ html: `<b>${t(k)}</b>`, run }))],
    ].filter((g) => g[1].length)
    if (!words.length) groups.reverse()
    hits = groups.flatMap((g) => g[1]); pick = 0; let i = 0
    $("#hits").innerHTML = hits.length ? groups.map(([k, rows]) => `<h3>${t(k)}</h3>${rows.map((h) => `<button type="button" role="option" id="h${i}" data-hit="${i++}" class="${h.cls ?? ""}">${h.html}</button>`).join("")}`).join("") : `<p class="mute">${t("noHit", { q })}</p>`; mark()
  }
  const mark = () => { $$("[data-hit]").forEach((b, i) => b.setAttribute("aria-selected", i === pick)); $("#seek").setAttribute("aria-activedescendant", "h" + pick); $(`#h${pick}`)?.scrollIntoView({ block: "nearest" }) }
  const run = (i) => { const h = hits[i]; if (!h) return; $("#find").close(); h.run() }
  const openSearch = () => {
    const box = $("#find"); if (box.open) return
    box.innerHTML = `<div class="sk">${icon("search")}<input id="seek" type="text" role="combobox" aria-expanded="true" aria-controls="hits" placeholder="${t("ph")}" aria-label="${t("ph")}" autocomplete="off"><button class="ib" type="button" data-do="unfind" aria-label="${t("close")}">${icon("close")}</button></div><div id="hits" role="listbox"></div>`
    box.showModal(); seek(""); $("#seek").focus()
  }

  // ---------- moving around
  const view = () => { play(false); ({ today, bugs, replies })[S.view](); document.title = `${word(S.view)}, ${word("name")}`; $$("[data-go]").forEach((a) => a.closest("nav") && (a.dataset.go === S.view ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"))); counts() }
  const go = (to, o = {}) => { const same = to === S.view; $("#panel").open && $("#panel").close(); S.view = to; if (o.id) S.id = o.id; if (o.day) S.day = o.day; address(true); change(() => { view(); if (!same || o.day) scrollTo(0, 0) }) }
  const theme = () => { const next = root.dataset.theme === "dark" ? "light" : "dark"; root.dataset.theme = next; store.set("theme", next); change(all) }
  const language = (code) => { root.lang = code; store.set("lang", code); const u = new URL(location.href); if (u.searchParams.has("lang")) { u.searchParams.delete("lang"); history.replaceState(null, "", u) } change(all) }
  const all = () => { const y = scrollY; frame(); view(); scrollTo(0, y) }
  window.VillaDesk = { theme, language }
  const csv = (day = S.day) => {
    const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`, rows = [...dayFacts[day].now].map((x) => byId.get(x))
    const text = "\ufeff" + [["author", "platform", "country", "stars", "date", "body", "suggested_reply", "review_id"], ...rows.map((r) => [r.by, r.shop, r.land.join(","), r.stars, r.date, [r.title, r.body].filter(Boolean).join(". "), r.draft, r.id])].map((r) => r.map(cell).join(",")).join("\n")
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = `villa-waiting-${day}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  const DO = {
    search: openSearch, unfind: () => $("#find").close(), shut: () => $("#panel").close(), theme, play: () => play(!playing), csv: () => csv(), copy: copyText, done: finish, next: () => step(1), prev: () => step(-1),
    wide: () => { S.wide = !S.wide; $("#waits").innerHTML = waitList() }, more: () => { S.f.n += 40; table() }, clear: () => { Object.assign(S.f, { q: "", stars: "", shop: "", state: "" }); $(".filters").innerHTML = filters(); table() },
    quiet: () => { Object.assign(S.f, { q: "", stars: "low", shop: "", state: "none", n: 12 }); $(".filters").innerHTML = filters(); table(); $("#all").scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }) },
    reset: () => { delete S.text[S.id]; store.set("text", S.text); $("#reply").value = textOf(byId.get(S.id)); length() },
    restart: () => { for (const r of queue()) delete S.done[r.id]; store.set("done", S.done); S.id = null; change(replies); counts() },
  }

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-csv],[data-do],[data-go],[data-seg],[data-day],[data-sort],[data-hit],[data-answer],[data-bug],[data-id],[data-open],[data-card]")
    if (e.target.matches("dialog")) return e.target.close()
    if (!el || e.target.closest("select,.twb")) return
    const d = el.dataset
    if (d.csv) csv(d.csv)
    else if (d.do) DO[d.do]()
    else if (d.go) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(d.go, { id: d.id }) }
    else if (d.seg === "lang") language(d.v)
    else if (d.seg === "range") { S.range = d.v; $$("[data-seg=range]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === d.v)); change(board) }
    else if (d.day) { play(false); setDay(d.day); scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" }) }
    else if (d.sort) { S.f.dir = S.f.sort === d.sort ? -S.f.dir : d.sort === "date" ? -1 : 1; S.f.sort = d.sort; table(); $(`[data-sort=${d.sort}]`).focus() }
    else if (d.hit) run(+d.hit)
    else if (d.answer) { const r = byId.get(d.answer); if (!queue().includes(r)) { S.extra.push(r.id); store.set("extra", S.extra); toast(word("addList")) } go("replies", { id: r.id }) }
    else if (d.bug) seeBug(+d.bug)
    else if (d.id) { S.id = d.id; change(replies) }
    else if (d.open || d.card) seeReview(d.open || d.card)
  })
  document.addEventListener("input", (e) => {
    const el = e.target
    if (el.id === "seek") seek(el.value)
    else if (el.id === "q") { S.f.q = el.value; S.f.n = 12; table() }
    else if (el.id === "bq") { S.bugQ = el.value; board() }
    else if (el.id === "day") { play(false); const i = +el.value, now = ALLDAYS.indexOf(S.day); let d = snap(i); if (d === S.day && Math.abs(i - now) === 1) d = DAYS[DAYS.indexOf(S.day) + Math.sign(i - now)] ?? S.day; setDay(d); el.value = ALLDAYS.indexOf(S.day) }
    else if (el.id === "reply") { const r = byId.get(S.id); if (el.value === (r.draft ?? "")) delete S.text[r.id]; else S.text[r.id] = el.value; store.set("text", S.text); length() }
  })
  document.addEventListener("change", (e) => {
    const d = e.target.dataset
    if (d.filter) { S.f[d.filter] = e.target.value; S.f.n = 12; table() }
    if (d.status) { S.status[d.status] = e.target.value; store.set("status", S.status); e.target.className = "status " + e.target.value; if (S.view === "bugs") board(); else if (S.view === "replies") replies() }
    if (d.move) moveTo(d.move, +e.target.value)
  })
  document.addEventListener("keydown", (e) => {
    const typing = e.target.closest("input:not([type=range]),textarea,select"), box = $("#find")
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return openSearch() }
    if (box.open) { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); pick = (pick + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; mark() } else if (e.key === "Enter" && e.target.id === "seek") { e.preventDefault(); run(pick) } return }
    if (typing) { if (e.key === "Escape") e.target.blur(); return }
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === "/") { e.preventDefault(); return openSearch() }
    if ($("#panel").open) return
    if (e.key === "?") return seeKeys()
    const k = e.key.toLowerCase(), held = e.target.closest("[data-card]")
    if (held) {
      if (e.key === "Enter") return seeReview(held.dataset.card)
      if (/^[0-5]$/.test(k)) return moveTo(held.dataset.card, +k)
      const li = held.parentElement, cols = $$(".bcol"), c = cols.indexOf(held.closest(".bcol")), i = [...li.parentElement.children].indexOf(li)
      const to = { ArrowDown: li.nextElementSibling, ArrowUp: li.previousElementSibling, ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (to !== undefined) { e.preventDefault(); if (typeof to === "number") { for (let x = c + to; cols[x]; x += to) { const cards = $$("[data-card]", cols[x]); if (cards.length) return cards[Math.min(i, cards.length - 1)].focus() } } else to && $("[data-card]", to).focus(); return }
    }
    if (S.view === "today" && e.target.id !== "day" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { const to = DAYS[DAYS.indexOf(S.day) + (e.key === "ArrowRight" ? 1 : -1)]; if (to) { play(false); setDay(to) } return }
    if ({ t: 1, b: 1, r: 1 }[k]) return go({ t: "today", b: "bugs", r: "replies" }[k])
    if (S.view === "replies" && S.id) { if (k === "j") step(1); else if (k === "k") step(-1); else if (k === "c") copyText(); else if (k === "d") finish(); else if (k === "e") { e.preventDefault(); const x = $("#reply"); x.focus(); x.setSelectionRange(x.value.length, x.value.length) } }
  })

  // the chart is the time line: press and pull
  let pull = false
  const under = (e) => snap(Math.floor((e.clientX - $("#plot").getBoundingClientRect().left - G.L) / G.cw))
  document.addEventListener("pointerdown", (e) => { if (e.target.closest("#plot")) { pull = true; play(false); setDay(under(e)) } })
  document.addEventListener("pointerup", () => { pull = false })
  document.addEventListener("pointercancel", () => { pull = false })
  document.addEventListener("pointermove", (e) => {
    if (S.view !== "today") return
    if (pull) setDay(under(e))
    const cell = e.pointerType !== "touch" && e.target.closest?.("#plot rect[data-line]"), tip = $("#tip")
    if (!cell) { if (tip.classList.contains("on")) { tip.classList.remove("on"); hot(null) } return }
    const r = byId.get(cell.dataset.line), d = cell.parentElement.dataset.d
    if (tip.dataset.is !== r.id + d) { tip.dataset.is = r.id + d; tip.innerHTML = `<span class="meta">${stars(r.stars)}<b>${esc(r.by)}</b></span><q>${esc(clip(r.body || r.title, 150))}</q><span class="meta"><span>${long(d)}, ${t("waitedFor", { n: gap(r.date, d) })}</span>${outcome(r)}</span>`; hot(r.id) }
    if (!tip.classList.contains("on")) { tip.classList.add("on"); hot(r.id) }
    tip.style.transform = `translate(${Math.min(innerWidth - 320, e.clientX + 14)}px, ${Math.min(innerHeight - tip.offsetHeight - 10, e.clientY + 18)}px)`
  })
  for (const [on, off] of [["mouseover", "mouseout"], ["focusin", "focusout"]]) {
    document.addEventListener(on, (e) => { const row = e.target.closest?.(".row[data-line]"); if (row) hot(row.dataset.line) })
    document.addEventListener(off, (e) => { if (e.target.closest?.(".row[data-line]")) hot(null) })
  }

  // drag a voice to another bug
  let drag = null
  document.addEventListener("dragstart", (e) => { const c = e.target.closest?.("[data-card]"); if (c) { drag = c.dataset.card; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", drag); requestAnimationFrame(() => { c.classList.add("held"); $("#board").classList.add("moving") }) } })
  document.addEventListener("dragover", (e) => { const col = e.target.closest?.(".bcol"); if (drag && col) { e.preventDefault(); $$(".bcol.over").forEach((c) => c !== col && c.classList.remove("over")); col.classList.add("over") } })
  document.addEventListener("drop", (e) => { const col = e.target.closest?.(".bcol"); if (drag && col) { e.preventDefault(); moveTo(drag, +col.dataset.col) } })
  document.addEventListener("dragend", () => { drag = null; $$(".held,.over,.moving").forEach((c) => c.classList.remove("held", "over", "moving")) })

  addEventListener("popstate", () => { read(); view() })
  let size = innerWidth, sizing
  addEventListener("resize", () => { if (innerWidth === size) return; size = innerWidth; clearTimeout(sizing); sizing = setTimeout(() => { if (S.view === "today") { plot(); showDay() } else if (S.view === "replies" && S.id) length() }, 120) })
  read(); frame(); view()
  const wanted = +new URLSearchParams(location.search).get("bug"); if (BUG.has(wanted)) seeBug(wanted)
  document.fonts?.ready.then(() => { if (S.view === "today") { plot(); showDay() } })
})()
