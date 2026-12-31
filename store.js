/* Where everything is kept: on this phone, inside this app, and nowhere else. No account and no server.
   Every change is written down at once. A copy from the start of the day lies next to it, in case the first one ever
   breaks. The page "Keep it safe" makes a file of everything and reads one back in. */
(() => {
"use strict";
const KEY = "bubutchki-keeps-time", SAFE = KEY + "-safe";
const COLS = {papers: "papers", days: "days", appts: "appointments", log: "log", tasks: "tasks", reading: "reading", steps: "steps", shop: "shopping"};
const NAMES = Object.fromEntries(Object.entries(COLS).map(([k, v]) => [v, k]));
const clean = o => JSON.parse(JSON.stringify(o));                     // drops what is undefined
const plain = o => !!o && typeof o === "object" && !Array.isArray(o);
const bare = d => { if (!d) return d; const {id, ...rest} = d; return rest; };
const blank = () => ({settings: {}, papers: {}, days: {}, appts: {}, log: {}, tasks: {}, reading: {}, steps: {}, shop: {}});

const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
function whole(o) {
  if (!plain(o)) return null;
  const d = blank();
  for (const k of Object.keys(d)) if (plain(o[k])) d[k] = o[k];
  return d;
}
const morning = read(SAFE) || {};
let good = whole(read(KEY)), data = good || whole(morning.data) || blank(), full = false, safeDay = morning.at;
const heard = [];
let soon = null;

function write() {
  const day = new Date().toDateString();
  try {
    if (good && safeDay !== day) { safeDay = day; localStorage.setItem(SAFE, '{"at":' + JSON.stringify(day) + ',"data":' + localStorage.getItem(KEY) + "}"); }
  } catch (e) {}
  try { localStorage.setItem(KEY, JSON.stringify(data)); good = true; full = false; }
  catch (e) {
    // no room: the copy from the morning has to go first
    try { localStorage.removeItem(SAFE); localStorage.setItem(KEY, JSON.stringify(data)); good = true; full = false; } catch (e2) { full = true; }
  }
}
const tell = () => { clearTimeout(soon); soon = setTimeout(() => heard.forEach(f => f()), 0); };
const save = () => { write(); tell(); };

/* some fields of a document. A field that is undefined goes away */
function mix(doc, some) {
  const out = {...(doc || {}), ...clean(some)};
  for (const k of Object.keys(some)) if (some[k] === undefined || some[k] === null) delete out[k];
  return out;
}
const okId = id => /^[A-Za-z0-9._-]{1,80}$/.test(id) && !["__proto__", "constructor", "prototype"].includes(id);
/* "appointments/x" -> ["appts", "x"], "settings/main" -> ["settings", null], anything else null */
function placeOf(path) {
  if (path === "settings/main") return ["settings", null];
  const [c, id, more] = String(path).split("/");
  return NAMES[c] && okId(id || "") && more === undefined ? [NAMES[c], id] : null;
}

const Store = {
  get data() { return data; },
  /* the phone didn't let him write the last change down */
  get full() { return full; },
  /* a new phone: nothing in here yet */
  get blank() { return !Object.keys(data.papers).length && !Object.keys(data.appts).length && !Object.keys(data.settings).length && !Object.keys(data.log).length; },
  list: col => Object.values(data[col]),
  one: (col, id) => data[col][id] || null,
  id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
  /* put writes a whole document, patch some fields of it */
  put(col, id, body) { data[col] = {...data[col], [id]: {...bare(clean(body)), id}}; save(); return id; },
  patch(col, id, some) { data[col] = {...data[col], [id]: {...mix(bare(data[col][id]), some), id}}; save(); return id; },
  /* the same as patch, but nothing on the page depends on it, so nobody is told */
  note(col, id, some) { data[col] = {...data[col], [id]: {...mix(bare(data[col][id]), some), id}}; write(); },
  del(col, id) { const {[id]: gone, ...rest} = data[col]; data[col] = rest; save(); return gone; },
  settings(some) { data.settings = mix(data.settings, some); save(); },
  /* many changes with one way back */
  snap: list => list.map(([col, id]) => col === "settings" ? [col, null, clean(data.settings)] : [col, id, data[col][id] ? clean(data[col][id]) : null]),
  back(snap) {
    for (const [col, id, was] of snap) {
      if (col === "settings") data.settings = clean(was || {});
      else if (was) data[col] = {...data[col], [id]: was};
      else { const {[id]: gone, ...rest} = data[col]; data[col] = rest; }
    }
    save();
  },
  /* what a letter wants (see post.js): put adds something new and never replaces, patch changes fields, del takes away.
     Gives back the way back */
  apply(ops) {
    const snap = [];
    for (const o of Array.isArray(ops) ? ops : []) {
      const path = o && (o.put || o.patch || o.del), at = path && placeOf(path);
      if (!at) continue;
      const [col, id] = at;
      if (col === "settings") {
        if (!plain(o.data)) continue;
        snap.push(["settings", null, clean(data.settings)]);
        data.settings = o.put ? {...clean(o.data), ...data.settings} : mix(data.settings, o.data);
        continue;
      }
      const was = data[col][id];
      if (o.put ? was || !plain(o.data) : !was) continue;
      snap.push([col, id, was ? clean(was) : null]);
      if (o.del) { const {[id]: gone, ...rest} = data[col]; data[col] = rest; }
      else data[col] = {...data[col], [id]: {...(o.put ? bare(clean(o.data)) : mix(bare(was), o.data)), id}};
    }
    if (snap.length) save();
    return snap.reverse();
  },
  /* everything as {"papers/x": {...}, "settings/main": {...}}, and back */
  docs() {
    const out = {"settings/main": clean(data.settings)};
    for (const [k, c] of Object.entries(COLS)) for (const [id, d] of Object.entries(data[k])) out[c + "/" + id] = clean(bare(d));
    return out;
  },
  fill(docs) {
    const d = blank();
    for (const [path, body] of Object.entries(docs || {})) {
      const at = placeOf(path);
      if (!at || !plain(body)) continue;
      if (at[0] === "settings") d.settings = clean(body); else d[at[0]][at[1]] = {...bare(clean(body)), id: at[1]};
    }
    data = d; save();
  },
  on: f => heard.push(f)
};
/* the same app in a second tab */
addEventListener("storage", e => { if (e.key !== KEY) return; const d = whole(read(KEY)); if (d) { data = d; tell(); } });
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
window.Store = Store;
})();
