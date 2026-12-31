// XP unlocks, daily quests and achievements. No DOM, so node can test it.
import { rivalOf } from './modes.js';
// The path only unlocks looks. Puzzle topics are all open.
export const PATH = [
  [50, 'board', 'midnight', 'Midnight board'],
  [75, 'board', 'walnut', 'Walnut board'],
  [100, 'sound', 'marble', 'Marble sounds'],
  [150, 'pieces', 'totoy', 'Totoy pieces'],
  [185, 'texture', 'felt', 'Felt texture'],
  [220, 'trail', 'bubbles', 'Bubble trail'],
  [260, 'board', 'ocean', 'Ocean board'],
  [300, 'texture', 'stripes', 'Stripes texture'],
  [350, 'finisher', 'frozen', 'Frozen finisher'],
  [400, 'mascot', 'warlord', 'Warlord knight'],
  [450, 'sound', 'glass', 'Glass sounds'],
  [500, 'board', 'coral', 'Coral board'],
  [550, 'texture', 'dots', 'Dots texture'],
  [600, 'trail', 'frost', 'Frost trail'],
  [700, 'pieces', 'kiwen-suwi', 'Kiwen-Suwi pieces'],
  [750, 'board', 'forest', 'Forest board'],
  [800, 'finisher', 'blade', 'Blade finisher'],
  [900, 'texture', 'checks', 'Checks texture'],
  [1000, 'sound', 'water', 'Water sounds'],
  [1130, 'trail', 'petals', 'Petal trail'],
  [1200, 'board', 'mint', 'Mint board'],
  [1280, 'board', 'sakura', 'Sakura board'],
  [1350, 'finisher', 'pixel', 'Pixel burst finisher'],
  [1420, 'texture', 'leather', 'Leather texture'],
  [1500, 'board', 'custom', 'Your own board colors'],
  [1510, 'mascot', 'engine', 'Engine knight'],
  [1580, 'board', 'rosewood', 'Rosewood board'],
  [1650, 'trail', 'hoofprints', 'Hoofprint trail'],
  [1780, 'sound', 'kalimba', 'Kalimba sounds'],
  [1900, 'pieces', 'cardinal', 'Cardinal pieces'],
  [2000, 'finisher', 'meteor', 'Meteor finisher'],
  [2200, 'trail', 'pixels', 'Pixel trail'],
  [2300, 'texture', 'ripples', 'Ripples texture'],
  [2350, 'texture', 'bricks', 'Bricks texture'],
  [2450, 'sound', 'space', 'Space sounds'],
  [2620, 'trail', 'ink', 'Ink brush trail'],
  [2700, 'board', 'emerald', 'Emerald board'],
  [2800, 'pieces', 'gioco', 'Gioco pieces'],
  [2810, 'mascot', 'revenant', 'Revenant knight'],
  [2900, 'texture', 'carbon', 'Carbon texture'],
  [3000, 'finisher', 'petrify', 'Petrify finisher'],
  [3100, 'board', 'sunset', 'Sunset board'],
  [3200, 'trail', 'notes', 'Music note trail'],
  [3400, 'pieces', 'horsey', 'Horsey pieces'],
  [3550, 'trail', 'shadow', 'Shadow trail'],
  [4000, 'pieces', 'shapes', 'Shapes pieces'],
  [4010, 'mascot', 'onyx', 'Onyx knight'],
  [4300, 'finisher', 'deleted', 'Deleted finisher'],
  [4600, 'sound', 'crypt', 'Crypt sounds'],
  [5000, 'trail', 'arc', 'Electric arc trail'],
  [5500, 'finisher', 'graveyard', 'Graveyard finisher'],
  [5625, 'frame', 'foil', 'Gold foil card'],
  [5750, 'board', 'desert', 'Desert board'],
  [5875, 'finish', 'gold', 'Gold and Silver finish'],
  [6000, 'texture', 'metal', 'Brushed metal texture'],
  [6125, 'mascot', 'gilded', 'Gilded knight'],
  [6250, 'board', 'wine', 'Wine board'],
  [6375, 'frame', 'velvet', 'Royal velvet card'],
  [6500, 'texture', 'diamonds', 'Diamonds texture'],
  [6625, 'finish', 'crystal', 'Crystal finish'],
  [6750, 'board', 'ebony', 'Ebony board'],
  [6875, 'mascot', 'crystal', 'Crystal knight'],
  [7000, 'texture', 'slate', 'Slate texture'],
  [7125, 'frame', 'holo', 'Holographic card'],
  [7250, 'board', 'candy', 'Candy board'],
  [7375, 'finish', 'ember', 'Obsidian and Ember finish'],
  [7500, 'texture', 'hexagons', 'Hexagons texture'],
  [7750, 'board', 'arctic', 'Arctic board'],
  [7875, 'mascot', 'phoenix', 'Phoenix knight'],
  [8000, 'texture', 'granite', 'Granite texture'],
  [8125, 'frame', 'galaxy', 'Galaxy card'],
  [8300, 'board', 'obsidian', 'Obsidian board'],
  [8375, 'finish', 'neon', 'Neon finish'],
  [8650, 'texture', 'starry', 'Starry texture'],
  [8875, 'mascot', 'cosmic', 'Cosmic knight'],
  [9000, 'board', 'royal', 'Royal board'],
  [9500, 'glow', 'custom', 'Your own board glow'],
].map(([xp, type, key, name]) => ({ xp, type, key, name }));

