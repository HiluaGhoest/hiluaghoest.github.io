import assert from 'node:assert';
import * as E from './economy.js';
import * as P from './progress.js';

// XP from a day of `n` puzzles on a plan, as a player who solves every one first try
const day = (goal, n, bonus = 1) => {
  const s = { goal, xp: 0, today: 0 };
  for (let k = 1; k <= n; k++) { s.today = k; E.solveXP(s, { clean: true, bonus }, '2026-12-31'); }
  return s.xp;
};
const plans = Object.keys(E.PLANS).map(Number);
assert.deepEqual(plans.map(g => day(g, g)), [750, 1150, 1750, 2400], 'a finished goal, a little more on heavier plans');
// picking a smaller plan than you play never beats picking the one that fits
for (const small of plans) for (const big of plans) if (small < big)
  for (const bonus of [1, 1.5]) assert(day(small, big, bonus) <= day(big, big, bonus), `${small} plan playing ${big}`);
// extra puzzles pay less and less, but always something
const extra = (from, to) => day(100, to) - day(100, from);
assert(extra(100, 150) > extra(150, 200) && extra(150, 200) > 0);
assert(extra(300, 400) > 0);
assert(extra(100, 150) === 400, 'half a goal more');

// the bonus is paid once a day
const s = { goal: 20, xp: 0, today: 20 };
assert(E.solveXP(s, { clean: true }, 'd').reached);
s.today = 21; assert(!E.solveXP(s, { clean: true }, 'd').reached);

// the first coach by the second day, and the end of the path in one to three months
for (const g of plans) {
  const perDay = day(g, g) + 3 * E.questXP(g) + (E.WEEK_XP + E.EVENT_XP) / 7, days = 76000 / perDay;
  assert((day(g, g) + 3 * E.questXP(g)) * 2 >= 1600, `${g}: first coach`);
  assert(days > 28 && days < 95, `${g}: ${days}`);
}

// changing plan: at once before the first puzzle, otherwise tomorrow
const p = P.load(null);
E.setPlan(p, 100, '2026-12-31'); assert.equal(p.goal, 100);
P.countSolve(p, '2026-12-31'); E.setPlan(p, 20, '2026-12-31'); assert.equal(p.goal, 100); assert.equal(p.nextGoal, 20);
P.rollDay(p, '2027-01-01'); assert.equal(p.goal, 20); assert.equal(p.nextGoal, 0);

// an old save keeps everything it had open
const old = P.load(JSON.stringify({ xp: 640, pathSeen: 600, goal: 10, solved: 50, mistakes: {}, chosen: { 250: 'sound:water' }, log: { d: { xp: 30 } } }));
assert.deepEqual([old.xp, old.pathSeen, old.goal, old.economy, old.log.d.xp, old.chosen[1000], old.planNote], [2560, 2400, 20, 3, 120, 'sound:water', true]);
assert.equal(P.load(JSON.stringify(old)).xp, 2560, 'only once');
assert.equal(P.load(null).planNote, false);
// a save from the plan economy: the curve moves XP and claimed stops together
const mid = P.load(JSON.stringify({ economy: 2, xp: 6800, pathSeen: 6040, goal: 100, chosen: { 6800: 'sound:water' }, mistakes: {} }));
assert.deepEqual([mid.xp, mid.chosen[E.stretch(6800)], mid.pathSeen, mid.goal, mid.planNote], [E.stretch(6800), 'sound:water', E.stretch(6040), 100, false]);
for (const t of [200, 3200, 3600, 6040, 16040, 38000]) for (const d of [-1, 0]) assert.equal(E.stretch(t + d * 40) >= E.stretch(t), d === 0, `${t}`);
assert.equal(P.load(JSON.stringify(mid)).xp, mid.xp, 'only once');
console.log('economy ok');
