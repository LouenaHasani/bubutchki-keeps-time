# Bubutchki Keeps Time

A day planner with Bubutchki the cat. He plans every minute from getting up to lights out, says what to do now, for how long and what comes next, and moves the rest of the day when something takes longer. The golden disc behind him gets smaller with the time that is left.

- The app: `https://louenahasani.github.io/bubutchki-keeps-time/`
- Getting it on the phone: `https://louenahasani.github.io/bubutchki-keeps-time/#install`

It works in any browser, can be added to the home screen like an app, and works without internet.

## What is public and what isn't

**This repository and the website are public. They hold the empty app and nothing else.** Papers, texts, appointments, hours and notes are only on the phone that uses the app (in the browser's `localStorage`). There is no account and no server, and the app can't send anything: the Content-Security-Policy in `index.html` only allows its own files.

**Never put anything personal in here:** no names, no appointments, no titles of papers, no real days or places, not in the code, not in the tests, not in a commit message. The examples in `tests/` are made up. `node tools/check.mjs` looks for the obvious slips.

A phone keeps the app on the home screen and the same page in the browser apart. Whoever deletes the app from the home screen deletes what is in it. That is what the page "Keep it safe" is for: it saves everything in one file and brings it back.

## Files

| | |
|---|---|
| `plan.js` | works out the days. No page needed: `node tests/show.js 2027-01-14` prints one |
| `words.js` | everything he says for each part of the day, and tasks in small pieces |
| `dinners.js` | the dinner ideas, vegetarian and with lots of vegetables |
| `tell.js` | understands sentences in English and German |
| `store.js` | saves on the phone |
| `feel.js` | bells, vibration and his purr |
| `app.js` | the pages, the talk with him, copies, the start |
| `sw.js` | keeps the app working without internet, and brings new versions |

No build step and nothing to install. Everything is plain HTML, CSS and JavaScript.

## After a change

1. `node tests/plan.test.js`, `node tests/tell.test.js` and `node tools/check.mjs`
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
| `appointments/<id>` | `title, date, start, minutes, there, back` (minutes on the way, 0 when it is online or on the spot; `back` only when it is different), `mode` (`public` or `car`), `job` (false: private), `place, note, weekly, skip` (dates left out), `until`. `clock` and `clocks` belong to the stopwatch |
| `tasks/<id>` | `title, minutes, dread` (0 to 3), `area` (`job` or `home`), `due` (job), `date` or `every` (home, 0 is Sunday), `steps: [{t, m, done}], order, done` |
| `log/<id>` | `what` (a paper's id or `job`), `date, minutes, note`. Only hours somebody wrote down. Never planned ones, never breaks |
| `days/<date>` | `place` (`office`, `home`, `else`, `off`), `placeName, travel, modeThere, modeBack, work` (minutes), `sets` (hours for the papers), `light, dinner`. `plan` and `asked` belong to the app |
| `settings/main` | everything that is different from `DEFAULTS` in `plan.js`, and `cook` |

## Bringing things in

The app reads two kinds of files, under "Keep it safe" or pasted into "Tell him".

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
