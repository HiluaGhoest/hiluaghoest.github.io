// The day is a run: the goal is cut into short blocks, and before each one a challenge is offered. Taking
// it changes how the block plays and pays extra; turning it down is just puzzles. No DOM, so node can test it.
import { tr } from './i18n.js';
import { PLANS, planFor } from './economy.js';

export const CARDS = {
  combo: { name: tr('Combo'), text: tr('Every 3 clean solves in a row fill the bar and pay extra XP.'), icon: 'flame' },
  hearts: { name: tr('Three hearts'), text: tr('One try each, harder every time. Three misses end it.'), icon: 'star', oneShot: true },
  oneshot: { name: tr('One shot'), text: tr('No hints and no second try. Clean solves pay double.'), icon: 'crown', oneShot: true },
  revenge: { name: tr('Revenge'), text: tr('Puzzles you missed. Solve them to clear them.'), icon: 'retry' },
  specialist: { name: tr('Specialist'), text: tr('One theme only.'), icon: 'practice' },
  // a block played without a challenge; never offered
  plain: { name: tr('Just puzzles'), icon: 'practice' },
};
export const size = goal => (goal <= 20 ? 5 : 10);
export const total = goal => Math.ceil(goal / size(goal));
// what one puzzle of this plan pays: the unit the card bonuses are counted in
export const unit = goal => Math.round(PLANS[planFor(goal)].pool / goal);

export function today(s, day) {
  if (s.block?.day !== day) s.block = { day, done: 0, off: false, now: null, offer: null, past: [], last: null };
  // a challenge saved today that has since been taken out of the game
  const b = s.block, gone = c => c && !CARDS[c.card];
  if (gone(b.offer)) b.offer = null;
  if (gone(b.now)) b.now = null;
  if (gone(b.last)) b.last = null;
  return b;
}
export const active = (s, day) => (s.block?.day === day ? today(s, day).now : null);

// Two cards to choose from. Every fourth block is a boss: tougher rules, a bigger prize.
// `easy` is for someone who has just learned the moves: friendly challenges only, and no boss.
const ALL = ['combo', 'hearts', 'oneshot', 'revenge', 'specialist'], EASY = ['combo', 'revenge'];
export function deal(s, day, themes, rnd = Math.random, easy = false) {
  const b = today(s, day);
  if (b.offer) return b.offer;
  const boss = !easy && b.done % 4 === 3, last = b.past.filter(k => k !== 'plain').at(-1);
  const pool = boss ? ['hearts', 'oneshot']
    : (easy ? EASY : ALL).filter(k => k !== 'revenge' || Object.keys(s.mistakes).length >= 3);
  // not the same one twice running, unless it is the only one there is
  if (pool.length > 1 && pool.includes(last)) pool.splice(pool.indexOf(last), 1);
  const card = pool[Math.floor(rnd() * pool.length)];
  const theme = themes[Math.floor(rnd() * themes.length)];
  return (b.offer = { card, boss, ...(card === 'specialist' ? { theme } : {}) });
}
// What the offered challenge adds, in XP. `unit` is what one puzzle pays.
export const bonus = (card, goal) => unit(goal) * ({ combo: 2, hearts: 2, oneshot: 1, revenge: 1, specialist: 2 }[card] || 0);
export const bossBonus = goal => unit(goal) * 5;

export function start(s, day, accept) {
  const b = today(s, day), choice = accept ? b.offer : { card: 'plain', boss: false };
  const length = choice.card === 'revenge' ? Math.min(size(s.goal), Object.keys(s.mistakes).length) : size(s.goal);
  b.offer = null;
  b.now = { ...choice, id: `${day}:${b.done}`, length, at: 0, clean: 0, row: 0, bars: 0, lives: 3, xp: 0, used: [], last: s.today + length >= s.goal && s.today < s.goal };
  return b.now;
}

// How much harder or easier than the player's rating the next puzzle of this block is.
export const offset = b => (b.card === 'hearts' ? -100 + b.at * 40 : 0) + (b.boss ? 150 : 0) + (b.last && !b.boss ? -150 : 0);

// One puzzle of the block is settled. Returns what it paid, and the block's result if that was the last.
export function tally(s, day, clean) {
  const b = active(s, day);
  if (!b) return null;
  // past the goal the day pays less, so the cards stop adding to it
  const pays = s.today <= s.goal, u = unit(s.goal);
  let xp = 0, bar = false;
  b.at++;
  if (clean) {
    b.clean++; b.row++;
    if (b.card === 'combo' && b.row % 3 === 0) { b.bars++; bar = true; if (pays) xp += u * 2; }
    if ((b.card === 'oneshot' || b.card === 'revenge') && pays) xp += u;
  } else { b.row = 0; if (b.card === 'hearts') b.lives--; }
  const over = b.at >= b.length || b.lives <= 0;
  let result = null;
  if (over) {
    const survived = b.lives > 0, good = b.clean >= Math.ceil(b.length * .6);
    if (pays) {
      if (b.card === 'hearts' && survived) xp += u * 2 * b.lives;
      if (b.card === 'specialist' && good) xp += u * 2;
      if (b.boss && survived && good) xp += u * 5;
    }
    if (b.card === 'hearts' && b.lives === 3) (s.count ||= {}).hearts = (s.count.hearts || 0) + 1;
  }
  b.xp += xp; s.xp += xp;
  if (over) {
    result = { card: b.card, boss: b.boss, clean: b.clean, length: b.length, xp: b.xp, beaten: b.boss && b.lives > 0 && b.clean >= Math.ceil(b.length * .6) };
    const day_ = s.block;
    if (b.card !== 'plain') (s.count ||= {}).challenges = (s.count.challenges || 0) + 1;
    day_.done++; day_.past.push(b.card); day_.last = result; day_.now = null;
  }
  return { xp, bar, result };
}
