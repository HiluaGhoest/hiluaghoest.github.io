import assert from 'node:assert';
const S = await import('./shards.js');
const fresh = (goal = 100) => ({ goal, today: 0 });
const solve = (s, themes, day = 'a', r) => { s.today++; return S.solved(s, themes, day, r); };
const mates = ['mate', 'mateIn1'], fork = ['fork'];
// only mates: two shards, then the rest waits
let s = fresh(), got = [];
for (let i = 0; i < 100; i++) got.push(...solve(s, mates));
assert.deepEqual(got.map(c => c.id), ['frost', 'frost']);
assert(S.held(s, 'a'));
// playing something else releases them, after a few puzzles
for (let i = 0; i < 4; i++) assert.equal(solve(s, fork).length, 0);
assert.equal(solve(s, fork)[0].id, 'venom');
// mixed play pays all four, exactly at the quarters
s = fresh(); const at = [];
for (let i = 1; i <= 120; i++) if (solve(s, i % 2 ? mates : ['endgame']).length) at.push(i);
assert.deepEqual(at, [25, 50, 75, 100]);
// nothing is paid for quarters passed before shards existed
s = { goal: 100, today: 60 };
assert.equal(solve(s, fork).length, 0);
for (let i = 0; i < 14; i++) got = solve(s, fork);
assert.equal(got[0].id, 'venom');
// a full collection hands over to the next of its kind, and an empty game runs dry cleanly
s = fresh(20);
for (let d = 0; d < 80; d++) { s.today = 0; for (let i = 0; i < 40; i++) solve(s, [mates, fork, ['sacrifice'], ['endgame']][i % 4], 'd' + d); }
for (const c of S.COLLECTIONS) assert.equal(S.count(s, c.id), S.FULL, c.id);
console.log('shards ok');

// collection rewards: locked until the shards are in, and all open in the test mode
{
  const R = await import('./rewards.js'), S = await import('./shards.js');
  const base = { shards: { have: { frost: 6 } }, xp: 0, awards: {}, count: {}, daily: {}, mistakes: {}, beaten: {}, solved: 0 };
  const key = S.keyOf('frost');
  const open = type => !R.lockInfo(base, type, key);
  if (!(open('trail') && open('sound') && !open('finish') && !open('statue') && !open('cardbg') && !open('overlay') && !open('frame'))) throw new Error('shard thresholds');
  const max = R.maxed(base, '2027-01-01');
  for (const c of S.COLLECTIONS) for (const r of S.REWARDS) {
    if (R.lockInfo(max, r.type, S.keyOf(c.id))) throw new Error(`locked in test mode: ${c.id} ${r.type}`);
    if (!max.seenItems.includes(`${r.type}:${S.keyOf(c.id)}`)) throw new Error(`not listed: ${c.id} ${r.type}`);
  }
  console.log('collection rewards ok');
}
