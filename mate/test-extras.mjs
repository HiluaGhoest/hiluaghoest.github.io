import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from './progress.js';
import * as R from './rewards.js';
import * as E from './extras.js';
import * as X from './explain.js';
import * as M from './modes.js';

const Chess = new Function(readFileSync(new URL('./chess.js', import.meta.url), 'utf8') + '\nreturn Chess;')();
X.setChess(Chess);
const pack = JSON.parse(readFileSync(new URL('./puzzles.json', import.meta.url)));
const fresh = () => P.load(null);

// weeks
assert.equal(E.weekKey('2026-12-31'), '2026-12-28');
assert.equal(E.weekKey('2027-01-03'), '2026-12-28');
assert.equal(E.weekKey('2027-01-04'), '2027-01-04');
let s = fresh();
assert.equal(E.weekGoal(s), 100);
s.goal = 5;
s.log = { '2026-12-27': { n: 40 }, '2026-12-28': { n: 20 }, '2026-12-31': { n: 5 } };
assert.equal(E.weekCount(s, '2026-12-31'), 25);
assert.equal(E.payWeek(s, '2026-12-31'), true); assert.equal(s.xp, E.WEEK_XP);
assert.equal(E.payWeek(s, '2026-12-31'), false);

// themed week: same for everyone, pays once, keeps a badge
const w = E.event(fresh(), '2026-12-31');
assert.equal(E.event(fresh(), '2026-12-29').theme, w.theme);
s = fresh(); s.goal = 15;
let paid = 0;
for (let i = 0; i < 20; i++) paid += E.eventSolve(s, [w.theme], '2026-12-31') ? 1 : 0;
assert.equal(paid, 1); assert.equal(s.xp, E.EVENT_XP); assert.equal(s.badges.length, 1); assert.equal(s.week.n, E.eventGoal(s));

// recap
s = fresh(); s.log = { '2026-12-30': { n: 3 }, '2026-12-31': { n: 2 } };
for (let i = 0; i < 3; i++) E.noteMonth(s, { themes: ['fork'], id: 'a' + i, rating: 900 + i }, i > 0, '2026-12-31');
assert.deepEqual(E.recap(s, '2026-12'), { month: '2026-12', puzzles: 5, days: 2, best: { theme: 'fork', right: 2, tried: 3 }, hardest: 902 });
assert.equal(E.recap(s, '2026-11').puzzles, 0);

// choosing one of three: unlocks just that one, once
s = fresh(); s.xp = 3700;
assert.deepEqual(E.pending(s), [1000, 3620]);
const three = E.options(s, 1000);
assert.equal(three.length, 3);
assert(three.every(p => p.xp > 3700 && R.lockedAt(s, p.type, p.key)));
assert.equal(new Set(three.map(p => p.type)).size, 3);
assert(E.choose(s, 1000, three[1])); assert(!E.choose(s, 1000, three[0]));
assert.equal(R.lockedAt(s, three[1].type, three[1].key), 0); assert(R.lockedAt(s, three[0].type, three[0].key));
assert.deepEqual(E.pending(s), [3620]);
assert(!E.options(s, 3620).includes(three[1]));
s.xp = 80000; assert.deepEqual(E.pending(s), []);

// training sets
s = fresh();
s.sets.fork = E.newSet(pack, 'fork', 1200);
assert.equal(s.sets.fork.ids.length, E.SET_SIZE); assert.equal(new Set(s.sets.fork.ids).size, E.SET_SIZE);
const run = M.setRun(pack, s.sets.fork);
assert.equal(run.next()[0], s.sets.fork.ids[0]);
let lap = null;
for (let i = 0; i < E.SET_SIZE; i++) lap = E.setAnswer(s, 'fork', i !== 0, 10, '2026-12-31');
assert.equal(lap.clean, 29); assert.equal(lap.record, true); assert.equal(lap.xp, E.SET_XP);
assert.equal(s.sets.fork.at, 0); assert.equal(s.sets.fork.runs, 1);
for (let i = 0; i < E.SET_SIZE; i++) lap = E.setAnswer(s, 'fork', true, 20, '2026-12-31');
assert.equal(lap.record, true); assert.equal(lap.xp, 0, 'paid once a day'); assert.equal(s.sets.fork.best.clean, 30);

