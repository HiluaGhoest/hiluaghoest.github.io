// How much everything is worth. No imports and no DOM, so node can test it.
// Single puzzles have to feel worth solving, and the first coach (1600 XP) is within two days
// on any plan. Heavier plans earn more, and the path takes one to two months.
export const PLANS = {
  20: { name: 'Casual', minutes: 10, pool: 600 },
  50: { name: 'Regular', minutes: 25, pool: 800 },
  100: { name: 'Serious', minutes: 50, pool: 1000 },
  150: { name: 'Intense', minutes: 75, pool: 1200 },
};
export const GOAL_XP = 150, QUEST_XP = 20, WEEK_XP = 280, EVENT_XP = 160;
// Past the goal every puzzle still pays, less the further you go. These are the same on every
// plan, so picking a smaller plan than you play never pays better than picking the right one.
const EXTRA = [[1.5, 4], [3, 2], [Infinity, 1]];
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

// Saves from before plans: XP and every threshold grew fourfold, so what was open stays open.
export const SCALE = 4;
export function migrate(saved) {
  if (saved.xp === undefined || saved.economy === 2) return saved;
  saved.economy = 2;
  saved.xp *= SCALE;
  if (typeof saved.pathSeen === 'number') saved.pathSeen *= SCALE;
  if (saved.chosen) saved.chosen = Object.fromEntries(Object.entries(saved.chosen).map(([k, v]) => [k * SCALE, v]));
  for (const day of Object.values(saved.log || {})) day.xp *= SCALE;
  saved.goal = planFor(saved.goal || 5);
  saved.quests = null; delete saved.weekGoal;
  saved.planNote = true;   // tell them once what changed
  return saved;
}
