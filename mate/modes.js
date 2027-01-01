// Rules for the special runs (placement, lessons, daily puzzle, gauntlet, rival matches), topic mastery,
// the nemesis and what the coach remembers. No DOM, so node can test it.
import { tr, lang, locale } from './i18n.js';
import { MEMORY } from './coaches-pt.js';
import * as P from './progress.js';

/* ---------- picking puzzles ---------- */
const pools = new WeakMap();
const everything = pack => {
  if (!pools.has(pack)) pools.set(pack, Object.values(pack).flat().sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  return pools.get(pack);
};
// A random unused puzzle near `rating`, widening until there are a few to choose from.
export function near(pool, rating, used, rnd = Math.random) {
  for (const width of [75, 150, 300, 600, 4000]) {
    const found = pool.filter(p => Math.abs(p[3] - rating) <= width && !used.has(p[0]));
    if (found.length >= 3 || (width === 4000 && found.length)) return found[Math.floor(rnd() * found.length)];
  }
  return pool[Math.floor(rnd() * pool.length)];
}

/* ---------- runs ----------
   A run hands out puzzles and hears how each one went.
   oneShot: a mistake ends the puzzle. free: hints cost nothing. */
function base(kind, extra) {
  const used = new Set();
  return {
    kind, oneShot: false, free: false, hints: true, count: 0, clean: 0, used, ...extra,
    take(raw) { used.add(raw[0]); return raw; },
  };
}

export const LEVELS = [
  ['new', tr('I am new to chess'), 500], ['rules', tr('I know the rules'), 800],
  ['club', tr('I play fairly often'), 1250], ['strong', tr('I am a strong player'), 1700],
];
const STEPS = [250, 200, 150, 100, 75];
export function placement(store, pack, rnd) {
  return base('placement', {
    oneShot: true, hints: false,
    // someone new to chess starts on one-move puzzles and moves on by solving them
    next() {
      const pool = everything(pack);
      return this.take(near(store.rating <= 650 ? pool.filter(p => p[2].split(' ').length === 2) : pool, store.rating, this.used, rnd));
    },
    result(ok) {
      const move = STEPS[this.count] || 50;
      store.rating = Math.max(400, Math.min(2800, store.rating + (ok ? move : -move)));
      this.count++; if (ok) this.clean++;
    },
    over() { return this.count >= STEPS.length; },
    hud() { return tr('Placement {n} of {total}', { n: Math.min(this.count + 1, STEPS.length), total: STEPS.length }); },
  });
}

// What each topic means, in the words shown before its three guided puzzles.
export const LESSONS = {
  mateIn1: [tr('Checkmate in one'), tr('Checkmate means the king is attacked and nothing can save it. It cannot step away, nothing can block, and nothing can take the attacker. Look at every check you have.')],
  mateIn2: [tr('Checkmate in two'), tr('First a move that leaves them little choice, then the mate. Checks come first, because they limit the reply the most.')],
  mateIn3: [tr('Checkmate in three'), tr('Keep the king in a net. Before each check, picture which squares it can still reach.')],
  fork: [tr('The fork'), tr('One piece attacks two things at once. They can only save one. Knights are famous for it, but any piece can fork.')],
  pin: [tr('The pin'), tr('A piece cannot move, or does not want to, because something more valuable stands behind it. A pinned piece is a poor defender.')],
  skewer: [tr('The skewer'), tr('The pin turned around. You attack the valuable piece in front, it moves, and you take what was behind it.')],
  discoveredAttack: [tr('The discovered attack'), tr('Move one piece out of the way and a second one, behind it, suddenly attacks. Two threats appear with one move.')],
  hangingPiece: [tr('The loose piece'), tr('A piece nothing defends can simply be taken. Before anything else, check what is left unprotected.')],
  deflection: [tr('Deflection'), tr('A defender has a job. Force it to leave, and what it was guarding falls.')],
  attraction: [tr('Attraction'), tr('Lure a piece, often the king, onto a square where it can be forked, pinned or mated. A sacrifice is often the bait.')],
  sacrifice: [tr('The sacrifice'), tr('Give up material on purpose to get something bigger: mate, more material, or an unstoppable pawn. Calculate before you give.')],
  quietMove: [tr('The quiet move'), tr('Not a check, not a capture, but it sets a threat they cannot meet. Ask what your piece would do next if they did nothing.')],
  endgame: [tr('The endgame'), tr('With few pieces left the king becomes a fighter, and every pawn may become a queen. Count the moves in any pawn race.')],
};
export function lesson(store, pack, topic) {
  const easy = [...pack[topic]].sort((a, b) => a[3] - b[3]).slice(20, 200);
  let i = 0;
  return base('lesson', {
    topic, free: true,
    next() { return this.take(easy[(i++ * 37) % easy.length]); },
    result(ok) { this.count++; if (ok) this.clean++; },
    over() { return this.count >= 3; },
    hud() { return tr('Lesson {n} of {total}', { n: Math.min(this.count + 1, 3), total: 3 }); },
  });
}

export const hash = text => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
// The same puzzle for everyone on a given date, with no server.
export function dailyPick(pack, day) {
  const pool = everything(pack).filter(p => p[3] >= 900 && p[3] <= 1500);
  return pool[hash('daily' + day) % pool.length];
}
export function daily(store, pack, day) {
  return base('daily', {
    day,
    next() { return this.take(dailyPick(pack, day)); },
    result(ok) { this.count++; if (ok) this.clean++; },
    over() { return this.count >= 1; },
    hud() { return tr('Daily puzzle'); },
  });
}
export function shareText(day, entry) {
  const [m, s] = [Math.floor(entry.seconds / 60), String(entry.seconds % 60).padStart(2, '0')];
  return tr('Knightwise daily {day}', { day }) + '\n' + tr(entry.clean ? '♞ Solved first try in {time}' : '♞ Solved in {time}', { time: `${m}:${s}` });
}

export function gauntlet(store, pack, rnd) {
  return base('gauntlet', {
    oneShot: true, hints: false, lives: 3, score: 0,
    next() { return this.take(near(everything(pack), 500 + this.score * 70, this.used, rnd)); },
    result(ok) { this.count++; if (ok) this.score++; else this.lives--; },
    over() { return this.lives <= 0; },
    hud() { return `${'♥'.repeat(this.lives)}${'♡'.repeat(3 - this.lives)}  ${tr('{n} solved', { n: this.score })}`; },
  });
}

// The first four coaches are won from their owner instead of simply appearing. `xp` opens the match.
export const RIVALS = [
  { key: 'warlord', name: tr('the Warlord'), place: tr('The stables'), xp: 1600, hp: 5, offset: -150, themes: ['hangingPiece', 'fork'],
    intro: tr('You leave pieces lying around? I collect them.'), win: tr('Well fought. I ride with you now.'), lose: tr('Come back when your pieces are guarded.') },
  { key: 'engine', name: tr('the Engine'), place: tr('The courtyard'), xp: 9140, hp: 6, offset: -50, themes: ['pin', 'skewer', 'discoveredAttack'],
    intro: tr('I have calculated your lines. All of them.'), win: tr('Result unexpected. Updating loyalties.'), lose: tr('Outcome as predicted.') },
  { key: 'revenant', name: tr('the Revenant'), place: tr('The castle'), xp: 20020, hp: 7, offset: 0, themes: ['mateIn1', 'mateIn2'],
    intro: tr('Every king falls. Show me you know how.'), win: tr('Then I will haunt them for you.'), lose: tr('The dead are patient.') },
  { key: 'onyx', name: tr('Onyx'), place: tr('The throne room'), xp: 30060, hp: 8, offset: 100, themes: ['deflection', 'quietMove', 'sacrifice'],
    intro: tr('The quiet moves decide who rules.'), win: tr('You see in the dark. I am yours.'), lose: tr('Not yet.') },
];
export const rivalOf = key => RIVALS.find(r => r.key === key);
export function rival(store, pack, key, rnd) {
  const foe = rivalOf(key);
  const pool = foe.themes.flatMap(t => pack[t]);
  return base('rival', {
    foe, oneShot: true, hints: false, lives: 3, hp: foe.hp,
    next() { return this.take(near(pool, store.rating + foe.offset, this.used, rnd)); },
    result(ok) { this.count++; if (ok) this.hp--; else this.lives--; },
    over() { return this.lives <= 0 || this.hp <= 0; },
    won() { return this.hp <= 0; },
    hud() { return `${'♥'.repeat(Math.max(0, this.lives))}${'♡'.repeat(3 - this.lives)}  vs ${tr(foe.name).replace(/^(the|o|a) /i, '')} ${this.hp}`; },
  });
}
// Coaches already earned with XP stay earned.
export function seedRivals(s) {
  if (s.rivalsSeeded) return;
  s.beaten ||= {};
  for (const [key, xp] of [['warlord', 1600], ['engine', 5300], ['revenant', 14080], ['onyx', 27460]])
    if (s.xp >= xp || s.mascot === key) s.beaten[key] = true;
  s.rivalsSeeded = true;
}

/* ---------- mastery ---------- */
export const CROWNS = ['', tr('Bronze'), tr('Silver'), tr('Gold')];
// Saves from before the recent list existed start it from their totals.
function history(right, wrong) {
  const total = right + wrong, n = Math.min(20, Math.max(0, total)), good = total > 0 ? Math.round(right / total * n) : 0;
  return Array.from({ length: n }, (_, i) => (i >= n - good ? 1 : 0));
}
export function crown(s, theme) {
  const x = s.stats[theme], list = s.recentBy?.[theme] || (x ? history(x.right, x.wrong) : []);
  const tried = list.length, acc = tried ? list.filter(Boolean).length / tried : 0;
  return tried >= 20 && acc >= 0.9 ? 3 : tried >= 12 && acc >= 0.75 ? 2 : tried >= 8 && acc >= 0.6 ? 1 : 0;
}

/* ---------- nemesis ---------- */
function weakest(s, today) {
  let worst = null;
  for (const [theme, x] of Object.entries(s.stats)) {
    if (!P.THEMES[theme] || (s.spared?.[theme] || '') > today) continue;
    const recent = s.recentBy?.[theme] || [];
    const tried = recent.length || x.right + x.wrong;
    const acc = recent.length ? recent.filter(Boolean).length / tried : x.right / tried;
    if (tried >= 5 && acc < 0.75 && (!worst || acc < worst.acc)) worst = { theme, acc };
  }
  return worst?.theme;
}
export function nemesis(s, today = P.dayOf()) {
  if (!s.nemesis) {
    const theme = weakest(s, today);
    if (theme) s.nemesis = { theme, hp: 8, max: 8 };
  }
  return s.nemesis || null;
}

/* ---------- after every first answer ---------- */
// Returns what changed, for the coach to remark on.
export function outcome(s, themes, ok, today = P.dayOf()) {
  const news = { crowns: [], beaten: null, xp: 0 };
  s.recentBy ||= {}; s.misses ||= [];
  for (const t of themes) {
    if (!P.THEMES[t]) continue;
    // the totals already count this answer
    const x = s.stats[t];
    s.recentBy[t] ||= x ? history(x.right - (ok ? 1 : 0), x.wrong - (ok ? 0 : 1)) : [];
    const before = crown(s, t), list = s.recentBy[t];
    list.push(ok ? 1 : 0);
    if (list.length > 20) list.shift();
    const after = crown(s, t);
    if (after > before) news.crowns.push([t, after]);
    if (!ok) s.misses.push([today, t]);
  }
  if (s.misses.length > 80) s.misses.splice(0, s.misses.length - 80);
  const foe = s.nemesis;
  if (foe && themes.includes(foe.theme)) {
    foe.hp = Math.max(0, Math.min(foe.max, foe.hp + (ok ? -1 : 1)));
    if (!foe.hp) {
      news.beaten = foe.theme; news.xp = 200; s.xp += 200;
      (s.spared ||= {})[foe.theme] = P.addDays(today, 7);
      (s.count ||= {}).nemesis = (s.count.nemesis || 0) + 1;
      s.nemesis = null;
    }
  }
  return news;
}

/* ---------- what the coach remembers ---------- */
const VOICE = {
  classic: { away: n => `${n} days away. The board kept your seat.`, weak: (t, n) => `${t} caught you ${n} times this week. Let’s watch for it.`,
    again: d => `You missed this one on ${d}. Look once more.`, streak: n => `${n} days in a row. That is how it sticks.`, crown: t => `Your ${t.toLowerCase()} work is showing.` },
  cute: { away: n => `You’re back! It’s been ${n} whole days.`, weak: (t, n) => `${t} got you ${n} times this week. We’ll get it back!`,
    again: d => `Ooh, this is the one from ${d}. You can do it!`, streak: n => `${n} days together! I’m so happy.`, crown: t => `Look at your ${t.toLowerCase()} go!` },
  warlord: { away: n => `${n} days gone. Your blade needs sharpening.`, weak: (t, n) => `${t} has beaten you ${n} times this week. Answer it.`,
    again: d => `This one struck you on ${d}. Strike back.`, streak: n => `${n} days of war without rest. Good.`, crown: t => `${t} bows to you.` },
  revenant: { away: n => `${n} days. I counted each one.`, weak: (t, n) => `${n} times this week, ${t.toLowerCase()} buried you. Rise.`,
    again: d => `A ghost from ${d}. Lay it to rest.`, streak: n => `${n} days, unbroken. Even I am moved.`, crown: t => `${t} fears you now.` },
  engine: { away: n => `Absence logged: ${n} days.`, weak: (t, n) => `Pattern detected: ${t.toLowerCase()}, ${n} errors this week.`,
    again: d => `Position previously failed on ${d}. Recompute.`, streak: n => `Consecutive days: ${n}. Efficiency rising.`, crown: t => `${t} proficiency upgraded.` },
  onyx: { away: n => `${n} days. I almost noticed.`, weak: (t, n) => `${t}, ${n} times this week. A hobby now?`,
    again: d => `Remember ${d}? I do, sadly.`, streak: n => `${n} days running. Are you unwell?`, crown: t => `${t}: you’re passable at it now.` },
  gilded: { away: n => `${n} days without polish. I’m tarnishing.`, weak: (t, n) => `${t} has cost you ${n} times this week. Unaffordable.`,
    again: d => `The piece we mispriced on ${d}.`, streak: n => `${n} days. A golden run.`, crown: t => `Your ${t.toLowerCase()} is gleaming.` },
  crystal: { away: n => `${n} days have settled like dust.`, weak: (t, n) => `${t} has clouded your view ${n} times this week.`,
    again: d => `This one cracked on ${d}. Look through it again.`, streak: n => `${n} days, clear and unbroken.`, crown: t => `${t} is coming into focus.` },
  cosmic: { away: n => `${n} sunrises since your last visit.`, weak: (t, n) => `${t} pulled you in ${n} times this week. Break orbit.`,
    again: d => `A comet from ${d} returns.`, streak: n => `${n} days in orbit. Lovely.`, crown: t => `${t} shines brighter for you.` },
};
const voice = s => { const set = lang === 'pt' ? MEMORY : VOICE; return set[s.mascot] || set.classic; };
const weekday = day => new Date(day + 'T12:00:00').toLocaleDateString(locale, { weekday: 'long' });
export function greetingMemory(s, today = P.dayOf()) {
  const gap = s.lastDay ? Math.round((new Date(today) - new Date(s.lastDay)) / 864e5) : 0;
  if (gap >= 3) return voice(s).away(gap);
  const week = P.addDays(today, -6), count = {};
  for (const [d, t] of s.misses || []) if (d >= week) count[t] = (count[t] || 0) + 1;
  const worst = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  if (worst && worst[1] >= 3) return voice(s).weak(P.THEMES[worst[0]], worst[1]);
  if (s.dayStreak >= 3) return voice(s).streak(s.dayStreak);
  return null;
}
export const againMemory = (s, on) => (on && on !== P.dayOf() ? voice(s).again(weekday(on)) : null);
export const crownMemory = (s, theme) => voice(s).crown(P.THEMES[theme]);

/* ---------- training set: the same puzzles again and again ---------- */
export function setRun(pack, set) {
  const byId = new Map((pack[set.theme] || []).map(p => [p[0], p])), ids = set.ids.filter(id => byId.has(id));
  set.ids = ids; set.at = Math.min(set.at, ids.length - 1);
  return base('set', {
    oneShot: true, hints: false, theme: set.theme,
    next() { return byId.get(ids[set.at] ?? ids[0]); },
    result(ok) { this.count++; if (ok) this.clean++; },
    over() { return !!this.lap; },
    hud() { return tr('Set {n} of {total}', { n: Math.min(set.at + 1, ids.length), total: ids.length }); },
  });
}

/* ---------- what are they threatening? ---------- */
export const SPOT_ROUNDS = 5;
export function spot(store, pack, rnd = Math.random) {
  return base('spot', {
    hints: false,
    next() { const p = near(everything(pack), store.rating, this.used, rnd); this.used.add(p[0]); return p; },
    result(ok) { this.count++; if (ok) this.clean++; },
    over() { return this.count >= SPOT_ROUNDS; },
    hud() { return tr('Threat {n} of {total}', { n: Math.min(this.count + 1, SPOT_ROUNDS), total: SPOT_ROUNDS }); },
  });
}
