/* The pages of Bubutchki Keeps Time. The planning itself is in plan.js, the words are in words.js,
   saving is in store.js, understanding sentences is in tell.js.
   Parts: 1 helpers  2 the day being lived  3 the head with the timer  4 pages  5 sheets  6 what buttons do
          7 the talk with him  8 copies and things that come in  9 start */
(() => {
"use strict";
/* ══ 1 helpers ══ */
const {hm, add, dow, diff, monday, five, toMin} = Plan;
const span = m => m ? Plan.span(m).replace(/ /g, "\u00a0") : "0\u00a0h";
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const view = $("view"), sheet = $("sheet"), menu = $("menu");
const num = (v, d) => v === null || v === undefined || v === "" || !isFinite(+v) ? d : +v;
const list = (items, f) => items.map(f).join("");
const fmt = (k, o) => Plan.day(k).toLocaleDateString("en-GB", o);
const longDay = k => fmt(k, {weekday: "long"}) + ", " + fmt(k, {day: "numeric", month: "long"});
const shortDay = k => fmt(k, {day: "numeric", month: "long"});
const nearDay = k => k === today() ? "Today" : k === add(today(), 1) ? "Tomorrow" : k === add(today(), -1) ? "Yesterday" : longDay(k);
const VERSION = "2026-12-31c", UI = "bubutchki-keeps-time-ui";
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const ui = {page: "now", date: null, month: null, eat: null, preview: null, open: null, minutes: 0, talk: [], ask: null, about: null, n: 0, ...load(UI, {})};
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);
const ICON = {
  book: "M4 5.5C7 4.500 10 4.500 12 6.500C14 4.500 17 4.500 20 5.500V18.500C17 17.500 14 17.500 12 19.500C10 17.500 7 17.500 4 18.500ZM12 6.500V19.500",
  bowl: "M3.500 11.500H20.500C20.500 16.500 17 19.500 12 19.500S3.500 16.500 3.500 11.500ZM8 8C7 6.500 9 5.500 8 4M12 8C11 6.500 13 5.500 12 4M16 8C15 6.500 17 5.500 16 4",
  list: "M4 6.500L5.500 8L8 5M4 12.500L5.500 14L8 11M4 18.500L5.500 20L8 17M11.500 7H20M11.500 13H20M11.500 19H20",
  gear: "M5 7H13M17 7H19M5 12H7M11 12H19M5 17H14M18 17H19M15 5.200V8.800M9 10.200V13.800M16 15.200V18.800",
  help: "M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18ZM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.8.400-1 .9-1 1.700M12 16.800v.1",
  x: "M6 6L18 18M18 6L6 18", left: "M14.500 5.500L8 12L14.500 18.500", right: "M9.500 5.500L16 12L9.500 18.500", plus: "M12 5V19M5 12H19", safe: "M6.500 10.500V8a5.500 5.500 0 0 1 11 0v2.500M5 10.500H19V20H5ZM12 14v2.500", phone: "M7 3H17V21H7ZM12 7.500v6M9.500 11l2.500 2.500 2.500-2.500", dots: "M5.500 12h.1M12 12h.1M18.500 12h.1", share: "M12 15V3.500M8 7l4-3.500 4 3.500M8 10.500H5.500V20.500H18.500V10.500H16", add: "M5 5H19V19H5ZM12 8.500v7M8.500 12h7", out: "M14 5H19V10M19 5L11 13M17 14V18.500H5.500V7H10",
  cart: "M3.500 4.500H6L8.200 15H18L20 7.500H6.700M9.500 19.200h.1M16.800 19.200h.1", send: "M4 11.500L20 4.500L14.500 20L11.200 13.300ZM11.200 13.300L20 4.500", doc: "M6.500 3.500H14L18.500 8V20.500H6.500ZM14 3.500V8H18.500M9.500 12.500H15.500M9.500 16H15.500", month: "M6.500 5H17.500a3 3 0 0 1 3 3V17.500a3 3 0 0 1-3 3H6.500a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM3.500 10H20.500M8 2.800V6.800M16 2.800V6.800"
};
const icon = n => '<svg class="ico' + (n === "dots" ? " fat" : "") + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[n] + '"/></svg>';
const btn = (text, act, arg, cls) => '<button type="button" class="btn ' + (cls || "soft") + '" data-act="' + act + '"' + (arg !== undefined && arg !== null ? ' data-arg="' + esc(arg) + '"' : "") + ">" + text + "</button>";
const chips = (name, legend, opts, val, act, hide) => '<fieldset><legend' + (hide ? ' class="sr"' : "") + ">" + esc(legend) + '</legend><div class="chips">' +
  list(opts, ([v, t]) => '<label><input type="radio" name="' + name + '" id="' + name + "-" + esc(v) + '" value="' + esc(v) + '"' + (String(v) === String(val) ? " checked" : "") + (act ? ' data-change="' + act + '"' : "") + ">" + esc(t) + "</label>") + "</div></fieldset>";
const stepper = (label, act, value, less, more) => '<div class="field"><span class="lab" id="' + act + '-l">' + esc(label) + '</span><div class="stepper" role="group" aria-labelledby="' + act + '-l">' +
  '<button type="button" class="btn soft" id="' + act + '-m" data-act="' + act + '" data-arg="' + less + '" aria-label="Less">&minus;</button><output aria-live="polite">' + esc(value) + '</output><button type="button" class="btn soft" id="' + act + '-p" data-act="' + act + '" data-arg="' + more + '" aria-label="More">+</button></div></div>';
const field = (id, label, html, hint) => '<div class="field"><label class="lab" for="' + id + '">' + esc(label) + "</label>" + (hint ? html.replace('id="' + id + '"', 'id="' + id + '" aria-describedby="' + id + '-h"') : html) + (hint ? '<p class="hint" id="' + id + '-h">' + esc(hint) + "</p>" : "") + "</div>";
const input = (id, type, value, more) => '<input id="' + id + '" name="' + id + '" type="' + type + '" value="' + esc(value ?? "") + '"' + (more ? " " + more : "") + ">";
const toggle = (label, act, on, arg) => '<button type="button" class="swit" role="switch" aria-checked="' + !!on + '" data-act="' + act + '"' + (arg ? ' data-arg="' + arg + '"' : "") + ">" + esc(label) + "<i></i></button>";
const hhmm = m => m === null || m === undefined ? "" : String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const safeLink = u => /^https:\/\/[^\s"'<>]+$/.test(String(u || "")) ? String(u) : "";

/* changes a part of the page without rebuilding it, so a screen reader keeps its place and fields keep their focus */
const nk = n => n.nodeType === 1 ? n.id || n.dataset.k || "" : "";
function kids(a, b) {
  const keyed = new Map(); for (const n of a.childNodes) if (nk(n)) keyed.set(nk(n), n);
  let at = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = nk(n), m = k ? keyed.get(k) : at && !nk(at) ? at : null;
    if (m && m.nodeType === n.nodeType && m.nodeName === n.nodeName) { if (m !== at) a.insertBefore(m, at); patchNode(m, n); at = m.nextSibling; }
    else a.insertBefore(n, at);
  }
  while (at) { const x = at.nextSibling; at.remove(); at = x; }
}
function patchNode(m, n) {
  if (m.nodeType !== 1) { if (m.data !== n.data) m.data = n.data; return; }
  for (const x of [...m.attributes]) if (!n.hasAttribute(x.name) && !(m.nodeName === "DETAILS" && x.name === "open")) m.removeAttribute(x.name);
  let changed = false;
  for (const x of [...n.attributes]) if (m.getAttribute(x.name) !== x.value) { m.setAttribute(x.name, x.value); if (x.name === "value") changed = true; }
  if (m.nodeName === "INPUT") {
    if (/radio|checkbox/.test(m.type)) m.checked = n.hasAttribute("checked");
    else if (changed && m !== document.activeElement) m.value = n.getAttribute("value") || "";
    return;
  }
  if (m.nodeName === "TEXTAREA") { if (m !== document.activeElement && m.defaultValue !== n.defaultValue) m.value = m.defaultValue = n.defaultValue; return; }
  kids(m, n);
  if (m.nodeName === "SELECT" && m !== document.activeElement) m.value = n.value;
}
function morph(el, html) { const t = document.createElement("div"); t.innerHTML = html; kids(el, t); }
const text = (el, s) => { if (el.textContent !== s) el.textContent = s; };

/* ══ 2 the day being lived ══ */
const real = () => new Date();
const today = () => ui.preview ? ui.preview.date : Plan.key(real());
const nowMin = () => { if (ui.preview) return ui.preview.min; const d = real(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
const minOf = ts => { const d = new Date(ts); return d.getHours() * 60 + d.getMinutes(); };
let memo = null, bareMemo = null, cur = load(UI + "-day", null);
const facts = days => {
  const D = Store.data;
  return {settings: D.settings, days, appts: Object.values(D.appts), log: Object.values(D.log), papers: Object.values(D.papers),
    chores: Object.values(D.tasks).filter(t => t.area === "home" && !t.done && ((t.every && t.every.length) || t.date))};
};
const world = () => memo && memo.today === today() ? memo : (memo = Plan.world(facts(ui.preview ? strip0(Store.data.days, today()) : Store.data.days), today()));
/* the same without the plan stored for today: what today would look like planned freshly */
const strip0 = (days, d) => days[d] && days[d].plan ? {...days, [d]: {...days[d], plan: undefined}} : days;
const bare = () => bareMemo && bareMemo.today === today() ? bareMemo : (bareMemo = Plan.world(facts(strip0(Store.data.days, today())), today()));
const S = () => world().S;
const started = () => today() >= S().papersStart || (Store.data.days[today()] || {}).place !== undefined || world().apptsOn(today()).length > 0;
const rec = d => Store.data.days[d] || {};

const fresh = d => { const B = bare(); return {date: d, key: B.sign(d), blocks: B.blocks(d), job: B.jobFor(d), rounds: B.rounds(d)}; };
const dayBegins = blocks => { const i = blocks.findIndex(b => !["sleep", "care"].includes(b.kind)); return i < 0 ? 0 : blocks[i].start; };
/* brings the plan of today in line with what is saved. The day is planned once and stays as it is, until something really
   changes: an appointment comes in, or she is somewhere else than planned. Then only the rest of it is planned again */
let auto = [];
function settle() {
  const d = today();
  if (ui.preview) { cur = fresh(d); return; }
  const key = bare().sign(d), saved = rec(d).plan, n = nowMin();
  const c = saved && saved.blocks ? {date: d, ...saved, stored: true} : cur && cur.date === d && !cur.stored ? cur : null;
  if (c && c.key === key) { cur = c; return; }
  if (!c || n < dayBegins(c.blocks)) cur = fresh(d);
  else {
    let same = false;
    try { same = JSON.parse(c.key)[2] === bare().place(d); } catch (e) {}
    cur = {date: d, key, ...Plan.carryOn(d, bare(), n, c.blocks, same)};
  }
  if (!c) return keep(UI + "-day", cur);
  auto = auto.filter(t => Date.now() - t < 60000).concat(Date.now());
  if (auto.length < 5) store(); else keep(UI + "-day", cur);          // two open tabs never answer each other forever
}
function store() {
  if (ui.preview) return;
  const {blocks, job, rounds, key} = cur;
  cur = {...cur, stored: true};
  Store.patch("days", cur.date, {plan: {blocks, job, rounds, key, at: Date.now()}});
}
/* the first change of a day also saves its plan, so it stays the same one from then on */
const pin = () => { if (cur && !cur.stored && !ui.preview && started() && cur.date === today()) store(); };
/* an appointment with a running stopwatch */
const clockOf = (a, d) => (a.weekly ? (a.clocks || {})[d] : a.clock) || {};
function running() {
  const d = today();
  if (ui.preview) return null;
  return world().apptsOn(d).filter(a => !a.paper).map(a => ({a, c: clockOf(Store.one("appts", a.id) || a, d)})).find(x => (x.c.left || x.c.began) && !x.c.back && !(x.c.over && !(x.a.there > 0))) || null;
}
let liveMemo = {};
function blocksNow() {
  if (!cur || cur.date !== today()) settle();
  const r = running();
  if (!r || r.c.over) return cur.blocks;
  // it takes longer than planned: the rest of the day moves along
  const n = Math.floor(nowMin()), b = cur.blocks.find(x => x.kind === "appt" && x.appt === r.a.id);
  if (!b) return cur.blocks;
  const s = r.c.began ? Math.max(minOf(r.c.began), 1) : Math.max(b.start, n), e = r.c.began ? Math.max(b.end, five(n + 5)) : s + r.a.minutes;
  if (e <= b.end) return cur.blocks;
  const id = r.a.id + s + "-" + e + cur.key;
  if (liveMemo.id === id) return liveMemo.blocks;
  const away = r.a.there > 0;
  const blocks = Plan.replan(cur.date, bare(), e, {old: cur.blocks, past: Plan.until(cur.blocks, r.a.id, s, e), loc: away ? "out" : Plan.locAt(cur.blocks, b.start), travel: away ? r.a.back ?? undefined : undefined, notes: away ? r.a.id : undefined, job: cur.job, rounds: cur.rounds}).blocks;
  liveMemo = {id, blocks};
  return blocks;
}
function current() {
  const blocks = blocksNow(), n = nowMin();
  let i = blocks.findIndex(b => b.start <= n && n < b.end);
  if (i < 0) i = blocks.length - 1;
  const b = blocks[i], sub = Words.round(b, n, S());
  return {blocks, i, b, next: blocks[i + 1] || null, sub, n, unit: sub || b};
}

/* what belongs to the blocks */
const paperOf = id => Store.one("papers", id);
const papers = () => Store.list("papers").sort((a, b) => num(a.order, 0) - num(b.order, 0));
const steps = id => Store.list("steps").filter(s => s.paper === id && !s.gone).sort((a, b) => num(a.order, 0) - num(b.order, 0));
const stepNow = id => steps(id).find(s => !s.done) || null;
const queue = () => Store.list("reading").filter(r => r.state === "open").sort((a, b) => num(a.rank, 99) - num(b.rank, 99));
const tasksOpen = () => {
  const l = Store.list("tasks").filter(t => t.area !== "home" && !t.done), left = t => t.due ? diff(today(), t.due) : 99;
  l.sort((a, b) => (left(a) < 3 ? left(a) : 3) - (left(b) < 3 ? left(b) : 3) || num(b.dread, 0) - num(a.dread, 0) || num(a.order, 0) - num(b.order, 0));
  // something small and harmless to begin with, then the worst one, then it is over
  const easy = l.findIndex(t => num(t.minutes, 30) <= 15 && num(t.dread, 0) <= 1);
  if (easy > 0) l.unshift(l.splice(easy, 1)[0]);
  return l;
};
/* the work list, dealt out over the work blocks in this order and with a little air, so she never has to choose */
const stepLeft = s => { const l = steps(s.paper).map(x => num(x.doneAt, 0)), since = Math.max(0, ...l); return Math.max(20, num(s.hours, 1) * 60 - Plan.sum(Store.list("log"), x => x.what === s.paper && num(x.at, 0) > since && since ? num(x.minutes, 0) : 0)); };
function stepIn(d, id) {
  const W = world();
  if (!W.stepsDealt) {
    const map = W.stepsDealt = {}, l = {}, n = nowMin();
    for (const p of papers()) l[p.id] = steps(p.id).filter(s => !s.done).map(s => ({s, left: stepLeft(s)}));
    for (let k = firstDay(), g = 0; k <= W.lastDay && g < 90; k = add(k, 1), g++) for (const b of k === today() && started() ? blocksNow() : W.blocks(k)) {
      if (b.kind !== "paper" || b.phase !== "write" || b.skipped || (k === today() && b.end <= n)) continue;
      const q = l[b.paper] || [];
      if (!q.length) continue;
      map[k + b.id] = q[0].s;
      let m = b.rounds * W.S.round;
      while (q.length && m > 0) { const use = Math.min(m, q[0].left); q[0].left -= use; m -= use; if (q[0].left < 10) q.shift(); }
    }
  }
  return W.stepsDealt[d + id] || null;
}
const taskLeft = t => (t.steps || []).length ? Plan.sum(t.steps, x => x.done ? 0 : num(x.m, 10)) || 5 : Math.max(5, num(t.minutes, 30));
function dealt(d, id) {
  const W = world();
  if (!W.dealt) {
    const map = W.dealt = {}, l = tasksOpen().map(t => ({t, left: taskLeft(t)})), n = nowMin();
    let i = 0;
    for (let k = firstDay(), g = 0; i < l.length && g < 60; k = add(k, 1), g++) for (const b of k === today() && started() ? blocksNow() : W.blocks(k)) {
      if (b.kind !== "job" || b.skipped || (k === today() && b.end <= n)) continue;
      const got = map[k + b.id] = [];
      let room = (b.end - (k === today() ? Math.max(b.start, n) : b.start)) * 0.85;
      while (i < l.length && (!got.length || room >= Math.min(15, l[i].left))) {
        const use = Math.min(room, l[i].left);
        got.push(l[i].t); room -= use; l[i].left -= use;
        if (l[i].left > 4) break;                                     // goes on in the next block
        i++;
      }
      if (i >= l.length) break;
    }
  }
  return W.dealt[d + id] || [];
}
const sitting = r => num(r.parts, 1) > 1 ? "part " + Math.min(num(r.partsRead, 0) + 1, r.parts) + " of " + r.parts : "";
const readMeta = r => [what(r.paper), "about\u00a0" + num(r.minutes, 30) + "\u00a0minutes", sitting(r), r.where && r.where.charAt(0).toLowerCase() + r.where.slice(1)].filter(Boolean).map(esc).join(", ");
const dot = t => /[.?!]$/.test(t) ? t : t + ".";
/* dinner: the dish that was chosen for a day, or null */
const dinnerFor = d => Dinners.byId(rec(d).dinner);
const cook = () => S().cook || "your partner";
/* the four ideas of a day. Once they were shown they stay the same */
function ideasFor(d) {
  const l = Dinners.ideas(Store.data.days, d, world().lastDay), ids = l.map(x => x.id);
  if (!ui.preview && ids.join() !== (rec(d).ideas || []).join()) Store.note("days", d, {ideas: ids});
  return l;
}
/* late in the evening dinner is about tomorrow */
const eatDay = () => nowMin() >= 1290 ? add(today(), 1) : today();
const ctx = d => { const W = world(), r = rec(d); return {S: W.S, date: d, place: W.place(d), placeName: r.placeName, cook: cook(), paper: paperOf, step: (id, b) => b && !(d === today() && b.start <= nowMin()) ? stepIn(d, b.id) : stepNow(id), reading: queue()[0] || null, tasks: tasksOpen(), dinner: dinnerFor(d)}; };
const paperNo = id => Math.max(0, papers().findIndex(p => p.id === id)) + 1;
const kindClass = b => b.kind === "paper" || b.paper ? "k-p" + paperNo(b.paper) : ["pause", "free", "land"].includes(b.kind) ? "k-rest" : "k-" + b.kind;
const COLOR = {job: "--k-job", travel: "--k-way", appt: "--k-appt", notes: "--k-appt", language: "--k-lang", dinner: "--k-food", home: "--k-home", care: "--k-care", wind: "--k-care"};
const blockColor = b => b.kind === "paper" || b.paper ? (paperNo(b.paper) === 1 ? "var(--rosebg)" : "var(--tealbg)") : "var(" + (COLOR[b.kind] || "--k-rest") + ")";
const what = id => id === "job" ? "Work" : (paperOf(id) || {}).short || (paperOf(id) || {}).name || id;

/* ══ 3 the head with the timer ══ */
const sky = n => n < 360 || n >= 1260 ? "night" : n < 480 ? "dawn" : n < 960 ? "day" : "dusk";
const TITLES = {calendar: "Calendar", day: "Your day", weeks: "All the weeks", chat: "Chat", papers: "Your two papers", reading: "Reading list", work: "Work list", dinner: "Dinner", shopping: "Shopping list", setup: "Set up", help: "How it works", safe: "Keep it safe", install: "On your phone screen", hello: "Hello"};
/* a new phone: no papers yet, and she didn't say that she starts without them */
const empty = () => !papers().length && !Store.data.settings.begun;
/* the page that is really there: on a new phone the first page says hello. All the others open as always */
const pageNow = () => empty() && ui.page === "now" ? "hello" : ui.page;
function pie(f) {
  f = Math.max(0, Math.min(1, f));
  const cx = 180, cy = 98, r = 82;
  if (f >= 0.999) return "M" + cx + " " + (cy - r) + "A" + r + " " + r + " 0 1 1 " + (cx - 0.01) + " " + (cy - r) + "Z";
  if (f <= 0.001) return "";
  const a = (1 - f) * 2 * Math.PI, x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
  return "M" + cx + " " + cy + "L" + x.toFixed(2) + " " + y.toFixed(2) + "A" + r + " " + r + " 0 " + (f > 0.5 ? 1 : 0) + " 1 " + cx + " " + (cy - r) + "Z";
}
$("ticks").innerHTML = list([...Array(12).keys()], i => { const a = i * Math.PI / 6, q = (r, f) => (f ? 98 - r * Math.cos(a) : 180 + r * Math.sin(a)).toFixed(1); return '<path d="M' + q(84.5) + " " + q(84.5, 1) + "L" + q(i % 3 ? 87.500 : 89.500) + " " + q(i % 3 ? 87.500 : 89.500, 1) + '"/>'; });
/* one book for ten hours of real work */
function piles() {
  const P = papers().slice(0, 2), tint = [["#b02a4c", "#cf4d6d", "#8f1f3c"], ["#12677a", "#2f8a9e", "#0c4d5c"]];
  return list(P, (p, i) => {
    const h = world().logged(p.id) / 60, x0 = i ? 268 : 18, books = [];
    for (let k = 0; k < 10; k++) {
      const w = 66 + ((k * 7 + i * 5) % 11) - 4, x = x0 + ((k * 5 + i * 3) % 7), y = 180 - (k + 1) * 12.6, f = Math.max(0, Math.min(1, h / 10 - k));
      if (f <= 0) { if (k <= Math.floor(h / 10) + 2) books.push('<rect x="' + x + '" y="' + y + '" width="' + w + '" height="11.200" rx="2.500" fill="none" stroke="#fff" stroke-width="1.500" stroke-dasharray="3 3.500" opacity="' + (0.6 - (k - Math.floor(h / 10)) * 0.17).toFixed(2) + '"/>'); continue; }
      books.push('<rect x="' + x + '" y="' + y + '" width="' + (w * f).toFixed(1) + '" height="12" rx="2.500" fill="' + tint[i][k % 3] + '" stroke="#131216" stroke-width="2"/>' + (f === 1 ? '<path d="M' + (x + 8) + " " + y + "v12M" + (x + 14) + " " + y + 'v12" stroke="#f2c14e" stroke-width="2"/>' : ""));
    }
    return '<g class="pile">' + books.join("") + '<text class="hrs" x="' + (x0 + 36) + '" y="' + (196.500) + '">' + span(Math.round(h * 60)) + '</text><text x="' + (x0 + 36) + '" y="209.500">' + esc(p.pile || p.short || p.name) + "</text></g>";
  });
}
let shown = {};
const once = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
function bigTime(left) {
  // hours and minutes above an hour, minutes and seconds below, always with the unit so it can't be taken for a clock time
  const s = Math.max(0, Math.ceil(left * 60)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
  return h ? "<b>" + h + "</b><i>h</i> <b>" + m + "</b><i>min</i>" : m ? "<b>" + m + "</b><i>min</i> <b class=\"sec\">" + r + "</b><i>s</i>" : "<b>" + r + "</b><i>s</i>";
}
function head() {
  const n = nowMin(), d = today(), hero = $("hero"), page = pageNow(), isNow = page === "now";
  once("sky", sky(n), v => { hero.dataset.sky = v; });
  const live = started() && !empty(), c = live ? current() : null, C = ctx(d);
  text($("date"), (ui.preview ? "Preview: " : "") + longDay(d) + ", " + hm(Math.floor(n)));
  $("date").hidden = !isNow && live;
  once("small", !isNow && page !== "hello" && page !== "install", v => hero.classList.toggle("small", v));
  $("mini").hidden = isNow || !live;
  // without a plan he lives his own day, and sleeps in
  const his = live ? null : Words.own(n, S(), Math.max(S().wake, 480));
  if (page === "hello" || page === "install") {
    text($("hTitle"), page === "hello" ? "Hello" : standalone() ? "He lives here now" : TITLES.install);
    text($("hLede"), page === "hello" ? "Bubutchki lives on this phone now. He only needs to know what you have to do." : standalone() ? "You are already in the app." : "Four small steps, then Bubutchki has his own place between your other apps.");
    $("hClock").hidden = true;
    if (his) scene(his.prop, his.face, 1, "Bubutchki the cat in front of his golden timer. Right now " + his.says + "."); else scene("none", "happy", 1, "Bubutchki the cat in front of his golden timer.");
    return;
  }
  if (!isNow) {
    if (live) text($("mini"), hm(Math.floor(n)) + "  " + (c.sub && c.sub.type === "pause" ? "Pause" : Words.title(c.b, C)) + (c.b.kind === "sleep" ? "" : ", " + span(Math.ceil(c.unit.end - n)) + " left"));
    text($("hTitle"), page === "day" ? longDay(ui.date || firstDay()) : TITLES[page] || "");
    text($("hLede"), LEDE[page] || "");
    return;
  }
  if (!live) {
    const first = S().papersStart, k = diff(d, first);
    text($("hTitle"), "Off until " + (k < 7 ? fmt(first, {weekday: "long"}) : shortDay(first)));
    text($("hLede"), "Bubutchki starts on " + longDay(first) + ", at " + hm(S().wake) + ". Until then there is nothing in here for you. Right now " + his.says + ".");
    $("hClock").hidden = true;
    scene(his.prop, his.face, 1, "Bubutchki the cat. Right now " + his.says + ".");
    return;
  }
  const u = c.unit, left = u.end - n, f = left / (u.end - u.start);
  $("hClock").hidden = c.b.kind === "sleep";
  text($("hTitle"), unitTitle(c, C));
  once("left", bigTime(left), v => { $("hLeft").innerHTML = v; });
  text($("hUntil"), "left, until " + hm(u.end));
  once("aria", Math.ceil(left) + "|" + u.end, () => $("hClock").setAttribute("aria-label", span(Math.ceil(left)) + " left, until " + hm(u.end)));
  text($("hLede"), c.b.kind === "sleep" ? "Eight hours. Bubutchki keeps watch until " + hm(n > 720 ? world().rules(add(d, 1)).wake : c.b.end) + "." : nextLine(c, C));
  const [prop, face] = Words.look(c.b, c.sub, n, S());
  scene(prop, face, f, "Bubutchki the cat in front of his golden timer. " + Math.round(f * 100 / 10) * 10 + " percent of the time is left.");
}
function scene(prop, face, f, label) {
  const s = $("scene");
  once("prop", prop, v => { s.dataset.prop = v; }); if (!petting) once("face", face, v => { s.dataset.face = v; });
  once("pie", pie(f), v => $("pie").setAttribute("d", v));
  once("piles", piles(), v => { $("piles").innerHTML = v; });
  const logs = papers().slice(0, 2).map(p => p.name + ": " + span(world().logged(p.id)) + " of real work so far.").join(" ");
  once("scenelabel", label + " " + logs, v => { s.setAttribute("role", "group"); s.setAttribute("aria-label", v); });
}
function unitTitle(c, C) {
  if (c.sub) {
    if (c.sub.type === "pause") return "Pause, then round " + (c.sub.n + 1);
    if (c.b.phase === "handin") return "Hand in both papers";
    return Words.title(c.b, C) + (c.b.rounds > 1 ? ", round " + c.sub.n + " of " + c.b.rounds : "");
  }
  return Words.title(c.b, C);
}
function nextLine(c, C) {
  if (c.sub && c.sub.type === "round" && c.sub.n < c.b.rounds) return "Then: five minutes of pause.";
  if (c.sub && c.sub.type === "pause") return "Then: round " + (c.sub.n + 1) + " of " + c.b.rounds + " at " + hm(c.sub.end) + ".";
  return c.next ? "Then: " + Words.title(c.next, C) + "." : "";
}

/* ══ 4 pages ══ */
const LEDE = {calendar: "Tap a day to see how it is planned.", day: "", weeks: "Every day until the papers are handed in. Tap one to look inside.", chat: "Say what has to go into your plan, or what should change.", shopping: "", papers: "Only hours you wrote down yourself. Breaks never count.", reading: "For whenever you have a moment. The most relevant text is on top.", work: "Everything your job wants from you. Bubutchki deals it out over your work days.", dinner: "Four ideas for every evening. All vegetarian, all done in half an hour.", setup: "Everything he plans with. Change it whenever it doesn't fit you.", help: "", safe: "Everything is only on this phone. With a copy, nothing can get lost."};
const firstDay = () => today() < S().papersStart ? S().papersStart : today();
/* is there a plan for this day? Before he starts only when something is on it */
const lives = d => d >= S().papersStart || rec(d).place !== undefined || world().apptsOn(d).length > 0;
function notices() {
  let h = "";
  if (ui.preview) h += '<div class="card key" data-k="preview"><h2>A walk through ' + esc(longDay(ui.preview.date)) + '</h2><p class="hint">Move the slider and watch what he says at that time. Nothing in here gets saved.</p><div class="slide"><label class="lab" for="when">Time: ' + hm(ui.preview.min) + '</label><input type="range" id="when" min="345" max="1335" step="5" value="' + five(ui.preview.min) + '" data-input="when" aria-valuetext="' + hm(ui.preview.min) + '"></div><div class="acts">' + btn("End the walk", "endpreview", null, "gold") + "</div></div>";
  if (Store.full) h += '<div class="late" data-k="full"><p>This phone has no room to keep your last change.</p>' + btn("Save a copy now", "savecopy", null, "slim") + "</div>";
  if (empty() && !["now", "safe", "install", "help", "setup"].includes(ui.page)) h += '<div class="card key" data-k="empty"><h2>Your things aren\'t in here yet</h2><p>' + (["calendar", "day", "weeks"].includes(ui.page) ? "So the days in here are only an example. With" : "With") + ' the file from the chat he knows your papers and plans your real days.</p><div class="acts tight">' + openFile("Open the file", "slim gold") + btn("How does that work?", "go", "now", "slim") + "</div></div>";
  if (ui.update) h += '<div class="card" data-k="update"><p><b>There is a new version of Bubutchki.</b> It takes a second, and nothing of yours changes.</p><div class="acts tight">' + btn("Show it", "update", null, "slim gold") + "</div></div>";
  return h;
}
const afterList = (c, C, count) => '<ol class="next">' + list(c.blocks.slice(c.i + 1).filter(b => b.end - b.start >= 5).slice(0, count), b => "<li><span class=\"t\">" + hm(b.start) + "</span><span>" + esc(Words.title(b, C)) + "<small>" + span(b.end - b.start) + (b.kind === "paper" ? ", " + b.rounds + (b.rounds === 1 ? " round" : " rounds") : b.kind === "travel" ? b.mode === "public" ? ", public transport" : ", by car" : "") + "</small></span></li>") + "</ol>";

const PAGES = {
  now() {
    if (!started()) {
      const first = S().papersStart, d = fmt(first, {weekday: "long"});
      return notices() + '<div class="wrap"><div class="card key"><h2>Nothing to do yet</h2><p>If you are curious, walk through ' + d + " with him and see what he says at which time.</p><div class=\"acts\">" + btn("Walk through " + d, "preview", first, "gold big") + btn("Open the calendar", "go", "calendar") + "</div></div>" + eatCard(eatDay()) + '<div class="card"><h2>Only if you feel like it</h2><p>Hours you already put into the papers count too. Write them down once, a rough guess is fine.</p><div class="acts">' + btn("Write down earlier hours", "log", "early") + "</div></div></div>";
    }
    const c = current(), C = ctx(today()), eating = c.b.kind === "dinner" || c.blocks.some(b => b.kind === "dinner" && b.end <= c.n) || c.b.kind === "sleep";
    return notices() + '<div class="wide two"><div>' + rightNow(c, C) + '</div><div><div class="card" data-k="after"><h2>After this</h2>' + afterList(c, C, 5) + '<div class="acts">' + btn("The whole day", "today") + "</div></div>" + (whereCard(c) || wayCard(c)) + (eating || ui.preview ? "" : eatCard(today())) + weekLine() + "</div></div>";
  },
  /* a month to tap through. How long the bar of a day is says how much is on it */
  calendar() {
    const first = monthOf(ui.month || firstDay()), next = monthOf(add(first, 40)), rows = [];
    for (let k = monday(first); k < next; k = add(k, 7)) rows.push([0, 1, 2, 3, 4, 5, 6].map(i => add(k, i)));
    const name = fmt(first, {month: "long", year: "numeric"});
    return notices() + '<div class="wrap">' + views("calendar") + '<div class="daynav month-nav"><button type="button" class="btn soft" id="mprev" data-act="month" data-arg="' + monthOf(add(first, -5)) + '" aria-label="The month before">' + icon("left") + '</button><h2 aria-live="polite">' + esc(name) + '</h2><button type="button" class="btn soft" id="mnext" data-act="month" data-arg="' + next + '" aria-label="The month after">' + icon("right") + "</button></div>"
      + '<table class="month"><caption class="sr">' + esc(name) + ". Every day is a link to its plan.</caption><thead><tr>" + list(rows[0], d => '<th scope="col"><abbr title="' + fmt(d, {weekday: "long"}) + '">' + fmt(d, {weekday: "short"}).slice(0, 2) + "</abbr></th>") + "</tr></thead><tbody>" + list(rows, w => "<tr>" + list(w, d => "<td>" + dayCell(d, first) + "</td>") + "</tr>") + "</tbody></table>"
      + '<ul class="legend">' + list([["k-job", "Work"], ...papers().slice(0, 2).map((p, i) => ["k-p" + (i + 1), p.short || p.name]), ["k-appt", "Appointment"]], ([c, x]) => '<li><i class="' + c + '"></i>' + esc(x) + "</li>") + '</ul><p class="hint">The longer the bar, the more is on that day.</p><div class="acts" style="margin:0 0 20px">' + btn(icon("plus") + "Add something", "addto", "", "gold") + (first === monthOf(today()) ? "" : btn("Back to this month", "month", monthOf(today()))) + "</div>" + coming() + "</div>";
  },
  day() {
    const d = ui.date || firstDay(), W = world(), C = ctx(d), isToday = d === today() && started(), blocks = isToday ? blocksNow() : W.blocks(d), n = nowMin(), r = rec(d);
    LEDE.day = "";
    const ways = W.ways(d), ride = to => blocks.find(b => b.kind === "travel" && b.to === to && !b.appt), back = ride("home"), there = ride("base"), CAR = [["car", "Car"], ["public", "Public transport"]];
    const place = W.place(d), hol = W.holiday(d), over = d < today(), alive = lives(d);
    let h = notices() + '<div class="wrap"><div class="acts tight back"><a class="btn slim soft" href="#calendar" data-act="month" data-arg="' + monthOf(d) + '">' + icon("left") + esc(fmt(d, {month: "long"})) + "</a></div>" + weekDays(d)
      + '<div class="daynav"><button type="button" class="btn soft" id="prev" data-act="day" data-arg="' + add(d, -1) + '" aria-label="The day before">' + icon("left") + "</button><h2>" + esc(nearDay(d) === longDay(d) ? fmt(d, {weekday: "long"}) : nearDay(d)) + "<small>" + esc(alive ? inShort(d) : "nothing planned yet") + (hol ? "<br>" + esc(hol) + ", shops are closed" : "") + '</small></h2><button type="button" class="btn soft" id="nxt" data-act="day" data-arg="' + add(d, 1) + '" aria-label="The day after">' + icon("right") + "</button></div>";
    const mile = milestone(d);
    if (mile) h += '<p class="late">' + esc(mile) + "</p>";
    if (!alive) return h + '<div class="card"><p>Bubutchki starts on ' + esc(longDay(S().papersStart)) + ". Until then he only plans a day when you put something on it.</p>" + (over ? "" : '<div class="acts">' + btn(icon("plus") + "Add something", "addto", d, "gold") + "</div>") + "</div></div>";
    if (place !== "off" || blocks.some(b => b.kind === "appt")) h += strip(blocks);
    if (!over) h += '<div class="acts tight" style="margin:12px 0 4px">' + btn(icon("plus") + "Add something", "addto", d, "gold slim") + (isToday && !ui.preview ? btn("Plan the rest again", "again", null, "soft slim") : "") + '</div><details id="fine" class="fine"' + (ui.fine === d ? " open" : "") + '><summary class="link">Change this day</summary><div class="card">' + chips("place", d === today() ? "Where are you today?" : "Where are you on this day?", [["office", "At work"], ["home", "At home"], ["else", "Somewhere else"], ["off", "Day off"]], place, "place")
      + (place === "else" ? '<div class="pair">' + field("placeName", "Where is that?", input("placeName", "text", r.placeName || "", 'data-change="placeName" placeholder="the library"')) + field("travel", "Minutes to get there", input("travel", "number", num(r.travel, W.S.commute), 'min="0" max="240" step="5" inputmode="numeric" data-change="travel"')) + "</div>" : "")
      + (place === "off" ? "" : '<div class="duo">' + (place === "office" || place === "else" ? chips("modeThere", "The way there", CAR, r.modeThere || (there || ways.workBy(W.rules(d).outBy)).mode, "mode") + chips("modeBack", "The way home", ways.pick === null ? CAR : [["public", "Public transport"], ["car", "Picked up at " + hm(ways.pick)]], r.modeBack || (back || ways.homeBy(720)).mode, "mode") : "")
        + stepper("Work, without breaks", "work", span(isToday && cur ? cur.job : W.jobFor(d)), -30, 30) + stepper("Papers, real hours", "sets", span(Plan.sum(blocks, b => b.kind === "paper" ? b.rounds * W.S.round : 0)), -1, 1) + "</div>")
      + '<div class="pair" style="margin-top:14px">' + list([["wake", "Up at", W.rules(d).wake], ["out", "Out of the door by", W.rules(d).outBy], ...(back && ["office", "else"].includes(place) ? [back.pickup ? ["pickup", "Picked up at", ways.pick] : ["leave", place === "office" ? "Leave work at" : "Leave there at", back.start]] : []), ["dinnerAt", "Dinner around", W.rules(d).dinner], ["sleep", "Asleep at", W.rules(d).sleep]].filter(x => place !== "off" || x[0] !== "out"), ([k, l, v]) => field("dt-" + k, l, input("dt-" + k, "time", hhmm(v), 'data-change="daytime" data-key="' + k + '"'))) + "</div>"
      + toggle("Make this day lighter", "light", r.light) + (["work", "sets", "wake", "out", "dinnerAt", "sleep", "commute", "pickup", "leave"].some(k => num(r[k], null) !== null) || (r.without || []).length || r.only || r.own || r.modeThere || r.modeBack ? '<button type="button" class="link" data-act="auto">Let Bubutchki decide again</button>' : "") + "</div></details>";
    const gone = isToday ? blocks.filter(b => b.end <= n && b.kind !== "sleep") : [];
    if (gone.length > 1) h += '<details id="gone-' + d + '"><summary class="link">Earlier, ' + hm(gone[0].start) + " to " + hm(gone[gone.length - 1].end) + "</summary>" + dayList(gone, C, isToday, n, d) + "</details>";
    h += dayList(blocks.filter(b => !(gone.length > 1 && gone.includes(b))), C, isToday, n, d);
    return h + '<h2 class="sec">What the day adds up to</h2>' + legend(blocks) + "</div>";
  },
  weeks() {
    const W = world(), from = monday(firstDay()), last = W.lastDay, done = [];
    let h = notices() + '<div class="wrap">' + views("weeks") + '<div class="acts tight" style="margin:0 0 14px">' + btn(icon("plus") + "Add something", "addto", "", "gold") + "</div>" + legend(null);
    for (let m = from; m <= last; m = add(m, 7)) h += week(m);
    for (let m = monday(S().papersStart); m < from; m = add(m, 7)) done.push(week(m));
    if (done.length) h += '<details id="gone"><summary class="link">Weeks that are over</summary>' + done.join("") + "</details>";
    return h + "</div>";
  },
  /* the talk with him, see part 7 */
  chat() {
    const open = ui.ask || (ui.talk.length && (ui.talk[ui.talk.length - 1].opts || []).length);
    return notices() + '<div class="wrap chat"><div class="talk" id="talk" role="log" aria-label="Your chat with Bubutchki">' + (ui.talk.length ? talkList() : '<div class="say cat1" data-k="hi"><p>Hello. Write or say what has to go into your plan, in your own words. I put it on the right day and move the rest.</p><p>If something is missing, I ask.</p></div>') + "</div>"
      + (open ? "" : '<div class="quick" role="group" aria-label="' + (ui.talk.length ? "Quick answers" : "For example") + '">' + list(ui.talk.length ? shortcuts() : examples(), x => btn(esc(x), "say", x, "slim")) + "</div>")
      + (ui.talk.length ? '<div class="acts tight clear"><button type="button" class="link" data-act="cleartalk">Clear this chat</button></div>' : "")
      + '</div><form class="composer" data-form="tell" id="tellform"><div class="composer-in"><label class="sr" for="told">Write to Bubutchki</label><textarea id="told" rows="1" enterkeyhint="send" autocomplete="off" placeholder="' + esc(HINT[(ui.ask || {}).want] || "Thursday at 10, dentist") + '"></textarea><button type="submit" class="sendbtn" aria-label="Send">' + icon("send") + "</button></div></form>";
  },
  papers() {
    const W = world(), P = papers(), nowM = today() >= S().papersStart ? nowMin() : 0;
    if (!P.length) return notices() + '<div class="wrap"><div class="card"><h2>No papers yet</h2><p>Add them under Set up, with the day they have to be handed in.</p><div class="acts">' + btn("Set up", "go", "setup") + "</div></div></div>";
    const goal = Plan.sum(P, p => num(p.goal, 100) * 60), got = Plan.sum(P, p => W.logged(p.id)), carved = Plan.sum(P, p => W.carved(p.id, nowM)), all = got + carved, gap = goal - all;
    let h = notices() + '<div class="wide"><div class="two">';
    h += list(P, (p, i) => { const l = W.logged(p.id), g = num(p.goal, 100) * 60, s = stepNow(p.id), n = steps(p.id), m = W.miles[p.id];
      return '<section class="paper p' + (i + 1) + '" data-k="paper-' + esc(p.id) + '"><h2>' + esc(p.name) + '</h2><p class="big"><b>' + span(l) + "</b> of " + num(p.goal, 100) + ' hours</p><div class="books" aria-hidden="true">' + list([...Array(10).keys()], k => '<i style="--w:' + Math.max(0, Math.min(100, (l / g * 10 - k) * 100)).toFixed(0) + '%"></i>') + "</div>"
        + (m ? "<p>Still planned until the hand-in: <b>" + span(W.carved(p.id, nowM)) + "</b>. Due on " + esc(fmt(p.handIn, {weekday: "long"}) + ", " + shortDay(p.handIn)) + ".</p>" : "")
        + (s ? '<h3>Next step</h3><p><b>' + esc(s.title) + "</b>" + (s.detail ? '<br><span class="hint">' + esc(s.detail) + "</span>" : "") + "</p>" : n.length ? "<p><b>Every step is ticked.</b></p>" : "")
        + '<div class="acts">' + btn("Write down hours", "log", p.id, "gold") + (s ? btn("Step finished", "stepdone", s.id) : "") + "</div>"
        + (safeLink(p.doc) ? '<p style="margin:12px 0 0"><a href="' + esc(safeLink(p.doc)) + '" target="_blank" rel="noopener">Open the outline</a></p>' : "")
        + '<details id="steps-' + esc(p.id) + '"><summary class="link">All steps, ' + n.filter(x => x.done).length + " of " + n.length + " done</summary>" + list(n, x => '<label class="tick" data-k="st-' + esc(x.id) + '"><input type="checkbox" data-change="step" value="' + esc(x.id) + '"' + (x.done ? " checked" : "") + "><span>" + esc(x.title) + ' <small class="hint">about ' + span(num(x.hours, 1) * 60) + "</small></span></label>") + '<div class="acts">' + btn("Change the steps", "steps", p.id) + "</div></details></section>"; });
    h += "</div>";
    h += '<div class="two"><section class="card" data-k="fit"><h2>Does it fit?</h2><p>' + (gap > 60
      ? "You wrote down " + span(got) + ". Until the hand-in the calendar has room for another <b>" + span(carved) + "</b> of real work. Together that is " + span(all) + " of the " + span(goal) + " you want."
      : "Yes. With what you wrote down and what is planned you get to " + span(Math.min(all, goal)) + (W.S.papersStart <= today() && all > goal ? ", so the days are already getting lighter." : ".")) + "</p>"
      + stepper("Papers on a day without work", "setsFree", span(W.S.setsFree * 60), -1, 1) + stepper("Papers on a day with work", "setsWork", span(W.S.setsWork * 60), -1, 1)
      + toggle("Papers after dinner are allowed", "evenings", W.S.evenings) + '<p class="hint" style="margin-top:10px">Every hour you write down makes the days that are left lighter, once it is more than planned.</p></section>';
    h += '<section class="card" data-k="way"><h2>The way to the hand-in</h2>' + wayList() + "</section></div>";
    h += '<section data-k="logs"><h2 class="sec">What you wrote down</h2>' + logList() + "</section>";
    h += '<section data-k="lit"><h2 class="sec">Literature</h2><div class="card"><p>' + literature() + '</p><div class="acts">' + btn("Open the reading list", "go", "reading") + "</div></div></section>";
    return h + "</div>";
  },
  reading() {
    const q = queue().filter(r => !ui.minutes || num(r.minutes, 30) <= ui.minutes), all = Store.list("reading"), top = q[0];
    let h = notices() + '<div class="wrap">' + chips("mins", "How much time do you have?", [[0, "Doesn't matter"], [15, "15 min"], [30, "30 min"], [45, "45 min"]], ui.minutes, "mins");
    if (top) h += '<section class="card key" data-k="top"><p class="hint">' + readMeta(top) + "</p><h2>" + esc(top.author) + " (" + esc(top.year) + ")</h2><p>" + esc(top.title) + "</p>" + (top.what ? "<p><b>" + esc(dot(top.what)) + "</b></p>" : "") + (top.why ? '<p class="hint">' + esc(top.why) + "</p>" : "") + readActs(top) + "</section>";
    else h += '<div class="card"><h2>' + (queue().length ? "Nothing that short" : "Everything is read") + "</h2><p>" + (queue().length ? "Choose a longer time, or just look out of the window." : "Add something new below, or leave it like this.") + "</p></div>";
    h += '<div class="acts" style="margin:0 0 6px">' + btn(icon("plus") + "Add literature", "addread", null, "gold") + "</div>";
    const readItem = r => '<li class="item" data-k="r-' + esc(r.id) + '"><h3>' + esc(r.author) + " (" + esc(r.year) + ")</h3><p>" + esc(r.title) + '</p><p class="hint">' + readMeta(r) + "</p>" + '<details id="d-' + esc(r.id) + '"><summary class="link">Move or open</summary>' + (r.what ? "<p><b>" + esc(dot(r.what)) + "</b></p>" : "") + (r.why ? "<p>" + esc(r.why) + "</p>" : "") + '<div class="moves">' + btn("Read this next", "readtop", r.id, "slim") + btn("Up", "readup", r.id, "slim") + btn("Down", "readdown", r.id, "slim") + (safeLink(r.link) ? '<a class="btn slim" href="' + esc(safeLink(r.link)) + '" target="_blank" rel="noopener">' + icon("out") + "Open</a>" : "") + btn(readDone(r), "readdone", r.id, "slim") + btn("Change", "addread", r.id, "slim") + "</div></details></li>";
    if (q.length > 1) h += '<h2 class="sec">After that</h2><ol class="items">' + list(q.slice(1, 4), readItem) + "</ol>";
    if (q.length > 4) h += '<details id="later"><summary class="link">Later, ' + (q.length - 4) + ' more texts</summary><p class="hint">Nobody has to read all of this. The list is in order, and whatever you get to is enough.</p><ol class="items">' + list(q.slice(4), readItem) + "</ol></details>";
    const done = all.filter(r => r.state === "read").sort((a, b) => String(b.readOn || "").localeCompare(String(a.readOn || "")));
    if (done.length) h += '<details id="readdone"><summary class="link">Read, ' + done.length + '</summary><ul class="items">' + list(done, r => '<li class="item" data-k="rd-' + esc(r.id) + '"><h3>' + esc(r.author) + " (" + esc(r.year) + ")</h3>" + (r.note ? "<p>" + esc(r.note) + "</p>" : "") + '<div class="moves">' + btn("Notes", "readnote", r.id, "slim") + btn("Back on the list", "readopen", r.id, "slim") + "</div></li>") + "</ul></details>";
    h += '<h2 class="sec">All the literature of your papers</h2><p class="hint">' + literature() + "</p>" + list(papers(), p => { const l = all.filter(r => r.paper === p.id).sort((a, b) => String(a.author).localeCompare(String(b.author), "de")); return '<details id="all-' + esc(p.id) + '"><summary class="link">' + esc(p.name) + ", " + l.length + ' texts</summary><ul class="items">' + list(l, r => '<li class="item" data-k="al-' + esc(r.id) + '"><p>' + (r.cite ? esc(r.cite) : "<b>" + esc(r.author) + " (" + esc(r.year) + ")</b> " + esc(r.title || "")) + '</p><label class="tick"><input type="checkbox" data-change="used" value="' + esc(r.id) + '"' + (r.used ? " checked" : "") + '><span style="text-decoration:none;color:inherit">Used in the paper</span></label></li>') + "</ul>" + (p.more ? '<p class="hint">' + esc(p.more) + "</p>" : "") + "</details>"; });
    return h + "</div>";
  },
  work() {
    const open = tasksOpen(), done = Store.list("tasks").filter(t => t.area !== "home" && t.done).sort((a, b) => num(b.done, 0) - num(a.done, 0)), home = Store.list("tasks").filter(t => t.area === "home" && !t.done), W = world(), wk = W.week(today());
    let h = notices() + '<div class="wrap"><p><b>This week:</b> ' + span(wk.done) + " of " + span(wk.target) + " written down.</p><div class=\"acts\" style=\"margin:0 0 18px\">" + btn(icon("plus") + "Add a task", "task", null, "gold") + btn("Write down work hours", "log", "job") + "</div>";
    h += open.length ? '<h2 class="sr">Your tasks, the next one first</h2><ol class="items">' + list(open, (t, i) => taskItem(t, i)) + "</ol>" : '<div class="card"><h2>The list is empty</h2><p>What is waiting for you at work? Write it down in your own words, one thing after the other. Bubutchki sorts it, starts with something small and helps you cut the big ones into pieces.</p></div>';
    if (home.length) h += '<h2 class="sec">Around the house</h2><ul class="items">' + list(home, t => '<li class="item" data-k="h-' + esc(t.id) + '"><h3>' + esc(t.title) + "</h3><p class=\"hint\">" + (t.every && t.every.length ? "every " + t.every.map(d => fmt(add("2027-01-03", d), {weekday: "long"})).join(" and ") : t.date ? esc(longDay(t.date)) : "") + ", " + num(t.minutes, 30) + " min</p><div class=\"moves\">" + (t.every && t.every.length ? "" : btn("Done", "taskdone", t.id, "slim gold")) + btn("Change", "task", t.id, "slim") + "</div></li>") + "</ul>";
    if (done.length) h += '<details id="tdone"><summary class="link">Done, ' + done.length + '</summary><ul class="items">' + list(done.slice(0, 40), t => '<li class="item done" data-k="t-' + esc(t.id) + '"><h3>' + esc(t.title) + '</h3><div class="moves">' + btn("Not done yet", "taskopen", t.id, "slim") + "</div></li>") + "</ul></details>";
    return h + "</div>";
  },
  dinner() {
    const d = ui.eat || eatDay(), x = dinnerFor(d), name = nearDay(d) === "Today" ? "Tonight" : nearDay(d), W = world(), had = Dinners.gone(Store.data.days, d, W.lastDay), left = Dinners.pool(Store.data.days, d, W.lastDay);
    let h = notices() + '<div class="wrap"><div class="daynav"><button type="button" class="btn soft" id="eprev" data-act="eatday" data-arg="' + add(d, -1) + '" aria-label="The day before"' + (d <= today() ? " disabled" : "") + ">" + icon("left") + '</button><h2 id="eathead" tabindex="-1">' + esc(name) + "<small>" + (x ? "chosen" : "not chosen yet") + '</small></h2><button type="button" class="btn soft" id="enxt" data-act="eatday" data-arg="' + add(d, 1) + '" aria-label="The day after">' + icon("right") + "</button></div>";
    if (x && x.none) h += '<section class="card key" data-k="chosen"><h2>' + esc(x.n) + "</h2><p>Nobody has to cook. No dish leaves the list for it.</p><div class=\"acts\">" + btn("Cook something after all", "uneat", d) + "</div></section>";
    else if (x) h += dishCard(d, x) + '<div class="acts tight">' + btn("Something else instead", "uneat", d, "slim") + (d === today() ? btn("Choose for tomorrow too", "eatday", add(d, 1), "slim") : "") + "</div>";
    else {
      h += (d === W.lastDay && papers().length ? '<div class="late" data-k="party"><p>Both papers are in tonight. Order whatever you like best.</p>' + btn("Order in", "eat", d + ":order-in", "slim") + "</div>" : "")
        + '<ul class="items ideas">' + list(ideasFor(d), y => dish(d, y, "i")) + '</ul><div class="acts tight">' + btn("None of these", "passed", d, "slim") + '</div><fieldset class="nocook"><legend>Or nobody cooks</legend><div class="moves">' + list(Dinners.NONE, y => btn(esc(y.n), "eat", d + ":" + y.id, "slim")) + "</div></fieldset>";
      h += '<details id="alldishes"><summary class="link">The whole list, ' + left.length + " dinners</summary>" + list(Object.keys(Dinners.KINDS), k => { const l = left.filter(y => y.k === k); return l.length ? "<h3>" + esc(Dinners.KINDS[k]) + '</h3><ul class="items">' + list(l, y => dish(d, y, "a")) + "</ul>" : ""; }) + "</details>";
    }
    if (had.size) h += '<details id="haddishes"><summary class="link">Already chosen, ' + had.size + '</summary><p class="hint">These are off the list ' + (d <= W.lastDay && papers().length ? "until " + esc(shortDay(W.lastDay)) : "for a while") + '.</p><ul class="items">' + list([...had].sort((a, b) => b[1].localeCompare(a[1])), ([id, k]) => '<li class="item" data-k="had-' + id + '"><h3>' + esc(Dinners.byId(id).n) + '</h3><p class="hint">' + esc(nearDay(k)) + '</p><div class="moves">' + btn("Put it back on the list", "eatagain", k, "slim") + "</div></li>") + "</ul></details>";
    return h + '<div class="acts" style="margin-top:20px">' + btn(icon("cart") + "Shopping list", "go", "shopping") + "</div></div>";
  },
  shopping() {
    const l = cooking(), own = Store.list("shop").sort((a, b) => num(a.at, 0) - num(b.at, 0));
    let h = notices() + '<div class="wrap">';
    if (l.length) h += '<p class="hint">For ' + l.map(([d, x]) => esc(evening(d)) + ": " + esc(x.n)).join("<br>For ") + "</p>" + list(Dinners.shopping(l), s => '<section class="card" data-k="s-' + s.k + '"><h2>' + esc(s.t) + "</h2>" + list(s.items, i => box("got", i.t, i.from.map(([d, raw]) => d + "|" + raw).join("||"), i.from.every(([d, raw]) => (rec(d).got || []).includes(raw)))) + "</section>")
      + '<section class="card" data-k="s-home"><h2>Probably at home</h2><p>' + esc([...new Set(l.flatMap(([, x]) => x.home))].sort().join(", ")) + ", salt, pepper.</p></section>";
    else h += '<div class="card key" data-k="none"><h2>Nothing chosen yet</h2><p>Choose a dinner, then everything for it is in here.</p><div class="acts">' + btn("Choose a dinner", "go", "dinner", "gold") + "</div></div>";
    h += '<section class="card" data-k="s-own"><h2>Something else</h2>' + list(own, o => box("own", o.t, o.id, o.done)) + '<form data-form="shop" class="inline">' + field("sh-new", "What else do you need?", input("sh-new", "text", "", 'maxlength="120" enterkeyhint="done" autocomplete="off"')) + '<button class="btn soft">Add it</button></form>' + (own.some(o => o.done) ? '<button type="button" class="link" data-act="shopclear">Take out what is ticked</button>' : "") + "</section>";
    if (l.length || own.length) h += '<div class="acts">' + btn(icon("send") + "Send it to " + esc(cook()), "sendshop", null, "gold big") + "</div>";
    return h + "</div>";
  },
  setup() {
    const s = S(), t = (id, label, key, hint) => field(id, label, input(id, "time", hhmm(s[key]), 'data-change="time" data-key="' + key + '"'), hint), m = (id, label, key, max, hint, div) => field(id, label, input(id, "number", s[key] / (div || 1), 'min="0" max="' + max + '" step="' + (div ? 0.5 : 5) + '" inputmode="decimal" data-change="number" data-key="' + key + '" data-div="' + (div || 1) + '"'), hint);
    let h = notices() + '<div class="wrap"><section class="card"><h2>Your day</h2><div class="pair">' + t("s-wake", "Up at", "wake") + t("s-out", "Out of the door by", "outBy") + t("s-dinner", "Dinner around", "dinner") + t("s-sleep", "Asleep at", "sleep") + "</div>" + field("s-cook", "Who cooks dinner?", input("s-cook", "text", s.cook || "", 'data-change="textset" data-key="cook"')) + '<div class="pair">' + m("s-lang", "Language, minutes", "language", 120) + m("s-din", "Dinner, minutes", "dinnerLen", 120) + "</div></section>";
    h += '<section class="card"><h2>Work</h2><fieldset><legend>Days you usually work</legend><div class="chips">' + list([1, 2, 3, 4, 5, 6, 0], d => '<label><input type="checkbox" id="wd-' + d + '" value="' + d + '" data-change="workday"' + (s.workDays.includes(d) ? " checked" : "") + ">" + fmt(add("2027-01-03", d), {weekday: "long"}) + "</label>") + '</div></fieldset><div class="pair">' + m("s-week", "Hours a week, without breaks", "workWeek", 60, "", 60) + m("s-stretch", "Hours in one go at most", "workStretch", 10, "", 60) + "</div>" + '<div class="pair">' + m("s-way", "Minutes to work by car", "commute", 240) + field("s-bus", "Minutes by public transport", input("s-bus", "number", num(s.commutePublic, s.commute), 'min="0" max="240" step="5" inputmode="numeric" data-change="number" data-key="commutePublic" data-div="1"')) + "</div>" + chips("s-mode", "Usually you get there by", [["car", "Car"], ["public", "Public transport"]], s.commuteMode, "commuteMode") + field("s-pick", "Somebody picks you up from work at", input("s-pick", "time", num(s.pickup, null) === null ? "" : hhmm(s.pickup), 'data-change="pickup"'), "Before that time he plans public transport. Leave it empty when nobody picks you up.") + (num(s.pickup, null) === null ? "" : '<fieldset><legend>Days you always wait for that</legend><div class="chips">' + list([1, 2, 3, 4, 5, 6, 0].filter(d => s.workDays.includes(d) || (s.waitDays || []).includes(d)), d => '<label><input type="checkbox" id="wt-' + d + '" value="' + d + '" data-change="waitday"' + ((s.waitDays || []).includes(d) ? " checked" : "") + ">" + fmt(add("2027-01-03", d), {weekday: "long"}) + "</label>") + '</div><p class="hint">On the other days he plans the early way home. You can also choose it for one day.</p></fieldset>') + toggle("The way to a work appointment counts as work", "setting", s.travelCounts, "travelCounts") + "</section>";
    h += '<section class="card"><h2>Papers</h2>' + list(papers(), p => '<div class="pair" data-k="sp-' + esc(p.id) + '">' + field("pn-" + p.id, "Name", input("pn-" + p.id, "text", p.name, 'data-change="paper" data-id="' + esc(p.id) + '" data-key="name"')) + field("ph-" + p.id, "Hand-in", input("ph-" + p.id, "date", p.handIn, 'data-change="paper" data-id="' + esc(p.id) + '" data-key="handIn"')) + field("pg-" + p.id, "Hours it needs", input("pg-" + p.id, "number", num(p.goal, 100), 'min="1" max="999" data-change="paper" data-id="' + esc(p.id) + '" data-key="goal"')) + "</div>") + '<div class="pair">' + field("s-stop", "Finished how many days before the hand-in?", input("s-stop", "number", s.stopBefore, 'min="0" max="21" data-change="number" data-key="stopBefore" data-div="1"')) + field("s-start", "Start on", input("s-start", "date", s.papersStart, 'data-change="textset" data-key="papersStart"')) + "</div>" + (papers().length < 2 ? '<div class="acts">' + btn("Add a paper", "newpaper") + "</div>" : "") + "</section>";
    return h + "</div>";
  },
  help() {
    const s = S();
    return notices() + '<div class="wrap">' + list([
      ["He tells you what comes next", ["On Home you see one thing at a time: what it is, how long it still takes and what comes after it. The golden disc behind Bubutchki gets smaller with the time that is left.", "A sound tells you when the next thing begins and when only five minutes are left. That only works while he is open on the screen. A phone that is locked stays quiet."]],
      ["The chat", ["The cat button at the bottom opens the chat. Say it in your own words: Thursday at 10, dentist. He puts it on that day and moves the rest. If something is missing, he asks: which day, what time, how long, how far.", "You can change things there too. Move the dentist to Friday. It takes two hours. I'm at home tomorrow. Get up at 7 on Saturday. No papers today. Cancel it.", "Say what is going on: I'm done. I need a break. Ten more minutes. I'm finished with work. It's 15:20, plan again.", "You can ask as well: What's on Friday? How does next week look? When do I have to leave? Something with eggs tonight. What do we need to buy?", "He understands English and German, and you can speak with the microphone on the keyboard. It isn't Claude. It is built into the app, works without internet, and nothing you write leaves this phone."]],
      ["The calendar", ["Every day has a bar. The longer it is, the more is on that day. Tap a day, and you see how it is planned, from getting up to going to sleep.", "On the page of a day you can add something, or change where you are, how much you work and when you get up."]],
      ["When the day goes differently", ["Ten more minutes moves the next things and makes the next break shorter. Appointments stay where they are.", "Plan again from now is for bigger changes. Everything before that is over, and he asks where you are and plans the rest. In the chat you can write: it's 15:20, plan again.", "Something came up puts an appointment into the day right now."]],
      ["The way home", ["Tell him in the chat when you get picked up from work: I get picked up at 18:00. Before that it's public transport, 50 minutes. From then on he knows both ways.", "He plans the early way home, with something to read. When you'd rather wait for the car, tap it on Home, or say: picked up on Thursday. Then work and papers happen at work until the car comes. If it is the same every week, say: on Mondays I wait for the car.", "Leaving at another time works too: I leave work at 15:00."]],
      ["The stopwatch", ["Every appointment has one button that changes with you: I'm leaving now, it's starting, it's over, I'm back. If it takes longer than planned, the rest of the day moves while the clock is still running.", "Time you spend on work appointments counts towards your " + span(s.workWeek) + " a week, so your other days get shorter."]],
      ["Hours", ["He plans, you write down. After each paper block he asks how much you really worked. Nothing is counted by itself, and breaks never count, not for the papers and not for work.", "One book on the pile is ten hours."]],
      ["Reading", ["The reading list has its own page and waits until you have a moment. In the car he leaves you alone. On public transport the next text shows up.", "New literature can go to the top or to the end, and every text can move up or down."]],
      ["Dinner", ["Every evening has four ideas: always one big salad, always something quick. Tap the one you want. Then it's off the list until the papers are handed in, so you never get the same again.", "One button sends it to the person who cooks. They get a link with the recipe and a shopping list to tick off, and don't need the app for it. The same thing also exists as a PDF.", "Ordering in, eating out and leftovers never use up a dish."]],
      ["Where your things are", ["Only on this phone, inside this app. There is no account, and nobody else can see them, not even Claude.", "That also means: if you delete the app from your screen, everything in it is gone. Under Keep it safe you can save a copy, and bring it back later or on another phone.", "When Claude makes something for him in a chat, it comes in there too, as a file or pasted."]],
      ["With a screen reader", ["Every page starts at its title, and every part has a heading. The seconds are not read out. When the next thing begins, you hear what it is."]]
    ], ([h, t], i) => '<details class="card" id="help-' + i + '"><summary><h2 style="display:inline;font-size:1.15em">' + esc(h) + '</h2></summary><div style="margin-top:12px">' + list(t, x => "<p>" + esc(x) + "</p>") + "</div></details>") + '<p class="hint">Version ' + VERSION + "</p></div>";
  },
  /* a new phone */
  hello() {
    return notices() + '<div class="wrap"><section class="card key" data-k="bring"><h2>Bring your things in</h2><p>Your papers, steps, texts and appointments are in a file that Claude sent you in the chat. Only you have it.</p><ol class="todo">' + list([["Open the chat with Claude on this phone", "Tap the file there."], ["Save it", "Tap the share sign, then <em>Save to Files</em>."], ["Come back here and open it", "It is under Recents."]], ([h, t], i) => '<li><span class="n">' + (i + 1) + "</span><span><b>" + h + "</b>" + t + "</span></li>") + '</ol><div class="acts">' + openFile("Open the file", "gold big") + '</div><div class="acts tight">' + btn("Paste it instead", "paste", null, "slim") + btn("Start with nothing", "empty", null, "slim") + "</div></section>" + eatCard(eatDay()) + "</div>";
  },
  safe() {
    const D = Store.data, n = o => Object.keys(o).length, last = load(UI + "-copied", 0), many = (k, one, more) => k + " " + (k === 1 ? one : more);
    const l = [many(n(D.papers), "paper", "papers"), many(n(D.steps), "step", "steps"), many(n(D.reading), "text", "texts"), many(n(D.appts), "appointment", "appointments"), many(n(D.tasks), "task", "tasks"), span(Plan.sum(Store.list("log"), x => num(x.minutes, 0))) + " written down"];
    return notices() + '<div class="wrap"><section class="card key" data-k="out"><h2>Save a copy</h2><p>Everything in one file: ' + esc(l.join(", ")) + ".</p><p>" + (last ? "The last copy is from " + esc(nearDay(Plan.key(new Date(last))).toLowerCase().replace(/^(?!today|yester|tomor)./, x => x.toUpperCase())) + "." : "There is no copy yet.") + ' If this app or your phone ever gets lost, the file brings everything back.</p><div class="acts">' + btn("Save a copy", "savecopy", null, "gold big") + '</div><p class="hint" style="margin-top:12px">' + (isIOS ? "Choose Save to Files. You can also send it to yourself." : "Keep it somewhere you will find it.") + '</p></section><section class="card" data-k="in"><h2>Bring something in</h2><p>A copy you saved, or something Claude made for him.</p><div class="acts">' + openFile("Open a file", "soft") + btn("Paste it", "paste") + "</div></section></div>";
  },
  install() {
    const step = (ic, h, t) => '<li><span class="n">' + ic + "</span><span><b>" + h + "</b>" + t + "</span></li>";
    if (standalone()) return '<div class="wrap"><div class="card key"><p>Nothing to do here.</p><div class="acts">' + btn("Go to today", "go", "now", "gold") + "</div></div></div>";
    const ios = '<section class="card' + (isAndroid ? "" : " key") + '" data-k="ios"><h2>On an iPhone</h2><ol class="todo big">' + step(icon("dots"), "Tap the three dots", "At the bottom of Safari, right beside the address.") + step(icon("share"), "Tap Share", "On an older iPhone this sign is already at the bottom.") + step(icon("add"), "Tap Add to Home Screen", "Scroll down a little to find it.") + step("Add", "Tap Add", "Leave <em>Open as Web App</em> switched on.") + '</ol><p class="hint" style="margin-top:16px">This has to be Safari. If you see a compass sign at the bottom, tap it first.</p></section>';
    const and = '<section class="card' + (isAndroid ? " key" : "") + '" data-k="and"><h2>On Android</h2>' + (installPrompt ? "<p>Tap the button and confirm.</p>" + btn("Put him on my screen", "doinstall", null, "gold big") : '<ol class="todo big">' + step(icon("dots"), "Tap the three dots", "At the top right of Chrome.") + step(icon("add"), "Tap Add to Home screen", "Then confirm.") + "</ol>") + "</section>";
    const phone = isIOS || isAndroid;
    return '<div class="wrap">' + (phone ? "" : '<section class="card key" data-k="qr"><h2>Scan this with your phone</h2><p>Open the camera on your phone and hold it over the code. Then follow the steps there.</p><img class="qr" src="icons/qr.svg" width="240" height="240" alt="QR code with the address of this page"></section>') + (isAndroid ? and + ios : ios + and)
      + '<p class="hint">After that, open him from your home screen and not from the browser. The two don\'t share what they know.</p><div class="acts tight">' + btn(phone ? "I only want to use him in the browser" : "Use him in this browser", "stay", null, "slim") + "</div></div>";
  }
};
const openFile = (label, cls) => '<label class="btn ' + cls + ' filebtn">' + label + '<input type="file" id="thefile" accept=".json,.txt,application/json,text/plain" data-change="file"></label>';

/* ── parts of the pages ── */
/* real minutes for a paper in a block, without the pauses */
const paperMin = b => b.paper && !b.skipped ? (b.rounds || 0) * S().round : 0;
const big = s => s.charAt(0).toUpperCase() + s.slice(1);
const evening = d => d === today() ? "tonight" : d === add(today(), 1) ? "tomorrow" : "on " + longDay(d);
const box = (act, label, value, on) => '<label class="tick" data-k="' + esc(act + value) + '"><input type="checkbox" data-change="' + act + '" value="' + esc(value) + '"' + (on ? " checked" : "") + "><span>" + esc(label) + "</span></label>";

/* ── the calendar ── */
const monthOf = d => d.slice(0, 8) + "01";
const views = on => '<nav class="seg" aria-label="How to look at it">' + list([["calendar", "Month"], ["weeks", "Weeks"]], ([p, x]) => '<a href="#' + p + '"' + (p === on ? ' aria-current="page"' : "") + ">" + x + "</a>") + "</nav>";
/* what is on a day, in minutes: [[colour, name, minutes], ...]. On a day that is over it is what was written down */
function amounts(d) {
  const W = world(), P = papers(), of = f => [["k-job", "work", f("job")], ...P.map((p, i) => ["k-p" + (i + 1), p.short || p.name, f(p.id)])];
  if (d < today()) return of(k => W.loggedOn(k, d)).filter(x => x[2]);
  const bl = lives(d) ? dayBlocks(d) : [];
  return [...of(k => Plan.sum(bl, b => k === "job" ? b.kind === "job" && !b.skipped ? b.end - b.start : 0 : b.paper === k ? paperMin(b) : 0)), ["k-appt", "appointments", Plan.sum(bl, b => b.kind === "appt" && !b.paper ? b.end - b.start : 0)]].filter(x => x[2]);
}
function inShort(d) {
  const W = world(), n = W.apptsOn(d).length, past = d < today();
  const where = {office: "at work", home: "at home", else: "at " + (rec(d).placeName || "another place"), off: "day off"}[W.place(d)];
  return [past ? null : where, ...amounts(d).filter(x => x[0] !== "k-appt").map(([, x, m]) => x + "\u00a0" + span(m)), n ? n + (n === 1 ? "\u00a0appointment" : "\u00a0appointments") : null].filter(Boolean).join(", ") || "over";
}
function dayCell(d, first) {
  const W = world(), l = amounts(d), all = Math.max(600, Plan.sum(l, x => x[2])), n = W.apptsOn(d).length, hand = papers().some(p => p.handIn === d), mile = milestone(d), hol = W.holiday(d);
  const cls = [d === today() && "isnow", monthOf(d) !== first && "other", d < today() && "past", (hol || W.place(d) === "off") && "off", hand && "hand"].filter(Boolean).join(" ");
  return '<a href="#day" data-act="day" data-arg="' + d + '"' + (cls ? ' class="' + cls + '"' : "") + (d === today() ? ' aria-current="date"' : "") + ' aria-label="' + esc(longDay(d) + (d === today() ? ", today" : "") + ". " + (lives(d) || l.length ? big(inShort(d)) : "Nothing planned yet") + "." + (hol ? " " + hol + "." : "") + (mile ? " " + mile : "")) + '"><b>' + Number(d.slice(8)) + '</b><span class="fill">' + list(l, ([c, , m]) => '<i class="' + c + '" style="width:' + (m / all * 100).toFixed(1) + '%"></i>') + '</span><span class="dots">' + list([...Array(Math.min(3, n)).keys()], () => "<i></i>") + (hand ? "<em>in</em>" : "") + "</span></a>";
}
/* the week of a day, to hop from one day to the next */
function weekDays(d) {
  const m = monday(d), W = world();
  return '<nav class="wkdays" aria-label="The days of this week"><ul>' + list([0, 1, 2, 3, 4, 5, 6], i => { const k = add(m, i), n = W.apptsOn(k).length; return '<li><a href="#day" data-act="day" data-arg="' + k + '"' + (k === d ? ' aria-current="true"' : "") + (k === today() ? ' class="isnow"' : "") + '><span aria-hidden="true">' + fmt(k, {weekday: "short"}).slice(0, 2) + '</span><b aria-hidden="true">' + Number(k.slice(8)) + "</b><i" + (n ? ' class="on"' : "") + '></i><span class="sr">' + esc(longDay(k) + (n ? ", " + n + (n === 1 ? " appointment" : " appointments") : "")) + "</span></a></li>"; }) + "</ul></nav>";
}
/* the next appointments, and the days that matter for the papers */
function coming() {
  const by = {}, put = (d, x) => { (by[d] = by[d] || []).push(x); }, W = world();
  const seen = new Set();                                               // something that is there every week only once
  for (const y of Tell.upcoming({today: today(), now: Math.floor(nowMin()), appts: Store.list("appts")}).filter(y => !seen.has(y.a.id) && seen.add(y.a.id)).slice(0, 6)) put(y.date, '<span class="ap">' + hm(toMin(y.a.start)) + " " + esc(y.a.title) + (y.a.weekly ? ", every week" : "") + "</span>");
  for (const d of [...new Set(papers().filter(p => W.miles[p.id]).flatMap(p => [W.miles[p.id].doneBy, p.handIn]))]) if (d >= today()) put(d, '<span class="tag">' + esc(milestone(d).split(". ")[0].replace(/\.$/, "")) + "</span>");
  const l = Object.keys(by).sort();
  return l.length ? '<h2 class="sec">Coming up</h2><ul class="wd">' + list(l, d => '<li><a href="#day" data-act="day" data-arg="' + d + '"><span class="d">' + fmt(d, {weekday: "short"}) + "<small>" + fmt(d, {day: "numeric", month: "short"}) + '</small></span><span class="w">' + by[d].join("") + "</span></a></li>") + "</ul>" : "";
}

/* ── dinner ── */
const recipe = x => "<h3>What to buy, for two</h3>" + list(Object.keys(Dinners.PARTS).filter(k => x[k].length), k => "<p><b>" + Dinners.PARTS[k] + ":</b> " + x[k].map(esc).join(", ") + ".</p>") + '<p class="hint">Probably at home: ' + x.home.map(esc).join(", ") + ', salt, pepper.</p><h3>How it goes</h3><ol class="todo">' + list(x.do, (s, i) => '<li><span class="n">' + (i + 1) + "</span><span>" + esc(s) + "</span></li>") + "</ol>";
const dish = (d, x, k) => '<li class="item dish" data-k="' + k + "-" + x.id + '"><p class="hint">' + (k === "i" ? esc(Dinners.KINDS[x.k]) + ", " : "") + x.m + "\u00a0minutes</p><h3>" + esc(x.n) + "</h3><p>" + esc(x.s) + ' <span class="hint">Fills you with ' + esc(x.f) + '.</span></p><div class="moves">' + btn("I want this", "eat", d + ":" + x.id, "slim gold") + '</div><details id="' + k + "r-" + x.id + '"><summary class="link">Look at the recipe</summary>' + recipe(x) + "</details></li>";
function dishCard(d, x) {
  getPdf(x);
  return '<section class="card key" data-k="chosen"><p class="hint">For two, in ' + x.m + " minutes</p><h2>" + esc(x.n) + "</h2><p>" + esc(x.s) + '</p><div class="acts">' + btn(icon("send") + (rec(d).sent ? "Send it again" : "Send it to " + esc(cook())), "sendeat", d, "gold big") + btn(icon("doc") + "Send it as a PDF", "pdfeat", d) + '</div><p class="hint" style="margin-top:12px">' + esc(big(cook())) + " gets a link with the recipe and a shopping list to tick off. The PDF has the same in it, on one page.</p></section>" + '<section class="card" data-k="rec">' + recipe(x) + "</section>";
}
/* in the morning he asks once whether she is where he thinks */
function whereCard(c) {
  const d = today(), r = rec(d), p = world().place(d);
  if (ui.preview || r.place !== undefined || (r.asked || {}).place || c.n > 660 || c.b.kind === "sleep") return "";
  const l = [["office", "At work"], ["home", "At home"], ["else", "Somewhere else"], ["off", "Day off"]], here = l.find(x => x[0] === p) || l[1];
  return '<section class="card" data-k="where"><h2>Where are you today?</h2><p>He planned the day like this: ' + here[1].toLowerCase() + '.</p><div class="moves">' + btn("Yes, " + here[1].toLowerCase(), "where", "ok", "slim gold") + list(l.filter(x => x !== here), ([v, x]) => btn(x, "where", v, "slim")) + "</div></section>";
}
/* the way home from work: when, how, and when she is there */
function wayLine(d) {
  const n = d === today() && started() ? nowMin() : -1, b = dayBlocks(d).find(x => x.kind === "travel" && x.to === "home" && x.end > n);
  return !b ? "" : (b.pickup ? "You get picked up at " + hm(b.start) + " and are" : (b.mode === "public" ? "Public transport at " : "By car at ") + hm(b.start) + ", and you are") + " at home at " + hm(b.end) + ".";
}
/* on a work day the other way home is one tap away */
function wayCard(c) {
  const d = today(), w = world().ways(d), b = c.blocks.find(x => x.kind === "travel" && x.to === "home" && !x.appt && x.start > c.n);
  if (ui.preview || w.pick === null || !b || c.b.kind === "sleep") return "";
  return '<section class="card" data-k="way"><h2>The way home</h2><p>' + esc(wayLine(d)) + (b.pickup || !queue().length ? "" : " With something to read.") + '</p><div class="moves">' + (b.pickup ? btn("I'd rather go earlier", "wayhome", "public", "slim") : btn("Wait and get picked up at " + hm(w.pick), "wayhome", "car", "slim")) + "</div></section>";
}
/* dinner on the first page: four names to tap, or the chosen one with the button to send it */
function eatCard(d) {
  const x = dinnerFor(d);
  if (x) return '<section class="card" data-k="eat"><h2>Dinner ' + esc(evening(d)) + "</h2><p><b>" + esc(x.n) + "</b></p>" + (x.none ? '<div class="acts tight">' + btn("Cook something after all", "uneat", d, "slim") + "</div>" : '<div class="acts">' + (rec(d).sent ? "" : btn(icon("send") + "Send it to " + esc(cook()), "sendeat", d, "gold")) + btn("Open the recipe", "eatday", d) + "</div>") + "</section>";
  return '<section class="card" data-k="eat"><h2>What do you want for dinner ' + esc(evening(d)) + '?</h2><div class="picks">' + list(ideasFor(d), y => '<button type="button" class="pick" data-act="eat" data-arg="' + d + ":" + y.id + '"><b>' + esc(y.n) + "</b><small>" + esc(Dinners.KINDS[y.k]) + ", " + y.m + " min</small></button>") + '</div><div class="acts tight">' + btn("Look at them first", "eatday", d, "slim") + "</div></section>";
}
/* what will be cooked in the next two weeks: [[date, dish], ...] */
const cooking = () => [...Array(14).keys()].map(i => add(today(), i)).map(d => [d, dinnerFor(d)]).filter(([d, x]) => x && !x.none && !(d === today() && nowMin() > 1290));
function strip(blocks, tiny) {
  const up = blocks.filter(b => b.kind !== "sleep"), from = up[0].start, to = up[up.length - 1].end;
  return '<div class="strip' + (tiny ? " tiny" : "") + '" aria-hidden="true">' + list(blocks.filter(b => b.kind !== "sleep" && b.start < to), b => '<i class="' + kindClass(b) + '" style="width:' + ((Math.min(b.end, to) - b.start) / (to - from) * 100).toFixed(2) + '%"></i>') + "</div>" + (tiny ? "" : '<p class="hours" aria-hidden="true"><span>' + hm(from) + "</span><span>" + hm(five((from + to) / 2)) + "</span><span>" + hm(to) + "</span></p>");
}
function legend(blocks) {
  const P = papers(), l = [["job", "k-job", "Work"], ...P.slice(0, 2).map((p, i) => ["paper" + p.id, "k-p" + (i + 1), p.short || p.name]), ["appt", "k-appt", "Appointment"], ["travel", "k-travel", "On the way"], ["language", "k-language", "Language"], ["dinner", "k-dinner", "Dinner"], ["home", "k-home", "Household"], ["rest", "k-rest", "Yours"]];
  const sumOf = k => blocks ? Plan.sum(blocks, b => (b.paper ? "paper" + b.paper : ["pause", "free", "land"].includes(b.kind) ? "rest" : b.kind === "notes" ? "appt" : b.kind) === k ? b.paper ? paperMin(b) : b.end - b.start : 0) : 0;
  return '<ul class="legend">' + list(l.filter(([k]) => !blocks || sumOf(k)), ([k, c, t]) => '<li><i class="' + c + '"></i>' + esc(t) + (blocks ? " " + span(sumOf(k)) : "") + "</li>") + "</ul>";
}
function dayList(blocks, C, isToday, n, d) {
  let h = "", group = null;
  for (const b of blocks) {
    if (b.kind === "sleep" && b.start === 0) continue;
    const g = b.kind === "wind" || (b.kind === "sleep" && b.start > 720) ? "Bedtime" : Words.placeWord(b.where, C);
    if (g !== group) { if (group) h += "</ol></section>"; group = g; h += '<section class="place"><h3>' + esc(g) + '</h3><ol class="blocks">'; }
    h += row(b, C, isToday, n, d);
  }
  return h + (group ? "</ol></section>" : "");
}
function row(b, C, isToday, n, d) {
  const past = isToday && b.end <= n, now = isToday && b.start <= n && n < b.end, open = ui.open === d + b.id, line = b.kind === "job" ? dealt(d, b.id).map(t => esc(t.title)).join("<br>") : esc(Words.line(b, C));
  const len = b.end - b.start;
  return '<li class="blk' + (past ? " past" : "") + (now ? " now" : "") + (b.skipped ? " skip" : "") + '" data-k="' + esc(b.id) + '" style="--c:' + blockColor(b) + '"' + (now ? ' aria-current="time"' : "") + '><span class="t">' + hm(b.start) + '</span><span class="rail"></span><div><button type="button" class="row1" data-act="open" data-arg="' + esc(d + b.id) + '" aria-expanded="' + open + '"><b>' + esc(Words.title(b, C)) + '</b><span class="len">' + (b.kind === "sleep" ? "" : span(len)) + "</span>" + (line && (now || !["pause", "care", "wind", "sleep"].includes(b.kind)) ? "<small>" + line + "</small>" : "") + "</button>" + (open ? '<div class="more">' + rowMore(b, C, isToday, past, now, d) + "</div>" : "") + "</div></li>";
}
function rowMore(b, C, isToday, past, now, d) {
  const line = Words.line(b, C), a = [];
  let h = '<p class="hint">' + hm(b.start) + " to " + hm(b.end) + "</p>";
  if (line && ["pause", "care", "wind", "sleep"].includes(b.kind)) h += "<p>" + esc(line) + "</p>";
  if (b.paper && b.rounds) h += "<p>" + roundTimes(b).map((r, i) => "Round " + (i + 1) + ": " + r).join("<br>") + "</p>";
  if (b.kind === "travel" && !past) { const w = world().ways(d); h += chips("ride-" + b.id, "This ride is by", w.pick !== null && b.to === "home" && !b.appt && !now ? [["public", "Public transport"], ["car", "Picked up at " + hm(w.pick)]] : [["car", "Car"], ["public", "Public transport"]], b.mode, "ride"); }
  if (b.kind === "dinner") {
    if (C.dinner && !C.dinner.none) h += recipe(C.dinner), a.push(btn(rec(d).sent ? "Send it again" : "Send it to " + esc(cook()), "sendeat", d, "slim gold"));
    a.push(btn(C.dinner ? "Something else" : "Choose one of four ideas", "eatday", d, C.dinner ? "slim" : "slim gold"));
  }
  if (b.kind === "appt") a.push(btn("Change", "appt", "id:" + b.appt, "slim"));
  if (isToday && !ui.preview) {
    if (b.paper && (past || now)) a.push(btn("Write down hours", "log", b.paper, "slim"));
    if (b.kind === "job" && (past || now)) a.push(btn("Write down hours", "log", "job", "slim"));
    if (!past && !["sleep", "appt", "travel", "dinner"].includes(b.kind) && !b.skipped) a.push(btn("Leave this out", "skip", b.id, "slim"));
  }
  return h + (a.length ? '<div class="moves">' + a.join("") + "</div>" : "");
}
const roundTimes = b => [...Array(b.rounds).keys()].map(i => { const s = b.start + i * (S().round + S().pause); return hm(s) + " to " + hm(s + S().round); });
function milestone(d) {
  const W = world(), P = papers().filter(p => W.miles[p.id]), same = f => P.filter(f).map(p => p.name);
  const l = [];
  const stop = same(p => W.miles[p.id].doneBy === d), rest = same(p => W.miles[p.id].rest === d), proof = W.blocks(d).find(b => b.phase === "proof"), hand = same(p => p.handIn === d);
  if (stop.length) l.push("Last day of writing" + (stop.length < P.length ? " for " + stop.join(", ") : "") + ". Tonight the papers are done.");
  if (rest.length) l.push("Rest day. The papers are off limits.");
  if (proof) l.push("Proofreading: " + (paperOf(proof.paper) || {}).name + ".");
  if (P.some(p => W.miles[p.id].air.includes(d))) l.push("Nothing planned for the papers. If something is left over, today has room for it.");
  if (hand.length) l.push("Hand-in: " + hand.join(" and ") + ".");
  return l.join(" ");
}
function week(m) {
  const W = world(), w = W.week(m), pm = Plan.sum(w.days, d => Plan.sum(W.blocks(d), paperMin)), end = w.days[6];
  return '<section class="week" data-k="wk-' + m + '"><h2>' + (fmt(m, {month: "long"}) === fmt(end, {month: "long"}) ? fmt(m, {day: "numeric"}) : shortDay(m)) + " to " + shortDay(end) + "</h2><p>Work " + span(Plan.sum(w.days, d => w.plan[d])) + ", papers " + span(pm) + "</p>"
    + (w.over ? '<div class="card key"><p><b>' + span(w.over) + " of work have no place this week yet.</b> Which day could take them?</p><div class=\"moves\">" + list(w.days.filter(d => d >= today() && !w.fixed[d] && w.plan[d] === 0 && W.place(d) !== "off"), d => btn(fmt(d, {weekday: "long"}), "giveday", d + ":" + Math.min(w.over, W.S.workDayMax), "slim")) + btn("Leave them out this week", "lessweek", m + ":" + (w.target - w.over), "slim") + "</div></div>" : "")
    + '<ul class="wd">' + list(w.days.filter(d => d <= W.lastDay), d => {
      const r = rec(d), bl = d === today() && started() ? blocksNow() : W.blocks(d), place = W.place(d), hol = W.holiday(d), before = d < W.S.papersStart;
      const byPaper = papers().map(p => [p, Plan.sum(bl, b => b.paper === p.id ? paperMin(b) : 0)]).filter(x => x[1]);
      const past = d < today(), wrote = past ? [["Work", W.loggedOn("job", d)], ...papers().map(p => [p.short || p.name, W.loggedOn(p.id, d)])].filter(x => x[1]) : [];
      const line = before ? "" : past ? wrote.map(([t, x]) => t + " " + span(x)).join(", ") || "Over" : [place === "off" ? "Day off" : w.plan[d] ? "Work " + span(w.plan[d]) + (place === "home" ? " from home" : place === "else" ? ", " + (r.placeName || "somewhere else") : "") : place === "else" ? r.placeName || "Somewhere else" : byPaper.length ? "" : "At home", ...byPaper.map(([p, x]) => (p.short || p.name) + " " + span(x))].filter(Boolean).join(", ");
      const mile = milestone(d);
      return '<li><a href="#day" data-act="day" data-arg="' + d + '" class="' + (d === today() ? "isnow" : "") + '"><span class="d">' + fmt(d, {weekday: "short"}) + "<small>" + fmt(d, {day: "numeric", month: "short"}) + '</small></span><span class="w">' + esc(line) + (hol ? ' <span class="tag quiet">' + esc(hol) + "</span>" : "") + list(W.apptsOn(d), a => '<span class="ap">' + hm(a.start) + " " + esc(a.title) + "</span>") + (mile ? '<span class="tag">' + esc(mile.split(". ")[0].replace(/\.$/, "")) + "</span>" : "") + (before || past ? "" : strip(bl, true)) + "</span></a></li>";
    }) + "</ul></section>";
}
function weekLine() {
  const W = world(), w = W.week(today()), P = papers();
  return '<div class="card" data-k="weekline"><h2>This week</h2><p>Work: ' + span(w.done) + " of " + span(w.target) + " written down.</p>" + list(P, p => { let m = 0; for (const d of w.days) m += W.loggedOn(p.id, d); return "<p>" + esc(p.name) + ": " + span(m) + " this week, " + span(W.logged(p.id)) + " in all.</p>"; }) + '<div class="acts">' + btn("Write down hours", "log", "") + "</div></div>";
}
function wayList() {
  const W = world(), P = papers().filter(p => W.miles[p.id]), pts = {};
  const put = (d, t) => { if (d) (pts[d] = pts[d] || []).push(t); };
  put(W.S.papersStart, "Start");
  P.forEach(p => { const m = W.miles[p.id], n = P.length > 1 && new Set(P.map(x => x.handIn)).size > 1 ? p.name + ": " : ""; put(m.doneBy, n + "Writing stops"); m.air.forEach(d => put(d, n + "Room for leftovers")); put(m.rest, n + "Rest day"); put(m.handIn, n + "Hand-in"); });
  for (const p of P) for (const d of W.miles[p.id].proof) { const b = W.blocks(d).find(x => x.phase === "proof"); if (b) put(d, "Proofread " + (paperOf(b.paper) || {}).name); }
  return '<ol class="way">' + list(Object.keys(pts).sort(), d => "<li><b>" + fmt(d, {weekday: "short"}) + " " + fmt(d, {day: "numeric", month: "short"}) + "</b><span>" + esc([...new Set(pts[d])].join(", ")) + (d < today() ? ' <span class="tag quiet">over</span>' : d === today() ? ' <span class="tag">today</span>' : "") + "</span></li>") + "</ol>";
}
function logList() {
  const l = Store.list("log").sort((a, b) => b.date.localeCompare(a.date) || num(b.at, 0) - num(a.at, 0));
  if (!l.length) return '<div class="card"><p>Nothing yet. Twenty minutes count.</p></div>';
  const shownLogs = ui.allLogs ? l : l.slice(0, 12);
  return '<ul class="logs">' + list(shownLogs, x => '<li data-k="lg-' + esc(x.id) + '"><span><b>' + esc(what(x.what)) + ", " + span(num(x.minutes, 0)) + "</b><small>" + esc(nearDay(x.date)) + (x.note ? ", " + esc(x.note) : "") + "</small></span>" + btn("Change", "editlog", x.id, "slim") + "</li>") + "</ul>" + (l.length > 12 && !ui.allLogs ? '<button type="button" class="link" data-act="alllogs">Show all ' + l.length + "</button>" : "");
}
function literature() {
  const l = Store.list("reading"), q = queue().length;
  return l.length + " texts for both papers. " + l.filter(r => r.used).length + " are already used in your drafts, " + q + (q === 1 ? " waits" : " wait") + " to be read, " + l.filter(r => r.state === "read").length + " are read.";
}
const readDone = r => sitting(r) && num(r.partsRead, 0) + 1 < r.parts ? "This part is read" : "I read it";
const readActs = r => '<div class="acts">' + btn(readDone(r), "readdone", r.id, "gold") + (safeLink(r.link) ? '<a class="btn soft" href="' + esc(safeLink(r.link)) + '" target="_blank" rel="noopener">' + icon("out") + "Open the text</a>" : "") + btn("Not now", "readlater", r.id) + btn("Notes", "readnote", r.id) + "</div>";
const DREAD = ["no problem", "a bit uncomfortable", "I keep pushing it away", "dread"];
function taskItem(t, i) {
  const st = t.steps || [];
  return '<li class="item" data-k="t-' + esc(t.id) + '"><h3>' + esc(t.title) + '</h3><p class="hint">' + num(t.minutes, 30) + " min, " + DREAD[Math.min(3, num(t.dread, 0))] + (t.due ? ", until " + esc(shortDay(t.due)) : "") + (i === 0 ? ". Start with this one" : "") + "</p>" + stepTicks(t) + '<div class="moves">' + btn("Done", "taskdone", t.id, "slim gold") + (st.length ? "" : btn("Make it smaller", "smaller", t.id, "slim")) + btn("Change", "task", t.id, "slim") + "</div></li>";
}
const stepTicks = t => list(t.steps || [], (x, k) => '<label class="tick"><input type="checkbox" data-change="substep" data-id="' + esc(t.id) + '" value="' + k + '"' + (x.done ? " checked" : "") + "><span>" + esc(x.t) + ' <small class="hint">' + span(num(x.m, 5)) + "</small></span></label>");
const jobStart = first => '<ol class="todo">' + list(first ? [["Coffee, coat off, list open", "Two minutes. Nothing else yet."], ["Ten minutes of mail, only sorting", "Answer nothing. Mark what really needs you today."], ["Twenty minutes for the thing you push away", "Only twenty. Then it isn't the thing you push away any more."]]
  : [["Write down what is open", "Two minutes, in your own words."], ["Take the one you like least", "Twenty minutes, then you are allowed to stop."], ["Something easy", "Copying, filing, a short answer."]], ([h, t], i) => "<li" + (i ? "" : ' class="on"') + '><span class="n">' + (i + 1) + "</span><span><b>" + h + "</b>" + t + "</span></li>") + "</ol>";

/* what belongs on top right now: the stopwatch of an appointment, what to do, a question, the buttons */
function rightNow(c, C) {
  const b = c.b, r = running(), mine = b.appt && !b.paper && b.way !== "back" && b.kind !== "notes" ? b.appt : null;
  const soon = !r && !mine && !ui.preview && c.blocks.find(x => { const a = x.kind === "appt" && !x.paper && x.end > c.n && Store.one("appts", x.appt); return a && x.start - c.n < (num(a.there, 0) ? num(a.there, 0) + S().early + S().ready + 10 : 15) && !clockOf(a, today()).over; });
  const watchCard = r || mine ? stopwatch(r ? r.a.id : mine, c) || "" : "", ask = prompts(c, C), busy = !!watchCard || !["pause", "free", "land"].includes(b.kind);
  const doing = watchCard && mine && b.kind !== "travel" ? (Words.line(b, C) && b.kind !== "appt" ? '<p class="say1">' + esc(Words.line(b, C)) + "</p>" : "") : doCard(c, C);
  return watchCard + (busy ? "" : ask) + doing + buttons(c, mine) + (soon ? stopwatch(soon.appt, c) || "" : "") + (busy ? ask : "");
}
/* what to do right now */
function doCard(c, C) {
  const b = c.b, sub = c.sub;
  const card = (h, body, k) => '<section class="card key" data-k="do-' + (k || b.kind) + '"><h2>' + h + "</h2>" + body + "</section>";
  if (b.paper) {
    const writes = !["proof", "handin"].includes(b.phase);                // also on a rest day, when she wants to
    const s = writes ? stepNow(b.paper) : null, p = paperOf(b.paper) || {}, kind = writes ? (s && Words.ROUND[s.kind] ? s.kind : "write") : b.phase, tips = Words.ROUND[kind], times = roundTimes(b);
    return card(esc(b.phase === "handin" ? "The last hour with these papers" : b.phase === "proof" ? "Proofread " + (p.name || "") : s ? s.title : p.name || "Paper"),
      (s && s.detail ? '<p class="hint">' + esc(s.detail) + "</p>" : "") + '<ol class="todo">' + list(times, (t, i) => { const on = sub && sub.type === "round" && sub.n === i + 1, over = c.n >= b.start + i * (S().round + S().pause) + S().round; return '<li class="' + (on ? "on" : over ? "over" : "") + '"><span class="n">' + (i + 1) + "</span><span><b>" + t + "</b>" + esc(tips[Math.min(i, tips.length - 1)]) + "</span></li>"; }) + '</ol><div class="acts">' + (s ? btn("This step is finished", "stepdone", s.id) : "") + btn("I'm stuck", "stuck", b.paper) + (safeLink(p.doc) ? '<a class="btn soft" href="' + esc(safeLink(p.doc)) + '" target="_blank" rel="noopener">' + icon("out") + "Outline</a>" : "") + "</div>");
  }
  if (b.kind === "job") {
    const l = dealt(C.date, b.id), t = l[0];
    if (!t) return card(b.first ? "Start like this" : "One thing at a time", jobStart(b.first) + '<div class="acts">' + btn("Write down what is waiting", "go", "work") + "</div>");
    return card(esc(t.title), ((t.steps || []).length ? '<div class="steps">' + stepTicks(t) + "</div>" : '<p class="hint">About ' + span(num(t.minutes, 30)) + ". Only this one.</p>") + '<div class="acts">' + btn("Done", "taskdone", t.id) + ((t.steps || []).length ? "" : btn("Make it smaller", "smaller", t.id)) + btn("Work list", "go", "work") + "</div>"
      + (l.length > 1 ? "<h3>After that</h3><p>" + l.slice(1).map(x => esc(x.title)).join("<br>") + "</p>" : ""));
  }
  if (b.kind === "travel" && b.mode === "public" && C.reading) { const r = C.reading; return card("If you feel like reading", '<p class="hint">' + readMeta(r) + "</p><p><b>" + esc(r.author) + " (" + esc(r.year) + ")</b><br>" + esc(r.title) + "</p>" + (r.what ? "<p>" + esc(dot(r.what)) + "</p>" : "") + readActs(r) + '<div class="acts tight">' + btn("I'm in the car today", "rideswap", b.id, "slim") + "</div>"); }
  if (b.kind === "travel") return card(b.mode === "car" ? "Nothing to do" : "On the way", "<p>" + esc(Words.line(b, C)) + '</p><div class="acts tight">' + btn(b.mode === "car" ? "I'm on public transport" : "I'm in the car", "rideswap", b.id, "slim") + "</div>");
  if (b.kind === "dinner") return C.dinner ? card(esc(C.dinner.n), C.dinner.none ? "<p>Sit down. Nobody has to cook tonight.</p>" : "<p>" + esc(C.dinner.s) + '</p><details id="now-recipe"><summary class="link">The recipe</summary>' + recipe(C.dinner) + "</details>") : eatCard(C.date);
  if (b.kind === "language") return card("Half an hour for the language", '<ol class="todo">' + list([["5 minutes", "Old words. Only the ones you already know a little."], ["15 minutes", "Something new, one lesson, not two."], ["10 minutes", "Out loud. Say it to Bubutchki, he doesn't correct you."]], ([h, t], i) => { const on = c.n >= b.start + [0, 5, 20][i] && c.n < b.start + [5, 20, 999][i]; return "<li" + (on ? ' class="on"' : "") + '><span class="n">' + (i + 1) + "</span><span><b>" + h + "</b>" + t + "</span></li>"; }) + "</ol>");
  if (b.kind === "notes") { const a = Store.one("appts", b.appt) || {}; return card("What matters from " + esc(a.title || "the appointment"), "<p>" + esc(Words.line(b, C)) + "</p>" + field("apnote", "Your notes", '<textarea id="apnote" data-change="apnote" data-id="' + esc(b.appt) + '">' + esc(a.note || "") + "</textarea>")); }
  if (b.step === "tomorrow" || b.step === "look") {
    const k = b.step === "look" ? today() : add(today(), 1), W = world(), l = (b.step === "look" ? c.blocks : W.blocks(k)).filter(x => !["sleep", "care", "wind", "pause", "free", "land", "notes"].includes(x.kind)), T = ctx(k);
    return card(b.step === "look" ? "Today, roughly" : "Tomorrow, " + esc(fmt(k, {weekday: "long"})), "<p>" + esc(Words.line(b, C)) + '</p><ol class="next">' + list(l.slice(0, 9), x => "<li><span class=\"t\">" + hm(x.start) + "</span><span>" + esc(Words.title(x, T)) + "</span></li>") + "</ol>");
  }
  return '<section class="card key" data-k="do-' + b.kind + '"><h2 class="sr">What to do</h2><p class="say1">' + esc(Words.line(b, C) || "One thing at a time.") + "</p></section>";
}
function buttons(c, mine) {
  if (ui.preview || c.b.kind === "sleep") return "";
  const b = c.b, a = [];
  if (b.kind === "paper") a.push(btn("One more round", "more", 25), btn("Stop here", "skiprest"));
  else if (b.kind === "free") { if (!["restday", "evening"].includes(b.part) && c.next) a.push(btn("Start the next thing", "pull")); }
  else if (b.kind !== "appt" && !mine) a.push(btn(["pause", "land"].includes(b.kind) ? "Start the next thing" : b.kind === "travel" ? "I'm there" : b.kind === "job" ? "Break now" : "Done, what's next?", "pull", null, "gold"), btn("10 more minutes", "more", 10));
  return (a.length ? '<div class="acts" data-k="acts" style="margin:0 0 10px">' + a.join("") + "</div>" : "") + '<div class="acts" data-k="acts2" style="margin:0 0 20px">' + btn("Something came up", "cameup") + btn("Plan again from now", "again") + "</div>";
}
/* one button that changes with her */
function stopwatch(id, c) {
  const a = Store.one("appts", id), d = today();
  if (!a || ui.preview) return null;
  const k = clockOf(a, d), way = num(a.there, 0) > 0, st = k.back || (k.over && !way) ? "end" : k.over ? "back" : k.began ? "on" : k.left ? "there" : "before";
  const b = (c ? c.blocks : blocksNow()).find(x => x.kind === "appt" && x.appt === id), t0 = k.left || k.began;
  const next = {before: way ? ["left", "I'm leaving now"] : ["began", "It's starting now"], there: ["began", "It's starting now"], on: ["over", "It's over"], back: ["back", "I'm there"]}[st];
  if (st === "end") return null;
  const plan = Store.one("appts", id), over = st === "on" && b ? Math.floor(nowMin()) - (toMin(plan.start) + num(plan.minutes, 60)) : 0;
  return '<section class="card key" data-k="sw-' + esc(id) + '"><h2>' + esc(a.title) + "</h2>" + (a.place ? "<p>" + esc(a.place) + "</p>" : "") + (t0 ? '<p class="clock" style="color:var(--ink)"><b id="sw" style="color:var(--rose);font-size:3rem" data-t="' + t0 + '">' + watch(t0) + "</b> <span>" + {there: "on the way", on: "running", back: "with the way back"}[st] + "</span></p>" : "<p>" + (way ? "Leave at " + hm(toMin(a.start) - S().early - num(a.there, 0)) + ", it starts at " : "It starts at ") + hm(toMin(a.start)) + " and is planned until " + hm(toMin(a.start) + num(a.minutes, 60)) + ".</p>")
    + (over > 0 ? "<p><b>" + span(over) + " over time.</b> The rest of your day moves along.</p>" : "") + '<div class="acts">' + btn(next[1], "clock", id + ":" + next[0], "gold big") + "</div>" + (st === "before" || st === "there" ? '<div class="acts tight">' + btn("Change the appointment", "appt", "id:" + id, "slim") + "</div>" : "") + "</section>";
}
const watch = t0 => { const s = Math.max(0, Math.floor((Date.now() - t0) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + " h " + m : m ? m + " min" : s + " s"; };
/* things he asks: how much she worked, and whether an appointment is really over */
function prompts(c, C) {
  if (ui.preview || c.b.kind === "sleep") return "";
  const d = today(), asked = rec(d).asked || {}, logs = Store.list("log").filter(l => l.date === d);
  let h = "";
  const r = running();
  if (!r) {
    const a = world().apptsOn(d).filter(a => a.end <= c.n && c.n - a.end < 75 && !clockOf(Store.one("appts", a.id) || {}, d).over && !asked["end-" + a.id] && a.there > 0).pop();
    if (a) h += '<section class="card key" data-k="over"><h2>Is it over?</h2><p>' + esc(a.title) + " was planned until " + hm(a.end) + '.</p><div class="acts">' + btn("Yes, it's over", "ended", a.id, "gold") + btn("No, still going", "going", a.id) + "</div></section>";
  }
  const answered = id => asked[id] || logs.some(l => String(l.block || "").split("+").includes(id));
  const open = c.blocks.filter(b => b.paper && b.end <= c.n && b.rounds > 0 && !b.skipped && !answered(b.id)), b = open.pop();
  if (b) {
    const all = [...open.filter(x => x.paper === b.paper), b], ids = all.map(x => x.id).join("+"), rounds = Plan.sum(all, x => x.rounds), third = Math.max(1, Math.round(rounds / 3)) * S().round;
    const times = all.map(x => hm(x.start) + " to " + hm(x.end)), said = times.length > 1 ? times.slice(0, -1).join(", ") + " and " + times[times.length - 1] : times[0];
    h += '<section class="card key" data-k="ask-' + esc(b.id) + '"><h2>How much did you really work?</h2><p>' + esc(Words.title(b, C)) + ", " + said + '. Without the breaks. Every answer is fine.</p><div class="moves">' + list([...new Set([third, 2 * third, rounds * S().round])].filter(m => m <= rounds * S().round), m => btn(span(m), "quick", b.paper + ":" + m + ":" + ids, "gold")) + btn("Something else", "log", b.paper + ":" + ids) + btn("Nothing this time", "asked", ids) + "</div></section>";
  }
  const jobs = c.blocks.filter(x => (x.kind === "job" || (x.kind === "appt" && x.job)) && !x.skipped), lastJob = jobs[jobs.length - 1];
  if (!b && !r && lastJob && lastJob.end <= c.n && !asked.job && !logs.some(l => l.what === "job")) {
    const m = Plan.sum(c.blocks, x => x.end <= c.n && !x.skipped && (x.kind === "job" || (x.kind === "appt" && x.job)) ? x.end - x.start : 0) + Plan.sum(c.blocks, x => x.kind === "travel" && x.counts ? x.end - x.start : 0);
    h += '<section class="card key" data-k="askjob"><h2>Work is over for today</h2><p>Planned were ' + span(m) + ' without breaks. How much was it really?</p><div class="moves">' + btn(span(m), "quick", "job:" + m + ":job", "gold") + btn("Something else", "log", "job:job:" + m) + btn("Don't write it down", "asked", "job") + "</div></section>";
  }
  return h;
}

/* ══ 5 sheets ══ */
let closed = null;
function openSheet(title, html, after) {
  if (sheet.open) { closed = null; sheet.close(); }
  sheet.innerHTML = '<div class="sheethead"><h2 id="sheethead" tabindex="-1">' + esc(title) + '</h2><button type="button" class="x" data-act="close" aria-label="Close">' + icon("x") + '</button></div><div id="sheetbody">' + html + "</div>";
  sheet.showModal(); closed = after || null;
  $("sheethead").focus();
}
sheet.addEventListener("close", () => { const f = closed; closed = null; if (f) f(); });
const closeSheet = () => { if (sheet.open) sheet.close(); };
[sheet, menu].forEach(x => x.addEventListener("click", e => { if (e.target === x) x.close(); }));
const body = html => morph($("sheetbody"), html);

function logSheet(arg) {
  const [w0, blk, m0] = String(arg || "").split(":"), early = w0 === "early", P = papers(), S0 = S();
  const first = early ? (P[0] || {}).id : w0 || (cur && current().b.kind === "paper" ? current().b.paper : (P[0] || {}).id);
  openSheet(early ? "Hours from before" : "Write down hours", '<form data-form="log">' + chips("l-what", "What did you work on?", [...P.map(p => [p.id, p.name]), ...(early ? [] : [["job", "Work"]])], first)
    + field("l-min", early ? "How many hours, roughly?" : "How many minutes, without breaks?", input("l-min", "number", early ? "" : m0 || "", 'min="' + (early ? 0.5 : 1) + '" max="' + (early ? 200 : 900) + '" step="' + (early ? 0.5 : 1) + '" inputmode="decimal" required'))
    + (early ? "" : '<div class="moves" style="margin:-8px 0 18px">' + list([15, 20, 40, 60, 90, 120], m => btn(span(m), "fill", "l-min:" + m, "slim")) + "</div>")
    + (early ? "" : field("l-date", "Which day?", input("l-date", "date", today(), 'required max="' + today() + '"')))
    + field("l-note", "A note, if you like", input("l-note", "text", early ? "Before " + shortDay(S0.papersStart) : "", 'maxlength="200"'))
    + '<input type="hidden" id="l-block" value="' + esc(blk || "") + '"><input type="hidden" id="l-early" value="' + (early ? 1 : "") + '"><button class="btn gold big full">Write it down</button></form>');
}
function apptSheet(arg, pre) {
  const edit = String(arg).startsWith("id:") ? Store.one("appts", arg.slice(3)) : null, now = arg === "now", a = edit || {date: now ? today() : arg || firstDay(), start: now ? hhmm(five(nowMin())) : "10:00", minutes: now ? 30 : 60, there: 0, job: true, ...(pre || {})};
  const mode = a.modeThere || a.mode || S().apptMode, start = typeof a.start === "number" ? a.start : toMin(a.start) ?? 600;
  openSheet(edit ? "Change the appointment" : now ? "Something came up" : "New appointment", '<form data-form="appt"><input type="hidden" id="a-id" value="' + esc(edit ? a.id : "") + '">' + field("a-title", "What is it?", input("a-title", "text", a.title || "", 'maxlength="160" placeholder="' + (now ? "Phone call, a visit, anything" : "Appointment with") + '"'), "Initials are enough for people.")
    + '<div class="pair">' + field("a-date", "Day", input("a-date", "date", a.date, "required")) + field("a-start", "Starts at", input("a-start", "time", hhmm(start), "required")) + "</div>"
    + field("a-min", "How long, in minutes?", input("a-min", "number", num(a.minutes, 60), 'min="5" max="900" inputmode="numeric" required')) + '<div class="moves" style="margin:-8px 0 18px">' + list([30, 45, 60, 90, 120], m => btn(span(m), "fill", "a-min:" + m, "slim")) + "</div>"
    + field("a-there", "Minutes to get there", input("a-there", "number", num(a.there, 0), 'min="0" max="300" inputmode="numeric"'), "0 when it is online, or where you already are.") + '<div class="moves" style="margin:-8px 0 18px">' + list([0, 15, 30, 45, 60], m => btn(m + "", "fill", "a-there:" + m, "slim")) + "</div>"
    + chips("a-mode", "How do you get there?", [["public", "Public transport"], ["car", "Car"]], mode) + chips("a-job", "What is it for?", [["1", "Work"], ["", "Private"], ...papers().map(p => ["p:" + p.id, p.short || p.name])], a.paper ? "p:" + a.paper : a.job === false ? "" : "1")
    + '<details id="a-more"' + (edit && (a.weekly || a.place || a.back) ? " open" : "") + '><summary class="link">More</summary>' + field("a-place", "Where?", input("a-place", "text", a.place || "", 'maxlength="160"')) + field("a-back", "Minutes back, if it's different", input("a-back", "number", a.back ?? "", 'min="0" max="300" inputmode="numeric"')) + '<label class="tick"><input type="checkbox" id="a-weekly"' + (a.weekly ? " checked" : "") + '><span style="text-decoration:none;color:inherit">Every week</span></label></details>'
    + '<div class="acts"><button class="btn gold big">' + (edit ? "Save" : "Put it in my day") + "</button>" + (edit ? btn(a.weekly ? "Delete for every week" : "Delete", "delappt", a.id) + (a.weekly ? btn("Only leave out " + esc(shortDay(ui.date || today())), "skipappt", a.id + ":" + (ui.date || today())) : "") : "") + "</div></form>");
}
function taskSheet(id) {
  const t = id ? Store.one("tasks", id) : null, a = t || {minutes: 30, dread: 0, area: "job"};
  openSheet(t ? "Change the task" : "New task", '<form data-form="task"><input type="hidden" id="t-id" value="' + esc(id || "") + '">' + field("t-title", "What has to be done?", input("t-title", "text", a.title || "", 'required maxlength="300"')) + field("t-min", "How long does it take, roughly?", input("t-min", "number", num(a.minutes, 30), 'min="5" max="600" step="5" inputmode="numeric"'), "In minutes. Guess, he adds some air.")
    + chips("t-dread", "How does it feel?", DREAD.map((d, i) => [i, d]), num(a.dread, 0)) + chips("t-area", "Where does it belong?", [["job", "Work"], ["home", "Around the house"]], a.area || "job")
    + field("t-due", "Until when, if there is a date", input("t-due", "date", a.area === "home" ? a.date || "" : a.due || ""), "Around the house: the day it should happen.") + '<fieldset><legend>Every week on, only around the house</legend><div class="chips">' + list([1, 2, 3, 4, 5, 6, 0], d => '<label><input type="checkbox" name="t-every" value="' + d + '"' + ((a.every || []).includes(d) ? " checked" : "") + ">" + fmt(add("2027-01-03", d), {weekday: "short"}) + "</label>") + "</div></fieldset>"
    + '<div class="acts"><button class="btn gold big">Save</button>' + (t ? btn("Delete", "deltask", id) : "") + "</div></form>");
}
function readSheet(id, pre) {
  const r = id ? Store.one("reading", id) : null, a = r || {paper: (papers()[0] || {}).id, minutes: 30, ...(pre || {})};
  openSheet(r ? "Change this text" : "Add literature", '<form data-form="read"><input type="hidden" id="r-id" value="' + esc(id || "") + '">' + chips("r-paper", "For which paper?", papers().map(p => [p.id, p.name]), a.paper) + '<div class="pair">' + field("r-author", "Who wrote it?", input("r-author", "text", a.author || "", 'required maxlength="200"')) + field("r-year", "Year", input("r-year", "text", a.year || "", 'maxlength="12"')) + "</div>" + field("r-title", "Title", input("r-title", "text", a.title || "", 'maxlength="400"')) + field("r-what", "What do you want to read of it?", input("r-what", "text", a.what || "", 'maxlength="300" placeholder="Pages 12 to 30"')) + '<div class="pair">' + field("r-min", "Minutes, roughly", input("r-min", "number", num(a.minutes, 30), 'min="5" max="600" step="5" inputmode="numeric"')) + field("r-link", "Link", input("r-link", "url", a.link || "", 'placeholder="https://"')) + "</div>"
    + (r ? "" : chips("r-where", "How relevant is it?", [["first", "Read it next"], ["last", "When there's time"]], "first")) + '<div class="acts"><button class="btn gold big">' + (r ? "Save" : "Add it") + "</button>" + (r ? btn("Delete", "delread", id) : "") + "</div></form>");
}
function stepsSheet(id) {
  const l = steps(id);
  openSheet("Steps for " + ((paperOf(id) || {}).name || ""), '<p class="hint">A suggestion from your outline. Take out what somebody else writes, and move up what should come first.</p><form data-form="step" data-id="' + esc(id) + '">' + field("st-new", "Add a step", input("st-new", "text", "", 'required maxlength="200"')) + '<button class="btn soft">Add it at the top</button></form><ul class="items" style="margin-top:18px">' + list(l, s => '<li class="item" data-k="ss-' + esc(s.id) + '"><h3>' + esc(s.title) + "</h3>" + (s.detail ? '<p class="hint">' + esc(s.detail) + "</p>" : "") + '<div class="moves">' + (s.done ? '<span class="tag quiet">done</span>' : btn("Do this first", "stepfirst", s.id, "slim")) + btn("Not mine", "stepgone", s.id, "slim") + "</div></li>") + "</ul>");
}
function againSheet() {
  const c = current(), W = world(), place = W.place(today()), base = place === "else" ? "At " + (rec(today()).placeName || "the other place") : "At work", early = c.n < 840, unready = early && c.b.kind === "care";
  openSheet("Where are you right now?", "<p>Everything before " + hm(Math.floor(c.n)) + " is over and stays over. He plans the rest from here.</p>" + (early ? '<label class="tick"><input type="checkbox" id="ag-morning"' + (unready ? " checked" : "") + '><span style="text-decoration:none;color:inherit">Shower and getting dressed still come first</span></label>' : "") + '<label class="tick"><input type="checkbox" id="ag-light"><span style="text-decoration:none;color:inherit">Make the rest of the day lighter</span></label><div class="acts" style="flex-direction:column">'
    + btn("At home, and I stay here", "replan", "home", "gold") + (place === "office" || place === "else" ? btn("At home, and I still go " + (place === "else" ? "there" : "to work"), "replan", "home>base") + btn(base, "replan", "base") + btn("On the way " + (place === "else" ? "there" : "to work"), "replan", "out>base") : btn("At work", "replan", "work")) + btn("On the way home", "replan", "out>home") + "</div>");
}
function stuckSheet(id) {
  openSheet("Stuck is allowed", '<p>Take one of these. Two minutes each.</p><ol class="todo"><li><span class="n">1</span><span><b>Write the worst possible sentence</b>Nobody will see it, and a bad sentence can be fixed.</span></li><li><span class="n">2</span><span><b>Read your last paragraph out loud</b>Then say what would come next, as if you told Bubutchki.</span></li><li><span class="n">3</span><span><b>Do something tiny next to it</b>Check one source. Fix one comma. You are still in the paper.</span></li></ol>'
    + '<p class="hint" style="margin-top:18px">Or talk it through with Claude. This copies which step you are on, and you paste it into a chat.</p>' + btn("Copy it for a chat", "copystuck", id));
}
/* a task in small pieces. He suggests some, she changes what doesn't fit */
function piecesSheet(id) {
  const t = Store.one("tasks", id), l = (t.steps || []).length ? t.steps.map(x => x.t) : Words.pieces(t.title).map(x => x.t);
  openSheet("Make it smaller", "<p><b>" + esc(t.title) + '</b></p><form data-form="substeps"><input type="hidden" id="ss-id" value="' + esc(id) + '">' + field("ss", "One small step per line", '<textarea id="ss" rows="' + Math.max(5, l.length + 1) + '">' + esc(l.join("\n")) + "</textarea>", "A suggestion. Change what doesn't fit. The first one takes two minutes.") + '<button class="btn gold big">Use these steps</button></form>');
}
/* ══ 6 what buttons do ══ */
let toastTimer = null, petting = false;
function toast(t, undo) {
  const el = $("toast");
  el.innerHTML = "<span>" + esc(t) + "</span>" + (undo ? '<button type="button" id="undo">Undo</button>' : "");
  el.classList.add("on"); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), undo ? 9000 : 5000);
  if (undo) $("undo").onclick = () => { el.classList.remove("on"); undo(); refresh(); };
}
/* what is needed to undo something: the plan of today belongs to it */
const snapDay = (...more) => Store.snap([["days", today()], ...more.filter(x => !(x[0] === "days" && x[1] === today()))]);
const say = t => { $("say").textContent = ""; setTimeout(() => { $("say").textContent = t; }, 60); };
const locked = () => { if (ui.preview) { toast("This is only a walk. Nothing gets saved."); return true; } return false; };
/* changes the plan of today, with a way back */
function change(next, msg) {
  if (locked() || !next) return false;
  const was = {...cur}, wasRec = Store.snap([["days", today()]]);
  cur = {...cur, ...next, date: today()};
  store();
  refresh();
  if (msg) toast(msg, () => { Store.back(wasRec); cur = was; if (!was.stored) keep(UI + "-day", was); });
  return true;
}
function addLog(w, minutes, date, note, block) {
  const id = Store.id();
  Store.put("log", id, {what: w, minutes: Math.round(minutes), date, note: note || undefined, block: block || undefined, at: Date.now()});
  memo = bareMemo = null;
  Feel.logged(); hop();
  toast("Written down. " + what(w) + ": " + (w === "job" ? span(world().week(date).done) + " this week." : span(world().logged(w)) + " in all."), () => Store.del("log", id));
}
/* he jumps and closes his eyes. When he is asleep he only opens them for a moment and looks at her */
let petted = null;
function hop() {
  const h = document.querySelector(".cat .hop"), s = $("scene"), asleep = s.dataset.prop === "sleep";
  if (!asleep) { h.classList.remove("jump"); void h.getBoundingClientRect(); h.classList.add("jump"); }
  petting = true; s.dataset.face = shown.face = asleep ? "open" : "joy";
  clearTimeout(petted); petted = setTimeout(() => { petting = false; h.classList.remove("jump"); softly(head); }, asleep ? 3200 : 1700);
}
const patchDay = (d, some) => { Store.patch("days", d, some); refresh(); };
function setPlace(d, place, more) {
  if (locked()) return;
  const snap = snapDay(["days", d]);
  patchDay(d, {place, ...(more || {})});
  toast(nearDay(d) + ": " + ({office: "at work", home: "at home", else: "at " + (more && more.placeName || rec(d).placeName || "another place"), off: "day off"})[place] + ". The day is planned again.", () => { Store.back(snap); });
}
const lateBy = m => {
  const c = current();
  let r = Plan.delay(c.blocks, c.i, m), how = "";
  if (!r || c.b.kind === "sleep") r = c.b.kind === "sleep" ? null : Plan.replan(today(), bare(), c.b.end + m, {old: c.blocks, past: c.blocks.slice(0, c.i).concat({...c.b, end: c.b.end + m, cut: true}), loc: Plan.locAt(c.blocks, c.n), job: cur.job, rounds: cur.rounds}).blocks;
  if (!r) return false;
  const leave = r.find(b => b.kind === "travel" && b.start > c.n), old = c.blocks.find(b => b.kind === "travel" && b.start > c.n);
  if (leave && old && leave.way === "out" && leave.start > old.start) how = " You leave at " + hm(leave.start) + " then, not at " + hm(old.start) + ".";
  return {blocks: r, how};
};
function rideMode(d, block, mode) {
  // she is on her way home already: only this ride is different, nobody has to wait for a car any more
  if (d === today() && block && block.id && !block.appt && block.to === "home" && world().ways(d).pick !== null && block.start <= nowMin() && cur && cur.date === d) {
    cur = {...cur, blocks: cur.blocks.map(b => b.id === block.id ? {...b, mode, pickup: undefined} : b)};
    if (cur.stored) store(); else keep(UI + "-day", cur);
    return;
  }
  // block null: the way to work and back of that day
  if (!block || !block.appt) Store.patch("days", d, block ? (block.to === "home" ? {modeBack: mode} : {modeThere: mode}) : {modeThere: mode, modeBack: mode});
  else Store.patch("appts", block.appt, block.way === "there" ? {modeThere: mode} : {modeBack: mode});
  if (d === today() && cur && cur.date === d) { cur = {...cur, blocks: cur.blocks.map(b => b.kind === "travel" && (block ? b.id === block.id : !b.appt) ? {...b, mode} : b)}; if (cur.stored) store(); else keep(UI + "-day", cur); }
  memo = bareMemo = null;
}
const blockById = id => blocksNow().findIndex(b => b.id === id);
async function copy(t, msg) {
  try { await navigator.clipboard.writeText(t); toast(msg); }
  catch (e) { openSheet("Copy this", field("cp", "Select everything and copy it", '<textarea id="cp" rows="12" readonly>' + esc(t) + "</textarea>")); $("cp").select(); }
}
/* the dinner goes to whoever cooks: a message with a link to the recipe page, or a document */
const linkTo = x => new URL("recipe.html#" + x.id, location.href.split("#")[0]).href;
const wish = (d, x) => "This is what I want for dinner " + evening(d) + ": " + x.n + ". It takes " + x.m + " minutes.\n\nThe recipe and the shopping list: " + linkTo(x);
async function send(words, done) {
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({text: words}); return done(); } catch (e) { if (e && e.name === "AbortError") return; }
  }
  copy(words, "Copied. Paste it into a message to " + cook() + ".").then(done);
}
/* the document is made as soon as the dish is chosen, so the phone can open it at the first tap */
const pdfs = {};
const getPdf = x => pdfs[x.id] || (pdfs[x.id] = Pdf.file(x, {lead: "Dinner for two, " + x.m + " minutes", link: linkTo(x), parts: Dinners.PARTS}).then(f => { pdfs[x.id].file = f; return f; }).catch(() => { delete pdfs[x.id]; return null; }));
const sentNow = d => { if (dinnerFor(d)) { Store.patch("days", d, {sent: Date.now()}); refresh(); } };

/* the rest of the day again, from where she is */
function again(how, morning, light, quiet) {
  const c = current(), d = today(), W = bare(), snap = Store.snap([["days", d]]), was = {...cur};
  const [loc, to] = how === "work" ? ["base", null] : how.split(">"), place = W.place(d), extra = {};
  if (how === "home" && place !== "home") extra.place = "home";
  if (how === "work") extra.place = "office";
  if (light) extra.light = true;
  if (Object.keys(extra).length) { Store.patch("days", d, extra); memo = bareMemo = null; }
  const B = bare(), past = Plan.cut(c.blocks, Math.floor(c.n)), did = Plan.sum(past, b => b.paper && !b.skipped ? b.rounds || 0 : 0);
  let rounds = Math.max(cur.rounds, B.rounds(d)); if (light) rounds = did + Math.floor(Math.max(0, rounds - did) / 2);
  const r = Plan.replan(d, B, c.n, {old: c.blocks, loc, to: to || undefined, morning, job: Math.max(cur.job, place === "off" ? 0 : B.jobFor(d)), rounds});
  cur = {date: d, key: B.sign(d), ...r}; store(); closeSheet(); refresh(); Feel.done(); hop();
  if (quiet) { lastUnit = null; return snap; }
  toast("Everything before " + hm(Math.floor(c.n)) + " is over. Here is the rest of your day.", () => { Store.back(snap); cur = was; memo = bareMemo = null; });
  lastUnit = null; go("now");
}

const ACT = {
  go: a => go(a), close: closeSheet,
  day(a, el, e) { if (e) e.preventDefault(); ui.date = a; ui.open = null; go("day"); },
  where(v) {
    if (locked()) return;
    const d = today();
    if (v === "ok") { patchDay(d, {asked: {...(rec(d).asked || {}), place: true}}); return toast("Good. The day stays as it is."); }
    if (v === "else") { ui.date = d; ui.fine = d; go("day"); }
    setPlace(d, v);
  },
  today() { ui.date = firstDay(); ui.open = null; go("day"); },
  month(a, el, e) { if (e) e.preventDefault(); ui.month = a; if (ui.page !== "calendar") go("calendar"); else render(); },
  open(a) { ui.open = ui.open === a ? null : a; render(); },
  preview(a) { ui.preview = {date: a, min: S().wake}; memo = bareMemo = null; cur = null; shown = {}; go("now"); refresh(); },
  endpreview() { ui.preview = null; memo = bareMemo = null; cur = load(UI + "-day", null); shown = {}; refresh(); window.scrollTo(0, 0); $("hTitle").focus(); },
  pull() { const c = current(), r = Plan.pull(c.blocks, c.i, c.n), gain = Math.floor(c.b.end - c.n); Feel.tap(); if (change({blocks: r}, gain >= 1 ? r[c.i + 1] && r[c.i + 1].why === "gift" ? "Done. " + span(gain) + " just for you." : "Done. The next thing gets " + span(gain) + " more." : "Done.")) { lastUnit = null; tick(); } },
  more(a) { const r = lateBy(+a); if (r) change({blocks: r.blocks}, (+a === 25 ? "One more round." : a + " more minutes.") + r.how); },
  skiprest() { const c = current(), r = Plan.pull(c.blocks, c.i, c.n); change({blocks: r}, "Stopped. What you did counts."); },
  skip(a) { const i = blockById(a); if (i >= 0) change({blocks: Plan.skip(blocksNow(), i)}, "Left out. That time is yours."); },
  again: () => { if (!locked()) againSheet(); },
  replan(a) { again(a, $("ag-morning") && $("ag-morning").checked, $("ag-light").checked); },
  cameup: () => { if (!locked()) apptSheet("now"); },
  appt: a => { if (!locked()) apptSheet(a); },
  fill(a) { const [id, v] = a.split(":"); $(id).value = v; $(id).focus(); },
  delappt(a) { const s = snapDay(["appts", a]); Store.del("appts", a); closeSheet(); refresh(); toast("Deleted.", () => Store.back(s)); },
  skipappt(a) { const [id, d] = a.split(":"), s = snapDay(["appts", id]), x = Store.one("appts", id); Store.patch("appts", id, {skip: [...(x.skip || []), d]}); closeSheet(); refresh(); toast("Left out on " + shortDay(d) + ".", () => Store.back(s)); },
  clock(a) {
    const [id, k] = a.split(":"), x = Store.one("appts", id), d = today(), was = clockOf(x, d), c = {...was, [k]: Date.now()};
    if (k === "began" && !num(x.there, 0)) c.left = undefined;
    const setClock = v => Store.patch("appts", id, x.weekly ? {clocks: {...(x.clocks || {}), [d]: v}} : {clock: v});
    Feel.tap();
    if (k === "over") return finish(id, was.began ? minOf(was.began) : null, Math.floor(nowMin()), over => setClock({...c, over}));
    setClock(c);
    if (k === "back") { const n = nowMin(), B = bare(), last = [...cur.blocks].reverse().find(b => b.kind === "travel" && b.start <= n + 60 && b.appt === id && b.way === "back"), loc = last && last.to === "base" ? "base" : "home"; const r = Plan.replan(d, B, n, {old: blocksNow(), loc, job: cur.job, rounds: cur.rounds}); change({blocks: r.blocks}, "Good. " + span(Math.round((c.back - (c.left || c.began)) / 6e4)) + " in all. The rest of the day fits again."); }
    refresh();
  },
  ended(a) { const x = world().apptsOn(today()).find(y => y.id === a); patchDay(today(), {asked: {...(rec(today()).asked || {}), ["end-" + a]: true}}); toast(x ? "Good. The day goes on as planned." : "Good."); },
  going(a) { const x = world().apptsOn(today()).find(y => y.id === a), t = new Date(); t.setHours(0, x.start, 0, 0); const o = Store.one("appts", a); Store.patch("appts", a, o.weekly ? {clocks: {...(o.clocks || {}), [today()]: {began: +t}}} : {clock: {began: +t}}); refresh(); toast("Then the clock keeps running and the rest of the day moves."); },
  whereto(a) { const [dest, min] = a.split(":"); ui.after(dest, +min); },
  log: a => { if (!locked()) logSheet(a); },
  quick(a) { const [w, m, b] = a.split(":"); addLog(w, +m, today(), "", b); refresh(); },
  asked(a) { patchDay(today(), {asked: {...(rec(today()).asked || {}), ...Object.fromEntries(a.split("+").map(x => [x, true]))}}); toast("Fine. The next round doesn't know about it."); },
  editlog(a) { const l = Store.one("log", a); openSheet("Change these hours", '<form data-form="editlog"><input type="hidden" id="e-id" value="' + esc(a) + '">' + chips("e-what", "What was it?", [...papers().map(p => [p.id, p.name]), ["job", "Work"]], l.what) + field("e-min", "Minutes, without breaks", input("e-min", "number", l.minutes, 'min="1" max="12000" required')) + field("e-date", "Day", input("e-date", "date", l.date, "required")) + field("e-note", "Note", input("e-note", "text", l.note || "")) + '<div class="acts"><button class="btn gold big">Save</button>' + btn("Delete", "dellog", a) + "</div></form>"); },
  dellog(a) { const s = Store.snap([["log", a]]); Store.del("log", a); closeSheet(); refresh(); toast("Deleted.", () => Store.back(s)); },
  alllogs() { ui.allLogs = true; render(); },
  work(a) { const d = ui.date || firstDay(); if (locked()) return; const now = d === today() && cur && started() ? cur.job : world().jobFor(d); patchDay(d, {work: Math.max(0, Math.min(600, five(Math.round(now / 30) * 30 + +a)))}); },
  sets(a) { const d = ui.date || firstDay(); if (locked()) return; const n = Math.round(Plan.sum(d === today() && started() ? blocksNow() : world().blocks(d), b => b.kind === "paper" ? b.rounds : 0) / 3); patchDay(d, {sets: Math.max(0, Math.min(9, n + +a))}); },
  light() { const d = ui.date || firstDay(); if (!locked()) patchDay(d, {light: !rec(d).light}); },
  auto() { const d = ui.date || firstDay(); patchDay(d, {work: undefined, sets: undefined, light: undefined, wake: undefined, out: undefined, dinnerAt: undefined, sleep: undefined, without: undefined, only: undefined, commute: undefined, pickup: undefined, leave: undefined, own: undefined, modeThere: undefined, modeBack: undefined}); },
  giveday(a) { const [d, m] = a.split(":"); patchDay(d, {work: +m}); toast(fmt(d, {weekday: "long"}) + " takes " + span(+m) + "."); },
  lessweek(a) { const [m, x] = a.split(":"), was = Store.data.settings.weekWork; Store.settings({weekWork: {...(was || {}), [m]: +x}}); refresh(); toast("This week has " + span(+x) + " of work then.", () => Store.settings({weekWork: was})); },
  wayhome(v) { if (locked()) return; const s = snapDay(); patchDay(today(), {modeBack: v, leave: undefined}); toast(wayLine(today()) || "The day is planned again.", () => Store.back(s)); },
  setsFree(a) { Store.settings({setsFree: Math.max(0, Math.min(9, S().setsFree + +a))}); refresh(); },
  setsWork(a) { Store.settings({setsWork: Math.max(0, Math.min(5, S().setsWork + +a))}); refresh(); },
  evenings() { Store.settings({evenings: !S().evenings}); refresh(); },
  setting(a) { Store.settings({[a]: !S()[a]}); refresh(); },
  steps: stepsSheet,
  stepdone(a) { if (locked()) return; const s = Store.one("steps", a); Store.patch("steps", a, {done: today(), doneAt: Date.now()}); refresh(); Feel.done(); hop(); const n = stepNow(s.paper); toast(n ? "One less. Next: " + n.title + "." : "That was the last step.", () => Store.patch("steps", a, {done: undefined, doneAt: undefined})); },
  stepfirst(a) { const s = Store.one("steps", a), f = stepNow(s.paper); Store.patch("steps", a, {order: num(f && f.order, 0) - 1}); stepsSheet(s.paper); refresh(); },
  stepgone(a) { const s = Store.one("steps", a); Store.patch("steps", a, {gone: true}); stepsSheet(s.paper); refresh(); toast("Taken out.", () => Store.patch("steps", a, {gone: undefined})); },
  stuck: stuckSheet,
  task: a => taskSheet(a), addread: a => readSheet(a),
  taskdone(a) { if (locked()) return; Store.patch("tasks", a, {done: Date.now()}); refresh(); Feel.logged(); hop(); toast("Done, and off the list.", () => Store.patch("tasks", a, {done: undefined})); },
  taskopen(a) { Store.patch("tasks", a, {done: undefined}); refresh(); },
  deltask(a) { const s = Store.snap([["tasks", a]]); Store.del("tasks", a); closeSheet(); refresh(); toast("Deleted.", () => Store.back(s)); },
  smaller(a) { if (!locked()) piecesSheet(a); },
  readdone(a) {
    if (locked()) return;
    const r = Store.one("reading", a), s = Store.snap([["reading", a]]), n = num(r.partsRead, 0) + 1, part = num(r.parts, 1) > 1 && n < r.parts;
    Store.patch("reading", a, part ? {partsRead: n} : {state: "read", readOn: today(), partsRead: num(r.parts, 1) > 1 ? r.parts : undefined}); refresh(); Feel.logged(); hop();
    toast(part ? "Part " + n + " of " + r.parts + " is read. The rest waits for you." : "One text less. If you worked on it, write the time down.", () => Store.back(s));
  },
  readopen(a) { Store.patch("reading", a, {state: "open", partsRead: undefined, rank: num((queue()[0] || {}).rank, 1) - 1}); refresh(); },
  readlater(a) { const q = queue(), i = q.findIndex(r => r.id === a), to = q[Math.min(q.length - 1, i + 3)], after = q[i + 4]; if (to && to.id !== a) Store.patch("reading", a, {rank: after ? (num(to.rank, 0) + num(after.rank, 0)) / 2 : num(to.rank, 0) + 1}); refresh(); toast("Moved down a little."); },
  readtop(a) { Store.patch("reading", a, {rank: num((queue()[0] || {}).rank, 1) - 1}); refresh(); toast("That one comes next."); window.scrollTo({top: 0}); },
  readup: a => moveRead(a, -1), readdown: a => moveRead(a, 1),
  readnote(a) { const r = Store.one("reading", a); openSheet(r.author + " (" + r.year + ")", '<form data-form="readnote"><input type="hidden" id="rn-id" value="' + esc(a) + '">' + field("rn", "What do you want to keep from it?", '<textarea id="rn" rows="8">' + esc(r.note || "") + "</textarea>", "Page numbers help later.") + '<button class="btn gold big">Save</button></form>' + (r.cite ? '<p class="hint" style="margin-top:14px">' + esc(r.cite) + "</p>" : "")); },
  delread(a) { const s = Store.snap([["reading", a]]); Store.del("reading", a); closeSheet(); refresh(); toast("Deleted.", () => Store.back(s)); },
  eatday(d) { ui.eat = d; go("dinner"); },
  eat(a) {
    if (locked()) return;
    const [d, id] = from(a), x = Dinners.byId(id), s = choose(d, id);
    refresh(); Feel.done(); hop();
    if (ui.page === "dinner") { window.scrollTo({top: 0}); $("eathead").focus({preventScroll: true}); }
    toast(x.none ? x.n + ". Nobody has to cook " + evening(d) + "." : "Good choice. That is dinner " + evening(d) + ".", () => Store.back(s));
  },
  uneat(d) { if (!locked()) patchDay(d, {dinner: undefined, sent: undefined, got: undefined}); },
  eatagain(d) { patchDay(d, {again: true}); toast("It's back on the list."); },
  passed(d) { if (locked()) return; Store.patch("days", d, {ideas: undefined, passed: [...new Set([...(rec(d).passed || []), ...(rec(d).ideas || [])])].slice(-24)}); refresh(); window.scrollTo({top: 0}); $("eathead").focus({preventScroll: true}); say("Four other ideas."); },
  sendeat(d) { const x = dinnerFor(d); if (x) send(wish(d, x), () => sentNow(d)); },
  async pdfeat(d) {
    const x = dinnerFor(d), p = x && getPdf(x), f = p && (p.file || await p);
    if (!f) return toast("The document needs the internet once. Try it again later.");
    const r = await Pdf.give(f);
    if (r === "sent") sentNow(d);
    toast(r === "sent" ? "Sent." : r === "saved" ? "The document is saved." : r === "again" ? "It's ready now. Tap once more." : "Fine, not now.");
  },
  sendshop() {
    const l = cooking(), own = Store.list("shop").filter(o => !o.done), parts = Dinners.shopping(l).map(s => [s.t, s.items.filter(i => !i.from.every(([d, raw]) => (rec(d).got || []).includes(raw))).map(i => i.t)]).concat([["Something else", own.map(o => o.t)]]).filter(s => s[1].length);
    if (!parts.length) return toast("Everything is ticked already.");
    send("Shopping list\n\n" + parts.map(([h, x]) => h + "\n" + x.map(i => "- " + i).join("\n")).join("\n\n") + (l.length ? "\n\nThe recipes:\n" + l.map(([d, x]) => x.n + ": " + linkTo(x)).join("\n") : ""), () => toast("Done."));
  },
  shopclear() { const s = Store.snap(Store.list("shop").filter(o => o.done).map(o => ["shop", o.id])); s.forEach(x => Store.del("shop", x[1])); refresh(); toast("Taken out.", () => Store.back(s)); },
  rideswap(a) { const d = today(), b = blocksNow().find(x => x.id === a); if (ui.preview) { cur.blocks = cur.blocks.map(x => x.id === a ? {...x, mode: x.mode === "car" ? "public" : "car"} : x); return render(); } if (b) { rideMode(d, b, b.mode === "car" ? "public" : "car"); refresh(); } },
  copystuck(a) { const p = paperOf(a) || {}, s = stepNow(a); copy("I'm working on my paper \"" + (p.name || "") + "\" and I'm stuck." + (p.question ? "\nIts question: " + p.question : "") + (s ? "\nThe step I'm on: " + s.title + (s.detail ? ". " + s.detail : "") : "") + "\nPlease give me one tiny next step that takes two minutes.", "Copied. Paste it into a chat with Claude."); },
  newpaper() { const id = Store.id(); Store.put("papers", id, {name: "New paper", goal: 100, handIn: add(today(), 42), order: papers().length + 1}); refresh(); },
  sound() { Feel.set(!Feel.on); drawMenu(); }, large() { ui.large = !ui.large; look(); saveUI(); drawMenu(); }
};
function moveRead(a, by) { const q = queue(), i = q.findIndex(r => r.id === a), o = q[i + by]; if (!o) return; const x = num(q[i].rank, 0), y = num(o.rank, 0); Store.patch("reading", a, {rank: x === y ? y + by * 0.5 : y}); Store.patch("reading", o.id, {rank: x}); refresh(); }
/* an appointment is over: keep how long it really was, ask where she goes, plan the rest */
function finish(id, began, now, saveClock) {
  const x = world().apptsOn(today()).find(a => a.id === id), blocks = blocksNow(), b = blocks.find(y => y.kind === "appt" && y.appt === id);
  const start = Math.min(began ?? (b ? b.start : now - 30), now - 1), W = world(), place = W.place(today());
  const there = x ? x.there : 0, w = place === "office" || place === "else" ? W.ways(today()) : null, base = !w ? 0 : w.pick !== null && x && x.modeBack === "public" ? w.bus : w.car;
  const left = cur.job - Plan.sum(Plan.until(blocks, id, start, now), y => (y.kind === "job" || (y.kind === "appt" && y.job)) ? y.end - y.start : 0);
  ui.after = (dest, min) => {
    const typed = $("fin") ? toMin($("fin").value) : null, end = typed !== null && typed > start && typed < now ? typed : now;
    const loc = there > 0 ? "out" : Plan.locAt(blocks, Math.max(0, start - 1)), past = Plan.until(blocks, id, start, end);
    if (now - end >= 5) past.push({id: "free-" + end + "x", kind: "free", start: end, end: now, where: there > 0 ? "out" : past[past.length - 1].where, why: "gift"});
    const r = Plan.replan(today(), bare(), now, {old: blocks, past, loc, to: there > 0 ? dest : undefined, travel: there > 0 ? min : undefined, mode: x && x.modeBack, notes: there > 0 ? id : undefined, job: cur.job, rounds: cur.rounds});
    const over = new Date(); over.setHours(0, Math.floor(end), 0, 0);
    closeSheet(); saveClock(+over); change({blocks: r.blocks}, "The rest of your day is planned again."); Feel.done(); lastUnit = null; go("now");
  };
  const took = now - start, d = x ? now - x.end : 0, head = "It took " + span(took) + ". " + (d > 4 ? "That is " + span(d) + " later than planned." : d < -4 ? "That is " + span(-d) + " earlier than planned." : "Just as planned.");
  if (!(there > 0) && d < 20) return ui.after("", 0);
  const ended = d >= 20 ? field("fin", "It ended at", input("fin", "time", hhmm(Math.floor(now))), "Change it if the clock ran on for too long.") : "";
  if (!(there > 0)) return openSheet("Is it over?", "<p>" + head + "</p>" + ended + '<div class="acts">' + btn("Yes, go on with the day", "whereto", ":0", "gold big") + "</div>");
  openSheet("Where are you going now?", "<p>" + head + "</p>" + ended + '<div class="acts" style="flex-direction:column">' + (base && left >= 30 ? btn("Back " + (place === "else" ? "to " + esc(rec(today()).placeName || "the other place") : "to work") + ", " + there + " min", "whereto", "base:" + there, "gold") : "") + btn("Home, " + Math.max(there, base) + " min", "whereto", "home:" + Math.max(there, base), base && left >= 30 ? "soft" : "gold") + btn("I'm already at home", "whereto", "home:0") + "</div>");
}
const val = id => ($(id) ? $(id).value.trim() : ""), pick = n => { const x = sheet.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : ""; };
const FORM = {
  shop() { const x = val("sh-new"); if (!x) return; Store.put("shop", Store.id(), {t: x.slice(0, 120), at: Date.now()}); $("sh-new").value = ""; refresh(); $("sh-new").focus(); say(x + " is on the list."); },
  pickday() { const d = val("pd"), f = val("pd-for"); if (!d) return; closeSheet(); if (f === "chg") return ACT.chgday(d); told(longDay(d)); },
  picktime() { const m = toMin(val("ptime")); if (m === null) return; closeSheet(); told(hm(m)); },
  log() { const early = val("l-early"), m = +val("l-min") * (early ? 60 : 1); if (!(m > 0)) return; closeSheet(); addLog(pick("l-what"), m, early ? add(S().papersStart, -1) : val("l-date") || today(), val("l-note"), val("l-block")); refresh(); },
  editlog() { Store.patch("log", val("e-id"), {what: pick("e-what"), minutes: Math.round(+val("e-min")), date: val("e-date"), note: val("e-note") || undefined}); closeSheet(); refresh(); toast("Changed."); },
  appt() {
    const id = val("a-id"), was = id ? Store.one("appts", id) : {}, s = toMin(val("a-start")); if (s === null) return;
    const b = {...was, title: val("a-title") || "Appointment", date: val("a-date"), start: hm(s), minutes: Math.max(5, +val("a-min") || 60), there: Math.max(0, +val("a-there") || 0), back: val("a-back") === "" ? undefined : +val("a-back"), mode: pick("a-mode"), modeThere: undefined, modeBack: undefined, job: pick("a-job") === "1", paper: pick("a-job").startsWith("p:") ? pick("a-job").slice(2) : undefined, place: val("a-place") || undefined, weekly: $("a-weekly").checked || undefined, at: Date.now()};
    const nid = id || Store.id(), snap = snapDay(["appts", nid]); Store.put("appts", nid, b); closeSheet(); refresh(); Feel.tap();
    toast(b.title + ", " + longDay(b.date) + " at " + b.start + ". The day around it is planned.", () => Store.back(snap));
  },
  task() { const id = val("t-id") || Store.id(), was = Store.one("tasks", id) || {order: Date.now()}, home = pick("t-area") === "home", every = [...sheet.querySelectorAll('input[name="t-every"]:checked')].map(x => +x.value); Store.put("tasks", id, {...was, title: val("t-title"), minutes: +val("t-min") || 30, dread: +pick("t-dread") || 0, area: home ? "home" : "job", every: home && every.length ? every : undefined, date: home && !every.length ? val("t-due") || today() : undefined, due: home ? undefined : val("t-due") || undefined}); closeSheet(); refresh(); toast("On the list."); },
  substeps() {
    const id = val("ss-id"), t = Store.one("tasks", id), known = [...(t.steps || []), ...Words.pieces(t.title)];
    const l = val("ss").split("\n").map(s => s.trim()).filter(Boolean).slice(0, 12).map((x, i) => { const k = known.find(y => y.t === x); return {t: x.slice(0, 200), m: k ? k.m : i ? 10 : 2, ...(k && k.done ? {done: true} : {})}; });
    Store.patch("tasks", id, {steps: l.length ? l : undefined}); closeSheet(); refresh(); Feel.tap(); if (l.length) toast("Now it has " + l.length + (l.length === 1 ? " small step." : " small steps."), () => Store.patch("tasks", id, {steps: t.steps}));
  },
  step(f) { const id = f.dataset.id, s = stepNow(id); Store.put("steps", Store.id(), {paper: id, title: val("st-new"), hours: 1, kind: "write", order: num(s && s.order, 1) - 1}); stepsSheet(id); refresh(); },
  readnote() { Store.patch("reading", val("rn-id"), {note: val("rn") || undefined}); closeSheet(); refresh(); toast("Kept."); },
  read() {
    const id = val("r-id"), was = id ? Store.one("reading", id) : {}, q = queue().filter(r => r.id !== id), last = pick("r-where") === "last";
    const b = {...was, paper: pick("r-paper"), author: val("r-author"), year: val("r-year"), title: val("r-title"), what: val("r-what"), minutes: +val("r-min") || 30, link: safeLink(val("r-link"))};
    if (id) { Store.put("reading", id, b); closeSheet(); refresh(); return toast("Changed."); }
    const nid = Store.id();
    Store.put("reading", nid, {...b, state: "open", added: today(), rank: last ? num((q[q.length - 1] || {}).rank, 0) + 1 : num((q[0] || {}).rank, 1) - 1}); closeSheet(); refresh();
    toast(last ? "At the end of the list." : "On top of the list.", () => Store.del("reading", nid));
  }
};
const CHANGE = {
  daytime(v, el) { const m = toMin(v), d = ui.date || firstDay(), k = el.dataset.key; if (m === null || locked()) return; patchDay(d, {[k]: m, ...(k === "pickup" ? {modeBack: "car"} : k === "leave" && rec(d).modeBack === "car" ? {modeBack: undefined} : {})}); toast(nearDay(d) + " is planned again."); },
  got(v, el) { for (const x of v.split("||")) { const i = x.indexOf("|"), d = x.slice(0, i), raw = x.slice(i + 1), l = new Set(rec(d).got || []); if (el.checked) l.add(raw); else l.delete(raw); Store.patch("days", d, {got: [...l]}); } refresh(); Feel.tap(); },
  own(v, el) { Store.patch("shop", v, {done: el.checked || undefined}); refresh(); Feel.tap(); },
  place: v => { const d = ui.date || firstDay(); setPlace(d, v); },
  placeName: v => patchDay(ui.date || firstDay(), {placeName: v}), travel: v => patchDay(ui.date || firstDay(), {travel: Math.max(0, +v || 0)}),
  mode(v, el) { if (locked()) return; const d = ui.date || firstDay(), back = el.name === "modeBack"; const bl = d === today() && started() ? blocksNow() : world().blocks(d), b = bl.find(x => x.kind === "travel" && !x.appt && (back ? x.to === "home" : x.to === "base")); if (back && world().ways(d).pick !== null) { patchDay(d, {modeBack: v, leave: undefined}); toast(wayLine(d) || nearDay(d) + " is planned again."); return; } rideMode(d, b || {to: back ? "home" : "base"}, v); refresh(); },
  waitday(v, el) { const l = new Set(S().waitDays || []); if (el.checked) l.add(+v); else l.delete(+v); Store.settings({waitDays: [...l].sort()}); refresh(); toast("Changed. These days are planned again."); },
  pickup(v) { Store.settings({pickup: toMin(v) ?? undefined}); refresh(); toast("Changed. Every work day is planned again."); },
  ride(v, el) { const id = el.name.slice(5), d = ui.date || firstDay(), b = (d === today() && started() ? blocksNow() : world().blocks(d)).find(x => x.id === id); if (b && !locked()) { rideMode(d, b, v); refresh(); } },
  step(v, el) { Store.patch("steps", v, {done: el.checked ? today() : undefined, doneAt: el.checked ? Date.now() : undefined}); refresh(); if (el.checked) Feel.tap(); },
  substep(v, el) { const t = Store.one("tasks", el.dataset.id); Store.patch("tasks", el.dataset.id, {steps: t.steps.map((s, i) => i === +v ? {...s, done: el.checked || undefined} : s)}); refresh(); Feel.tap(); },
  used(v, el) { Store.patch("reading", v, {used: el.checked || undefined}); refresh(); },
  mins(v) { ui.minutes = +v; render(); },
  apnote(v, el) { if (!ui.preview) Store.patch("appts", el.dataset.id, {note: v || undefined}); },
  time(v, el) { const m = toMin(v); if (m !== null) { Store.settings({[el.dataset.key]: m}); refresh(); toast("Changed. Every day is planned again."); } },
  number(v, el) { if (v === "") return; const div = +el.dataset.div || 1; Store.settings({[el.dataset.key]: Math.round(+v * div)}); refresh(); toast("Changed. Every day is planned again."); },
  textset(v, el) { if (el.dataset.key === "papersStart" && !v) return; Store.settings({[el.dataset.key]: v || undefined}); refresh(); },
  commuteMode(v) { Store.settings({commuteMode: v}); refresh(); },
  workday(v, el) { const l = new Set(S().workDays); if (el.checked) l.add(+v); else l.delete(+v); Store.settings({workDays: [...l].sort()}); refresh(); toast("Changed. The weeks are planned again."); },
  paper(v, el) { if (!v) return; Store.patch("papers", el.dataset.id, {[el.dataset.key]: el.dataset.key === "goal" ? Math.max(1, +v) : v}); refresh(); toast("Changed. Every day is planned again."); }
};
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"), f = el && !el.disabled && ACT[el.dataset.act];
  if (!f) return;
  f(el.dataset.arg, el, e);
});
document.addEventListener("change", e => { const el = e.target.closest("[data-change]"); if (el) CHANGE[el.dataset.change](el.value, el); });
document.addEventListener("input", e => { const el = e.target; if (el.dataset.input === "when") { ui.preview.min = +el.value; lastUnit = null; tick(true); } if (el.id === "told") { ui.draft = el.value; grow(el); } });
document.addEventListener("submit", e => { const f = e.target.closest("[data-form]"); if (f) { e.preventDefault(); FORM[f.dataset.form](f); } });
/* the box for writing gets higher with what is in it */
document.addEventListener("mousedown", e => { if (e.target.closest(".sendbtn")) e.preventDefault(); });      // the keyboard of the phone stays open
const grow = el => { el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight + 5, 160) + "px"; };
document.addEventListener("keydown", e => { if (e.target.id === "told" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("tellform").requestSubmit(); } });
const pet = () => { hop(); Feel.pet(); };
$("cat").addEventListener("click", pet);
$("cat").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pet(); } });

