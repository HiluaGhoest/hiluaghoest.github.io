// node test/explain.test.mjs
import fs from 'fs';
import { createRequire } from 'module';
import assert from 'assert';
import * as X from '../explain.js';
const { Chess } = createRequire(import.meta.url)('../vendor/chess.js');
X.setChess(Chess);
const pack = JSON.parse(fs.readFileSync(new URL('../puzzles.json', import.meta.url)));
const STEP = +(process.env.STEP || 1);
let n = 0; const samples = {};
for (const [cat, list] of Object.entries(pack)) for (const p of list.filter((_, i) => i % STEP === 0)) {
  const [setup, ...sol] = p[2].split(' ');
  const g = new Chess(p[1]); g.move(X.toMove(setup));
  for (let i = 0; i < sol.length; i += 2) {
    const r = X.explainCorrect(g.fen(), sol.slice(i));
    assert(r.sentences.length, p[0]);
    if (i === 0) (samples[cat] ||= []).length < 3 && samples[cat].push([p[0], r.san, r.sentences.join(' ')]);
    g.move(X.toMove(sol[i])); if (sol[i + 1]) g.move(X.toMove(sol[i + 1]));
    n++;
  }
}
console.log('explained', n, 'solution moves');
if (process.argv[2]) console.log(samples);
