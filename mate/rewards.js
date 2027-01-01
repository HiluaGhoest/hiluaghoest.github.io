// XP unlocks, daily quests and achievements. No DOM, so node can test it.
import * as Shards from './shards.js';
import { tr } from './i18n.js';
import { rivalOf, crown, LESSONS } from './modes.js';
import { questXP, planFor, PLANS, GOAL_XP } from './economy.js';
// The path only unlocks looks. Puzzle topics are all open.
export const PATH = [
  [200, 'board', 'midnight', 'Midnight board'],
  [300, 'board', 'walnut', 'Walnut board'],
  [400, 'sound', 'marble', 'Marble sounds'],
  [600, 'pieces', 'totoy', 'Totoy pieces'],
  [740, 'texture', 'felt', 'Felt texture'],
  [880, 'trail', 'bubbles', 'Bubble trail'],
  [1040, 'board', 'ocean', 'Ocean board'],
  [1200, 'texture', 'stripes', 'Stripes texture'],
  [1400, 'finisher', 'frozen', 'Frozen finisher'],
  [1600, 'mascot', 'warlord', 'Warlord knight'],
  [1800, 'sound', 'glass', 'Glass sounds'],
  [2000, 'board', 'coral', 'Coral board'],
  [2200, 'texture', 'dots', 'Dots texture'],
  [2400, 'trail', 'frost', 'Frost trail'],
  [2600, 'aura', 'petals', 'Falling petals aura'],
  [2800, 'pieces', 'kiwen-suwi', 'Kiwen-Suwi pieces'],
  [3000, 'board', 'forest', 'Forest board'],
  [3200, 'finisher', 'blade', 'Blade finisher'],
  [4040, 'texture', 'checks', 'Checks texture'],
  [4880, 'sound', 'water', 'Water sounds'],
  [5420, 'swap', 'regroup', 'Regroup board swap'],
  [5960, 'trail', 'petals', 'Petal trail'],
  [6540, 'board', 'mint', 'Mint board'],
  [7220, 'board', 'sakura', 'Sakura board'],
  [7800, 'finisher', 'pixel', 'Pixel burst finisher'],
  [8380, 'texture', 'leather', 'Leather texture'],
  [9060, 'board', 'custom', 'Your own board colors'],
  [9140, 'mascot', 'engine', 'Engine knight'],
  [9720, 'board', 'rosewood', 'Rosewood board'],
  [10320, 'trail', 'hoofprints', 'Hoofprint trail'],
  [11400, 'sound', 'kalimba', 'Kalimba sounds'],
  [12400, 'pieces', 'cardinal', 'Cardinal pieces'],
  [13240, 'finisher', 'meteor', 'Meteor finisher'],
  [14460, 'aura', 'frost', 'Frost aura'],
  [14920, 'trail', 'pixels', 'Pixel trail'],
  [15760, 'texture', 'ripples', 'Ripples texture'],
  [16180, 'texture', 'bricks', 'Bricks texture'],
  [17000, 'sound', 'space', 'Space sounds'],
  [18420, 'trail', 'ink', 'Ink brush trail'],
  [19100, 'board', 'emerald', 'Emerald board'],
  [19940, 'pieces', 'gioco', 'Gioco pieces'],
  [20020, 'mascot', 'revenant', 'Revenant knight'],
  [20780, 'texture', 'carbon', 'Carbon texture'],
  [21600, 'finisher', 'petrify', 'Petrify finisher'],
  [22440, 'board', 'sunset', 'Sunset board'],
  [23280, 'trail', 'notes', 'Music note trail'],
  [24960, 'pieces', 'horsey', 'Horsey pieces'],
  [26220, 'trail', 'shadow', 'Shadow trail'],
  [28100, 'swap', 'vortex', 'Vortex board swap'],
  [29980, 'pieces', 'shapes', 'Shapes pieces'],
  [30060, 'mascot', 'onyx', 'Onyx knight'],
  [32480, 'finisher', 'deleted', 'Deleted finisher'],
  [35000, 'sound', 'crypt', 'Crypt sounds'],
  [38340, 'trail', 'arc', 'Electric arc trail'],
  [40440, 'swap', 'colossus', 'Colossus board swap'],
  [42520, 'finisher', 'graveyard', 'Graveyard finisher'],
  [43580, 'frame', 'foil', 'Gold foil card'],
  [44300, 'aura', 'cosmic', 'Cosmic orbit aura'],
  [44620, 'board', 'desert', 'Desert board'],
  [45660, 'finish', 'gold', 'Gold and Silver finish'],
  [46720, 'texture', 'metal', 'Brushed metal texture'],
  [47760, 'mascot', 'gilded', 'Gilded knight'],
  [48800, 'board', 'wine', 'Wine board'],
  [49860, 'frame', 'velvet', 'Royal velvet card'],
  [50900, 'texture', 'diamonds', 'Diamonds texture'],
  [51940, 'finish', 'crystal', 'Crystal finish'],
  [52980, 'board', 'ebony', 'Ebony board'],
  [54040, 'mascot', 'crystal', 'Crystal knight'],
  [55080, 'texture', 'slate', 'Slate texture'],
  [56120, 'frame', 'holo', 'Holographic card'],
  [57180, 'board', 'candy', 'Candy board'],
  [58220, 'finish', 'ember', 'Obsidian and Ember finish'],
  [59260, 'texture', 'hexagons', 'Hexagons texture'],
  [61360, 'board', 'arctic', 'Arctic board'],
  [62400, 'mascot', 'phoenix', 'Phoenix knight'],
  [63440, 'texture', 'granite', 'Granite texture'],
  [64500, 'frame', 'galaxy', 'Galaxy card'],
  [65960, 'board', 'obsidian', 'Obsidian board'],
  [66580, 'finish', 'neon', 'Neon finish'],
  [68880, 'texture', 'starry', 'Starry texture'],
  [70780, 'mascot', 'cosmic', 'Cosmic knight'],
  [71820, 'board', 'royal', 'Royal board'],
  [76000, 'glow', 'custom', 'Your own board glow'],
].map(([xp, type, key, name]) => ({ xp, type, key, name: tr(name) }));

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
// Every quest is a share of the daily goal, so it asks the same effort on every plan
// and can be finished by the time the goal is.
const share = part => g => Math.ceil(g * part);
const QUESTS = {
  clean: { text: n => tr('Solve {n} puzzles without a mistake', { n }), need: share(0.6), hit: e => e.clean },
  nohint: { text: n => tr('Solve {n} puzzles without hints', { n }), need: share(0.75), hit: e => !e.hinted },
  fast: { text: n => tr('Earn {n} speed bonuses', { n }), need: share(0.3), hit: e => e.bonus > 1 },
  mate: { text: n => tr('Solve {n} checkmate puzzles', { n }), need: share(0.2), hit: e => e.themes.includes('mate') },
  row: { text: n => tr('Get {n} right in a row, first try', { n }), need: g => Math.max(5, Math.min(15, Math.round(g * 0.1))), hit: e => e.row > 0, best: e => e.row },
  fix: { text: n => (n === 1 ? tr('Get 1 of your old mistakes right') : tr('Get {n} of your old mistakes right', { n })), need: (g, due) => Math.min(due, Math.max(1, Math.round(g * 0.05))), hit: e => e.review && e.clean },
};
const hash = text => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
// Three quests, the same all day.
export function quests(s, today) {
  if (s.quests?.day !== today) {
    const due = Object.values(s.mistakes).filter(m => m.due <= today).length;
    const pool = Object.keys(QUESTS).filter(k => k !== 'fix' || due);
    pool.sort((a, b) => hash(today + a) - hash(today + b));
    s.quests = { day: today, list: pool.slice(0, 3).map(id => ({ id, n: 0, need: QUESTS[id].need(s.goal, due) })) };
  }
  return s.quests.list.map(q => ({ id: q.id, n: q.n, goal: q.need, text: QUESTS[q.id].text(q.need), xp: questXP(s.goal), done: q.n >= q.need }));
}
// Returns the quests this solve finished, and pays their XP.
export function advance(s, today, event) {
  quests(s, today);
  const finished = [];
  for (const q of s.quests.list) {
    const def = QUESTS[q.id];
    if (q.n >= q.need || !def.hit(event)) continue;
    q.n = def.best ? Math.min(q.need, Math.max(q.n, def.best(event))) : q.n + 1;
    if (q.n === q.need) {
      s.xp += questXP(s.goal); finished.push({ text: def.text(q.need), xp: questXP(s.goal) });
      (s.count ||= {}).quests = (s.count.quests || 0) + 1;
    }
  }
  return finished;
}