/* ══ 7 the talk with him ══
   tell.js understands, this part does it and answers. ui.talk is the list of messages, and it is kept on the phone:
     {i, at, me} or {i, at, done: [{t, d}], text, rows: [[time, title]], opts: [[label, act, arg]], links, day, edit, snap}
   ui.ask is what he has just asked, {want, have}, and ui.about the appointment they last talked about, {id, date, at} */
const TALK = UI + "-talk";
{
  const o = load(TALK, null);
  if (o && Array.isArray(o.list)) {
    const last = o.list[o.list.length - 1], still = last && Date.now() - last.at < 4 * 36e5;
    ui.talk = o.list; ui.n = num(o.n, 0); ui.ask = still && o.ask || null; ui.about = still && o.about || null;
    ui.talk.forEach(m => { if (m !== last || !still) delete m.opts; });
  }
}
const keepTalk = () => keep(TALK, {n: ui.n, about: ui.about, ask: ui.ask && {...ui.ask, have: {...ui.ask.have, snap: undefined}}, list: ui.talk.slice(-80).map(({snap, ...m}) => m)});
const post = m => { m.i = ++ui.n; m.at = Date.now(); ui.talk.push(m); return m; };
/* the buttons of older messages go away, so there is only ever one question */
function hush() { ui.talk.forEach(m => { delete m.opts; }); ui.talk.filter(m => m.snap).slice(0, -2).forEach(m => { delete m.snap; }); if (ui.talk.length > 80) ui.talk = ui.talk.slice(-80); }
const down = () => { if (ui.page === "chat") window.scrollTo(0, document.documentElement.scrollHeight); };
/* he says something and it is shown at once */
function reacts(list, mine) { hush(); if (mine) post({me: mine}); for (const m of [].concat(list)) if (m) post(m); refresh(); keepTalk(); down(); }