// feats and remembered positions
s = fresh(); s.count = {};
const fen = '4k3/1r6/8/3N4/8/8/8/4K3 w - - 0 1';
assert.equal(E.pieceAt(fen.split(' ')[0], 'd5'), 'N'); assert.equal(E.pieceAt(fen.split(' ')[0], 'b7'), 'r'); assert.equal(E.pieceAt(fen.split(' ')[0], 'c5'), '');
E.feats(s, { themes: ['fork'], fen, line: ['d5c7'], clean: true, review: false, seconds: 130, rating: 1200 });
assert.deepEqual(s.count, { knightfork: 1, slow: 1, giant: 1 });
E.feats(s, { themes: ['backRankMate'], fen, line: ['b7b8n'], clean: false, review: true, seconds: 1, rating: 500 });
assert.deepEqual(s.count, { knightfork: 1, slow: 1, giant: 1 });
const won = R.award(s, '2026-12-31');
E.remember(s, won, fen, 'Nc7+'); E.remember(s, won, 'other', 'x');
assert.equal(s.moments.knightfork.fen, fen);

// threats
assert.equal(X.passFen('4k3/8/8/8/8/8/4q3/4K3 w - - 0 1'), null, 'in check');
const quiet = '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1';
const mate = X.threat(quiet, { mate: 1, pv: ['d1d8'] });
assert.equal(X.threatWords(mate), 'It threatens Rd8#, which is checkmate.');
assert.equal(X.threatWords(mate, false), 'It threatens checkmate.');
const free = X.threat('3r3k/6pp/8/8/8/8/6PP/3R2K1 w - - 0 1', { mate: null, pv: ['d1d8'] });
assert(free === null || free.won.includes('r'));
assert.equal(X.threat(quiet, { mate: null, pv: ['h2h3'] }), null);
const info = X.withThreat({ sentences: ['It is a quiet move that improves your position.'] }, mate, false);
assert.deepEqual(info.sentences, ['It threatens checkmate.']);
const v = X.sharpen({ kind: 'miss', line: ['a7a6'], sentences: ["Black's best answer is a6.", 'After that the game is about even. There is a stronger move.'] }, { wanted: mate });
assert.match(v.sentences.join(' '), /right move threatens checkmate/);
const i = X.sharpen({ kind: 'miss', line: ['d1d8'], sentences: ['Rd8.'] }, { ignored: mate });
assert.match(i.sentences[1], /already threatening/);
// replay of a solved line
const steps = X.replay({ fen: quiet, ucis: ['d1d8'], me: 'w' });
assert.match(steps[0].say, /checkmate in one move/); assert.equal(steps[1].say, 'Your rook moves. Checkmate.'); assert.equal(steps[1].bar, 96); assert.equal(steps[1].rings.length, 1);
assert(steps.length >= 4); assert.match(steps[2].say, /^Checkmate/);
for (const [, fen, moves] of Object.values(pack).flatMap(l => l.filter((_, i) => i % 40 === 0))) {
  const [setup, ...sol] = moves.split(' '), g0 = new Chess(fen);
  g0.move(X.toMove(setup));
  const beats = X.replay({ fen: g0.fen(), ucis: sol, me: g0.turn(), themes: [] });
  assert(beats.length > sol.length);
  for (const b of beats) { assert(b.say && !/undefined|\[object|[KQRBN]x?[a-h][1-8]|O-O/.test(b.say), b.say); assert(b.arrows.every(a => a[0] && a[1]) && b.rings.every(Boolean)); }
}
// replay of a queen thrown away: why first, then the move, then what it cost
const before = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3';
const g2 = new Chess(before); g2.move('Qxe5+');
const bad = X.replay({ fen: g2.fen(), ucis: ['c6e5'], me: 'w', before, uci: 'h5e5', sentences: ['Black plays Nxe5, taking your queen.', 'You end up giving a queen for only a pawn.'] });
assert.deepEqual(bad.map(x => x.say), ['Look: your queen can now be taken.', 'Their knight takes your queen.', 'You end up giving a queen for only a pawn.']);
assert.deepEqual(bad[0].arrows, [['c6', 'e5', 'bad']]);
assert.equal(bad[0].words, 'You have won a pawn.'); assert.equal(bad[1].words, 'You have lost a queen for a pawn.');
assert(bad[1].bar < bad[0].bar); assert.deepEqual(bad[2].rings, ['e5']);
for (const x of bad) assert.doesNotMatch(x.say + x.words, /[a-h][1-8]|O-O/);
console.log('extras ok');
const spotRun = M.spot(fresh(), pack);
assert(spotRun.next()[0]); assert.equal(spotRun.hud(), 'Defend 1 of 5');
for (let i = 0; i < 5; i++) spotRun.result(true);
assert(spotRun.over());
console.log('spot ok');
