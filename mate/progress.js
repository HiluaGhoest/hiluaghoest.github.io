// Saved progress and the rules around it. No DOM here, so it can be tested in node.
import { tr } from './i18n.js';
import { migrate } from './economy.js';
import { groupOf } from './shards.js';
export const DEFAULTS = {
  lang: '', mode: 'shuffle', streak: 0, solved: 0, rating: 800, kinds: null, deck: [], missKind: '', sinceReturn: 4, realRating: '', goal: 20, nextGoal: 0, economy: 3, goalPaid: '', part: null, planNote: false, xp: 0,
  day: '', today: 0, dayStreak: 0, bestDayStreak: 0, lastDay: '',
  autoNext: false, autoExplain: false, autoExplainSolved: false, replayVoice: null, sound: true, volume: 0.7, speak: false, voiceName: '', rate: 1,
  theme: 'system', board: 'lavender', light: '#e9e8f8', dark: '#8f88c9', texture: 'none', pieces: 'cburnett', mascot: 'classic',
  aura: 'none', finisher: 'shatter', swap: 'none', trail: 'off', slide: 'normal', trailSpeed: 'normal', respawn: true, arrowUser: 'orange', arrowGood: 'green', arrowBad: 'red',
  sounds: {}, title: 'newcomer', frame: 'plain', cardbg: 'none', overlay: 'none', statue: 'none', finish: 'none', glow: 'none', glowColors: ['#6a4cf0', '#59d9ff', '#ff6fd8'], glowMove: 'flow', showcase: [], backdrop: 'auto', chatter: true, seenItems: null,
  gentle: false, block: null, plain: false, toldShards: false, toldCards: false, shardNews: false, freezes: 0, frozen: [], recentBy: {}, misses: [], nemesis: null, spared: {}, beaten: {}, rivalsSeeded: false, lessons: {}, welcomed: false, daily: {}, dailyMissed: '', best: 0,
  weekPaid: '', week: null, badges: [], months: {}, picked: [], chosen: {}, sets: {}, moments: {}, name: '', vibrate: true, vibrateMs: 35, vibrateUi: true,
  log: {}, awardsSeen: null, pathSeen: null, seen: [], mistakes: {}, stats: {}, awards: {}, count: {}, quests: null, bestStreak: 0, kept: null,
};
export const dayOf = (date = new Date()) => date.toLocaleDateString('en-CA');
export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return dayOf(new Date(y, m - 1, d + n));
}

export function load(json) {
  let saved = {};
  try { saved = JSON.parse(json || '{}') || {}; } catch {}
  const s = { ...structuredClone(DEFAULTS), ...migrate(saved) };
  // someone already playing when the ratings were split starts each kind a little under the old single one
  if (saved.welcomed && !saved.kinds) { kinds(s, 200); s.rating = average(s); }
  return s;
}
// Reads a saved copy. Returns null unless it looks like one of ours.
export function readBackup(text) {
  // nothing the app saves contains "<", and saved text ends up on screen
  if (text.length > 4e6 || text.includes('<')) return null;
  try {
    const d = JSON.parse(text);
    const ok = d && typeof d.xp === 'number' && typeof d.solved === 'number' && d.mistakes && typeof d.mistakes === 'object';
    return ok ? d : null;
  } catch { return null; }
}
export function rollDay(s, today = dayOf()) {
  if (s.day !== today) {
    s.day = today; s.today = 0;
    if (s.nextGoal) { s.goal = s.nextGoal; s.nextGoal = 0; }
  }
  const yesterday = addDays(today, -1);
  if (!s.lastDay || s.lastDay >= yesterday || !s.dayStreak) return;
  const missed = [];
  for (let d = addDays(s.lastDay, 1); d <= yesterday && missed.length <= MAX_FREEZES; d = addDays(d, 1)) missed.push(d);
  if (missed.length > (s.freezes || 0)) { s.dayStreak = 0; return; }
  // freezes cover the gap: the streak waits, it does not grow
  s.freezes -= missed.length;
  s.frozen = [...(s.frozen || []), ...missed].slice(-60);
  s.lastDay = yesterday;
}
export const MAX_FREEZES = 2;
export function countSolve(s, today = dayOf()) {
  rollDay(s, today);
  s.solved++; s.today++;
  entry(s, today).n++;
  if (s.lastDay !== today) {
    s.dayStreak = s.lastDay === addDays(today, -1) ? s.dayStreak + 1 : 1;
    s.lastDay = today;
    if (s.dayStreak % 7 === 0) s.freezes = Math.min(MAX_FREEZES, (s.freezes || 0) + 1);
  }
  s.bestDayStreak = Math.max(s.bestDayStreak, s.dayStreak);
}

