// How much everything is worth. No imports and no DOM, so node can test it.
// Longer plans earn more (not one-for-one: 7.5 times the play pays about 3 times the XP). Single puzzles
// have to feel worth solving, the first coach (1600 XP) is within two days on any plan, and
// the path takes from about three months (Casual) to one (Intense).
import { tr } from './i18n.js';
export const PLANS = {
  20: { name: tr('Casual'), minutes: 10, pool: 600 },
  50: { name: tr('Regular'), minutes: 25, pool: 1000 },
  100: { name: tr('Serious'), minutes: 50, pool: 1600 },
  150: { name: tr('Intense'), minutes: 75, pool: 2250 },
};
export const GOAL_XP = 150, WEEK_XP = 280, EVENT_XP = 160;
// each of the three daily quests pays a share of what the plan's puzzles pay
export const questXP = goal => Math.min(80, Math.round(PLANS[planFor(goal)].pool * .08));
// Up to the goal a puzzle pays the plan's boosted rate, past it less the further you go. The
// later rates are the same on every plan, so picking a smaller plan never pays better.
const EXTRA = [[1.5, 8], [3, 5], [Infinity, 3]];
export const planFor = n => (n <= 30 ? 20 : n <= 75 ? 50 : n <= 125 ? 100 : 150);

// Call after the solve has been counted in s.today. Adds the XP and says what it was made of.
export function solveXP(s, { clean, bonus = 1 }, today) {
  const goal = planFor(s.goal), k = s.today, extra = k > s.goal;
  const each = extra ? EXTRA.find(([limit]) => k <= s.goal * limit)[1] : PLANS[goal].pool / s.goal * bonus;
  if (s.part?.day !== today) s.part = { day: today, sum: 0 };
  // fractions add up over the day instead of being rounded away puzzle by puzzle
  const before = Math.round(s.part.sum);
  s.part.sum += each * (clean ? 1 : 0.5);
  let xp = Math.round(s.part.sum) - before;
  const reached = k >= s.goal && s.goalPaid !== today;
  if (reached) { xp += GOAL_XP; s.goalPaid = today; }
  s.xp += xp;
  return { xp, reached, extra };
}

// A new plan starts at once on a fresh day, otherwise tomorrow.
export function setPlan(s, goal, today) {
  if (s.day !== today || !s.today) { s.goal = goal; s.nextGoal = 0; s.quests = null; }
  else s.nextGoal = goal === s.goal ? 0 : goal;
}

// Unlock thresholds above the early ones were spread out to fit what puzzles now pay. A save's XP
// goes through the same curve, so exactly what was open stays open.
export const stretch = x => (x <= 3200 ? x : Math.round((3200 + (x - 3200) * 72800 / 34800) / 20) * 20);

function remap(saved, to) {
  saved.xp = to(saved.xp);
  if (typeof saved.pathSeen === 'number') saved.pathSeen = to(saved.pathSeen);
  if (saved.chosen) saved.chosen = Object.fromEntries(Object.entries(saved.chosen).map(([k, v]) => [to(+k), v]));
}
export const SCALE = 4;
export function migrate(saved) {
  if (saved.xp === undefined || saved.economy === 3) return saved;
  if (saved.economy !== 2) {             // from before plans: everything grew fourfold
    remap(saved, x => x * SCALE);
    for (const day of Object.values(saved.log || {})) day.xp *= SCALE;
    saved.goal = planFor(saved.goal || 5);
    saved.quests = null; delete saved.weekGoal;
    saved.planNote = true;   // tell them once what changed
  }
  remap(saved, stretch);
  saved.economy = 3;
  return saved;
}