export const lockedAt = (s, type, key) => {
  if (type === 'mascot' && rivalOf(key)) return s.beaten?.[key] || s.kept?.includes(`${type}:${key}`) ? 0 : rivalOf(key).xp;
  const item = PATH.find(p => p.type === type && p.key === key);
  if (!item || s.xp >= item.xp || s.kept?.includes(`${type}:${key}`) || s.picked?.includes(`${type}:${key}`)) return 0;
  return item.xp;
};
// Rival coaches are not handed out by XP, so they are never "next" or "just unlocked".
const given = PATH.filter(p => !(p.type === 'mascot' && rivalOf(p.key)));
export const nextUnlock = s => given.find(p => p.xp > s.xp) || null;
export const crossed = (from, to) => given.filter(p => p.xp > from && p.xp <= to);

/* ---------- daily quests ---------- */
const QUESTS = {
  solve: { text: 'Solve 5 puzzles', goal: 5, xp: 15, hit: () => true },
  clean: { text: 'Solve 3 puzzles without a mistake', goal: 3, xp: 15, hit: e => e.clean },
  fast: { text: 'Earn 2 speed bonuses', goal: 2, xp: 15, hit: e => e.bonus > 1 },
  mate: { text: 'Solve 3 checkmate puzzles', goal: 3, xp: 15, hit: e => e.themes.includes('mate') },
  nohint: { text: 'Solve 4 puzzles without hints', goal: 4, xp: 15, hit: e => !e.hinted },
  fix: { text: 'Get 1 of your old mistakes right', goal: 1, xp: 15, hit: e => e.review && e.clean },
};
const hash = text => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
// Three quests, the same all day.
export function quests(s, today) {
  if (s.quests?.day !== today) {
    const pool = Object.keys(QUESTS).filter(k => k !== 'fix' || Object.values(s.mistakes).some(m => m.due <= today));
    pool.sort((a, b) => hash(today + a) - hash(today + b));
    s.quests = { day: today, list: pool.slice(0, 3).map(id => ({ id, n: 0 })) };
  }
  return s.quests.list.map(q => ({ ...q, ...QUESTS[q.id], done: q.n >= QUESTS[q.id].goal }));
}
// Returns the quests this solve finished, and pays their XP.
export function advance(s, today, event) {
  quests(s, today);
  const finished = [];
  for (const q of s.quests.list) {
    const def = QUESTS[q.id];
    if (q.n >= def.goal || !def.hit(event)) continue;
    if (++q.n === def.goal) {
      s.xp += def.xp; finished.push(def);
      (s.count ||= {}).quests = (s.count.quests || 0) + 1;
    }
  }
  return finished;
}

