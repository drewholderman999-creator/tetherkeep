# Tetherkeep

A turn-based pixel dungeon crawl powered by your workouts, sleep and meals. It runs in a phone browser, with no account and no server. Everything you enter stays in that browser.

You create a character, set your goals and weekly schedule, and log each day. Four habits (strength, cardio, rest, nutrition) feed four stats, and the lowest one counts extra, so skipping any habit entirely keeps the bosses locked. A season lasts four weeks.

## Run it locally

    python -m http.server 8767 --bind 127.0.0.1

Then open http://localhost:8767/

## Files

- `engine.js`: rules, scoring, enemies and battles. No page code.
- `art.js`: the pixel art, including the customizable hero.
- `finds.js`: daily finds, the weekly campfire, companions and the reminder. `reminders/` holds its calendar files.
- `app.js`, `style.css`, `index.html`: the screens.
- `sw.js`, `manifest.webmanifest`, `icons/`: home screen install and offline play.
- `dev/tests.html`: rule checks and simulated seasons.
- `dev/harness.html?today=2027-01-11T09:00`: the game on a chosen date. Add `&reset` to clear the save.

Tetherkeep isn't medical advice.
