// node tests/tell.test.js : sentences somebody might say, and what the planner should understand
const T = require("../tell.js"), P = require("../plan.js");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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
  ["Wednesday I'm in the library", {do: "place", date: "2027-01-13", place: "else", placeName: "the library"}],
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
  ["Appointment with Herr O. on Friday", r => r[0].make && r[0].make.date === "2027-01-15" && r[0].make.title === "Appointment with Herr O."],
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
/* the chat: spoken times, typing mistakes, missing pieces, corrections, questions, days that are different */
const act = (r, want) => r.length === 1 && r[0].sure && r[0].actions && r[0].actions.length === 1 && Object.keys(want).every(k => r[0].actions[0][k] === want[k]);
const A = (date, start, title, more) => r => act(r, {do: "appt", date, start, title, ...(more || {})});
const about = {id: "dentist", date: "2027-01-14"}, D = {...C, about};
const chat = [
  // put this on the schedule
  ["Thursday at three dentist", A("2027-01-14", "15:00", "Dentist")],
  ["on Friday at half past three I have the hairdresser", A("2027-01-15", "15:30", "Hairdresser", {job: false})],
  ["Thursday at ten thirty call with Herr O. for an hour", A("2027-01-14", "10:30", "Call with Herr O.", {minutes: 60})],
  ["quarter past ten on Friday, town hall", A("2027-01-15", "10:15", "Town hall")],
  ["Friday quarter to four library tour", A("2027-01-15", "15:45", "Library tour")],
  ["Freitag um viertel nach zehn Zahnarzt", A("2027-01-15", "10:15", "Zahnarzt", {job: false})],
  ["am Donnerstag um drei Viertel vier Besprechung", A("2027-01-14", "15:45", "Besprechung")],
  ["Mittwoch 14 Uhr 30 Werkstatt", A("2027-01-13", "14:30", "Werkstatt")],
  ["um zehn vor drei am Freitag Abholung", A("2027-01-15", "14:50", "Abholung")],
  ["tomorrow from nine to twelve workshop", A("2027-01-12", "9:00", "Workshop", {minutes: 180})],
  ["dinner with Robin tonight at 8", A("2027-01-11", "20:00", "Dinner with Robin")],
  ["heute Abend um 7 Kino mit Robin", A("2027-01-11", "19:00", "Kino mit Robin")],
  ["tomorrow morning at 8 bakery", A("2027-01-12", "8:00", "Bakery")],
  ["Friday evening at 7 concert", A("2027-01-15", "19:00", "Concert")],
  ["at 3 in the afternoon on Friday post office", A("2027-01-15", "15:00", "Post office")],
  ["Put the dentist on the schedule for Thursday at 3", A("2027-01-14", "15:00", "Dentist")],
  ["On Friday at 2 pm the plumber needs to go onto the schedule", A("2027-01-15", "14:00", "Plumber")],
  ["On this Friday at 11, this needs to go onto the schedule: visit to the archive", A("2027-01-15", "11:00", "Visit to the archive")],
  ["I want to add a visit to the archive on Friday at 11", A("2027-01-15", "11:00", "Visit to the archive")],
  ["schedule a call with the bank on Monday the 18th at 9", A("2027-01-18", "9:00", "Call with the bank")],
  ["Block Tuesday 2 to 4 pm for gardening", A("2027-01-12", "14:00", "Gardening", {minutes: 120})],
  ["Can you add team lunch on Wednesday at 12:30?", A("2027-01-13", "12:30", "Team lunch")],
  ["Hi Bubutchki, dentist on Friday at 9 please", A("2027-01-15", "9:00", "Dentist")],
  ["Okay, so on Thursday, January 14th at 10 o'clock I have an appointment with Miss K. at the town hall. It takes about an hour and I need 40 minutes to get there.", r => act(r, {do: "appt", date: "2027-01-14", start: "10:00", minutes: 60, there: 40, title: "Appointment with Miss K. at the town hall"})],
  ["I'm meeting Robin on Friday at 5", A("2027-01-15", "17:00", "Meeting Robin")],
  ["On Friday at 3 I have to bring the documents for the new project to the office of Herr X", A("2027-01-15", "15:00", "Bring the documents for the new project to the office of Herr X")],
  ["Monday next week at 9 training", A("2027-01-18", "9:00", "Training")],
  ["on the 20th at 14:00 inspection", A("2027-01-20", "14:00", "Inspection")],
  ["am 5. um 10 Uhr Begehung", A("2027-02-05", "10:00", "Begehung")],
  ["Tuesday 10 to 12 rivers", r => act(r, {do: "appt", date: "2027-01-12", start: "10:00", minutes: 120, paper: "one", job: false, there: 0, title: "Rivers"})],
  ["Friday at 9 work on old bridges for 2 hours", r => act(r, {do: "appt", date: "2027-01-15", start: "9:00", minutes: 120, paper: "two", title: "Old bridges"})],
  // typing mistakes
  ["thurday 10:00 dentist", A("2027-01-14", "10:00", "Dentist")], ["Wensday at 9 bank", A("2027-01-13", "9:00", "Bank")], ["firday at 3 pm bakery", A("2027-01-15", "15:00", "Bakery")],
  ["tommorow at 11 library", A("2027-01-12", "11:00", "Library")], ["Donerstag 9 Uhr Bank", A("2027-01-14", "9:00", "Bank")], ["apointment with Frida on Friday at 10", A("2027-01-15", "10:00", "Appointment with Frida")],
  ["Friday at 10 call with Morgan", A("2027-01-15", "10:00", "Call with Morgan")], ["cancle the dentist", r => r[0].exact && r[0].cancel[0].a.id === "dentist"], ["Friday at 10 talk about cancer", A("2027-01-15", "10:00", "Talk about cancer")],
  // something is missing
  ["add something to the schedule", r => r[0].make && !r[0].make.title && !r[0].make.date], ["new appointment", r => r[0].make && !r[0].make.title], ["Neuer Termin", r => r[0].make && !r[0].make.title],
  ["I have an appointment", r => r[0].make && !r[0].make.date], ["put something on Thursday", r => r[0].make && r[0].make.date === "2027-01-14" && !r[0].make.title],
  ["add the dentist", r => r[0].make && r[0].make.title === "Dentist"], ["dentist on Friday", r => r[0].make && r[0].make.date === "2027-01-15" && r[0].make.title === "Dentist" && r[0].make.job === false],
  ["Friday post office, 30 minutes", r => r[0].make && r[0].make.minutes === 30 && r[0].make.title === "Post office"],
  ["I want to add an appointment on Friday", r => r[0].make && r[0].make.date === "2027-01-15" && !r[0].make.title],
  ["2 hours of rivers on Friday", r => r[0].make || (r[0].actions && r[0].actions[0].do !== "log")],
  // a correction
  ["no, at 4", r => r[0].it && r[0].to.start === 960, D], ["at 4", r => r[0].it && r[0].to.start === 960, D], ["move it to three", r => r[0].move[0].a.id === "dentist" && r[0].exact && r[0].to.start === 900, D],
  ["make it Friday", r => r[0].it && r[0].to.date === "2027-01-15", D], ["actually Friday at 11", r => r[0].it && r[0].to.date === "2027-01-15" && r[0].to.start === 660, D],
  ["it takes two hours", r => r[0].it && r[0].to.minutes === 120, D], ["the way takes 25 minutes", r => r[0].it && r[0].to.there === 25, D], ["25 minutes to get there", r => r[0].it && r[0].to.there === 25, D],
  ["it's online", r => r[0].it && r[0].to.there === 0, D], ["call it Zahnarzt Dr. M.", r => r[0].it && r[0].to.title === "Zahnarzt Dr. M.", D], ["an hour later", r => r[0].it && r[0].to.by === 60, D], ["30 minutes earlier", r => r[0].it && r[0].to.by === -30, D],
  ["it ends at 11", r => r[0].it && r[0].to.end === 660, D], ["until 11", r => r[0].it && r[0].to.end === 660, D], ["it's at 4 now", r => r[0].move || r[0].it, D], ["cancel it", r => r[0].exact && r[0].cancel[0].a.id === "dentist", D], ["delete that", r => r[0].exact && r[0].cancel[0].a.id === "dentist", D],
  ["es dauert 2 Stunden", r => r[0].it && r[0].to.minutes === 120, D], ["doch um 11", r => r[0].it && r[0].to.start === 660, D], ["it's private", r => r[0].it && r[0].to.job === false, D], ["undo", r => r[0].undo, D],
  ["the print shop takes 2 hours", r => r[0].exact && r[0].move[0].a.id === "print" && r[0].to.minutes === 120, D], ["the way to the print shop takes 40 minutes", r => r[0].exact && r[0].move[0].a.id === "print" && r[0].to.there === 40],
  ["Friday at 11 bakery", A("2027-01-15", "11:00", "Bakery"), D], ["I worked 40 minutes on rivers", r => act(r, {do: "log", what: "one", minutes: 40}), D], ["running 20 minutes late", r => act(r, {do: "late", minutes: 20}), D],
  ["change something", r => r[0].change], ["edit the plan", r => r[0].change || r[0].again], ["I want to change an appointment", r => r[0].change],
  ["the dentist is at 11", r => r[0].exact && r[0].move[0].a.id === "dentist" && r[0].to.start === 660], ["the dentist is on Friday at 11", r => r[0].twin && r[0].twin.a.id === "dentist" && r[0].to.start === 660 && r[0].to.date === "2027-01-15"], ["dentist on Friday at 11", A("2027-01-15", "11:00", "Dentist")],
  ["the team meeting on the 18th is at 11", r => r[0].exact && r[0].move[0].a.id === "team" && r[0].move[0].date === "2027-01-18" && r[0].to.start === 660], ["when do I have to go to bed?", r => r[0].clock === "bed"], ["what's on Thursday?", r => r[0].show === "2027-01-14"], ["what's on Friday?", r => r[0].show === "2027-01-22", {...C, about: {id: "keller", date: "2027-01-22"}}],
  ["I want to add an appointment on Friday", r => r[0].make && r[0].make.date === "2027-01-15", D], ["I'm running late", r => r[0].late], ["ich bin spät dran", r => r[0].late], ["Friday at 10 call with Robin, online", r => act(r, {do: "appt", title: "Call with Robin", place: "Online", there: 0})],
  // the rest of today again
  ["plan again", r => r[0].again], ["plan the rest of the day again", r => r[0].again], ["it's 9:20, edit the plan", r => r[0].again], ["okay, it's 9:15 now, edit the plan", r => r[0].again], ["I overslept", r => r[0].again && r[0].again.morning], ["I'm home now", r => r[0].again && r[0].again.loc === "home"],
  ["I just got to work", r => r[0].again && r[0].again.loc === "base"], ["the dentist is at 11, edit the plan", r => r[0].exact && r[0].move[0].a.id === "dentist" && r[0].to.start === 660], ["dentist Friday at 11, please update the plan", A("2027-01-15", "11:00", "Dentist")], ["neu planen", r => r[0].again],
  // a day that is different
  ["get up at 7 tomorrow", r => act(r, {do: "times", date: "2027-01-12", wake: 420})], ["I want to sleep until 8 on Saturday", r => act(r, {do: "times", date: "2027-01-16", wake: 480})], ["dinner at 8 tonight", r => act(r, {do: "times", date: "2027-01-11", dinnerAt: 1200})],
  ["go to bed at 11 today", r => act(r, {do: "times", date: "2027-01-11", sleep: 1380})], ["leave at 8:30 tomorrow", r => act(r, {do: "times", date: "2027-01-12", out: 510})], ["morgen um 7 aufstehen", r => act(r, {do: "times", date: "2027-01-12", wake: 420})], ["wake me at 6:30", r => act(r, {do: "times", date: "2027-01-12", wake: 390})],
  ["no language today", r => act(r, {do: "without", what: "language", date: "2027-01-11"})], ["skip the laundry on Saturday", r => act(r, {do: "without", what: "wash", date: "2027-01-16"}), {...C, chores: [{id: "wash", title: "Laundry"}]}], ["leave out the language on Thursday", r => act(r, {do: "without", what: "language", date: "2027-01-14"})],
  ["no papers on Friday", r => act(r, {do: "sets", minutes: 0, date: "2027-01-15"})], ["3 hours for the papers on Friday", r => act(r, {do: "sets", minutes: 180, date: "2027-01-15"})], ["less paper time tomorrow", r => act(r, {do: "sets", by: -60, date: "2027-01-12"})], ["one hour more for the papers tomorrow", r => act(r, {do: "sets", by: 60, date: "2027-01-12"})],
  ["I don't work on Thursday", r => act(r, {do: "work", minutes: 0, date: "2027-01-14"})], ["no work tomorrow", r => act(r, {do: "work", minutes: 0, date: "2027-01-12"})], ["I'm at home on Thursday", r => act(r, {do: "place", place: "home", date: "2027-01-14"})],
  // questions
  ["what's on Friday?", r => r[0].show === "2027-01-15"], ["what do I have tomorrow", r => r[0].show === "2027-01-12"], ["show me Thursday", r => r[0].show === "2027-01-14"], ["how does Friday look?", r => r[0].show === "2027-01-15"], ["what's the plan for today", r => r[0].show === "2027-01-11"], ["my plan for tomorrow", r => r[0].show === "2027-01-12"],
  ["Was steht morgen an?", r => r[0].show === "2027-01-12"], ["Wie sieht der Freitag aus?", r => r[0].show === "2027-01-15"], ["Friday", r => r[0].show === "2027-01-15"], ["tomorrow?", r => r[0].show === "2027-01-12"], ["what now?", r => r[0].now], ["what should I do now", r => r[0].now], ["und jetzt?", r => r[0].now],
  ["when do I have to leave tomorrow?", r => r[0].clock === "leave" && r[0].date === "2027-01-12"], ["when do I have to get up on Thursday", r => r[0].clock === "up" && r[0].date === "2027-01-14"], ["when am I done today?", r => r[0].clock === "done"], ["when is dinner?", r => r[0].clock === "dinner"], ["when do I leave for the dentist?", r => r[0].next && r[0].next[0].a.id === "dentist"],
  ["how many hours have I done?", r => r[0].count === "all"], ["how much time have I spent on rivers", r => r[0].count === "one"],
  ["what's for dinner?", r => r[0].dinner === "2027-01-11" && !r[0].dishes], ["dinner ideas for tomorrow", r => r[0].dinner === "2027-01-12"], ["Was gibt es zum Abendessen?", r => r[0].dinner === "2027-01-11"], ["I want shakshuka tonight", r => r[0].dinner === "2027-01-11" && r[0].dishes[0] === "shakshuka", {...C, dishes: [{id: "shakshuka", n: "Shakshuka with spinach and feta"}, {id: "fergese", n: "Fërgesë, peppers and tomatoes"}]}],
  ["fergese", r => r[0].dishes && r[0].dishes[0] === "fergese", {...C, dishes: [{id: "fergese", n: "Fërgesë, peppers and tomatoes"}]}], ["we order in tonight", r => r[0].none === "order-in"], ["we eat out tomorrow", r => r[0].none === "eat-out" && r[0].dinner === "2027-01-12"], ["I'm hungry", r => r[0].dinner],
  ["add milk and bread to the shopping list", r => act(r, {do: "shop"}) && r[0].actions[0].items.join() === "milk,bread"], ["put call the printer on my work list", r => act(r, {do: "task", title: "Call the printer"})], ["help", r => r[0].help], ["what can I say?", r => r[0].help], ["Good evening", r => r[0].hello],
  // and what must not go wrong
  ["I have two meetings on Friday", r => !r[0].sure], ["the bank called", r => r[0].what || r[0].make], ["remind me to call the bank tomorrow", r => act(r, {do: "task", date: "2027-01-12"})], ["Remind me to call the bank at three", r => act(r, {do: "appt", start: "15:00", title: "Call the bank"})], ["I did two hours of rivers", r => act(r, {do: "log", what: "one", minutes: 120})],
  ["Thursday 9:00 bank, then Friday at half past two workshop", r => r.length >= 1], ["I am so tired", r => r[0].what || r[0].hard]
];
/* his questions and short answers */
/* the way somebody really talks. The dishes are real ones */
const E = {...C, dishes: require("../dinners.js").LIST}, one = want => r => r.length === 1 && r[0].sure && Object.keys(want).every(k => same(r[0][k], want[k]));
const real = [
  ["On Thursday at 2 PM I need to go to the town hall, that's going to take about two hours including the way there", A("2027-01-14", "14:00", "Town hall", {minutes: 120})],
  ["okay so on the 14th at 11 a.m. there is a meeting with the neighbours at the library", A("2027-01-14", "11:00", "Meeting with the neighbours at the library")],
  ["I have a doctor's appointment on January 19 at 8:15 in the morning", A("2027-01-19", "8:15", "Doctor's appointment", {job: false})],
  ["can you please put in lunch with Mia on Saturday at noon", A("2027-01-16", "12:00", "Lunch with Mia", {job: false})],
  ["Put grocery shopping on Friday at 5 pm for one hour", A("2027-01-15", "17:00", "Grocery shopping", {job: false, minutes: 60})],
  ["Every Monday at 6 pm yoga for an hour", A("2027-01-11", "18:00", "Yoga", {job: false, weekly: true})],
  ["trag mir bitte für Freitag um 16 Uhr Friseur ein", A("2027-01-15", "16:00", "Friseur", {job: false})],
  ["Meeting about the rivers paper on Friday at 10", r => act(r, {do: "appt", paper: undefined, job: true})],
  ["Morgen um 9 Begehung im Altbau, danach um 11 Teamsitzung", r => r.length === 2 && r[1].actions[0].title === "Teamsitzung" && r[1].actions[0].start === "11:00" && r[1].actions[0].date === "2027-01-12"],
  ["Piano on the 21st at 9 and again on the 28th at 9", r => r.length === 2 && r[1].actions[0].title === "Piano" && r[1].actions[0].date === "2027-01-28"],
  ["I need two hours for myself on Saturday afternoon", r => r[0].make && r[0].make.title === "Time for me" && r[0].make.minutes === 120 && !r[0].make.job],
  // one that is there already
  ["the dentist called, it's at 10:30 instead", r => one({exact: true})(r) && r[0].move[0].a.id === "dentist" && r[0].to.start === 630],
  ["I won't be going to the dentist", r => one({exact: true})(r) && r[0].cancel[0].a.id === "dentist"],
  ["Skip the team meeting next week", r => one({exact: true})(r) && r[0].cancel[0].date === "2027-01-18"],
  ["Kannst du den Zahnarzt auf Montag verschieben", r => one({exact: true})(r) && r[0].move[0].a.id === "dentist"],
  ["Zahnarzt fällt aus", r => one({exact: true})(r) && r[0].cancel[0].a.id === "dentist"],
  // days that are different
  ["I'm working from home the whole week", r => r.length === 1 && r[0].actions.length === 5 && r[0].actions.every(a => a.do === "place" && a.place === "home") && r[0].actions[4].date === "2027-01-15"],
  ["I can't work on the papers today", r => act(r, {do: "sets", minutes: 0, date: "2027-01-11"})],
  ["today I only want to work on rivers", r => act(r, {do: "only", paper: "one", date: "2027-01-11"})],
  ["I want to work on rivers tomorrow from 9 to 12", A("2027-01-12", "9:00", "Rivers", {paper: "one", minutes: 180, job: false})],
  ["move rivers to the evening", A("2027-01-11", "19:00", "Rivers", {paper: "one"})],
  ["clear Friday", r => act(r, {do: "place", place: "off", date: "2027-01-15"})],
  ["I don't want to do anything on Sunday", r => act(r, {do: "place", place: "off", date: "2027-01-17"})],
  ["make Friday easier", r => act(r, {do: "light", date: "2027-01-15"})],
  ["I want to start later tomorrow", one({wake: "2027-01-12"})],
  // right now
  ["I need a break", one({pause: 15})], ["give me a 20 minute break", one({pause: 20})], ["Ich brauche eine Pause", one({pause: 15})],
  ["I need more time", one({late: true})], ["I'm stuck in traffic", one({late: true})],
  ["ten more minutes", r => act(r, {do: "late", minutes: 10})], ["another hour", r => act(r, {do: "late", minutes: 60})], ["half an hour longer", r => act(r, {do: "late", minutes: 30})],
  ["my meeting ran over by 30 minutes", r => act(r, {do: "late", minutes: 30})], ["the bus is late, 15 minutes", r => act(r, {do: "late", minutes: 15})],
  ["I'm done", one({done: "this"})], ["the meeting is over", one({done: "this"})], ["I'm finished with work", one({done: "job"})], ["I'm done for today", one({done: "day"})], ["Fertig", one({done: "this"})],
  ["It's 9:15 and I'm just leaving the house", one({again: {loc: "out"}})], ["it's 9:15 and I'm still in bed", one({again: {loc: "home", morning: true}})],
  // questions
  ["What time is dinner?", one({clock: "dinner"})], ["what time do I need to leave tomorrow", one({clock: "leave", date: "2027-01-12"})],
  ["what's happening this week", one({week: "2027-01-11"})], ["how does next week look", one({week: "2027-01-18"})], ["Was ist nächste Woche los?", one({week: "2027-01-18"})],
  ["am I free on Friday afternoon", one({show: "2027-01-15", free: true})], ["do I have anything on Saturday", one({show: "2027-01-16"})],
  ["how long until my break", one({now: true})], ["how much do I still have to do for rivers", one({count: "one"})],
  ["what day is it", one({time: true})], ["Wie spät ist es?", one({time: true})],
  // hours she worked
  ["I worked from 9 to 11 on rivers", r => act(r, {do: "log", what: "one", minutes: 120, date: "2027-01-11"})],
  ["I did 3 rounds on the bridges paper", r => act(r, {do: "log", what: "two", minutes: 60})],
  ["I read for 30 minutes", one({hours: {minutes: 30, date: "2027-01-11"}})],
  // dinner and shopping
  ["I want pasta tonight", r => r[0].like === "pasta" && r[0].dishes.length > 2], ["something with eggs tonight", r => r[0].dishes.length > 3], ["no dinner tonight", one({no: true})],
  ["something with aubergine tomorrow", r => r.length === 1 && r[0].dinner === "2027-01-12" && r[0].dishes.length === 0 && r[0].like === "aubergine"], ["something with Mia on Saturday", r => !r[0].dinner],
  ["what do we need to buy", one({shopping: true})], ["I need to buy a present on Friday", r => act(r, {do: "task", area: "home", title: "Buy a present", date: "2027-01-15"})],
  // how somebody feels
  ["I hate this", one({hard: true})], ["I'm so tired", one({hard: true})], ["Ich bin so müde", one({hard: true})], ["you are cute", one({hello: "Purr."})]
];
/* and right after an appointment at the dentist */
const F = {...E, about}, more = [
  ["send it to Robin", one({send: true})], ["Send me the recipe", one({send: true})], ["send the report to Robin tomorrow", r => !r[0].send], ["I need to send the email", r => act(r, {do: "task"})],
  ["I don't want that", one({no: true})], ["something else for dinner", one({other: true})], ["I'd rather have soup", one({like: "soup"})], ["Lieber Suppe", one({like: "soup"})], ["can I have a snack", r => !r[0].make && !r[0].sure],
  ["where do I have to be tomorrow?", one({show: "2027-01-12"})],
  ["I have to go to the coast on Thursday, leave at 8, back at 2", A("2027-01-14", "8:00", "Coast", {minutes: 360, there: 0})], ["Thursday I leave at 9 and I'm back home at 4, visit at my sister's", A("2027-01-14", "9:00", "Visit at my sister's", {minutes: 420, job: false})],
  ["Friday 10 to 1 workshop", A("2027-01-15", "10:00", "Workshop", {minutes: 180})], ["I have a meeting tomorrow from 11 to 1", A("2027-01-12", "11:00", "Meeting", {minutes: 120})], ["I'm out from 8 to 2 on Thursday", A("2027-01-14", "8:00", "Out", {there: 0, job: false, minutes: 360})],
  ["Friday 7 to 9 choir", A("2027-01-15", "19:00", "Choir", {minutes: 120})], ["call mum at 7", A("2027-01-11", "19:00", "Call mum", {job: false})], ["Friday 7 Uhr Frühdienst", A("2027-01-15", "7:00", "Frühdienst")],
  ["how many days until the hand-in?", one({due: true})], ["when are the papers due?", one({due: true})], ["the report is due on Friday", r => act(r, {do: "task", title: "Report", date: "2027-01-15"})],
  ["I finished chapter two", one({finished: "chapter two"})], ["the laundry is done", one({finished: "laundry"})], ["Wäsche ist erledigt", one({finished: "Wäsche"})], ["I finished 2 rounds on rivers", r => act(r, {do: "log", what: "one", minutes: 40})],
  ["what do I have to read?", one({read: true})], ["open the calendar", one({go: "calendar"})], ["go to the reading list", one({go: "reading"})], ["show me my papers", one({go: "papers"})], ["show me Friday", one({show: "2027-01-15"})],
  ["I'll be home at 6 today", one({home: {date: "2027-01-11", end: 1080}})], ["bin um 6 wieder zu Hause", one({home: {date: "2027-01-11", end: 1080}})],
  ["swap Tuesday and Wednesday", one({swap: ["2027-01-12", "2027-01-13"]})], ["can I sleep in on Sunday?", one({wake: "2027-01-17"})],
  ["I want to work on Friday", one({workday: "2027-01-15"})], ["Ich arbeite am Freitag", one({workday: "2027-01-15"})], ["I work from home on Friday", r => act(r, {do: "place", place: "home", date: "2027-01-15"})],
  ["I want to work on rivers on Friday", r => r[0].make && r[0].make.paper === "one" && r[0].make.title === "Rivers"],
  ["It takes 45 minutes to get to work tomorrow", r => act(r, {do: "commute", minutes: 45, date: "2027-01-12"})], ["I drive tomorrow", r => act(r, {do: "mode", mode: "car", date: "2027-01-12"})], ["we are eating at 8 tonight", r => act(r, {do: "times", dinnerAt: 1200})],
  ["what?", one({help: true})], ["ok thanks", one({hello: "Any time."})], ["No, keep it", one({hello: "Fine."})],
  ["and on Friday too", A("2027-01-15", "9:00", "Dentist", {minutes: 30, there: 20, job: false}), F], ["also on Tuesday at 10", A("2027-01-19", "10:00", "Dentist"), F], ["again on the 28th", A("2027-01-28", "9:00", "Dentist"), F],
  ["30 minutes longer", r => one({exact: true, to: {longer: 30}})(r), F], ["9 to 11", r => one({exact: true})(r) && r[0].to.start === 540 && r[0].to.minutes === 120, F], ["make it private", r => one({exact: true, to: {job: false}})(r), F],
  ["and Friday at 10 the hairdresser", A("2027-01-15", "10:00", "Hairdresser"), F], ["and lunch with Mia on Saturday at 12", A("2027-01-16", "12:00", "Lunch with Mia"), F], ["delete my last appointment", r => r[0].cancel && r[0].exact, F]
];
/* the way home from work. G: he knows the usual pick-up time and on which days she is at work */
const G = {...E, names: ["Robin"], pickup: 1080, at: d => ["2027-01-11", "2027-01-12", "2027-01-14"].includes(d) ? "office" : "home"}, H = {...G, about};
const rule = want => r => r.length === 1 && act(r, {do: "always", ...want}), lift = (date, more) => r => act(r, {do: "ride", mode: "car", date, ...(more || {})}), noLift = date => r => act(r, {do: "ride", mode: "public", date});
const weekly = want => r => act(r, {do: "always"}) && JSON.stringify(r[0].actions[0].wait) === JSON.stringify(want);
const ways = [
  ["Robin does not pick me up from work until 18:00. Anything earlier than that and I have to take public transport, which is a minimum of 50 minutes.", rule({pickup: 1080, commutePublic: 50}), E],
  ["Robin doesn't pick me up before 18:00", rule({pickup: 1080}), E], ["Robin picks me up at 18:00", rule({pickup: 1080}), E], ["I get picked up at 6", rule({pickup: 1080}), E], ["From now on I get picked up at 17:30", rule({pickup: 1050}), G],
  ["I always get picked up at 18:00, before that I take the train, 50 minutes", rule({pickup: 1080, commutePublic: 50}), G], ["Nobody picks me up any more", rule({pickup: null}), G],
  ["Robin holt mich erst um 18 Uhr von der Arbeit ab. Vorher muss ich die Öffis nehmen, das dauert mindestens 50 Minuten", rule({pickup: 1080, commutePublic: 50}), E], ["Ich werde immer um 18 Uhr abgeholt", rule({pickup: 1080}), E],
  ["Public transport takes 50 minutes", rule({commutePublic: 50}), G], ["Mit den Öffis brauche ich 50 Minuten", rule({commutePublic: 50}), G], ["The way to work takes 45 minutes", rule({commute: 45}), G],
  ["dinner is always at 19:45", rule({dinner: 1185}), G], ["We always eat at 19:45", rule({dinner: 1185}), G], ["I always get up at 6:30", rule({wake: 390}), G], ["dinner at 19:45 today", r => act(r, {do: "times", dinnerAt: 1185}), G],
  ["I get picked up from work at 18:00. Before that I take public transport, 50 minutes.", rule({pickup: 1080, commutePublic: 50, wait: undefined}), E], ["I get picked up from work at 18:00. Before that I take public transport, 50 minutes.", rule({pickup: 1080, commutePublic: 50, wait: undefined}), G],
  ["Robin holt mich um 18 Uhr von der Arbeit ab. Vorher fahre ich mit den Öffis, 50 Minuten.", rule({pickup: 1080, commutePublic: 50, wait: undefined}), E], ["I always get picked up at 18:00. Before that I take the train, 50 minutes.", rule({pickup: 1080, commutePublic: 50, wait: undefined}), E],
  // the same every week
  ["I always wait for the car", rule({wait: "all"}), G], ["I always wait for Robin", rule({wait: "all"}), G], ["Robin always picks me up at 18:00", rule({pickup: 1080, wait: "all"}), E], ["I always wait for the car", one({pickup: "2027-01-11", wait: "all"}), E],
  ["On Mondays Robin picks me up", weekly({add: [1]}), G], ["Robin picks me up every Monday and Thursday", weekly({add: [1, 4]}), G], ["montags holt mich Robin ab", weekly({add: [1]}), G], ["On Mondays Robin picks me up at 18:00", weekly({add: [1]}), E], ["On Mondays Robin picks me up at 17:00", lift("2027-01-11", {at: 1020}), G],
  ["Robin doesn't pick me up on Mondays any more", weekly({drop: [1]}), G], ["On Mondays I take public transport home", weekly({drop: [1]}), G], ["I always take public transport home", rule({wait: "none"}), G], ["I always take public transport", rule({mode: "public"}), G], ["I always go by car", rule({mode: "car"}), G],
  // one day
  ["I want to get picked up on Thursday", lift("2027-01-14"), G], ["I'll wait for the car on Thursday", lift("2027-01-14"), G], ["I wait for Robin today", lift("2027-01-11"), G], ["I'm going home with Robin on Thursday", lift("2027-01-14"), G], ["Ich warte am Donnerstag auf Robin", lift("2027-01-14"), G], ["Ich fahre am Donnerstag mit Robin heim", lift("2027-01-14"), G],
  ["dinner at home with Robin on Thursday at 7", A("2027-01-14", "19:00", "Dinner at home with Robin"), G], ["wait for Robin to call on Thursday at 3", A("2027-01-14", "15:00", "Wait for Robin to call"), G], ["How long does public transport take?", one({clock: "home"}), G],
  ["I get picked up today", lift("2027-01-11"), G], ["Robin picks me up on Thursday", lift("2027-01-14"), G], ["Robin picks me up at 17:00", lift("2027-01-11", {at: 1020}), G], ["I'm getting picked up on Thursday at 5", lift("2027-01-14", {at: 1020}), G], ["Pickup at 17:00 today", lift("2027-01-11", {at: 1020}), G],
  ["I stay at work until 18:00 today", lift("2027-01-11"), G], ["I'm staying at work until I get picked up", lift("2027-01-11"), G], ["Robin holt mich am Donnerstag schon um 17 Uhr ab", lift("2027-01-14", {at: 1020}), G],
  ["Robin can't pick me up today", noLift("2027-01-11"), G], ["no pickup today", noLift("2027-01-11"), G], ["I'm taking the train home on Thursday", noLift("2027-01-14"), G], ["Ich fahre heute mit den Öffis heim", noLift("2027-01-11"), G], ["Robin kann mich heute nicht abholen", noLift("2027-01-11"), G],
  ["I get picked up today", one({pickup: "2027-01-11"}), E],
  ["Mia picks me up at 10 on Saturday", A("2027-01-16", "10:00", "Mia picks me up"), G], ["pick up the parcel at 5", A("2027-01-11", "17:00", "Pick up the parcel"), G], ["pick up the kids from school at 4 on Thursday", A("2027-01-14", "16:00", "Pick up the kids from school"), G],
  ["I leave work at 15:00 today", r => act(r, {do: "leave", at: 900, date: "2027-01-11"}), G], ["I'm leaving work at 4 on Thursday", r => act(r, {do: "leave", at: 960, date: "2027-01-14"}), G], ["Ich gehe heute um 15 Uhr nach Hause", r => act(r, {do: "leave", at: 900}), G], ["Feierabend um 16 Uhr", r => act(r, {do: "leave", at: 960}), G], ["I'm not going home before 5", r => act(r, {do: "leave", at: 1020}), G],
  ["I leave at 9 tomorrow", r => act(r, {do: "times", out: 540}), G], ["I have to leave work early on Thursday", one({leaves: "2027-01-14"}), G], ["the bus takes an hour today", r => act(r, {do: "commute", minutes: 60, date: "2027-01-11"}), G],
  ["I have the car on Thursday", r => act(r, {do: "mode", mode: "car", own: true, date: "2027-01-14"}), G], ["by car today", r => act(r, {do: "mode", mode: "car", own: undefined}), G], ["public transport today", r => act(r, {do: "mode", mode: "public"}), G],
  // right now, and questions
  ["I'm going home now", one({again: {loc: "out", to: "home"}}), G], ["I'm on my way home", one({again: {loc: "out", to: "home"}}), G], ["I'm on the bus", one({riding: "public"}), G], ["the bus is late, 15 minutes", r => act(r, {do: "late", minutes: 15}), G],
  ["when do I get picked up?", one({clock: "home", date: "2027-01-11"}), G], ["how do I get home on Thursday?", one({clock: "home", date: "2027-01-14"}), G], ["wann bin ich heute zu Hause", one({clock: "home"}), G], ["I'll be home at 6 today", one({home: {date: "2027-01-11", end: 1080}}), G],
  // not about her way home
  ["I'm at work today", r => act(r, {do: "place", place: "office"}), G], ["I left my umbrella on the bus", r => !r[0].sure, G], ["Robin is sick", r => !r[0].actions || r[0].actions[0].place !== "off", G], ["from 3 to 5 on Wednesday, visit at the harbour, 40 minutes by train", A("2027-01-13", "15:00", "Visit at the harbour", {there: 40}), G],
  ["The train takes 50 minutes", r => one({exact: true, to: {there: 50}})(r), H], ["it takes 45 minutes by public transport", r => one({exact: true, to: {there: 45, mode: "public"}})(r), H]
];
const answers = [
  ["title", "dentist", {title: "Dentist"}], ["title", "The dentist on Friday at 3", {title: "Dentist", date: "2027-01-15", start: 900}], ["title", "a call with Robin", {title: "Call with Robin"}], ["title", "never mind", {stop: true}],
  ["date", "Friday", {date: "2027-01-15"}], ["date", "on the 20th", {date: "2027-01-20"}], ["date", "20", {date: "2027-01-20"}], ["date", "tomorrow at 3", {date: "2027-01-12", start: 900}], ["date", "morgen", {date: "2027-01-12"}], ["date", "potato", null], ["date", "whenever", {any: true}],
  ["start", "3", {start: 900}], ["start", "10", {start: 600}], ["start", "at half past two", {start: 870}], ["start", "ten thirty", {start: 630}], ["start", "2 pm for an hour", {start: 840, minutes: 60}], ["start", "14:30", {start: 870}], ["start", "um drei", {start: 900}], ["start", "9 to 11", {start: 540, minutes: 120}], ["start", "any time", {any: true}], ["start", "in the afternoon", {start: 840}], ["start", "stop", {stop: true}],
  ["minutes", "an hour", {minutes: 60}], ["minutes", "90", {minutes: 90}], ["minutes", "2", {minutes: 120}], ["minutes", "one and a half hours", {minutes: 90}], ["minutes", "half an hour", {minutes: 30}], ["minutes", "until 4", {end: 960}], ["minutes", "eine Stunde", {minutes: 60}], ["minutes", "no idea", {any: true}],
  ["there", "20", {there: 20}], ["there", "none", {there: 0}], ["there", "it's online", {there: 0}], ["there", "half an hour", {there: 30}], ["there", "20 minutes by train", {there: 20}], ["there", "keiner", {there: 0}], ["there", "40 minutes", {there: 40}],
  ["loc", "at home", {loc: "home"}], ["loc", "on the way", {loc: "out"}], ["loc", "I'm at work", {loc: "base"}]
];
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
for (const [text, right, ctx] of [...chat, ...real.map(([x, f]) => [x, f, E]), ...more.map(([x, f, c]) => [x, f, c || E]), ...ways]) {
  let r, good = false;
  try { r = T.read(text, ctx || C); good = right(r); } catch (e) { r = e.stack; }
  if (!good) bad++;
  console.log((good ? "ok  " : "NO  ") + JSON.stringify(text) + (ctx && ctx.about ? " (about the dentist)" : "") + "  →  " + (typeof r === "string" ? r : JSON.stringify(r.map(x => ({...x, rest: undefined, cancel: x.cancel && x.cancel.map(short), move: x.move && x.move.map(short), next: x.next && x.next.map(short)})))));
}
for (const [want, text, right] of answers) {
  let r; try { r = T.answer(want, text, C); } catch (e) { r = e.stack; }
  const good = right === null ? r === null : r && typeof r === "object" && Object.keys(right).every(k => r[k] === right[k]);
  if (!good) bad++;
  console.log((good ? "ok  " : "NO  ") + want + "? " + JSON.stringify(text) + "  →  " + JSON.stringify(r));
}
console.log(bad ? bad + " wrong" : "all right"); process.exit(bad ? 1 : 0);
