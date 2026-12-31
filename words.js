/* What Bubutchki says for each block: a title, a line below it and small steps.
   Calm and short, no exclamation marks, no dashes.
   C is the context app.js puts together: {S, date, paper(id), step(id), reading, tasks, dinner, cook, appt(id), office, placeName} */
(function (root) {
"use strict";
const hm = root.Plan ? root.Plan.hm : require("./plan.js").hm, span = root.Plan ? root.Plan.span : require("./plan.js").span;

/* the small steps of the morning and the evening. prop: what he wears or holds in the picture */
const STEP = {
  up: {t: "Get up", d: "Feet on the floor and a glass of water. More isn't needed yet.", prop: "none"},
  bath: {t: "Shower or bath", d: "You have the whole half hour, and you can sit in the tub for all of it.", prop: "bath"},
  teeth: {t: "Brush your teeth", d: "Bubutchki brushes too.", prop: "teeth"},
  dress: {t: "Get dressed", d: "Take what you put out last night. No deciding.", prop: "none"},
  bag: {t: "Coffee and bag", d: "Fill the flask. Laptop, charger, headphones, keys, snack, water.", prop: "mug"},
  shoes: {t: "Shoes, coat, keys", d: "", prop: "travel"},
  coffee: {t: "Make coffee for the day", d: "And put a snack where you will see it.", prop: "mug"},
  look: {t: "Look at the day together", d: "Sit down with your coffee and scroll through today once. That is all the planning you need to do.", prop: "mug"},
  slow: {t: "Slow morning", d: "Bath, coffee, sofa. In this order or any other.", prop: "mug"},
  ready: {t: "Get ready to leave", d: "Put away what you are doing. Shoes, coat, keys, bag.", prop: "travel"},
  tomorrow: {t: "Get tomorrow ready", d: "Bag packed, clothes out, coffee things ready. Then the morning has nothing left to ask you.", prop: "mug"},
  teeth2: {t: "Brush your teeth", d: "And wash your face. The day is nearly over.", prop: "teeth"},
  bed: {t: "Into bed", d: "Lights low and something to listen to. The papers stay outside.", prop: "sleep", face: "sleep"}
};

/* twenty minutes at a time: what to do in round 1, 2 and 3 */
const ROUND = {
  write: ["Open the document and read your last paragraph. Then write one sentence, even a bad one.", "Keep going. Write (check) where a source is missing and move on.", "Finish the thought you are in. Then write down the first sentence for next time."],
  read: ["Read with one question: what does this do for my paper?", "Write down the two or three sentences you will use, with page numbers.", "One line for this text: what it claims and where it goes in the paper."],
  revise: ["Read the section out loud, or let the computer read it to you. Only mark where it stumbles.", "Fix the marked places, one after the other. Nothing else.", "Take out one sentence that isn't needed. Does the last one lead to the next section?"],
  sources: ["Start at the top of the list. One source after the other.", "Year, pages, link. What is missing gets a (check).", "Write down where you stopped."],
  plan: ["Write it down the way it comes. It doesn't have to be nice.", "Put it in order, or send it.", "Write down what is still open. Then it is out of your head."],
  proof: ["Read out loud, or let the computer read it to you. Only mistakes and missing words.", "Keep going. New ideas are not invited any more.", "Write down the page where you stopped."],
  handin: ["One last look at both files: names, dates, page numbers.", "Make the PDFs and open each of them once.", "Send or upload them and save the confirmation. Then it is over."]
};

const PAUSE = {
  work: ["Break", "Stand up, water, window."],
  snack: ["Snack break", "Eat something and look at something far away."],
  set: ["Break", "Stand up, stretch, look out of the window. The next round can wait."],
  long: ["Long break", "Eat your snack, get some air, lie down for a bit. Nothing is running away."],
  dinner: ["After dinner", "Clear the table, tea, sofa."],
  short: ["A few minutes for you", "Too short for anything big. That is the point."],
  early: ["You are early", "Find the door, sit down, breathe."],
  breathe: ["Breathe", "In, out. Then we go on."],
  before: ["Nearly time to go", "Everything is packed. Sit down for a moment."],
  pickup: ["Until you get picked up", "Pack your bag. The rest of the time is yours."],
  nothing: ["Ten minutes of nothing", "Put everything down. Breathe out longer than you breathe in. The day waits for you."]
};

/* a task in small pieces, by the kind of task it is. m: minutes */
const PIECES = [
  [/\b(call|phone|ring|anruf|anrufen|telefon)/i, [["Write down the one thing you want to know", 2], ["Find the number and type it in", 1], ["Call. If nobody answers, write down when you try again", 10], ["Write down what was said", 3]]],
  [/\b(e-?mails?|mails?|answer|reply|write to|write back|antwort|schreiben an|zurückschreiben)/i, [["Open the message and read it once", 2], ["Write one sentence that says what you want", 5], ["Add the start, the end and what is missing", 5], ["Read it once, then send it", 3]]],
  [/\b(report|application|proposal|statement|minutes|protocol|form|bericht|antrag|protokoll|konzept|stellungnahme|formular|doku)/i, [["Open the file and look at it", 2], ["Write down the headings", 8], ["Fill in the part that is easiest", 15], ["Fill in the rest. Write (check) where something is missing", 25], ["Look up what has a (check)", 10], ["Read it once and send it", 10]]],
  [/\b(prepare|plan|organi[sz]e|workshop|meeting|training|vorbereit|planen|organisier|veranstaltung)/i, [["Write down what should be different afterwards", 2], ["Write down who has to be there and who has to know", 5], ["Make a list of what is needed", 10], ["Do the one thing that takes longest", 20], ["Send everybody the day, the time and the place", 10]]],
  [/\b(sort|file|scan|clean|tidy|archive|sortier|ablage|aufräum|abheften|einscannen)/i, [["Put everything on one pile", 2], ["Take the top ten things. Keep, pass on or throw away", 10], ["Ten more", 10], ["Put away what you keep", 5]]],
  [/\b(book|order|buy|register|buchen|bestell|kaufen|anmeld)/i, [["Open the page", 2], ["Check the date, the number and the price", 5], ["Order it", 5], ["Save the confirmation", 2]]]
];
const pieces = t => ((PIECES.find(([re]) => re.test(String(t))) || [0, [["Get out what you need for it", 2], ["Do the first tiny bit", 10], ["Do the next bit", 15], ["Finish it and put it away", 10]]])[1]).map(([x, m]) => ({t: x, m}));

const placeWord = (w, C) => w === "home" ? "At home" : w === "office" ? "At work" : w === "else" ? "At " + (C.placeName || "the other place") : w === "way" ? "On the way" : "Out and about";

function travel(b, C) {
  if (b.appt && b.way === "there") return "On the way to " + b.to;
  if (b.pickup) return "You get picked up";
  if (b.to === "base") return C.place === "else" ? "On the way to " + (C.placeName || "the other place") : b.way === "back" ? "Back to work" : "On the way to work";
  return "On the way home";
}

function title(b, C) {
  switch (b.kind) {
    case "care": case "wind": return (STEP[b.step] || {t: "A moment for you"}).t;
    case "travel": return travel(b, C);
    case "job": return b.where === "home" ? "Work, from home" : "Work";
    case "pause": return (PAUSE[b.why] || PAUSE.short)[0];
    case "appt": return b.title;
    case "notes": return "Write down what matters";
    case "land": return "Arrive at home";
    case "paper": return b.phase === "handin" ? "Hand in both papers" : (b.phase === "proof" ? "Proofread: " : "") + ((C.paper(b.paper) || {}).name || "Paper");
    case "language": return "Language learning";
    case "dinner": return "Dinner";
    case "home": return b.title || "Around the house";
    case "free": return b.why === "pickup" ? PAUSE.pickup[0] : b.part === "restday" ? "Rest day" : b.skipped ? "Skipped, and that is fine" : b.part === "evening" ? "Free evening" : "Free time";
    case "sleep": return "Sleep";
  }
  return "";
}

function line(b, C) {
  switch (b.kind) {
    case "care": case "wind":
      if (b.step === "shoes") return "Out of the door by " + hm(b.end) + ".";
      if (b.step === "ready") return STEP.ready.d + " You leave at " + hm(b.end) + ".";
      return (STEP[b.step] || {}).d || "";
    case "travel": return b.mode === "public" ? "By public transport. " + (C.reading ? "Something to read if you feel like it: " + C.reading.author + " (" + C.reading.year + ")." : "Nothing is on your reading list.") : "In the car. No reading, just music, a podcast or nothing.";
    case "job": return C.tasks && C.tasks.length ? "First: " + C.tasks[0].title + "." : "Pick one thing. Bubutchki helps you make it small.";
    case "pause":
      if (b.why === "pickup") return "You get picked up at " + hm(b.end) + ". " + PAUSE.pickup[1];
      if (b.why === "long" && b.where !== "home") return "Eat something proper and get some air. Nothing is running away.";
      return (PAUSE[b.why] || PAUSE.short)[1];
    case "appt": return b.place || "";
    case "notes": return "Three lines are enough: what was agreed, who does what, until when.";
    case "land": return "Shoes off, tea, sit down. Nobody expects anything from you.";
    case "paper": { if (b.phase === "handin") return "PDFs, confirmation, done."; if (b.phase === "proof") return b.rounds + (b.rounds === 1 ? " round" : " rounds") + " of 20 minutes, from the first page on."; const s = C.step(b.paper, b); return s ? s.title : b.rounds + (b.rounds === 1 ? " round" : " rounds") + " of 20 minutes"; }
    case "language": return "Half an hour. Old words first, then something new, then a few sentences out loud.";
    case "dinner": return C.dinner ? C.dinner.n : "Four ideas are waiting. Tap to choose one.";
    case "home": return b.step === "start" ? "Just switch it on. Bubutchki remembers it for you." : b.step === "hang" ? "It's done. Hanging it up counts as moving." : "One thing, then it's over.";
    case "free": return b.why === "pickup" ? "You get picked up at " + hm(b.end) + ". " + PAUSE.pickup[1] : b.part === "restday" ? "The papers are off limits today. Nothing is due." : b.part === "evening" ? "The day is done. This is yours." : "Nothing is waiting. You can stop looking at the clock, he does that.";
    case "sleep": return "Bubutchki keeps watch.";
  }
  return "";
}

/* the picture for a block */
function look(b, sub) {
  if (!b) return ["none", "open"];
  if (sub && sub.type === "pause") return ["mug", "happy"];
  switch (b.kind) {
    case "care": case "wind": { const s = STEP[b.step] || {}; return [s.prop || "none", s.face || "open"]; }
    case "travel": return [b.mode === "public" ? "read" : "travel", "open"];
    case "job": return ["job", "open"];
    case "notes": return ["paper", "open"];
    case "appt": return ["appt", "open"];
    case "paper": return b.phase === "handin" ? ["party", "happy"] : ["paper", "open"];
    case "language": return ["language", "open"];
    case "dinner": return ["dinner", "happy"];
    case "home": return ["home", "open"];
    case "sleep": return ["sleep", "sleep"];
    case "land": return ["mug", "happy"];
    case "pause": return b.why === "early" ? ["appt", "open"] : ["mug", "happy"];
    case "free": return ["none", "happy"];
  }
  return ["none", "open"];
}

/* which round it is, for a paper block. null outside of it */
function round(b, now, S) {
  if (!b || !(b.kind === "paper" || b.paper) || !b.rounds) return null;
  const R = S.round, Q = S.pause;
  for (let i = 0; i < b.rounds; i++) {
    const s = b.start + i * (R + Q);
    if (now < s + R) return {type: "round", n: i + 1, start: s, end: s + R};
    if (i < b.rounds - 1 && now < s + R + Q) return {type: "pause", n: i + 1, start: s + R, end: s + R + Q};
  }
  return null;
}

const Words = {STEP, ROUND, PAUSE, pieces, title, line, look, round, placeWord, span, hm};
if (typeof module !== "undefined" && module.exports) module.exports = Words; else root.Words = Words;
})(typeof self !== "undefined" ? self : globalThis);
