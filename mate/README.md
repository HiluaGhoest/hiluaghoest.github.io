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
| app.js | Board, moves, settings, navigation |
| screens.js | Home, practice, skill path, trophies, insights |
| art.js | Coach skins, icons, topic pictures and medals, drawn as SVG |
| looks.js, pieces.js | Boards, textures and piece drawings |
| progress.js | Rating, streaks, speed bonus, mistake schedule, per-theme record |
| rewards.js | Skill path unlocks, daily quests, achievements |

No LLM is used: every sentence comes from the engine and the code.

## Tests
`node test-progress.mjs`, `node test-rewards.mjs` and `node test-explain.mjs` (every solution move, a few minutes; `STEP=40` for a quick run).

## Licences
Stockfish is GPLv3: if you publish the app, keep its licence text (CREDITS.txt) and keep your source available.
Pieces: see CREDITS.txt (Staunty, Maestro and California are non-commercial: remove them before selling the app). chess.js: BSD. Nunito: OFL. Puzzles: Lichess, CC0.