const HINT = {pickup: "At 18:00", leave: "At 15:00", bus: "45 minutes", work: "4 hours", title: "Dentist", date: "Friday", start: "At 3", minutes: "One hour", there: "20 minutes", late: "20 minutes", wake: "At 8"};
const alive = () => started() && !empty() && current().b.kind !== "sleep";
/* sentences that are only a question or the beginning of one, so nothing happens by accident */
const examples = () => ["Add something", "Change something", "What's on " + fmt(firstDay(), {weekday: "long"}) + "?", "What's for dinner?", "What can I say?"];
const shortcuts = () => alive() ? ["Add something", "I'm running late", "Plan the rest again", "What's on tomorrow?"] : ["Add something", "Change something", "What's on " + fmt(firstDay() === today() ? add(today(), 1) : firstDay(), {weekday: "long"}) + "?", "What's for dinner?"];
function talkList() {
  const day = m => Plan.key(new Date(m.at)), more = new Set(ui.talk.map(day)).size > 1; let was = null;
  return list(ui.talk, m => { const k = day(m), h = more && k !== was ? '<p class="when" data-k="w' + k + '">' + esc(nearDay(k)) + "</p>" : ""; was = k; return h + message(m); });
}
function message(m) {
  if (m.me) return '<div class="say me" data-k="m' + m.i + '"><span class="sr">You: </span>' + esc(m.me) + "</div>";
  const row = b => b ? '<div class="moves">' + b + "</div>" : "";
  return '<div class="say cat1" data-k="m' + m.i + '"><span class="sr">Bubutchki: </span>' + list(m.done || [], x => "<p><b>" + esc(x.t) + "</b>" + (x.d ? "<br>" + esc(x.d) : "") + "</p>")
    + (m.text ? list(m.text.split("\n"), x => "<p>" + esc(x) + "</p>") : "") + (m.rows ? '<ol class="gist">' + list(m.rows, ([s, x]) => '<li><span class="t">' + s + "</span><span>" + esc(x) + "</span></li>") + "</ol>" : "")
    + row(list(m.opts || [], ([x, a, v]) => btn(esc(x), a, v, "slim"))) + row(list(m.links || [], ([x, u]) => '<a class="btn slim gold" href="' + esc(u) + '">' + esc(x) + "</a>"))
    + row((m.day ? btn("Open " + (nearDay(m.day) === longDay(m.day) ? fmt(m.day, {weekday: "long"}) : nearDay(m.day).toLowerCase()), "day", m.day, "slim") : "") + (m.edit && Store.one("appts", m.edit) ? btn("Change", "appt", "id:" + m.edit, "slim") : "") + (m.snap ? btn("Undo", "undotalk", m.i, "slim") : "")) + "</div>";
}

