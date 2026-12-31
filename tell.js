/* Understanding sentences, in English or German. Everything happens on the phone, nothing is sent anywhere.
   read()    what somebody typed or said: one or several things. Gives back a list of
               {actions, sure}      changes to make
               {cancel: [...]}      take out one of these appointments
               {move: [...], to}    change one of these: another day, time, length, way or name
               {make: {...}}        something for the plan, but a piece is missing
               {next: [...], now}   what comes up
               {show: date}         what a day looks like
               {clock: "leave", date}   when she has to leave, get up, eat, go to bed or is finished
               {dinner: date, ...}  ideas for dinner, or a dish by its name
               {count: what}        hours written down so far
               {hours: {...}}       hours, but she didn't say for what
               {week: date} {time} {shopping} {wake: date}   the week, the clock, what to buy, getting up later
               {pause: minutes} {done}   a break now, finished with what is on now
               {finished: words}    something from her lists is done
               {go: page} {read} {due}   open a page, the next text, how long until the hand-in
               {send} {no: true}    send the dinner, "I don't want that"
               {workday: date} {swap: [a, b]} {home: {date, end}}   work on another day, two days change places, back at six
               {pickup: date, wait} {leaves: date}   she gets picked up (wait: on more than one day), or leaves work, but didn't say when
               {riding: "public"}   she is on the bus, or in the car, right now
               {again: {...}}       plan the rest of today again
               {late: true}         late, but she didn't say how much
               {twin, to}           one with this name is already in on another day
               {change} {undo} {help} {hello} {hard} {crisis}
               {what: text}         he doesn't know
   parse()   one sentence that says one thing: an appointment, hours, a place, being late, a task
   bits()    only the pieces: day, time, length, way, name
   answer()  a short answer to a question he asked
   A change ("action"): {do: "appt" | "place" | "mode" | "work" | "sets" | "times" | "commute" | "ride" | "leave" | "always" | "without" | "only" | "light" | "late" | "log" | "task" | "shop" | "reading", ...} */
