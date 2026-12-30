// node tests/tell.test.js : sentences somebody might say, and what the planner should understand
const T = require("../tell.js"), P = require("../plan.js");
const appts = [
  {id: "team", title: "Team meeting", date: "2027-01-04", start: "10:00", minutes: 75, there: 0, weekly: true},
  {id: "print", title: "Print shop", date: "2027-01-14", start: "14:30", minutes: 90, there: 25, place: "Hauptstr. 7"},
  {id: "dentist", title: "Dentist", date: "2027-01-14", start: "9:00", minutes: 30, there: 20, job: false},
  {id: "keller", title: "Appointment with Frau Keller", date: "2027-01-20", start: "11:00", minutes: 60, there: 0}];
const C = {today: "2027-01-11", now: 9 * 60 + 12, names: ["Kim"], appts,               // a Monday
  papers: [{id: "one", name: "Rivers", words: ["flüsse"]}, {id: "two", name: "Old bridges", short: "Bridges"}]};
/* one sentence, one thing */
const single = [
  ["I have an appointment on Thursday at 10", {do: "appt", date: "2027-01-14", start: "10:00", minutes: 60, there: null, guessed: true}],
  ["Thursday 10:00 appointment with Frau Keller, one hour, 30 minutes to get there", {do: "appt", date: "2027-01-14", start: "10:00", minutes: 60, there: 30, title: "Appointment with Frau Keller", guessed: undefined}],
  ["Termin am Donnerstag um 14 Uhr im Rathaus, 45 Minuten Fahrt", {do: "appt", date: "2027-01-14", start: "14:00", there: 45}],
  ["tomorrow 13:30 to 15:00 meeting with Robin", {do: "appt", date: "2027-01-12", start: "13:30", minutes: 90}],
  ["Lesung am 14. Januar von 14.30 bis 16 Uhr in der Buchhandlung", {do: "appt", date: "2027-01-14", start: "14:30", minutes: 90}],
  ["dentist on 22.1. at 9:15", {do: "appt", date: "2027-01-22", start: "9:15", job: false}],
  ["Appointment with Herr O. on January 27th at 2pm for 2 hours", {do: "appt", date: "2027-01-27", start: "14:00", minutes: 120, title: "Appointment with Herr O."}],
  ["every Tuesday 11:00 team call online for 30 min", {do: "appt", date: "2027-01-12", start: "11:00", minutes: 30, weekly: true, there: 0}],
  ["übermorgen um halb drei Termin bei der Bank", {do: "appt", date: "2027-01-13", start: "14:30"}],
  ["next Friday 10 Uhr Werkstatt, anderthalb Stunden", {do: "appt", date: "2027-01-22", start: "10:00", minutes: 90}],
  ["I worked 40 minutes on the rivers paper", {do: "log", what: "one", minutes: 40, date: "2027-01-11"}],
  ["2 hours old bridges yesterday", {do: "log", what: "two", minutes: 120, date: "2027-01-10"}],
  ["Rivers 1 h 20", {do: "log", what: "one", minutes: 80}],
  ["log 6 hours for work", {do: "log", what: "job", minutes: 360}],
  ["today I worked 5 hours", {do: "log", what: "job", minutes: 300}],
  ["gestern 1,5 Stunden an den Flüsse gearbeitet", {do: "log", what: "one", minutes: 90, date: "2027-01-10"}],
  ["on Sunday I worked 3 hours on the rivers paper", {do: "log", what: "one", minutes: 180, date: "2027-01-10"}],
  ["I'm at home today", {do: "place", date: "2027-01-11", place: "home"}],
  ["Morgen bin ich im Büro", {do: "place", date: "2027-01-12", place: "office"}],
  ["Wednesday I'm in the library", {do: "place", date: "2027-01-13", place: "else", placeName: "Library"}],
  ["I'm off on Friday", {do: "place", date: "2027-01-15", place: "off"}],
  ["Ich bin heute krank", {do: "place", date: "2027-01-11", place: "off"}],
  ["I'm taking the train today", {do: "mode", mode: "public", date: "2027-01-11"}],
  ["running 20 minutes late", {do: "late", minutes: 20}],
  ["ich bin eine halbe Stunde zu spät", {do: "late", minutes: 30}],
  ["Do 21.1. 9:30 Werkstatt, 2 Stunden, 40 min hin", {do: "appt", date: "2027-01-21", start: "9:30", minutes: 120, there: 40}],
  ["appointment tomorrow at 3 with Kim", {do: "appt", date: "2027-01-12", start: "15:00", job: false}],
  ["Mittwoch von 2 bis 4 Uhr Fortbildung online", {do: "appt", date: "2027-01-13", start: "14:00", minutes: 120, there: 0}],
  ["Friday 6:30 flight, 45 minutes to get there", {do: "appt", date: "2027-01-15", start: "6:30", there: 45}],
  ["Termin mit Fr. S. am 20.1. um 11 Uhr, 25 min Fahrt", {do: "appt", date: "2027-01-20", start: "11:00", there: 25, title: "Termin mit Fr. S."}],
  ["tomorrow I have a meeting at the town hall at 13:00 and I need 35 minutes to get there", {do: "appt", date: "2027-01-12", start: "13:00", there: 35, title: "Meeting at the town hall"}],
  ["Can you put in that I have a workshop on Wednesday at 17:00?", {do: "appt", date: "2027-01-13", start: "17:00", title: "Workshop"}],
  ["Trag bitte ein: Donnerstag 9 Uhr Besprechung, 90 Minuten", {do: "appt", date: "2027-01-14", start: "9:00", minutes: 90, title: "Besprechung"}],
  ["today is too much, make it lighter", {do: "light", date: "2027-01-11"}],
  ["I work 4 hours on Thursday", {do: "work", date: "2027-01-14", minutes: 240}],
  ["only 3 hours of work tomorrow", {do: "work", date: "2027-01-12", minutes: 180}],
  ["remind me to call the printer by Friday", {do: "task", title: "Call the printer", area: "job", date: "2027-01-15"}],
  ["Remind me to call the printer tomorrow at 10", {do: "appt", title: "Call the printer", date: "2027-01-12", start: "10:00", minutes: 30, there: 0}],
  ["I still have to write the report", {do: "task", title: "Write the report", area: "job", date: null}],
  ["todo: order paper", {do: "task", title: "Order paper", area: "job"}],
  ["Ich muss am Samstag noch die Wäsche waschen", {do: "task", area: "home", date: "2027-01-16"}],
  ["I have to be at the bank at 15:00", {do: "appt", date: "2027-01-11", start: "15:00"}],
  ["new source for the rivers paper: Meier 2026, Rivers in winter", {do: "reading", paper: "one", author: "Meier", year: "2026", title: "Rivers in winter"}]
];
/* what is said in the app, with the appointments that are there */
const spoken = [
  ["cancel the dentist", r => r.length === 1 && r[0].exact && r[0].cancel[0].a.id === "dentist"],
  ["Can you cancel the team meeting?", r => r[0].exact && r[0].cancel[0].a.id === "team" && r[0].cancel[0].date === "2027-01-11"],
  ["the team meeting on the 18th of January is cancelled", r => r[0].exact && r[0].cancel[0].date === "2027-01-18" && r[0].day],
  ["Der Termin mit Frau Keller fällt aus", r => r[0].exact && r[0].cancel[0].a.id === "keller"],
  ["cancel the Thursday appointment", r => !r[0].exact && r[0].cancel.length === 2 && r[0].cancel.every(x => x.date === "2027-01-14")],
  ["cancel the hairdresser", r => !r[0].exact && r[0].cancel.length > 1],
  ["move the dentist to Friday", r => r[0].exact && r[0].move[0].a.id === "dentist" && same(T.newTime(r[0].move[0], r[0].to, C.today), {date: "2027-01-15", start: "9:00", minutes: 30})],
  ["the print shop is now at 11", r => r[0].exact && r[0].move[0].a.id === "print" && same(T.newTime(r[0].move[0], r[0].to, C.today), {date: "2027-01-14", start: "11:00", minutes: 90})],
  ["Frau Keller moved to the 21st of January at 9:30", r => r[0].exact && r[0].move[0].a.id === "keller" && same(T.newTime(r[0].move[0], r[0].to, C.today), {date: "2027-01-21", start: "9:30", minutes: 60})],
  ["Zahnarzt wird auf Freitag um 8 Uhr verschoben", r => r[0].move && r[0].to.start === 480 && r[0].to.weekday === 5],
  ["dentist at 8 instead of 9", r => r[0].exact && r[0].move[0].a.id === "dentist" && r[0].to.start === 480],
  ["postpone the print shop", r => r[0].move && r[0].move[0].a.id === "print" && !r[0].to],
  ["Print shop is moved from 14:30 to 15:30", r => r[0].exact && r[0].move[0].a.id === "print" && r[0].to.start === 930],
  ["what's next?", r => r[0].next.length === 3 && r[0].next[0].a.id === "team"],
  ["When is the dentist?", r => r[0].next.length === 1 && r[0].next[0].a.id === "dentist"],
  ["Do I have an appointment on Wednesday?", r => r[0].next.length === 0 && r[0].on === "2027-01-13"],
  ["at 15:00 call with Robin", r => r[0].sure && r[0].actions[0].date === "2027-01-11" && r[0].actions[0].start === "15:00"],
  ["call at 8 with Robin", r => r[0].sure && r[0].actions[0].date === "2027-01-12"],
  ["Appointment with Herr O. on Friday", r => r[0].when === "2027-01-15"],
  ["I have an appointment Thursday at 10 and then another one at 14:00 across town", r => r.length === 2 && r.every(x => x.sure && x.actions[0].date === "2027-01-14") && r[1].actions[0].start === "14:00"],
  ["Thursday 9:00 bank\nThursday 11:30 workshop, 2 hours\nFriday 10:00 call with Herr O., online", r => r.length === 3 && r.every(x => x.sure) && r[1].actions[0].minutes === 120 && r[2].actions[0].date === "2027-01-15"],
  ["- Thursday 9:00 bank\n- Friday 10:00 call with Herr O.", r => r.length === 2 && r.every(x => x.sure) && r[0].actions[0].title === "Bank"],
  ["I have an appointment on Thursday at 10. It takes two hours. 30 minutes to get there.", r => r.length === 1 && r[0].sure && r[0].actions[0].minutes === 120 && r[0].actions[0].there === 30],
  ["I have an appointment with Prof. Meier on Friday at 9.", r => r.length === 1 && r[0].sure && r[0].actions[0].title === "Appointment with Prof. Meier"],
  ["I worked 40 minutes on rivers. I'm at home tomorrow.", r => r.length === 2 && r[0].actions[0].do === "log" && r[1].actions[0].do === "place" && r[1].actions[0].date === "2027-01-12"],
  ["Tomorrow I'm at home. Dentist at 9:15. Then a call at 14:00, 45 minutes.", r => r.length === 3 && r[1].actions[0].date === "2027-01-12" && r[2].actions[0].date === "2027-01-12" && r[2].actions[0].minutes === 45],
  ["This is too much for me, I can't do this", r => r.length === 1 && r[0].hard],
  ["Ich kann nicht mehr", r => r[0].hard],
  ["I want to die", r => r[0].crisis],
  ["thanks", r => r[0].hello], ["Hallo Bubutchki", r => r[0].hello], ["ok", r => r[0].hello],
  ["Good morning, dentist tomorrow at 9:00", r => r[0].sure && r[0].actions[0].start === "9:00"],
  ["Do 21.1. 9:30 Werkstatt, 2 Stunden, 40 min hin", r => r.length === 1 && r[0].sure && r[0].actions[0].there === 40],
  ["I feel like a potato", r => r.length === 1 && r[0].what],
  ["the printer is broken", r => r.length === 1 && r[0].what],
  ["I have no appointment on Thursday", r => !r[0].sure],
  ["", r => r.length === 1 && !r[0].sure]
];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let bad = 0;
for (const [text, want] of single) {
  const r = T.parse(text, C), a = r.actions[0];
  const miss = !a ? ["nothing"] : Object.keys(want).filter(k => a[k] !== want[k]).map(k => k + "=" + a[k]);
  if (miss.length) bad++;
  console.log((miss.length ? "NO  " : "ok  ") + (r.sure ? "sure  " : "ask   ") + text + "  →  " + (a ? JSON.stringify(a) : "–") + (miss.length ? "   WRONG: " + miss.join(", ") : ""));
}
const short = x => x.a ? x.a.id + " " + x.date : x;
for (const [text, right] of spoken) {
  let r, good = false;
  try { r = T.read(text, C); good = right(r); } catch (e) { r = e.stack; }
  if (!good) bad++;
  console.log((good ? "ok  " : "NO  ") + JSON.stringify(text) + "  →  " + (typeof r === "string" ? r : JSON.stringify(r.map(x => ({...x, rest: undefined, cancel: x.cancel && x.cancel.map(short), move: x.move && x.move.map(short), next: x.next && x.next.map(short)})))));
}
console.log(bad ? bad + " wrong" : "all right"); process.exit(bad ? 1 : 0);