/* what an appointment looks like now: day, time, when to leave, and whether something else is in the way */
const dayBlocks = d => d === today() && started() ? blocksNow() : world().blocks(d);
function clash(id, d) {
  const l = world().apptsOn(d), a = l.find(x => x.id === id);
  for (const b of a ? l : []) {
    if (b.id === id) continue;
    if (a.start < b.end && b.start < a.end) return " Careful, it overlaps with " + b.title + ", " + hm(b.start) + " to " + hm(b.end) + ".";
    const [x, y] = a.start < b.start ? [a, b] : [b, a];
    if (y.there > 0 && y.start - x.end < y.there) return " Careful, between " + x.title + " and this are only " + span(y.start - x.end) + ", and the way takes " + span(y.there) + ".";
  }
  return "";
}
function apptLine(id, date) {
  const x = Store.one("appts", id), d = date || x.date, go = dayBlocks(d).find(b => b.kind === "travel" && b.appt === id && b.way === "there"), s = toMin(x.start);
  return {t: x.title, d: longDay(d) + ", " + hm(s) + " to " + hm(s + num(x.minutes, 60)) + (x.weekly ? ", every week" : "") + (go ? ". You leave at " + hm(go.start) : "") + "." + clash(id, d)};
}
/* does what he understood. Every change can be undone */
function act(actions) {
  const snap = snapDay(), done = [], out = {};
  const hold = (col, id) => { if (!snap.some(x => x[0] === col && x[1] === id)) snap.push(...Store.snap([[col, id]])); };
  const okDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(Plan.day(d)) ? d : null;
  const anew = () => { memo = bareMemo = null; settle(); };
  for (const a of actions) {
    const d = okDate(a.date), here = (some, x) => { hold("days", d); Store.patch("days", d, some); anew(); done.push({t: longDay(d), d: typeof x === "function" ? x() : x}); out.day = d; };
    if (a.do === "appt" && d && toMin(a.start) !== null) {
      const title = String(a.title || "Appointment").slice(0, 160), same = Store.list("appts").find(x => x.date === d && toMin(x.start) === toMin(a.start) && String(x.title).toLowerCase() === title.toLowerCase());
      if (same) { done.push({t: same.title, d: "That one is already in. " + apptLine(same.id).d}); out.edit = same.id; out.day = d; continue; }
      const id = Store.id(); hold("appts", id);
      const b = {title, date: d, start: hm(toMin(a.start)), minutes: Math.max(5, Math.min(900, num(a.minutes, 60))), there: Math.max(0, Math.min(300, num(a.there, 0))), job: a.job !== false && !a.paper, at: Date.now()};
      if (["car", "public"].includes(a.mode)) b.mode = a.mode; if (a.place) b.place = String(a.place).slice(0, 160); if (a.weekly) b.weekly = true; if (a.paper && paperOf(a.paper)) b.paper = a.paper;
      Store.put("appts", id, b); anew();
      done.push(apptLine(id));
      out.edit = id; out.day = d; out.ask = {id, len: !!a.guessed, way: num(a.there, null) === null};
    } else if (a.do === "place" && d && ["office", "home", "else", "off"].includes(a.place)) {
      const some = {place: a.place}; if (a.placeName) some.placeName = String(a.placeName).slice(0, 80);
      here(some, ({office: "At work", home: "At home", else: "At " + (some.placeName || "another place"), off: "Day off"})[a.place] + ". The day is planned again.");
    } else if (a.do === "mode" && d && ["car", "public"].includes(a.mode)) {
      hold("days", d);
      if (a.own && a.mode === "car") Store.patch("days", d, {own: true, modeThere: undefined, modeBack: undefined}); else { if (rec(d).own) Store.patch("days", d, {own: undefined}); rideMode(d, null, a.mode); }
      anew();
      done.push({t: longDay(d), d: (a.own ? "You have the car. " : a.mode === "car" ? "By car, nothing to read. " : "Public transport both ways. The next text waits for you. ") + (world().ways(d).pick === null && !a.own ? "" : wayLine(d))}); out.day = d;
    } else if (a.do === "ride" && d && ["car", "public"].includes(a.mode)) {
      // picked up, or not: only the way home
      const usual = num(S().pickup, null), at = num(a.at, null) !== null ? Math.max(0, Math.min(1380, five(+a.at))) : num(rec(d).pickup, usual), W = world();
      here(a.mode === "car" ? {modeBack: "car", pickup: at === usual && W.place(d) === "office" ? undefined : at, leave: undefined, own: undefined} : {modeBack: "public", pickup: undefined, own: undefined}, () => (wayLine(d) || "There is no way home left on this day.") + (a.mode === "car" ? " Until then everything happens at work." : queue().length ? " The next text waits for you on the way." : ""));
    } else if (a.do === "leave" && d && num(a.at, null) !== null) {
      here({leave: Math.max(0, Math.min(1380, five(+a.at))), modeBack: a.mode === "public" ? "public" : rec(d).modeBack === "car" ? undefined : rec(d).modeBack}, () => (wayLine(d) || "There is no way home left on this day.") + " The rest is planned around it.");
    } else if (a.do === "always") {
      // not only for one day
      const some = {}, m = k => num(a[k], null) === null ? null : Math.max(0, Math.min(1435, five(+a[k]))), say = (t, d) => done.push({t, d}), was = S().waitDays || []; hold("settings", null);
      if (["car", "public"].includes(a.mode)) some.commuteMode = a.mode;
      if (a.wait) some.waitDays = a.wait === "all" ? [0, 1, 2, 3, 4, 5, 6] : a.wait === "none" ? [] : [0, 1, 2, 3, 4, 5, 6].filter(i => (was.includes(i) || (a.wait.add || []).includes(i)) && !(a.wait.drop || []).includes(i));
      if (a.pickup === null) Object.assign(some, {pickup: undefined, commuteMode: "public"}); else if (m("pickup") !== null) some.pickup = m("pickup");
      for (const [k, t, x] of [["dinner", "Dinner", "Around "], ["wake", "Getting up", "At "], ["outBy", "Out of the door", "By "], ["sleep", "Bedtime", "Asleep at "]]) if (m(k) !== null) { some[k] = m(k); say(t, x + hm(some[k]) + " from now on."); }
      for (const k of ["commute", "commutePublic"]) if (m(k) !== null) some[k] = Math.max(5, Math.min(300, m(k)));
      Store.settings(some); anew();
      const s = S(), bus = span(num(s.commutePublic, s.commute)), next = [0, 1, 2, 3, 4, 5, 6, 7].map(i => add(firstDay(), i)).find(k => world().place(k) === "office" && wayLine(k));
      if (a.pickup === null) say("The way home", "Nobody picks you up any more. Both ways are by public transport now, " + bus + ".");
      else if (num(some.pickup, null) !== null) { say("The way home", "Before " + hm(some.pickup) + " it's public transport, " + bus + ", with something to read. From " + hm(some.pickup) + " on you get picked up."); if (!a.wait && !was.length) out.text = "I plan the early way home. When you'd rather wait for the car, say it like this: picked up on " + fmt(next || firstDay(), {weekday: "long"}) + "."; }
      else if (some.commutePublic !== undefined) say("Public transport", bus + " from now on.");
      if (a.wait) {
        // only the days that matter: the usual work days, and the ones that were just named
        const l = some.waitDays.filter(i => s.workDays.includes(i) || (a.wait.add || []).includes(i)), names = [1, 2, 3, 4, 5, 6, 0].filter(i => l.includes(i)).map(i => fmt(add("2027-01-03", i), {weekday: "long"}) + "s"), at = num(s.pickup, null), late = [...Array(21).keys()].map(i => add(firstDay(), i)).find(k => dayBlocks(k).some(b => b.pickup));
        say("The way home", !l.length ? "I plan the early way home on every work day." : (s.workDays.every(i => l.includes(i)) ? "On every work day" : "On " + (names.length > 1 ? names.slice(0, -1).join(", ") + " and " : "") + names[names.length - 1]) + " you wait" + (at === null ? "" : " until " + hm(at)) + " and get picked up. Work and papers happen at work until then.");
        if (l.length && late) out.text = "When you'd rather go earlier on one of these days, say it like this: public transport home on " + fmt(late, {weekday: "long"}) + ".";
      }
      if (some.commuteMode && a.pickup !== null) say("The way to work", (some.commuteMode === "car" ? "By car" : "By public transport") + " from now on.");
      if (some.commute !== undefined) say(num(s.pickup, null) === null ? "The way to work" : "In the car", span(some.commute) + " from now on.");
      if (next && ("pickup" in a || a.wait || a.mode || some.commute !== undefined || some.commutePublic !== undefined)) { done.push({t: longDay(next), d: wayLine(next)}); out.day = next; }
      if (num(some.pickup, null) !== null && num(s.commutePublic, null) === null) out.bus = true;
    } else if (a.do === "work" && d) { const m = five(Math.min(720, num(a.minutes, 0))); here({work: m}, m ? span(m) + " of work." : "No work on this day. The other days take it over."); }
    else if (a.do === "sets" && d) {
      if (d < S().papersStart) { out.text = "The papers start on " + longDay(S().papersStart) + ". Before that I don't plan them."; continue; }
      const was = Plan.sum(dayBlocks(d), paperMin), hours = Math.max(0, Math.min(9, Math.round((a.by ? was + a.by : num(a.minutes, 0)) / 60)));
      here({sets: hours}, () => { const is = Plan.sum(dayBlocks(d), paperMin); return hours === 0 ? "No papers on this day." : is < hours * 60 - 10 ? "More than " + span(is) + " for the papers doesn't fit into this day." : span(is) + " for the papers."; });
    } else if (a.do === "times" && d) {
      const some = {}, said = []; for (const [k, x] of [["wake", "Up at "], ["out", "Out of the door by "], ["dinnerAt", "Dinner at "], ["sleep", "Asleep at "]]) if (num(a[k], null) !== null) { some[k] = Math.max(0, Math.min(1435, +a[k])); said.push(x + hm(some[k])); }
      here(some, said.join(". ") + ". The day is planned again.");
    } else if (a.do === "without" && d) {
      const c = Store.one("tasks", a.what);
      if (c) { hold("tasks", a.what); Store.patch("tasks", a.what, {doneOn: [...(c.doneOn || []), d]}); anew(); done.push({t: longDay(d), d: c.title + " is left out."}); out.day = d; }
      else here({without: [...new Set([...(rec(d).without || []), a.what === "language" ? "language" : "home"])]}, a.what === "language" ? "No language on this day." : "No household on this day.");
    } else if (a.do === "commute" && d) { const m = Math.max(5, Math.min(300, five(num(a.minutes, 30)))); here({commute: m}, () => "The way to work takes " + span(m) + " on this day." + (world().place(d) === "office" ? "" : " But so far you are not at work on this day.")); }
    else if (a.do === "only" && d && paperOf(a.paper)) here({only: a.paper}, () => { const m = Plan.sum(dayBlocks(d), b => b.paper === a.paper ? paperMin(b) : 0); return "Only " + paperOf(a.paper).name + ". " + (m ? span(m) + " for it, and the other paper has its turn on the other days." : "But there is no paper time on this day yet."); });
    else if (a.do === "light" && d) here({light: true}, "Lighter now. Half of the paper time is gone from it.");
    else if (a.do === "late") {
      const r = alive() && lateBy(Math.max(5, Math.min(300, five(num(a.minutes, 10)))));
      if (r) { hold("days", today()); cur = {...cur, blocks: r.blocks}; store(); done.push({t: "Everything moves back a little", d: "Appointments stay where they are." + r.how}); out.day = today(); }
      else out.text = "Nothing is running right now, so nothing can be late.";
    } else if (a.do === "log" && (a.what === "job" || paperOf(a.what)) && num(a.minutes, 0) > 0) {
      const id = Store.id(), k = d || today(), near = nearDay(k); hold("log", id);
      Store.put("log", id, {what: a.what, minutes: Math.min(1440, Math.round(+a.minutes)), date: k, at: Date.now()}); memo = null;
      done.push({t: big(what(a.what)) + ", " + span(+a.minutes), d: "Written down for " + (/^(Today|Yesterday|Tomorrow)$/.test(near) ? near.toLowerCase() : near) + ". " + (a.what === "job" ? span(world().week(k).done) + " this week." : span(world().logged(a.what)) + " in all.")}); Feel.logged();
    } else if (a.do === "task" && a.title) {
      const id = Store.id(), home = a.area === "home", k = d || today(); hold("tasks", id);
      Store.put("tasks", id, {title: String(a.title).slice(0, 300), minutes: Math.max(5, Math.min(600, num(a.minutes, 30))), dread: 0, area: home ? "home" : "job", ...(home ? {date: k} : d ? {due: d} : {}), order: Date.now()}); anew();
      const b = home && dayBlocks(k).find(x => x.chore === id);
      done.push({t: String(a.title), d: home ? b ? longDay(k) + ", " + hm(b.start) + " to " + hm(b.end) + "." : lives(k) ? longDay(k) + " is full, so there is no room for it yet. Give me a fixed time, or make the day lighter." : longDay(k) + "." : "On your work list" + (d ? ", until " + longDay(d) : "") + "."}); out.task = id; if (home) out.day = k;
    } else if (a.do === "shop") {
      for (const x of a.items || []) { const id = Store.id(); hold("shop", id); Store.put("shop", id, {t: big(String(x)).slice(0, 120), at: Date.now()}); }
      done.push({t: "On the shopping list", d: (a.items || []).join(", ") + "."});
    }
  }
  anew();
  if (!done.length) return {text: out.text || "That didn't change anything."};
  // two things about the same day are one answer
  return {...out, snap, done: done.reduce((l, x) => { const y = l[l.length - 1]; if (y && y.t === x.t && y.d && x.d) l[l.length - 1] = {t: x.t, d: y.d + " " + x.d}; else l.push(x); return l; }, [])};
}