/* ---------- achievements ---------- */
const count = k => s => s.count?.[k] || 0;
export const ACHIEVEMENTS = [
  ['first', 'First step', 'Solve your first puzzle', 1, s => s.solved],
  ['ten', 'Warming up', 'Solve 10 puzzles', 10, s => s.solved],
  ['hundred', 'Regular', 'Solve 100 puzzles', 100, s => s.solved],
  ['fivehundred', 'Devoted', 'Solve 500 puzzles', 500, s => s.solved],
  ['days3', 'Habit forming', 'Keep a 3 day streak', 3, s => s.bestDayStreak],
  ['days7', 'Full week', 'Keep a 7 day streak', 7, s => s.bestDayStreak],
  ['days30', 'Full month', 'Keep a 30 day streak', 30, s => s.bestDayStreak],
  ['row5', 'On a roll', 'Solve 5 in a row without a mistake', 5, s => Math.max(s.bestStreak || 0, s.streak)],
  ['row15', 'Unstoppable', 'Solve 15 in a row without a mistake', 15, s => Math.max(s.bestStreak || 0, s.streak)],
  ['brilliant', 'Brilliant!', 'Find a brilliant move', 1, count('brilliant')],
  ['great', 'Quiet genius', 'Find 10 great moves', 10, count('great')],
  ['fast', 'Lightning', 'Earn the ×1.5 speed bonus 10 times', 10, count('fast')],
  ['learned', 'Lesson learned', 'Clear 5 puzzles from your mistake list', 5, count('learned')],
  ['level5', 'Rising', 'Reach 700 XP', 700, s => s.xp],
  ['days14', 'Fortnight', 'Keep a 14 day streak', 14, s => s.bestDayStreak],
  ['row25', 'Flawless', 'Solve 25 in a row without a mistake', 25, s => Math.max(s.bestStreak || 0, s.streak)],
  ['mate25', 'Executioner', 'Deliver checkmate in 25 puzzles', 25, count('mate')],
  ['mate100', 'Regicide', 'Deliver checkmate in 100 puzzles', 100, count('mate')],
  ['quests30', 'Quest keeper', 'Finish 30 daily quests', 30, count('quests')],
  ['knightfork', 'Two at once', 'Solve a puzzle with a knight fork', 1, count('knightfork')],
  ['backrank', 'Back rank', 'Solve a back rank mate', 1, count('backrank')],
  ['redeemed', 'Second wind', 'Solve a puzzle you once missed, quickly and cleanly', 1, count('redeemed')],
  ['underpromote', 'Humble choice', 'Promote to a knight instead of a queen', 1, count('underpromote')],
  ['slow', 'Worth the wait', 'Solve cleanly after two minutes of thought', 1, count('slow')],
  ['giant', 'Giant slayer', 'Solve a puzzle rated 300 above you', 1, count('giant')],
  ['collector', 'Collector', 'Unlock the whole path', PATH.at(-1).xp, s => s.xp],
].map(([id, name, text, goal, value]) => ({ id, name, text, goal, value, hidden: ['underpromote', 'slow', 'giant'].includes(id) }));
export function award(s, today) {
  s.awards ||= {};
  const fresh = ACHIEVEMENTS.filter(a => !s.awards[a.id] && a.value(s) >= a.goal);
  fresh.forEach(a => (s.awards[a.id] = today));
  return fresh;
}

