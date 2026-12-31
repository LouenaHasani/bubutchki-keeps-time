// node tests/plan.test.js : checks the planner with fixed cases and a few thousand random days
const {P, data, show, papers} = require("./show.js");
let fails = 0, n = 0;
const ok = (c, msg, extra) => { n++; if (!c) { fails++; if (fails < 12) console.log("FAIL", msg, extra || ""); } };
const kinds = (b, k) => b.filter(x => x.kind === k);
const len = l => P.sum(l, b => b.end - b.start);
function sound(b, name, S) {
  ok(b[0].start === 0 && b[b.length - 1].end === 1440, name + ": whole day covered", b[0].start + " " + b[b.length - 1].end);
  for (let i = 0; i < b.length; i++) {
    ok(b[i].end > b[i].start, name + ": no empty block", JSON.stringify(b[i]));
    if (i) ok(b[i].start === b[i - 1].end, name + ": no gap or overlap", JSON.stringify([b[i - 1], b[i]]));
    if (b[i].kind === "paper") ok(b[i].end - b[i].start === b[i].rounds * 20 + (b[i].rounds - 1) * 5 || b[i].cut, name + ": rounds fit the block", JSON.stringify(b[i]));
  }
  ok(new Set(b.map(x => x.id)).size === b.length, name + ": ids are unique", b.map(x => x.id).join(" "));
}
const noWash = W => W;