/* ---------- daily activity, for the weekly and monthly views ---------- */
export function entry(s, today = dayOf()) {
  s.log ||= {};
  if (!s.log[today]) {
    s.log[today] = { n: 0, clean: 0, miss: 0, xp: 0, rating: 0 };
    for (const old of Object.keys(s.log).sort().slice(0, -400)) delete s.log[old];
  }
  return s.log[today];
}
// The last `count` days ending today, empty days included.
export function days(s, count, today = dayOf()) {
  return Array.from({ length: count }, (_, i) => {
    const day = addDays(today, i - count + 1), e = s.log?.[day];
    // Days of the current streak count as played even if they predate the log.
    const streak = s.dayStreak > 0 && s.lastDay && day <= s.lastDay && day > addDays(s.lastDay, -s.dayStreak);
    const frozen = !e?.n && !!s.frozen?.includes(day);
    return { day, n: 0, clean: 0, miss: 0, xp: 0, rating: 0, ...e, frozen, played: !frozen && (!!e?.n || streak) };
  });
}

/* ---------- speed bonus ---------- */
const STEPS = [[5, 1.5], [10, 1.25], [30, 1.175], [60, 1.1]];
export function multiplier(seconds, moves) {
  const step = STEPS.find(([limit]) => seconds <= limit * moves);
  return step ? step[1] : 1;
}
const clamp = r => Math.round(Math.max(400, Math.min(2800, r)));
const step = (rating, puzzleRating, won, k = 32) => clamp(rating + k * ((won ? 1 : 0) - 1 / (1 + 10 ** ((puzzleRating - rating) / 400))));

// One rating for each kind of puzzle; `s.rating` is their average, which is what is shown as "your rating".
export const KINDS = { mates: tr('Mates'), tactics: tr('Tactics'), combos: tr('Combinations'), endgames: tr('Endgames') };
export const SETTLING = 15;                // a kind's first puzzles move it twice as fast, to find its level
export const kindOf = themes => groupOf(themes);
// Shuffle deals the four kinds like cards: each once, in a new order, before any comes round again.
export function dealKind(s, rnd = Math.random) {
  if (!s.deck?.length) {
    s.deck = Object.keys(KINDS);
    for (let i = s.deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [s.deck[i], s.deck[j]] = [s.deck[j], s.deck[i]]; }
  }
  return s.deck.pop();
}
// Which missed puzzle comes back now: the kinds take turns, so the one missed most cannot crowd out the rest.
export function inTurn(s, list) {
  const names = Object.keys(KINDS), from = names.indexOf(s.missKind);
  for (let i = 1; i <= names.length; i++) {
    const kind = names[(from + i) % names.length], m = list.find(x => kindOf(x.raw[4].split(' ')) === kind);
    if (m) { s.missKind = kind; return m; }
  }
  return list[0];
}
export function kinds(s, below = 0) {
  return (s.kinds ||= Object.fromEntries(Object.keys(KINDS).map(k => [k, { r: clamp(s.rating - below), n: 0 }])));
}
const average = s => Math.round(Object.values(s.kinds).reduce((t, x) => t + x.r, 0) / Object.keys(s.kinds).length);
// Moves the rating of that kind (or a lone rating, with no kind) and returns by how much.
export function rate(s, puzzleRating, won, kind) {
  if (!kind) {
    const before = s.rating;
    s.rating = step(before, puzzleRating, won);
    return s.rating - before;
  }
  const e = kinds(s)[kind], before = e.r;
  e.r = step(before, puzzleRating, won, e.n < SETTLING ? 64 : 32);
  e.n++;
  s.rating = average(s);
  return e.r - before;
}
export const level = xp => {
  let n = 1, need = 100, left = xp;
  while (left >= need) { left -= need; n++; need += 50; }
  return { level: n, into: left, need };
};