/* ---------- trophy rewards ---------- */
// Cosmetics earned from achievements. They follow from s.awards, so trophies already won count,
// and nothing can be granted twice.
export const TROPHY_REWARDS = [
  ['first', 'title', 'challenger', 'Challenger title'],
  ['ten', 'sound', 'retro', 'Retro arcade sounds'], ['ten', 'frame', 'bronze', 'Bronze frame'],
  ['hundred', 'sound', 'metal', 'Heavy metal sounds'], ['hundred', 'aura', 'crown', 'Crown for your coach'],
  ['fivehundred', 'board', 'gilded', 'Gilded board'], ['fivehundred', 'title', 'grandmaster', 'Grandmaster title'],
  ['days3', 'trail', 'ember', 'Ember trail'],
  ['days7', 'aura', 'embers', 'Ember aura'], ['days7', 'title', 'relentless', 'Relentless title'],
  ['days30', 'board', 'blaze', 'Flaming board'], ['days30', 'title', 'eternal', 'Eternal Flame title'],
  ['row5', 'finisher', 'inferno', 'Inferno finisher'],
  ['row15', 'aura', 'storm', 'Storm aura'], ['row15', 'title', 'unstoppable', 'Unstoppable title'],
  ['brilliant', 'trail', 'sparkle', 'Stardust trail'],
  ['great', 'title', 'strategist', 'Strategist title'], ['great', 'trail', 'royal', 'Royal trail'],
  ['fast', 'finisher', 'lightning', 'Lightning finisher'],
  ['learned', 'frame', 'silver', 'Silver frame'],
  ['level5', 'frame', 'gold', 'Gold frame'],
  ['collector', 'frame', 'royal', 'Royal frame'],
  ['days14', 'sound', 'drums', 'War drum sounds'],
  ['row25', 'finisher', 'blackhole', 'Black hole finisher'],
  ['mate25', 'finisher', 'dethroned', 'Dethroned finisher'],
  ['mate100', 'finisher', 'stampede', 'Stampede finisher'],
  ['quests30', 'trail', 'constellation', 'Constellation trail'],
].map(([trophy, type, key, name]) => ({ trophy, type, key, name }));

// null when the player may use it, otherwise how to get it and how far along they are.
export function lockInfo(s, type, key) {
  const prize = TROPHY_REWARDS.find(r => r.type === type && r.key === key);
  if (prize) {
    if (s.awards?.[prize.trophy]) return null;
    const a = ACHIEVEMENTS.find(x => x.id === prize.trophy), n = Math.min(a.goal, a.value(s));
    return { trophy: a.id, how: `Trophy “${a.name}”: ${a.text.toLowerCase()}`, short: a.name, part: n / a.goal, progress: `${n} of ${a.goal}` };
  }
  const foe = type === 'mascot' && rivalOf(key);
  if (foe) {
    if (!lockedAt(s, type, key)) return null;
    return { how: `Beat ${foe.name} on the skill path`, short: 'Rival match', part: Math.min(1, s.xp / foe.xp), progress: s.xp >= foe.xp ? 'The match is open' : `Opens at ${foe.xp} XP` };
  }
  const xp = type === 'backdrop' ? BACKDROP_XP[key] || 0 : lockedAt(s, type, key);
  if (!xp || s.xp >= xp) return null;
  return { how: `Reach ${xp} XP on the skill path`, short: `${xp} XP`, part: s.xp / xp, progress: `${s.xp} of ${xp} XP` };
}
// Home-screen places open with the same milestones as the path's four stages.
export const BACKDROP_XP = { courtyard: 1500, castle: 2800, throne: 4000 };

// A copy of the save with everything unlocked, for trying things out. The original is not touched.
export function maxed(s, today) {
  const t = structuredClone(s), most = Math.max(PATH.at(-1).xp + 500, t.xp);
  Object.assign(t, { xp: most, pathSeen: most, solved: Math.max(999, t.solved), bestStreak: 30, bestDayStreak: 60, dayStreak: 60, lastDay: today,
    count: { brilliant: 20, great: 50, fast: 50, learned: 20, mate: 150, quests: 60 } });
  t.beaten = { warlord: true, engine: true, revenant: true, onyx: true };
  t.awards = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, t.awards?.[a.id] || today]));
  t.awardsSeen = Object.keys(t.awards);
  t.seenItems = earned(t);
  return t;
}

// Everything earned so far, as "type:key".
export function earned(s) {
  return [...TROPHY_REWARDS, ...PATH, ...Object.keys(BACKDROP_XP).map(key => ({ type: 'backdrop', key }))]
    .filter(r => !lockInfo(s, r.type, r.key)).map(r => `${r.type}:${r.key}`);
}
