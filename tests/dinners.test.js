// node tests/dinners.test.js : checks every dish, the four ideas of a day and the shopping list
const D = require("../dinners.js"), P = require("../plan.js");
let n = 0; const bad = [];
const ok = (c, what) => { n++; if (!c && bad.length < 60) bad.push(what); };

/* the dishes */
const NO = /\b(meat|chicken|beef|pork|ham|bacon|sausage|salami|fish|tuna|salmon|anchov|prawn|shrimp|gelatin|pear|pears|coriander|cilantro|grapefruit|pomelo|parmesan|wine)\b/i;
const ids = new Set();
ok(D.LIST.length >= 50, "there are " + D.LIST.length + " dishes");
for (const x of D.LIST) {
  const buy = [...x.veg, ...x.cold, ...x.dry, ...x.bread], all = JSON.stringify(x), steps = x.do.join(" ").toLowerCase();
  ok(/^[a-z-]{3,30}$/.test(x.id) && !ids.has(x.id), x.id + ": id"); ids.add(x.id);
  ok(D.KINDS[x.k], x.id + ": kind");
  ok(x.m >= 10 && x.m <= 30, x.id + ": takes " + x.m + " minutes");
  ok(x.veg.length >= 2, x.id + ": only " + x.veg.length + " vegetables");
  ok(x.do.length >= 4 && x.do.length <= 6 && x.do.every(s => s.length <= 250), x.id + ": steps " + x.do.map(s => s.length));
  ok(x.n.length <= 62 && x.s.length <= 90 && x.f.length <= 50, x.id + ": texts too long " + [x.n.length, x.s.length, x.f.length]);
  ok(/[.]$/.test(x.s) && x.do.every(s => /[.]$/.test(s)), x.id + ": full stops");
  ok(!/[!–—]| - |  /.test(all), x.id + ": exclamation mark or dash");
  const no = NO.exec(all); ok(!no, x.id + ": " + (no && no[0]));
  // every single step fits into the time of the whole dish
  for (const s of x.do) for (const m of s.matchAll(/(\d+) minutes/g)) ok(+m[1] < x.m, x.id + ": a step takes " + m[1] + " of " + x.m + " minutes");
  // what is bought is used, and what is used is bought
  for (const t of buy) {
    const words = t.toLowerCase().replace(/\(.*?\)|\b(small|big|fresh|frozen|firm|smoked|cooked|good|dark|white|red|green|brown|black|baby|cherry|short|chopped|roasted|vegetarian|hard|mild|greek|pointed|shelled|mixed|bunch|cloves?|thumb|sprig|sticks?|slices?|half|loaf|bag|jar|tube|bottle|pack|piece|roll|spoons?|handful|cans?|like|or|of|the|in|a|and|if|you|can|from|fridge|another|different|colours|one|asian|egg(?= noodles)|giant|butter(?= beans)|thin|spring(?= onions)|firm|pieces|big)\b|[\d½¼¾.,]+|\bg\b|\bml\b/g, " ").trim().split(/\s+/).filter(w => w.length > 2).map(w => w.replace(/(?:e?s)$/, ""));
    ok(words.some(w => steps.includes(w)), x.id + ": \"" + t + "\" is not in the steps");
  }
  for (const t of x.home) ok(t.split(" or ").some(o => steps.includes(o.toLowerCase().replace(/^(olive|vegetable|sweet|smoked|dried) /, "").split(" ")[0])), x.id + ": \"" + t + "\" from the cupboard is not in the steps");
  for (const w of ["butter", "honey", "mustard", "soy sauce", "flour", "stock", "cumin", "paprika", "oregano", "nutmeg", "cinnamon", "chilli flakes", "curry powder", "turmeric", "sugar", "thyme"])
    if (new RegExp("\\b" + w + "\\b(?! beans)").test(steps.replace(/peanut butter|flour tortilla/g, "").replace(/buttered/g, ""))) ok(x.home.some(h => h.includes(w)) || buy.some(h => h.includes(w)), x.id + ": " + w + " is used but not on any list");
  if (/\bvinegar\b/.test(steps)) ok(x.home.some(h => /vinegar/.test(h)), x.id + ": vinegar");
  if (/\boil\b/.test(steps)) ok(x.home.some(h => /oil/.test(h)), x.id + ": oil");
  for (const [w, re] of [["lemon", /\blemons?\b/], ["lime", /\blimes?\b/], ["garlic", /garlic/], ["ginger", /ginger/], ["onion", /\bonions?\b/], ["feta", /\bfeta\b/], ["yoghurt", /yoghurt/], ["egg", /\beggs?\b/], ["walnut", /walnut/], ["almond", /almond/], ["sesame", /sesame/], ["rocket", /rocket/], ["parsley", /parsley/], ["dill", /\bdill\b/], ["mint", /\bmint\b/], ["basil", /\bbasil\b/], ["avocado", /avocado/], ["cucumber", /cucumber/], ["lettuce", /lettuce/], ["tomato", /tomato/], ["bread", /\bbread\b/], ["rice", /\brice\b/]])
    if (re.test(steps)) ok(buy.concat(x.home).some(t => t.toLowerCase().includes(w)), x.id + ": " + w + " is used but not on the list");
  // green beans have to boil for ten minutes
  if (/green beans/.test(steps)) ok(/17 minutes in all\. After 5 minutes the green beans/.test(x.do.join(" ")), x.id + ": green beans");
}
for (const k of Object.keys(D.KINDS)) ok(D.LIST.filter(x => x.k === k).length >= 6, "enough of kind " + k);
ok(D.LIST.filter(x => x.m <= 20).length >= 12, "enough quick ones");