/* ---------- achievements ---------- */
const count = k => s => s.count?.[k] || 0;
const beatenRivals = s => Object.values(s.beaten || {}).filter(Boolean).length;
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
  ['rival1', 'Challenger beaten', 'Beat a rival coach', 1, beatenRivals],
  ['rival4', 'Champion', 'Beat all four rival coaches', 4, beatenRivals],
  ['gauntlet15', 'Iron heart', 'Finish 3 Three hearts blocks without losing a heart', 3, count('hearts')],
  ['daily7', 'Daily habit', 'Solve 7 daily puzzles', 7, s => Object.keys(s.daily || {}).length],
  ['crowned', 'Crowned', 'Earn a crown in 5 topics', 5, s => Object.keys(s.stats || {}).filter(t => crown(s, t)).length],
  ['lessons', 'Top of the class', 'Finish every lesson', Object.keys(LESSONS).length, s => Object.values(s.lessons || {}).filter(v => v === true).length],
  ['drilled', 'Drilled', 'Finish a training set', 1, s => Object.values(s.sets || {}).reduce((n, set) => n + (set.runs || 0), 0)],
  ['lookout', 'Lookout', 'Spot 20 threats', 20, count('spot')],
  ['nemesis', 'Score settled', 'Beat a nemesis topic', 1, count('nemesis')],
].map(([id, name, text, goal, value]) => ({ id, name: tr(name), text: tr(text), goal, value, hidden: ['underpromote', 'slow', 'giant'].includes(id) }));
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
  ['rival1', 'aura', 'sigil', 'Board sigil aura'], ['rival4', 'aura', 'orbit', 'Piece orbit aura'],
  ['gauntlet15', 'aura', 'shadow', 'Shadow smoke aura'], ['daily7', 'aura', 'fireflies', 'Fireflies aura'], ['crowned', 'aura', 'halo', 'Halo aura'],
  ['redeemed', 'swap', 'sweep', 'Table sweep board swap'], ['lookout', 'swap', 'beam', 'Warp beam board swap'], ['lessons', 'swap', 'puppet', 'Puppet master board swap'],
].map(([trophy, type, key, name]) => ({ trophy, type, key, name: tr(name) }));

