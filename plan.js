/* The planner. It turns one date into a list of blocks without a gap, from midnight to midnight.
   No page code in here, so it can be tested on its own (tests/plan.test.js runs it in Node).

   All times are minutes since midnight (6:00 is 360). Dates are strings like "2027-01-04".
   A block: {id, kind, start, end, where, ...}
     kind   sleep care travel job pause appt notes land paper language dinner home free wind
     where  home office else way out

   What decides a day:
     settings   DEFAULTS below, changed on the page "Set up"
     day        where she is, how she gets there and home, work and paper time changed by hand, other times for getting up,
                leaving, dinner and bed, and what is left out (days/<date>)
     appts      appointments with the way there and back
     log        hours she wrote down herself. Breaks never count, not for work and not for the papers
   The week's work is spread over the work days that are left, so when an appointment takes longer the other
   days get shorter by themselves. */
(function (root) {
"use strict";

const DEFAULTS = {
  wake: 420,             // up at 7:00
  outBy: 480,            // out of the door by 8:00
  sleep: 1320,           // asleep at 22:00
  wind: 45,              // minutes to wind down before that
  dinner: 1140,          // dinner around 19:00
  dinnerLen: 45,         // never less than 30
  language: 30,
  commute: 30,
  commuteMode: "car",    // "car": no reading. "public": the next text from the reading list
  pickup: null,          // somebody picks her up from work at this time (1080 is 18:00). Whoever leaves earlier takes public transport
  commutePublic: null,   // minutes to work by public transport, when that takes another time than commute
  waitDays: [],          // weekdays on which she always waits until she gets picked up, 0 is Sunday
  apptMode: "public",
  workWeek: 1800,        // minutes of real work a week, without breaks
  workDays: [1, 2, 3, 4, 5],   // Monday to Friday (Sunday is 0)
  workStretch: 300,      // never more than 5 hours of work in one go
  workDayMax: 480,
  workBlock: 75, workPause: 10, snackPause: 20,
  round: 20, pause: 5, rounds: 3, setBreak: 15, longBreak: 60,
  setsFree: 6,           // paper sets on a day without work. One set is 3 rounds of 20 minutes, so 1 hour
  setsWork: 2,           // paper sets on a day with work
  papersStart: "2027-01-04",
  stopBefore: 5,         // the papers are finished this many days before the hand-in
  ready: 10,             // shoes, coat, keys before leaving for an appointment
  early: 10,             // be there 10 minutes early
  notes: 10,             // and write down what matters afterwards
  travelCounts: true     // the way to a work appointment counts as work
};

/* Bavaria. On these days there is no work and the shops are closed. */
const HOLIDAYS = {
  "2027-01-01": "New Year", "2027-01-06": "Epiphany", "2027-03-26": "Good Friday", "2027-03-29": "Easter Monday",
  "2027-05-01": "May Day", "2027-05-06": "Ascension Day", "2027-05-17": "Whit Monday", "2027-05-27": "Corpus Christi",
  "2027-08-15": "Assumption Day", "2027-10-03": "German Unity Day", "2027-11-01": "All Saints", "2027-12-25": "Christmas Day",
  "2027-12-26": "St Stephen's Day"
};

/* ── dates and times ── */
const pad = n => String(n).padStart(2, "0");
const key = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const day = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
const add = (k, n) => { const d = day(k); d.setDate(d.getDate() + n); return key(d); };
const dow = k => day(k).getDay();
const diff = (a, b) => Math.round((day(b) - day(a)) / 864e5);          // days from a to b
const monday = k => add(k, -((dow(k) + 6) % 7));
const hm = m => Math.floor((((m % 1440) + 1440) % 1440) / 60) + ":" + pad(Math.round(m) % 60);
const five = m => Math.round(m / 5) * 5;
const toMin = s => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(s ?? "").trim()); return m ? +m[1] * 60 + +m[2] : null; };
const span = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + r : "") : r + " min"; };
const num = (v, d) => (v === null || v === undefined || v === "" || !isFinite(+v)) ? d : +v;
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);

/* ── small steps of the morning and the evening ── */
const MORNING_OUT = [["up", 5], ["bath", 30], ["teeth", 5], ["dress", 10], ["bag", 5], ["shoes", 5]];
const MORNING_HOME = [["up", 10], ["bath", 35], ["teeth", 5], ["dress", 10], ["coffee", 10], ["look", 5]];
const EVENING = [["tomorrow", 10], ["teeth2", 10], ["bed", 25]];

/* ── appointments ── */
function cleanAppt(a, S) {
  const start = typeof a.start === "number" ? a.start : toMin(a.start);
  if (start === null || !a.date) return null;
  const minutes = Math.max(5, five(num(a.minutes, 60)));
  const there = Math.max(0, five(num(a.there, 0)));
  return {
    id: a.id, title: String(a.title || "Appointment"), date: a.date, start, end: Math.min(1435, start + minutes), minutes, there,
    back: a.back === undefined || a.back === null || a.back === "" ? null : Math.max(0, five(+a.back || 0)),
    modeThere: a.modeThere || a.mode || S.apptMode, modeBack: a.modeBack || a.mode || S.apptMode,
    job: a.job !== false && !a.paper, paper: a.paper || null, place: a.place || "", note: a.note || "", weekly: !!a.weekly, until: a.until || null, skip: a.skip || [],
    clock: a.clock || null, clocks: a.clocks || null
  };
}
function apptsOn(date, list, S) {
  const out = [];
  for (const raw of list) {
    const a = cleanAppt(raw, S);
    if (!a) continue;
    if (a.weekly) {
      if (date < a.date || (a.until && date > a.until) || dow(date) !== dow(a.date) || a.skip.includes(date)) continue;
      if (HOLIDAYS[date]) continue;
      out.push({...a, date, clock: (a.clocks && a.clocks[date]) || null});
    } else if (a.date === date && !a.skip.includes(date)) out.push(a);
  }
  return out.sort((x, y) => x.start - y.start);
}
/* the rules of one day: getting up, leaving, dinner and bed can be different once. Who gets up later also leaves later */
function rulesOf(S, r) {
  const wake = num(r.wake, null), out = num(r.out, null), dinner = num(r.dinnerAt, null), sleep = num(r.sleep, null);
  if (wake === null && out === null && dinner === null && sleep === null) return S;
  return {...S, wake: wake ?? S.wake, outBy: out ?? (wake === null ? S.outBy : Math.max(wake + 30, S.outBy + wake - S.wake)), dinner: dinner ?? S.dinner, sleep: Math.min(1435, Math.max(sleep ?? S.sleep, (dinner ?? S.dinner) + 60))};
}
/* rounds in a time that is fixed for a paper, like "Tuesday 10 to 12" */
const roundsOf = (a, S) => a.paper ? Math.max(1, Math.floor((a.minutes + S.pause) / (S.round + S.pause))) : 0;
/* a work appointment without a way is in the building, as long as nothing says that it is online: she has to be there for it */
const REMOTE = /online|zoom|teams|webex|skype|video|\bcall\b|phone|telefon|telko|anruf/i;
const inHouse = a => a.job && a.there === 0 && !REMOTE.test(a.title + " " + a.place);
/* what an appointment takes out of the day's work */
const credit = (a, S) => a.job ? a.minutes + (S.travelCounts ? a.there : 0) : 0;

