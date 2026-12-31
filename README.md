# Bubutchki Keeps Time

A day planner with Bubutchki the cat. He plans every minute from getting up to lights out, says what to do now, for how long and what comes next, and moves the rest of the day when something takes longer. The golden disc behind him gets smaller with the time that is left.

- The app: `https://louenahasani.github.io/bubutchki-keeps-time/`
- Getting it on the phone: `https://louenahasani.github.io/bubutchki-keeps-time/#install`
- One recipe with its shopping list, for whoever cooks: `https://louenahasani.github.io/bubutchki-keeps-time/recipe.html#shakshuka`

It works in any browser, can be added to the home screen like an app, and works without internet.

## What is public and what isn't

**This repository and the website are public. They hold the empty app and nothing else.** Papers, texts, appointments, hours and notes are only on the phone that uses the app (in the browser's `localStorage`). There is no account and no server, and the app can't send anything: the Content-Security-Policy in `index.html` only allows its own files.

**Never put anything personal in here:** no names, no appointments, no titles of papers, no real days or places, not in the code, not in the tests, not in a commit message. The examples in `tests/` are made up. `node tools/check.mjs` looks for the obvious slips.

A phone keeps the app on the home screen and the same page in the browser apart. Whoever deletes the app from the home screen deletes what is in it. That is what the page "Keep it safe" is for: it saves everything in one file and brings it back.

## The pages

At the bottom, on every page: Home (what is now and what comes next), Calendar (a month, and every day with its plan), Chat, Reading, Papers. In the menu at the top right, with a line that says what is behind each: Dinner, Shopping list, Work list, Set up, Keep it safe, How it works.

Every page also opens on a new phone with nothing in it. Then a card on top says that the things of the person are not in there yet.

**The chat** is not an AI. `tell.js` knows sentences by rules, `app.js` (part 7) does what was understood and asks for what is missing: which day, what time, how long, how far. The talk is kept on the phone (`bubutchki-keeps-time-talk`, the last 80 messages). A new kind of sentence belongs into `tell.js` (what it gives back is listed at the top) and needs an example in `tests/tell.test.js`.

**The way home from work:** when somebody comes with the car at a certain time (`pickup`), everything before that is public transport. He plans the early way home. Waiting for the car is a choice for one day, or for a weekday (`waitDays`): then work and papers happen at work until it comes. The rules are in `ways` in `plan.js`.

**His looks** follow the day. In free time and before the start he lives his own quiet day. His eyes are open while he is awake, in calm moments he slowly closes them now and then, and when he is asleep a tap wakes him for a moment.

If a page ever stumbles, the others still work, and the page offers a button that copies what happened. That text is meant for a chat with Claude.

**Dinner:** every evening has four ideas, always a big salad and always something quick. A dish that was chosen is off the list until the last hand-in. The rules are in `dinners.js`, below the dishes. Sending opens the share window of the phone with a link to `recipe.html`, which only holds the name of the dish, or with a PDF that `pdf.js` writes on the phone.

## Files

| | |
|---|---|
| `plan.js` | works out the days. No page needed: `node tests/show.js 2027-01-14` prints one |
| `words.js` | everything he says for each part of the day, what he looks like (`look`, and `own` for the times without a plan), and tasks in small pieces |
| `dinners.js` | more than fifty dinners, which four of them a day gets, and the shopping list |
| `recipe.html`, `recipe.js` | one recipe with its shopping list, to send to somebody who doesn't have the app |
| `pdf.js` | the same recipe as a PDF. `fonts/pdf-*.ttf` and `icons/dinner.jpg` are only for that |
| `tell.js` | understands sentences in English and German, also spoken ones and ones with typing mistakes |
| `store.js` | saves on the phone |
| `feel.js` | bells, vibration and his purr |
| `app.js` | the pages, the chat, copies, the start |
| `sw.js` | keeps the app working without internet, and brings new versions |

No build step and nothing to install. Everything is plain HTML, CSS and JavaScript.

## After a change

1. `node tests/plan.test.js`, `node tests/tell.test.js`, `node tests/dinners.test.js`, `node tests/words.test.js` and `node tools/check.mjs`
2. Change `VERSION` in `sw.js` and in `app.js` (the same date, with a letter for a second one that day).
3. Push to `main`. The website follows after about a minute. The app notices the new version when it is opened again and shows a card with "Show it". What is saved on the phone stays.

If something in the saved data has to look different from now on, let `store.js` turn the old form into the new one when it reads it. There is no other way to reach what is on a phone.

## What is saved

`Store.docs()` gives everything as one object with a path for each part. Dates are `"2027-01-14"`, times `"14:30"`, lengths are minutes.

| Path | What is in it |
|---|---|
| `papers/<id>` | `name, short, goal` (hours), `handIn, order, question, doc` (link), `more` (a note under the literature), `words` (other names for it, so he understands them) |
| `steps/<id>` | `paper, title, detail` (how to begin), `kind` (`plan`, `read`, `write`, `revise`, `sources`), `hours, order, done, gone` |
| `reading/<id>` | `paper, author, year, title, what` (which part), `minutes` (one sitting), `parts, partsRead, link, why, where, cite, rank` (the smallest is read first), `state` (`open`, `read`, or `ref`: only in the bibliography), `used` |
| `appointments/<id>` | `paper` (its id, when it is time that is fixed for a paper), `title, date, start, minutes, there, back` (minutes on the way, 0 when it is online or on the spot; `back` only when it is different), `mode` (`public` or `car`), `job` (false: private), `place, note, weekly, skip` (dates left out), `until`. `clock` and `clocks` belong to the stopwatch |
| `tasks/<id>` | `title, minutes, dread` (0 to 3), `area` (`job` or `home`), `due` (job), `date` or `every` (home, 0 is Sunday), `doneOn` (dates it is left out), `steps: [{t, m, done}], order, done` |
| `log/<id>` | `what` (a paper's id or `job`), `date, minutes, note`. Only hours somebody wrote down. Never planned ones, never breaks |
| `days/<date>` | `place` (`office`, `home`, `else`, `off`), `placeName, travel` (minutes to that other place), `commute` (minutes to work, only when they are different on this day), `modeThere, modeBack` (`car` or `public`; for somebody who gets picked up, `modeBack: "car"` is waiting for the car and `"public"` is going earlier), `pickup` (minutes since midnight, another pick-up time on this day), `leave` (minutes since midnight, wants to leave work then), `own` (has the car all day), `work` (minutes), `sets` (hours for the papers), `only` (a paper's id: the other one gets its time on other days), `light`, `wake, out, dinnerAt, sleep` (minutes since midnight, only when they are different on this day), `without` (`language`, `home`), `dinner` (a dish's id, or `order-in`, `eat-out`, `leftovers`), `again` (the dish is back on the list). `plan`, `asked`, `ideas`, `passed`, `sent` and `got` belong to the app |
| `shopping/<id>` | `t, done`: things on the shopping list that don't belong to a dinner |
| `settings/main` | everything that is different from `DEFAULTS` in `plan.js`, and `cook`. The ways to work: `commuteMode` (`car` or `public`), `commute` (minutes by car), `commutePublic` (minutes by public transport, the same as `commute` when it isn't there), `pickup` (minutes since midnight: from then on somebody comes with the car), `waitDays` (weekdays on which the person always waits for that, 0 is Sunday) |

## Bringing things in

The app reads two kinds of files, under "Keep it safe" or pasted into the chat.

Everything, like the copies it makes itself:

```json
{"app": "bubutchki-keeps-time", "kind": "all", "at": "2027-01-04T06:00:00Z", "docs": {"papers/one": {"name": "Rivers"}}}
```

A few changes, for example new appointments:

```json
{"app": "bubutchki-keeps-time", "kind": "some", "say": "Two appointments are in.", "ops": [
  {"put": "appointments/a1", "data": {"title": "Print shop", "date": "2027-01-14", "start": "14:30", "minutes": 90, "there": 25}},
  {"patch": "appointments/a0", "data": {"start": "11:00"}},
  {"del": "tasks/t1"}
]}
```

`put` adds something new and never replaces what is already there, `patch` changes the fields it names (`null` takes one away), `del` removes. `say` is what he answers. One tap on Undo takes all of it back.

## Sound, screen readers, size

Every sound is made in the browser, except his purr, which is a real cat's (`purr.mp3`, the same as in Bubutchki's Kitchen). He can only ring while he is open on the screen: a website on the home screen can't wake a locked phone.

Every page starts at its title, every part has a heading, the seconds are not read out, and whatever begins next is announced. Everything can be reached with the keyboard, everything you can tap is at least 44 pixels high, nothing moves for people who turned off motion, and "Larger text" in the menu makes everything a quarter bigger.

Fonts: Atkinson Hyperlegible and Fredoka (SIL Open Font License, see `fonts/`).
