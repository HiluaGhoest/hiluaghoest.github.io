# Knightwise

Offline chess puzzles with a coach that explains why a move works or fails.

## Put it on your phone
A phone only installs a web app served over **https**, so host this folder once:

1. Create a GitHub repository and upload every file in this folder. There are no subfolders, and the count stays under GitHub's limit of 100 files per upload.
2. Repository Settings > Pages > Deploy from a branch > `main`, `/ (root)`.
3. Open the Pages address on your phone while online and wait for Settings (⚙) to say it is saved.
4. Android Chrome: menu > Add to Home screen / Install app. iPhone Safari: Share > Add to Home Screen.

On a computer: `python3 -m http.server 8000`, then open http://localhost:8000. Opening index.html directly will not work.

**After changing any file, bump `VERSION` in sw.js**, or phones keep the old copy.

## How the explanations work
| File | Job |
|---|---|
| explain.js | Computes the facts: mate, fork, pin, skewer, discovered attack, material lost |
| engine.js | Stockfish (lite, single thread) finds the reply to a wrong move |
| speech.js | Reads explanations aloud with the phone's offline voices |
| app.js | The puzzle: moves, explanations, rewards and navigation |
| board.js | Drawing the board, piece slides and arrows |
| settings.js | The settings dialog, reading voice and test mode |
| base.css, screens.css, game.css | Tokens and building blocks; the tabs; the puzzle screen and dialogs |
| effects.css, style.css, rewards.css | Coach, trail and board effects; home and Style; unlockable looks |
| screens.js | Home, practice, skill path and the You tab (trophies and insights) |
| art.js | Coach skins, icons, topic pictures and medals, drawn as SVG |
| style.js | The Style screen and the player card |
| looks.js, pieces.js | Every cosmetic's catalog, boards, textures and piece drawings |
| picker.js | The Custom board's color picker |
| persona.js | Each coach's personality and lines |
| sound.js | Sound packs and finisher sounds, synthesized (no audio files) |
| effects.js | Checkmate finishers and move trails |
| economy.js | Daily plans and what every solve, goal, quest and week is worth |
| haptics.js | Every vibration pattern, and which one wins when two happen at once |
| extras.js | Weekly goal, themed weeks, monthly recap, pick-a-reward stops, training sets and the trophies that teach |
| modes.js | Placement, lessons, training sets, threat spotting, daily puzzle, gauntlet, rival matches, mastery, nemesis and the coach's memory |
| progress.js | Rating, streaks, speed bonus, mistake schedule, per-theme record |
| rewards.js | Skill path unlocks, trophy rewards, daily quests, achievements |

## Adding things
- A coach: draw it in art.js (`SKIN`, `SKINS`, `FX`) and give it a `trait` and lines for every event in persona.js.
- A reward: add the choice to its list, then one row in `TROPHY_REWARDS` or `PATH` in rewards.js. Anything not listed there is free.

No LLM is used: every sentence comes from the engine and the code.

## Tests
`node test-modes.mjs`, `node test-progress.mjs`, `node test-rewards.mjs`, `node test-persona.mjs`, `node test-extras.mjs`, `node test-haptics.mjs`, `node test-economy.mjs` and `node test-explain.mjs` (every solution move, a few minutes; `STEP=40` for a quick run).

## Licences
Stockfish is GPLv3: if you publish the app, keep its licence text (CREDITS.txt) and keep your source available.
Pieces: see CREDITS.txt (Staunty, Maestro, California, Cardinal, Gioco and Horsey are non-commercial: remove them before selling the app or adding ads). chess.js: BSD. Nunito: OFL. Puzzles: Lichess, CC0.

## Testing
Settings > Testing, enter `unlockall` to open every cosmetic and trophy. Your real progress is set aside and comes back with "Leave test mode".