/* ── questions and answers ── */
const asks = (want, have, text, opts, more) => { ui.ask = {want, have}; return {...(more || {}), text, opts}; };
const saying = (l, f) => l.map(x => [f ? f(x) : x, "say", f ? f(x) : x]);
const dayName = d => d === today() ? "Today" : d === add(today(), 1) ? "Tomorrow" : fmt(d, {weekday: "short"}) + " " + Number(d.slice(8));
const daysAhead = () => [0, 1, 2, 3, 4, 5, 6].map(i => add(today(), i)).map(d => [dayName(d), "say", d <= add(today(), 1) ? dayName(d) : longDay(d)]);
/* something goes into the plan. What is missing he asks for, one thing after the other */
function book(h) {
  if (h.end && num(h.start, null) !== null) { h = {...h, minutes: h.end > h.start ? h.end - h.start : h.minutes}; delete h.end; }
  if (!h.title) return asks("title", h, h.end ? "What are you doing on " + longDay(h.date) + " until " + hm(h.end) + "?" : h.date ? "What should go onto " + longDay(h.date) + (num(h.start, null) !== null ? " at " + hm(h.start) : "") + "?" : "What is it? For example: dentist.", [["Use a form instead", "appt", h.date || firstDay()]]);
  if (!h.date) return asks("date", h, h.title + ". Which day?", [...daysAhead(), ["Another day", "pickday", ""]]);
  if (num(h.start, null) === null) return asks("start", h, h.title + ", " + longDay(h.date) + ". At what time?", [...saying([540, 600, 660, 780, 840, 900, 960, 1080].filter(m => h.date !== today() || m > nowMin()), hm), ["Another time", "picktime", ""], ["Find a time for me", "say", "Any time"]]);
  return after(act([{do: "appt", title: h.title, date: h.date, start: hm(h.start), minutes: num(h.minutes, null) ?? undefined, guessed: !h.minutes, there: h.there, job: h.job, weekly: h.weekly, mode: h.mode, paper: h.paper}]));
}
/* an appointment is in: how long is it, and how far? */
function after(r) {
  const q = r.ask; delete r.ask;
  if (r.edit) ui.about = {id: r.edit, date: r.day, at: Date.now()};
  if (r.bus) { delete r.bus; const {text, ...rest} = r; return asks("bus", {}, "How many minutes does public transport take?", saying([30, 40, 45, 50, 60], m => m + " min"), rest); }
  if (!q || !(q.len || q.way)) return r;
  const have = {id: q.id, date: r.day, way: q.way, snap: r.snap};
  return q.len ? askLen(have, {done: r.done, snap: r.snap}) : askWay(have, {done: r.done, snap: r.snap});
}
const askLen = (have, more) => asks("minutes", have, "How long does it take?", saying([30, 45, 60, 90, 120], m => span(m)), more);
const askWay = (have, more) => asks("there", have, "How many minutes is the way there?", [["No way there", "say", "None"], ...saying([15, 30, 45, 60], m => m + " min")], more);
const isIn = (have, more) => ({done: [apptLine(have.id, have.date)], day: have.date, edit: have.id, snap: have.snap, ...(more || {})});
/* she says something else instead of answering: a question, a change, or a whole new sentence with a day, a time and a name */
function other(t, C, q) {
  const l = Tell.read(t, {...C, about: null}), x = l[0], a = x.sure && x.actions && x.actions[0];
  if (q.want !== "title" && a && a.do === "appt" && x.named && !x.loose && String(a.title).toLowerCase() !== String((q.have || {}).title || "").toLowerCase()) return true;
  return l.length > 1 || (x.sure && !!(x.crisis || x.hard || x.cancel || x.undo || x.help || x.again || x.clock || x.count || x.now || x.week || x.time || x.shopping || x.pause || x.hours || x.swap || x.go || x.due || x.read || x.send || x.workday || x.home || x.pickup || x.leaves || x.riding || (x.actions && ["ride", "leave", "always"].includes(x.actions[0].do)) || (x.actions && x.actions[0].do !== "appt" && /^(?:i|ich|no|skip|get|leave|dinner|running|remind|cancel)\b/i.test(t) && t.split(/\s+/).length > 2)));
}
/* the answer to his question. null when it is about something else */
function reply(q, t, C) {
  const h = q.have || {}, yes = /^(?:yes|yeah|yep|sure|ok|okay|ja|genau|please|do it|move|versch)/i.test(t), no = /^(?:no|nope|nein|not|another|it['’]?s another|new|a second|ein(?:e)? ander|neu)/i.test(t);
  if (q.want === "twin") return no ? after(act([{do: "appt", title: h.title, date: h.to.date, start: hm(h.to.start ?? toMin(h.was)), minutes: h.to.minutes, guessed: !h.to.minutes, there: h.to.there, job: h.job}])) : yes ? moveTo(h.id, h.date, h.to) : null;
  if (q.want === "go") return yes || no || /work|stay|bleib|arbeit/i.test(t) ? restart({...h, go: /work|arbeit/i.test(t) ? true : yes}) : null;
  if (q.want === "to") return /home|zu ?hause|heim/i.test(t) ? restart({...h, to: "home"}) : /work|arbeit|büro|office|there/i.test(t) ? restart({...h, to: "base"}) : null;
  if (q.want === "eat") return pickEat(h, t);
  if (q.want === "log") {
    if (/\d/.test(t)) return null;                                      // that is a new sentence with its own hours
    const low = t.toLowerCase(), p = papers().find(p => [p.name, p.short, ...(p.words || [])].filter(Boolean).some(w => low.includes(String(w).toLowerCase()))), id = p ? p.id : /\b(?:work|job|office|arbeit)\b/.test(low) ? "job" : null;
    return id ? act([{do: "log", what: id, minutes: h.minutes, date: h.date}]) : /^(?:none|neither|nothing|something else|no|never ?mind|stop|nichts|keins)\b/.test(low) ? {text: "Fine. Then I don't write it down."} : null;
  }
  if (other(t, C, q)) return null;
  if (q.want === "wake") { const l = Tell.read("get up at " + t.replace(/^(?:at|um)\s+/i, "") + " on " + shortDay(h.date), C); return l.length === 1 && l[0].actions && l[0].actions[0].do === "times" ? act([{...l[0].actions[0], date: h.date}]) : null; }
  const a = Tell.answer(["late", "work", "bus"].includes(q.want) ? "minutes" : ["pickup", "leave"].includes(q.want) ? "start" : q.want, t, C);
  if (!a) return null;
  if (a.stop) return {text: h.id ? "Fine. It stays as it is." : "Fine. Forget it."};
  if (q.want === "work") return act([{do: "work", date: h.date, minutes: a.minutes || 240}, ...(h.then ? [h.then] : [])]);
  if (q.want === "bus") return after(act([{do: "always", commutePublic: a.minutes || 45}]));
  if (["pickup", "leave"].includes(q.want)) return num(a.start, null) === null ? null : h.wait ? after(act([{do: "always", pickup: a.start < 540 ? a.start + 720 : a.start, wait: h.wait}])) : homeward({...(q.want === "pickup" ? {do: "ride", mode: "car"} : {do: "leave"}), date: h.date, at: a.start < 540 ? a.start + 720 : a.start});
  if (q.want === "late") return act([{do: "late", minutes: a.minutes || 10}]);
  if (q.want === "loc") return restart({...h, loc: a.loc});
  if (q.want === "minutes" || q.want === "there") {
    const x = Store.one("appts", h.id); if (!x) return null;
    const some = {}, start = toMin(x.start);
    if (q.want === "minutes") some.minutes = Math.max(5, Math.min(900, a.any ? 60 : a.end > start ? a.end - start : a.minutes || 60));
    if (num(a.there, null) !== null || q.want === "there") { some.there = Math.max(0, Math.min(300, num(a.there, 0))); h.way = false; }
    Store.patch("appts", h.id, some); memo = bareMemo = null; settle();
    return h.way ? askWay(h) : isIn(h);
  }
  if (a.any && q.want === "start") return act([{do: "task", area: "home", title: h.title, date: h.date, minutes: h.minutes || 30}]);
  if (a.any) return null;
  const some = {...h};
  for (const k of ["title", "date", "start", "minutes", "there", "mode"]) if (a[k] !== null && a[k] !== undefined && (k === q.want || num(some[k], null) === null && !some[k])) some[k] = a[k];
  if (a.job === false) some.job = false;
  return book(some);
}

/* an appointment falls through: one date of a weekly one, or all of it */
function takeOut(id, date, all) {
  const x = Store.one("appts", id), snap = snapDay(["appts", id]);
  if (x.weekly && !all) Store.patch("appts", id, {skip: [...(x.skip || []), date]}); else Store.del("appts", id);
  ui.about = null; memo = bareMemo = null; settle();
  return {snap, day: all && x.weekly ? undefined : date, done: [{t: x.title, d: (all && x.weekly ? "Taken out for every week" : "Taken out on " + longDay(date)) + ". The day is planned without it."}], opts: x.weekly && !all ? [["Take it out for every week", "cancelall", id]] : undefined};
}
/* an appointment changes. Another day or time of a weekly one is only for this date, a new length or way for all of them */
function moveTo(id, date, to) {
  const x = Store.one("appts", id), once = x.weekly && (to.date || to.start !== undefined && to.start !== null || to.by || num(to.weekday, null) !== null), t = Tell.newTime({a: x, date}, to, today()), nid = once ? Store.id() : id, snap = snapDay(["appts", id], ["appts", nid]);
  if (once) {
    const {id: i0, weekly, skip, until, clocks, ...rest} = x;
    Store.patch("appts", id, {skip: [...(x.skip || []), date]});
    Store.put("appts", nid, {...rest, ...t, at: Date.now()});
  } else { const {date: d0, start, ...same} = t; Store.patch("appts", id, x.weekly ? same : {...t, clock: undefined, at: Date.now()}); }
  const d = once || !x.weekly ? t.date : date;
  ui.about = {id: nid, date: d, at: Date.now()}; memo = bareMemo = null; settle();
  return {snap, edit: nid, day: d, done: [apptLine(nid, d)]};
}
const nameOf = x => x.title + ", " + nearDay(x.date) + " " + hm(toMin(x.start));

/* the day in a few lines: small steps and pauses are left out, and work that goes on after a pause is one line */
function gist(blocks, C, from) {
  const out = [];
  for (const b of blocks) {
    if (b.end <= from || ["sleep", "care", "wind", "pause", "land", "notes"].includes(b.kind) || (b.kind === "free" && b.end - b.start < 45)) continue;
    const x = Words.title(b, C) + (b.kind === "travel" && b.to === "home" && b.mode === "public" ? ", by public transport" : ""), l = out[out.length - 1];
    if (l && l.x === x && b.start - l.end <= 30) l.end = b.end; else out.push({x, start: b.start, end: b.end, way: b.kind === "travel"});
  }
  return out.map(({x, start, end, way}) => [hm(start), x + (way ? "" : ", until " + hm(end))]);
}
function dayText(d) {
  if (!lives(d)) return {text: longDay(d) + ". Nothing is planned yet. Bubutchki starts on " + longDay(S().papersStart) + ".", day: d, opts: [["Put something on it", "addto", d]]};
  const bl = dayBlocks(d), live = d === today() && alive(), mile = milestone(d), up = bl.find(b => b.kind !== "sleep"), last = bl[bl.length - 1], rows = d < today() ? [] : gist(bl, ctx(d), live ? nowMin() : -1);
  if (!live && rows.length && up) rows.unshift([hm(up.start), "Get up"]);
  if (rows.length && last.kind === "sleep") rows.push([hm(last.start), "Sleep"]);
  return {text: (d === today() ? "Today" : longDay(d)) + ": " + inShort(d) + "." + (mile ? "\n" + mile : ""), rows, day: d};
}
function clockText(k, d) {
  const live = d === today() && alive(), n = live ? nowMin() : -1, bl = dayBlocks(d), next = f => bl.find(b => b.end > n && f(b)), C = ctx(d), on = d === today() ? "today" : d === add(today(), 1) ? "tomorrow" : "on " + longDay(d);
  let x = "";
  if (k === "leave") { const b = next(b => b.kind === "travel" && b.start > n && ["out", "there"].includes(b.way)); x = b ? "You leave at " + hm(b.start) + ". " + Words.title(b, C) + "." : "You don't have to leave the house any more " + on + "."; if (!b && !live) x = "You don't have to leave the house " + on + "."; }
  if (k === "up") { const b = bl.find(b => b.kind !== "sleep"); x = "You get up at " + hm(b.start) + " " + on + "."; }
  if (k === "bed") { const l = bl[bl.length - 1], w = bl.find(b => b.kind === "wind"); x = (w ? "You start to wind down at " + hm(w.start) + ". " : "") + "Asleep at " + hm(l.start) + "."; }
  if (k === "dinner") { const b = next(b => b.kind === "dinner"), y = dinnerFor(d); x = b ? "Dinner is at " + hm(b.start) + "." + (y ? " " + y.n + "." : "") : "Dinner is over."; }
  if (k === "home") { const y = wayLine(d); x = y ? (d === today() ? "" : longDay(d) + ": ") + y : live && Plan.locAt(bl, n) !== "home" ? "You are on your way already." : "You are at home " + on + "."; }
  if (k === "done") { const l = bl.filter(b => (b.kind === "job" || b.paper || (b.kind === "appt" && b.job)) && !b.skipped), b = l[l.length - 1]; x = b && b.end > n ? "Work and papers are done at " + hm(b.end) + " " + on + ". After that nobody wants anything from you." : "You are done " + on + "."; }
  return {text: x, day: d};
}
function countText(k) {
  const W = world(), wk = W.week(today()), l = [];
  for (const p of papers()) if (k === "all" || k === p.id) l.push({t: p.name, d: span(W.logged(p.id)) + " of " + num(p.goal, 100) + " h written down. " + span(W.carved(p.id, started() ? nowMin() : 0)) + " are still planned until the hand-in."});
  if (k === "all" || k === "job") l.push({t: "Work", d: span(wk.done) + " of " + span(wk.target) + " this week."});
  return {done: l};
}
function weekText(d) {
  const m = monday(d), l = [0, 1, 2, 3, 4, 5, 6].map(i => add(m, i)).filter(k => k >= today());
  return {text: m > today() ? "The week from " + longDay(m) + ":" : l.length > 1 ? "This week, from today on:" : "The week is nearly over.", rows: l.map(k => [fmt(k, {weekday: "short"}) + " " + Number(k.slice(8)), lives(k) || amounts(k).length ? big(inShort(k)) : "Nothing planned yet"]), opts: [["Open the calendar", "go", "calendar"]]};
}
function shopText() {
  const l = cooking(), had = ([d, raw]) => (rec(d).got || []).includes(raw), all = [...Dinners.shopping(l).flatMap(s => s.items.filter(i => !i.from.every(had)).map(i => i.t)), ...Store.list("shop").filter(o => !o.done).map(o => o.t)];
  return all.length ? {text: (all.length === 1 ? "One thing is" : all.length + " things are") + " on the list: " + all.join(", ") + ".", opts: [["Open the list", "go", "shopping"], ["Send it to " + cook(), "sendshop", ""]]}
    : {text: l.length ? "Everything on the list is ticked." : "Nothing is on the list yet. Choose a dinner, or say: put oat milk on the shopping list.", opts: l.length ? undefined : [["Choose a dinner", "go", "dinner"]]};
}
/* the plan of today changes from the chat: the new blocks, and what he says about it */
function turn(blocks, x) { const snap = snapDay(); cur = {...cur, blocks, date: today()}; store(); lastUnit = null; Feel.done(); return {snap, day: today(), done: [typeof x === "function" ? x() : x]}; }
/* "I'm done", "the meeting is over", "finished with work" */
function overText(k) {
  if (!alive()) return {text: "Nothing is running right now. You can rest."};
  const c = current(), b = c.b, so = f => Plan.sum(c.blocks, x => x.start < c.n && !x.skipped && f(x) ? Math.min(x.end, c.n) - x.start : 0);
  if (k !== "this") {
    const did = five(so(x => x.kind === "job" || (x.kind === "appt" && x.job))), sets = Math.round(so(x => x.paper) / 60), r = act([{do: "work", date: today(), minutes: did}, ...(k === "day" ? [{do: "sets", date: today(), minutes: sets * 60}] : [])]);
    return {snap: r.snap, day: today(), done: [{t: k === "day" ? "Enough for today" : "Work is over for today", d: k === "day" ? "No work and no papers any more. What is left moves to the other days." : "What is left of it moves to the other days."}]};
  }
  if (b.kind === "appt") return {text: "Is this one over? Then I plan the rest from here.", opts: [["Yes, it's over", "clock", b.appt + ":over"], ["No, it goes on", "say", "It takes longer"]]};
  if (b.kind === "free" && ["restday", "evening"].includes(b.part)) return {text: "Then there is nothing left to do. The rest of the day is yours."};
  return turn(Plan.pull(c.blocks, c.i, c.n), nowText);
}
function breathe(min) {
  if (!alive()) return {text: "Nothing is running right now. Rest as long as you like."};
  const c = current(), n = Math.floor(c.n);
  if (["appt", "travel", "sleep"].includes(c.b.kind)) return {text: "Stay where you are. Breathe out longer than you breathe in, ten times. Nothing else counts right now."};
  const end = Math.min(1435, five(n + Math.max(5, Math.min(180, min)) + 2)), past = Plan.cut(c.blocks, n).concat({id: "pause-" + n + "h", kind: "pause", start: n, end, where: c.b.where, why: "nothing"});
  return turn(Plan.replan(today(), bare(), end, {old: c.blocks, past, loc: Plan.locAt(c.blocks, c.n), job: cur.job, rounds: cur.rounds}).blocks, {t: "Break until " + hm(end), d: "The day waits. Everything after it moves."});
}
/* what to do now, and what comes then */
function nowText() {
  if (!alive()) return null;
  const c = current(), C = ctx(today());
  return {t: unitTitle(c, C), d: "Until " + hm(c.unit.end) + ". " + nextLine(c, C)};
}
function dinnerText(x) {
  const d = x.dinner, on = evening(d), y = dinnerFor(d);
  if (x.none || (x.dishes && x.dishes.length === 1)) return chosen(d, x.none || x.dishes[0]);
  if (x.no) return {text: "Then nobody has to cook " + (/^(?:tonight|tomorrow)$/.test(on) ? on : "on " + longDay(d)) + ". What will it be?", opts: Dinners.NONE.map(z => [z.n, "eatpick", d + ":" + z.id])};
  if (x.dishes) {
    const had = Dinners.gone(Store.data.days, d, world().lastDay), l = x.like ? x.dishes.filter(id => !had.has(id)) : x.dishes;
    if (!l.length) return offer(d, ideasFor(d).map(z => z.id), (x.dishes.length ? "Everything with " + x.like + " was already on the table." : "I know no dinner with " + x.like + ".") + " How about one of these?");
    return offer(d, l, x.like ? l.length === 1 ? "There is one with " + x.like + "." : "With " + x.like + " there are these:" : "Which one?");
  }
  if (y) return {eat: d, done: [{t: y.n, d: "That is dinner " + on + "."}], opts: [...(y.none ? [] : [["Send it to " + cook(), "sendeat", d], ["The recipe", "eatday", d]]), ["Something else", "eatother", d]]};
  return offer(d, ideasFor(d).map(z => z.id), "Four ideas for " + (/^(?:tonight|tomorrow)$/.test(on) ? on : longDay(d)) + ". Which one do you want?");
}
/* dinners to choose from, four at a time. She taps one, or says "the second one" or "the one with the eggs" */
function offer(d, l, text) {
  ui.ask = {want: "eat", have: {date: d, dishes: l.slice(0, 4), more: l.slice(4)}};
  return {text, eat: d, opts: [...l.slice(0, 4).map(id => [Dinners.byId(id).n, "eatpick", d + ":" + id]), l.length > 4 ? ["Show me more", "eatmore", d] : ["Something else", "eatother", d], ["Look at them first", "eatday", d]]};
}
function pickEat(h, t) {
  const low = t.toLowerCase(), l = h.dishes, nth = [/\b(?:first|1st|erste[snr]?)\b/, /\b(?:second|2nd|zweite[snr]?)\b/, /\b(?:third|3rd|dritte[snr]?)\b/, /\b(?:fourth|4th|vierte[snr]?)\b/].findIndex(re => re.test(low));
  const say = x => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), words = (say(t).match(/[a-z]{4,}/g) || []).filter(w => !/^(?:with|this|that|please|want|would|like|take|have|bitte|nehme|will|moechte|mochte|dinner|tonight|today|think|let|lets|dish|eine?n?|there|sounds|good|great)$/.test(w));
  const i = nth >= 0 ? nth : /\b(?:last|letzte[snr]?)\b/.test(low) ? l.length - 1 : /^\d\W*$/.test(low.trim()) ? parseInt(low, 10) - 1 : -1;
  const by = f => words.length ? l.filter(id => { const s = say(f(Dinners.byId(id)).flat().join(" ")); return words.every(w => s.includes(w.replace(/s$/, ""))); }) : [], names = by(x => [x.n]), hits = names.length ? names : by(x => [x.f, x.veg, x.cold, x.dry]);
  if (l[i]) return chosen(h.date, l[i]);
  if (hits.length === 1) return chosen(h.date, hits[0]);
  if (/^(?:more|show me more|mehr)\b/.test(low) && h.more.length) return offer(h.date, h.more, "And these:");
  return /^(?:none|neither|something else|nothing|not these|no|nope|other|keins|nein|was anderes|etwas anderes|more|mehr)\b/.test(low) && words.length < 3 ? passOn(h.date) : null;
}
/* not these: four others */
function passOn(d) { Store.patch("days", d, {dinner: undefined, sent: undefined, got: undefined, ideas: undefined, passed: [...new Set([...(rec(d).passed || []), ...(rec(d).ideas || [])])].slice(-24)}); return dinnerText({dinner: d}); }
function choose(d, id) { const s = Store.snap([["days", d]]); Store.patch("days", d, {dinner: id, sent: undefined, got: undefined, again: undefined}); return s; }
/* the dinner goes to whoever cooks. The phone only opens its share sheet when somebody taps, so there is a button */
function sendText() {
  const d = evening(today()) === "tonight" && !dinnerFor(today()) && dinnerFor(add(today(), 1)) ? add(today(), 1) : eatDay(), y = dinnerFor(d);
  return y && !y.none ? {text: y.n + ", for " + (/^(?:tonight|tomorrow)$/.test(evening(d)) ? evening(d) : longDay(d)) + ". One tap and it's on its way.", opts: [["Send it to " + cook(), "sendeat", d], ["Send the shopping list", "sendshop", ""]]} : {...dinnerText({dinner: d}), text: "First you choose one, then I can send it. What about these?"};
}
/* pages, the next text, the hand-in */
const SAYS = {calendar: "the calendar", reading: "the reading list", shopping: "the shopping list", work: "the work list", dinner: "the dinners", papers: "your papers", weeks: "all the weeks", setup: "the settings", safe: "the page for copies", now: "Home"};
function readText() {
  const r = queue()[0];
  return r ? {done: [{t: r.author + " (" + r.year + ")", d: r.title + "." + (r.what ? " " + dot(r.what) : "") + " About " + span(num(r.minutes, 30)) + "."}], opts: [["Open the reading list", "go", "reading"]]} : {text: "Nothing is waiting to be read.", opts: [["Open the reading list", "go", "reading"]]};
}
function dueText() {
  const W = world(), l = papers().filter(p => p.handIn), far = d => { const n = Plan.diff(today(), d); return n === 0 ? "today" : n === 1 ? "tomorrow" : n > 0 ? "in " + n + " days" : "over"; };
  return l.length ? {done: l.map(p => ({t: p.name, d: "Handed in on " + longDay(p.handIn) + ", " + far(p.handIn) + "." + (W.miles[p.id] && W.miles[p.id].doneBy >= today() ? " Finished on " + longDay(W.miles[p.id].doneBy) + ", so there is time to rest and to read it once more." : "")})), day: l[0].handIn >= today() ? l[0].handIn : undefined} : {text: "No paper has a hand-in day yet.", opts: [["Set it", "go", "setup"]]};
}
/* two days change places: where she is and how much she works. Appointments stay */
function swapDays([a, b]) {
  const W = world(), of = d => ({place: W.place(d), placeName: rec(d).placeName, work: W.jobFor(d), light: rec(d).light}), x = of(a), y = of(b), snap = snapDay(["days", a], ["days", b]);
  Store.patch("days", a, y); Store.patch("days", b, x); memo = bareMemo = null; settle();
  return {snap, done: [a, b].sort().map(d => ({t: longDay(d), d: big(inShort(d)) + "."})), text: "Appointments stay on their day.", opts: [["Open the calendar", "go", "calendar"]]};
}
/* "the laundry is done", "I finished the report": looks on her lists */
function finishedText(said) {
  const plain = x => String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), words = (plain(said).match(/[a-z0-9]{3,}/g) || []).filter(w => !/^(?:the|for|and|with|first|part|der|die|das|und|mit|fur|den)$/.test(w));
  const all = [...Store.list("tasks").filter(x => !x.done && !(x.doneOn || []).includes(today())).map(x => ["tasks", x]), ...papers().map(p => stepNow(p.id)).filter(Boolean).map(x => ["steps", x])];
  const hits = words.length ? all.filter(([, x]) => { const h = plain(x.title); return words.every(w => h.includes(w.replace(/s$/, ""))); }) : [];
  if (!hits.length) return {text: "Well done. I don't have that on a list, so there is nothing to tick off. If it was for a paper, tell me how long it took."};
  if (hits.length > 1) return {text: "Well done. Which one is it?", opts: hits.slice(0, 5).map(([c, x]) => [x.title, "tickoff", c + ":" + x.id])};
  return tickOff(hits[0][0], hits[0][1].id);
}
function tickOff(col, id) {
  const x = Store.one(col, id), snap = snapDay([col, id]);
  Store.patch(col, id, col === "steps" ? {done: today(), doneAt: Date.now()} : x.every ? {doneOn: [...(x.doneOn || []), today()]} : {done: Date.now()});
  memo = bareMemo = null; settle(); Feel.done(); hop();
  const n = col === "steps" ? stepNow(x.paper) : null;
  return {snap, done: [{t: x.title, d: "Done, and off the list." + (n ? " Next: " + n.title + "." : "")}]};
}
/* getting picked up, or leaving at another time. On a day without work he asks first how much there is */
function homeward(a) {
  if (["office", "else"].includes(world().place(a.date))) return act([a]);
  return asks("work", {date: a.date, then: a}, "So far you don't work on " + longDay(a.date) + ". How much work is it?", saying([120, 180, 240, 300, 360], m => span(m)));
}
/* she is on the bus, or in the car, right now */
function ridingText(mode) {
  if (!alive() || current().b.kind !== "travel") return restart({loc: "out"});
  const snap = snapDay(), b = current().b; rideMode(today(), b, mode); memo = bareMemo = null; settle();
  return {snap, done: [{t: Words.title({...b, pickup: undefined}, ctx(today())), d: Words.line({...b, mode}, ctx(today()))}]};
}
/* "I'll be home at six" */
function awayText(h) {
  // from work: he works out when she has to leave
  if (world().place(h.date) === "office" && (h.date !== today() || !alive() || wayLine(h.date))) { const w = world().ways(h.date); return homeward(w.pick !== null && h.end >= w.pick + w.car - 10 ? {do: "ride", date: h.date, mode: "car"} : {do: "leave", date: h.date, at: h.end - (w.pick !== null ? w.bus : w.car)}); }
  if (h.date !== today() || !alive()) return book({title: "", date: h.date, start: null, end: h.end, there: 0, job: false});
  const now = five(nowMin() + 2);
  return h.end <= now + 10 ? {text: "Good. That is nearly now."} : asks("title", {title: "", date: h.date, start: now, minutes: h.end - now, there: 0, job: false}, "What are you doing until " + hm(h.end) + "?", saying(["Out", "Work", "Errands"]));
}
function chosen(d, id) {
  const y = Dinners.byId(id), snap = choose(d, id);
  return {snap, eat: d, done: [{t: y.n, d: "That is dinner " + evening(d) + ". " + (y.none ? "Nobody has to cook." : "It takes " + y.m + " minutes.")}], opts: y.none ? undefined : [["Send it to " + cook(), "sendeat", d], ["The recipe", "eatday", d]]};
}
/* the rest of today again. What he doesn't know he asks */
function restart(g) {
  if (!alive()) return {text: started() && !empty() ? "The day is over, or it hasn't begun. Tomorrow starts fresh." : "Nothing is running yet. I start on " + longDay(S().papersStart) + "."};
  const place = world().place(today()), base = place === "office" || place === "else", c = current(), left = cur.job - Plan.sum(c.blocks, b => b.start < c.n && !b.skipped && (b.kind === "job" || (b.kind === "appt" && b.job)) ? Math.min(b.end, c.n) - b.start : 0);
  if (!g.loc) return asks("loc", g, "Where are you right now?", [["At home", "say", "At home"], ["At work", "say", "At work"], ["On the way", "say", "On the way"]]);
  if (g.loc === "home" && base && left >= 45 && c.n < 960 && g.go === undefined) return asks("go", g, "Do you still go to work today?", [["Yes", "say", "Yes"], ["No, I stay here", "say", "No, I stay here"]]);
  if (g.loc === "out" && base && !g.to) return asks("to", g, "Where are you going?", [["To work", "say", "To work"], ["Home", "say", "Home"]]);
  const how = g.loc === "home" ? g.go ? "home>base" : "home" : g.loc === "out" ? "out>" + (g.to || "home") : base ? "base" : "work", snap = again(how, !!g.morning, false, true);
  return {...dayText(today()), text: "Everything before " + hm(Math.floor(c.n)) + " is over. This is the rest of your day.", snap};
}
/* the answer to one thing she said. many: there was more than one, so he doesn't ask back about each */
function answer(x, many) {
  const cand = l => l.map(y => ({id: y.a.id, date: y.date, name: nameOf({title: y.a.title, date: y.date, start: y.a.start})}));
  if (x.crisis) return {text: "That sounds very heavy, and you don't have to carry it alone. Please talk to a person now. In Germany the TelefonSeelsorge listens day and night, for free: 116 123 or 0800 111 0 111. If you are in danger right now, call 112.", links: [["Call 116 123", "tel:116123"], ["Call 112", "tel:112"]]};
  if (x.hello) return {text: x.hello};
  if (x.help) return {text: "Say it like to a friend. These all work:", rows: [["Put in", "Thursday at 10, dentist, one hour"], ["Change", "Move the dentist to Friday"], ["Correct", "No, at 4. It takes two hours."], ["Take out", "Cancel the dentist"], ["A day", "I'm at home tomorrow. Get up at 8 on Saturday."], ["Right now", "I'm 20 minutes late. I need a break. I'm done. Plan the rest again."], ["Ask", "What's on Friday? When do I have to leave?"], ["The way home", "I get picked up today. I leave work at 15:00."], ["Hours", "I worked 40 minutes on " + ((papers()[0] || {}).short || "the paper")], ["Dinner", "What's for dinner? We order in."]], opts: saying(["Add something", "Change something"])};
  if (x.undo) { const m = [...ui.talk].reverse().find(y => y.snap); if (!m) return {text: "There is nothing I could undo."}; takeBack(m); return {text: "Undone."}; }
  if (x.hard) return {text: "Then the day gets smaller. You don't have to decide anything else.", opts: [[alive() ? "Make the rest of today lighter" : "Make the next day lighter", "hardlight", ""], ...(alive() ? [["Ten minutes of nothing", "hardpause", ""]] : [])]};
  if (x.late) return alive() ? asks("late", {}, "How late?", saying([10, 20, 30, 60], m => span(m).replace("\u00a0h", "\u00a0hour"))) : {text: "Nothing is running right now, so nothing can be late."};
  if (x.pause) return breathe(x.pause);
  if (x.done) return overText(x.done);
  if (x.again) return restart(x.again);
  if (x.time) return {text: "It's " + longDay(today()) + ", " + hm(Math.floor(nowMin())) + "."};
  if (x.week) return weekText(x.week);
  if (x.shopping) return shopText();
  if (x.wake) return asks("wake", {date: x.wake}, "When do you want to get up on " + longDay(x.wake) + "?", saying([360, 390, 420, 450, 480, 540], hm));
  if (x.hours) return asks("log", x.hours, span(x.hours.minutes) + ". What was it for?", [...papers().map(p => [p.short || p.name, "say", p.short || p.name]), ["Work", "say", "Work"], ["Something else", "say", "Something else"]]);
  if (x.change) return {text: "What should change?", opts: [["An appointment", "chgappt", ""], ...(alive() ? [["The rest of today", "say", "Plan the rest again"]] : []), ...[firstDay(), add(firstDay(), 1)].map(d => [nearDay(d) === longDay(d) ? fmt(d, {weekday: "long"}) : nearDay(d), "chgday", d]), ["Another day", "pickday", "chg"]]};
  if (x.show) { const y = dayText(x.show), n = world().apptsOn(x.show).length; return x.free ? {...y, text: longDay(x.show) + ": " + (n ? n + (n === 1 ? " appointment" : " appointments") + " so far." : "no appointment so far.") + " Everything else I can move."} : y; }
  if (x.clock) return clockText(x.clock, x.date);
  if (x.count) return countText(x.count);
  if (x.dinner) return x.other ? passOn(x.dinner) : dinnerText(x);
  if (x.send) return sendText();
  if (x.no) {
    const m = ui.talk.filter(y => !y.me).pop() || {};
    if (m.eat) return passOn(m.eat);
    if (m.snap) return {text: "Should I take it back?", opts: saying(["Undo", "No, keep it"])};
    return {text: "Fine. Then not."};
  }
  if (x.go) return {text: "Here is " + SAYS[x.go] + ".", go: x.go};
  if (x.read) return readText();
  if (x.due) return dueText();
  if (x.swap) return swapDays(x.swap);
  if (x.finished) return finishedText(x.finished);
  if (x.home) return awayText(x.home);
  if (x.pickup) return asks("pickup", {date: x.pickup, wait: x.wait}, "At what time do you get picked up?", [...saying([960, 1020, 1050, 1080, 1110, 1140], hm), ["Another time", "picktime", ""]]);
  if (x.leaves) return asks("leave", {date: x.leaves}, "At what time do you leave work?", [...saying([720, 780, 840, 900, 960, 1020], hm), ["Another time", "picktime", ""]]);
  if (x.riding) return ridingText(x.riding);
  if (x.actions && x.actions.length === 1 && ["ride", "leave"].includes(x.actions[0].do)) return homeward(x.actions[0]);
  if (x.workday) return asks("work", {date: x.workday}, "How much work on " + longDay(x.workday) + "?", saying([120, 180, 240, 300, 360], m => span(m)));
  if (x.next) {
    const n = x.now ? nowText() : null, l = x.next.filter(y => !n || y.date <= add(today(), 1)).map(y => apptLine(y.a.id, y.date));
    if (x.next.length === 1) ui.about = {id: x.next[0].a.id, date: x.next[0].date, at: Date.now()};
    return n || l.length ? {done: [...(n ? [n] : []), ...(n ? l.slice(0, 1) : l)], ...(x.on || x.next.length === 1 ? {day: x.on || x.next[0].date} : {})} : {text: x.on ? "No appointment on " + longDay(x.on) + "." : "No appointments are waiting for you.", ...(x.on ? {day: x.on} : {})};
  }
  if (x.twin) { const y = x.twin, to = x.to; return asks("twin", {id: y.a.id, date: y.date, title: y.a.title, was: y.a.start, job: y.a.job, to}, y.a.title + " is already in, on " + longDay(y.date) + " at " + hm(toMin(y.a.start)) + ". Should it move to " + longDay(to.date) + (num(to.start, null) !== null ? " at " + hm(to.start) : "") + ", or is this another one?", [["Move it", "say", "Move it"], ["It's another one", "say", "It's another one"]]); }
  if (x.cancel) {
    const l = cand(x.cancel);
    if (x.exact) return takeOut(l[0].id, l[0].date);
    return l.length ? {text: l.length === 1 ? "Do you mean this one?" : "Which one should I take out?", opts: [...l.map(y => [y.name, "cancelpick", y.id + ":" + y.date]), ["None of these", "whatnot", ""]]} : {text: "There is no appointment I could take out."};
  }
  if (x.move) {
    const l = cand(x.move);
    if (x.exact && x.to) return moveTo(l[0].id, l[0].date, x.to);
    if (!l.length) return {text: "There is no appointment I could change."};
    ui.ask = {want: "move", have: {to: x.to}};
    return {text: l.length === 1 ? (x.to ? "Do you mean this one?" : "Where should this one go?") : "Which one should I change?", opts: [...l.map(y => [y.name, "movepick", y.id + ":" + y.date]), ["None of these", "whatnot", ""]]};
  }
  if (x.make) return book({paper: x.make.paper, title: x.make.title || "", date: x.make.date, start: x.make.start, minutes: x.make.minutes, there: x.make.there, mode: x.make.mode, job: x.make.job, weekly: x.make.weekly});
  if (x.actions && x.actions[0].do === "reading") { ui.ask = {want: "read", have: x.actions[0]}; return {text: "Something to read. Have a look at it, then it goes on the list.", opts: [["Open it", "preread", ""]]}; }
  if (x.actions && x.actions.length > 2 && x.actions.every(a => a.do === "place" && a.place === x.actions[0].place)) {
    const r = act(x.actions), a = x.actions[0].date, z = x.actions[x.actions.length - 1].date;
    return {snap: r.snap, done: [{t: longDay(a) + " to " + longDay(z), d: ({office: "At work", home: "At home", off: "Days off"})[x.actions[0].place] + ". All of these days are planned again."}], opts: [["Open the calendar", "go", "calendar"]]};
  }
  if (x.actions && x.sure) { const r = act(x.actions); if (many) { delete r.ask; return r; } return after(r); }
  const g = x.guess || {}, title = g.title || big(String(x.what || "").slice(0, 160));
  ui.ask = {want: "what", have: {title, date: g.date || null, start: g.start ? toMin(g.start) : null}};
  return {text: "I'm not sure what to do with that. What is it?", opts: [["An appointment", "preappt", ""], ["Something for work", "whattask", "job"], ["Something at home", "whattask", "home"], ["Something to read", "preread", ""], ["What can I say?", "say", "What can I say?"], ["Never mind", "whatnot", ""]]};
}
const context = () => ({today: today(), now: Math.floor(nowMin()), names: [S().cook], papers: papers().map(p => ({id: p.id, name: p.name, short: p.short, words: p.words})), appts: Store.list("appts"), about: ui.about && Date.now() - ui.about.at < 36e5 ? ui.about : null,
  chores: Store.list("tasks").filter(x => x.area === "home" && !x.done).map(x => ({id: x.id, title: x.title})), dishes: Dinners.LIST, pickup: num(S().pickup, null), at: d => world().place(d)});
