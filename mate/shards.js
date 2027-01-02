// Shards: four small wins a day, one at each quarter of the daily goal. Each collection belongs to a kind of
// puzzle, and which shard drops follows what was solved to earn it. No DOM, so node can test it.
import { tr } from './i18n.js';

export const GROUPS = {
  mates: { name: tr('Checkmate puzzles') },
  tactics: { name: tr('Tactics: forks, pins, skewers') },
  combos: { name: tr('Sacrifices and quiet moves') },
  endgames: { name: tr('Endgame puzzles') },
};
// Within a kind, a collection opens when the one before it is full. The simpler four come first.
export const COLLECTIONS = [
  { id: 'frost', group: 'mates', name: tr('Frost'), color: '#7fd8ff' },
  { id: 'venom', group: 'tactics', name: tr('Venom'), color: '#8fdc4a' },
  { id: 'storm', group: 'combos', name: tr('Storm'), color: '#4aa8ff' },
  { id: 'forest', group: 'endgames', name: tr('Forest'), color: '#35b37e' },
  { id: 'blossom', group: 'mates', name: tr('Blossom'), color: '#ff9ac1' },
  { id: 'cosmos', group: 'tactics', name: tr('Cosmos'), color: '#a98bff' },
  { id: 'clockwork', group: 'combos', name: tr('Clockwork'), color: '#e08a3c' },
  { id: 'kintsugi', group: 'endgames', name: tr('Kintsugi'), color: '#f1e3c0' },
];
export const PER_REWARD = 3, SMALL = 4, FULL = PER_REWARD * SMALL;
export const DAILY = 4, PER_KIND = 2;      // at most two of a kind a day, so one favourite cannot earn them all
export const WAIT = 5;                     // a shard held back by that limit needs this many puzzles of another kind

export function groupOf(themes) {
  const has = (...list) => list.some(t => themes.includes(t));
  if (themes.some(t => t.startsWith('mate'))) return 'mates';
  if (has('endgame')) return 'endgames';
  if (has('sacrifice', 'deflection', 'attraction', 'quietMove')) return 'combos';
  return 'tactics';
}
// What a collection gives, and how many of its shards each thing takes.
export const REWARDS = [
  { type: 'trail', need: 3, name: tr('Trail') },
  { type: 'sound', need: 6, name: tr('Sound pack') },
  { type: 'finish', need: 9, name: tr('Piece finish') },
  { type: 'statue', need: 12, name: tr('Queen and statue') },
  { type: 'cardbg', need: 12, name: tr('Card background') },
  { type: 'overlay', need: 12, name: tr('Card overlay') },
  { type: 'frame', need: 12, name: tr('Card border') },
];
export const PREFIX = 's-';
// the key a collection's reward goes by among the other cosmetics
export const keyOf = id => PREFIX + id;
export const rewardOf = (type, key) => {
  if (!String(key).startsWith(PREFIX)) return null;
  const set = COLLECTIONS.find(c => keyOf(c.id) === key), prize = REWARDS.find(r => r.type === type);
  return set && prize ? { set, ...prize } : null;
};
export const named = build => Object.fromEntries(COLLECTIONS.map(c => [keyOf(c.id), build(c)]));
export const count = (s, id) => s.shards?.have[id] || 0;
export const openIn = (s, group) => COLLECTIONS.find(c => c.group === group && count(s, c.id) < FULL);

// Brought up to `today`. Quarters already passed before shards existed, or on a changed plan, are not paid.
function day(s, today, solvedBefore) {
  s.shards ||= { have: {}, day: '' };
  const d = s.shards;
  if (d.day !== today) Object.assign(d, { day: today, got: [], recent: [], paid: Math.min(DAILY, Math.floor(solvedBefore * DAILY / s.goal)), held: false });
  return d;
}

// Call once for every puzzle solved, after it is counted in s.today. Returns the collections that gained a shard.
export function solved(s, themes, today, random = Math.random) {
  const d = day(s, today, s.today - 1);
  d.recent.push(groupOf(themes));
  if (d.recent.length > 60) d.recent.shift();
  const gained = [], reached = Math.min(DAILY, Math.floor(s.today * DAILY / s.goal));
  while (d.paid < reached) {
    const open = Object.keys(GROUPS).filter(g => openIn(s, g));
    if (!open.length) break;
    // near the very end, with one kind left, the limit would only get in the way
    const limit = open.length > 1 ? PER_KIND : DAILY;
    const pool = d.recent.filter(g => open.includes(g) && d.got.filter(id => COLLECTIONS.find(c => c.id === id).group === g).length < limit);
    if (pool.length < (d.held ? Math.min(WAIT, Math.ceil(s.goal / DAILY)) : 1)) {
      // start counting the other kinds from here
      if (!d.held) { d.held = true; d.recent = []; }
      break;
    }
    const set = openIn(s, pool[Math.floor(random() * pool.length)]);
    d.have[set.id] = count(s, set.id) + 1;
    d.got.push(set.id); d.paid++; d.recent = []; d.held = false;
    gained.push(set);
  }
  return gained;
}
export const todays = (s, today) => (s.shards?.day === today ? s.shards.got : []);
export const held = (s, today) => (s.shards?.day === today && s.shards.held ? s.shards : null);

// a cut gem in the collection's color
export const gem = (color, cls = '') => `<svg class="gem ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l8 7-8 15L4 8z" fill="${color}"/><path d="M12 1l8 7h-8z" fill="#fff" opacity=".45"/><path d="M4 8h8v15z" fill="#000" opacity=".18"/></svg>`;
