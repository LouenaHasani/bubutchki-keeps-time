/* Understanding sentences, in English or German. Everything happens on the phone, nothing is sent anywhere.
   parse()   one sentence that says one thing: an appointment, hours, a place, being late, a task
   read()    what somebody typed or said: one or several things, also taking out and moving appointments. Gives back a list of
               {actions, sure}      changes to make
               {cancel: [...]}      take out one of these appointments
               {move: [...], to}    one of these to another day or time
               {next: [...]}        a question about what comes up
               {when: date, text}   an appointment without a time
               {what: text}         he doesn't know
   A change ("action"): {do: "appt" | "place" | "mode" | "work" | "light" | "late" | "log" | "task" | "reading", ...} */
(function (root) {
"use strict";
const P = root.Plan || require("./plan.js");
const DAYS = [["sunday", "sun", "sonntag", "so"], ["monday", "mon", "montag", "mo"], ["tuesday", "tue", "tues", "dienstag", "di"], ["wednesday", "wed", "mittwoch", "mi"], ["thursday", "thu", "thur", "thurs", "donnerstag", "do"], ["friday", "fri", "freitag", "fr"], ["saturday", "sat", "samstag", "sa"]];
const MONTHS = [["january", "januar", "jan"], ["february", "februar", "feb"], ["march", "märz", "maerz", "mar"], ["april", "apr"], ["may", "mai"], ["june", "juni", "jun"], ["july", "juli", "jul"], ["august", "aug"], ["september", "sept", "sep"], ["october", "oktober", "oct", "okt"], ["november", "nov"], ["december", "dezember", "dec", "dez"]];
const NUM = {a: 1, an: 1, one: 1, ein: 1, eine: 1, einer: 1, einen: 1, two: 2, zwei: 2, three: 3, drei: 3, four: 4, vier: 4, five: 5, "fünf": 5, six: 6, sechs: 6, seven: 7, sieben: 7, eight: 8, acht: 8, nine: 9, neun: 9, ten: 10, zehn: 10, eleven: 11, elf: 11, twelve: 12, "zwölf": 12};
const W = "[^a-zäöüß0-9]";                                             // the edge of a word, also for umlauts
const word = list => "(?<=^|" + W + ")(?:" + list + ")(?=$|" + W + ")";
const n = s => s in NUM ? NUM[s] : parseFloat(String(s).replace(",", "."));

/* takes a piece out of the text and remembers what it was */
function taker(text) {
  let rest = " " + text + " ";
  return {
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

function findDate(T, today, nowMin) {
  const inDays = (k, by) => P.add(k, by), td = P.dow(today);
  let v;
  if (T.take(new RegExp(word("day before yesterday|vorgestern"), "i"))) return {date: inDays(today, -2), sure: true};
  if (T.take(new RegExp(word("yesterday|gestern(?: abend)?|last night"), "i"))) return {date: inDays(today, -1), sure: true};
  if (T.take(new RegExp(word("day after tomorrow|übermorgen"), "i"))) return {date: inDays(today, 2), sure: true};
  if (T.take(new RegExp(word("heute (?:morgen|früh)|this morning|today|heute abend|heute nachmittag|heute|tonight|this afternoon|this evening"), "i"))) return {date: today, sure: true};
  if (T.take(new RegExp(word("tomorrow|morgen(?: früh| nachmittag| abend| vormittag)?"), "i"))) return {date: inDays(today, 1), sure: true};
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
  v = T.take(new RegExp("(?<=^|" + W + ")in (\\d{1,2}|" + Object.keys(NUM).join("|") + ") (days?|tagen?|weeks?|wochen?)(?=$|" + W + ")", "i"), m => inDays(today, n(m[1].toLowerCase()) * (/^(w)/i.test(m[2]) ? 7 : 1)));
  if (v) return {date: v, sure: true};
  v = T.take(new RegExp("(?<=^|" + W + ")(?:(?:on|am|den|this|diesen?|every|jeden|next|nächste[nr]?|kommende[nr]?|coming)\\s+)*(" + days + ")s?(?=$|" + W + ")", "i"), m => {
    const d = DAYS.findIndex(l => l.includes(m[1].toLowerCase()));
    let by = (d - td + 7) % 7;
    const next = /next|nächste/i.test(m[0]);
    if (by === 0 && next) by = 7;
    else if (next && (d + 6) % 7 > (td + 6) % 7) by += 7;              // "next Thursday" said on a Monday: the week after
    return {date: inDays(today, by), today: by === 0, weekly: /every|jeden/i.test(m[0]), weekday: next ? null : d};
  });
  return v ? {date: v.date, sure: true, today: v.today, weekly: v.weekly, weekday: v.weekday} : null;
}

/* "at 3" is the afternoon: nobody has appointments before six in the morning */
function findTime(T) {
  const early = /\d\s*a\.?m\b|morgens|nachts/i.test(T.rest), v = clockTime(T);
  return v && v.start < 360 && !early ? {...v, start: v.start + 720} : v;
}
function clockTime(T) {
  const h12 = (h, ap) => ap && /p/i.test(ap) && h < 12 ? h + 12 : ap && /a/i.test(ap) && h === 12 ? 0 : h;
  const ok = m => m >= 0 && m < 1440 ? m : null;
  let v = T.take(new RegExp("(?<=^|" + W + ")(?:from |von |at |um |zwischen |between )?(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm|uhr|h)?\\s*(?:-|–|—|to|bis|until|till|and|und)\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm|uhr|h)?(?=$|" + W + ")", "i"), m => {
    if (!m[2] && !m[5] && !m[3] && !m[6] && !/from |von |at |um /i.test(m[0])) return null;
    const a = h12(+m[1], /m$/i.test(m[3] || "") ? m[3] : /m$/i.test(m[6] || "") && +m[1] <= +m[4] ? m[6] : "") * 60 + +(m[2] || 0), b = h12(+m[4], /m$/i.test(m[6] || "") ? m[6] : "") * 60 + +(m[5] || 0);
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
const HOME = /laundry|washing|dishes|clean|vacuum|hoover|grocer|shopping|tidy|ironing|trash|rubbish|einkauf|wäsche|putzen|aufräum|staubsaug|müll|spülmaschine|bügeln|geschirr/i;
const TASK = /^(?:please\s+|bitte\s+)?(?:remind me(?: to| about| of)?|remember(?: to)?|don['’]?t (?:let me )?forget(?: to)?|to-?do:?|(?:new )?task:?|i (?:still |also )?(?:have|need) to|i (?:still |also )?(?:must|should)|ich muss(?: noch| auch)?|ich sollte?(?: noch| auch)?|erinnere? mich(?: bitte)?(?: daran)?(?:,? dass ich)?(?: an)?|nicht vergessen:?|(?:neue )?aufgabe:?)\s+(.+)$/i;
const SOURCE = /^(?:please |bitte )?(?:add |new |neue[rs]? |another |noch )*(?:an? |eine? )?(?:new |neue[rs]? )?(?:source|literature|text|article|book|reading|quelle|literatur|artikel|buch|aufsatz)(?: (?:for|to|für) [^:]{1,60})?\s*:\s*(.+)$/i;
const cap = t => t ? t.charAt(0).toUpperCase() + t.slice(1) : t;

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

  /* being late */
  let m = new RegExp("(?:" + word("late|spät|verspätet|später|behind|verspätung") + ")", "i").test(low) && new RegExp(LEN, "i").exec(low);
  if (m && low.split(/\s+/).length <= 9 && !/appointment|termin|meeting/.test(low)) return say({do: "late", minutes: length(m, 1)});

  /* hours she worked */
  if (new RegExp(word("logged|log|worked|gearbeitet|geschafft|geschrieben|wrote|did|gelesen|read|spent"), "i").test(low) || (paper && !/appointment|termin|meeting/.test(low))) {
    const len = new RegExp(LEN, "i").exec(low);
    const job = !paper && (new RegExp(word("work|job|office|büro|arbeit|worked at work|for work"), "i").test(low.replace(/i worked|worked on|habe ich gearbeitet|gearbeitet/g, "")) || (/^(?:today |yesterday |heute |gestern )?(?:i worked|ich habe|ich hab)\b/.test(low) && /worked|gearbeitet/.test(low) && !/ (?:on|an|am) (?!(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:mon|diens|donners|frei|sams|sonn)tag|mittwoch)/.test(low)));
    if (len && (paper || job)) {
      const d = findDate(T, C.today, C.now);
      return say({do: "log", what: paper ? paper.id : "job", minutes: length(len, 1), date: d ? (d.date > C.today ? P.add(d.date, -7) : d.date) : C.today});
    }
  }

  /* how much she wants to work on a day */
  if (/\bwork\b|\barbeite?n?\b/i.test(low) && !/worked|gearbeitet|from home|appointment|termin|meeting|home ?office/i.test(low) && !findTime(taker(text))) {
    const len = new RegExp(LEN, "i").exec(low), d = findDate(taker(text), C.today, C.now), date = d ? d.date : C.date || C.today;
    if (len && date >= C.today && !paper) return say({do: "work", date, minutes: length(len, 1)});
  }

  const asks = low.includes("?") || new RegExp("(?<=^|" + W + ")(?:cancel|absag|abgesagt|move|versch|verleg|delete|lösch|remove|change|ändere|kein|(?:instead|statt|not|nicht|no|when|wann|was|what)(?=$|" + W + "))", "i").test(low);

  /* where she is */
  if (!asks && !/appointment|termin|meeting|treffen|call|\d{1,2}[:.]\d{2}|\d uhr/i.test(low)) {
    const d = findDate(taker(text), C.today, C.now), date = d ? d.date : C.date || C.today;
    if (/day off|\boff$|\bi['’]?m off\b|\bi am off\b|frei(?:er tag)?$|\bfrei\b.*tag|krank|\bsick\b|\bill\b|urlaub|holiday|vacation/i.test(low)) return say({do: "place", date, place: "off"});
    if (/public transport|öffi|u-?bahn|s-?bahn|bus|tram|train|zug|bahn/i.test(low)) return say({do: "mode", date, mode: "public"});
    if (/by car|in the car|mit dem auto|im auto/i.test(low)) return say({do: "mode", date, mode: "car"});
    if (/at home|from home|home ?office|zu hause|zuhause|daheim|staying home/i.test(low)) return say({do: "place", date, place: "home"});
    if (/office|at work|im büro|ins büro|go(?:ing)? to work|in die arbeit|bei der arbeit/i.test(low)) return say({do: "place", date, place: "office"});
    const lib = /\b(library|bibliothek|bib|uni|university|campus|café|cafe)\b/i.exec(low);
    if (lib && low.split(/\s+/).length <= 9) return say({do: "place", date, place: "else", placeName: /bib|library/i.test(lib[1]) ? "Library" : cap(lib[1])});
    if (/lighter|too much|leichter|zu viel/i.test(low)) return say({do: "light", date});
  }

  /* an appointment. First the way there, then how long it is, then day and time */
  const way = "(?:to get there|travel(?: time)?|on the way|way there|each way|one way|to travel|drive|by (?:car|bus|train)|fahrt(?:zeit)?|fahren|anfahrt|hinfahrt|hinweg|weg|unterwegs|bis dahin|hin(?=$|[^a-zäöüß])|(?:to|zum|zur) (?:fahren|drive))";
  const there = T.take(new RegExp("(?:,|with|mit|and|und|plus|it takes(?: me)?|takes(?: me)?|ich brauche|i need|dauert)?\\s*" + LEN + "\\s*(?:of\\s+|for\\s+|for the\\s+)?" + way, "i"), x => length(x, 1))
    ?? T.take(new RegExp("(?:,|with|mit|and|und|plus)?\\s*(?:the\\s+|die\\s+|der\\s+)?" + way + "(?:\\s+(?:is|takes|of|time|there|ist|dauert|von|hin))*:?\\s*(?:about\\s+|ca\\.?\\s+|etwa\\s+)?" + LEN, "i"), x => length(x, 1));
  const mode = /by car|mit dem auto|drive|fährt mich/i.test(low) ? "car" : /by (?:bus|train|tram|subway)|public transport|u-?bahn|s-?bahn|mit (?:dem bus|der bahn|öffis)/i.test(low) ? "public" : null;
  T.take(/by car|mit dem auto|by (?:bus|train|tram|subway)|by public transport|mit (?:dem bus|der bahn|der u-?bahn|der s-?bahn|den öffis)/i);
  const len = T.take(new RegExp("(?:,|for|für|about|ca\\.?|etwa|it takes|takes|dauert|lasts|lasting|and|und)?\\s*(?:about\\s+|ca\\.?\\s+|etwa\\s+)?(?<=^|" + W + ")" + LEN + "(?=$|" + W + ")", "i"), x => length(x, 1));
  const d = findDate(T, C.today, C.now), t = findTime(T);
  if (!t && !d) return {actions: [], sure: false, rest: text};
  const weekly = d && d.weekly || /every week|weekly|jede woche|wöchentlich/i.test(low);
  T.take(/every week|weekly|jede woche|wöchentlich/i);
  const online = /online|zoom|teams|phone call|telefon|videocall|video call/i.test(low);
  const mine = /private|privat|doctor|arzt|zahnarzt|dentist|therap|friseur|hairdresser|birthday|geburtstag/i.test(low) || (C.names || []).filter(Boolean).some(x => new RegExp("(?:with|mit|and|und) " + word(String(x).toLowerCase().replace(/[^a-zäöüß ]/g, "")), "i").test(low));
  let title = T.rest
    .replace(/\b(?:(?:can|could|would|will) you|kannst du|könntest du)\b(?: please| bitte)?/i, " ").replace(/\b(?:another one|noch einer|noch einen|noch eine)\b/i, " ")
    .replace(/(?:please |bitte )?\b(?:add|put|note|schreib|trag)\b(?: bitte| please)?(?: mir)?(?: in\b| ein\b| down\b| auf\b)?(?: that\b| dass\b)?/i, " ")
    .replace(/\b(?:i (?:have|need|must) to (?:be|go)|i have|i['’]ve got|i got|i['’]ll have|there is|there['’]s|ich muss|ich habe|ich hab|habe ich|hab ich)\b/gi, " ")
    .replace(/\b(?:an? |the |einen? |ein |another |noch einen? )?(?:new |neuen? )?(?:appointment|termin)s?\b/gi, " ")
    .replace(/(?:\s|^)(?:at|on|am|um|for|from|von|den|the|and|und|ab|to|bis)(?=\s*(?:$|[,.;]))/gi, " ")
    .replace(/\s*[,;:]+\s*/g, " ").replace(/(?<!(?:^|\s)(?:[A-ZÄÖÜ]|Dr|Prof|Nr|Fr|Hr)|str)\.(?=\s|$)/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(?:on|at|am|um|for|and|und|that|,)\s+/i, "").replace(/^(?:an?|the|eine?n?|die|der|das)\s+(?=\S)/i, "").replace(/\s+(?:on|at|am|um|for|from|and|und|the|den)$/i, "").trim();
  if (/^(?:with|mit|bei|at|in|im|beim)\b/i.test(title)) title = (/\b(?:mit|bei|im|beim)\b/i.test(title) ? "Termin " : "Appointment ") + title;
  title = title ? title.charAt(0).toUpperCase() + title.slice(1) : /termin/i.test(low) ? "Termin" : "Appointment";
  let date = d ? d.date : null;
  if (!date && t) date = C.date || (t.start > C.now ? C.today : P.add(C.today, 1));
  if (d && d.today && t && t.start < C.now) date = P.add(date, 7);
  const a = {do: "appt", title, date, start: t ? P.hm(t.start) : null, minutes: len ?? (t && t.minutes) ?? 60, there: there ?? (online ? 0 : null), job: !mine, weekly: !!weekly};
  if (len === null && !(t && t.minutes)) a.guessed = true;                 // nobody said how long it takes
  if (mode) a.mode = mode;
  const words = title.split(" ").length;
  return {actions: [a], sure: !!t && !!d && !asks && words <= 8 && !/\d/.test(title.replace(/\d+$/, "")), rest: T.rest.trim()};
}

/* ── more than one thing, and appointments that change ── */
const ABBR = /\b(prof|str|dr|hr|fr|nr|ca|bzw|usw|etc|min|std|vs|st|jan|feb|mär|mar|apr|jun|jul|aug|sep|sept|okt|oct|nov|dez|dec|mo|di|mi|do|sa|so)\./gi;
const CANCEL = new RegExp(word("cancel|cancell?ed|call off|called off|falls through|fell through|drop|delete|remove|take out|takes? place not|not happening|isn['’]t happening|absagen|abgesagt|sag|fällt|entfällt|ausgefallen|streich|streiche|streichen|lösch|lösche|löschen|findet nicht statt"), "i");
const MOVE = new RegExp(word("move|moved|moves|moving|postpone|postponed|reschedule|rescheduled|push|pushed|shift|shifted|verschieb|verschiebe|verschieben|verschoben|verleg|verlege|verlegen|verlegt|is now|are now|ist jetzt|jetzt um|jetzt am|instead|stattdessen|statt|change|changed|changes|ändere|geändert"), "i");
const NEXT = /what['’]?s (?:next|coming|on\b)|what (?:is|comes) next|next (?:appointment|meeting)|(?:do i have|have i got) (?:any|an)|when (?:is|are|do i|have i)|was (?:kommt|steht)|(?:nächster|nächsten|nächste) (?:termin|treffen)|wann (?:ist|habe|muss|bin)|hab(?:e)? ich .*termin/i;
const DULL = new Set(("the and with for from that this today tomorrow appointment appointments meeting cancel cancelled canceled called off take out delete remove drop please can you could move moved moves moving postpone postponed reschedule rescheduled push pushed shift shifted back instead now change changed changes "
  + "der die das den dem des ein eine einen einer mit und für von vom zum zur beim termin termine treffen heute morgen bitte kannst absagen abgesagt sag fällt aus entfällt ausgefallen verschieb verschiebe verschieben verschoben verleg verlege verlegen verlegt streich streiche streichen lösch lösche löschen jetzt statt stattdessen ändere geändert ist wird auf ich habe hab mein meine meinen my is are was not nicht happening one falls fell through").split(" "));

function split(text) {
  const hide = text.replace(ABBR, "$1\u0001");
  return hide.split(/\n+|\s*;\s*|,?\s+(?:and then|and also|und dann|und außerdem)\s+|(?<=[a-zäöüß]{2}|\)|\d:\d{2})[.!?]+\s+(?=\S)/i).map(x => x.replace(/\u0001/g, ".").replace(/^\s*(?:[-*•]|\d+[.)])\s+(?=\D)/, "").replace(/^(?:then|also|dann|außerdem|and|und)\s+/i, "").trim()).filter(Boolean);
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
/* which appointment she means. exact: day, time or name fit to one */
function which(text, C) {
  const T = taker(text), d = findDate(T, C.today, C.now), t = findTime(T);
  const words = (T.rest.toLowerCase().match(/[a-zäöüß]{3,}/g) || []).filter(w => !DULL.has(w));
  let l = upcoming(C);
  if (!d) { const seen = new Set(); l = l.filter(x => !seen.has(x.a.id) && seen.add(x.a.id)); }             // of a weekly one the next date
  const said = l.filter(x => (!d || x.date === d.date) && (!t || P.toMin(x.a.start) === t.start));
  const score = x => { const h = (x.a.title + " " + (x.a.place || "")).toLowerCase(); return words.filter(w => h.includes(w)).length; };
  const top = Math.max(0, ...said.map(score)), named = top ? said.filter(x => score(x) === top) : [];
  if (named.length) return {list: named.slice(0, 5), exact: named.length === 1, day: !!d};
  if ((d || t) && said.length) return {list: said.slice(0, 5), exact: said.length === 1 && !words.length, day: !!d};
  const any = l.filter(score);
  return {list: (any.length ? any : l).slice(0, 5), exact: false, day: false};
}
const at = s => s.replace(/^(\d{1,2})(?=$|\s*(?:$|,|for|für|on|am))/, "at $1");
function target(text, C) { const T = taker(at(text.trim())), d = findDate(T, C.today, C.now), t = findTime(T); return d || t ? {date: d ? d.date : null, weekday: d && d.weekday !== undefined ? d.weekday : null, start: t ? t.start : null, minutes: t && t.minutes || null} : null; }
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
  const w = which(text, C);
  return {move: w.list, exact: false, to: null};
}
/* the day and time an appointment goes to. "to Friday" is the Friday of its own week */
function newTime(x, to, today) {
  let date = to.date || x.date;
  if (to.weekday !== null && to.weekday !== undefined) { date = P.add(P.monday(x.date), (to.weekday + 6) % 7); if (date < today) date = P.add(date, 7); }
  return {date, start: P.hm(to.start ?? P.toMin(x.a.start)), minutes: to.minutes || P.num(x.a.minutes, 60)};
}

/* words that need a person, or a lighter day, and not a planner */
const CRISIS = /kill myself|suicid|end my life|want to die|(?:don['’]?t|do not) want to (?:live|be here)|hurt myself|harm myself|self.?harm|umbringen|suizid|selbstmord|nicht mehr leben|will sterben|sterben will|mir (?:et)?was antun|mich (?:selbst )?verletzen/i;
const HARD = /overwhelm|panic|panik|anxious|anxiety|angst|(?:can['’]?t|cannot) (?:do this|do it|anymore|any more|cope|breathe|think)|too much for me|kann nicht mehr|schaffe? (?:das|es) nicht|überforder|zu viel für mich|freaking out|exhausted|erschöpft/i;
const HELLO = [[/^(?:thanks|thank you|thx|danke|merci)\b/i, "Any time."], [/^(?:hi|hello|hey|hallo|servus|moin|good morning|guten morgen)\b[^\d]{0,20}$/i, "Hello. What should I know?"], [/^(?:good night|gute nacht)\b/i, "Good night. I keep watch."], [/^(?:ok|okay|good|great|fine|gut|super|perfect|perfekt|yes|ja|no|nein)[.!]*$/i, "Good."]];

function one(text, C) {
  const low = text.toLowerCase();
  if (CRISIS.test(low)) return {crisis: true, sure: true};
  const hello = HELLO.find(([re]) => re.test(text.trim()));
  if (hello && !findTime(taker(text))) return {hello: hello[1], sure: true};
  if (HARD.test(low) && !findTime(taker(text)) && !/appointment|termin|meeting/.test(low)) return {hard: true, sure: true};
  if (NEXT.test(low) && !CANCEL.test(low) && !MOVE.test(low)) {
    const w = which(text, C), d = findDate(taker(text), C.today, C.now);
    return {next: d ? upcoming(C).filter(x => x.date === d.date) : w.exact ? w.list : upcoming(C).slice(0, 3), on: d ? d.date : null, sure: true};
  }
  if (CANCEL.test(low) && !TASK.test(text)) { const w = which(text, C); return {cancel: w.list, exact: w.exact, day: w.day, sure: true}; }
  if (MOVE.test(low) && !TASK.test(text) && (C.appts || []).length) return {...moving(text, C), sure: true};
  const r = parse(text, C), a = r.actions[0];
  if (r.sure) return r;
  if (a && a.do === "appt" && a.start && !/\?$/.test(text)) return {...r, sure: true, loose: true};                      // a time and no day: today or tomorrow
  if (a && a.do === "appt" && a.date && !a.start && !/\?$|\bno\b|\bnot\b|\bkein|\bnicht\b/i.test(text) && text.split(/\s+/).length <= 14) return {when: a.date, text, title: a.title, sure: false};
  return {what: text, guess: a && a.do === "appt" ? a : null, sure: false};
}
function read(text, C) {
  text = text.trim().replace(/[ \t]+/g, " ");
  const all = one(text.replace(/\s*\n+\s*/g, ", "), C), parts = split(text);
  if (parts.length < 2) return [all];
  const out = [], said = [];
  let date = null;
  for (const p of parts) {
    let r = one(p, {...C, date});
    const own = findTime(taker(p)), l = out.length - 1;
    // "It takes an hour." and "30 minutes to get there." belong to the appointment before
    if (l >= 0 && !own && (!r.sure || (r.actions && r.actions[0].do === "work")) && out[l].actions && out[l].actions[0].do === "appt" && new RegExp(LEN, "i").test(p)) { const j = one(said[l] + ", " + p.replace(/^(?:it|that|das|es)\s+/i, ""), {...C, date: out[l].before}); if (j.sure) { out[l] = {...j, before: out[l].before}; said[l] += ", " + p; continue; } }
    if (l >= 0 && own && out[l].when) { const j = one(said[l] + ", " + p, {...C, date: out[l].before}); if (j.sure) { out[l] = {...j, before: out[l].before}; said[l] += ", " + p; continue; } }
    r.before = date; out.push(r); said.push(p);
    const a = r.actions && r.actions[0];
    if (a && a.date) date = a.date; else if (r.when) date = r.when;
  }
  const good = l => l.filter(x => x.sure).length;
  // several clear things beat one unclear one. One clear sentence with a full stop in it stays whole
  return out.length > 1 && good(out) > good([all]) || out.length === 1 && out[0].sure || !all.sure && good(out) ? out : [all];
}

const Tell = {parse, read, upcoming, newTime, split};
if (typeof module !== "undefined" && module.exports) module.exports = Tell; else root.Tell = Tell;
})(typeof self !== "undefined" ? self : globalThis);