function told(t) {
  t = String(t).trim(); if (!t) return;
  ui.draft = "";
  const pack = packIn(t);
  if (pack) { reacts({text: "I'm looking at it."}, "Something from Claude"); return takeIn(pack); }
  const C = context(), q = ui.ask; ui.ask = null;
  let l = q && reply(q, t, C);
  if (!l) { ui.ask = null; const r = Tell.read(t, C); l = r.map(x => answer(x, r.length > 1)); }
  const page = [].concat(l).map(x => x && x.go).find(Boolean); [].concat(l).forEach(x => { if (x) delete x.go; });
  reacts(l, t.length > 600 ? t.slice(0, 600) + " ..." : t); Feel.tap();
  if (page) go(page);
}
function takeBack(m) { Store.back(m.snap); delete m.snap; delete m.edit; delete m.opts; delete m.rows; m.done = (m.done || []).length > 1 ? [{t: "All of it", d: "Undone."}] : (m.done || []).map(x => ({t: x.t, d: "Undone."})); m.text = m.done.length ? undefined : "Undone."; ui.ask = null; ui.about = null; memo = bareMemo = null; }
const from = a => { const i = a.indexOf(":"); return [a.slice(0, i), a.slice(i + 1)]; };
Object.assign(ACT, {
  say: a => { if (!locked()) told(a); },
  /* from the calendar or a day: into the chat, with the first question already there */
  addto(d) { if (locked()) return; ui.ask = null; hush(); post(book({date: d || null, title: "", job: true})); keepTalk(); if (ui.page !== "chat") history.pushState(null, "", "#chat"); route(); const f = $("told"); if (f) f.focus({preventScroll: true}); down(); },
  undotalk(a) { const m = ui.talk.find(y => y.i === +a); if (!m || !m.snap) return; takeBack(m); refresh(); keepTalk(); },
  cleartalk() { const was = ui.talk; ui.talk = []; ui.ask = ui.about = null; keepTalk(); render(); toast("The chat is empty. Your plan stays as it is.", () => { ui.talk = was; keepTalk(); render(); }); $("hTitle").focus(); },
  cancelpick(a) { const [id, d] = from(a), x = Store.one("appts", id); if (x) reacts(takeOut(id, d), nameOf({...x, date: d})); },
  cancelall(id) { if (Store.one("appts", id)) reacts(takeOut(id, today(), true), "Every week"); },
  movepick(a) { const [id, d] = from(a), x = Store.one("appts", id), to = ((ui.ask || {}).have || {}).to; ui.ask = null; if (!x) return; if (!to) return apptSheet("id:" + id); reacts(moveTo(id, d, to), nameOf({...x, date: d})); },
  whatnot() { ui.ask = null; reacts({text: "Fine."}, "Never mind"); },
  whattask(area) { const h = (ui.ask || {}).have || {}; ui.ask = null; reacts(act([{do: "task", title: h.title || "Something", area, date: area === "home" ? h.date || today() : h.date || null}]), area === "home" ? "Something at home" : "Something for work"); },
  preappt() { const h = (ui.ask || {}).have || {}; ui.ask = null; reacts(book({title: h.title, date: h.date, start: h.start, job: true}), "An appointment"); },
  preread() { const p = (ui.ask || {}).have || {}; readSheet(null, {title: p.title || "", author: p.author || "", year: p.year || "", ...(p.paper ? {paper: p.paper} : {})}); },
  pickday(a) { openSheet("Which day?", '<form data-form="pickday"><input type="hidden" id="pd-for" value="' + esc(a) + '">' + field("pd", "Day", input("pd", "date", add(today(), 7), "required")) + '<button class="btn gold big">This day</button></form>'); },
  picktime() { openSheet("At what time?", '<form data-form="picktime">' + field("ptime", "Time", input("ptime", "time", "12:00", "required")) + '<button class="btn gold big">At this time</button></form>'); },
  chgappt() { const l = Tell.upcoming(context()), seen = new Set(), n = l.filter(y => !seen.has(y.a.id) && seen.add(y.a.id)).slice(0, 8); reacts(n.length ? {text: "Which one?", opts: n.map(y => [nameOf({title: y.a.title, date: y.date, start: y.a.start}), "appt", "id:" + y.a.id])} : {text: "There is no appointment yet.", opts: saying(["Add something"])}, "An appointment"); },
  chgday(d) { const on = longDay(d); reacts({text: "What should be different on " + on + "?", opts: [["I'm at home", "say", "I'm at home on " + on], ["I'm at work", "say", "I'm at work on " + on], ["Day off", "say", "Day off on " + on], ["Make it lighter", "say", "Make " + on + " lighter"], ["No papers", "say", "No papers on " + on], ["Get up at another time", "chgwake", d]]}, on); },
  chgwake(d) { reacts(asks("wake", {date: d}, "When do you want to get up?", [...saying([360, 390, 420, 450, 480, 540], hm)]), "Get up at another time"); },
  eatpick(a) { const [d, id] = from(a), y = Dinners.byId(id); ui.ask = null; reacts(chosen(d, id), y.n); Feel.done(); },
  eatother(d) { ui.ask = null; reacts(passOn(d), "Something else"); },
  eatmore(d) { const h = (ui.ask || {}).have || {}; ui.ask = null; reacts(h.more && h.more.length ? offer(d, h.more, "And these:") : passOn(d), "Show me more"); },
  tickoff(a) { const [c, id] = from(a), x = Store.one(c, id); ui.ask = null; if (x) reacts(tickOff(c, id), x.title); },
  hardlight() { const on = alive(), d = on ? today() : firstDay() > today() || nowMin() < 720 ? firstDay() : add(today(), 1); reacts(act([{do: "light", date: d}]), on ? "Make the rest of today lighter" : "Make the next day lighter"); },
  hardpause() { const r = breathe(10); reacts(r, "Ten minutes of nothing"); if (r.snap) { hush(); keepTalk(); go("now"); } }
});

