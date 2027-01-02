// Weekly goal and themed week, monthly recap, rewards you choose, training sets and remembered
// positions. No DOM, so node can test it.
import { THEMES, addDays, dayOf, kindOf } from './progress.js';
import { PATH, lockedAt } from './rewards.js';
import { hash, near } from './modes.js';
import { WEEK_XP, EVENT_XP } from './economy.js';

/* ---------- the week runs Monday to Sunday ---------- */
export const weekKey = (day = dayOf()) => {
  const [y, m, d] = day.split('-').map(Number);
  return addDays(day, -((new Date(y, m - 1, d).getDay() + 6) % 7));
};
// five daily goals in a week
export const weekGoal = s => s.goal * 5;
export function weekCount(s, today = dayOf()) {
  let n = 0;
  for (let d = weekKey(today); d <= today; d = addDays(d, 1)) n += s.log?.[d]?.n || 0;
  return n;
}
export { WEEK_XP, EVENT_XP };
// the themed week asks for one day's worth of its topic
export const eventGoal = s => s.goal;
export function payWeek(s, today = dayOf()) {
  const key = weekKey(today);
  if (s.weekPaid === key || weekCount(s, today) < weekGoal(s)) return false;
  s.weekPaid = key; s.xp += WEEK_XP;
  return true;
}
// One topic is in the spotlight each week, the same for everyone, picked from the date.
export function event(s, today = dayOf()) {
  const key = weekKey(today);
  if (s.week?.key !== key) {
    const topics = Object.keys(THEMES);
    s.week = { key, theme: topics[hash('week' + key) % topics.length], n: 0 };
  }
  return s.week;
}
export function eventSolve(s, themes, today = dayOf()) {
  const w = event(s, today);
  if (w.paid || !themes.includes(w.theme)) return false;
  if (++w.n < eventGoal(s)) return false;
  w.paid = true; s.xp += EVENT_XP;
  (s.badges ||= []).push({ week: w.key, theme: w.theme });
  return true;
}

/* ---------- monthly recap ---------- */
export function noteMonth(s, { themes, id, rating }, clean, today = dayOf()) {
  s.months ||= {};
  const m = (s.months[today.slice(0, 7)] ||= { topics: {}, hardest: 0, hardestId: '' });
  for (const t of themes) {
    if (!THEMES[t]) continue;
    const x = (m.topics[t] ||= [0, 0]);
    x[1]++; if (clean) x[0]++;
  }
  if (clean && rating > m.hardest) { m.hardest = rating; m.hardestId = id; }
  for (const old of Object.keys(s.months).sort().slice(0, -13)) delete s.months[old];
}
export function recap(s, month) {
  const played = Object.entries(s.log || {}).filter(([d, e]) => d.startsWith(month) && e.n);
  const m = s.months?.[month];
  const best = Object.entries(m?.topics || {}).filter(([, [, tried]]) => tried >= 3)
    .sort(([, a], [, b]) => b[0] / b[1] - a[0] / a[1] || b[1] - a[1])[0];
  return {
    month, puzzles: played.reduce((n, [, e]) => n + e.n, 0), days: played.length,
    best: best ? { theme: best[0], right: best[1][0], tried: best[1][1] } : null, hardest: m?.hardest || 0,
  };
}

/* ---------- choose one of three ---------- */
export const CHOICE_STOPS = [1000, 3620, 10740, 17420, 27460, 40020, 60100];
const open = (s, p) => !lockedAt(s, p.type, p.key);
// Looks from further along the path, of different kinds where possible. The rest still unlock in their turn.
export function options(s, stop) {
  const ahead = PATH.filter(p => p.xp > Math.max(stop, s.xp) && !['mascot', 'glow'].includes(p.type) && p.key !== 'custom' && !open(s, p));
  const picks = [];
  for (const p of ahead) if (picks.length < 3 && !picks.some(q => q.type === p.type)) picks.push(p);
  for (const p of ahead) if (picks.length < 3 && !picks.includes(p)) picks.push(p);
  return picks;
}
export const pending = s => CHOICE_STOPS.filter(stop => s.xp >= stop && !s.chosen?.[stop] && options(s, stop).length);
export function choose(s, stop, item) {
  if (s.chosen?.[stop] || !options(s, stop).includes(item)) return false;
  (s.chosen ||= {})[stop] = `${item.type}:${item.key}`;
  (s.picked ||= []).push(`${item.type}:${item.key}`);
  return true;
}

/* ---------- training sets ---------- */
export const SET_SIZE = 30, SET_XP = 80;
export function newSet(pack, theme, rating, rnd = Math.random) {
  const used = new Set(), list = pack[theme] || [];
  while (used.size < Math.min(SET_SIZE, list.length)) {
    const p = near(list, rating, used, rnd);
    if (!p || used.has(p[0])) break;
    used.add(p[0]);
  }
  return { theme, ids: [...used], at: 0, clean: 0, seconds: 0, runs: 0, best: null, paid: '' };
}
// One answer inside a set. Returns the finished lap, or null while it goes on.
export function setAnswer(s, theme, clean, seconds, today = dayOf()) {
  const set = s.sets[theme];
  set.at++; set.seconds += seconds; if (clean) set.clean++;
  if (set.at < set.ids.length) return null;
  const lap = { clean: set.clean, of: set.ids.length, seconds: Math.round(set.seconds) };
  lap.record = !set.best || lap.clean > set.best.clean || (lap.clean === set.best.clean && lap.seconds < set.best.seconds);
  lap.previous = set.best;
  if (lap.record) set.best = { clean: lap.clean, seconds: lap.seconds };
  lap.xp = set.paid === today ? 0 : SET_XP;
  set.paid = today; s.xp += lap.xp;
  Object.assign(set, { at: 0, clean: 0, seconds: 0, runs: set.runs + 1 });
  return lap;
}

/* ---------- moments worth keeping ---------- */
// The position that earned a trophy, so the shelf holds memories.
export function remember(s, trophies, fen, san, today = dayOf()) {
  for (const a of trophies) (s.moments ||= {})[a.id] ||= { fen, san, day: today };
}
// Which teaching and hidden trophies this solve counts towards.
export function feats(s, { themes, fen, line, clean, review, seconds, rating }) {
  const bump = k => (s.count[k] = (s.count[k] || 0) + 1);
  if (!clean) return;
  const first = line[0], piece = fen.split(' ')[0];
  if (themes.includes('fork') && pieceAt(piece, first.slice(0, 2)).toLowerCase() === 'n') bump('knightfork');
  if (themes.includes('backRankMate')) bump('backrank');
  if (review && seconds <= 10 * Math.ceil(line.length / 2)) bump('redeemed');
  if (line.some((u, i) => i % 2 === 0 && u[4] === 'n')) bump('underpromote');
  if (seconds >= 120) bump('slow');
  if (rating >= (s.kinds?.[kindOf(themes)]?.r ?? s.rating) + 300) bump('giant');
}
export function pieceAt(placement, square) {
  const row = placement.split('/')[8 - +square[1]] || '';
  let file = 0;
  for (const c of row) {
    if (file === square.charCodeAt(0) - 97) return /\d/.test(c) ? '' : c;
    file += /\d/.test(c) ? +c : 1;
    if (file > square.charCodeAt(0) - 97) return '';
  }
  return '';
}