/* she chooses one every evening until the hand-in */
const last = "2027-02-15";
for (const start of ["2026-12-31", "2027-01-04", "2027-01-05"]) for (let pick = 0; pick < 4; pick++) {
  const days = {}, had = new Set(); let same = 0, kinds = 0, quick = 0, count = 0, before = [];
  for (let d = start; d <= last; d = P.add(d, 1)) {
    const l = D.ideas(days, d, last), again = D.ideas(days, d, last);
    ok(l.length === 4 && new Set(l.map(x => x.id)).size === 4, d + ": four different ideas, " + l.length);
    ok(l.every((x, i) => x === again[i]), d + ": the same when asked twice");
    ok(l.every(x => !had.has(x.id)), d + ": nothing that was chosen before");
    days[d] = {ideas: l.map(x => x.id)};
    ok(D.ideas(days, d, last).every((x, i) => x === l[i]), d + ": stays the same once shown");
    count++; if (count <= 25) { same += l.filter(x => before.includes(x.id)).length; if (new Set(l.map(x => x.k)).size === 4) kinds++; if (l.some(x => x.m <= 20)) quick++; ok(l.some(x => x.k === "fresh") || !D.pool(days, d, last).some(x => x.k === "fresh"), d + ": a big salad"); }
    before = l.map(x => x.id);
    const x = l[pick]; days[d].dinner = x.id; had.add(x.id);
    ok(D.ideas(days, d, last).some(y => y.id === x.id), d + ": the chosen one is still there on its own day");
  }
  if (pick) ok(same === 0, "in the first 25 days nothing is shown two days in a row (" + same + ")");
  ok(kinds >= 20, "different kinds on " + kinds + " of 25 days"); ok(quick >= 18, "something quick on " + quick + " of 25 days");
}
{ // choosing ahead, changing her mind, none of these
  const days = {}; const d = "2027-01-04", e = "2027-01-05";
  days[d] = {ideas: D.ideas(days, d, last).map(x => x.id)}; days[e] = {ideas: D.ideas(days, e, last).map(x => x.id)};
  const x = days[d].ideas[1]; days["2027-01-09"] = {dinner: x};
  const l = D.ideas(days, d, last).map(y => y.id);
  ok(l.length === 4 && !l.includes(x) && days[d].ideas.filter(y => l.includes(y)).length === 3, "a dish chosen for Saturday leaves today, the other three stay");
  delete days["2027-01-09"].dinner; ok(D.ideas(days, d, last).some(y => y.id === x), "and it comes back when she changes her mind");
  const first = days[d].ideas; days[d] = {passed: first}; const other = D.ideas(days, d, last).map(y => y.id);
  ok(other.length === 4 && other.every(y => !first.includes(y)), "none of these: four others");
  days[d] = {ideas: other, dinner: "order-in"}; ok(D.pool(days, e, last).length === D.LIST.length, "ordering in doesn't use up a dish");
  days[d] = {dinner: other[0], again: true}; ok(D.pool(days, e, last).length === D.LIST.length, "a favourite can come back");
}
{ // more evenings than dishes
  const days = {}; let d = "2027-01-01"; const end = "2027-06-30";
  for (let i = 0; i < 120; i++, d = P.add(d, 1)) { const l = D.ideas(days, d, end); ok(l.length === 4, "day " + i + " still has four"); days[d] = {dinner: l[i % 4].id, ideas: l.map(x => x.id)}; }
  const after = D.pool({"2027-02-10": {dinner: "shakshuka"}, "2027-02-20": {dinner: "fasule"}}, "2027-02-25", last).map(x => x.id);
  ok(after.includes("shakshuka") && !after.includes("fasule"), "after the hand-in the list starts again");
}