/* ══ 8 copies and things that come in ══
   One file holds everything: {app, kind: "all", at, docs: {"papers/x": {...}, ...}}. Claude can also make a small one with a few
   changes: {app, kind: "some", say, ops: [{put | patch | del: "appointments/x", data}]}, as a file or as text to paste */
const PACK = "bubutchki-keeps-time";
function packIn(t) {
  const i = String(t || "").indexOf("{"), j = String(t || "").lastIndexOf("}");
  if (i < 0 || !t.includes(PACK)) return null;
  try { const o = JSON.parse(t.slice(i, j + 1)); return o && o.app === PACK && (o.docs || Array.isArray(o.ops)) ? o : null; } catch (e) { return null; }
}
function begin(msg) { memo = bareMemo = null; cur = null; keep(UI + "-day", null); shown = {}; lastUnit = null; refresh(); go("now"); Feel.done(); hop(); toast(msg); }
function takeIn(o) {
  if (o.kind === "some" || o.ops) {
    const day = snapDay(), s = Store.apply(o.ops);
    if (!s.length) return toast("Everything in there is already here.");
    refresh(); Feel.logged(); hop();
    return toast(String(o.say || "It is in.").slice(0, 200), () => Store.back([...s, ...day]));
  }
  if (Store.blank) { Store.fill(o.docs); return Store.blank ? toast("That file is empty.") : begin("Everything is here. Hello."); }
  // no papers yet, but something was already put in: both belong together
  if (empty()) { Store.apply(Object.entries(o.docs).map(([k, data]) => ({put: k, data}))); return begin("Everything is here. What you had already put in stayed."); }
  ui.incoming = o;
  const n = {}; for (const k of Object.keys(o.docs)) { const c = k.split("/")[0]; n[c] = (n[c] || 0) + 1; }
  openSheet("A copy of everything", "<p>" + (o.at && !isNaN(new Date(o.at)) ? "It is from " + esc(longDay(Plan.key(new Date(o.at)))) + ". " : "") + "In it are " + (n.papers || 0) + " papers, " + (n.reading || 0) + " texts, " + (n.appointments || 0) + ' appointments and what belongs to them.</p><p>There is already something in this app. What should happen with it?</p><div class="acts" style="flex-direction:column">' + btn("Keep it, and add what is missing", "mergeall", null, "gold") + btn("Replace everything with the copy", "replaceall") + "</div>");
}
async function saveCopy() {
  const file = new File([JSON.stringify({app: PACK, kind: "all", at: new Date().toISOString(), docs: Store.docs()})], "Bubutchki copy " + Plan.key(real()) + ".json", {type: "application/json"});
  const kept = () => { keep(UI + "-copied", Date.now()); render(); toast("The copy is saved."); };
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({files: [file]})) {
    try { await navigator.share({files: [file]}); return kept(); } catch (e) { if (e && e.name === "AbortError") return; }
  }
  const u = URL.createObjectURL(file), a = document.createElement("a");
  a.href = u; a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); kept();
}
Object.assign(ACT, {
  savecopy: () => { saveCopy(); },
  async paste() {
    let t = ""; try { t = await navigator.clipboard.readText(); } catch (e) {}
    const o = packIn(t); if (o) return takeIn(o);
    openSheet("Paste it here", '<form data-form="paste">' + field("pt", "Press long in the box, then choose Paste", '<textarea id="pt" rows="6"></textarea>') + '<button class="btn gold big">Bring it in</button></form>');
  },
  empty() { Store.settings({begun: today()}); refresh(); go("setup"); toast("Fine. Look through your day, then add your papers."); },
  mergeall() { const o = ui.incoming, day = snapDay(), s = Store.apply(Object.entries(o.docs).map(([k, data]) => ({put: k, data}))); closeSheet(); refresh(); toast(s.length ? "Added. What was here stayed as it was." : "Everything in there is already here.", s.length ? () => Store.back([...s, ...day]) : null); },
  replaceall() { const was = Store.docs(); Store.fill(ui.incoming.docs); closeSheet(); begin("The copy is back in."); $("toast").innerHTML = '<span>The copy is back in.</span><button type="button" id="undo">Undo</button>'; $("undo").onclick = () => { Store.fill(was); begin("Everything is as it was."); }; }
});
FORM.tell = () => { const f = $("told"), t = f.value.trim(); if (locked()) return; f.value = ""; grow(f); told(t); };
FORM.paste = () => { const o = packIn(val("pt")); if (!o) return toast("I can't read that. It has to be the whole text, from the first bracket to the last."); closeSheet(); takeIn(o); };
CHANGE.file = async (v, el) => {
  const f = el.files && el.files[0]; if (!f) return;
  let t = ""; try { t = await f.text(); } catch (e) {}
  el.value = "";
  const o = packIn(t); if (o) takeIn(o); else toast("That file isn't one of mine. Look for one whose name begins with Bubutchki.");
};

