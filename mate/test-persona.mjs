import { COACHES, EVENTS, say } from './persona.js';
import { SKINS } from './art.js';
import * as R from './rewards.js';
import assert from 'node:assert';
const all = [];
for (const skin of Object.keys(SKINS)) {
  const c = COACHES[skin];
  assert(c?.trait, `${skin} has no personality`);
  for (const e of EVENTS) {
    assert(c.lines[e]?.length >= 3, `${skin} needs lines for ${e}`);
    all.push(...c.lines[e]);
    let last = '';
    for (let i = 0; i < 30; i++) { const line = say(skin, e); assert(line && line !== last, `${skin} ${e} repeats`); last = line; }
  }
}
assert.equal(new Set(all).size, all.length, 'two coaches share a line');
// cosmetics: locked until earned, open afterwards, never listed twice
const s = { xp: 0, awards: {}, kept: [], count: {}, solved: 0, streak: 0, bestStreak: 0, bestDayStreak: 0 };
assert.equal(new Set(R.TROPHY_REWARDS.map(r => r.type + r.key)).size, R.TROPHY_REWARDS.length);
for (const r of R.TROPHY_REWARDS) assert(R.lockInfo(s, r.type, r.key), `${r.key} should start locked`);
for (const [type, key] of [['finisher', 'shatter'], ['finisher', 'none'], ['sound', 'wood'], ['trail', 'comet'], ['mascot', 'cute'], ['backdrop', 'stables']])
  assert.equal(R.lockInfo(s, type, key), null, `${key} should be free`);
s.bestDayStreak = 30; R.award(s, '2026-01-01');
assert.equal(R.lockInfo(s, 'board', 'blaze'), null);
assert(R.lockInfo(s, 'finisher', 'inferno'));
assert.equal(R.award(s, '2026-01-02').length, 0, 'trophies are granted once');
assert.equal(new Set(R.earned(s)).size, R.earned(s).length);
console.log('persona and rewards ok');