/* shopping */
{
  const by = D.byId, l = D.shopping([["2027-01-04", by("spanakorizo")], ["2027-01-05", by("pasta-ceci")], ["2027-01-06", by("strapatsada")], ["2027-01-07", by("shakshuka")]]);
  const all = l.flatMap(s => s.items.map(i => i.t));
  ok(all.includes("3 lemons"), "lemons add up: " + all.filter(t => /lemon/.test(t)));
  ok(all.includes("3 cans chickpeas (400 g)"), "cans add up: " + all.filter(t => /chickpeas/.test(t)));
  ok(all.includes("3 cans chopped tomatoes (400 g)"), "cans add up: " + all.filter(t => /chopped/.test(t)));
  ok(all.includes("10 eggs"), "eggs add up: " + all.filter(t => /egg/.test(t)));
  ok(all.includes("2 bunches dill"), "bunches add up: " + all.filter(t => /dill/.test(t)));
  ok(all.includes("500 g feta"), "grams add up: " + all.filter(t => /feta/.test(t)));
  ok(all.includes("4 cloves of garlic"), "garlic adds up: " + all.filter(t => /garlic/.test(t)));
  ok(all.includes("2 lettuces"), "lettuce adds up: " + all.filter(t => /lettuce/.test(t)));
  const quarter = D.shopping([["a", by("fajita-tray")], ["b", by("rice-bowl")], ["c", by("falafel-plate")]]).flatMap(s => s.items.map(i => i.t));
  ok(quarter.includes("¾ red cabbage"), "quarters add up: " + quarter.filter(t => /cabbage/.test(t)));
  for (const x of D.LIST) { const s = D.shopping([["a", x]]); ok(s.flatMap(y => y.items.map(i => i.t)).join("|") === [...x.veg, ...x.cold, ...x.dry, ...x.bread].join("|"), x.id + ": one dish stays as it is written"); }
  for (const x of D.LIST) for (const y of D.LIST) { const s = D.shopping([["a", x], ["b", y]]); ok(s.every(z => z.items.every(i => i.t && !/undefined|NaN|null/.test(i.t))), x.id + " and " + y.id + ": readable"); }
}
console.log(n + " checks, " + bad.length + " wrong"); bad.forEach(b => console.log(" - " + b)); process.exit(bad.length ? 1 : 0);