/* the menu at the side: everything that isn't at the bottom, with a line that says what is behind it */
const MENU = [["Food", [["dinner", "bowl", "Dinner", "Four ideas for every evening"], ["shopping", "cart", "Shopping list", "For the dinners you chose"]]],
  ["Work", [["work", "list", "Work list", "What your job wants from you"]]],
  ["The app", [["setup", "gear", "Set up", "Your times, work days and papers"], ["safe", "safe", "Keep it safe", "Save a copy or bring something in"], ["help", "help", "How it works", "What he can do for you"], ["install", "phone", "On your phone screen", "How he gets there"]]]];
function drawMenu() {
  menu.innerHTML = '<div class="sheethead"><h2 id="menuhead" tabindex="-1">Menu</h2><button type="button" class="x" data-act="closemenu" aria-label="Close the menu">' + icon("x") + '</button></div><nav aria-label="More pages">' + list(MENU, ([h, l]) => "<h3>" + h + "</h3><ul>" + list(l.filter(x => x[0] !== "install" || !standalone()), ([p, i, x, s]) => '<li><a href="#' + p + '"' + (ui.page === p ? ' aria-current="page"' : "") + ">" + icon(i) + "<span><b>" + x + "</b><small>" + s + "</small></span></a></li>") + "</ul>") + "</nav>" + toggle("Sound and vibration", "sound", Feel.on) + toggle("Larger text", "large", ui.large);
}
ACT.closemenu = () => menu.close();
$("menubtn").addEventListener("click", () => { drawMenu(); menu.showModal(); $("menuhead").focus(); });
menu.addEventListener("click", e => { if (e.target.closest("nav a")) menu.close(); });

/* ══ 9 start ══ */
const saveUI = () => keep(UI, {large: ui.large, minutes: ui.minutes, stay: ui.stay});
const look = () => { document.documentElement.dataset.text = ui.large ? "large" : ""; };
/* if a page ever stumbles, she still gets to all the others and to her copy */
function drawn(page) {
  try { return PAGES[page](); }
  catch (e) {
    console.error(e);
    ui.stumble = "Bubutchki Keeps Time, version " + VERSION + ", page " + page + ", " + today() + " " + hm(Math.floor(nowMin())) + "\n" + String(e && e.stack || e).slice(0, 900);
    return '<div class="wrap"><section class="card key" data-k="stumble"><h2>This page stumbled</h2><p>Everything you wrote down is still there, and the other pages work.</p><p>Copy what happened and paste it into a chat with Claude. Then it can be repaired.</p><div class="acts">' + btn("Copy what happened", "copystumble", null, "gold") + btn("Save a copy", "go", "safe") + "</div></section></div>";
  }
}
const softly = f => { try { f(); } catch (e) { console.error(e); } };
function render() {
  LEDE.dinner = "Four ideas for every evening. Tap one, then send it to " + cook() + ".";
  const page = pageNow();
  document.body.dataset.page = page;
  softly(head);
  morph(view, drawn(page));
  const tab = "#" + ({day: "calendar", weeks: "calendar"}[ui.page] || ui.page);
  document.querySelectorAll(".tabs a").forEach(a => { if (a.getAttribute("href") === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
}
function refresh() { memo = bareMemo = null; settle(); pin(); render(); }
function go(page) { if (location.hash !== "#" + page) location.hash = page; else route(); }
function route(first) {
  const p = location.hash.slice(1), was = ui.page;
  ui.page = PAGES[p] ? p : "now";
  if (ui.page !== "day") ui.open = null; else if (was !== "day" && !ui.date) ui.date = firstDay();
  if (ui.page !== "dinner") ui.eat = null;
  if (ui.page !== "day") ui.fine = null;
  closeSheet(); render();
  if (first !== true && (was !== ui.page || p)) { window.scrollTo(0, 0); $("hTitle").focus({preventScroll: true}); }
  if (ui.page === "chat") { const f = $("told"); if (ui.draft && !f.value) { f.value = ui.draft; grow(f); } down(); }
}
addEventListener("hashchange", route);
document.querySelector('.tabs a[href="#calendar"]').addEventListener("click", () => { ui.month = null; if (ui.page === "calendar") render(); });
/* the keyboard of a phone covers the bottom of the page: then the writing box moves up and the menu makes room */
if (window.visualViewport) {
  const v = window.visualViewport, room = () => { const on = document.activeElement && document.activeElement.id === "told", gap = on ? Math.max(0, Math.round(Math.max(innerHeight, document.documentElement.clientHeight) - v.height - v.offsetTop)) : 0; document.documentElement.style.setProperty("--kb", gap + "px"); document.body.classList.toggle("typing", on && innerHeight - v.height > 120); };
  v.addEventListener("resize", () => { room(); if (document.body.classList.contains("typing")) down(); }); v.addEventListener("scroll", room);
  document.addEventListener("focusin", room); document.addEventListener("focusout", () => setTimeout(room, 60));
}

/* once a second: the timer. The page below only changes when something new begins */
let lastUnit = null, lastRing = null, warned = null, lastDate = null;
function tick(quiet) {
  const behind = document.hidden && !quiet;                           // another tab is in front: nothing to draw, but he still rings
  if (lastDate !== today()) { lastDate = today(); memo = bareMemo = null; settle(); if (!behind) render(); }
  if (!behind) { softly(head); const w = $("sw"); if (w) text(w, watch(+w.dataset.t)); }
  if (!started() || empty()) return;
  const c = current(), id = c.b.id + (c.sub ? c.sub.type + c.sub.n : "") + (running() ? Math.floor(c.n / 5) : ""), ring = c.b.id + (c.sub ? c.sub.type + c.sub.n : "");
  if (id !== lastUnit) {
    const first = lastUnit === null, C = ctx(today());
    lastUnit = id;
    if (memo) memo.dealt = memo.stepsDealt = null;
    if (!behind && (ui.page === "now" || ui.page === "day")) render();
    if (!first && !quiet && !ui.preview && ring !== lastRing) { const calm = ["pause", "free", "land", "dinner"].includes(c.b.kind) || (c.sub && c.sub.type === "pause"); if (c.b.kind !== "sleep") { if (calm) Feel.rest(); else Feel.next(); } say(hm(Math.floor(c.n)) + ". " + unitTitle(c, C) + ", " + span(Math.ceil(c.unit.end - c.n)) + "."); awake(c); }
    lastRing = ring;
  }
  const left = c.unit.end - c.n;
  if (!ui.preview && left <= 5 && left > 3.9 && c.unit.end - c.unit.start >= 20 && warned !== ring && !["sleep", "free"].includes(c.b.kind)) { warned = ring; Feel.soon(); say("Five minutes left. " + nextLine(c, ctx(today()))); }
}
/* keeps the screen on while a paper round runs, where the browser allows it */
let lock = null;
async function awake(c) { try { if (c.b.kind === "paper" && ui.page === "now" && navigator.wakeLock) { if (!lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } else if (lock) { lock.release(); } } catch (e) {} }

/* on his own page on the internet he can be put on the home screen, and he keeps a copy of himself for offline (sw.js) */
let installPrompt = null, looked = Date.now();
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installPrompt = e; if (ui.page === "install") render(); });
addEventListener("appinstalled", () => { installPrompt = null; if (ui.page === "install") render(); });
ACT.doinstall = () => { const p = installPrompt; if (!p) return; p.prompt(); p.userChoice.finally(() => { installPrompt = null; render(); }); };
ACT.stay = () => { ui.stay = true; saveUI(); go("now"); };
ACT.update = () => location.reload();
ACT.copystumble = () => copy(ui.stumble || "", "Copied. Paste it into a chat with Claude.");
if ("serviceWorker" in navigator && /^(https:|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(location.href)) {
  const before = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js", {updateViaCache: "none"}).then(r => {
    document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - looked > 18e5) { looked = Date.now(); r.update().catch(() => {}); } });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (before && !ui.update) { ui.update = true; render(); } });
}

look();
Store.on(() => { memo = bareMemo = null; settle(); pin(); if (!(view.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.nodeName) && !/radio|checkbox|range|file/.test(document.activeElement.type))) render(); else head(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { lastUnit = lastUnit || ""; tick(true); render(); } });
{
  // in the browser of a phone the first thing is how he gets on the screen. Once he is there, he starts with today
  const h = location.hash.slice(1), phone = isIOS || isAndroid;
  if (standalone() && h === "install") history.replaceState(null, "", "#now");
  else if (!standalone() && phone && Store.blank && !ui.stay && !h) history.replaceState(null, "", "#install");
}
settle(); route(true); tick(true); setInterval(tick, 1000);
window.App = {ui, refresh, told, act, current, dayBlocks, version: VERSION};
})();
