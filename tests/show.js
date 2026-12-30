// node tests/show.js 2027-01-04 : prints a day the way the planner sees it
const P = require("../plan.js");
const papers = [
  {id: "one", name: "Rivers", goal: 100, handIn: "2027-02-15", order: 1},
  {id: "two", name: "Old bridges", goal: 100, handIn: "2027-02-15", order: 2}];
/* an example week: half a job, up early */
const settings = {wake: 360, outBy: 420, commute: 40, workWeek: 1200, workDays: [1, 2, 4]};
const data = extra => ({days: {}, appts: [
  {id: "team", title: "Team meeting", date: "2027-01-04", start: "10:00", minutes: 75, there: 0, job: true, weekly: true},
  {id: "print", title: "Print shop", date: "2027-01-14", start: "14:30", minutes: 90, there: 15, job: true}], log: [], papers, chores: [{id: "shop", title: "Shopping", minutes: 60, every: [5]}, {id: "wash", wash: true, hang: 20, title: "Laundry", every: [6]}], ...extra, settings: {...settings, ...((extra || {}).settings || {})}});
const show = (blocks) => blocks.map(b => `${P.hm(b.start).padStart(5)} ${String(b.end - b.start).padStart(4)}  ${b.kind.padEnd(9)} ${(b.where || "").padEnd(7)} ${b.title || b.step || b.why || b.paper || b.to || ""}${b.rounds ? " x" + b.rounds : ""}`).join("\n");
if (require.main === module) {
  const W = P.world(data(), "2026-12-30");
  const dates = process.argv.slice(2);
  for (const d of dates) { console.log("\n" + d, P.day(d).toDateString(), "job", P.span(W.jobFor(d)), "rounds", W.rounds(d)); console.log(show(W.blocks(d))); }
  let tot = {}, l = 0;
  for (let d = "2027-01-04"; d <= "2027-02-15"; d = P.add(d, 1)) for (const b of W.blocks(d)) { if (b.kind === "paper") { tot[b.paper + " " + b.phase] = (tot[b.paper + " " + b.phase] || 0) + b.rounds * 20 / 60; } if (b.kind === "language") l++; }
  console.log(tot, "language days", l);
  for (let m = "2027-01-04"; m < "2027-02-16"; m = P.add(m, 7)) { const w = W.week(m); console.log(m, P.span(P.sum(w.days, d => w.plan[d])), "over", w.over, w.days.map(d => P.span(w.plan[d])).join(" | ")); }
}
module.exports = {P, data, show, papers};