/* ---------- rank: what the rating is called ---------- */
const RANKS = [[400, tr('Pawn')], [700, tr('Knight')], [1000, tr('Bishop')], [1300, tr('Rook')], [1600, tr('Queen')]];
export function rank(rating) {
  let i = RANKS.length - 1;
  while (i > 0 && rating < RANKS[i][0]) i--;
  const next = RANKS[i + 1]?.[0];
  return { name: RANKS[i][1], step: i, part: next ? Math.max(0, (rating - RANKS[i][0]) / (next - RANKS[i][0])) : 1 };
}

/* ---------- mistakes come back ---------- */
const GAPS = [2, 7];         // days until the next visit after each clean solve
export function addMistake(s, raw, today = dayOf()) {
  s.mistakes[raw[0]] = { raw, stage: 0, due: addDays(today, GAPS[0]), on: today };
}
export function passMistake(s, id, today = dayOf()) {
  const m = s.mistakes[id];
  if (!m) return null;
  if (m.stage >= GAPS.length - 1) { delete s.mistakes[id]; return 'learned'; }
  m.stage++;
  m.due = addDays(today, GAPS[m.stage]);
  return m.due;
}
// A review solved with help keeps its place and is asked again tomorrow.
export function postpone(s, id, today = dayOf()) {
  if (s.mistakes[id]) s.mistakes[id].due = addDays(today, 1);
}
export const due = (s, today = dayOf()) =>
  Object.values(s.mistakes).filter(m => m.due <= today).sort((a, b) => a.due.localeCompare(b.due));

/* ---------- per-theme record ---------- */
export const THEMES = {
  mateIn1: tr('Mate in 1'), mateIn2: tr('Mate in 2'), mateIn3: tr('Mate in 3'), fork: tr('Fork'), pin: tr('Pin'), skewer: tr('Skewer'),
  discoveredAttack: tr('Discovered attack'), hangingPiece: tr('Hanging piece'), deflection: tr('Deflection'),
  attraction: tr('Attraction'), sacrifice: tr('Sacrifice'), quietMove: tr('Quiet move'), endgame: tr('Endgame'),
};
export const MISTAKES = {
  material: tr('Losing material'), mated: tr('Allowing checkmate'), missedMate: tr('Missing the forced mate'),
  slow: tr('Too slow, giving them time'), stalemate: tr('Stalemate'), gaveUp: tr('Asking for the answer'),
};
// First outcome of a puzzle: kind is null for a clean solve.
export function record(s, themes, kind) {
  for (const t of themes) {
    if (!THEMES[t]) continue;
    const x = (s.stats[t] ||= { right: 0, wrong: 0, kinds: {} });
    if (kind) { x.wrong++; x.kinds[kind] = (x.kinds[kind] || 0) + 1; } else x.right++;
  }
}
export function summary(x) {
  const tried = x.right + x.wrong, accuracy = tried ? x.right / tried : 0;
  const mastery = tried < 5 ? tr('Just started') : accuracy < 0.5 ? tr('Learning') : accuracy < 0.75 ? tr('Getting there')
    : accuracy >= 0.9 && tried >= 15 ? tr('Mastered') : tr('Strong');
  const worst = Object.entries(x.kinds).sort((a, b) => b[1] - a[1])[0];
  return { tried, accuracy, mastery, common: worst ? MISTAKES[worst[0]] : null };
}
