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
const VERSION = "2026-12-30", UI = "bubutchki-keeps-time-ui";
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const ui = {page: "now", date: null, preview: null, open: null, minutes: 0, talk: [], ...load(UI, {})};
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isAndroid = /android/i.test(navigator.userAgent);
const ICON = {
  book: "M4 5.5C7 4.500 10 4.500 12 6.500C14 4.500 17 4.500 20 5.500V18.500C17 17.500 14 17.500 12 19.500C10 17.500 7 17.500 4 18.500ZM12 6.500V19.500",
  bowl: "M3.500 11.500H20.500C20.500 16.500 17 19.500 12 19.500S3.500 16.500 3.500 11.500ZM8 8C7 6.500 9 5.500 8 4M12 8C11 6.500 13 5.500 12 4M16 8C15 6.500 17 5.500 16 4",
  list: "M4 6.500L5.500 8L8 5M4 12.500L5.500 14L8 11M4 18.500L5.500 20L8 17M11.500 7H20M11.500 13H20M11.500 19H20",
  gear: "M5 7H13M17 7H19M5 12H7M11 12H19M5 17H14M18 17H19M15 5.200V8.800M9 10.200V13.800M16 15.200V18.800",
  help: "M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18ZM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.8.400-1 .9-1 1.700M12 16.800v.1",
  x: "M6 6L18 18M18 6L6 18", left: "M14.500 5.500L8 12L14.500 18.500", right: "M9.500 5.500L16 12L9.500 18.500", plus: "M12 5V19M5 12H19", safe: "M6.500 10.500V8a5.500 5.500 0 0 1 11 0v2.500M5 10.500H19V20H5ZM12 14v2.500", phone: "M7 3H17V21H7ZM12 7.500v6M9.500 11l2.500 2.500 2.500-2.500", dots: "M5.500 12h.1M12 12h.1M18.500 12h.1", share: "M12 15V3.500M8 7l4-3.500 4 3.500M8 10.500H5.500V20.500H18.500V10.500H16", add: "M5 5H19V19H5ZM12 8.500v7M8.500 12h7", out: "M14 5H19V10M19 5L11 13M17 14V18.500H5.500V7H10"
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
  return world().apptsOn(d).map(a => ({a, c: clockOf(Store.one("appts", a.id) || a, d)})).find(x => (x.c.left || x.c.began) && !x.c.back && !(x.c.over && !(x.a.there > 0))) || null;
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
const ROTA = DINNERS.filter(d => d.id !== "order-in");
const sitting = r => num(r.parts, 1) > 1 ? "part " + Math.min(num(r.partsRead, 0) + 1, r.parts) + " of " + r.parts : "";
const readMeta = r => [what(r.paper), "about\u00a0" + num(r.minutes, 30) + "\u00a0minutes", sitting(r), r.where && r.where.charAt(0).toLowerCase() + r.where.slice(1)].filter(Boolean).map(esc).join(", ");
const dot = t => /[.?!]$/.test(t) ? t : t + ".";
const dinnerFor = d => {
  const own = rec(d).dinner && DINNERS.find(x => x.id === rec(d).dinner);
  if (own) return own;
  if (d === world().lastDay && papers().length) return DINNERS.find(x => x.id === "order-in");
  return ROTA[((diff("2027-01-04", d) % ROTA.length) + ROTA.length) % ROTA.length];
};
const ctx = d => { const W = world(), r = rec(d); return {S: W.S, date: d, place: W.place(d), placeName: r.placeName, cook: W.S.cook || "your partner", paper: paperOf, step: (id, b) => b && !(d === today() && b.start <= nowMin()) ? stepIn(d, b.id) : stepNow(id), reading: queue()[0] || null, tasks: tasksOpen(), dinner: dinnerFor(d)}; };
const paperNo = id => Math.max(0, papers().findIndex(p => p.id === id)) + 1;
const kindClass = b => b.kind === "paper" ? "k-p" + paperNo(b.paper) : ["pause", "free", "land"].includes(b.kind) ? "k-rest" : "k-" + b.kind;
const COLOR = {job: "--k-job", travel: "--k-way", appt: "--k-appt", notes: "--k-appt", language: "--k-lang", dinner: "--k-food", home: "--k-home", care: "--k-care", wind: "--k-care"};
const blockColor = b => b.kind === "paper" ? (paperNo(b.paper) === 1 ? "var(--rosebg)" : "var(--tealbg)") : "var(" + (COLOR[b.kind] || "--k-rest") + ")";
const what = id => id === "job" ? "Work" : (paperOf(id) || {}).short || (paperOf(id) || {}).name || id;

/* ══ 3 the head with the timer ══ */
const sky = n => n < 360 || n >= 1260 ? "night" : n < 480 ? "dawn" : n < 960 ? "day" : "dusk";
const TITLES = {day: "Your day", weeks: "All the weeks", papers: "Your two papers", reading: "Reading list", work: "Work list", dinner: "Dinner", setup: "Set up", help: "How it works", safe: "Keep it safe", install: "On your phone screen", hello: "Hello"};
/* the page that is really there: on a new phone he first needs something to plan with */
const pageNow = () => Store.blank && !["help", "setup", "safe", "install"].includes(ui.page) ? "hello" : ui.page;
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
  const live = started() && !Store.blank, c = live ? current() : null, C = ctx(d);
  text($("date"), (ui.preview ? "Preview: " : "") + longDay(d) + ", " + hm(Math.floor(n)));
  $("date").hidden = !isNow && live;
  once("small", !isNow && page !== "hello" && page !== "install", v => hero.classList.toggle("small", v));
  $("mini").hidden = isNow || !live;
  if (page === "hello" || page === "install") {
    text($("hTitle"), page === "hello" ? "Hello" : standalone() ? "He lives here now" : TITLES.install);
    text($("hLede"), page === "hello" ? "Bubutchki lives on this phone now. He only needs to know what you have to do." : standalone() ? "You are already in the app." : "Four small steps, then Bubutchki has his own place between your other apps.");
    $("hClock").hidden = true;
    scene("none", "happy", 1, "Bubutchki the cat in front of his golden timer, eyes closed and happy.");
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
    text($("hLede"), "Bubutchki starts on " + longDay(first) + ", at " + hm(S().wake) + ". Until then there is nothing in here for you.");
    $("hClock").hidden = true;
    scene("mug", "happy", 1, "Bubutchki the cat with a mug of coffee, eyes closed and happy.");
    return;
  }
  const u = c.unit, left = u.end - n, f = left / (u.end - u.start);
  $("hClock").hidden = c.b.kind === "sleep";
  text($("hTitle"), unitTitle(c, C));
  once("left", bigTime(left), v => { $("hLeft").innerHTML = v; });
  text($("hUntil"), "left, until " + hm(u.end));
  once("aria", Math.ceil(left) + "|" + u.end, () => $("hClock").setAttribute("aria-label", span(Math.ceil(left)) + " left, until " + hm(u.end)));
  text($("hLede"), c.b.kind === "sleep" ? "Eight hours. Bubutchki keeps watch until " + hm(n > 720 ? S().wake : c.b.end) + "." : nextLine(c, C));
  const [prop, face] = Words.look(c.b, c.sub);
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
const LEDE = {day: "", weeks: "Every day until the papers are handed in. Tap one to look inside.", papers: "Only hours you wrote down yourself. Breaks never count.", reading: "For whenever you have a moment. The most relevant text is on top.", work: "Everything your job wants from you. Bubutchki deals it out over your work days.", dinner: "", setup: "Everything he plans with. Change it whenever it doesn't fit you.", help: "", safe: "Everything is only on this phone. With a copy, nothing can get lost."};
const firstDay = () => today() < S().papersStart ? S().papersStart : today();
function notices() {
  let h = "";
  if (ui.preview) h += '<div class="card key" data-k="preview"><h2>A walk through ' + esc(longDay(ui.preview.date)) + '</h2><p class="hint">Move the slider and watch what he says at that time. Nothing in here gets saved.</p><div class="slide"><label class="lab" for="when">Time: ' + hm(ui.preview.min) + '</label><input type="range" id="when" min="345" max="1335" step="5" value="' + five(ui.preview.min) + '" data-input="when" aria-valuetext="' + hm(ui.preview.min) + '"></div><div class="acts">' + btn("End the walk", "endpreview", null, "gold") + "</div></div>";
  if (Store.full) h += '<div class="late" data-k="full"><p>This phone has no room to keep your last change.</p>' + btn("Save a copy now", "savecopy", null, "slim") + "</div>";
  if (ui.update) h += '<div class="card" data-k="update"><p><b>There is a new version of Bubutchki.</b> It takes a second, and nothing of yours changes.</p><div class="acts tight">' + btn("Show it", "update", null, "slim gold") + "</div></div>";
  return h;
}
const afterList = (c, C, count) => '<ol class="next">' + list(c.blocks.slice(c.i + 1).filter(b => b.end - b.start >= 5).slice(0, count), b => "<li><span class=\"t\">" + hm(b.start) + "</span><span>" + esc(Words.title(b, C)) + "<small>" + span(b.end - b.start) + (b.kind === "paper" ? ", " + b.rounds + (b.rounds === 1 ? " round" : " rounds") : "") + "</small></span></li>") + "</ol>";

const PAGES = {
  now() {
    if (!started()) {
      const first = S().papersStart, d = fmt(first, {weekday: "long"});
      return notices() + '<div class="wrap"><div class="card key"><h2>Nothing to do yet</h2><p>If you are curious, walk through ' + d + " with him and see what he says at which time.</p><div class=\"acts\">" + btn("Walk through " + d, "preview", first, "gold big") + btn("See all the weeks", "go", "weeks") + '</div></div><div class="card"><h2>Only if you feel like it</h2><p>Hours you already put into the papers count too. Write them down once, a rough guess is fine.</p><div class="acts">' + btn("Write down earlier hours", "log", "early") + "</div></div></div>";
    }
    const c = current(), C = ctx(today());
    return notices() + '<div class="wide two"><div>' + rightNow(c, C) + '</div><div><div class="card" data-k="after"><h2>After this</h2>' + afterList(c, C, 5) + '<div class="acts">' + btn("The whole day", "go", "day") + "</div></div>" + weekLine() + "</div></div>";
  },
  day() {
    const d = ui.date || firstDay(), W = world(), C = ctx(d), isToday = d === today() && started(), blocks = isToday ? blocksNow() : W.blocks(d), n = nowMin(), r = rec(d);
    LEDE.day = "";
    const place = W.place(d), hol = W.holiday(d), over = d < today();
    const names = {office: "at work", home: "at home", else: "at " + (r.placeName || "another place"), off: "day off"};
    let h = notices() + '<div class="wrap"><div class="daynav">' + '<button type="button" class="btn soft" id="prev" data-act="day" data-arg="' + add(d, -1) + '" aria-label="The day before">' + icon("left") + "</button><h2>" + esc(nearDay(d) === longDay(d) ? fmt(d, {weekday: "long"}) : nearDay(d)) + "<small>" + esc(names[place]) + (hol ? ", " + esc(hol) + ", shops are closed" : "") + '</small></h2><button type="button" class="btn soft" id="nxt" data-act="day" data-arg="' + add(d, 1) + '" aria-label="The day after">' + icon("right") + "</button></div>";
    const mile = milestone(d);
    if (mile) h += '<p class="late">' + esc(mile) + "</p>";
    if (!over) h += '<div class="card" data-k="where">' + chips("place", d === today() ? "Where are you today?" : "Where are you on this day?", [["office", "At work"], ["home", "At home"], ["else", "Somewhere else"], ["off", "Day off"]], place, "place")
      + (place === "else" ? '<div class="pair">' + field("placeName", "Where is that?", input("placeName", "text", r.placeName || "", 'data-change="placeName" placeholder="Library"')) + field("travel", "Minutes to get there", input("travel", "number", num(r.travel, W.S.commute), 'min="0" max="240" step="5" inputmode="numeric" data-change="travel"')) + "</div>" : "")
      + (place === "off" ? "" : '<details id="fine"><summary class="link">Change more about this day</summary><div class="duo">'
        + (place === "office" || place === "else" ? chips("modeThere", "The way there", [["car", "Car"], ["public", "Public transport"]], r.modeThere || W.S.commuteMode, "mode") + chips("modeBack", "The way back", [["car", "Car"], ["public", "Public transport"]], r.modeBack || W.S.commuteMode, "mode") : "") + stepper("Work, without breaks", "work", span(isToday && cur ? cur.job : W.jobFor(d)), -30, 30) + stepper("Papers, real hours", "sets", span(Plan.sum(blocks, b => b.kind === "paper" ? b.rounds * W.S.round : 0)), -1, 1) + "</div>"
        + toggle("Make this day lighter", "light", r.light) + (num(r.work, null) !== null || num(r.sets, null) !== null ? '<button type="button" class="link" data-act="auto">Let Bubutchki decide again</button>' : "") + "</details>") + "</div>";
    if (place !== "off" || blocks.some(b => b.kind === "appt")) h += strip(blocks);
    h += '<div class="acts tight" style="margin:12px 0 4px">' + btn(icon("plus") + "Appointment", "appt", d, "soft slim") + (d === today() && started() && !ui.preview ? btn("Plan the rest again", "again", null, "soft slim") : "") + "</div>";
    const gone = isToday ? blocks.filter(b => b.end <= n && b.kind !== "sleep") : [];
    if (gone.length > 1) h += '<details id="gone-' + d + '"><summary class="link">Earlier, ' + hm(gone[0].start) + " to " + hm(gone[gone.length - 1].end) + "</summary>" + dayList(gone, C, isToday, n, d) + "</details>";
    h += dayList(blocks.filter(b => !(gone.length > 1 && gone.includes(b))), C, isToday, n, d);
    return h + '<h2 class="sec">What the day adds up to</h2>' + legend(blocks) + "</div>";
  },
  weeks() {
    const W = world(), from = monday(firstDay()), last = W.lastDay, done = [];
    let h = notices() + '<div class="wrap"><div class="acts tight" style="margin:0 0 14px">' + btn(icon("plus") + "Add an appointment", "appt", firstDay(), "gold") + "</div>" + legend(null);
    for (let m = from; m <= last; m = add(m, 7)) h += week(m);
    for (let m = monday(S().papersStart); m < from; m = add(m, 7)) done.push(week(m));
    if (done.length) h += '<details id="gone"><summary class="link">Weeks that are over</summary>' + done.join("") + "</details>";
    return h + "</div>";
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
    const d = firstDay(), cook = S().cook || "your partner", f = dinnerFor(d);
    let h = notices() + '<div class="wrap"><section class="card key" data-k="tonight">' + dinnerCard(d, f) + '</section><h2 class="sec">The next days</h2><ul class="items">' + list([1, 2, 3, 4, 5, 6], i => { const k = add(d, i), x = dinnerFor(k); return '<li class="item" data-k="din-' + k + '"><p class="hint">' + esc(longDay(k)) + "</p><h3>" + esc(x.n) + '</h3><details id="dn-' + k + '"><summary class="link">Recipe, ' + x.m + " min</summary>" + recipe(x) + '</details><div class="moves">' + btn("Something else", "dinner", k, "slim") + "</div></li>"; }) + "</ul>";
    h += '<section class="card" data-k="shop"><h2>Shopping list</h2><p class="hint">For the dinners from ' + esc(nearDay(d).toLowerCase()) + " to " + esc(fmt(add(d, 6), {weekday: "long"})) + ".</p>" + shopping(d, 7) + '<div class="acts">' + btn("Copy the list for " + esc(cook), "copyshop", d, "gold") + "</div></section>";
    return h + "</div>";
  },
  setup() {
    const s = S(), t = (id, label, key, hint) => field(id, label, input(id, "time", hhmm(s[key]), 'data-change="time" data-key="' + key + '"'), hint), m = (id, label, key, max, hint, div) => field(id, label, input(id, "number", s[key] / (div || 1), 'min="0" max="' + max + '" step="' + (div ? 0.5 : 5) + '" inputmode="decimal" data-change="number" data-key="' + key + '" data-div="' + (div || 1) + '"'), hint);
    let h = notices() + '<div class="wrap"><section class="card"><h2>Your day</h2><div class="pair">' + t("s-wake", "Up at", "wake") + t("s-out", "Out of the door by", "outBy") + t("s-dinner", "Dinner around", "dinner") + t("s-sleep", "Asleep at", "sleep") + "</div>" + field("s-cook", "Who cooks dinner?", input("s-cook", "text", s.cook || "", 'data-change="textset" data-key="cook"')) + '<div class="pair">' + m("s-lang", "Language, minutes", "language", 120) + m("s-din", "Dinner, minutes", "dinnerLen", 120) + "</div></section>";
    h += '<section class="card"><h2>Work</h2><fieldset><legend>Days you usually work</legend><div class="chips">' + list([1, 2, 3, 4, 5, 6, 0], d => '<label><input type="checkbox" id="wd-' + d + '" value="' + d + '" data-change="workday"' + (s.workDays.includes(d) ? " checked" : "") + ">" + fmt(add("2027-01-03", d), {weekday: "long"}) + "</label>") + '</div></fieldset><div class="pair">' + m("s-week", "Hours a week, without breaks", "workWeek", 60, "", 60) + m("s-stretch", "Hours in one go at most", "workStretch", 10, "", 60) + m("s-way", "Minutes to work", "commute", 240) + "</div>" + chips("s-mode", "Usually you get there by", [["car", "Car"], ["public", "Public transport"]], s.commuteMode, "commuteMode") + toggle("The way to a work appointment counts as work", "setting", s.travelCounts, "travelCounts") + "</section>";
    h += '<section class="card"><h2>Papers</h2>' + list(papers(), p => '<div class="pair" data-k="sp-' + esc(p.id) + '">' + field("pn-" + p.id, "Name", input("pn-" + p.id, "text", p.name, 'data-change="paper" data-id="' + esc(p.id) + '" data-key="name"')) + field("ph-" + p.id, "Hand-in", input("ph-" + p.id, "date", p.handIn, 'data-change="paper" data-id="' + esc(p.id) + '" data-key="handIn"')) + field("pg-" + p.id, "Hours it needs", input("pg-" + p.id, "number", num(p.goal, 100), 'min="1" max="999" data-change="paper" data-id="' + esc(p.id) + '" data-key="goal"')) + "</div>") + '<div class="pair">' + field("s-stop", "Finished how many days before the hand-in?", input("s-stop", "number", s.stopBefore, 'min="0" max="21" data-change="number" data-key="stopBefore" data-div="1"')) + field("s-start", "Start on", input("s-start", "date", s.papersStart, 'data-change="textset" data-key="papersStart"')) + "</div>" + (papers().length < 2 ? '<div class="acts">' + btn("Add a paper", "newpaper") + "</div>" : "") + "</section>";
    return h + "</div>";
  },
  help() {
    const s = S();
    return notices() + '<div class="wrap">' + list([
      ["He tells you what comes next", ["Under Now you see one thing at a time: what it is, how long it still takes and what comes after it. The golden disc behind Bubutchki gets smaller with the time that is left.", "A sound tells you when the next thing begins and when only five minutes are left. That only works while he is open on the screen. A phone that is locked stays quiet."]],
      ["Tell him anything", ["The cat button at the bottom is for sentences like: Thursday 10:00 appointment with Frau K., one hour, 30 minutes to get there. He puts it into the day and moves the rest. You can also speak, with the microphone on the keyboard.", "Several things at once are fine, one per line. Cancel the dentist works, and so does move the dentist to Friday.", "He understands English and German. Nothing you tell him leaves this phone."]],
      ["When the day goes differently", ["Ten more minutes moves the next things and makes the next break shorter. Appointments stay where they are.", "Plan again from now is for bigger changes. Everything before that is over, and he asks where you are and plans the rest.", "Something came up puts an appointment into the day right now."]],
      ["The stopwatch", ["Every appointment has one button that changes with you: I'm leaving now, it's starting, it's over, I'm back. If it takes longer than planned, the rest of the day moves while the clock is still running.", "Time you spend on work appointments counts towards your " + span(s.workWeek) + " a week, so your other days get shorter."]],
      ["Hours", ["He plans, you write down. After each paper block he asks how much you really worked. Nothing is counted by itself, and breaks never count, not for the papers and not for work.", "One book on the pile is ten hours."]],
      ["Reading", ["The reading list has its own page and waits until you have a moment. In the car he leaves you alone. When you take public transport, change the ride to public transport and the next text shows up there.", "New literature can go to the top or to the end, and every text can move up or down."]],
      ["Dinner", ["Each day has an idea with lots of vegetables that somebody else can cook for you. Something else gives you another one, and the recipe can be copied and sent."]],
      ["Where your things are", ["Only on this phone, inside this app. There is no account, and nobody else can see them, not even Claude.", "That also means: if you delete the app from your screen, everything in it is gone. Under Keep it safe you can save a copy, and bring it back later or on another phone.", "When Claude makes something for him in a chat, it comes in there too, as a file or pasted."]],
      ["With a screen reader", ["Every page starts at its title, and every part has a heading. The seconds are not read out. When the next thing begins, you hear what it is."]]
    ], ([h, t], i) => '<details class="card" id="help-' + i + '"><summary><h2 style="display:inline;font-size:1.15em">' + esc(h) + '</h2></summary><div style="margin-top:12px">' + list(t, x => "<p>" + esc(x) + "</p>") + "</div></details>") + '<p class="hint">Version ' + VERSION + "</p></div>";
  },
  /* a new phone */
  hello() {
    return notices() + '<div class="wrap"><section class="card key" data-k="bring"><h2>Bring your things in</h2><p>Your papers, steps, texts and appointments are in a file that Claude sent you in the chat. Only you have it.</p><ol class="todo">' + list([["Open the chat with Claude on this phone", "Tap the file there."], ["Save it", "Tap the share sign, then <em>Save to Files</em>."], ["Come back here and open it", "It is under Recents."]], ([h, t], i) => '<li><span class="n">' + (i + 1) + "</span><span><b>" + h + "</b>" + t + "</span></li>") + '</ol><div class="acts">' + openFile("Open the file", "gold big") + '</div><div class="acts tight">' + btn("Paste it instead", "paste", null, "slim") + btn("Start with nothing", "empty", null, "slim") + "</div></section></div>";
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
function strip(blocks, tiny) {
  const from = Math.min(S().wake, ...blocks.filter(b => b.kind !== "sleep").map(b => b.start)), to = S().sleep;
  return '<div class="strip' + (tiny ? " tiny" : "") + '" aria-hidden="true">' + list(blocks.filter(b => b.kind !== "sleep" && b.start < to), b => '<i class="' + kindClass(b) + '" style="width:' + ((Math.min(b.end, to) - b.start) / (to - from) * 100).toFixed(2) + '%"></i>') + "</div>" + (tiny ? "" : '<p class="hours" aria-hidden="true"><span>' + hm(from) + "</span><span>" + hm(five((from + to) / 2)) + "</span><span>" + hm(to) + "</span></p>");
}
function legend(blocks) {
  const P = papers(), l = [["job", "k-job", "Work"], ...P.slice(0, 2).map((p, i) => ["paper" + p.id, "k-p" + (i + 1), p.short || p.name]), ["appt", "k-appt", "Appointment"], ["travel", "k-travel", "On the way"], ["language", "k-language", "Language"], ["dinner", "k-dinner", "Dinner"], ["home", "k-home", "Household"], ["rest", "k-rest", "Yours"]];
  const sumOf = k => blocks ? Plan.sum(blocks, b => (b.kind === "paper" ? "paper" + b.paper : ["pause", "free", "land"].includes(b.kind) ? "rest" : b.kind === "notes" ? "appt" : b.kind) === k ? b.kind === "paper" ? b.rounds * S().round : b.end - b.start : 0) : 0;
  return '<ul class="legend">' + list(l.filter(([k]) => !blocks || sumOf(k)), ([k, c, t]) => '<li><i class="' + c + '"></i>' + esc(t) + (blocks ? " " + span(sumOf(k)) : "") + "</li>") + "</ul>";
}
function dayList(blocks, C, isToday, n, d) {
  let h = "", group = null;
  for (const b of blocks) {
    if (b.kind === "sleep" && b.start === 0) continue;
    const g = b.start >= S().sleep - S().wind && b.where === "home" ? "Bedtime" : Words.placeWord(b.where, C);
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
  if (b.kind === "paper") h += "<p>" + roundTimes(b).map((r, i) => "Round " + (i + 1) + ": " + r).join("<br>") + "</p>";
  if (b.kind === "travel" && !past) h += chips("ride-" + b.id, "This ride is by", [["car", "Car"], ["public", "Public transport"]], b.mode, "ride");
  if (b.kind === "dinner") h += recipe(C.dinner), a.push(btn("Something else", "dinner", d, "slim"), btn("Copy for " + esc(C.cook), "copydinner", d, "slim"));
  if (b.kind === "appt") a.push(btn("Change", "appt", "id:" + b.appt, "slim"));
  if (isToday && !ui.preview) {
    if (b.kind === "paper" && (past || now)) a.push(btn("Write down hours", "log", b.paper, "slim"));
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
  const W = world(), w = W.week(m), pm = Plan.sum(w.days, d => Plan.sum(W.blocks(d), b => b.kind === "paper" ? b.rounds * W.S.round : 0)), end = w.days[6];
  return '<section class="week" data-k="wk-' + m + '"><h2>' + (fmt(m, {month: "long"}) === fmt(end, {month: "long"}) ? fmt(m, {day: "numeric"}) : shortDay(m)) + " to " + shortDay(end) + "</h2><p>Work " + span(Plan.sum(w.days, d => w.plan[d])) + ", papers " + span(pm) + "</p>"
    + (w.over ? '<div class="card key"><p><b>' + span(w.over) + " of work have no place this week yet.</b> Which day could take them?</p><div class=\"moves\">" + list(w.days.filter(d => d >= today() && !w.fixed[d] && w.plan[d] === 0 && W.place(d) !== "off"), d => btn(fmt(d, {weekday: "long"}), "giveday", d + ":" + Math.min(w.over, W.S.workDayMax), "slim")) + btn("Leave them out this week", "lessweek", m + ":" + (w.target - w.over), "slim") + "</div></div>" : "")
    + '<ul class="wd">' + list(w.days.filter(d => d <= W.lastDay), d => {
      const r = rec(d), bl = d === today() && started() ? blocksNow() : W.blocks(d), place = W.place(d), hol = W.holiday(d), before = d < W.S.papersStart;
      const byPaper = papers().map(p => [p, Plan.sum(bl, b => b.kind === "paper" && b.paper === p.id ? b.rounds * W.S.round : 0)]).filter(x => x[1]);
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
const recipe = x => '<h3>For two</h3><p>' + x.need.map(esc).join(", ") + '</p><ol class="todo">' + list(x.do, (s, i) => '<li><span class="n">' + (i + 1) + "</span><span>" + esc(s) + "</span></li>") + "</ol>";
const dinnerCard = (d, x) => '<p class="hint">' + esc(nearDay(d)) + ", " + x.m + " min" + (x.a < x.m ? ", only " + x.a + " of them are work" : "") + "</p><h2>" + esc(x.n) + "</h2>" + recipe(x) + '<div class="acts">' + btn("Copy for " + esc(S().cook || "your partner"), "copydinner", d, "gold") + btn("Something else", "dinner", d) + "</div>";
const shopItems = (d, n) => { const l = []; for (let i = 0; i < n; i++) { const x = dinnerFor(add(d, i)); if (x.id !== "order-in") l.push([add(d, i), x]); } return l; };
const shopping = (d, n) => list(shopItems(d, n), ([k, x]) => "<h3>" + esc(fmt(k, {weekday: "long"})) + ", " + esc(x.n) + "</h3><p>" + x.need.map(esc).join(", ") + "</p>");

/* what belongs on top right now: the stopwatch of an appointment, what to do, a question, the buttons */
function rightNow(c, C) {
  const b = c.b, r = running(), mine = b.appt && b.way !== "back" && b.kind !== "notes" ? b.appt : null;
  const soon = !r && !mine && !ui.preview && c.blocks.find(x => { const a = x.kind === "appt" && x.end > c.n && Store.one("appts", x.appt); return a && x.start - c.n < (num(a.there, 0) ? num(a.there, 0) + S().early + S().ready + 10 : 15) && !clockOf(a, today()).over; });
  const watchCard = r || mine ? stopwatch(r ? r.a.id : mine, c) || "" : "", ask = prompts(c, C), busy = !!watchCard || !["pause", "free", "land"].includes(b.kind);
  const doing = watchCard && mine && b.kind !== "travel" ? (Words.line(b, C) && b.kind !== "appt" ? '<p class="say1">' + esc(Words.line(b, C)) + "</p>" : "") : doCard(c, C);
  return watchCard + (busy ? "" : ask) + doing + buttons(c, mine) + (soon ? stopwatch(soon.appt, c) || "" : "") + (busy ? ask : "");
}
/* what to do right now */
function doCard(c, C) {
  const b = c.b, sub = c.sub;
  const card = (h, body, k) => '<section class="card key" data-k="do-' + (k || b.kind) + '"><h2>' + h + "</h2>" + body + "</section>";
  if (b.kind === "paper") {
    const s = b.phase === "write" ? stepNow(b.paper) : null, p = paperOf(b.paper) || {}, kind = b.phase === "write" ? (s && Words.ROUND[s.kind] ? s.kind : "write") : b.phase, tips = Words.ROUND[kind], times = roundTimes(b);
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
  if (b.kind === "dinner") return card(esc(C.dinner.n), recipe(C.dinner) + '<div class="acts">' + btn("Copy for " + esc(C.cook), "copydinner", C.date) + btn("Something else", "dinner", C.date) + "</div>");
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
  const open = c.blocks.filter(b => b.kind === "paper" && b.end <= c.n && b.rounds > 0 && !b.skipped && !answered(b.id)), b = open.pop();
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
  const mode = a.modeThere || a.mode || S().apptMode;
  openSheet(edit ? "Change the appointment" : now ? "Something came up" : "New appointment", '<form data-form="appt"><input type="hidden" id="a-id" value="' + esc(edit ? a.id : "") + '">' + field("a-title", "What is it?", input("a-title", "text", a.title || "", 'maxlength="160" placeholder="' + (now ? "Phone call, a visit, anything" : "Appointment with") + '"'), "Initials are enough for people.")
    + '<div class="pair">' + field("a-date", "Day", input("a-date", "date", a.date, "required")) + field("a-start", "Starts at", input("a-start", "time", hhmm(toMin(a.start)), "required")) + "</div>"
    + field("a-min", "How long, in minutes?", input("a-min", "number", num(a.minutes, 60), 'min="5" max="900" inputmode="numeric" required')) + '<div class="moves" style="margin:-8px 0 18px">' + list([30, 45, 60, 90, 120], m => btn(span(m), "fill", "a-min:" + m, "slim")) + "</div>"
    + field("a-there", "Minutes to get there", input("a-there", "number", num(a.there, 0), 'min="0" max="300" inputmode="numeric"'), "0 when it is online, or where you already are.") + '<div class="moves" style="margin:-8px 0 18px">' + list([0, 15, 30, 45, 60], m => btn(m + "", "fill", "a-there:" + m, "slim")) + "</div>"
    + chips("a-mode", "How do you get there?", [["public", "Public transport"], ["car", "Car"]], mode) + chips("a-job", "What is it for?", [["1", "Work"], ["", "Private"]], a.job === false ? "" : "1")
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
function hop() { const h = document.querySelector(".cat .hop"), s = $("scene"); h.classList.remove("jump"); void h.getBoundingClientRect(); h.classList.add("jump"); petting = true; s.dataset.face = "happy"; shown.face = "happy"; setTimeout(() => { petting = false; h.classList.remove("jump"); }, 1700); }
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
const recipeText = (d, x) => x.n + "\n" + (nearDay(d) === "Today" ? "Tonight" : longDay(d)) + ", " + x.m + " minutes\n\nFor two:\n" + x.need.map(n => "- " + n).join("\n") + "\n\n" + x.do.map((s, i) => (i + 1) + ". " + s).join("\n");

/* the rest of the day again, from where she is */
function again(how, morning, light) {
  const c = current(), d = today(), W = bare(), snap = Store.snap([["days", d]]), was = {...cur};
  const [loc, to] = how === "work" ? ["base", null] : how.split(">"), place = W.place(d), extra = {};
  if (how === "home" && place !== "home") extra.place = "home";
  if (how === "work") extra.place = "office";
  if (light) extra.light = true;
  if (Object.keys(extra).length) { Store.patch("days", d, extra); memo = bareMemo = null; }
  const B = bare(), past = Plan.cut(c.blocks, Math.floor(c.n)), did = Plan.sum(past, b => b.kind === "paper" && !b.skipped ? b.rounds : 0);
  let rounds = Math.max(cur.rounds, B.rounds(d)); if (light) rounds = did + Math.floor(Math.max(0, rounds - did) / 2);
  const r = Plan.replan(d, B, c.n, {old: c.blocks, loc, to: to || undefined, morning, job: Math.max(cur.job, place === "off" ? 0 : B.jobFor(d)), rounds});
  cur = {date: d, key: B.sign(d), ...r}; store(); closeSheet(); refresh(); Feel.done(); hop();
  toast("Everything before " + hm(Math.floor(c.n)) + " is over. Here is the rest of your day.", () => { Store.back(snap); cur = was; memo = bareMemo = null; });
  lastUnit = null; go("now");
}

const ACT = {
  go: a => go(a), close: closeSheet,
  day(a, el, e) { e.preventDefault(); ui.date = a; ui.open = null; go("day"); },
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
  auto() { const d = ui.date || firstDay(); patchDay(d, {work: undefined, sets: undefined, light: undefined}); },
  giveday(a) { const [d, m] = a.split(":"); patchDay(d, {work: +m}); toast(fmt(d, {weekday: "long"}) + " takes " + span(+m) + "."); },
  lessweek(a) { const [m, x] = a.split(":"), was = Store.data.settings.weekWork; Store.settings({weekWork: {...(was || {}), [m]: +x}}); refresh(); toast("This week has " + span(+x) + " of work then.", () => Store.settings({weekWork: was})); },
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
  dinner(a) { if (locked()) return; const near = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map(i => dinnerFor(add(a, i)).id), i = DINNERS.findIndex(x => x.id === dinnerFor(a).id), l = [...ROTA.slice(i + 1), ...ROTA.slice(0, i + 1)], quick = world().isWork(a), x = l.find(y => !near.includes(y.id) && (!quick || y.m <= 40)) || l[0]; patchDay(a, {dinner: x.id}); say("New idea: " + x.n); },
  copydinner: a => copy(recipeText(a, dinnerFor(a)), "Copied. Paste it into a message to " + (S().cook || "your partner") + "."),
  copyshop: a => copy("Shopping list\n" + shopItems(a, 7).map(([k, x]) => "\n" + fmt(k, {weekday: "long"}) + ": " + x.n + "\n" + x.need.map(n => "- " + n).join("\n")).join("\n"), "The shopping list is copied."),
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
  const there = x ? x.there : 0, base = place === "office" ? S().commute : place === "else" ? num(rec(today()).travel, S().commute) : 0;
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
  log() { const early = val("l-early"), m = +val("l-min") * (early ? 60 : 1); if (!(m > 0)) return; closeSheet(); addLog(pick("l-what"), m, early ? add(S().papersStart, -1) : val("l-date") || today(), val("l-note"), val("l-block")); refresh(); },
  editlog() { Store.patch("log", val("e-id"), {what: pick("e-what"), minutes: Math.round(+val("e-min")), date: val("e-date"), note: val("e-note") || undefined}); closeSheet(); refresh(); toast("Changed."); },
  appt() {
    const id = val("a-id"), was = id ? Store.one("appts", id) : {}, s = toMin(val("a-start")); if (s === null) return;
    const b = {...was, title: val("a-title") || "Appointment", date: val("a-date"), start: hm(s), minutes: Math.max(5, +val("a-min") || 60), there: Math.max(0, +val("a-there") || 0), back: val("a-back") === "" ? undefined : +val("a-back"), mode: pick("a-mode"), modeThere: undefined, modeBack: undefined, job: !!pick("a-job"), place: val("a-place") || undefined, weekly: $("a-weekly").checked || undefined, at: Date.now()};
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
  place: v => { const d = ui.date || firstDay(); setPlace(d, v); },
  placeName: v => patchDay(ui.date || firstDay(), {placeName: v}), travel: v => patchDay(ui.date || firstDay(), {travel: Math.max(0, +v || 0)}),
  mode(v, el) { if (locked()) return; const d = ui.date || firstDay(), back = el.name === "modeBack"; const bl = d === today() && started() ? blocksNow() : world().blocks(d), b = bl.find(x => x.kind === "travel" && !x.appt && (back ? x.to === "home" : x.to === "base")); rideMode(d, b || {to: back ? "home" : "base"}, v); refresh(); },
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
document.addEventListener("input", e => { const el = e.target; if (el.dataset.input === "when") { ui.preview.min = +el.value; lastUnit = null; tick(true); } if (el.id === "told") ui.draft = el.value; });
document.addEventListener("submit", e => { const f = e.target.closest("[data-form]"); if (f) { e.preventDefault(); FORM[f.dataset.form](f); } });
$("tellbtn").addEventListener("click", () => { if (Store.blank) return toast("First bring your things in, then he knows what to do."); if (!locked()) tellSheet(); });
document.addEventListener("keydown", e => { if (e.target.id === "told" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("tellform").requestSubmit(); } });
const pet = () => { hop(); Feel.pet(); };
$("cat").addEventListener("click", pet);
$("cat").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pet(); } });

/* ══ 7 the talk with him ══
   tell.js understands, this part does it and answers. A message is {me} or
   {text, done: [{t, d}], snap, edit, ask: {id, way, len}, opts: [[label, act, arg]], links: [[label, href]], pre, list, to} */
const examples = () => { const p = papers()[0]; return ["Thursday 10:00 appointment with Frau K., one hour, 30 minutes to get there", "I'm at home today", "Running 20 minutes late", ...(p ? ["I worked 40 minutes on " + (p.short || p.name)] : []), "Remind me to call the printer by Friday"]; };
function tellSheet() {
  openSheet("Tell Bubutchki", "", null);
  drawTalk();
  setTimeout(() => { const t = $("told"); if (t) t.focus(); }, 60);
}
function message(m, i) {
  if (m.me) return '<div class="say me" data-k="m' + i + '">' + esc(m.me) + "</div>";
  const row = (b, q) => (q ? "<p>" + q + "</p>" : "") + '<div class="moves"' + (q ? ' role="group" aria-label="' + q + '"' : "") + ">" + b + "</div>";
  let h = (m.text ? "<p>" + esc(m.text) + "</p>" : "") + list(m.done || [], x => "<p><b>" + esc(x.t) + "</b>" + (x.d ? "<br>" + esc(x.d) : "") + "</p>");
  if (m.ask && m.ask.len) h += row(list([30, 45, 60, 90, 120], x => btn(span(x), "apptfix", m.ask.id + ":minutes:" + x + ":" + i, "slim")), "How long does it take?");
  if (m.ask && m.ask.way) h += row(list([0, 15, 30, 45, 60], x => btn(x ? x + "\u00a0min" : "None", "apptfix", m.ask.id + ":there:" + x + ":" + i, "slim")), "How many minutes is the way there?");
  if (m.opts) h += row(list(m.opts, ([t, a, v]) => btn(esc(t), a, v, "slim")));
  if (m.links) h += row(list(m.links, ([t, u]) => '<a class="btn slim gold" href="' + esc(u) + '">' + esc(t) + "</a>"));
  if (m.snap || m.edit) h += row((m.edit ? btn("Change", "appt", "id:" + m.edit, "slim") : "") + (m.snap ? btn("Undo", "undotalk", i, "slim") : ""));
  return '<div class="say cat1" data-k="m' + i + '">' + h + "</div>";
}
function drawTalk() {
  if (!sheet.open || !$("sheetbody")) return;
  const draft = $("told") ? $("told").value : ui.draft || "";
  body('<div class="talk" id="talk" aria-live="polite">' + list(ui.talk, message) + "</div>"
    + '<form data-form="tell" id="tellform">' + field("told", "What should he know?", '<textarea id="told" rows="3" enterkeyhint="send"></textarea>') + '<div class="acts"><button class="btn gold big">Tell him</button>' + btn("Fill in a form instead", "appt", firstDay()) + "</div></form>"
    + (ui.talk.length ? "" : '<p class="hint" style="margin-top:20px">In your own words, English or German. You can also speak, with the microphone on the keyboard. For example:</p><ul class="eg">' + list(examples(), e => '<li><button type="button" data-act="eg" data-arg="' + esc(e) + '">' + esc(e) + "</button></li>") + "</ul>"));
  if ($("told") && $("told").value !== draft) $("told").value = draft;
  const last = $("talk").lastElementChild; if (last && ui.talk.length > 2) last.scrollIntoView({block: "nearest"});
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
  const hold = (col, id) => { snap.push(...Store.snap([[col, id]])); };
  const okDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "") && !isNaN(Plan.day(d)) ? d : null;
  for (const a of actions) {
    const d = okDate(a.date);
    if (a.do === "appt" && d && toMin(a.start) !== null) {
      const title = String(a.title || "Appointment").slice(0, 160), same = Store.list("appts").find(x => x.date === d && toMin(x.start) === toMin(a.start) && String(x.title).toLowerCase() === title.toLowerCase());
      if (same) { done.push({t: same.title, d: "That one is already in. " + apptLine(same.id).d}); out.edit = same.id; continue; }
      const id = Store.id(); hold("appts", id);
      const b = {title, date: d, start: hm(toMin(a.start)), minutes: Math.max(5, Math.min(900, num(a.minutes, 60))), there: Math.max(0, Math.min(300, num(a.there, 0))), job: a.job !== false, at: Date.now()};
      if (["car", "public"].includes(a.mode)) b.mode = a.mode; if (a.weekly) b.weekly = true;
      Store.put("appts", id, b); memo = bareMemo = null; settle();
      done.push(apptLine(id));
      out.edit = id; out.ask = {id, len: !!a.guessed, way: num(a.there, null) === null};
    } else if (a.do === "place" && d && ["office", "home", "else", "off"].includes(a.place)) {
      hold("days", d); const some = {place: a.place}; if (a.placeName) some.placeName = String(a.placeName).slice(0, 80);
      Store.patch("days", d, some); done.push({t: longDay(d), d: ({office: "At work", home: "At home", else: "At " + (some.placeName || "another place"), off: "Day off"})[a.place] + ". The day is planned again."});
    } else if (a.do === "mode" && d && ["car", "public"].includes(a.mode)) {
      hold("days", d); rideMode(d, null, a.mode); done.push({t: longDay(d), d: a.mode === "car" ? "By car, nothing to read." : "Public transport. The next text waits for you on the way."});
    } else if (a.do === "work" && d) { hold("days", d); Store.patch("days", d, {work: five(Math.min(720, num(a.minutes, 0)))}); done.push({t: longDay(d), d: span(five(Math.min(720, num(a.minutes, 0)))) + " of work."}); }
    else if (a.do === "light" && d) { hold("days", d); Store.patch("days", d, {light: true}); done.push({t: longDay(d), d: "Lighter now. Half of the paper time is gone from it."}); }
    else if (a.do === "late") {
      const r = started() && lateBy(Math.max(5, Math.min(300, five(num(a.minutes, 10)))));
      if (r) { hold("days", today()); cur = {...cur, blocks: r.blocks}; store(); done.push({t: "Everything moves back a little", d: "Appointments stay where they are." + r.how}); }
    } else if (a.do === "log" && (a.what === "job" || paperOf(a.what)) && num(a.minutes, 0) > 0) {
      const id = Store.id(), k = d || today(), near = nearDay(k); hold("log", id);
      Store.put("log", id, {what: a.what, minutes: Math.min(1440, Math.round(+a.minutes)), date: k, at: Date.now()}); memo = null;
      done.push({t: what(a.what) + ", " + span(+a.minutes), d: "Written down for " + (/^(Today|Yesterday|Tomorrow)$/.test(near) ? near.toLowerCase() : near) + ". " + (a.what === "job" ? span(world().week(k).done) + " this week." : span(world().logged(a.what)) + " in all.")}); Feel.logged();
    } else if (a.do === "task" && a.title) {
      const id = Store.id(), home = a.area === "home"; hold("tasks", id);
      Store.put("tasks", id, {title: String(a.title).slice(0, 300), minutes: Math.max(5, Math.min(600, num(a.minutes, 30))), dread: 0, area: home ? "home" : "job", ...(home ? {date: d || today()} : d ? {due: d} : {}), order: Date.now()});
      done.push({t: String(a.title), d: home ? "In your day on " + longDay(d || today()) + "." : "On your work list" + (d ? ", until " + longDay(d) : "") + "."}); out.task = id;
    }
  }
  memo = bareMemo = null; settle();
  if (!done.length) return {text: "That didn't change anything."};
  return {...out, snap, done};
}
/* an appointment falls through: one date of a weekly one, or all of it */
function takeOut(id, date, all) {
  const x = Store.one("appts", id), snap = snapDay(["appts", id]);
  if (x.weekly && !all) Store.patch("appts", id, {skip: [...(x.skip || []), date]}); else Store.del("appts", id);
  memo = bareMemo = null; settle();
  return {snap, done: [{t: x.title, d: (all && x.weekly ? "Taken out for every week" : "Taken out on " + longDay(date)) + ". The day is planned without it."}], opts: x.weekly && !all ? [["Take it out for every week", "cancelall", id]] : undefined};
}
/* an appointment goes to another day or time. Of a weekly one only this date */
function moveTo(id, date, to) {
  const x = Store.one("appts", id), t = Tell.newTime({a: x, date}, to, today()), nid = x.weekly ? Store.id() : id, snap = snapDay(["appts", id], ["appts", nid]);
  if (x.weekly) {
    const {id: i0, weekly, skip, until, clocks, ...rest} = x;
    Store.patch("appts", id, {skip: [...(x.skip || []), date]});
    Store.put("appts", nid, {...rest, ...t, at: Date.now()});
  } else Store.patch("appts", id, {...t, clock: undefined, at: Date.now()});
  memo = bareMemo = null; settle();
  return {snap, edit: nid, done: [apptLine(nid)]};
}
const nameOf = x => x.title + ", " + nearDay(x.date) + " " + hm(toMin(x.start));
/* the answer to one thing she said. many: there was more than one, so he doesn't ask back about each */
function answer(x, i, many) {
  const cand = l => l.map(y => ({id: y.a.id, date: y.date, name: nameOf({title: y.a.title, date: y.date, start: y.a.start})}));
  if (x.crisis) return {text: "That sounds very heavy, and you don't have to carry it alone. Please talk to a person now. In Germany the TelefonSeelsorge listens day and night, for free: 116 123 or 0800 111 0 111. If you are in danger right now, call 112.", links: [["Call 116 123", "tel:116123"], ["Call 112", "tel:112"]]};
  if (x.hello) return {text: x.hello};
  if (x.hard) { const on = started() && current().b.kind !== "sleep"; return {text: "Then the day gets smaller. You don't have to decide anything else.", opts: [[on ? "Make the rest of today lighter" : "Make the next day lighter", "hardlight", i], ...(on ? [["Ten minutes of nothing", "hardpause", i]] : [])]}; }
  if (x.next) return x.next.length ? {done: x.next.map(y => apptLine(y.a.id, y.date))} : {text: x.on ? "No appointment on " + longDay(x.on) + "." : "No appointments are waiting for you."};
  if (x.cancel) {
    const l = cand(x.cancel);
    if (x.exact) return takeOut(l[0].id, l[0].date);
    return l.length ? {text: l.length === 1 ? "Do you mean this one?" : "Which one should I take out?", list: l, opts: [...l.map((y, k) => [y.name, "cancelpick", i + ":" + k]), ["None of these", "whatnot", i]]} : {text: "There is no appointment I could take out."};
  }
  if (x.move) {
    const l = cand(x.move);
    if (x.exact && x.to) return moveTo(l[0].id, l[0].date, x.to);
    return l.length ? {text: l.length === 1 ? (x.to ? "Do you mean this one?" : "Where should this one go?") : "Which one should I move?", list: l, to: x.to, opts: [...l.map((y, k) => [y.name, "movepick", i + ":" + k]), ["None of these", "whatnot", i]]} : {text: "There is no appointment I could move."};
  }
  if (x.when) { ui.pending = x.text; return {text: "At what time on " + longDay(x.when) + "?", pre: {title: x.title, date: x.when}, opts: [["Fill in the form", "preappt", i]]}; }
  if (x.actions && x.actions[0].do === "reading") return {text: "Something to read. Have a look at it, then it goes on the list.", pre: x.actions[0], opts: [["Open it", "preread", i]]};
  if (x.actions && x.sure) { const r = act(x.actions); if (r.ask && (many || !(r.ask.len || r.ask.way))) delete r.ask; return r; }
  const g = x.guess || {};
  return {text: "I'm not sure what to do with that. What is it?", pre: {title: g.title || x.what || "", ...(g.date ? {date: g.date} : {}), ...(g.start ? {start: g.start} : {})}, word: x.what || "", opts: [["An appointment", "preappt", i], ["Something for work", "whattask", i + ":job"], ["Something at home", "whattask", i + ":home"], ["Something to read", "preread", i], ["Never mind", "whatnot", i]]};
}
function told(t) {
  t = t.trim(); if (!t) return;
  ui.draft = "";
  const pack = packIn(t);
  if (pack) { ui.talk.push({me: "Something from Claude"}, {text: "I'm looking at it."}); closeSheet(); return takeIn(pack); }
  ui.talk.push({me: t.length > 600 ? t.slice(0, 600) + " ..." : t});
  const C = {today: today(), now: Math.floor(nowMin()), names: [S().cook], papers: papers().map(p => ({id: p.id, name: p.name, short: p.short, words: p.words})), appts: Store.list("appts")};
  let l = null;
  if (ui.pending) { const j = Tell.read(ui.pending + ", " + (/^\d{1,2}$/.test(t) ? "at " + t : t), C); if (j.length === 1 && j[0].sure && j[0].actions) l = j; ui.pending = null; }
  l = l || Tell.read(t, C);
  for (const x of l) ui.talk.push(answer(x, ui.talk.length, l.length > 2));
  refresh(); drawTalk(); Feel.tap();
}
const used = i => { const m = ui.talk[+i]; if (m) m.opts = undefined; return m || {}; };
Object.assign(ACT, {
  eg(a) { $("told").value = a; $("told").focus(); },
  undotalk(a) { const m = ui.talk[+a]; Store.back(m.snap); Object.assign(m, {done: [{t: "Undone", d: ""}], text: undefined, snap: undefined, edit: undefined, ask: undefined, opts: undefined}); memo = bareMemo = null; refresh(); drawTalk(); },
  apptfix(a) { const [id, k, v, i] = a.split(":"), m = ui.talk[+i]; if (!Store.one("appts", id)) return; Store.patch("appts", id, {[k]: +v}); memo = bareMemo = null; settle(); m.ask = {...m.ask, [k === "there" ? "way" : "len"]: false}; m.done = [apptLine(id)]; refresh(); drawTalk(); },
  cancelpick(a) { const [i, k] = a.split(":"), m = used(i), x = m.list[+k]; ui.talk.push({me: x.name}, takeOut(x.id, x.date)); refresh(); drawTalk(); },
  cancelall(id) { const m = ui.talk.find(y => (y.opts || []).some(o => o[1] === "cancelall" && o[2] === id)); if (m) m.opts = undefined; if (Store.one("appts", id)) ui.talk.push(takeOut(id, today(), true)); refresh(); drawTalk(); },
  movepick(a) { const [i, k] = a.split(":"), m = used(i), x = m.list[+k]; if (!m.to) return apptSheet("id:" + x.id); ui.talk.push({me: x.name}, moveTo(x.id, x.date, m.to)); refresh(); drawTalk(); },
  whatnot(i) { used(i); ui.talk.push({text: "Fine."}); drawTalk(); },
  whattask(a) { const [i, area] = a.split(":"), m = used(i); ui.talk.push(act([{do: "task", title: m.word.charAt(0).toUpperCase() + m.word.slice(1), area, date: area === "home" ? (m.pre.date || today()) : m.pre.date || null}])); refresh(); drawTalk(); },
  preappt(i) { const m = used(i); ui.pending = null; apptSheet((m.pre || {}).date || firstDay(), m.pre); },
  preread(i) { const m = used(i), p = m.pre || {}; readSheet(null, {title: p.title || m.word || "", author: p.author || "", year: p.year || "", ...(p.paper ? {paper: p.paper} : {})}); },
  hardlight(i) { used(i); const on = started() && current().b.kind !== "sleep", d = on ? today() : firstDay() > today() || nowMin() < 720 ? firstDay() : add(today(), 1), r = act([{do: "light", date: d}]); ui.talk.push(r); refresh(); drawTalk(); },
  hardpause(i) {
    used(i); const c = current(), n = Math.floor(c.n);
    if (["appt", "travel", "sleep"].includes(c.b.kind)) { ui.talk.push({text: "Stay where you are. Breathe out longer than you breathe in, ten times. Nothing else counts right now."}); return drawTalk(); }
    const end = Math.min(1435, five(n + 12)), past = Plan.cut(c.blocks, n).concat({id: "pause-" + n + "h", kind: "pause", start: n, end, where: c.b.where, why: "nothing"});
    const r = Plan.replan(today(), bare(), end, {old: c.blocks, past, loc: Plan.locAt(c.blocks, c.n), job: cur.job, rounds: cur.rounds});
    closeSheet(); if (change({blocks: r.blocks}, "Ten minutes. The day waits.")) { lastUnit = null; go("now"); }
  }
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
FORM.tell = () => { const t = val("told"); $("told").value = ""; told(t); };
FORM.paste = () => { const o = packIn(val("pt")); if (!o) return toast("I can't read that. It has to be the whole text, from the first bracket to the last."); closeSheet(); takeIn(o); };
CHANGE.file = async (v, el) => {
  const f = el.files && el.files[0]; if (!f) return;
  let t = ""; try { t = await f.text(); } catch (e) {}
  el.value = "";
  const o = packIn(t); if (o) takeIn(o); else toast("That file isn't one of mine. Look for one whose name begins with Bubutchki.");
};

/* the menu */
function drawMenu() {
  menu.innerHTML = '<div class="sheethead"><h2 id="menuhead" tabindex="-1">More</h2><button type="button" class="x" data-act="closemenu" aria-label="Close the menu">' + icon("x") + '</button></div><nav aria-label="More pages"><ul>' + list([["reading", "book", "Reading list"], ["work", "list", "Work list"], ["dinner", "bowl", "Dinner"], ["safe", "safe", "Keep it safe"], ["setup", "gear", "Set up"], ["help", "help", "How it works"], ...(standalone() ? [] : [["install", "phone", "On your phone screen"]])], ([p, i, t]) => '<li><a href="#' + p + '"' + (ui.page === p ? ' aria-current="page"' : "") + ">" + icon(i) + t + "</a></li>") + "</ul></nav>" + toggle("Sound and vibration", "sound", Feel.on) + toggle("Larger text", "large", ui.large);
}
ACT.closemenu = () => menu.close();
$("menubtn").addEventListener("click", () => { drawMenu(); menu.showModal(); $("menuhead").focus(); });
menu.addEventListener("click", e => { if (e.target.closest("nav a")) menu.close(); });

/* ══ 9 start ══ */
const saveUI = () => keep(UI, {large: ui.large, minutes: ui.minutes, stay: ui.stay});
const look = () => { document.documentElement.dataset.text = ui.large ? "large" : ""; };
function render() {
  LEDE.dinner = "Lots of vegetables, no meat, and " + (S().cook || "your partner") + " can make it.";
  const page = pageNow();
  document.body.dataset.page = page;
  head();
  morph(view, PAGES[page]());
  document.querySelectorAll(".tabs a").forEach(a => { if (a.getAttribute("href") === "#" + ui.page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
}
function refresh() { memo = bareMemo = null; settle(); pin(); render(); }
function go(page) { if (location.hash !== "#" + page) location.hash = page; else route(); }
function route(first) {
  const p = location.hash.slice(1), was = ui.page;
  ui.page = PAGES[p] ? p : "now";
  if (ui.page !== "day") ui.open = null; else if (was !== "day" && !ui.date) ui.date = firstDay();
  closeSheet(); render();
  if (first !== true && (was !== ui.page || p)) { window.scrollTo(0, 0); $("hTitle").focus({preventScroll: true}); }
}
addEventListener("hashchange", route);
document.querySelector('.tabs a[href="#day"]').addEventListener("click", () => { ui.date = firstDay(); if (ui.page === "day") render(); });

/* once a second: the timer. The page below only changes when something new begins */
let lastUnit = null, lastRing = null, warned = null, lastDate = null;
function tick(quiet) {
  const behind = document.hidden && !quiet;                           // another tab is in front: nothing to draw, but he still rings
  if (lastDate !== today()) { lastDate = today(); memo = bareMemo = null; settle(); if (!behind) render(); }
  if (!behind) { head(); const w = $("sw"); if (w) text(w, watch(+w.dataset.t)); }
  if (!started() || Store.blank) return;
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
window.App = {ui, refresh, told, act, current, version: VERSION};
})();
