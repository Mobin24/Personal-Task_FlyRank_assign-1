# Daily tasks and streaks

A small web app for daily tasks. Tick tasks off, build a streak, and recover one missed day a week. It is plain HTML, CSS and JavaScript with no build step, made for the FlyRank Front-end AI Engineering track.

## What it does

- Add, rename, delete and tick off daily tasks, with undo after a delete
- Count the current and best streak
- Recover yesterday if you missed one day (once every 7 days)
- Show the last 28 days
- Light and dark mode
- Save everything in the browser with localStorage

## Run it

```bash
git clone https://github.com/Mobin24/Personal-Task_FlyRank_assign-1.git
cd Personal-Task_FlyRank_assign-1
python3 -m http.server 8000
```

Open http://localhost:8000. The 3D demo needs a server; the other pages also open directly as files.

Run the tests with Node 20 or newer: `node --test`

## Structure

| Path | What it holds |
|---|---|
| `js/logic.js` | Task and streak rules, with no page code, so they can be tested |
| `js/app.js` | Connects the rules to the page |
| `tests/logic.test.js` | 12 tests for streaks, recovery, validation and broken saved data |
| `demos/button/` | Button that shows idle, loading, success, error and disabled states |
| `demos/hero/` | Fullscreen fragment shader hero |
| `demos/rack/` | 3D server rack |
| `vendor/` | three.js r170 (MIT licence) |
| `docs/AI_WORKFLOW.md` | How AI was used |

## Demo notes

**Button.** Hover takes 140 ms and label changes take 220 ms. The reasons are written on the page.

**Shader hero.** It uses `u_time`, `u_resolution` and `u_mouse`. The pixel ratio is capped at 1.5 and drawing stops when the tab is hidden. With reduced motion on, it shows one still frame until you press Play motion.

**3D rack.** Pull out a server, change the finish, turn the rack, or simulate a fault. The rack is built from boxes, so there is no model file. three.js is about 690 KB before compression and loads only when the scene is on screen. Frames are drawn only while something moves. With reduced motion or data saver on, visitors see a drawing and choose whether to load 3D. With more time I would add live data from a real health check.

## Known limits

- Tasks stay in one browser. There is no account or sync.
- There is no offline mode yet.

## AI use

Claude wrote most of this code. See [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md).

## Licence

MIT