/* every normal day until the hand-in */
{
  const W = noWash(P.world(data(), "2026-12-30"));
  for (let d = "2027-01-04"; d <= "2027-02-16"; d = P.add(d, 1)) {
    const b = W.blocks(d); sound(b, d);
    ok(len(kinds(b, "language")) >= 30, d + ": language 30");
    ok(len(kinds(b, "dinner")) >= 30, d + ": dinner 30");
    ok(len(kinds(b, "job")) + len(kinds(b, "appt").filter(x => x.job)) + len(kinds(b, "travel").filter(x => x.counts)) === W.jobFor(d) || d === "2027-02-15", d + ": work fits", len(kinds(b, "job")) + " " + W.jobFor(d));
    let run = 0; for (const x of b) { if (x.kind === "job" || (x.kind === "appt" && x.job)) run += x.end - x.start; else if (x.end - x.start >= 40) run = 0; ok(run <= 390, d + ": not much more than 5 hours in one go", run); }
    if (W.isWork(d)) { const out = b.find(x => x.kind === "travel"); ok(out && out.start === 420, d + ": out at 7:00"); }
  }
  ok(!W.isWork("2027-01-06"), "Epiphany is no work day");
  ok(W.miles.one.doneBy === "2027-02-10" && W.miles.one.rest === "2027-02-12" && W.miles.one.proof.join() === "2027-02-13,2027-02-14", "milestones", JSON.stringify(W.miles.one));
}
/* random days: appointments, places, plans made again in the middle of the day */
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = l => l[Math.floor(rnd() * l.length)];
for (let i = 0; i < 4000; i++) {
  const d = P.add("2027-01-04", Math.floor(rnd() * 43)), appts = [];
  let at = 420 + Math.floor(rnd() * 40) * 5;
  const count = Math.floor(rnd() * 4);
  for (let k = 0; k < count; k++) {
    const there = pick([0, 0, 15, 30, 45, 60]), m = pick([30, 45, 60, 90, 120]);
    at += there + 15; if (at + m > 1290) break;
    appts.push({id: "a" + k, title: "A" + k, date: d, start: P.hm(at), minutes: m, there, job: rnd() > .3});
    at += m + there + 10 + Math.floor(rnd() * 50) * 5;
  }
  const day = pick([{}, {}, {place: "home"}, {place: "else", travel: 30}, {place: "off"}, {light: true}, {sets: 8}, {work: 300}, {place: "home", work: 420}]);
  const W = noWash(P.world(data({appts, days: {[d]: day}, settings: {evenings: rnd() > .7}}), d));
  const b = W.blocks(d), name = "random " + i + " " + d + " " + JSON.stringify(day) + JSON.stringify(appts.map(a => [a.start, a.minutes, a.there]));
  sound(b, name);
  for (const a of appts) { const x = b.find(y => y.kind === "appt" && y.appt === a.id); ok(x && x.start === P.toMin(a.start) && x.end === P.toMin(a.start) + a.minutes, name + ": appointment at its time", a.start + " " + (x && P.hm(x.start) + "-" + P.hm(x.end))); }
  ok(kinds(b, "dinner").length === 1 && len(kinds(b, "dinner")) >= 30, name + ": dinner", show(kinds(b, "dinner")));
  const now = 380 + Math.floor(rnd() * 900);
  const inAppt = b.find(x => x.kind === "appt" && x.start <= now && now < x.end);
  if (!inAppt) {
    const r = P.replan(d, W, now, {loc: pick(["home", "base", "out"]), to: pick([undefined, "home", "base"]), morning: now < 600 && rnd() > .6}).blocks;
    sound(r, name + " again at " + P.hm(now));
  }
}
/* days with their own times, with things left out, and with a time that is fixed for a paper */
for (let i = 0; i < 4000; i++) {
  const d = P.add("2027-01-04", Math.floor(rnd() * 36)), maybe = (p, f) => rnd() < p ? f() : undefined, step = (a, b) => a + 15 * Math.floor(rnd() * ((b - a) / 15 + 1));
  const day = JSON.parse(JSON.stringify({...pick([{}, {}, {place: "home"}, {place: "else", travel: 30}, {place: "off"}, {light: true}, {sets: 0}]), wake: maybe(.4, () => step(270, 600)), out: maybe(.3, () => step(330, 660)), dinnerAt: maybe(.4, () => step(1020, 1290)), sleep: maybe(.4, () => step(1230, 1440)), without: maybe(.4, () => pick([["language"], ["home"], ["home", "language"]]))}));
  const appts = rnd() < .4 ? [{id: "p", title: "Paper time", date: d, start: P.hm(step(600, 1020)), minutes: pick([25, 45, 60, 90, 120]), there: 0, paper: pick(["one", "two"])}] : [];
  const W = P.world(data({appts, days: {[d]: day}}), d), b = W.blocks(d), name = "own times " + i + " " + d + " " + JSON.stringify(day) + JSON.stringify(appts), S = W.rules(d), rest = b.some(x => x.part === "restday");
  sound(b, name);
  ok(kinds(b, "dinner").length === 1 && len(kinds(b, "dinner")) >= 30, name + ": dinner", show(kinds(b, "dinner")));
  if ((day.without || []).includes("language")) ok(!kinds(b, "language").length, name + ": language left out"); else if (day.place !== "off" && !appts.length) ok(kinds(b, "language").length === 1 || S.sleep - S.wind - S.dinner < 90, name + ": language", show(b));
  if ((day.without || []).includes("home")) ok(!kinds(b, "home").length, name + ": chores left out");
  if (!appts.length && day.dinnerAt) { const x = kinds(b, "dinner")[0]; ok(Math.abs(x.start - day.dinnerAt) <= 30, name + ": dinner at its time", P.hm(x.start)); }
  if (!appts.length && day.wake && day.place !== "off" && !rest) ok(b[0].kind === "sleep" && b[0].end <= day.wake && b[0].end >= Math.min(day.wake, S.outBy - 25), name + ": up at its time", P.hm(b[0].end));
  if (day.sleep) { const x = b[b.length - 1]; ok(x.end - x.start <= 1440 - S.sleep + 30 && (x.kind !== "sleep" || x.start >= S.sleep), name + ": bed at its time", show([x])); }
  if (appts.length) {
    const x = b.find(y => y.appt === "p" && y.kind === "appt"); ok(x && x.start === P.toMin(appts[0].start) && x.paper === appts[0].paper && x.rounds >= 1 && !x.job, name + ": paper time at its time", JSON.stringify(x));
    const plain = P.world(data({days: {[d]: day}}), d).blocks(d), r = l => P.sum(l, y => y.rounds || 0);
    ok(r(b) <= Math.max(r(plain), x.rounds) + 3, name + ": the fixed time is part of the day's paper time", r(b) + " " + r(plain));
  }
  const now = 380 + Math.floor(rnd() * 900), at = b.find(x => x.start <= now && now < x.end);
  if (at.kind !== "appt") sound(P.replan(d, W, now, {loc: pick(["home", "base", "out"]), to: pick([undefined, "home"]), morning: now < 600 && rnd() > .6}).blocks, name + " again at " + P.hm(now));
  if (["wake", "out", "dinnerAt", "sleep", "without"].some(k => day[k] !== undefined)) ok(W.sign(d) !== P.world(data({appts}), d).sign(d), name + ": he notices the change");
}
{ // a call early in the morning at home
  const at = (start, day) => P.world(data({appts: [{id: "c", title: "Call", date: "2027-01-13", start, minutes: 30, there: 0}], days: {"2027-01-13": day || {}}}), "2027-01-13").blocks("2027-01-13");
  for (const [s, day] of [["7:00"], ["6:45"], ["7:15"], ["9:00", {wake: 510}], ["10:00", {wake: 585}], ["9:00", {wake: 540}], ["8:00", {place: "off", wake: 450}]]) { const b = at(s, day), x = b.find(y => y.kind === "appt"); sound(b, "early call " + s); ok(x.start === P.toMin(s) && x.end === x.start + 30, "early call at " + s + " stays at its time", show(b.slice(0, 8))); }
  ok(at("10:00", {wake: 585})[0].end === 575, "and she only gets up as early as she has to", P.hm(at("10:00", {wake: 585})[0].end));
  ok(at("13:00", {place: "off", wake: 540})[0].end === 540, "a day off with a chosen time to get up");
}
ok(P.world(data({days: {"2027-01-11": {ideas: ["a"], dinner: "b"}}}), "2027-01-11").sign("2027-01-11") === P.world(data(), "2027-01-11").sign("2027-01-11"), "choosing dinner doesn't change the plan");
/* the stopwatch: an appointment that runs over moves the rest of the day */
for (let i = 0; i < 1500; i++) {
  const d = pick(["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-16"]), start = 480 + Math.floor(rnd() * 80) * 5, there = pick([15, 30, 45]);
  const m = pick([30, 60, 90]), a = {id: "x", title: "X", date: d, start: P.hm(start), minutes: m, there, job: true};
  const W = P.world(data({appts: [a]}), d), b = W.blocks(d);
  const s0 = start + Math.floor(rnd() * 25) - 5, e0 = s0 + m + Math.floor(rnd() * 80) - 15;
  const past = P.until(b, "x", s0, e0);
  const r = P.replan(d, W, e0, {past, loc: "out", to: pick(["home", "base"]), travel: pick([0, 20, 40]), notes: "x"}).blocks;
  sound(r, "stopwatch " + i + " " + d + " " + JSON.stringify(a) + " " + P.hm(s0) + "-" + P.hm(e0));
  const x = r.find(y => y.kind === "appt"); ok(x && x.start === s0 && x.end >= e0 && x.end < e0 + 5, "stopwatch time kept", JSON.stringify(x));
  ok(kinds(r, "dinner").length === 1, "stopwatch: dinner stays");
}
/* ten more minutes, finished early, left out: the day stays whole and appointments stay where they are */
for (let i = 0; i < 3000; i++) {
  const d = pick(["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-16"]);
  const W = P.world(data({days: {[d]: pick([{}, {place: "home"}, {place: "else", travel: 25}])}}), d);
  let b = W.blocks(d);
  const fixed = b.filter(x => x.kind === "appt").map(x => x.start + "-" + x.end).join();
  const trail = [];
  for (let k = 0; k < 6; k++) {
    const now = 365 + rnd() * 940, j = b.findIndex(x => x.start <= now && now < x.end), what = pick(["delay", "pull", "skip", "again"]);
    let r = null;
    if (b[j].kind === "appt") continue;
    if (what === "delay") r = P.delay(b, j, b[j].kind === "paper" ? 25 : 10);
    else if (what === "pull") r = P.pull(b, j, now);
    else if (what === "skip") r = b[j].kind === "dinner" ? null : P.skip(b, j);
    else r = P.replan(d, W, now, {old: b, loc: P.locAt(b, now)}).blocks;
    if (r) { b = r; trail.push(what + "@" + P.hm(now)); sound(b, "small change " + i + " " + what + " " + d + " " + P.hm(now)); }
    ok(what === "again" || b.filter(x => x.kind === "appt").map(x => x.start + "-" + x.end).join() === fixed, "appointments don't move: " + what, d + " " + P.hm(now) + " was " + fixed + " is " + b.filter(x => x.kind === "appt").map(x => x.start + "-" + x.end).join() + " steps " + trail.join(" "));
  }
}
/* an appointment comes in during the day: what is over and what she is doing stays, the new one is in, nothing overlaps */
for (let i = 0; i < 4000; i++) {
  const d = pick(["2027-01-11", "2027-01-12", "2027-01-13", "2027-01-14", "2027-01-16"]), place = pick([{}, {place: "home"}, {place: "else", travel: 25}]);
  const W0 = P.world(data({days: {[d]: place}}), d), old = W0.blocks(d), now = 365 + rnd() * 880;
  const base = data({days: {[d]: place}}), a = {id: "new", title: "New", date: d, start: P.hm(Math.min(1290, Math.ceil(now / 5) * 5 + 5 * Math.floor(rnd() * 90))), minutes: pick([30, 45, 60, 90, 120]), there: pick([0, 15, 30, 45]), job: rnd() < 0.7};
  const W = P.world({...base, appts: [...base.appts, a]}, d), r = P.carryOn(d, W, now, old, true), b = r.blocks, k = old.findIndex(x => x.start <= now && now < x.end);
  sound(b, "came in " + i + " " + d + " " + P.hm(now) + " " + JSON.stringify(a));
  ok(old.slice(0, k).every((x, j) => b[j].id === x.id && b[j].end === x.end), "what is over stays", i);
  const at = b.find(x => x.appt === "new" && x.kind === "appt");
  ok(at && at.end === Math.min(1435, P.toMin(a.start) + a.minutes) || (at && at.end > P.toMin(a.start)), "the new appointment is in the day", i + " " + d + " " + P.hm(now) + " " + JSON.stringify(a));
  const lead = P.toMin(a.start) - a.there - (a.there ? 20 : 0);
  if (lead >= old[k].end && old[k].kind !== "appt" && !old[k].appt && old[k].end % 5 === 0) ok(b[k].id === old[k].id && b[k].end === old[k].end, "she finishes what she is doing", i + " " + d + " " + P.hm(now) + " " + JSON.stringify(old[k]) + JSON.stringify(b[k]) + JSON.stringify(a));
}
/* logged hours make the plan lighter, and never heavier than the cap */
{
  const log = [{what: "one", date: "2027-01-03", minutes: 60 * 60}, {what: "two", date: "2027-01-03", minutes: 50 * 60}];
  const a = P.world(data(), "2027-01-04"), b = P.world(data({log}), "2027-01-04");
  const tot = W => { let s = 0; for (let d = "2027-01-04"; d <= "2027-02-10"; d = P.add(d, 1)) s += W.rounds(d) / 3; return s; };
  console.log("hours carved out until 10 Feb: nothing logged", tot(a).toFixed(0), " 110 h logged before", tot(b).toFixed(0), " one/two", (b.carved("one") / 60).toFixed(0), (b.carved("two") / 60).toFixed(0));
  ok(tot(b) >= 90 && tot(b) <= tot(a), "lighter when ahead", tot(b));
}
/* a day for only one paper: the other one gets its time on other days */
{
  const a = P.world(data(), "2027-01-04"), all = W => [W.carved("one"), W.carved("two")];
  for (const id of ["one", "two"]) for (const d of ["2027-01-06", "2027-01-08", "2027-01-10"]) {
    const W = P.world(data({days: {[d]: {only: id}}}), "2027-01-04"), b = W.blocks(d);
    sound(b, "only " + id + " " + d);
    ok(kinds(b, "paper").length && kinds(b, "paper").every(x => x.paper === id), "only this paper on " + d, JSON.stringify(kinds(b, "paper").map(x => x.paper)));
    ok(Math.abs(P.sum(all(W), x => x) - P.sum(all(a), x => x)) <= 60 && Math.abs(all(W)[0] - all(a)[0]) <= 360, "both still get their hours", all(W) + " / " + all(a));
    ok(W.sign(d) !== a.sign(d), "a day that is running notices it");
  }
  ok(P.world(data({days: {"2027-01-06": {only: "gone"}}}), "2027-01-04").blocks("2027-01-06").some(x => x.kind === "paper"), "a paper that isn't there changes nothing");
}
/* a long Tuesday makes Thursday shorter */
{
  const log = [{what: "job", date: "2027-01-11", minutes: 400}, {what: "job", date: "2027-01-12", minutes: 520}];
  const W = P.world(data({log, appts: []}), "2027-01-13");
  ok(W.jobFor("2027-01-14") === 280, "Thursday after a long Tuesday", W.jobFor("2027-01-14"));
  const V = P.world(data({appts: [], days: {"2027-01-11": {work: 300}, "2027-01-12": {work: 300}, "2027-01-14": {work: 300}}}), "2027-01-10");
  ok(V.week("2027-01-11").over === 300, "five hours without a place", V.week("2027-01-11").over);
}
for (const [f, w, e] of [[6, 2, false], [7, 2, false], [8, 2, false], [8, 2, true], [5, 2, false], [5, 1, false], [4, 2, false]]) {
  const W = noWash(P.world(data({settings: {setsFree: f, setsWork: w, evenings: e}}), "2026-12-30"));
  console.log("free days", f, "h, work days", w, "h", e ? "+evenings" : "", "→ total until hand-in", ((W.carved("one") + W.carved("two")) / 60).toFixed(0), "h");
}
console.log(n + " checks, " + fails + " failed");
process.exit(fails ? 1 : 0);