/* ── the way of a paper to its hand-in ── */
function milestones(paper, S, isWork) {
  const handIn = paper.handIn, doneBy = paper.doneBy || add(handIn, -S.stopBefore);
  const between = [];
  for (let d = add(doneBy, 1); d < handIn; d = add(d, 1)) between.push(d);
  // the rest day is the first one without work, so it is a real one
  const rest = between.find(d => !isWork(d)) || between[0] || null;
  return {doneBy, rest, air: between.filter(d => rest && d < rest), proof: between.filter(d => rest && d > rest), handIn};
}

/* ── everything the planner knows ── */
function world(data, today) {
  const S = {...DEFAULTS, ...(data.settings || {})};
  const days = data.days || {}, appts = data.appts || [], log = data.log || [];
  const papers = (data.papers || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  const W = {S, days, papers, today};
  const memo = {on: {}, job: {}, dry: {}, order: null};

  W.holiday = d => HOLIDAYS[d] || null;
  W.rules = d => rulesOf(S, days[d] || {});
  W.choresOn = d => (data.chores || []).filter(c => (c.date ? c.date === d : (c.every || []).includes(dow(d))) && !(c.doneOn || []).includes(d))
    .map(c => ({id: c.id, title: c.title, dated: !!c.date, minutes: Math.max(5, five(num(c.minutes, 30))), wash: !!c.wash, hang: num(c.hang, 20)}));
  // a weekly work meeting doesn't follow her into a day off. Anything with its own date stays, so nothing gets lost
  W.apptsOn = d => memo.on[d] || (memo.on[d] = apptsOn(d, appts, S).filter(a => !(a.weekly && a.job && (days[d] || {}).place === "off")));
  W.usualWork = d => S.workDays.includes(dow(d)) && !HOLIDAYS[d] && d >= S.papersStart;
  W.isWork = d => {
    const r = days[d] || {};
    if (r.place === "off") return false;
    return num(r.work, null) !== null ? +r.work > 0 : W.usualWork(d);
  };
  W.place = d => (days[d] || {}).place || (W.isWork(d) ? "office" : "home");
  W.miles = {};
  for (const p of papers) if (p.handIn) W.miles[p.id] = milestones(p, S, W.isWork);
  W.phase = (d, p) => {
    const m = W.miles[p.id];
    if (!m || d < S.papersStart) return "before";
    if (d <= m.doneBy) return "write";
    if (d === m.rest) return "rest";
    if (m.air.includes(d)) return "air";
    if (m.proof.includes(d)) return "proof";
    return d === m.handIn ? "handin" : "after";
  };
  W.phases = d => papers.map(p => W.phase(d, p));
  W.lastDay = papers.reduce((x, p) => p.handIn && p.handIn > x ? p.handIn : x, S.papersStart);

  W.logged = (what, before) => sum(log, l => l.what === what && (!before || l.date < before) ? num(l.minutes, 0) : 0);
  W.loggedOn = (what, d) => sum(log, l => l.what === what && l.date === d ? num(l.minutes, 0) : 0);

  /* work: the week's hours, spread over the days that are left */
  W.week = k => {
    const m = monday(k);
    if (memo.job[m]) return memo.job[m];
    const all = [0, 1, 2, 3, 4, 5, 6].map(i => add(m, i));
    const target = num((S.weekWork || {})[m], all[6] < S.papersStart ? 0 : S.workWeek);
    const plan = {}, fixed = {};
    let left = target;
    const open = [];
    for (const d of all) {
      const r = days[d] || {}, byAppt = sum(W.apptsOn(d), a => credit(a, S));
      if (d < today) {
        // a day that is over: what she logged, or as planned when nothing was logged
        plan[d] = W.loggedOn("job", d) || (r.plan && num(r.plan.job, null) !== null ? +r.plan.job : num(r.work, null) !== null ? +r.work : W.usualWork(d) && r.place !== "off" ? target / Math.max(1, S.workDays.length) : 0);
        left -= plan[d];
      } else if (r.plan && num(r.plan.job, null) !== null && d === today) { plan[d] = +r.plan.job; left -= plan[d]; fixed[d] = true; }
      else if (num(r.work, null) !== null || r.place === "off") { plan[d] = Math.max(r.place === "off" ? 0 : +r.work, byAppt); left -= plan[d]; fixed[d] = true; }
      else if (W.usualWork(d)) { plan[d] = byAppt; left -= byAppt; open.push(d); }
      else { plan[d] = byAppt; left -= byAppt; }
    }
    // fill the open days evenly, the emptiest first, up to the most she should work in a day
    left = Math.max(0, left);
    let guard = 0;
    while (left >= 5 && open.length && guard++ < 2000) {
      open.sort((a, b) => plan[a] - plan[b] || (a < b ? -1 : 1));
      if (plan[open[0]] >= S.workDayMax) break;
      plan[open[0]] += 5; left -= 5;
    }
    for (const d of all) plan[d] = five(plan[d]);
    return memo.job[m] = {days: all, plan, target, over: left >= 5 ? five(left) : 0, fixed,
      done: sum(all, d => W.loggedOn("job", d))};
  };
  W.jobFor = d => W.week(d).plan[d] || 0;

  /* papers: how many rounds fit, and which paper gets them */
  W.cap = d => {
    const r = days[d] || {};
    if (r.place === "off") return 0;
    if (num(r.sets, null) !== null) return Math.max(0, +r.sets) * S.rounds;
    const ph = W.phases(d);
    let sets = 0;
    if (ph.includes("write")) sets = W.isWork(d) ? S.setsWork : S.setsFree;
    else if (ph.includes("proof")) sets = W.isWork(d) ? S.setsWork : Math.min(4, S.setsFree);
    else if (ph.includes("handin")) sets = 1;
    if (r.light) sets = Math.floor(sets / 2);
    return sets * S.rounds;
  };
  const roundsIn = blocks => sum(blocks, b => (b.kind === "paper" || (b.kind === "appt" && b.paper)) && !b.skipped ? b.rounds || 0 : 0);
  const share = () => {
    if (memo.order) return memo.order;
    memo.order = {rounds: {}, papers: {}, scale: 1};                  // set first: build() asks for it while we count
    const from = today > S.papersStart ? today : S.papersStart, fit = {};
    for (let d = from; d <= W.lastDay; d = add(d, 1)) {
      const r = days[d] || {};
      fit[d] = d === today && r.plan ? roundsIn(r.plan.blocks) : roundsIn(build(d, W, {rounds: W.cap(d), dry: true}));
    }
    const left = {}, writing = d => W.phases(d).includes("write");
    for (const p of papers) left[p.id] = Math.max(0, num(p.goal, 100) * 60 - W.logged(p.id, today));
    // only as much as is needed: when she is ahead, the days get lighter
    const need = sum(papers, p => left[p.id]) / S.round, room = sum(Object.keys(fit).filter(writing), d => fit[d]);
    const scale = room > 0 ? Math.min(1, need / room) : 1;
    memo.order.scale = scale;
    let turn = 0;
    for (const d of Object.keys(fit)) {
      const byHand = num((days[d] || {}).sets, null) !== null || (d === today && (days[d] || {}).plan);
      const n = writing(d) && !byHand ? Math.min(fit[d], Math.ceil(fit[d] * scale / S.rounds) * S.rounds) : fit[d];
      memo.order.rounds[d] = n;
      const list = [], ph = W.phases(d);
      const open = papers.filter((p, i) => ph[i] === "write"), one = open.filter(p => p.id === (days[d] || {}).only), live = one.length ? one : open, proof = papers.filter((p, i) => ph[i] === "proof");
      const sets = Math.ceil(n / S.rounds);
      if (live.length) {
        // one paper for half a day, the one that needs it most. On an even day the other one goes first
        const half = sets > 3 ? 3 : sets;
        const urge = p => left[p.id] / Math.max(1, diff(d, W.miles[p.id].doneBy) + 1);
        let done = 0;
        while (done < sets) {
          const pick = live.slice().sort((a, b) => Math.round(urge(b)) - Math.round(urge(a)) || (turn % 2 ? -1 : 1) * ((a.order || 0) - (b.order || 0)))[0];
          for (let i = 0; i < half && done < sets; i++, done++) { list.push(pick.id); left[pick.id] -= S.rounds * S.round; }
          turn++;
        }
      } else if (proof.length) {
        // one paper per proofreading day
        const at = p => W.miles[p.id].proof.indexOf(d);
        const p = proof.length === 1 ? proof[0] : proof[Math.max(0, at(proof[0])) % proof.length];
        for (let i = 0; i < sets; i++) list.push(p.id);
      } else papers.forEach((p, i) => { if (ph[i] === "handin") list.push(p.id); });
      memo.order.papers[d] = list;
    }
    return memo.order;
  };
  W.rounds = d => { const o = share(); return o.rounds[d] === undefined ? 0 : o.rounds[d]; };
  W.paperFor = (d, i) => { const l = share().papers[d] || []; return l[Math.min(i, l.length - 1)] || (papers[0] || {}).id || null; };
  /* hours still carved out for each paper, from today (or from a minute of today) on */
  W.carved = (id, nowMin) => {
    let m = 0;
    for (let d = today > S.papersStart ? today : S.papersStart; d <= W.lastDay; d = add(d, 1))
      for (const b of W.blocks(d)) if ((b.kind === "paper" || b.kind === "appt") && !b.skipped && b.paper === id && !(d === today && nowMin !== undefined && b.end <= nowMin)) m += (b.rounds || 0) * S.round;
    return m;
  };
  /* the blocks of a day: the ones stored for today once something changed, otherwise worked out fresh */
  W.blocks = d => {
    const r = days[d] || {};
    if (r.plan && r.plan.blocks && d <= today) return r.plan.blocks;
    return memo.dry[d] || (memo.dry[d] = build(d, W));
  };
  /* changes when something outside the plan changed: an appointment from a chat, another place, other hours */
  const {cook, begun, weekWork, commuteMode, apptMode, ...rules} = data.settings || {};
  const rulesKey = Object.keys(rules).sort().map(k => k + rules[k]).join();
  W.sign = d => {
    const r = days[d] || {}, own = [r.wake, r.out, r.dinnerAt, r.sleep].map(v => num(v, null)), without = (r.without || []).slice().sort();
    return JSON.stringify([rulesKey, W.choresOn(d).map(c => [c.id, c.minutes]), W.place(d), r.travel ?? null, num(r.work, null), num(r.sets, null), !!r.light,
      W.apptsOn(d).map(a => [a.id, a.title, a.start, a.minutes, a.there, a.back, a.job, ...(a.paper ? [a.paper] : [])]), ...(own.some(v => v !== null) || without.length ? [own, without] : []), ...(r.only ? [r.only] : []), ...(num(r.commute, null) !== null ? [r.commute] : []),
      ...(num(r.leave, null) !== null ? [["leave", r.leave]] : []), ...(r.own ? ["own"] : []),
      ...(num(S.pickup, null) !== null || num(r.pickup, null) !== null ? [[num(r.pickup, null), r.modeThere || "", r.modeBack || ""]] : [])]);
  };
  W.ways = d => ways(d, W);
  return W;
}

/* ── the way to work and home ──
   When somebody picks her up, the car is only there at two times: in the morning, when everybody leaves the house, and at the
   pick-up time. In between it is public transport.
     modeBack "car"      chosen for this day: she waits until she gets picked up. "public": nobody comes on this day
                         (without it the weekdays in waitDays decide)
     pickup              another pick-up time on this day
     leave               the time she wants to leave work
     own                 she has the car herself, so it is there all day                                            */
function ways(date, W) {
  const rec = W.days[date] || {}, S = rulesOf(W.S, rec), place = W.place(date), away = place === "office" || place === "else";
  const usual = rec.own ? null : num(S.pickup, null), pick = rec.own ? null : place === "office" ? num(rec.pickup, usual) : place === "else" && rec.modeBack === "car" ? num(rec.pickup, null) : null, lift = pick !== null || usual !== null;
  const car = place === "office" ? num(rec.commute, S.commute) : place === "else" ? num(rec.travel, S.commute) : 30, bus = num(rec.commute, num(S.commutePublic, S.commute));
  const len = mode => mode === "public" && place === "office" ? bus : car, goAt = away ? num(rec.leave, null) : null, both = rec.own ? "car" : null;
  const back = rec.modeBack || (pick !== null && goAt === null && (S.waitDays || []).includes(dow(date)) ? "car" : undefined);
  const workBy = m => { const mode = rec.modeThere || both || (lift && S.commuteMode === "car" && m > W.S.outBy + 10 ? "public" : S.commuteMode); return {mode, len: len(mode)}; };
  /* she can go at minute m. at: when she really leaves. She waits for the car when she chose it for this day, or when she would
     still be on the bus when it comes */
  const homeBy = m => {
    const at = goAt !== null && back !== "car" ? Math.max(m, goAt) : m;
    if (pick === null) { const mode = back || both || (lift ? "public" : S.commuteMode); return {at, mode, len: len(mode)}; }
    if (back === "car" || (back !== "public" && (goAt !== null ? at >= pick - 10 : at + bus > pick))) return {at: Math.max(at, pick), mode: "car", len: car, pickup: true};
    return {at, mode: "public", len: bus};
  };
  // from this minute on she doesn't begin anything at work: she wanted to leave, or the car is waiting outside
  const waits = pick !== null && back !== "public" && (goAt === null || back === "car" || goAt >= pick - 10), stop = Math.min(goAt !== null && back !== "car" ? goAt : 1440, waits ? pick : 1440);
  return {pick, lift, bus, car, workBy, homeBy, stop};
}

/* ── one day ──
   opt.from     plan again from this minute. opt.past are the blocks before it
   opt.loc      where she is then: "home", "base" (office or the other place), "out" (on the way or at an appointment)
   opt.morning  true: the morning routine is still to be done                                            */
function build(date, W, opt = {}) {
  const rec = W.days[date] || {}, S = rulesOf(W.S, rec), without = rec.without || [], place = W.place(date), again = opt.from !== undefined && opt.from !== null;
  const past = opt.past || [], out = past.slice();
  const holiday = W.holiday(date), off = place === "off";
  const base = place === "office" ? {name: "office", travel: num(rec.commute, S.commute)} : place === "else" ? {name: "else", travel: num(rec.travel, S.commute)} : null;
  const {pick, bus, workBy, homeBy, stop} = ways(date, W);
  let t = again ? opt.from : S.wake;
  let loc = again ? opt.loc || "home" : "home";

  /* what is still to do */
  const appts = W.apptsOn(date).filter(a => !past.some(b => b.kind === "appt" && b.appt === a.id) && (!again || a.end > t));
  const did = k => past.some(b => b.kind === k && !b.skipped);
  const jobTotal = opt.job !== undefined ? opt.job : W.jobFor(date);
  let jobLeft = jobTotal - sum(past, b => (b.kind === "job" || (b.kind === "appt" && b.job)) && !b.skipped ? b.end - b.start : 0)
    - sum(past, b => b.kind === "travel" && b.counts ? b.end - b.start : 0) - sum(appts, a => credit(a, S));
  jobLeft = off ? 0 : Math.max(0, five(jobLeft));
  const roundsPast = sum(past, b => (b.kind === "paper" || (b.kind === "appt" && b.paper)) && !b.skipped ? b.rounds || 0 : 0);
  // a time that is fixed for a paper is part of the paper time of the day
  let roundsLeft = Math.max(0, (opt.rounds !== undefined ? opt.rounds : W.rounds(date)) - roundsPast - sum(appts, a => roundsOf(a, S)));
  let setNo = past.filter(b => b.kind === "paper").length;
  let dinnerDone = did("dinner"), languageDone = did("language") || without.includes("language");
  const restDay = !off && W.phases(date).length > 0 && W.phases(date).every(p => p === "rest" || p === "after") && W.phases(date).includes("rest") && !jobTotal;
  const handIn = W.phases(date).includes("handin");
  // on a free or a light day only what was put on exactly this day
  const easy = off || restDay || rec.light || without.includes("home");
  const chores = opt.dry || !W.choresOn ? [] : W.choresOn(date).filter(c => (c.dated || !easy) && !past.some(b => b.chore === c.id));
  let stretch = 0, setsRun = 0, jobRun = 0;
  for (const b of past) {
    if (b.kind === "job" || (b.kind === "appt" && b.job)) { stretch += b.end - b.start; jobRun++; }
    else if (b.end - b.start >= 40 && b.kind !== "paper") { stretch = 0; setsRun = 0; }
    if (b.kind === "paper") setsRun++;
  }
  let toBaseLater = false;
  const before = past.filter(b => b.why !== "breathe").pop();
  let arrived = again && loc === "home" && before && before.kind === "travel";
  let laundry = null;

  const where = () => loc === "base" ? base ? base.name : "home" : loc === "out" ? "out" : "home";
  const last = () => out[out.length - 1] || null;
  const push = (kind, len, extra) => {
    len = Math.min(Math.round(len), 1440 - t);                        // the day ends at midnight, also on the way home
    if (len <= 0) return null;
    let id = kind + "-" + t;
    while (out.some(x => x.id === id)) id += "b";
    const b = {id, kind, start: t, end: t + len, where: where(), ...(extra || {})};
    out.push(b); t += len;
    return b;
  };
  /* short leftovers go to the block before instead of becoming a block of their own */
  const rest = (until, extra) => {
    const len = until - t, l = last();
    if (len <= 0) return;
    if (len < 10 && l && ["pause", "free", "land", "language", "home"].includes(l.kind) && l.start >= (again ? opt.from : 0)) { l.end += len; t += len; return; }
    push(len < 30 ? "pause" : "free", len, len < 30 ? {why: "short", ...(extra || {})} : extra);
  };
  const worked = () => { const l = last(); return l && ["job", "paper", "appt", "notes"].includes(l.kind); };
  const fits = room => Math.max(0, Math.min(S.rounds, Math.floor((room + S.pause) / (S.round + S.pause))));
  const setLen = r => r * S.round + (r - 1) * S.pause;

  const holds = appts.map(a => ({a, h0: a.start - (a.there > 0 ? S.early + S.ready : 0) - a.there}));
  const windStart = S.sleep - S.wind;

  /* dinner moves out of the way of an evening appointment: after it if that is not too late, else before */
  let dinnerAt = S.dinner;
  for (const h of holds) {
    const back = h.a.end + (h.a.there > 0 ? S.notes + (h.a.back ?? h.a.there) : 0), before = h.h0 - S.dinnerLen - 5;
    if (h.h0 < dinnerAt + S.dinnerLen && back > dinnerAt) dinnerAt = back + 10 <= 1245 || before < 900 ? back + 10 : before;
  }
  /* language comes after dinner. If the evening is too short for it, it goes into the day */
  const languageEarly = dinnerAt + S.dinnerLen + 15 + S.language > windStart || holds.some(h => h.a.start >= dinnerAt + 30 && h.a.start < windStart);

  function dinner(limit) {
    const len = Math.max(30, Math.min(S.dinnerLen, limit - t));
    push("dinner", len);
    dinnerDone = true; stretch = 0; setsRun = 0;
  }
  function pauseBefore(limit, need) {
    // the break before the next piece of work, or null when there is no room for both
    const long = setsRun >= 3 && limit - t >= S.longBreak + need;
    const len = long ? S.longBreak : [S.setBreak, 10, 5].find(p => limit - t >= p + need);
    return len === undefined ? null : {len, long};
  }
  function paperSet(limit) {
    const min = setLen(1);
    let brk = null;
    if (worked()) { brk = pauseBefore(limit, min); if (!brk) return false; }
    const r = Math.min(roundsLeft, fits(limit - t - (brk ? brk.len : 0)));
    if (r < 1) return false;
    // the washing machine starts in the break before a set and is done after it
    const wash = chores.find(c => c.wash);
    if (brk && !brk.long && wash && !laundry && r === S.rounds && loc === "home") {
      push("home", 5, {chore: wash.id, title: "Start the washing machine", step: "start"});
      brk.len = Math.max(5, brk.len - 5); laundry = wash; chores.splice(chores.indexOf(wash), 1);
    }
    if (brk) { push("pause", brk.len, {why: brk.long ? "long" : "set"}); if (brk.long) { setsRun = 0; stretch = 0; } }
    const id = W.paperFor && !opt.dry ? W.paperFor(date, setNo) : null;
    const p = W.papers.find(x => x.id === id);
    push("paper", setLen(r), {rounds: r, paper: id, phase: p ? W.phase(date, p) : "write", set: setNo + 1});
    roundsLeft -= r; setNo++; setsRun++;
    if (laundry) {
      const len = laundry.hang || 20;
      if (limit - t >= len) push("home", len, {chore: laundry.id, title: "Hang up the laundry", step: "hang"});
      laundry = null;
    }
    return true;
  }
  function jobBlock(limit) {
    const room = Math.min(jobLeft, S.workStretch - stretch);
    if (room < 5) return false;
    if (worked()) {
      const p = jobRun === 2 ? S.snackPause : S.workPause;
      if (limit - t < p + 15) return false;
      push("pause", p, {why: jobRun === 2 ? "snack" : "work"});
    }
    const n = Math.max(1, Math.ceil(room / S.workBlock));
    let len = Math.min(Math.ceil(room / n / 5) * 5, limit - t);
    if (len < 10) return false;
    // no crumbs: if what is left afterwards is tiny, take it along
    if (jobLeft - len < 15 && jobLeft <= limit - t && jobLeft <= S.workBlock + 15) len = jobLeft;
    push("job", len, {first: jobRun === 0, last: jobLeft - len < 5});
    jobLeft -= len; stretch += len; jobRun++;
    return true;
  }
  function wait(until) {
    // away from home with time before the next appointment
    const gap = until - t;
    if (roundsLeft > 0 && gap >= 15 + setLen(2)) { if (paperSet(until - 5)) return; }
    if (gap >= 40) { stretch = 0; setsRun = 0; }
    push("pause", gap, {why: gap >= 40 ? "long" : "short"});
  }
  function goTo(h) {
    const a = h.a, from = loc;
    holds.shift();
    if (a.there > 0 && from !== "out" && a.start - S.early - a.there - t >= 5) push("care", a.start - S.early - a.there - t, {step: "ready", appt: a.id});
    // already on the way there: only the rest of it
    const ride = from === "out" ? Math.min(a.there, Math.max(0, a.start - t > S.early ? a.start - S.early - t : a.start - t)) : a.there;
    if (ride > 0) push("travel", ride, {to: a.title, mode: a.modeThere, appt: a.id, way: "there", where: "way", counts: a.job && S.travelCounts});
    loc = a.there > 0 ? "out" : loc;
    if (t < a.start) push("pause", a.start - t, {why: "early", appt: a.id});
    push("appt", Math.max(5, a.end - t), {appt: a.id, title: a.title, job: a.job, place: a.place, ...(a.paper ? {paper: a.paper, rounds: roundsOf(a, S), phase: "write"} : {})});
    if (a.job) { stretch += a.minutes; jobRun++; }
    if (a.there > 0) push("notes", S.notes, {appt: a.id});
    if (a.there <= 0) { if (loc === "out") loc = "home"; return; }
    /* where to now? Back to work only if it is worth the way */
    const next = holds[0], end = Math.min(next ? next.h0 : 1440, dinnerDone ? 1440 : S.dinner);
    const toBase = base && next && place === "office" && inHouse(next.a) && t + (a.back ?? a.there) <= next.h0 || base && (place === "else" ? jobLeft > 0 || roundsLeft > 0 : jobLeft >= 45) && S.workStretch - stretch >= 45
      && t + (a.back ?? a.there) + 60 + (place === "else" ? base.travel : 0) <= end;
    const len = a.back ?? (toBase || from === "home" ? a.there : Math.max(a.there, !base ? 0 : pick !== null && a.modeBack === "public" ? bus : base.travel));
    if (next && t + len + 20 > next.h0) { if (next.h0 > t) wait(next.h0); return; }
    push("travel", len, {to: toBase ? "base" : "home", mode: a.modeBack, appt: a.id, way: "back", where: "way", counts: toBase && a.job && S.travelCounts});
    if (toBase && a.job && S.travelCounts) jobLeft = Math.max(0, jobLeft - len);
    if (len >= 40) { stretch = 0; setsRun = 0; }
    loc = toBase ? "base" : "home"; arrived = !toBase;
  }
  function goHome(w = homeBy(t)) {
    push("travel", w.len, {to: "home", mode: w.mode, way: "home", where: "way", ...(w.pickup ? {pickup: true} : {})});
    loc = "home"; arrived = true;
    if (w.len >= 30) { stretch = 0; setsRun = 0; }
    // whoever picks her up also cooks, and needs half an hour for it
    const ready = t + 30;
    if (w.pickup && S.cook && !dinnerDone && dinnerAt < ready && ready + S.dinnerLen <= windStart + 15 && !(holds[0] && holds[0].h0 < ready + S.dinnerLen)) dinnerAt = ready;
  }
  /* she stays at work until somebody picks her up, or until an appointment there: a long break, the rest of the work, the
     papers, the language */
  function stayOn(until, why) {
    const evening = why === "pickup" && pick + base.travel + 30 + S.dinnerLen + 15 + S.language > windStart && !languageDone ? S.language + 10 : 0;   // no room for it later
    if (stretch >= 180 && (jobLeft >= 5 || roundsLeft > 0) && until - t >= S.longBreak + 15) { push("pause", S.longBreak, {why: "long"}); stretch = 0; setsRun = 0; return; }
    if (jobLeft >= 5 && until - t >= 15 && S.workStretch - stretch >= 10 && jobBlock(until)) return;
    if (roundsLeft > 0 && paperSet(until - evening)) return;
    if (!languageDone && until - t >= S.language + (worked() ? 10 : 0)) {
      if (worked()) push("pause", 10, {why: "set"});
      languageDone = true;
      return void push("language", S.language);
    }
    push(until - t < 30 ? "pause" : "free", until - t, {why});
  }
  function atBase(h) {
    const until = h ? h.h0 : 1440;
    if (place === "office") {
      const cap = Math.min(until, stop);
      if (jobLeft >= 5 && S.workStretch - stretch >= 10 && cap - t >= 15 && jobBlock(cap)) return;
      const w = homeBy(t);
      if (w.at - t >= 5 && w.at <= until) return stayOn(w.at, w.pickup ? "pickup" : "short");
      if (h && (inHouse(h.a) || w.at > t)) return stayOn(until, "short");
      if (h && until - t < w.len + workBy(until).len + 45) return wait(until);
      return goHome(w);
    }
    /* somewhere else, like a library: work and papers there, home in time for dinner */
    const leave = Math.max(t, stop < 1440 ? stop : S.dinner - base.travel - 15), limit = Math.min(until, leave);
    if (jobLeft >= 5 && limit - t >= 15) {
      if (S.workStretch - stretch < 10 && limit - t >= S.longBreak + 15) { push("pause", S.longBreak, {why: "long"}); stretch = 0; setsRun = 0; return; }
      if (jobBlock(limit)) return;
    }
    if (roundsLeft > 0 && paperSet(limit)) return;
    if (h && until - t < 2 * base.travel + 45) return wait(until);
    if (stop < 1440 && stop - t >= 5) return stayOn(Math.min(until, stop), "short");
    goHome();
  }
  function atHome(h) {
    const hold = h ? h.h0 : 1440;
    if (toBaseLater && !(h && h.a.there === 0 && h.a.start < t + workBy(t).len + 5)) {
      const w = workBy(t);
      toBaseLater = false;
      if (hold - t >= w.len + 60) {
        push("travel", w.len, {to: "base", mode: w.mode, way: "out", where: "way"});
        loc = "base";
        return;
      }
    }
    if (!dinnerDone && t >= dinnerAt - 5 && hold - t >= 30) return dinner(Math.min(hold, windStart + 15));
    if (arrived) {
      arrived = false;
      const l = Math.min(hold - t, dinnerDone ? windStart - t : Math.max(0, dinnerAt - t));
      if (l >= 10) push("land", Math.min(did("job") || jobRun ? 30 : 15, l));
      return;
    }
    const soft = Math.min(hold - 5, dinnerDone ? windStart : dinnerAt + 15);     // work may run a little into dinner
    const hard = Math.min(hold, dinnerDone ? windStart : dinnerAt);
    if (dinnerDone) {
      if (last().kind === "dinner" && hard - t >= 15) return void push("pause", 15, {why: "dinner"});
      if (!languageDone && hard - t >= S.language) { languageDone = true; return void push("language", S.language); }
      if (roundsLeft > 0 && S.evenings && paperSet(soft)) return;
      return rest(hard, {part: "evening"});
    }
    if (handIn && roundsLeft > 0 && paperSet(soft)) return;
    if (jobLeft >= 5 && soft - t >= 15) {
      if (S.workStretch - stretch < 10) {
        if (soft - t >= S.longBreak + 15) { push("pause", S.longBreak, {why: "long"}); stretch = 0; setsRun = 0; return; }
      } else if (jobBlock(soft)) return;
    }
    if (roundsLeft > 0 && paperSet(soft)) return;
    if (!languageDone && languageEarly && hard - t >= S.language) {
      if (worked() && hard - t >= S.language + 10) push("pause", 10, {why: "set"});
      languageDone = true;
      return void push("language", S.language);
    }
    const c = chores.find(x => !x.wash && hard - t >= x.minutes + (worked() ? 15 : 0));
    if (c) {
      if (worked()) push("pause", 15, {why: "set"});
      chores.splice(chores.indexOf(c), 1);
      return void push("home", c.minutes, {chore: c.id, title: c.title});
    }
    rest(hard, restDay ? {part: "restday"} : undefined);
  }

  /* ── the morning ── */
  if ((off || restDay) && !again) {
    // no alarm: two hours more sleep, then a slow start
    t = Math.max(0, Math.min(num(rec.wake, null) === null ? S.wake + 120 : S.wake, holds.length ? holds[0].h0 - 60 : 1440));
    out.push({id: "sleep-0", kind: "sleep", start: 0, end: t, where: "home"});
    push("care", 60, {step: "slow"});
  } else if (!again || opt.morning) {
    const h = holds[0];
    // straight to the first appointment when the office is not worth it before
    const first = workBy(S.outBy), straight = h && h.a.there > 0 && (!base || h.h0 < S.outBy + first.len + 60);
    const leave = straight && h.h0 < S.outBy + 30 ? h.h0 : base && !straight && (jobLeft > 0 || place === "else") ? S.outBy : null;
    // something early at home, or a time she chose herself: then the morning gets shorter, and the shower goes last
    const must = Math.min(leave ?? 1440, h ? h.h0 : 1440), tight = again || leave === null || num(rec.wake, null) !== null, long = l => sum(l, x => x[1]);
    let list = leave !== null ? MORNING_OUT : MORNING_HOME;
    if (tight) for (const k of ["look", "coffee", "bag", "bath"]) if (long(list) > must - (again ? t : S.wake)) list = list.filter(x => x[0] !== k);
    if (!again) {
      t = Math.max(0, Math.min(S.wake, must - long(list)));
      out.push({id: "sleep-0", kind: "sleep", start: 0, end: t, where: "home"});
    }
    for (const [step, m] of list) push("care", m, {step});
    const call = h && h.a.there === 0 && h.a.start < S.outBy + (base ? first.len : 0) + 5;
    if (call && base && (jobLeft > 0 || place === "else")) toBaseLater = true;      // something online first, then the way
    else if (base && !straight && (jobLeft > 0 || place === "else")) {
      if (t < S.outBy) rest(S.outBy, {why: "before"});
      const w = workBy(t);
      push("travel", w.len, {to: "base", mode: w.mode, way: "out", where: "way"});
      loc = "base";
    }
  } else if (loc === "out" && holds.length && holds[0].h0 - t <= 4 && !opt.to) {
    /* on the way to the next appointment: the day goes on from there */
  } else if (loc === "out") {
    /* she is on her way: back to work if there is still enough of it, else home */
    const back = base && opt.to !== "home" && (opt.to === "base" || jobLeft >= 45);
    if (opt.notes) push("notes", S.notes, {appt: opt.notes});
    const w = back ? workBy(t) : pick !== null && t < pick - 5 ? {mode: "public", len: bus} : homeBy(t), len = opt.travel !== undefined ? opt.travel : w.len;
    if (len > 0) push("travel", len, {to: back ? "base" : "home", mode: opt.mode || w.mode, way: "back", where: "way"});
    loc = back ? "base" : "home"; arrived = !back;
  } else if (loc === "home" && opt.to === "base" && base) {
    const w = workBy(t);
    push("travel", w.len, {to: "base", mode: w.mode, way: "out", where: "way"});
    loc = "base";
  }

  /* ── the day ── */
  let guard = 0;
  while ((t < windStart || (!dinnerDone && t < S.sleep - 30)) && guard++ < 300) {
    const h = holds[0];
    if (h && h.h0 - t <= 4) { goTo(h); continue; }
    if (t >= windStart && loc === "home" && !(h && h.h0 < windStart)) { if (!dinnerDone) dinner(t + 30); break; }
    const t0 = t, count = out.length;
    if (loc === "base" && base) atBase(h); else { loc = "home"; atHome(h); }
    if (t === t0 && out.length === count && !arrived) { rest(Math.min(h ? h.h0 : windStart, windStart, dinnerDone ? windStart : Math.max(t + 5, dinnerAt)) || t + 5); if (t === t0) t += 5; }
  }
  while (holds.length) goTo(holds[0]);

  if (!dinnerDone) dinner(t + 30);                 // home late: still something to eat

  /* ── the evening ── */
  if (t < windStart) rest(windStart);
  if (t < S.sleep) {
    let left = S.sleep - t;
    const list = left >= S.wind - 5 ? EVENING : EVENING.slice(1);
    list.forEach(([step, m], i) => { const len = i === list.length - 1 ? S.sleep - t : Math.min(m, S.sleep - t - 5); push("wind", len, {step}); });
  } else if (t < 1430) { push("wind", 10, {step: "teeth2"}); push("wind", Math.min(10, 1440 - t), {step: "bed"}); }
  if (t < 1440) push("sleep", 1440 - t);
  return out;
}

/* ── plan the rest of a day again ──
   Keeps what is over and cuts the block she is in. */
/* something new came in, like an appointment: she finishes what she is in the middle of, and only what comes after it
   is planned again. When she is somewhere else than planned, or has to leave before that, it starts from now */
function carryOn(date, W, now, old, samePlace) {
  const i = old.findIndex(b => b.start <= now && now < b.end), b = old[i], plain = () => replan(date, W, now, {old, loc: locAt(old, now)});
  if (!b || !samePlace || b.kind === "sleep") return plain();
  let j = i;
  if (b.appt) while (old[j + 1] && old[j + 1].appt === b.appt) j++;                   // an appointment goes together with its way back
  const past = old.slice(0, j + 1), last = past[j], known = W.apptsOn(date);
  if (past.some(x => x.kind === "appt" && x.end > now && !known.some(a => a.id === x.appt && a.end === x.end))) return plain();
  const need = known.filter(a => a.end > now && !past.some(x => x.kind === "appt" && x.appt === a.id)).map(a => a.start - a.there - (a.there > 0 ? W.S.early + W.S.ready : 0));
  if (Math.min(1440, ...need) < last.end || last.end % 5) return plain();
  return replan(date, W, last.end, {old, past, loc: last.kind === "travel" ? last.to === "base" ? "base" : last.to === "home" ? "home" : "out" : locAt(old, last.start)});
}

function cut(blocks, now) {
  const past = [];
  for (const b of blocks) {
    if (b.end <= now) past.push(b);
    else if (b.start < now) {
      const c = {...b, end: now, cut: true};
      if (b.kind === "paper") c.rounds = Math.min(b.rounds, Math.floor((now - b.start + 5) / 25));
      if (b.kind === "paper" && !c.rounds) c.skipped = true;
      if (["dinner", "language"].includes(b.kind) && now - b.start < 20) c.skipped = true;
      past.push(c);
    }
  }
  return past;
}
function replan(date, W, now, how = {}) {
  const old = how.old || W.blocks(date);
  let past = how.past || cut(old, Math.floor(now));
  if (how.past && past.length) now = past[past.length - 1].end;
  now = Math.floor(now);
  let from = Math.ceil(now / 5) * 5;
  if (from > now || (past.length && past[past.length - 1].end < from)) {
    // the odd minutes until the next round five
    const l = past[past.length - 1], s = l ? l.end : Math.floor(now);
    if (from - s > 0) past = l && !["paper", "appt"].includes(l.kind) && from - s < 5 && l.end - l.start >= 5 ? past.slice(0, -1).concat({...l, end: from}) : past.concat({id: "pause-" + s + "r", kind: "pause", start: s, end: from, where: l ? l.where : "home", why: "breathe"});
  }
  const stored = (W.days[date] || {}).plan;
  const job = how.job !== undefined ? how.job : stored && stored.job !== undefined && !how.fresh ? stored.job : W.jobFor(date);
  const planned = stored && stored.rounds !== undefined && !how.fresh ? stored.rounds : W.rounds(date);
  const rounds = how.rounds !== undefined ? how.rounds : planned;
  const blocks = build(date, W, {from, past, loc: how.loc || "home", to: how.to, travel: how.travel, mode: how.mode, notes: how.notes, morning: how.morning, job, rounds});
  return {blocks, job, rounds};
}

/* ── small changes that leave the rest of the day where it is ── */
/* the shortest a block may become when something before it takes longer */
const least = b => {
  const len = b.end - b.start;
  switch (b.kind) {
    case "pause": return b.why === "early" ? 0 : b.why === "long" ? Math.min(len, 30) : Math.min(len, 5);
    case "free": case "sleep": return 0;
    case "land": return Math.min(len, 10);
    case "job": return Math.min(len, 15);
    case "dinner": return Math.min(len, 30);
    case "notes": return Math.min(len, 5);
    case "wind": return Math.min(len, b.step === "bed" ? 10 : 5);
  }
  return len;
};
const tied = b => b.kind === "appt" || (b.appt && b.way === "there") || (b.appt && b.step === "ready");
/* some more minutes for block i. What comes after moves, and the next breaks get shorter until it fits again.
   null when an appointment is in the way */
function delay(blocks, i, by) {
  const out = blocks.map(b => ({...b}));
  out[i].end += by;
  if (out[i].kind === "paper") out[i].rounds += Math.round(by / 25);
  let need = by;
  for (let j = i + 1; j < out.length && need > 0; j++) {
    const b = out[j], len = b.end - b.start;
    if (tied(b)) return null;
    const keep = Math.max(least(b), len - need);
    b.start += need; b.end = b.start + keep;
    need -= len - keep;
  }
  return need > 0 ? null : out.filter(b => b.end > b.start);
}
/* finished early: the next block starts now and the clock times after it stay as they are */
function pull(blocks, i, now) {
  const out = blocks.map(b => ({...b})), me = out[i], nx = out[i + 1];
  const n = Math.max(me.start + 1, Math.floor(now)), old = me.end;
  if (!nx || n >= old) return out;
  if (me.kind === "paper") { me.rounds = Math.min(me.rounds, Math.floor((n - me.start + 5) / 25)); me.cut = true; if (!me.rounds) me.skipped = true; }
  me.end = n; me.done = true;
  const gift = (start, end) => ({id: "free-" + start + "g", kind: "free", start, end, where: me.where === "way" ? nx.where : me.where, why: "gift"});
  if (tied(nx) || ["travel", "sleep"].includes(nx.kind) || nx.step === "bed" || nx.step === "ready") out.splice(i + 1, 0, gift(n, old));
  else if (nx.kind === "paper") {
    const len = nx.end - nx.start, after = out[i + 2], end = nx.end;
    nx.start = n; nx.end = n + len;
    if (after && ["pause", "free", "land"].includes(after.kind)) after.start = nx.end; else out.splice(i + 2, 0, gift(nx.end, end));
  } else nx.start = n;
  return out;
}
/* left out: the time stays and becomes free */
function skip(blocks, i) {
  return blocks.map((b, j) => j === i ? {...b, was: b.kind, kind: "free", skipped: true, rounds: 0} : b);
}

/* the day up to the end of an appointment that began or ended at another time than planned */
function until(blocks, id, start, end) {
  const i = blocks.findIndex(b => b.kind === "appt" && b.appt === id);
  if (i < 0) return cut(blocks, end);
  const me = blocks[i], past = [];
  start = Math.max(0, Math.min(start, end - 1));
  for (const b of blocks.slice(0, i)) {
    if (b.start >= start) break;
    past.push(b.end > start ? {...b, end: start, cut: true} : b);
  }
  const l = past[past.length - 1];
  if (l && l.end < start) past[past.length - 1] = {...l, end: start, cut: true};      // left or began later than planned
  return past.concat({...me, start, end, cut: true});
}

/* where she is at a minute of the day, read from the blocks */
function locAt(blocks, now) {
  const b = blocks.find(x => x.start <= now && now < x.end) || blocks[blocks.length - 1];
  if (!b) return "home";
  return b.where === "home" ? "home" : b.where === "way" || b.where === "out" ? "out" : "base";
}

const Plan = {DEFAULTS, HOLIDAYS, rulesOf, world, ways, build, replan, carryOn, cut, until, delay, pull, skip, locAt, cleanAppt, apptsOn, credit, milestones,
  key, day, add, dow, diff, monday, hm, five, toMin, span, sum, num};
if (typeof module !== "undefined" && module.exports) module.exports = Plan; else root.Plan = Plan;
})(typeof self !== "undefined" ? self : this);
