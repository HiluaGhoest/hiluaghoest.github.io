# Mate in One

Offline chess puzzles with a coach that explains why a move works or fails.

## Put it on your phone
A phone only installs a web app served over **https**, so host this folder once:

1. Create a GitHub repository and upload everything in this folder.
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
| coach.js | Optional on-device LLM that only rewords the facts |
| speech.js | Reads explanations aloud with the phone's offline voices |
| app.js | Screen, moves, progress |

The LLM never judges the chess. Its text is discarded if it names a square, move or piece idea that is
not in the facts. That check cannot catch every wrong sentence, so "Show plain facts" stays available.

## Tests
`node test/explain.test.mjs` (every solution move, a few minutes; `STEP=40` for a quick run) and
`node test/coach.test.mjs`.

## Licences
MIT applies to my code. 
Files in mate/vendor/ keep their own licences. Stockfish is GPLv3, source: https://github.com/nmrugg/stockfish.js
Pieces: Cburnett, CC BY-SA 3.0. chess.js: BSD. WebLLM: Apache 2.0. Nunito: OFL. Puzzles: Lichess, CC0.
