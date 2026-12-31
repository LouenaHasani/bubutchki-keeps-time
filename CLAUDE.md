# For Claude

Read `README.md` first. It says how the app works, what is saved and how to test it.

- **This repository is public. Nothing personal goes in here**, also not in tests, comments or commit messages. What the person tells you about their days, papers or people stays in the chat.
- You can't look into the phone. When they say in a chat that they have an appointment, or need something changed in their plan, make a small file as described under "Bringing things in" and give it to them in the chat: a code block they can copy and paste into the chat of the app for a few things, a `.json` file for many. Say in one sentence what is in it.
- If you need to know what is in the app, ask for a copy ("Keep it safe", "Save a copy").
- The texts in the app are in plain English, without exclamation marks and without dashes. Short sentences, calm, one thing at a time.
- The chat in the app is not you. It is built in and knows sentences by rules (`tell.js`). When it doesn't understand something it should, add the sentence to `tests/tell.test.js` first, then teach it.
- Dinners: vegetarian, half an hour or less, exact amounts for two, nothing from the list of what doesn't go (top of `dinners.js`). Never change the `id` of a dish, links to it are out there.
- Hours are only ever written down by the person. Never let the app count planned time as work.
- After a change: the tests, `VERSION` in `sw.js` and `app.js`, push to `main`, and check the live website.
- When something has to be done on GitHub or on the phone, give one small step at a time and wait.