export function eta(s, xp, today = s.day) {
  const past = Object.entries(s.log || {}).filter(([d, e]) => d < today && e.xp > 0).slice(-7);
  const usual = PLANS[planFor(s.goal)].pool + GOAL_XP + 3 * questXP(s.goal);
  const each = past.length ? Math.max(usual / 4, past.reduce((n, [, e]) => n + e.xp, 0) / past.length) : usual;
  const n = Math.max(1, Math.ceil((xp - s.xp) / each));
  return n === 1 ? tr('≈ 1 day') : tr('≈ {n} days', { n });
}
// null when the player may use it, otherwise how to get it and how far along they are.
export function lockInfo(s, type, key) {
  const shard = Shards.rewardOf(type, key);
  if (shard) {
    const n = Shards.count(s, shard.set.id), { need } = shard;
    if (n >= need) return null;
    return { how: tr('Collect {n} {name} shards', { n: need, name: shard.set.name }), short: tr('{n} shards', { n: need }), part: n / need, progress: tr('{n} of {total}', { n, total: need }) };
  }
  const prize = TROPHY_REWARDS.find(r => r.type === type && r.key === key);
  if (prize) {
    if (s.awards?.[prize.trophy]) return null;
    const a = ACHIEVEMENTS.find(x => x.id === prize.trophy), n = Math.min(a.goal, a.value(s));
    return { trophy: a.id, how: tr('Trophy “{name}”: {text}', { name: a.name, text: a.text.toLowerCase() }), short: a.name, part: n / a.goal, progress: tr('{n} of {total}', { n, total: a.goal }) };
  }
  const foe = type === 'mascot' && rivalOf(key);
  if (foe) {
    if (!lockedAt(s, type, key)) return null;
    return { how: tr('Beat {name} on the skill path', { name: foe.name }), short: tr('Rival match'), part: Math.min(1, s.xp / foe.xp), progress: s.xp >= foe.xp ? tr('The match is open') : eta(s, foe.xp) };
  }
  const xp = type === 'backdrop' ? BACKDROP_XP[key] || 0 : lockedAt(s, type, key);
  if (!xp || s.xp >= xp) return null;
  return { how: tr('On the skill path'), short: eta(s, xp), part: s.xp / xp, progress: eta(s, xp) };
}
// Home-screen places open with the same milestones as the path's four stages.
export const BACKDROP_XP = { courtyard: 9060, castle: 19940, throne: 29980 };

// A copy of the save with everything unlocked, for trying things out. The original is not touched.
export function maxed(s, today) {
  const t = structuredClone(s), most = Math.max(PATH.at(-1).xp + 500, t.xp);
  Object.assign(t, { xp: most, pathSeen: most, solved: Math.max(999, t.solved), bestStreak: 30, bestDayStreak: 60, dayStreak: 60, lastDay: today,
    count: { brilliant: 20, great: 50, fast: 50, learned: 20, mate: 150, quests: 60, spot: 20, nemesis: 1, hearts: 3 } });
  t.shards = { day: '', ...t.shards, have: Object.fromEntries(Shards.COLLECTIONS.map(c => [c.id, Shards.FULL])) };
  t.beaten = { warlord: true, engine: true, revenant: true, onyx: true };
  t.awards = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, t.awards?.[a.id] || today]));
  t.awardsSeen = Object.keys(t.awards);
  t.seenItems = earned(t);
  return t;
}

// Everything earned so far, as "type:key".
export function earned(s) {
  return [...TROPHY_REWARDS, ...PATH, ...Object.keys(BACKDROP_XP).map(key => ({ type: 'backdrop', key })),
    ...Shards.COLLECTIONS.flatMap(c => Shards.REWARDS.map(r => ({ type: r.type, key: Shards.keyOf(c.id) })))]
    .filter(r => !lockInfo(s, r.type, r.key)).map(r => `${r.type}:${r.key}`);
}