(function (root) {
"use strict";
const P = root.Plan || require("./plan.js");
const DAYS = [["sunday", "sun", "sonntag", "so"], ["monday", "mon", "montag", "mo"], ["tuesday", "tue", "tues", "dienstag", "di"], ["wednesday", "wed", "mittwoch", "mi"], ["thursday", "thu", "thur", "thurs", "donnerstag", "do"], ["friday", "fri", "freitag", "fr"], ["saturday", "sat", "samstag", "sa"]];
const MONTHS = [["january", "januar", "jan"], ["february", "februar", "feb"], ["march", "märz", "maerz", "mar"], ["april", "apr"], ["may", "mai"], ["june", "juni", "jun"], ["july", "juli", "jul"], ["august", "aug"], ["september", "sept", "sep"], ["october", "oktober", "oct", "okt"], ["november", "nov"], ["december", "dezember", "dec", "dez"]];
const NUM = {a: 1, an: 1, one: 1, ein: 1, eine: 1, einer: 1, einen: 1, two: 2, zwei: 2, three: 3, drei: 3, four: 4, vier: 4, five: 5, "fünf": 5, six: 6, sechs: 6, seven: 7, sieben: 7, eight: 8, acht: 8, nine: 9, neun: 9, ten: 10, zehn: 10, eleven: 11, elf: 11, twelve: 12, "zwölf": 12};
const W = "[^a-zäöüß0-9]";                                             // the edge of a word, also for umlauts
const word = list => "(?<=^|" + W + ")(?:" + list + ")(?=$|" + W + ")";
const n = s => s in NUM ? NUM[s] : parseFloat(String(s).replace(",", "."));

/* ── typing mistakes and spoken times ── */
const KNOWN = ("monday tuesday wednesday thursday friday saturday sunday january february september october november december today tomorrow yesterday tonight appointment appointments meeting schedule calendar cancel postpone "
  + "minutes hours morning afternoon evening instead language laundry montag dienstag mittwoch donnerstag freitag samstag sonntag januar februar oktober dezember übermorgen minuten stunden verschieben absagen stattdessen nachmittag vormittag").split(" ");
/* real words and names that only look like a mistake */
const REAL = new Set("frida frieda friedas morgan marsh cancer mourning melting melding house horse scheduler hour minute stunde freitas sundar sunny monika".split(" "));
function near(a, b, max) {                                             // how many letters are wrong, missing, too many or swapped
  if (Math.abs(a.length - b.length) > max) return 99;
  const d = [[...Array(b.length + 1).keys()]];
  for (let i = 1; i <= a.length; i++) {
    d[i] = [i];
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}
function tidy(text, C) {
  const own = new Set((((C || {}).appts || []).map(a => a.title).join(" ") + " " + ((C || {}).papers || []).map(p => [p.name, p.short, ...(p.words || [])].join(" ")).join(" ") + " " + ((C || {}).names || []).join(" ")).toLowerCase().split(/[^a-zäöüß]+/));
  return text.replace(/[a-zäöüß]{4,}/gi, (w, at) => {
    const l = w.toLowerCase();
    if (KNOWN.includes(l) || REAL.has(l) || own.has(l) || /(?:with|mit|frau|fr\.|herrn?|hr\.|mr\.?|mrs\.?|ms\.?|dr\.|prof\.|and|und)\s+$/i.test(text.slice(0, at))) return w;
    const k = KNOWN.find(k => {
      if (k.length < 5 || l === k + "s" || k === l + "s" || [k + "e", k + "en", k + "er", k + "ed", k + "ing", k + "n", k + "led", k + "d"].includes(l)) return false;
      const max = k.length >= 8 ? 2 : 1;
      return (l[0] === k[0] || (l[0] === k[1] && l[1] === k[0])) && near(l, k, max) <= (l.length < 6 ? 1 : max);
    });
    return k || w;
  });
}
const HOUR = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf";
const MINS = {five: 5, ten: 10, quarter: 15, fifteen: 15, twenty: 20, "twenty five": 25, "twenty-five": 25, thirty: 30, forty: 40, "forty five": 45, "forty-five": 45, fifty: 50, "fünf": 5, zehn: 10, viertel: 15, "fünfzehn": 15, zwanzig: 20, "dreißig": 30, dreissig: 30, vierzig: 40, "fünfundvierzig": 45, "fünfzig": 50};
const UNIT = "(?!\\s*(?:h|hrs?|hours?|stunden?|std|m|mins?|minutes?|minuten|days?|tagen?|weeks?|wochen?|and a half|einhalb|of|people|personen|times|mal|more|mehr)(?=$|" + W + "))";
/* "half past three", "at ten thirty", "viertel nach zehn": as numbers */
function spoken(text) {
  const mm = Object.keys(MINS).sort((a, b) => b.length - a.length).join("|"), hour = s => /^\d/.test(s) ? +s : s.toLowerCase() === "eins" ? 1 : NUM[s.toLowerCase()];
  const go = (re, f) => { text = text.replace(new RegExp(re, "gi"), f); }, edge = "(?<=^|" + W + ")", stop = "(?=$|" + W + ")";
  const at = (h, m) => { const x = ((h * 60 + m) % 720 + 720) % 720; return (Math.floor(x / 60) || 12) + ":" + String(x % 60).padStart(2, "0"); };
  const day = (h, m) => { if (h < 8) h += 12; const x = h * 60 + m; return Math.floor(x / 60) + ":" + String(x % 60).padStart(2, "0"); };      // "halb drei" is in the afternoon
  go(edge + "(fünf|zehn|5|10) (vor|nach) halb (" + HOUR + "|\\d{1,2})" + stop, (m, a, w, h) => day(hour(h), -30 + (/vor/i.test(w) ? -1 : 1) * (MINS[a.toLowerCase()] || +a)));
  go(edge + "halb (" + HOUR + "|\\d{1,2})" + stop, (m, h) => day(hour(h), -30));
  go(edge + "half past (" + HOUR + "|\\d{1,2})" + stop, (m, h) => at(hour(h), 30));
  go(edge + "(?:drei ?viertel) (" + HOUR + "|\\d{1,2})" + stop, (m, h) => at(hour(h), -15));
  go("(?<!from |between |von )" + edge + "(?:a )?(quarter|viertel|" + mm + ")(?: minutes| minuten)? (past|after|to|before|nach|vor) (" + HOUR + "|(?<=(?:quarter|viertel) \\w+ )\\d{1,2})" + stop + UNIT, (m, a, w, h) => at(hour(h), (/past|after|nach/i.test(w) ? 1 : -1) * MINS[a.toLowerCase()]));
  go(edge + "(" + HOUR + "|\\d{1,2}) uhr (" + mm + "|\\d{2})" + stop + UNIT, (m, h, x) => hour(h) + ":" + String(MINS[x.toLowerCase()] ?? x).padStart(2, "0"));
  go(edge + "(" + HOUR + ")[ -](" + mm + ")" + stop + UNIT, (m, h, x) => MINS[x.toLowerCase()] < 10 ? m : hour(h) + ":" + String(MINS[x.toLowerCase()]).padStart(2, "0"));
  go(edge + "(" + HOUR + ")(?=\\s*(?:o['’]?clock|uhr|[ap]m|[ap]\\.m\\.)" + stop + ")", (m, h) => String(hour(h)));
  go(edge + "(at|um|by|from|until|till|von|ab|gegen|around) (" + HOUR + ")" + stop + UNIT, (m, w, h) => w + " " + hour(h));
  go("(\\d(?::\\d\\d)?\\s*(?:uhr|[ap]m)?\\s*(?:to|and|und|bis|until|till) )(" + HOUR + ")" + stop + UNIT, (m, w, h) => w + hour(h));
  go(edge + "(to|before|after|now|jetzt|auf|vor|nach|bis) (" + HOUR + ")(?=\\s*(?:$|[,.;!?]|(?:on|at|am|instead|tomorrow|today|tonight|for|and|until|to|till|bis|please|bitte|stattdessen)" + stop + "))", (m, w, h) => w + " " + hour(h));
  go(edge + "am (?=(?:kommenden |nächsten )?(?:montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|\\d{1,2}\\.)", () => "den ");
  go(edge + "(" + HOUR + "|an?|ein|\\d) and a half (?=hours?" + stop + ")", (m, h) => (hour(h) || 1) + ".5 ");
  // "3 in the afternoon", "8 abends"
  go("(\\d{1,2}(?::\\d{2})?)\\s*(?:o['’]?clock|uhr)?\\s+(?:(?:in the|at|am) )?(morning|afternoon|evening|night|nachmittags?|abends?|morgens|vormittags?|früh)" + stop, (m, x, w) => { const h = parseInt(x, 10), late = /afternoon|evening|nachm|abend/i.test(w) || (/night/i.test(w) && h >= 6); return h > 12 ? x + (x.includes(":") ? "" : ":00") : x + (late ? " pm" : " am"); });
  const clock = "(\\d{1,2}(?::\\d{2})?(?:\\s*(?:am|pm|uhr))?)";
  go(",?\\s*(?:(?:and|und|i|we|ich|wir)\\s+)*(?:leave|leaving|start|starting|gone|out|fahre|gehe|los|losfahren|abfahrt|weg)\\s+(?:at|from|um|ab|gegen|around)\\s+" + clock + "\\s*,?\\s*(?:(?:and|und|then|dann|i['’]?m|i am|we['’]?re|i['’]?ll be|bin|wieder)\\s+)*(?:back|home|return|zurück|zu ?hause|wieder da)\\s+(?:home\\s+)?(?:at|by|um|gegen|around)\\s+" + clock, (m, a, b) => " from " + a + " to " + b + ", no way there");
  return text;
}
const GREET = /^(?:\s*(?:hi|hey|hello|hallo|servus|moin|good (?:morning|afternoon|evening)|guten (?:morgen|tag|abend)|ok|okay|alright|well|um+|uhm|ähm?|(?:lieber |dear )?(?:bubutchki|bubu)|so(?=,|\s+(?!\d|um\b|at\b|den\b|am\b)))(?=$|[\s,.!:])[\s,.!:]*)+/i;

/* takes a piece out of the text and remembers what it was */
function taker(text) {
  let rest = " " + text + " ";
  return {
    all: text,
    get rest() { return rest; },
    take(re, f) { const m = re.exec(rest); if (!m) return null; const v = f ? f(m) : m[0]; if (v === null || v === undefined) return null; rest = rest.slice(0, m.index) + " " + rest.slice(m.index + m[0].length); return v; }
  };
}

const HALF = "(?:half an hour|a half hour|eine halbe stunde|einer halben stunde|halbe stunde)";
const LEN = "(?:" + HALF + "|(?:anderthalb|eineinhalb) stunden|(\\d+(?:[.,]\\d+)?|" + Object.keys(NUM).join("|") + ")\\s*(?:h|hrs?|hours?|stunden?|std\\.?)(?:\\s*(?:and|und)?\\s*(\\d{1,2})\\s*(?:m|min|mins|minutes?|minuten)?|\\s+(?:and a half|einhalb))?|(\\d{1,3})\\s*(?:m|min|mins|minutes?|minuten))";
function length(m, at) {
  const t = m[0].toLowerCase();
  if (new RegExp(HALF).test(t)) return 30;
  if (/anderthalb|eineinhalb/.test(t)) return 90;
  if (m[at + 2]) return +m[at + 2];
  const h = n(m[at]) * 60;
  return Math.round(h + (m[at + 1] ? +m[at + 1] : /and a half|einhalb/.test(t) ? 30 : 0));
}

function findDate(T, today, nowMin) { const d = dateIn(T, today, nowMin); if (d) T.dated = true; return d; }
function dateIn(T, today, nowMin) {
  const inDays = (k, by) => P.add(k, by), td = P.dow(today);
  let v;
  if (T.take(new RegExp(word("day before yesterday|vorgestern"), "i"))) return {date: inDays(today, -2), sure: true};
  if (T.take(new RegExp(word("yesterday|gestern(?: abend)?|last night"), "i"))) return {date: inDays(today, -1), sure: true};
  if (T.take(new RegExp(word("day after tomorrow|übermorgen"), "i"))) return {date: inDays(today, 2), sure: true};
  if (T.take(new RegExp(word("heute (?:morgen|früh)|later today|this morning|today|heute (?:abend|nachmittag|vormittag)|heute|tonight|this afternoon|this evening"), "i"))) return {date: today, sure: true};
  if (T.take(new RegExp(word("tomorrow(?: morning| afternoon| evening| night)?|morgen(?: früh| nachmittag| abend| vormittag)?"), "i"))) return {date: inDays(today, 1), sure: true};
  v = T.take(/(\d{4})-(\d{2})-(\d{2})/, m => m[0]); if (v) return {date: v.trim(), sure: true};
  const year = (d, mo) => { let y = +today.slice(0, 4), k = P.key(new Date(y, mo, d, 12)); if (P.diff(k, today) > 20) k = P.key(new Date(y + 1, mo, d, 12)); return k; };
  const mon = s => MONTHS.findIndex(l => l.includes(s.toLowerCase()));
  const names = MONTHS.flat().join("|"), days = DAYS.flat().filter(d => d.length > 2).join("|");
  const lead = "(?:(?:on|am|den|the|vom)\\s+)?(?:(?:" + DAYS.flat().join("|") + ")(?:,|\\.|\\s)+(?:(?:the|den|dem)\\s+)?)?";
  v = T.take(new RegExp("(?<=^|" + W + ")" + lead + "(\\d{1,2})(?:st|nd|rd|th|\\.)?\\s*(?:of\\s+)?(" + names + ")\\.?(?:\\s+(\\d{4}))?(?=$|" + W + ")", "i"), m => m[3] ? P.key(new Date(+m[3], mon(m[2]), +m[1], 12)) : year(+m[1], mon(m[2])));
  if (v) return {date: v, sure: true};
  v = T.take(new RegExp("(?<=^|" + W + ")" + lead + "(" + names + ")\\s+(\\d{1,2})(?:st|nd|rd|th)?(?=$|[^a-zäöüß0-9:.])", "i"), m => year(+m[2], mon(m[1])));
  if (v) return {date: v, sure: true};
  v = T.take(new RegExp("(?<=^|" + W + ")" + lead + "(\\d{1,2})\\.\\s?(\\d{1,2})\\.(\\d{4}|\\d{2})?(?=$|[^0-9])", "i"), m => +m[2] > 12 || +m[1] > 31 ? null : m[3] ? P.key(new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1], 12)) : year(+m[1], +m[2] - 1));
  if (v) return {date: v, sure: true};
  const nth = n => { for (let i = 0; i < 62; i++) if (P.day(inDays(today, i)).getDate() === n) return inDays(today, i); return null; };
  v = T.take(new RegExp("(?<=^|" + W + ")(?:(?:on|am|den|the)\\s+)?(?:" + days + ")(?:,|\\.|\\s)+(?:(?:the|den|dem)\\s+)?(\\d{1,2})(?:st|nd|rd|th|\\.)(?=$|\\s|[,;!?])", "i"), m => nth(+m[1]));
  if (v) return {date: v, sure: true};
  v = T.take(new RegExp("(?<=^|" + W + ")in (\\d{1,2}|" + Object.keys(NUM).join("|") + ") (days?|tagen?|weeks?|wochen?)(?=$|" + W + ")", "i"), m => inDays(today, n(m[1].toLowerCase()) * (/^(w)/i.test(m[2]) ? 7 : 1)));
  if (v) return {date: v, sure: true};
  v = T.take(new RegExp("(?<=^|" + W + ")(?:(?:on|am|den|this|diesen?|every|jeden|next|nächste[nr]?|kommende[nr]?|coming)\\s+)*(" + days + ")s?(?:\\s?(?:morning|afternoon|evening|night|früh|morgen|vormittag|nachmittag|abend))?(?=$|" + W + ")", "i"), m => {
    const d = DAYS.findIndex(l => l.includes(m[1].toLowerCase()));
    let by = (d - td + 7) % 7;
    const next = /next|nächste/i.test(m[0]);
    if (/next week|nächste[rn]? woche/i.test(T.all)) return {date: inDays(P.monday(today), 7 + (d + 6) % 7), weekday: null};
    if (by === 0 && next) by = 7;
    else if (next && (d + 6) % 7 > (td + 6) % 7) by += 7;              // "next Thursday" said on a Monday: the week after
    return {date: inDays(today, by), today: by === 0, weekly: /every|jeden/i.test(m[0]), weekday: next ? null : d};
  });
  if (v) { T.take(/(?:in |the )?next week|nächste[rn]? woche/i); return {date: v.date, sure: true, today: v.today, weekly: v.weekly, weekday: v.weekday}; }
  // "on the 5th", "am 5."
  v = T.take(new RegExp("(?<=^|" + W + ")(?:(?:on the|the|on|am|den|zum) )(\\d{1,2})(?:st|nd|rd|th|\\.)(?=$|\\s|[,;!?])", "i"), m => nth(+m[1]));
  return v ? {date: v, sure: true} : null;
}

/* "at 3" is the afternoon: nobody has appointments before six in the morning */
const LATE = /afternoon|nachmittag|tonight|evening|\bnight\b|abend|\bdinner\b|\bparty\b|cinema|\bkino\b|theat(?:re|er)|concert|konzert|\bdrinks\b|\bpub\b|\bchoir\b|\bchor\b/i, EARLY = /\d\s*a\.?m\b|morgens|nachts|morning|vormittag|früh/i;
function findTime(T) {
  const early = EARLY.test(T.all), clear = /\d\s*[ap]\.?m\b/i.test(T.rest), v = clockTime(T);
  if (!v || early || clear) return v && {...v, clear: true};
  const bare = v.start < 480 && v.start % 60 === 0 && !/\d[:.]\d\d|\buhr\b|breakfast|frühstück|bakery|bäcker|get up|leave|\blos\b/i.test(T.all);
  return v.start < 360 || bare || (v.start < 720 && LATE.test(T.all)) ? {...v, start: v.start + 720} : v;       // "tonight at 8"
}
function clockTime(T) {
  const h12 = (h, ap) => ap && /p/i.test(ap) && h < 12 ? h + 12 : ap && /a/i.test(ap) && h === 12 ? 0 : h;
  const ok = m => m >= 0 && m < 1440 ? m : null;
  let v = T.take(new RegExp("(?<=^|" + W + ")(?:from |von |at |um |zwischen |between )?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm|uhr|h)?\\s*(?:-|–|—|to|bis|until|till|and|und)\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm|uhr|h)?(?=$|" + W + ")", "i"), m => {
    if (!m[2] && !m[5] && !m[3] && !m[6] && !/from |von |at |um /i.test(m[0]) && !(T.dated && (+m[1] < +m[4] || (+m[1] >= 7 && +m[1] <= 12 && +m[4] <= 7)) && !/^\s*(?:people|persons?|pages?|seiten|leute|times?|mal|h\b|hours?|min|stunden)/i.test(T.rest.slice(m.index + m[0].length)))) return null;
    const a = h12(+m[1], /m$/i.test(m[3] || "") ? m[3] : /m$/i.test(m[6] || "") && +m[1] <= +m[4] ? m[6] : "") * 60 + +(m[2] || 0), late = h12(+m[4], /m$/i.test(m[6] || "") ? m[6] : "") * 60 + +(m[5] || 0), b = late <= a && +m[4] < 12 && !/m$/i.test(m[6] || "") ? late + 720 : late;
    return ok(a) !== null && b > a && b <= 1440 ? {start: a, minutes: b - a} : null;
  });
  if (v) return v;
  v = T.take(new RegExp("(?<=^|" + W + ")(?:um |gegen )?halb (" + Object.keys(NUM).join("|") + ")(?=$|" + W + ")", "i"), m => { let h = NUM[m[1].toLowerCase()]; if (h < 8) h += 12; return {start: h * 60 - 30}; });
  if (v) return v;
  v = T.take(new RegExp("(?<=^|" + W + ")(?:at |um |gegen |around |about |ab |from )?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm|a\\.m\\.|p\\.m\\.|uhr|o'?clock)(?=$|" + W + ")", "i"), m => { const t = ok(h12(+m[1], /^[ap]/i.test(m[3]) ? m[3] : "") * 60 + +(m[2] || 0)); return t === null ? null : {start: t}; })
    || T.take(new RegExp("(?<=^|" + W + ")(?:at |um |gegen |around |about |ab |from )?(\\d{1,2})[:.](\\d{2})(?=$|" + W + ")", "i"), m => { const t = +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; return t === null ? null : {start: t}; })
    || T.take(new RegExp("(?<=^|" + W + ")(?:at|um) (\\d{1,2})(?=$|" + W + ")", "i"), m => +m[1] < 24 ? {start: +m[1] * 60} : null)
    || T.take(new RegExp(word("(?:at )?noon|mittags"), "i"), () => ({start: 720}));
  return v;
}

const POLITE = /^(?:(?:hey |hi |ok |okay )?(?:bubutchki|bubu)[,:]?\s+)?(?:(?:can|could|would|will) you|kannst du|könntest du|please|bitte)\b/i;
const HOME = /laundry|washing|dishes|clean|vacuum|hoover|grocer|shopping|tidy|ironing|trash|rubbish|\bbuy\b|present\b|\bgift|pick up|pharmacy|post office|parcel|\bpay\b|\brent\b|landlord|birthday|einkauf|wäsche|putzen|aufräum|staubsaug|müll|spülmaschine|bügeln|geschirr|\bkaufen|geschenk|abholen|apotheke|paket|bezahlen|miete/i;
const MINE = /private|privat|doctor|\bdr\.? appointment|arzt|dentist|therap|physio|hairdresser|friseur|pharmacy|apotheke|\bvet\b|birthday|geburtstag|wedding|hochzeit|funeral|\bparty\b|\blunch|\bdinner|brunch|breakfast|mittagessen|abendessen|frühstück|\bcoffee with|kaffee mit|\bdrinks\b|yoga|\bgym\b|swimming|\bwalk\b|spazier|\bhike|cinema|\bmovies?\b|\bkino\b|concert|konzert|theat(?:re|er)|museum|\bchoir|\bchor\b|\bchurch|kirche|\bflight|\bflug\b|holiday|grocer|shopping|einkauf|bakery|bäcker|plumber|handwerker|landlord|hausverwaltung|\b(?:my|with|mit) (?:mum|mom|mother|dad|father|parents|brother|sister|friends?|partner|family|girlfriend|boyfriend|mama|papa|eltern|bruder|schwester|freund\w*|familie)\b|\b(?:mum|mom|mama|papa|dad|grandma|oma|opa)\b|myself|for me\b|für mich|post office/i;
const TASK = /^(?:please\s+|bitte\s+)?(?:remind me(?: to| about| of)?|remember(?: to)?|don['’]?t (?:let me )?forget(?: to)?|to-?do:?|(?:new )?task:?|i (?:still |also )?(?:have|need) to|i (?:still |also )?(?:must|should)|ich muss(?: noch| auch)?|ich sollte?(?: noch| auch)?|erinnere? mich(?: bitte)?(?: daran)?(?:,? dass ich)?(?: an)?|nicht vergessen:?|(?:neue )?aufgabe:?)\s+(.+)$/i;
const SOURCE = /^(?:please |bitte )?(?:add |new |neue[rs]? |another |noch )*(?:an? |eine? )?(?:new |neue[rs]? )?(?:source|literature|text|article|book|reading|quelle|literatur|artikel|buch|aufsatz)(?: (?:for|to|für) [^:]{1,60})?\s*:\s*(.+)$/i;
const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;

/* "Thursday" said on a Thursday afternoon is the next one */
const dayOf = (d, C) => !d ? C.date || C.today : d.today && C.now >= 720 ? P.add(d.date, 7) : d.date;
/* nothing in the name but the paper itself: "work on rivers". "Meeting about rivers" is something else */
const PURE = (title, p) => !String(title).toLowerCase().replace(new RegExp([p.name, p.short, ...(p.words || [])].filter(Boolean).sort((x, y) => y.length - x.length).map(w => String(w).toLowerCase().replace(/[^a-zäöüß0-9 ]/g, ".")).join("|") || "$^", "g"), " ").replace(/\b(?:i|we|ich|want|would|like|will|to|do|be|work|working|write|writing|read|paper|papers|on|at|for|the|my|some|time|and|arbeiten|schreiben|lesen|an|am|der|die|das|meine|hausarbeit|möchte|have|need|start|with|please)\b|[^a-zäöüß]/g, "");
/* what C needs: {today, now, papers: [{id, name, short, words}], names: [who is private], date: the day the sentence before was about} */
function parse(text, C) {
  text = text.trim();
  if (POLITE.test(text)) text = text.replace(/\?+$/, "");
  const low = text.toLowerCase(), T = taker(text.replace(/[!?]+$/g, ""));
  const say = (action, sure) => ({actions: [action], sure: sure !== false, rest: T.rest.trim()});
  const paper = (C.papers || []).find(p => [p.name, p.short, ...(p.words || [])].filter(Boolean).some(w => low.includes(String(w).toLowerCase())));

  /* something to read, and something to do */
  let q = SOURCE.exec(text);
  if (q) {
    const x = /^(.+?)[\s,(]+(\d{4}[a-z]?)\)?[\s,.:]*(.*)$/.exec(q[1].trim());
    return {actions: [{do: "reading", paper: paper ? paper.id : null, author: x ? x[1].trim() : "", year: x ? x[2] : "", title: (x ? x[3] : q[1]).trim()}], sure: true, look: true};
  }
  q = TASK.exec(text.replace(/[!?.]+$/, ""));
  if (q && !/^(?:be|go|sein|gehen)\b/i.test(q[1])) {
    const R = taker(q[1]), d = findDate(R, C.today, C.now), t = findTime(R);
    const len = R.take(new RegExp("(?:,|for|für|about|ca\\.?|etwa|takes|dauert)?\\s*(?<=^|" + W + ")" + LEN + "(?=$|" + W + ")", "i"), x => length(x, 1));
    const title = cap(R.rest.replace(/\s*[,;:]+\s*/g, " ").replace(/\s+/g, " ").trim().replace(/\s+(?:until|bis|by|on|at|am|um|before|vor)$/i, "").replace(/^(?:to|zu|noch|still)\s+/i, ""));
    if (title && t) return say({do: "appt", title, date: d ? d.date : C.date || (t.start > C.now ? C.today : P.add(C.today, 1)), start: P.hm(t.start), minutes: len ?? t.minutes ?? 30, there: 0, job: !HOME.test(title), weekly: !!(d && d.weekly), guessed: len === null && !t.minutes || undefined});
    if (title) { const home = HOME.test(title); return say({do: "task", title, minutes: len ?? 30, area: home ? "home" : "job", date: d ? d.date : home ? C.date || C.today : null}); }
  }

  q = /^(?:the |my |der |die |das |mein[es]? )?(.{3,60}?) (?:is|are|has to be|have to be|must be|ist|sind|muss) (?:due|done|finished|ready|fällig|fertig(?: sein)?)\b(.*)$/i.exec(text.replace(/[!?.]+$/, ""));
  if (q && !/^(?:it|that|this|es|das|everything|alles)$/i.test(q[1])) { const d = findDate(taker(q[2]), C.today, C.now); if (d) return say({do: "task", title: cap(q[1].trim()), minutes: 30, area: HOME.test(q[1]) ? "home" : "job", date: d.date}); }

  /* the way to work takes longer on a day */
  { const len = new RegExp(LEN, "i").exec(low); if (len && /\b(?:takes?|need|brauche|dauert|way|commute|drive|trip|weg|fahrt)\b/.test(low) && /\b(?:to (?:get to )?work|to the office|commute|zur arbeit|ins büro)\b/.test(low) && !/appointment|termin|meeting/.test(low)) { const d = findDate(taker(text), C.today, C.now); return say(d ? {do: "commute", date: dayOf(d, C), minutes: length(len, 1)} : {do: "always", commute: length(len, 1)}); } }

  /* being late */
  let m = new RegExp("(?:" + word("late|spät|verspätet|später|behind|verspätung") + ")", "i").test(low) && new RegExp(LEN, "i").exec(low);
  if (m && low.split(/\s+/).length <= 9 && !/appointment|termin|meeting/.test(low)) return say({do: "late", minutes: length(m, 1)});

  /* hours she worked */
  if (new RegExp(word("logged|log|worked|gearbeitet|geschafft|geschrieben|wrote|did|gelesen|read|spent"), "i").test(low) || (paper && !/appointment|termin|meeting/.test(low))) {
    const span = findTime(taker(text)), rounds = new RegExp("(?<=^|" + W + ")(\\d{1,2}|" + Object.keys(NUM).join("|") + ") (?:rounds?|runden?)(?=$|" + W + ")", "i").exec(low), did = /worked|logged|finished|\blog\b|wrote|\bdid\b|spent|gearbeitet|geschafft|geschrieben|gelesen|\bread\b/i.test(low);
    const spanned = did && span && span.minutes ? span.minutes : did && rounds ? n(rounds[1]) * 20 : null, len = spanned ? null : new RegExp(LEN, "i").exec(low), long = spanned || (len ? length(len, 1) : null);
    const job = !paper && (new RegExp(word("work|job|office|büro|arbeit|worked at work|for work"), "i").test(low.replace(/i worked|worked on|habe ich gearbeitet|gearbeitet/g, "")) || (/^(?:today |yesterday |heute |gestern )?(?:i worked|ich habe|ich hab)\b/.test(low) && /worked|gearbeitet/.test(low) && !/ (?:on|an|am) (?!(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:mon|diens|donners|frei|sams|sonn)tag|mittwoch)/.test(low)));
    const ahead = findDate(taker(text), C.today, C.now), when = ahead ? ahead.date > C.today ? P.add(ahead.date, -7) : ahead.date : C.today;
    // "I worked 40 minutes" could be anything, five hours can only be the job
    const sure = paper || (job && (long >= 150 || /\b(?:work|job|office|büro|arbeit)\b/.test(low.replace(/i worked|habe ich gearbeitet/g, ""))));
    if (long && sure && (did || !ahead || ahead.date <= C.today) && (spanned || !span)) return say({do: "log", what: paper ? paper.id : "job", minutes: long, date: when});
    if (long && did && (spanned || !span) && low.split(/\s+/).length <= 9) return {actions: [], sure: false, rest: text, hours: {minutes: long, date: when}};
  }

  /* how much she wants to work on a day */
  if (/\bwork(?:ing)?\b|\barbeite?n?\b/i.test(low) && !/worked|gearbeitet|from home|appointment|termin|meeting|home ?office|work ?shop/i.test(low) && !findTime(taker(text))) {
    if (!paper && !PAPERS.test(low) && /\bno work\b|(?:not|n['’]t|can['’]?t|cannot|don['’]?t(?: have to| want to)?) work|keine arbeit|arbeite .*\bnicht\b|muss .*nicht arbeiten/i.test(low)) return say({do: "work", date: dayOf(findDate(taker(text), C.today, C.now), C), minutes: 0});
    const len = new RegExp(LEN, "i").exec(low), d = findDate(taker(text), C.today, C.now), date = dayOf(d, C);
    if (len && date >= C.today && !paper) return say({do: "work", date, minutes: length(len, 1)});
  }

  const asks = low.includes("?") || new RegExp("(?<=^|" + W + ")(?:cancel|absag|abgesagt|move|versch|verleg|delete|lösch|remove|change|ändere|kein|(?:instead|statt|not|nicht|no|when|wann|was|what)(?=$|" + W + "))", "i").test(low);

  /* where she is */
  if (!asks && !/appointment|termin|meeting|treffen|call|\d{1,2}[:.]\d{2}|\d uhr/i.test(low) && !findTime(taker(text))) {
    const d = findDate(taker(text), C.today, C.now), date = dayOf(d, C), week = !d && /\b(?:whole|all|entire|rest of the|this) week\b|\b(?:ganze|diese) woche\b/i.test(low);
    const each = a => { if (!week) return say({...a, date}); const l = []; for (let k = P.dow(C.today) % 6 ? C.today : P.add(P.monday(C.today), 7); P.dow(k) !== 6; k = P.add(k, 1)) l.push({...a, date: k}); return {actions: l, sure: true, rest: ""}; };
    if (/\b(?:clear|free up)\b (?!the|my)|\bkeep .{2,24} free\b|(?:don['’]?t|do not) want to do anything|\bnothing on\b|\bdo nothing\b|\bnichts (?:tun|machen|vor)|\bfreihalten\b/i.test(low) && (d || /today|heute/.test(low))) return say({do: "place", date, place: "off"});
    if (/day off|\boff$|\bi['’]?m off\b|\bi am off\b|frei(?:er tag)?$|\bfrei\b.*tag|(?<!\b(?:is|ist|he['’]?s|she['’]?s) )(?:krank\b|krankgeschrieben|\bsick\b|\bill\b)|urlaub|holiday|vacation/i.test(low)) return each({do: "place", place: "off"});
    if (/public transport|öffi/i.test(low) || (/\b(?:u-?bahn|s-?bahn|bus|tram|train|zug|bahn|subway)\b/i.test(low) && (/\b(?:by|take|taking|catch|use|using|ride|riding|go|going|mit|nehme|fahre|nehmen|fahren)\b/i.test(low) || low.split(/\s+/).length <= 3))) return say({do: "mode", date, mode: "public"});
    if (/by car|in the car|\bi drive\b|\bi['’]?m driving\b|\bwe drive\b|mit dem auto|im auto|ich fahre auto|\b(?:have|got|take|taking|habe?|nehme?) (?:the|my|das|mein) (?:car|auto)\b/i.test(low)) return say({do: "mode", date, mode: "car", ...(/\bdriv(?:e|ing)\b|ich fahre|(?:have|got|take|taking|habe?|nehme?) (?:the|my|das|mein)/.test(low) ? {own: true} : {})});
    if (/at home|from home|home ?office|zu hause|zuhause|daheim|staying home/i.test(low)) return each({do: "place", place: "home"});
    if ((/(?<!(?:post|ticket|head|box|town|tax|doctor['’]?s) )\boffice\b(?! of| hours)|at work|im büro|ins büro|go(?:ing)? to work|in die arbeit|bei der arbeit/i.test(low)) && low.split(/\s+/).length <= 9) return each({do: "place", place: "office"});
    const lib = /\b(library|bibliothek|bib|uni|university|campus|café|cafe)\b/i.exec(low);
    if (lib && low.split(/\s+/).length <= 9) return say({do: "place", date, place: "else", placeName: /bib|library/i.test(lib[1]) ? "the library" : /uni/i.test(lib[1]) ? "the university" : "the " + lib[1].toLowerCase()});
    if (/lighter|easier|less stress|more relaxed|too much|leichter|einfacher|entspannter|zu viel/i.test(low)) return say({do: "light", date});
  }

  /* an appointment, or time that is fixed for a paper */
  const b = bits(text, C), {d, t, len, there, title} = b;
  if (!t && !d) return {actions: [], sure: false, rest: text};
  let date = d ? d.date : null;
  if (!date && t) date = C.date || (t.start > C.now ? C.today : P.add(C.today, 1));
  if (d && d.today && t && t.start < C.now) date = P.add(date, 7);
  const a = {do: "appt", title: title || (/termin/i.test(low) ? "Termin" : "Appointment"), date, start: t ? P.hm(t.start) : null, minutes: len ?? (t && t.minutes) ?? 60, there: there ?? (b.online || title === "Out" ? 0 : null), job: !b.mine && title !== "Out", weekly: !!b.weekly};
  if (paper && t) {
    if (PURE(title, paper)) { a.paper = paper.id; a.title = paper.name; a.job = false; a.there = there ?? 0; }
  }
  if (len === null && !(t && t.minutes)) a.guessed = true;                 // nobody said how long it takes
  if (b.mode) a.mode = b.mode;
  if (/\bonline\b/i.test(a.title) && !/^online\b/i.test(a.title)) { a.title = a.title.replace(/[\s,]*\bonline\b/i, "").trim() || a.title; a.place = "Online"; }
  const words = a.title.split(" ").length;
  return {actions: [a], sure: !!t && !!d && !asks && words <= 14 && !/\d/.test(a.title.replace(/\d+$/, "")), rest: b.rest, named: !!title};
}

/* only the pieces. First the way there, then how long it is, then day and time. What is left is its name */
function bits(text, C) {
  const low = text.toLowerCase(), T = taker(text.replace(/[!?]+$/g, ""));
  const way = "(?:to get there|travel(?: time)?|on the way|way there|the way|each way|one way|to travel|drive|by (?:car|bus|train|tram|subway|public transport)|fahrt(?:zeit)?|fahren|anfahrt|hinfahrt|hinweg|weg|unterwegs|bis dahin|hin(?=$|[^a-zäöüß])|(?:to|zum|zur) (?:fahren|drive)|(?:bus|train|tram|subway|u-?bahn|s-?bahn|bahn|zug)(?: ride)?(?=\\s+(?:takes|is|dauert|braucht)))";
  const there = T.take(new RegExp("(?:,|with|mit|and|und|plus|it takes(?: me)?|takes(?: me)?|ich brauche|i need|dauert)?\\s*" + LEN + "\\s*(?:of\\s+|for\\s+|for the\\s+)?" + way, "i"), x => length(x, 1))
    ?? T.take(new RegExp("(?:,|with|mit|and|und|plus)?\\s*(?:the\\s+|die\\s+|der\\s+)?" + way + "(?:\\s+(?:is|takes|of|time|there|ist|dauert|von|hin))*:?\\s*(?:about\\s+|ca\\.?\\s+|etwa\\s+)?" + LEN + "(?=$|" + W + ")", "i"), x => length(x, 1))
    ?? T.take(/(?:,|and|und)?\s*(?:there['’]?s )?(?:no|without(?: a)?|kein(?:e|en)?|ohne) (?:way(?: there)?|travel|trip|weg|fahrt|anfahrt)\b/i, () => 0);
  const mode = /by car|mit dem auto|drive|fährt mich/i.test(low) ? "car" : /by (?:bus|train|tram|subway)|public transport|u-?bahn|s-?bahn|mit (?:dem bus|der bahn|öffis)/i.test(low) ? "public" : null;
  T.take(/by car|mit dem auto|by (?:bus|train|tram|subway)|by public transport|mit (?:dem bus|der bahn|der u-?bahn|der s-?bahn|den öffis)/i);
  const len = T.take(new RegExp("(?:,|for|für|about|ca\\.?|etwa|it takes|takes|dauert|lasts|lasting|and|und)?\\s*(?:about\\s+|ca\\.?\\s+|etwa\\s+)?(?<=^|" + W + ")" + LEN + "(?=$|" + W + ")", "i"), x => length(x, 1));
  const d = findDate(T, C.today, C.now), t = findTime(T);
  const weekly = d && d.weekly || /every week|weekly|jede woche|wöchentlich/i.test(low);
  T.take(/every week|weekly|jede woche|wöchentlich/i);
  const online = /online|zoom|teams|phone call|telefon|videocall|video call/i.test(low);
  const mine = MINE.test(low) || (C.names || []).filter(Boolean).some(x => new RegExp("(?:with|mit|and|und) " + word(String(x).toLowerCase().replace(/[^a-zäöüß ]/g, "")), "i").test(low));
  return {there, mode, len, d, t, weekly: !!weekly, online, mine, title: titleOf(T.rest), rest: T.rest.trim()};
}
const PLANNER = "(?:schedule|calendar|plan|planner|timetable|day|kalender|zeitplan|tagesplan|plan rein)";
/* what is left of a sentence, as a name. Empty when there was nothing but day and time in it */
function titleOf(rest) {
  let title = rest
    .replace(new RegExp("\\b(?:(?:this|that|it|das|es|sie)\\s+)?(?:(?:still|also|noch|auch)\\s+)?(?:needs? to|has to|have to|must|should|muss|soll|sollte)\\s+(?:go|be(?: put)?|come|get)?\\s*(?:on(?:to)?|in(?:to)?|auf|in)?\\s*(?:the|my|den|die|meinen?|meinem)\\s+" + PLANNER + "\\b", "i"), " ")
    .replace(new RegExp("\\b(?:on(?:to)?|to|in(?:to)?|auf|in)\\s+(?:the|my|den|die|meinen?|meinem)\\s+" + PLANNER + "\\b", "i"), " ")
    .replace(/,?\s*\b(?:and )?(?:that|it|this|das|es)(?:['’]s| is| will| wird)?\s*(?:going to |gonna |probably )*(?:take|last|be|takes|lasts|dauern|dauert)\b(?: about| around| ungefähr| etwa)?/i, " ").replace(/,?\s*\b(?:including|incl\.?|with|inklusive|mit) (?:the )?(?:way|travel|trip|weg|fahrt)(?: there)?(?: and back)?\b/i, " ")
    .replace(/\b(?:(?:can|could|would|will) (?:you|we)|kannst du|könntest du)\b(?: please| bitte)?/i, " ").replace(/\b(?:another one|noch einer|noch einen|noch eine)\b/i, " ")
    .replace(/\b(?:i (?:want|need|would like|['’]d like) to|i['’]d like to|ich (?:will|möchte|würde gern))\s+(?=(?:add|put|enter|schedule|plan|block|note|ein|trag|have)\b)/i, " ")
    .replace(/(?:please |bitte )?\b(?:add|put|note|enter|schreib|trag)\b(?: bitte| please)?(?: mir| me)?(?: in\b| ein\b| down\b| auf\b)?(?: that\b| dass\b)?/i, " ")
    .replace(/^\s*(?:please |bitte )?(?:schedule|plan|block(?: off)?|plane)\s+(?:(?:some |me )?time for\s+|(?=an?\b|the\b|my\b|in\b|eine?n?\b|den\b|die\b|das\b|zeit\b|\S))(?:zeit für\s+)?/i, " ")
    .replace(/\b(?:i (?:have|need|must) to (?:be|go)|i(?:['’]m| am) going to|i go to|we (?:have|are having)|we['’](?:ve got|re having)|i have|i['’]ve got|i got|i['’]ll have|i['’]m having|there is|there['’]s|ich muss|ich gehe|wir haben|ich habe|ich hab|habe ich|hab ich)\b/gi, " ")
    .replace(/\bi(?:['’]m| am) (?=(?:meeting|seeing|visiting)\b)/i, " ")
    .replace(/^\s*(?:i need|i want|i['’]d like|ich brauche|ich will|ich möchte)\b/i, " ").replace(/(['’]s) (?:appointment|termin)\b/gi, "$1 \u0002")
    .replace(/\b(?:an? |the |einen? |ein |another |noch einen? )?(?:new |neue[rnms]? )?(?:appointment|termin)s?\b/gi, " ").replace(/\u0002/g, "appointment")
    .replace(/\b(?:is|are|ist|sind)\s+(?=(?:at|in|im|bei|beim)\b)/i, "")
    .replace(/(?:\s|^)(?:at|on|am|um|for|from|von|den|the|and|und|ab|to|bis|in)(?=\s*(?:$|[,.;]))/gi, " ")
    .replace(/\s*[,;:]+\s*/g, " ").replace(/(?<!(?:^|\s)(?:[A-ZÄÖÜ]|Dr|Prof|Nr|Fr|Hr|Mr|Mrs|Ms|St)|str)\.(?=\s|$)/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(?:(?:on|at|am|um|for|für|and|und|that|dass|please|bitte|also|noch|to|then|dann)\s+)+/i, "").replace(/^(?:an?|the|eine?n?|die|der|das|zum|zur)\s+(?=\S)/i, "").replace(/(?:\s+(?:on|at|am|um|for|from|and|und|the|den|please|bitte|rein|ein|is|are|ist|sind|starts?|begins?|beginnt|takes|dauert))+$/i, "").trim();
  if (/^(?:myself|me|mich|mir)$/i.test(title)) title = "Time for me";
  if (/^(?:i['’]?m|i am|we['’]?re|ich bin|bin)?\s*(?:out|away|gone|weg|unterwegs|nicht da)$/i.test(title)) title = "Out";
  if (/^(?:please|bitte|to|the|a|an|on|at|in|am|um|it|this|that|es|das|is|and|und|for|für|ok|okay|yes|no)$/i.test(title)) title = "";
  if (/^(?:with|mit|bei|at|in|im|beim)\b/i.test(title)) title = (/\b(?:mit|bei|im|beim)\b/i.test(title) ? "Termin " : "Appointment ") + title;
  return cap(title);
}

/* ── more than one thing, and appointments that change ── */
const ABBR = /\b(prof|str|dr|hr|fr|nr|ca|bzw|usw|etc|min|std|vs|st|jan|feb|mär|mar|apr|jun|jul|aug|sep|sept|okt|oct|nov|dez|dec|mo|di|mi|do|sa|so)\./gi;
const CANCEL = new RegExp(word("cancel|cancell?ed|call off|called off|falls through|fell through|drop|delete|remove|take out|takes? place not|not happening|isn['’]t happening|absagen|abgesagt|sag|fällt|entfällt|ausgefallen|streich|streiche|streichen|lösch|lösche|löschen|findet nicht statt|won['’]t be going|not going|can['’]?t (?:go|make it)|won['’]?t (?:go|make it)|gehe nicht|kann nicht"), "i");
const MOVE = new RegExp(word("move|moved|moves|moving|postpone|postponed|reschedule|rescheduled|push|pushed|shift|shifted|verschieb|verschiebe|verschieben|verschoben|verleg|verlege|verlegen|verlegt|is now|are now|ist jetzt|jetzt um|jetzt am|instead|stattdessen|statt|change|changed|changes|ändere|geändert"), "i");
const NEXT = /what['’]?s (?:next|coming|on\b)|what (?:is|comes) next|next (?:appointment|meeting)|(?:do i have|have i got) (?:any|an)|when (?:is|are|do i|have i)|was (?:kommt|steht)|(?:nächster|nächsten|nächste) (?:termin|treffen)|wann (?:ist|habe|muss|bin)|hab(?:e)? ich .*termin/i;
const DULL = new Set(("the and with for from that this today tomorrow appointment appointments meeting cancel cancelled canceled called off take out delete remove drop please can you could move moved moves moving postpone postponed reschedule rescheduled push pushed shift shifted back instead now change changed changes "
  + "der die das den dem des ein eine einen einer mit und für von vom zum zur beim termin termine treffen heute morgen bitte kannst it its one ones them that takes take needs lasts way there minutes minute hours hour half make set only actually sorry online private work später earlier later früher dauert minuten stunde stunden ihn sie es got get gets been has have had were called says said won won't will going can can't doctor's skip last latest newest letzte letzten neueste neuesten everything all alles next week woche nächste kann gehe absagen abgesagt sag fällt aus entfällt ausgefallen verschieb verschiebe verschieben verschoben verleg verlege verlegen verlegt streich streiche streichen lösch lösche löschen jetzt statt stattdessen ändere geändert ist wird auf ich habe hab mein meine meinen my is are was not nicht happening one falls fell through").split(" "));

function split(text) {
  const hide = text.replace(ABBR, "$1\u0001");
  return hide.split(/\n+|\s*;\s*|,?\s+(?:and then|and also|and again|und dann|und außerdem|und nochmal|danach|anschließend|afterwards|after that)\s+|(?<=[a-zäöüß]{2}|\)|\d:\d{2})[.!?]+\s+(?=\S)/i).map(x => x.replace(/\u0001/g, ".").replace(/^\s*(?:[-*•]|\d+[.)])\s+(?=\D)/, "").replace(/^(?:then|also|dann|außerdem|and|und)\s+/i, "").trim()).filter(Boolean);
}
/* every appointment still to come, a weekly one with its next dates */
function upcoming(C) {
  const out = [], over = (d, a) => d < C.today || (d === C.today && P.toMin(a.start) + P.num(a.minutes, 60) <= C.now);
  for (const a of C.appts || []) {
    if (P.toMin(a.start) === null || !a.date) continue;
    if (!a.weekly) { if (!over(a.date, a)) out.push({a, date: a.date}); continue; }
    let d = a.date;
    while (d < C.today) d = P.add(d, 7);
    for (let i = 0; i < 9; i++, d = P.add(d, 7)) if (!over(d, a) && !(a.until && d > a.until) && !(a.skip || []).includes(d) && !P.HOLIDAYS[d]) out.push({a, date: d});
  }
  return out.sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : P.toMin(x.a.start) - P.toMin(y.a.start));
}
const SAME = {zahnarzt: "dentist", dentist: "zahnarzt", arzt: "doctor", doctor: "arzt", friseur: "hairdresser", hairdresser: "friseur", teamsitzung: "team meeting", besprechung: "meeting", therapie: "therapy", therapy: "therapie", tierarzt: "vet"};
/* which appointment she means. exact: day, time or name fit to one */
function which(text, C) {
  const T = taker(text), d = findDate(T, C.today, C.now), t = findTime(T);
  const words = (T.rest.toLowerCase().match(/[a-zäöüß]{3,}/g) || []).filter(w => !DULL.has(w));
  let l = upcoming(C);
  const it = C.about && l.find(x => x.a.id === C.about.id && (!C.about.date || x.date === C.about.date));
  if (it && !words.length && !d && !t) return {list: [it], exact: true, day: false};
  if (!words.length && !d && !t && /\b(?:last|latest|newest|letzte[nrs]?|neueste[nrs]?)\b/i.test(text)) { const x = l.filter(y => y.a.at).sort((x, y) => y.a.at - x.a.at)[0]; if (x) return {list: [x], exact: true, day: false}; }
  if (!d) { const seen = new Set(); l = l.filter(x => !seen.has(x.a.id) && seen.add(x.a.id)); }             // of a weekly one the next date
  const from = !d && /next week|nächste[rn]? woche/i.test(text) ? P.add(P.monday(C.today), 7) : null;
  if (from) l = upcoming(C).filter(x => x.date >= from && x.date < P.add(from, 7));
  const said = l.filter(x => (!d || x.date === d.date) && (!t || P.toMin(x.a.start) === t.start));
  const score = x => { const h = (x.a.title + " " + (x.a.place || "")).toLowerCase(); return words.filter(w => h.includes(w) || (SAME[w] && h.includes(SAME[w]))).length; };
  const top = Math.max(0, ...said.map(score)), named = top ? said.filter(x => score(x) === top) : [];
  if (named.length) return {list: named.slice(0, 5), exact: named.length === 1, day: !!d};
  if ((d || t) && said.length) return {list: said.slice(0, 5), exact: said.length === 1 && !words.length, day: !!d};
  const any = l.filter(score);
  return {list: (any.length ? any : l).slice(0, 5), exact: false, day: false};
}
const at = s => s.replace(/^(\d{1,2})(?=$|\s*(?:$|,|for|für|on|am))/, "at $1");
function target(text, C) { const T = taker(at(text.trim())), d = findDate(T, C.today, C.now), t = findTime(T); return d || t ? {date: d ? d.date : null, weekday: d && d.weekday !== undefined ? d.weekday : null, start: t ? t.start : null, minutes: t && t.minutes || null, ...(t && t.clear ? {clear: true} : {})} : null; }
function moving(text, C) {
  let m = /^(.*?)\s+(?:instead of|statt|anstatt)\s+(.*)$/i.exec(text);
  if (m) {
    const T = taker(m[1]), t = findTime(T), d = t ? null : findDate(T, C.today, C.now);
    if (t || d) { const w = which(T.rest + " " + at(m[2]), C); return {move: w.list, exact: w.exact, to: {date: d ? d.date : null, weekday: d && d.weekday !== undefined ? d.weekday : null, start: t ? t.start : null, minutes: t && t.minutes || null}}; }
  }
  const re = /\s(?:back to|to|auf|now|jetzt|instead|stattdessen|nach|is|ist)\s+/gi, cuts = [];
  while ((m = re.exec(text))) { cuts.push([m.index, re.lastIndex]); re.lastIndex = m.index + 1; }
  for (const [a, b] of cuts.reverse()) {
    const to = target(text.slice(b), C);
    if (to) { const w = which(text.slice(0, a), C); return {move: w.list, exact: w.exact, to}; }
  }
  const w = which(text, C), to = pieces(text.replace(/\b(?:it|that)(?:['’]s| is)\b/gi, " "), C), {name, ...rest} = to;
  return some(rest) ? {move: w.list, exact: w.exact || which(name || text, C).exact, to: rest} : {move: w.list, exact: false, to: null};
}
/* the day and time an appointment goes to. "to Friday" is the Friday of its own week */
function newTime(x, to, today) {
  let date = to.date || x.date;
  if (to.weekday !== null && to.weekday !== undefined) { date = P.add(P.monday(x.date), (to.weekday + 6) % 7); if (date < today) date = P.add(date, 7); }
  const old = P.toMin(x.a.start);
  let start = to.start ?? old;
  if (start !== old && !to.clear && ((old >= 720 && start < 480) || (old >= 1080 && start < 660)) && start >= 360) { start += 720; if (to.end) to = {...to, end: to.end < start ? to.end + 720 : to.end}; }
  start = Math.max(0, Math.min(1430, start + (to.by || 0)));
  return {date, start: P.hm(start), minutes: to.end > start ? to.end - start : Math.max(5, Math.min(900, (to.minutes || P.num(x.a.minutes, 60)) + (to.longer || 0))),
    ...(P.num(to.there, null) !== null ? {there: to.there, back: undefined} : {}), ...(to.title ? {title: to.title} : {}), ...(typeof to.job === "boolean" ? {job: to.job} : {}), ...(to.mode ? {mode: to.mode, modeThere: undefined, modeBack: undefined} : {})};
}

/* ── corrections: "no, at 4", "make it Friday", "it takes two hours", "call it Zahnarzt" ── */
const OOPS = /^(?:(?:no|nope|nein|ne|actually|sorry|doch|wait|oh|oops|ah|i mean|i meant|ich meine|ich meinte|eigentlich|better|lieber)\b[\s,.:]*)+/i;
const ITS = /\b(?:please |bitte )?(?:make|change|set|put|move|have|do)\s+(?:it|that|this)\b(?:\s+(?:to|on|for|at))?|\b(?:it|that|this)(?:['’]s|\s+(?:is|was|starts?|begins?|goes|takes?|lasts?|will be|should be|has to be|needs))?\b(?:\s+(?:only|just|at|on|now)\b)?|\bes (?:ist|beginnt|fängt|dauert|geht)\b(?:\s+an)?|\bdas (?:ist|dauert)\b|\b(?:instead|now|jetzt|stattdessen|bitte|please|only|just|nur|erst|the way|there)\b/gi;
const SHIFT = new RegExp(LEN + "\\s*(later|earlier|später|früher)", "i"), ENDS = /\b(?:ends?|ending|finish(?:es)?|until|till|bis|over at|endet|zu ende)\b/i;
function pieces(text, C) {
  text = text.trim().replace(/^(?=\d{1,2}(?::\d{2})?\s*(?:-|–|to|bis)\s*\d)/i, "from ");
  const to = {}, low = text.toLowerCase();
  let m = /\b(?:call it|name it|the (?:name|title) is|nenn(?:e)? (?:es|ihn|das)|es heißt)\s+["“„]?(.{2,100}?)["”“]?$/i.exec(text);
  if (m) return {title: cap(m[1].trim())};
  m = SHIFT.exec(text);
  if (m) return {by: (/later|später/i.test(m[4]) ? 1 : -1) * length(m, 1)};
  m = new RegExp(LEN + "\\s*(longer|shorter|länger|kürzer)", "i").exec(text);
  if (m) return {longer: (/longer|länger/i.test(m[4]) ? 1 : -1) * length(m, 1)};
  const mark = "^\\W*(?:(?:please |bitte )?(?:make|mark|set) (?:it|that|this)(?: as)?|(?:it|that)(?:['’]s| is)|das ist|es ist)?\\s*";
  if (new RegExp(mark + "(?:private|privat)\\W*$", "i").test(text)) return {job: false};
  if (new RegExp(mark + "(?:for work|work|für die arbeit|arbeit)\\W*$", "i").test(text)) return {job: true};
  const bare = text.replace(ENDS, m => " " + m + " ").replace(ITS, " ").replace(/\s+/g, " ").trim(), b = bits(bare.replace(/\b(?:until|till|bis|ends?|endet|finish(?:es)?)(?: at| um)?\s+(?=\d)/i, "at ").replace(/^(\d{1,2})(?=$|[,.]?\s*$)/, "at $1").replace(/^(?=\d{1,2}(?::\d{2})?\s*(?:-|–|to|bis)\s*\d)/i, "from "), C), way = bits(text, C);
  if (way.there !== null) to.there = way.there; else if (/\bonline\b|no way\b|kein weg/i.test(low)) to.there = 0;
  if (b.d) { to.date = b.d.date; to.weekday = b.d.weekday !== undefined ? b.d.weekday : null; }
  if (b.t) { if (ENDS.test(low) && !b.t.minutes && !/from|von|\bat\b.*(?:until|till|bis)/i.test(low)) to.end = b.t.start; else { to.start = b.t.start; if (b.t.clear) to.clear = true; if (b.t.minutes) to.minutes = b.t.minutes; } }
  if (b.len !== null && way.there === null) to.minutes = b.len; else if (b.len !== null && way.len !== null) to.minutes = way.len;
  if (b.mode) to.mode = b.mode;
  return {...to, name: titleOf(way.rest.replace(ENDS, " ").replace(ITS, " ").replace(/\b(?:online|takes|is|ist|at|um)\b/gi, " ")).replace(/^(?:To|Only|Way|Minutes|[\d:. ]+)$/i, "")};
}
const some = o => Object.keys(o).some(k => k !== "name" && o[k] !== null && o[k] !== undefined);
/* only pieces and no name: they belong to the appointment they just talked about */
function fix(text, C) {
  const x = C.about && upcoming(C).find(y => y.a.id === C.about.id && (!C.about.date || y.date === C.about.date));
  if (!x || /\b(?:add|new|another|second|enter|schedule|block|neue[rnms]?|weitere[rn]?|eintragen)\b|\b(?:i|we) (?:have|['’]ve got)\b|\bich habe?\b/i.test(text)) return null;
  const to = pieces(text.replace(OOPS, ""), C);
  if (!some(to) || (to.name && !DULL.has(to.name.toLowerCase()))) return null;
  const {name, ...rest} = to;
  return {move: [x], exact: true, to: rest, sure: true, it: true};
}
/* "the dentist takes 90 minutes": a name that is already there, and a new length or way */
function named(text, C) {
  const {name, date, weekday, ...rest} = pieces(text, C), words = (String(name || "").toLowerCase().match(/[a-zäöüß]{3,}/g) || []).filter(w => !DULL.has(w));
  if (!words.length || !(C.appts || []).length) return null;
  const w = which(words.join(" "), {...C, about: null});
  // one date of something that is there every week
  if (date && w.exact) { const y = upcoming(C).find(y => y.a.id === w.list[0].a.id && y.date === date); if (y) w.list = [y]; }
  const x = w.list[0], title = x ? (x.a.title + " " + (x.a.place || "")).toLowerCase() : "";
  if (!w.exact || !words.every(y => title.includes(y))) return null;
  if (/\b(?:way|travel|trip|weg|fahrt)\b/i.test(text) && rest.there === undefined && rest.minutes) { rest.there = rest.minutes; delete rest.minutes; }
  if (!some(rest) && !date) return null;
  if (rest.start !== undefined || date) {
    // "the dentist is at 11": the one that is there. On another day it could be a second one, so he asks
    if (!/\b(?:is|are|ist|sind|starts?|begins?|beginnt)\b/i.test(text)) return null;
    if (date && date !== x.date) return {twin: x, to: {...rest, date}, sure: true};
  }
  return {move: w.list, exact: true, to: rest, sure: true};
}

/* ── one day is different: other times, less paper time, something left out ── */
const UP = /\b(?:get(?:ting)? up|wake(?: me)?(?: up)?|alarm|sleep (?:in )?(?:un)?till?|sleep in|aufstehen|aufwachen|steh\w* .*\bauf|weck\w* mich|ausschlafen|schlafe? bis)\b/i, BED = /\b(?:(?:go(?:ing)? )?to (?:bed|sleep)|in bed|bedtime|asleep|lights out|ins bett|schlafen(?: gehen)?)\b/i,
  OUT = /\b(?:leave(?: the house| home)?|out of the (?:house|door)|go out of the house|losgehen|losfahren|aus dem haus|(?:gehe?|fahre?) .*\blos)\b/i, EAT = /\b(?:dinner|supper|abendessen|eat|eating|essen)\b/i;
function dayTimes(text, C) {
  const low = text.toLowerCase(), kind = UP.test(low) ? "wake" : BED.test(low) ? "sleep" : OUT.test(low) && !/\b(?:work|arbeit|büro|office)\b/.test(low) ? "out" : EAT.test(low) ? "dinnerAt" : null;
  if (!kind || /\?\s*$|\bwhen\b|\bwann\b|appointment|termin|meeting/.test(low)) return null;
  const T = taker(text.replace(/\b(?:until|till?|bis)\s+(?=\d)/i, "at ")), d = findDate(T, C.today, C.now), v = clockTime(T);
  if (!v) return null;
  const always = !d && ALWAYS.test(low), left = T.rest.replace({wake: UP, sleep: BED, out: OUT, dinnerAt: EAT}[kind], " ").replace(ALWAYS, " ").toLowerCase().match(/[a-zäöüß]{3,}/g) || [];
  if (left.filter(w => !/^(?:want|would|like|have|has|let|lets|need|are|will|the|and|is|it|there|gibt|only|can|please|until|till|bis|erst|ich|will|möchte|muss|wir|bitte|for|going|we|our|make|set|early|late|later|earlier|today|tonight|morning|evening|früh|spät|abend|just|not|before|should|again|time|with|that|this|from|house|home|haus|gehe|um|sleep|schlafen|wake|get|auf|steh|stehe|aufstehen)$/.test(w)).length) return null;
  let m = v.start;
  if (kind === "sleep") m = m < 300 ? 1435 : m < 720 ? m + 720 : m; else if (kind === "dinnerAt" && m < 720) m += 720; else if (kind !== "dinnerAt" && /\d\s*p\.?m/i.test(text) === false && m >= 720 && m < 780) m = v.start;
  if (always) return {actions: [{do: "always", [{wake: "wake", out: "outBy", dinnerAt: "dinner", sleep: "sleep"}[kind]]: m}], sure: true};
  const over = (kind === "wake" || kind === "out") && m <= C.now;
  return {actions: [{do: "times", date: d ? d.date : C.date || (over ? P.add(C.today, 1) : C.today), [kind]: m}], sure: true};
}
const PAPERS = /\b(?:papers?|paper ?time|writing|schreiben|schreibzeit|hausarbeit(?:en)?|seminararbeit(?:en)?)\b/i, NOT = /\b(?:no|skip|without|leave out|leave .{2,24} out|kein(?:e|en)?|ohne|auslassen|weglassen|lass .{2,30} weg)\b|\b(?:don['’]?t (?:want|feel like|have to|do|need)|can['’]?t|cannot|won['’]?t)\b|\bnot (?:doing|do)\b|\bnicht\b/i;
const LANGUAGE = /\blanguages?\b|\bsprach(?:e|en|zeit)\b|\bvocabulary\b|\bvokabeln\b/i, HOUSE = /\b(?:chores?|household|housework|haushalt)\b/i;
function dayChange(text, C) {
  const low = text.toLowerCase(), d = findDate(taker(text), C.today, C.now), date = dayOf(d, C);
  if (findTime(taker(text)) || /worked|wrote|logged|gearbeitet|geschrieben|geschafft/.test(low)) return null;
  const say = a => ({actions: [{...a, date}], sure: true}), paper = PAPERS.test(low) || (C.papers || []).some(p => [p.name, p.short].filter(Boolean).some(w => low.includes(String(w).toLowerCase()))), len = new RegExp(LEN, "i").exec(low);
  if (paper && /\b(?:less|fewer|weniger|shorter)\b/.test(low)) return say({do: "sets", by: -(len ? length(len, 1) : 60)});
  if (paper && /\b(?:more|longer|mehr|extra)\b/.test(low) && !/no more|nicht mehr|round/.test(low)) return say({do: "sets", by: len ? length(len, 1) : 60});
  if (NOT.test(low)) {
    if (LANGUAGE.test(low)) return say({do: "without", what: "language"});
    if (HOUSE.test(low)) return say({do: "without", what: "home"});
    const c = (C.chores || []).find(x => String(x.title).toLowerCase().split(/[^a-zäöüß]+/).some(w => w.length > 3 && !/^(?:week|weekly|every|with|from|this|that|home|haus|woche|jede)$/.test(w) && low.includes(w)));
    if (c && !(which(text, {...C, about: null}).exact && !low.includes("chore"))) return say({do: "without", what: c.id});
    if (paper && !len) return say({do: "sets", minutes: 0});
  }
  // "today only rivers"
  const one = (C.papers || []).find(p => [p.name, p.short, ...(p.words || [])].filter(Boolean).some(w => low.includes(String(w).toLowerCase())));
  if (one && !len && /\b(?:only|just|nur)\b/.test(low) && !/appointment|termin|meeting/.test(low)) return say({do: "only", paper: one.id});
  if (PAPERS.test(low) && len && date >= C.today && (d || C.date) && !/remind|appointment|termin|meeting/.test(low)) return say({do: "sets", minutes: length(len, 1)});
  return null;
}

/* ── questions ── */
const SHOW = /\bwhat(?:['’]?s| is| are)? (?:on|planned|happening|going on|coming up|my (?:plan|day|schedule)|the (?:plan|schedule))\b|\bwhat (?:do i|have i|will i|should i|am i) (?:have |got |do(?:ing)? )?|\bwhere (?:do|am|will|must|should) i\b.*\b(?:be|go|going)\b|\bwo (?:muss|bin) ich\b|\b(?:show|tell|give|read) me\b|\bhow (?:does|do|is|will) .{0,40}(?:look|be|going)\b|\b(?:my|the) (?:plan|day|schedule|timetable) (?:for|on|today|tomorrow)\b|\bwas (?:steht|ist|habe ich|hab ich|mache? ich|liegt)\b|\bwie (?:sieht|schaut|wird)\b|\bzeig(?:e)?\b/i;
const WEEK = /\b(?:what|how|show|which|was|wie|zeig)\b.*\b(?:week|woche)\b|^(?:my |the |this |next |meine |diese |nächste )?(?:week|woche)\W*$/i, FREE = /\b(?:am i|are we|bin ich|sind wir) (?:still |noch |da )?(?:free|frei|busy)\b|\b(?:do i|do we|have i|habe? ich|hab ich) (?:have |got |noch |da )?(?:any |some )?(?:time|zeit|anything|something|was|etwas)\b/i;
const NOW = /\bhow (?:long|much longer|much time) (?:until|till|to|is left|is this|does this)\b|\bwie lange (?:noch|bis)\b|\bwhat(?:['’]?s| is| comes) (?:next|now)\b|\bwhat now\b|\bwhat (?:do i|should i|am i supposed to|can i) do(?: now| next)?\W*$|\b(?:und |was )(?:jetzt|nun)\b|\bwas (?:kommt|soll ich|mache ich|muss ich) (?:als nächstes|jetzt|machen|tun)/i;
const CLOCK = [["bed", /\b(?:when|what time) (?:do|should|must|will|can) i (?:have to |need to )?(?:go to (?:bed|sleep)|sleep)\b|\bwann (?:muss|soll|gehe|kann) ich .*(?:ins bett|schlafen)/i], ["leave", /\b(?:when|what time) (?:do|should|must|will) (?:i|we) (?:have to |need to |must )?(?:leave|go|be out)\b|\bwann (?:muss|soll|gehe|fahre) ich .*(?:los|weg|raus|aus dem haus)/i], ["up", /\b(?:when|what time) (?:do|should|must|will) i (?:have to |need to )?(?:get up|wake up)\b|\bwann (?:muss|soll|stehe) ich .*auf/i],
  ["dinner", /\b(?:when|what time)(?:['’]s)? (?:is |do we have |do we eat|do i eat|are we eating)?.*\b(?:dinner|eat|supper)?\b(?<=dinner|eat|supper|eating)|\b(?:wann|um wie ?viel uhr) (?:ist|gibt es|essen wir) .*(?:essen|abend)/i],
  ["done", /\b(?:when|what time) (?:am i|will i be|is (?:work|the day|today)) (?:done|finished|free|over|home)\b|\bwann (?:bin ich|habe ich) .*(?:fertig|frei|feierabend|zu ?hause)/i]];
const COUNT = /\bhow (?:much|many|long)\b.*\b(?:hours?|time|have i|did i|do i (?:still )?have|still|left)\b|\bhow far am i\b|\bwie weit bin ich\b|\bwie ?(?:viele?|lange)\b.*\b(?:stunden|habe ich|zeit)\b/i;
const FOOD = /\b(?:dinner|supper|abendessen|to eat|eat tonight|zu essen|zum essen|essen heute|kochen|cook(?:ing)?|hungry|hunger|recipes?|rezepte?)\b/i;
const FOODS = {suppe: "soup", supp: "soup", salat: "salad", nudel: "noodles", kartoffel: "potato", reis: "rice", linse: "lentil", kichererbse: "chickpea", pilz: "mushroom", champignon: "mushroom", kurbi: "pumpkin", kurbis: "pumpkin", spinat: "spinach", kase: "cheese", brot: "bread", bohne: "bean", eiern: "egg", eier: "egg", brokkoli: "broccoli", kohl: "cabbage", paprika: "pepper", tomate: "tomato", auflauf: "oven", eintopf: "stew", rote: "beetroot"};
function food(text, C) {
  const low = text.toLowerCase(), T = taker(text), d = findDate(T, C.today, C.now), date = d ? d.date : C.date || C.today;
  if (/\bwhat (?:do|should) (?:we|i) (?:need to |have to )?buy\b|^(?:the |show me the |open the )?shopping(?: list)?\W*$|\bwas (?:müssen|muss|sollen) (?:wir|ich) (?:noch )?(?:ein)?kaufen\b|what['’]?s on the shopping list/i.test(low)) return {shopping: true, sure: true};
  if (findTime(taker(text)) || /\b(?:with|mit|at|bei|appointment|termin|remind)\b/.test(low.replace(/at home|(?:something|anything|etwas|was) (?:with|mit)/, ""))) return null;
  if (/\bno (?:dinner|cooking)\b|\bnobody cooks\b|\bkein abendessen\b|(?:don['’]?t|do not) want to (?:cook|eat)/.test(low)) return {dinner: date, no: true, sure: true};
  if (/\b(?:something else|anything else|another|different|other|others|ander(?:e[snr]?)?)\b/.test(low) && FOOD.test(low)) return {dinner: date, other: true, sure: true};
  const none = /\border(?:ing)? (?:in|something|food|pizza)\b|\btakeaway\b|\btake ?out\b|\bbestell/.test(low) ? "order-in" : /\beat(?:ing)? out\b|\bauswärts\b|\bessen gehen\b|\brestaurant\b/.test(low) ? "eat-out" : /\bleft ?overs?\b|\breste\b/.test(low) ? "leftovers" : null;
  if (none) return {dinner: date, none, sure: true};
  const words = (T.rest.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]{4,}/g) || []).filter(w => !/^(?:dinner|supper|abendessen|tonight|today|tomorrow|want|would|like|have|what|with|some|something|make|cook|please|recipe|recipes|ideas?|idea|show|choose|food|evening|heute|abend|essen|mochte|etwas|kochen|quick|hungry|hunger|really|very|sehr|craving|warm|cold|fresh|light|easy|maybe|this|that|there|need|mood|gerne|lust|rather|prefer|instead|lieber|feel)$/.test(w));
  words.forEach((w, i) => { words[i] = FOODS[w] || FOODS[w.replace(/(?:en|n|e|s)$/, "")] || w; });
  const dishes = words.length ? (C.dishes || []).filter(x => { const n = x.n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return words.every(w => new RegExp("\\b" + w.replace(/(?:es|s)$/, "") + "(?:es|s)?\\b").test(n)); }) : [];
  // "something with eggs", "pasta tonight": by what goes into it
  const inside = words.length && words.length < 3 && !dishes.length && (/\b(?:something|anything|etwas|was) (?:with|mit)\b/.test(low) || (d && d.date === C.today && /\b(?:want|like|craving|rather|prefer|möchte|will|lieber|lust auf|let['’]?s have|tonight|heute abend)\b/.test(low))) ? (C.dishes || []).filter(x => { const n = [x.n, {soup: "soup stew", fresh: "salad"}[x.k] || "", x.f, x.veg, x.cold, x.dry].flat().join(" ").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return words.every(w => new RegExp("\\b" + w.replace(/(?:es|s)$/, "")).test(n)); }) : [];
  // a small letter after "with" is food and not a person. When nothing fits, he says so
  if (inside.length || (words.length && words.length < 3 && !dishes.length && /\b(?:something|anything) with [a-z]/.test(text))) return {dinner: date, dishes: inside.map(x => x.id), like: words.join(" "), sure: true};
  if (dishes.length && (FOOD.test(low) || d || /\b(?:want|like|craving|rather|prefer|möchte|will|lieber|lust auf|let['’]?s have)\b/.test(low) || words.length === low.split(/\s+/).length)) return {dinner: date, dishes: dishes.map(x => x.id), ...(dishes.length > 1 ? {like: words.join(" ")} : {}), sure: true};
  if (FOOD.test(low) && (!words.length || /\?\s*$|\bwhat\b|\bideas?\b|\bwas\b/.test(low))) return {dinner: date, sure: true};
  return null;
}

/* ── what happens right now: finished, a break, it takes longer ── */
const MORE = new RegExp("(?<=^|" + W + ")(?:(\\d{1,3}|" + Object.keys(NUM).join("|") + "|another|noch|half an|eine halbe)\\s+(?:(?:more|extra|weitere|mehr)\\s+)?(m|min|mins|minutes?|minuten|hours?|stunden?)(?:\\s+(more|longer|extra|länger|mehr))?)(?=$|" + W + ")", "i"),
  OVER = /\b(?:r[au]n(?:s|ning)? (?:over|late)|over ?runs?|overran|takes? longer|took longer|is taking longer|longer than|dauert länger|hat länger gedauert|länger gedauert|überzogen|stuck in (?:traffic|the)|in (?:the|einem) stau|im stau|(?:need|brauche) (?:a (?:bit|little) )?(?:more time|longer|länger|mehr zeit)|(?:bus|train|tram|bahn|zug|u-?bahn|s-?bahn) (?:is|ist|has|hat) (?:late|delayed|cancelled|canceled|zu spät|verspätung|verspätet|ausgefallen)|missed (?:the|my) (?:bus|train|tram)|(?:bus|bahn|zug) verpasst)\b/i,
  DONE = /^(?:(?:ok|okay|so|and|yes|ja)[\s,]+)*(?:(?:i['’]?m|i am|we['’]?re|bin|ich bin)\s+|(?:the |my |this |das |der |die )?(?:meeting|appointment|call|termin|treffen|round|break|pause|it|that|this|es|teamsitzung|besprechung)(?:['’]s| is| ist)\s+)?(?:(?:already|just|now|finally|schon|jetzt|gerade|endlich)\s+)*(?:done|finished|over|fertig|vorbei|zu ende)(?:\s+(with (?:it|this|that|everything|the (?:meeting|call|appointment|round))|damit|(?:with|for|at) (?:work|the office|my job)|with working|mit (?:der )?arbeit|for (?:now|today|the day)|für heute|now|already|early|earlier|jetzt|schon))?[\s.!]*$/i,
  REST = /^(?:(?:ok|okay|so|please|bitte)[\s,]+)*(?:i (?:really |just )?(?:need|want|take|['’]?ll take|am taking)|i['’]?m taking|can i (?:have|take)|let me (?:have|take)|give me|time for|let['’]?s take|ich (?:brauche|will|mache|möchte)|kann ich|ich mach)?\s*(?:(?:jetzt|now|kurz|mal)\s+)?(?:an? |eine? |some |a (?:short|little|quick) |eine kurze )?(?:[\w.]+[ -](?:minutes?|minuten|min|mins)(?: of)? )?(?:break|pause|rest)(?:\s+(?:now|please|jetzt|bitte|machen|haben|for|of|von|für)?.{0,24})?[\s.!?]*$/i;
function nowIs(text, C) {
  const low = text.toLowerCase(), found = MORE.exec(low), more = found && (found[3] || /more|extra|weitere|mehr|another|noch/.test(found[0])) ? found : null, len = new RegExp(LEN, "i").exec(low), d = findDate(taker(text.replace(/\b(?:today|heute|right now)\b/gi, "")), C.today, C.now), t = findTime(taker(text));
  if (d || t || text.split(/\s+/).length > 14) return null;
  if (REST.test(text) && !/\b(?:papers?|hausarbeit|day|tag)\b/.test(low)) return {pause: len ? length(len, 1) : 15, sure: true};
  if (more && !/round|runde|\bwork|worked|wrote|arbeit|language|sprach/.test(low) && !PAPERS.test(low) && !(C.papers || []).some(p => low.includes(String(p.name).toLowerCase()))) {
    const many = /half|halbe/.test(more[1]) ? .5 : /another|noch/.test(more[1]) ? 1 : n(more[1]);
    return {actions: [{do: "late", minutes: Math.round(many * (/^[hs]/.test(more[2]) ? 60 : 1))}], sure: true};
  }
  if (OVER.test(low)) return len ? {actions: [{do: "late", minutes: length(len, 1)}], sure: true} : {late: true, sure: true};
  const m = DONE.exec(text);
  if (m) return {done: /work|office|job|arbeit/i.test(m[1] || "") ? "job" : /today|the day|heute/i.test(m[1] || "") ? "day" : "this", sure: true};
  return null;
}
/* "I want to start later tomorrow": he asks when */
const LATER = /\b(?:start|begin|get up|wake up|sleep in|sleep longer|anfangen|aufstehen|ausschlafen|länger schlafen)\b.*\b(?:later|earlier|später|früher)\b|\b(?:later|earlier|später|früher)\b.*\b(?:start|begin|get up|wake up|anfangen|aufstehen)\b|\b(?:sleep in|sleep longer|ausschlafen|länger schlafen)\b/i;

/* ── his pages, the hand-in, things that are finished ── */
const PAGES = [["calendar", /calendar|kalender/], ["reading", /reading|leseliste|texts?|literatur/], ["shopping", /shopping|einkauf/], ["work", /work ?list|to-?do|arbeitsliste|tasks|aufgaben/], ["dinner", /dinners?|recipes?|rezepte|abendessen/], ["papers", /papers?|hausarbeit(?:en)?/], ["weeks", /weeks|wochen/], ["setup", /set ?up|settings|einstellungen/], ["safe", /copy|backup|kopie/], ["now", /home(?: ?page)?|start(?:seite)?/]];
const OPEN = /^(?:please |bitte |can you |kannst du )*(?:open|show(?: me)?|go(?: back)? to|take me to|bring me to|zeig(?:e)?(?: mir)?|öffne|geh(?:e)? zu[mr]?|where(?:['’]s| is| are)|wo (?:ist|sind|finde ich))\s+(?:the |my |your |den |die |das |dem |der |meine?n? )*([a-zäöüß -]{3,30}?)(?: page| seite)?(?: please| bitte)?[\s.!?]*$/i;
const DUE = /\b(?:hand(?:ed|ing)?[ -]?in|due|deadline|submit(?:ted)?|submission|abgabe|abgeben|abgegeben)\b/i, READ = /\b(?:what|which|was|welche[nrs]?)\b.*\b(?:read|lesen)\b(?!.*\bpapers? (?:time|hours)\b)/i;
const SEND = /^(?:please |bitte |can you |kannst du |and |und )*(?:send|share|forward|text|schick(?:e)?|teile?)\b(?=.*\b(?:it|this|that|recipe|dinner|list|rezept|es|das|liste|partner)\b).{0,60}$/i, NOPE = /^(?:(?:no|nein|nah|nee?)[\s,]+)*(?:i (?:don['’]?t|do not) (?:want|like) (?:that|this|it|these)(?: one)?|not (?:that|this)(?: one)?|das (?:will|mag|möchte) ich nicht|lieber nicht|das nicht)[\s.!]*$/i;
const READY = /^(?:(?:yes|ja|ok|okay)[\s,]+)*(?:(?:i(?:['’]ve| have)?|ich habe?)\s+(?:just |already |finally |gerade |schon )?(?:finished|did|done|completed|ticked off)\s+(.{3,80}?)|(?:ich habe?)\s+(.{3,80}?)\s+(?:fertig(?:gemacht)?|erledigt|gemacht|geschafft)|(.{3,80}?)\s+(?:is|are|ist|sind)\s+(?:done|finished|ready|erledigt|fertig))[\s.!]*$/i;
/* the same appointment once more: "and on Friday too", "the same next Tuesday" */
function twice(text, C) {
  const x = C.about && (C.appts || []).find(a => a.id === C.about.id);
  if (!x || !/^(?:and|und|also|auch)\b|\b(?:too|as well|again|same|auch|nochmal|noch ?mal|another one|gleiche|dasselbe)\b/i.test(text) || text.split(/\s+/).length > 9) return null;
  const T = taker(text.replace(/\b(?:and|und|also|too|as well|again|the same|same|auch|noch ?mal|another one|noch eine[rns]?|das gleiche|dasselbe|please|bitte|thing|put it|add it|it)\b/gi, " ")), d = findDate(T, C.today, C.now), t = findTime(T);
  if (!d || T.rest.replace(/\b(?:on|at|am|um)\b|[^a-zäöüß0-9]/gi, "")) return null;
  const date = d.weekday !== undefined && d.weekday !== null && C.about.date >= C.today ? P.add(C.about.date, (d.weekday - P.dow(C.about.date) + 7) % 7 || 7) : dayOf(d, C);   // "on Friday too" is the Friday after it
  return {actions: [{do: "appt", title: x.title, date, start: P.hm(t ? t.start : P.toMin(x.start)), minutes: P.num(x.minutes, 60), there: P.num(x.there, 0), job: x.job !== false, weekly: false, mode: x.mode, place: x.place, paper: x.paper}], sure: true};
}

/* ── the way home from work: who picks her up and when, public transport, a time to leave ── */
const LIFT = /\bpick(?:s|ed|ing)?\s+(?:me|us)\s+up\b(?!\s+(?:some\w*|an?|the|my)\b)|\b(?:get|gets|getting|got|am|i['’]?m|be|being)\s+(?:\w+\s+)?picked\s+up\b|^\W*picked\s+up\b|^\W*(?:(?:my|the|no|kein|keine)\s+)?pick-?up(?:\s+time)?\b(?=\s*(?:is\b|at\b|today\b|tomorrow\b|tonight\b|on\b|from\b|\d|$|[,:.!]))|\bgives? me a (?:lift|ride)\b|\bdriv(?:es?|ing) me home\b|\bfährt mich (?:nach hause|heim)\b|\bnimmt mich mit\b|\b(?:mich|uns)\b.*\babhol(?:en|t)\b|\b(?:ich|wir|werde)\b.*\babgeholt\b/i, HOLT = /\bholt\b.*\b(?:mich|uns)\b.*\bab\b/i;
const BUS = /\bpublic transport\b|\bby (?:bus|train|tram|subway)\b|\b(?:the|my|a|den|die|der|mit dem|mit der) (?:bus|train|tram|subway|zug|bahn|u-?bahn|s-?bahn)\b|öffi|\böpnv\b/i;
const ALWAYS = /\b(?:always|every ?day|every work(?:ing)? ?day|each day|usually|normally|generally|from now on|as a rule|any ?more|any ?longer|immer|jeden (?:arbeits)?tag|normalerweise|meistens|ab jetzt|ab sofort|in der regel|nicht mehr)\b/i;
const NEVER = /\b(?:nobody|no ?one|niemand|keiner|never|nie|not|cannot|nicht|kein\w*|no|dont|doesnt|cant|wont|isnt)\b|n['’]t\b/i, ONLYAT = /\b(?:until|till|before|earlier than|bis|erst|vor)\b/i, HOMEWARD = /\b(?:home|heim|nach hause|back|zurück)\b/i, ATWORK = /\b(?:work|office|arbeit|büro)\b/i;
const LEAVES = /\b(?:leav(?:e|es|ing)|get(?:ting)? off|finish(?:ing)?|stop(?:ping)?|go(?:ing)? home from) (?:from )?(?:work|the office)\b|\bgo(?:ing)? home\b|\bhead(?:ing)? home\b|\boff work\b|\bfeierabend\b|\b(?:gehe?|fahre?|muss|will)\b.*\b(?:nach hause|heim)\b|\bmache? (?:um .{1,12} )?(?:schluss|feierabend)\b|\baus (?:der arbeit|dem büro)\b/i, STAYS = /\b(?:stay|staying|remain|bleibe?n?)\b/i;
/* "always" about how often, not about a new time */
const EVERY = /\b(?:always|every ?day|every work(?:ing)? ?day|each day|all days|immer|jeden (?:arbeits)?tag)\b/i, FULL = ["sunday|sonntag", "monday|montag", "tuesday|dienstag", "wednesday|mittwoch", "thursday|donnerstag", "friday|freitag", "saturday|samstag"];
const EACH = /\b(?:every|each|jeden)\b|\b(?:mon|tues|wednes|thurs|fri|satur|sun)days\b|\b(?:mon|diens|donners|frei|sams|sonn)tags\b|\bmittwochs\b/i;
/* "I wait for the car", "I'm going home with Robin" */
function waitsFor(low, C) {
  const who = ["partner", "husband", "wife", "boyfriend", "girlfriend", ...(C.names || []).filter(Boolean).map(x => String(x).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))].join("|"), end = "(?=$|" + W + ")(?!\\s+to\\b|['’]s)";
  return new RegExp("\\bwait(?:ing|s)?\\s+(?:for|until|till)\\s+(?:(?:my|the)\\s+)?(?:car|ride|lift|pick-?up|" + who + ")" + end + "|\\bwarten?\\b.{0,24}\\bauf\\s+(?:(?:mein\\w*|das|die|den)\\s+)?(?:auto|abholung|partner\\w*|mann|frau|freund\\w*|" + who + ")" + end
    + "|\\b(?:go|going|drive|driving|ride|riding|come|coming|get|getting)\\s+home\\s+with\\s+(?:my\\s+)?(?:" + who + ")" + end + "|\\bmit\\s+(?:mein\\w*\\s+)?(?:partner\\w*|mann|frau|freund\\w*|" + who + ")\\b.{0,20}\\b(?:heim|nach hause)\\b|\\bstay(?:ing)?\\b.{0,14}\\b(?:until|till)\\s+(?:my\\s+)?(?:" + who + ")\\s+(?:comes|arrives|is (?:t?here))\\b", "i").test(low);
}
function ride(text, C) {
  const low = text.toLowerCase(), waits = waitsFor(low, C), lift = waits || LIFT.test(text) || HOLT.test(text), bus = BUS.test(low), leaves = LEAVES.test(low), stays = STAYS.test(low) && (ATWORK.test(low) || lift);
  // "when do I get picked up", "how do I get home"
  const q = /^\W*(?:when|how|what time|what|who|wann|wie|wer|um wie ?viel)\b/i.test(low), arrives = q && /\b(?:get|be|am i|are we|will i|komme? ich|bin ich)\b.*\b(?:home|heim|zu ?hause|nach hause|daheim)\b/i.test(low);
  if (/^\W*(?:(?:ok|okay|so|and|now|jetzt)\s+)*(?:i['’]?m|i am|we['’]?re|ich bin|bin|ich sitze|sitze)\s+(?:(?:now|already|just|finally|jetzt|gerade|schon)\s+)*(?:in the car|im auto)(?:\s+(?:now|already|jetzt|schon))?\W*$/.test(low)) return {riding: "car", sure: true};
  if (EVERY.test(low) && /\b(?:by car|mit dem auto)\b/.test(low) && !NEVER.test(low) && !lift && text.split(/\s+/).length <= 8 && !findDate(taker(text), C.today, C.now)) return {actions: [{do: "always", mode: "car"}], sure: true};
  if (!lift && !bus && !leaves && !stays && !arrives) return null;
  const T = taker(text.replace(/\bat least|mindestens\b/gi, " ")), d = findDate(T, C.today, C.now), date = d ? dayOf(d, C) : null;
  if (q) return (lift || leaves || arrives || (bus && /\bhow (?:long|many|much)\b|\bwie (?:lange|viele)\b/.test(low))) && !(COUNT.test(low) && !arrives && !bus) ? {clock: "home", date: date || C.date || C.today, sure: true} : null;
  if (/\?\s*$/.test(text) || /appointment|termin|meeting|remind/.test(low)) return null;
  const len = new RegExp("(?<=^|" + W + ")" + LEN + "(?=$|" + W + ")", "i").exec(low), long = len ? length(len, 1) : null;
  // nobody gets picked up from work before ten in the morning
  const v = clockTime(taker(text.replace(new RegExp(LEN, "i"), " ").replace(/\b(?:until|till?|bis|before|vor|by|earlier than)\s+(?=\d)/gi, "at "))), at = v ? v.start < 600 && !/\d\s*a\.?m\b|morning|morgens|früh/i.test(low) ? v.start + 720 : v.start : null;
  const always = ALWAYS.test(low), not = NEVER.test(low.replace(/\bnot (?:before|until|till)\b/, " ")), only = ONLYAT.test(low) && at !== null, usual = P.num(C.pickup, null);
  const work = k => !C.at || ["office", "else"].includes(C.at(k)) || ATWORK.test(low), near = date || C.date || C.today, act = a => ({actions: [a], sure: true}), more = bus && long && !date ? {commutePublic: long} : {};
  const days = FULL.map((x, i) => new RegExp("\\b(?:" + x + ")s?\\b").test(low) ? i : -1).filter(i => i >= 0), here = !C.at || ["office", "else"].includes(C.at(near));
  if (lift) {
    if (waits && at !== null && (at < 840 || at > 1320)) return null;       // "wait for the car at ten" isn't the way home
    // on more than one day: "on Mondays", "every Thursday", "I always wait for the car"
    if (days.length && (EACH.test(low) || always)) {
      if (at === null ? usual !== null : usual === null || usual === at) return act({do: "always", ...(usual === null ? {pickup: at} : {}), wait: not && !only ? {drop: days} : {add: days}});
      if (at === null && !not) return {pickup: near, wait: {add: days}, sure: true};
    } else if (EVERY.test(low) && !not && !only && !bus && !date) return at === null && usual === null ? {pickup: near, wait: "all", sure: true} : act({do: "always", ...(at !== null ? {pickup: at} : {}), wait: "all"});
    // it is over: "no longer picks me up"
    if (always && not && at === null) return act({do: "always", pickup: null, ...(date ? {} : more)});
    if (not && !only) return work(near) ? act({do: "ride", date: near, mode: "public"}) : null;
    if (at !== null && !date && (always || only || usual === null || (!here && (ATWORK.test(low) || at === usual))) && (always || only || ATWORK.test(low) || work(near) || at >= 840)) return act({do: "always", pickup: at, ...more});
    if (!work(near)) return null;                                       // at home somebody picks her up for something else
    return at === null && usual === null ? {pickup: near, sure: true} : {...act({do: "ride", date: near, mode: "car", ...(at !== null ? {at} : {})}), ...(at !== null && !date ? {anyday: true} : {})};
  }
  if (stays) {
    if (at === null || !work(near)) return null;
    return act(usual !== null && Math.abs(at - usual) <= 10 ? {do: "ride", date: near, mode: "car"} : {do: "leave", date: near, at});
  }
  if (bus) {
    if (/\b(?:late|delayed|verspätung|verspätet|cancell?ed|missed|verpasst|ausgefallen)\b/.test(low)) return null;
    // right after an appointment "it takes 45 minutes by bus" is about the way there
    if (long !== null && (at !== null || !/\b(?:takes?|needs?|is|means|brauchen?|dauert|minimum|at least|mindestens|it['’]?s|before that|before then|earlier|otherwise|vorher|davor|sonst)\b/.test(low))) return null;
    if (long !== null) return date ? act({do: "commute", date, minutes: long}) : C.about && !ATWORK.test(low) && !HOMEWARD.test(low) && !always && !/^\W*(?:public transport|(?:mit den )?öffi)|minimum|at least|mindestens|earlier|before (?:that|then)|otherwise|vorher|davor|\bsonst\b/.test(low) ? null : act({do: "always", commutePublic: long});
    if (/^\W*(?:(?:ok|okay|so|and|now|jetzt)\s+)*(?:i['’]?m|i am|we['’]?re|ich bin|bin|ich sitze|sitze)\s+(?:(?:now|already|just|finally|jetzt|gerade|schon|still|noch)\s+)*(?:on|in|auf)\b/.test(low) && !date && at === null) return {riding: "public", sure: true};
    if (EVERY.test(low) && at === null && !date && !not && !days.length && (usual !== null || !HOMEWARD.test(low))) return act({do: "always", ...(HOMEWARD.test(low) ? {} : {mode: "public"}), ...(usual !== null ? {wait: "none"} : {})});
    if (days.length && (EACH.test(low) || always) && HOMEWARD.test(low) && at === null && usual !== null) return act({do: "always", wait: {[not ? "add" : "drop"]: days}});
    if (HOMEWARD.test(low) && at === null && work(near)) return act({do: "ride", date: near, mode: "public"});
    if (!leaves) return null;
  }
  if (leaves) {
    if (/\b(?:now|jetzt|gerade)\b/.test(low) && at === null && !date) return {again: {loc: "out", to: "home"}, sure: true};
    if (not && only && work(near)) return act({do: "leave", date: near, at});             // "not before six"
    if (not || !work(near) || (at === null && !/\b(?:early|earlier|früh|früher)\b/.test(low))) return null;
    return at === null ? {leaves: near, sure: true} : act({do: "leave", date: near, at, ...(bus ? {mode: "public"} : {})});
  }
  return null;
}

/* ── "plan the rest again" ── */
const PLAN = "(?:the |my |this |den |meinen |das )?(?:plan|day|schedule|rest|rest of (?:the|my) day|everything|it|tag|alles)", EDIT = new RegExp("[\\s,.]*\\b(?:and |so |then |und |also )?(?:please |bitte |can you )?(?:edit|change|update|adjust|adapt|fix|redo|re-?plan|pass) " + PLAN + "(?: accordingly| again| please| from (?:here|now)(?: on)?| an)*[\\s.!]*$", "i");
const AGAIN = new RegExp("\\bre-?plan\\b|\\bplan(?:e|en)? " + PLAN + "(?: please| bitte)? (?:again|new|anew|from (?:here|now)|neu|noch ?mal)\\b|\\bplan again\\b|\\bnew plan\\b|\\bneuer plan\\b|\\bneu planen\\b|\\bstart (?:over|again|fresh)\\b|\\bfrom (?:here|now) on\\b", "i");
const SLEPT = /\boverslept\b|\bslept in\b|\b(?:just|only(?: just)?|only now) (?:got|woke|getting|waking) up\b|\bverschlafen\b|\bgerade (?:erst )?aufgestanden\b/i;
const HERE = [["bed", /\b(?:still |noch |immer noch )(?:in bed|im bett|lying in bed)\b/i], ["out", /\b(?:(?:just|now|only|finally|i['’]?m|am) (?:just |now |only |finally )?(?:leaving|heading out|on (?:my|the) way|going out)|on (?:my|the) way now|leaving now|out of the (?:house|door) now|(?:gehe?|fahre?) (?:jetzt|gerade|erst jetzt) (?:los|raus)|(?:bin )?(?:jetzt |gerade )?unterwegs)\b/i], ["home", /\b(?:i['’]?m|i am|we['’]?re|bin|got|came|back)\b.*\b(?:home|zu ?hause|daheim)\b/i], ["base", /\b(?:i['’]?m|i am|bin|arrived|got)\b.*\b(?:at work|at the office|in the office|im büro|to work|bei der arbeit|here)\b/i]], JUST = /\b(?:just|now|finally|already|back|only|still|got|came|arrived|leaving|heading|jetzt|gerade|wieder|endlich|schon|erst|noch|unterwegs)\b|on (?:my|the) way/i;
function afresh(text, C) {
  const bare = text.replace(EDIT, "").trim(), asked = bare !== text.trim() || AGAIN.test(text);
  if (SLEPT.test(text)) return {again: {loc: "home", morning: true}, sure: true};
  const T = taker(bare.replace(/^(?:it['’]?s|it is|es ist)(?: now| already| jetzt| schon)?\s+(?=\d)/i, "at ")), v = findDate(T, C.today, C.now) ? null : findTime(T), left = titleOf(T.rest).replace(/^(?:now|already|jetzt|schon|o['’]?clock|it['’]?s|time|uhr)$/i, "");
  const same = v && Math.abs(v.start - C.now) <= 45, clock = /^(?:it['’]?s|it is|es ist)(?: now| already| jetzt| schon)?\s+\d|\d\s*(?:now|jetzt)\s*$/i.test(bare);
  if (same && !left && (asked || clock)) return {again: {}, sure: true};
  const here = HERE.find(([, re]) => re.test(text));
  if (here && here[0] === "bed" && (!v || same)) return {again: {loc: "home", morning: true}, sure: true};
  if (here && JUST.test(text) && !findDate(taker(text.replace(/\btoday\b|\bheute\b/i, "")), C.today, C.now) && (!v || same) && text.split(/\s+/).length <= 12) return {again: {loc: here[0], ...(here[0] === "out" ? /\b(?:home|heim|nach hause)\b/i.test(text) ? {to: "home"} : /\b(?:to work|to the office|zur arbeit|ins büro|in die arbeit)\b/i.test(text) ? {to: "base"} : {} : {})}, sure: true};
  if (AGAIN.test(text) && !v && text.split(/\s+/).length <= 12) return {again: {}, sure: true};
  return null;
}
const CHANGE = /^(?:(?:i (?:want|need|have|would like) to|i['’]d like to|can (?:you|i|we)|please|let['’]?s|ich (?:will|möchte|muss)|kannst du|bitte)\s+)*(?:change|edit|update|adjust|move|ändere?|ändern|etwas ändern|(?:etwas|was|den plan|einen termin) ändern)\s*(?:something(?: else)?|sth|an appointment|appointments?|the schedule|my schedule|the plan|my plan|my day|the day|etwas|was|einen termin|den plan)?[\s.!?]*$/i;
const WANTS = /\b(?:add|put|new|enter|schedule|plan|create|make|write down|note|block|book|set up)\b|\b(?:trag|schreib|neue[rnms]?|setz|plane|eintragen)\b|needs? to go|\b(?:i|we) (?:have|['’]ve got|got)\b|\bich (?:habe?|muss)\b|there['’]?s|there is|appointment|termin|meeting/i;

/* words that need a person, or a lighter day, and not a planner */
const CRISIS = /kill myself|suicid|end my life|want to die|(?:don['’]?t|do not) want to (?:live|be here)|hurt myself|harm myself|self.?harm|umbringen|suizid|selbstmord|nicht mehr leben|will sterben|sterben will|mir (?:et)?was antun|mich (?:selbst )?verletzen/i;
const HARD = /overwhelm|panic|panik|anxious|anxiety|angst|(?:can['’]?t|cannot) (?:do this|do it|anymore|any more|cope|breathe|think)|too much for me|kann nicht mehr|schaffe? (?:das|es) nicht|überforder|zu viel für mich|freaking out|exhausted|erschöpft|(?:i['’]?m|i am|i feel|so|too|very|really) (?:tired|stressed|sad|down|awful|terrible|unwell|low|lost|stuck|scared|afraid)\b(?! in\b)|\b(?:zu |so |sehr |bin )(?:müde|gestresst|traurig|kaputt|fertig mit den nerven)\b|(?:i )?hate (?:this|it|everything)\b|(?:can['’]?t|cannot|kann mich nicht) (?:focus|concentrate|sleep|konzentrieren)|no energy|keine (?:energie|kraft)|headache|kopfschmerzen|kopfweh|migraine|migräne|(?:don['’]?t|do not|not) feel(?:ing)? (?:well|good)|crying|\bweine\b/i;
const HELLO = [[/^(?:(?:ok|okay|alright|great|perfect|super)[\s,.!]*)?(?:thanks|thank you|thx|danke|merci)\b/i, "Any time."], [/^(?:nothing|stop|never ?mind|forget it|nichts|egal|vergiss es|schon gut|(?:no|nein)?[\s,]*(?:keep it|leave it|leave it like that|lass es so|behalte? es))\W*$/i, "Fine."], [/^(?:bubutchki|bubu|are you there|bist du da|hey|hi|hello|hallo)(?: bubutchki| bubu)?\?+$/i, "I'm here. What should I put in?"], [/^(?:hi|hello|hey|hallo|servus|moin|good (?:morning|afternoon|evening)|guten (?:morgen|tag|abend))\b[^\d]{0,20}$/i, "Hello. What should I put in?"], [/^(?:and )?how are you\b|^wie geht/i, "Good. I had a nap in the sun. What should I put in?"], [/^(?:i (?:love|like) you|you(?:['’]?re| are) (?:so |very |really )?(?:cute|great|the best|sweet|good|funny|lovely|nice)|good (?:boy|cat|kitty)|miau|meow|du bist (?:so )?(?:süß|toll|lieb))\b/i, "Purr."], [/^(?:good night|gute nacht)\b/i, "Good night. I keep watch."], [/^(?:ok|okay|good|great|fine|gut|super|perfect|perfekt|yes|ja|no|nein|cool|nice|alles klar|passt)[.!]*$/i, "Good."]];

const mine0 = (low, C) => (C.papers || []).some(p => [p.name, p.short, ...(p.words || [])].filter(Boolean).some(w => low.includes(String(w).toLowerCase())));
function one(text, C) {
  const low = text.toLowerCase();
  if (CRISIS.test(low)) return {crisis: true, sure: true};
  const hello = HELLO.find(([re]) => re.test(text.trim()));
  if (hello && !findTime(taker(text))) return {hello: hello[1], sure: true};
  if (/^(?:help|hilfe|what|why|huh|was|warum|hä|how|wie)?[\s?!.]*$/i.test(text) && /\?|help|hilfe/i.test(text)) return {help: true, sure: true};
  if (/^(?:help|hilfe|what can (?:i|you) (?:say|do|ask|tell)|what do you (?:do|understand)|was kannst du|how does (?:this|it) work|wie geht das)\b/i.test(text)) return {help: true, sure: true};
  if (/^(?:please |bitte )?(?:undo|take (?:that|it) back|rückgängig|mach (?:das|es) rückgängig)\b/i.test(text)) return {undo: true, sure: true};
  if (/^(?:what (?:time|day|date) is it|what['’]?s the (?:time|date|day)|what(?:['’]?s| is) today['’]?s date|which day is it|what day is (?:it )?today|wie ?viel uhr ist es|wie spät ist es|welcher tag ist (?:es|heute)|welches datum (?:ist|haben wir)(?: heute)?)\b/i.test(text)) return {time: true, sure: true};
  if (HARD.test(low) && !findTime(taker(text)) && !/appointment|termin|meeting/.test(low)) return {hard: true, sure: true};
  const way = ride(text, C); if (way) return way;
  const f = fix(text, C), again = afresh(text, C);
  if (again && !(f && !/\bnow\b|\bjetzt\b|\balready\b/i.test(low))) return again;
  if (f) return f;
  const again2 = twice(text, C); if (again2) return again2;
  let o = OPEN.exec(text); const page = o && PAGES.find(([, re]) => new RegExp("^(?:" + re.source + ")(?: list| page|)$", "i").test(o[1].trim()));
  if (page) return page[0] === "dinner" && /\bshow|zeig/i.test(text) && !/s\b/.test(o[1]) ? {dinner: C.date || C.today, sure: true} : {go: page[0], sure: true};
  if (DUE.test(low) && /\b(?:when|how (?:many|much|long)|wann|wie ?(?:viele?|lange))\b/.test(low)) return {due: true, sure: true};
  if (SEND.test(text) && !findDate(taker(text.replace(/\b(?:today|tonight|heute)\b/gi, "")), C.today, C.now) && !findTime(taker(text)) && !/\b(?:email|e-mail|mail|report|document|letter|bericht|brief)\b/.test(low)) return {send: true, sure: true};
  if (NOPE.test(text)) return {no: true, sure: true};
  const right = nowIs(text, C); if (right) return right;
  if (/^(?:(?:i['’]?m|i am|we['’]?re|bin|ich bin)\s+)?(?:running |a bit |a little |zu |ein bisschen )*(?:late|behind|spät|spät dran)(?: today| heute)?[\s.!]*$/i.test(text)) return {late: true, sure: true};
  const cut = text.replace(EDIT, "").trim();
  if (cut !== text.trim() && cut.split(/\s+/).length > 1) return one(cut, C);
  if (CHANGE.test(text.trim())) return {change: true, sure: true};
  // "what's on Friday?" right after something was put on a Friday: that one
  const d0 = findDate(taker(text), C.today, C.now), talked = d0 && d0.weekday !== undefined && d0.weekday !== null && C.about && C.about.date && P.dow(C.about.date) === d0.weekday && C.about.date > C.today, asked = d0 ? talked ? C.about.date : dayOf(d0, C) : null;
  const clock = CLOCK.find(([, re]) => re.test(text));
  if (clock && !(which(text, {...C, about: null}).exact && !asked)) return {clock: clock[0], date: asked || C.today, sure: true};
  if (WEEK.test(low) && !d0 && !which(text, {...C, about: null}).exact && !/appointment|termin|meeting|paper|hours?\b|stunden/.test(low) && !WANTS.test(low.replace(/\b(?:i|we) (?:have|got)\b|\bplan\b|\bschedule\b/g, ""))) return {week: /\bnext|nächste/.test(low) ? P.add(P.monday(C.today), 7) : C.today, sure: true};
  const eat = food(text, C); if (eat) return eat;
  const times = dayTimes(text, C) || dayChange(text, C); if (times) return times;
  if (LATER.test(low) && (!/\?\s*$/.test(low) || /^(?:can|could|may|kann|darf) (?:i|ich)\b/.test(low)) && !/appointment|termin|meeting|call\b/.test(low) && !findTime(taker(text)) && !new RegExp(LEN, "i").test(low) && !which(text, {...C, about: null}).exact) return {wake: asked || P.add(C.today, 1), sure: true};
  if (READ.test(low) && !asked) return {read: true, sure: true};
  // "I'll be home at 6": until then she is busy with something
  { const T = taker(text), m = /\b(?:i['’]?ll be|i will be|i['’]?m|i am|we['’]?ll be|i get|(?:ich )?bin)\s+(?:only |not |erst |wieder )*(?:back|home|zu ?hause|daheim|zurück)\b|\bbin\b.{0,30}\b(?:zu ?hause|daheim|zurück|wieder da)\b|^\W*(?:back )?(?:home|zu ?hause|daheim) (?:at|by|around|um|gegen)\b/i.exec(text), v = m && /\b(?:at|by|around|until|before|um|gegen|vor|ab)\s+\d/i.test(text) ? findTime(T) : null; if (v && !v.minutes && text.split(/\s+/).length <= 11) return {home: {date: asked || C.today, end: v.start < 720 && !v.clear && v.start + 720 > C.now && v.start < C.now ? v.start + 720 : v.start}, sure: true}; }
  { const l = /\b(?:swap|switch|trade|exchange|tausch\w*|vertausch\w*)\b/i.test(text) ? text.split(/\s+(?:and|with|for|und|mit|gegen)\s+/i).map(x => findDate(taker(x), C.today, C.now)).filter(Boolean) : []; if (l.length === 2 && l[0].date !== l[1].date) return {swap: l.map(d => dayOf(d, C)), sure: true}; }
  if (asked && !mine0(low, C) && /^(?:can |could |may |kann |darf )?(?:i|ich)(?:['’]?(?:d|ll|m))?\b(?! (?:don|do not|can['’]?t|cannot|won|will not|nicht)).{0,24}\b(?:work|working|arbeite|arbeiten)\b(?!\s+(?:with|for|from|mit|für|von|out|early|früher))/i.test(text) && !findTime(taker(text)) && !new RegExp(LEN, "i").test(low) && !/home|zu ?hause|office|büro|\bat work\b|bei der arbeit|\bto work\b(?! on)|worked|worked on|nicht|kein|appointment|termin|meeting|\bpapers?\b/.test(low) && text.split(/\s+/).length <= 9) return {workday: asked, sure: true};
  if (FREE.test(low) && asked) return {show: asked, free: true, sure: true};
  if (COUNT.test(low) && !NOW.test(low) && !/appointment|termin|meeting/.test(low)) { const p = (C.papers || []).find(p => [p.name, p.short, ...(p.words || [])].filter(Boolean).some(w => low.includes(String(w).toLowerCase()))); return {count: p ? p.id : /\b(?:work|job|arbeit)\b/.test(low) ? "job" : "all", sure: true}; }
  if (NOW.test(low) && !asked) return {next: upcoming(C).slice(0, 3), now: true, on: null, sure: true};
  if (SHOW.test(low) && !/\bnext\b|appointment|termin|meeting/.test(low) && !CANCEL.test(low) && !WANTS.test(low.replace(/\b(?:i|we) (?:have|got)\b|\bplan\b|\bschedule\b|\bhabe? ich\b/g, "")) && (asked || /\b(?:plan|day|schedule|today|on|up|planned|tag|look)\b/.test(low))) return {show: asked || C.today, sure: true};
  if (NEXT.test(low) && !CANCEL.test(low) && !MOVE.test(low)) {
    const w = which(text, C), d = findDate(taker(text), C.today, C.now);
    return {next: d ? upcoming(C).filter(x => x.date === d.date) : w.exact ? w.list : upcoming(C).slice(0, 3), on: d ? d.date : null, sure: true};
  }
  if (/\b(?:skip|miss|leave out|not going to|without|auslassen|ohne|nicht zum|nicht zur)\b/.test(low)) { const w = which(text, C); if (w.exact) return {cancel: w.list, exact: true, day: true, sure: true}; }
  if (CANCEL.test(low) && !TASK.test(text)) { const w = which(text, C); return {cancel: w.list, exact: w.exact, day: w.day, sure: true}; }
  if (MOVE.test(low) && !TASK.test(text) && (C.appts || []).length) {
    const m = moving(text, C);
    // "move rivers to the evening" is about the paper and not about one of the appointments
    if (m.exact || !(C.papers || []).some(p => [p.name, p.short, ...(p.words || [])].filter(Boolean).some(w => low.includes(String(w).toLowerCase())))) return {...m, sure: true};
  }
  let q = /^(?:please |bitte )?(?:add |put |schreib |setz )?(.+?)\s+(?:to|on(?:to)?|auf)\s+(?:the |my |die |meine )?(?:shopping(?: list)?|einkaufsliste)[\s.!]*$/i.exec(text);
  if (q) return {actions: [{do: "shop", items: q[1].split(/\s*,\s*|\s+(?:and|und)\s+/).map(x => x.trim()).filter(Boolean).slice(0, 20)}], sure: true};
  q = /^(?:please |bitte )?(?:add |put |schreib |setz )(.+?)\s+(?:to|on(?:to)?|auf)\s+(?:the |my |die |meine )?(?:work ?list|to-?do(?: ?list)?|list|arbeitsliste|liste)[\s.!]*$/i.exec(text);
  if (q) return {actions: [{do: "task", title: cap(q[1].trim()), minutes: 30, area: HOME.test(q[1]) ? "home" : "job", date: null}], sure: true};
  const mine = (C.papers || []).find(p => [p.name, p.short, ...(p.words || [])].filter(Boolean).some(w => low.includes(String(w).toLowerCase()))), part = /\b(?:(?:in the |to the |this |am )?(morning|vormittag|morgens)|(?:in the |to the |this |am )?(afternoon|nachmittag|nachmittags)|(?:in the |to the |this |am )?(evening|tonight|abends?))\b/i.exec(low);
  if (mine && part && !findTime(taker(text)) && !/\?|worked|wrote|appointment|termin|meeting/.test(low)) { const len = new RegExp(LEN, "i").exec(low), start = part[1] ? 540 : part[2] ? 840 : 1140, day = asked || (start > C.now ? C.today : P.add(C.today, 1)); return {actions: [{do: "appt", title: mine.name, date: day, start: P.hm(start), minutes: len ? length(len, 1) : 60, there: 0, job: false, weekly: false, paper: mine.id, guessed: len ? undefined : true}], sure: true}; }
  { const m = READY.exec(text), what = m && (m[1] || m[2] || m[3]); if (what && !/^(?:it|that|this|everything|all|es|das|alles|dinner|work|the day)$/i.test(what) && !new RegExp(LEN, "i").test(low) && !/round|runde/.test(low) && !findTime(taker(text))) return {finished: what.replace(/^(?:the|my|die|der|das|den|meinen?)\s+/i, ""), sure: true}; }
  if (/^(?:can|could|may|kann|darf) (?:i|ich) (?:have|get|eat|drink|haben|essen)\b/i.test(text) && !asked && !findTime(taker(text))) return {what: text, guess: null, sure: false};
  const r = parse(text, C); if (r.hours) return {hours: r.hours, sure: true};
  const a = r.actions[0], b = a && a.do !== "appt" ? null : bits(text, C), n = !a || a.do === "appt" ? named(text, C) : null;
  if (n) return n;
  if (r.sure) return r;
  const no = /\?\s*$|\bno\b|\bnot\b|\bkein|\bnicht\b/i.test(text);
  if (a && a.do === "appt" && a.start && !/\?$/.test(text)) return {...r, sure: true, loose: true};                      // a time and no day: today or tomorrow
  // only a day: he shows it
  if (b && b.d && !b.t && !b.title && b.len === null && !WANTS.test(low) && text.split(/\s+/).length <= 5) return {show: asked, sure: true};
  if (b && !no && b.d && mine && !b.t && PURE(b.title, mine)) return {make: {title: mine.name, paper: mine.id, date: b.d.date, start: null, minutes: b.len, there: 0, mode: null, job: false, weekly: b.weekly}, sure: false};
  if (b && !no && (b.d || WANTS.test(low)) && text.split(/\s+/).length <= 18) return {make: {title: /^(?:something|anything|sth|etwas|was|new|neu|one|thing|things)$/i.test(b.title) ? "" : b.title, date: b.d ? b.d.date : null, start: null, minutes: b.len, there: b.there ?? (b.online ? 0 : null), mode: b.mode, job: !b.mine, weekly: b.weekly}, sure: false};
  return {what: text, guess: a && a.do === "appt" ? a : null, sure: false};
}
/* a short answer to a question: "Friday", "at 3", "an hour", "none". null when it is no answer to it */
function answer(want, text, C) {
  text = spoken(tidy(text.trim(), C)).replace(GREET, "") || text.trim();
  if (want === "start") text = text.replace(/^(?=\d{1,2}(?::\d{2})?\s*(?:-|–|to|bis|until|till)\s*\d)/i, "from ");
  if (want === "minutes") text = text.replace(/\b(?:until|till|bis|ends?(?: at)?|endet(?: um)?)\s+(?=\d)/i, "until at ");
  const low = text.toLowerCase().trim(), b = bits(/^\d{1,2}(?::\d{2})?$/.test(low) && want === "start" ? "at " + low : text, C), bare = /^(?:about |around |ca\.? |etwa |so )?(\d{1,3})$/.exec(low), any = /^(?:any ?time|whenever|doesn['’]?t matter|don['’]?t (?:care|know)|no idea|you (?:decide|choose)|egal|weiß nicht|irgendwann|some ?time)\b/i.test(low);
  if (/^(?:never ?mind|forget it|stop|cancel|abbrechen|egal vergiss es|vergiss es|nothing|lass es)\W*$/i.test(low) && !(want === "there" && /nothing/.test(low))) return {stop: true};
  if (want === "title" && !b.title && (b.d || b.t)) return {title: null, date: b.d ? b.d.date : null, start: b.t ? b.t.start : null, minutes: b.len ?? (b.t ? b.t.minutes || null : null), there: b.there, mode: b.mode};
  if (want === "title") return low.length > 1 && !/^(?:yes|no|ja|nein|ok|okay)$/.test(low) ? {title: b.title || cap(text), date: b.d ? b.d.date : null, start: b.t ? b.t.start : null, minutes: b.len ?? (b.t ? b.t.minutes || null : null), there: b.there ?? (b.online ? 0 : null), mode: b.mode, job: !b.mine} : null;
  if (want === "date") return b.d ? {date: b.d.date, start: b.t ? b.t.start : null, minutes: b.len ?? null, there: b.there} : any ? {any: true} : bare && +bare[1] >= 1 && +bare[1] <= 31 ? answer("date", "on the " + bare[1] + ".", C) : null;
  if (want === "start") return b.t ? {start: b.t.start, minutes: b.t.minutes || b.len || null, there: b.there, date: b.d ? b.d.date : null} : any ? {any: true} : /^(?:in the |am )?(?:morning|vormittag)/.test(low) ? {start: 540} : /^(?:in the |am )?(?:afternoon|nachmittag)/.test(low) ? {start: 840} : /^(?:in the |am )?(?:evening|abend)/.test(low) ? {start: 1080} : null;
  if (want === "minutes") return b.t && b.t.minutes ? {minutes: b.t.minutes} : b.t && ENDS.test(low) ? {end: b.t.start} : b.len !== null ? {minutes: b.len, there: b.there} : bare ? {minutes: +bare[1] <= 8 ? +bare[1] * 60 : +bare[1]} : any ? {any: true} : null;
  if (want === "there") return b.there !== null ? {there: b.there} : b.len !== null ? {there: b.len} : bare ? {there: +bare[1]} : /^(?:no|none|nothing|zero|nein|keine?r?|nichts|0)\b|online|\bhere\b|at home|zu ?hause|phone|telefon|already there|no way/i.test(low) ? {there: 0} : any ? {any: true} : null;
  if (want === "loc") return /way|unterwegs|bus|train|bahn|zug|car|auto/.test(low) ? {loc: "out"} : /home|zu ?hause|daheim/.test(low) ? {loc: "home"} : /work|office|büro|arbeit|library|uni/.test(low) ? {loc: "base"} : null;
  return null;
}
function read(text, C) {
  text = text.trim().replace(/[ \t]+/g, " ");
  { const hi = text.replace(GREET, ""); if (hi.split(/\s+/).filter(Boolean).length > 1 || /\d/.test(hi)) text = hi; }
  text = text.split("\n").map(l => spoken(tidy(l, C))).join("\n");
  const all = one(text.replace(/\s*\n+\s*/g, ", "), C), parts = split(text);
  if (parts.length < 2) return [all];
  const out = [], said = [];
  let date = null;
  for (const p of parts) {
    let r = one(p, {...C, date});
    const own = findTime(taker(p)), l = out.length - 1;
    // "It takes an hour." and "30 minutes to get there." belong to the appointment before
    if (l >= 0 && !own && (!r.sure || (r.actions && r.actions[0].do === "work")) && out[l].actions && out[l].actions[0].do === "appt" && new RegExp(LEN, "i").test(p)) { const j = one(said[l] + ", " + p.replace(/^(?:it|that|das|es)\s+/i, ""), {...C, date: out[l].before}); if (j.sure) { out[l] = {...j, before: out[l].before}; said[l] += ", " + p; continue; } }
    if (l >= 0 && own && out[l].make) { const j = one(said[l] + ", " + p, {...C, date: out[l].before}); if (j.sure) { out[l] = {...j, before: out[l].before}; said[l] += ", " + p; continue; } }
    { const x = r.actions && r.actions[0], y = l >= 0 && out[l].actions && out[l].actions[0]; if (x && x.do === "appt" && r.named === false && y && y.do === "appt") { x.title = y.title; x.job = y.job; if (x.guessed) { x.minutes = y.minutes; if (!y.guessed) delete x.guessed; } if (x.there === null) x.there = y.there; r.named = true; } }
    { const x = r.actions && r.actions[0], y = l >= 0 && out[l].actions && out[l].actions[0]; if (x && y && x.do === "always" && x.commutePublic && y.do === "ride" && out[l].anyday && /before|earlier|otherwise|vorher|davor|sonst/i.test(p)) { out[l] = {actions: [{do: "always", pickup: y.at, commutePublic: x.commutePublic}], sure: true}; continue; }   // "I get picked up at six. Before that it's 50 minutes by train"
      if (x && y && x.do === "always" && y.do === "always") { Object.assign(y, x); if (y.wait === "all" && y.commutePublic) delete y.wait; continue; } }   // "I always get picked up at six. Before that it takes 50 minutes by train" is only the rule
    r.before = date; out.push(r); said.push(p);
    const a = r.actions && r.actions[0];
    if (a && a.date) date = a.date; else if (r.make && r.make.date) date = r.make.date;
  }
  const good = l => l.filter(x => x.sure).length;
  // several clear things beat one unclear one. One clear sentence with a full stop in it stays whole
  return out.length > 1 && good(out) > good([all]) || out.length === 1 && out[0].sure || !all.sure && good(out) ? out : [all];
}

const Tell = {parse, read, answer, bits, upcoming, newTime, split, tidy, spoken};
if (typeof module !== "undefined" && module.exports) module.exports = Tell; else root.Tell = Tell;
})(typeof self !== "undefined" ? self : globalThis);
