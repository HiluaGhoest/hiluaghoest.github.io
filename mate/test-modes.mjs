import assert from 'assert';
import fs from 'fs';
import * as P from './progress.js';
import * as M from './modes.js';
import * as R from './rewards.js';
const pack = JSON.parse(fs.readFileSync(new URL('./puzzles.json', import.meta.url)));
for (const t of Object.keys(P.THEMES)) assert(M.LESSONS[t] && pack[t], t);

// placement climbs for right answers, falls for wrong ones, and ends after five
let s = P.load(null); s.rating = 800;
let run = M.placement(s, pack);
while (!run.over()) { const p = run.next(); assert(Math.abs(p[3] - s.rating) <= 600); run.result(true); }
assert.equal(run.count, 5); assert.equal(s.rating, 1575);
s.rating = 500; run = M.placement(s, pack); while (!run.over()) { run.next(); run.result(false); } assert.equal(s.rating, 400);

run = M.lesson(s, pack, 'fork');
const ids = []; while (!run.over()) { const p = run.next(); ids.push(p[0]); assert(p[3] < 1200); run.result(true); }
assert.equal(new Set(ids).size, 3);

assert.equal(M.dailyPick(pack, '2027-01-01')[0], M.dailyPick(pack, '2027-01-01')[0]);
assert.equal(new Set(['01', '02', '03', '04', '05'].map(d => M.dailyPick(pack, `2027-01-${d}`)[0])).size, 5);
assert.match(M.shareText('2027-01-01', { seconds: 72, clean: true }), /first try in 1:12/);

run = M.gauntlet(s, pack);
for (const ok of [true, true, false, true, false, false]) { assert(!run.over()); run.next(); run.result(ok); }
assert(run.over()); assert.equal(run.score, 3);

for (const foe of M.RIVALS) {
  run = M.rival(s, pack, foe.key);
  let n = 0; while (!run.over()) { assert(run.next()[4].split(' ').some(t => foe.themes.includes(t))); run.result(true); n++; }
  assert(run.won()); assert.equal(n, foe.hp);
  assert.equal(R.PATH.find(p => p.key === foe.key && p.type === 'mascot').xp, foe.xp);
}

// coaches: locked until beaten, and kept by people who already had them
s = P.load(null); s.xp = 40000; M.seedRivals(s); assert(s.beaten.onyx);
s = P.load(null); s.xp = 6500; M.seedRivals(s); assert(s.beaten.warlord && s.beaten.engine && !s.beaten.revenant);
s = P.load(null); M.seedRivals(s); s.xp = 36000; M.seedRivals(s);
assert.equal(R.lockedAt(s, 'mascot', 'warlord'), 1600); assert.equal(R.lockInfo(s, 'mascot', 'warlord').short, 'Rival match');
s.beaten.warlord = true; assert.equal(R.lockInfo(s, 'mascot', 'warlord'), null);
assert(!R.crossed(0, 40000).some(p => p.key === 'engine'));

// freezes cover short gaps and are earned every seven days
s = P.load(null);
for (let i = 1; i <= 7; i++) P.countSolve(s, `2027-03-0${i}`);
assert.equal(s.freezes, 1);
P.rollDay(s, '2027-03-09'); assert.equal(s.dayStreak, 7); assert.equal(s.freezes, 0); assert.deepEqual(s.frozen, ['2027-03-08']);
assert.equal(P.days(s, 2, '2027-03-09')[0].frozen, true);
P.countSolve(s, '2027-03-09'); assert.equal(s.dayStreak, 8);
P.rollDay(s, '2027-03-12'); assert.equal(s.dayStreak, 0);

// mastery, nemesis and memory
s = P.load(null);
const seen = [];
for (let i = 0; i < 24; i++) { P.record(s, ['pin'], null); seen.push(...M.outcome(s, ['pin'], true, '2027-03-01').crowns.map(c => c[1])); }
assert.deepEqual(seen, [1, 2, 3]); assert.equal(M.crown(s, 'pin'), 3);
for (let i = 0; i < 6; i++) { P.record(s, ['fork'], 'material'); M.outcome(s, ['fork'], false, '2027-03-01'); }
assert.equal(M.nemesis(s, '2027-03-01').theme, 'fork');
assert.match(M.greetingMemory({ ...s, lastDay: '2027-03-01' }, '2027-03-02'), /Fork caught you 6 times/);
let news; for (let i = 0; i < 8; i++) news = M.outcome(s, ['fork'], true, '2027-03-02');
assert.equal(news.beaten, 'fork'); assert.equal(s.xp, 200); assert.equal(s.nemesis, null); assert.equal(M.nemesis(s, '2027-03-03'), null);
assert.match(M.greetingMemory({ ...s, lastDay: '2027-02-20' }, '2027-03-02'), /10 days away/);
console.log('modes ok');

// a beginner's first placement puzzles are one move long
{
  const s = P.load(null); s.rating = 500;
  for (let i = 0; i < 40; i++) assert.equal(M.placement(s, pack).next()[2].split(' ').length, 2);
}
