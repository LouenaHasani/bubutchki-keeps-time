// node tests/words.test.js : what he looks like over the day
const fs = require("fs"), P = require("../plan.js"), T = require("../words.js"), html = fs.readFileSync(__dirname + "/../index.html", "utf8"), css = fs.readFileSync(__dirname + "/../styles.css", "utf8");
let n = 0, bad = 0;
const ok = (c, what, more) => { n++; if (!c) { bad++; if (bad < 20) console.log("FAIL", what, more ?? ""); } };
const drawn = p => p === "none" || (new RegExp('class="prop[^"]*\\bp-' + p + '\\b').test(html) && css.includes(".scene[data-prop=" + p + "] .p-" + p));
/* his own day, with many different settings */
for (const wake of [300, 360, 420, 480, 600]) for (const dinner of [1020, 1080, 1140, 1185, 1230]) for (const sleep of [1230, 1290, 1320, 1410, 1435, 30]) {
  const S = {...P.DEFAULTS, wake, dinner, sleep}, name = [wake, dinner, sleep].map(P.hm).join(" "), bed = (sleep < 720 ? sleep + 1440 : sleep) - 25;
  for (const up of [undefined, Math.max(wake, 480)]) {
    const from = up ?? wake, looks = new Set(); let closed = 0, longest = 0;
    for (let m = 0; m < 1440; m++) {
      const x = T.own(m, S, up);
      ok(drawn(x.prop) && ["open", "happy", "sleep"].includes(x.face), name + ": there is a drawing for it", P.hm(m) + " " + x.prop);
      ok(/^he /.test(x.says) && !/[!–—]/.test(x.says), name + ": says it in calm words", x.says);
      ok(!["job", "paper", "appt", "party"].includes(x.prop), name + ": no work on his own day", P.hm(m) + " " + x.prop);
      if (m < from || m >= bed) ok(x.face === "sleep", name + ": asleep at night", P.hm(m) + " " + x.prop);
      else { looks.add(x.prop); closed = x.face === "sleep" ? closed + 1 : 0; longest = Math.max(longest, closed); }
    }
    ok(looks.size >= 7, name + ": he changes over the day", [...looks].join());
    ok(longest <= 35, name + ": only a short nap", longest);
  }
}
/* the looks of planned days */
const paper = (id, name, order) => ({id, name, short: name, handIn: "2027-02-15", goal: 100, order});
const W = P.world({papers: [paper("one", "Rivers", 1), paper("two", "Bridges", 2)], appts: [{id: "a", title: "Meeting", date: "2027-01-05", start: "10:00", minutes: 60, there: 0, job: true}], tasks: [], steps: [], reading: [], log: [], days: {}, settings: {papersStart: "2027-01-04", wake: 360, outBy: 420, workWeek: 1200, workDays: [1, 2, 4], pickup: 1080, commutePublic: 50}}, "2027-01-04");
for (let d = "2027-01-04"; d <= "2027-02-15"; d = P.add(d, 1)) {
  const looks = new Set(); let closed = 0, longest = 0;
  for (const b of W.blocks(d)) for (let m = b.start; m < b.end; m++) {
    const [prop, face] = T.look(b, T.round(b, m, W.S), m, W.S); looks.add(prop + face);
    ok(drawn(prop) && ["open", "happy", "sleep"].includes(face), d + ": there is a drawing for it", P.hm(m) + " " + b.kind + " " + prop);
    if (b.kind === "wind" || b.kind === "sleep") { closed = 0; continue; }
    closed = face === "sleep" ? closed + 1 : 0; longest = Math.max(longest, closed);
  }
  ok(looks.size >= 7, d + ": he changes over the day", [...looks].join()); ok(longest <= 35, d + ": his eyes are not closed for long", longest);
}
/* happy means open eyes that close now and then */
ok(!/data-face=happy\] \.face-(?:open|happy)\{opacity/.test(css), "happy is not closed all the time");
console.log(n + " checks, " + bad + " wrong"); process.exit(bad ? 1 : 0);
