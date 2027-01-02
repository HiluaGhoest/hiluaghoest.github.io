// The Style screen: browse, try on and equip every cosmetic. Trying something on never changes the game.
import { tr } from './i18n.js';
import * as P from './progress.js';
import * as R from './rewards.js';
import * as A from './art.js';
import * as Card from './cardfx.js';
import { statueImg, queenImg, CATALOG, BOARDS, TEXTURES, ARROWS, TITLES, FRAMES, swatch, pieceImg } from './looks.js';
import * as Swap from './swap.js';
import { perform } from './acts.js';
import * as Shards from './shards.js';
import { CATEGORIES, PACKS, setup, sample, voicer, finisherSound } from './sound.js';
import { finisher, stop, trail, SPEEDS } from './effects.js';
import { COACHES, say } from './persona.js';
import * as picker from './picker.js';

const $ = id => document.getElementById(id);
let app;                                        // { store, save, equip, play }
export const init = context => (app = context);

const CATS = [['coach', tr('Coach')], ['board', tr('Board')], ['finisher', tr('Animations')], ['effects', tr('Trails')], ['sound', tr('Sound')],
  ['card', tr('Player card')], ['places', tr('Places')], ['shards', tr('Shards')], ['rewards', tr('Rewards')]];
const HOME = { mascot: 'coach', aura: 'coach', board: 'board', texture: 'board', pieces: 'board', finish: 'board', glow: 'board', finisher: 'finisher', swap: 'finisher', trail: 'effects', sound: 'sound', title: 'card', frame: 'card', cardbg: 'card', overlay: 'card', statue: 'places', backdrop: 'places' };
const names = type => (type === 'texture' ? Object.fromEntries(Object.entries(TEXTURES).map(([k, t]) => [k, t[0]])) : CATALOG[type].items);
let mine = false;                               // show only what is owned
let cat = 'coach', pick = null /* { type, key } being looked at */, soundCat = 'move', fresh = new Set();

const equippedKey = type => (type === 'sound' ? setup(app.store, soundCat).pack : app.store[type]);
// What the previews show: the player's real choices with the thing being tried on laid over them.
const look = () => ({ ...app.store, ...(pick && pick.type !== 'sound' ? { [pick.type]: pick.key } : {}), ...(editing() ? picker.colors() : {}), ...(glowing() ? { glowColors: picker.glow() } : {}) });
// The picker is open while the Custom board is the one being looked at (or worn).
const editing = () => cat === 'board' && (pick?.type === 'board' ? pick.key : app.store.board) === 'custom' && !R.lockInfo(app.store, 'board', 'custom');
const glowing = () => cat === 'board' && (pick ? pick.type === 'glow' && pick.key === 'custom' : app.store.glow === 'custom' && !editing()) && !R.lockInfo(app.store, 'glow', 'custom');
const glowUnsaved = () => glowing() && picker.glow().join() !== app.store.glowColors.join();
const unsaved = () => editing() && (picker.colors().light !== app.store.light || picker.colors().dark !== app.store.dark);
export const unseen = s => R.earned(s).filter(id => !s.seenItems.includes(id));

/* ---------- player card (also used on the home screen) ---------- */
export function playerCard(s, choice = s) {
  const rank = P.rank(s.rating), won = Object.keys(s.awards).length;
  const shown = (s.showcase.length ? s.showcase.filter(id => s.awards[id]) : Object.keys(s.awards).slice(-3)).slice(0, 3);
  const scene = Card.backdrop(choice.cardbg), over = Card.drift(choice.overlay);
  // an overlay on a plain card gets an evening sky behind it, or pale snow would vanish into the card
  const back = scene || over ? `<span class="back">${scene || '<span class="dusk"></span>'}${over}</span>` : '';
  return `<span class="pcard fr-${choice.frame}${back ? ' dressed' : ''}">${back}<span class="face">${A.mascot('idle', '', choice.mascot, choice.aura)}</span>
    <span class="who"><strong>${s.name ? `${s.name} · ` : ''}${TITLES[choice.title] || TITLES.newcomer}</strong><small>${tr('{rank} {rating} · {n} of {total} trophies', { rank: rank.name, rating: s.rating, n: won, total: R.ACHIEVEMENTS.length })}</small>
    <span class="meter"><i style="width:${rank.part * 100}%"></i></span></span>
    <span class="cups">${[0, 1, 2].map(i => `<i>${shown[i] ? A.medal(shown[i]) : ''}</i>`).join('')}</span>${Card.edge(choice.frame)}</span>`;
}

/* ---------- previews ---------- */
function mini(choice, pieces, cls = '') {
  const s = app.store, [, light, dark] = BOARDS[choice.board] || BOARDS.lavender;
  const vars = `--sq-l:${light || choice.light};--sq-d:${dark || choice.dark};--tex:${(TEXTURES[choice.texture] || TEXTURES.none)[1].replaceAll('"', '&quot;')}`;
  let html = '';
  for (let i = 0; i < 12; i++) {
    const p = pieces[i];
    html += `<span class="sq ${(i + (i / 4 | 0)) % 2 ? 'dark' : ''}" data-i="${i}" style="--pos:${(i % 4) * 33.3}% ${(i / 4 | 0) * 33.3}%">${p ? (p === 'wq' && queenImg(choice.statue, 'w')) || pieceImg(choice.pieces, p[0], p[1], choice.finish) : ''}</span>`;
  }
  const glow = choice.glowColors.map((c, i) => `;--g${i + 1}:${c}`).join('');
  return `<div class="mini boardfx ${cls}" data-board="${choice.board}" data-glow="${choice.glow}" data-move="${choice.glowMove}" style="${vars}${glow}"><span class="aglow" aria-hidden="true"><i></i></span><span class="asheen" aria-hidden="true"><i></i></span><div class="grid">${html}</div></div>`;
}
const POSITION = { board: { 1: 'bk', 3: 'bn', 4: 'wp', 6: 'bb', 9: 'wq', 11: 'wr' }, finisher: { 2: 'bk', 5: 'wq', 10: 'wk' }, effects: { 8: 'wn', 3: 'bp' } };
// A whole board, because a swap needs both armies to make sense.
const START = ['r.bq.rk./pp..bppp/..n..n../...pp.../..B.P.../..NP.N../PPP..PPP/R.BQ.RK.', '......k./.....ppp/....p.../...n..../.q....../.P...QP./.....PBP/...R..K.'];
let shown = 0;
const squares = (choice, rows) => rows.split('/').flatMap((row, r) => [...row].map((ch, c) =>
  `<span class="sq ${(r + c) % 2 ? 'dark' : ''}">${ch === '.' ? '' : (ch === 'Q' && queenImg(choice.statue, 'w')) || pieceImg(choice.pieces, ch === ch.toUpperCase() ? 'w' : 'b', ch.toLowerCase(), choice.finish)}</span>`)).join('');
function swapPreview(choice) {
  const [, light, dark] = BOARDS[choice.board] || BOARDS.lavender;
  return `<div class="swapshow" style="--sq-l:${light || choice.light};--sq-d:${dark || choice.dark}"><div class="swapboard">${squares(choice, START[shown])}</div></div>
    <div class="tries"><button data-demo>${tr('Play it again')}</button></div>`;
}
function preview(choice) {
  if (cat === 'coach') {
    const skin = choice.mascot;
    return `<div class="coachshow"><div id="tryCoach">${A.mascot('idle', 'bob', skin, choice.aura)}</div>
      <p id="tryLine">${(COACHES[skin] || COACHES.classic).trait}</p></div>
      <div class="tries">${[['home', tr('Greet')], ['win', tr('Win')], ['mistake', tr('Mistake')], ['mate', tr('Checkmate')]].map(([e, n]) => `<button data-react="${e}">${n}</button>`).join('')}</div>`;
  }
  if (cat === 'board') return mini(choice, POSITION.board);
  if (cat === 'finisher' && pick?.type === 'swap') return swapPreview(choice);
  if (cat === 'finisher') return mini(choice, POSITION.finisher) + `<div class="tries"><button data-demo>${tr('Play it again')}</button></div>`;
  if (cat === 'effects') {
    const at = i => `${(i % 4) + .5},${(i / 4 | 0) + .5}`;
    const arrow = (a, b, key) => { const [x1, y1] = at(a).split(',').map(Number), [x2, y2] = at(b).split(',').map(Number), an = Math.atan2(y2 - y1, x2 - x1);
      const tip = (d, side) => `${x2 - d * Math.cos(an) - side * Math.sin(an)},${y2 - d * Math.sin(an) + side * Math.cos(an)}`;
      return `<g style="--a:${ARROWS[key][1]}"><polyline points="${x1},${y1} ${tip(.3, 0)}"/><polygon points="${tip(.02, 0)} ${tip(.42, .24)} ${tip(.42, -.24)}"/></g>`; };
    return `<div class="withmarks">${mini(choice, POSITION.effects)}<svg class="marks" viewBox="0 0 4 3">${arrow(0, 9, choice.arrowGood)}${arrow(5, 3, choice.arrowBad)}${arrow(6, 11, choice.arrowUser)}</svg></div>
      <div class="tries"><button data-demo>${tr('Move the knight')}</button></div>`;
  }
  if (cat === 'sound') return `<div class="soundshow">${A.icon('speaker')}<strong>${CATEGORIES[soundCat]}</strong><button class="btn ghost" data-demo>${tr('Listen')}</button></div>`;
  if (cat === 'card') return playerCard(app.store, choice);
  if (cat === 'places') return `<div class="place">${A.scenery(placeFor(app.store, choice.backdrop))}<div class="talk">${say(choice.mascot, 'home')}</div><div class="who">${A.seated(placeFor(app.store, choice.backdrop), A.mascot('idle', '', choice.mascot, choice.aura))}</div>${statueImg(choice.statue)}</div>`;
  return '';
}
export const placeFor = (s, key) => (key !== 'auto' ? key : s.xp >= R.BACKDROP_XP.throne ? 'throne' : s.xp >= R.BACKDROP_XP.castle ? 'castle' : s.xp >= R.BACKDROP_XP.courtyard ? 'courtyard' : 'stables');

function stage() {
  if (cat === 'rewards') return '';
  const s = app.store, choice = look();
  const type = pick?.type, lock = pick && R.lockInfo(s, type, pick.key);
  const on = pick && equippedKey(type) === pick.key;
  const base = type && CATALOG[type].base;
  const changed = type => type === 'board' && unsaved() || type === 'glow' && glowUnsaved();
  let bar = glowUnsaved() && !pick ? `<div class="about"><strong>${tr('Your glow')}</strong><small>${tr('Not saved yet')}</small></div><button class="btn primary" data-equip>${tr('Save colors')}</button>`
    : unsaved() ? `<div class="about"><strong>${tr('Custom')}</strong><small>${tr('Not saved yet')}</small></div><button class="btn primary" data-equip>${tr('Save colors')}</button>`
    : `<p class="hint">${tr('Tap anything below to try it on.')}</p>`;
  if (pick) {
    const label = names(type)[pick.key];
    const info = lock ? `<small>${lock.how} (${lock.progress})</small><span class="meter"><i style="width:${Math.min(1, lock.part) * 100}%"></i></span>`
      : `<small>${CATALOG[type].kind}${on ? ', ' + tr('equipped') : ''}</small>`;
    const button = lock ? `<button class="btn ghost" disabled>${A.icon('lock')}${tr('Locked')}</button>`
      : !on ? `<button class="btn primary" data-equip>${tr('Equip')}</button>`
      : changed(type) ? `<button class="btn primary" data-equip>${tr('Save colors')}</button>`
      : pick.key !== base && type !== 'sound' ? `<button class="btn ghost" data-unequip>${tr('Unequip')}</button>`
      : `<button class="btn ghost" disabled>${A.icon('check')}${tr('Equipped')}</button>`;
    bar = `<div class="about"><strong>${label}</strong>${info}</div>${button}`;
  }
  return `<div class="stagecard"><div class="show">${preview(choice)}</div><div class="equipbar">${bar}</div></div>`;
}

/* ---------- tiles ---------- */
function tiles(type, title, wide = '') {
  const s = app.store;
  return `<h2 class="group">${title || CATALOG[type].kind}</h2><div class="items ${wide}">` + Object.entries(names(type)).filter(([key]) => !mine || !R.lockInfo(s, type, key)).map(([key, name]) => {
    const lock = R.lockInfo(s, type, key), on = equippedKey(type) === key, looking = pick?.type === type && pick.key === key;
    return `<button class="item${looking ? ' looking' : ''}${on ? ' on' : ''}${lock ? ' locked' : ''}" data-type="${type}" data-key="${key}"
      aria-pressed="${looking}" aria-label="${name}${lock ? ', ' + tr('locked') : on ? ', ' + tr('equipped') : ''}">
      ${fresh.has(`${type}:${key}`) ? `<span class="new">${tr('New')}</span>` : ''}${type === 'title' ? '' : swatch(type, key, s)}<span>${name}</span>
      ${lock ? `<em>${A.icon('lock')}${lock.short}</em>` : on ? `<em class="using">${A.icon('check')}${tr('On')}</em>` : ''}</button>`;
  }).join('') + '</div>';
}
function arrowRow(key, label) {
  return `<div class="colors"><span>${label}</span><div>${Object.entries(ARROWS).map(([k, [name, hex]]) =>
    `<button data-arrow="${key}" data-key="${k}" style="--c:${hex}" aria-pressed="${app.store[key] === k}" aria-label="${label}: ${name}"></button>`).join('')}</div></div>`;
}
const speeds = (key, label) => `<div class="speed"><span>${label}</span><div class="seg" role="group" aria-label="${label}">${Object.entries(SPEEDS).map(([k, n]) =>
  `<button data-speed="${key}" data-key="${k}" aria-pressed="${app.store[key] === k}">${n}</button>`).join('')}</div></div>`;
const toggle = (id, label, on) => `<label class="row"><span>${label}</span><input type="checkbox" class="switch" id="${id}"${on ? ' checked' : ''}></label>`;

function body() {
  const s = app.store;
  if (cat === 'coach') return tiles('mascot') + tiles('aura') + toggle('chatter', tr('Coach comments during puzzles'), s.chatter);
  if (cat === 'board') return (editing() ? picker.html() : '') + (glowing() ? picker.glowHtml(s.glowMove) : '') + tiles('board', tr('Board colors'))
    + tiles('texture') + tiles('pieces', tr('Pieces')) + tiles('finish', tr('Shiny finish, for any set')) + tiles('glow', tr('Glow around the board'), 'two');
  if (cat === 'finisher') return toggle('respawn', tr('King respawns after the finisher'), s.respawn) + tiles('finisher', tr('Plays when you deliver checkmate')) + tiles('swap', tr('Plays when the next puzzle arrives'));
  if (cat === 'effects') return speeds('slide', tr('Piece slide')) + speeds('trailSpeed', tr('Trail fade')) + tiles('trail') + `<h2 class="group">${tr('Arrow colors')}</h2>` + arrowRow('arrowUser', tr('Your drawings')) + arrowRow('arrowGood', tr('Good ideas')) + arrowRow('arrowBad', tr('Threats'));
  if (cat === 'sound') {
    const c = setup(s, soundCat);
    return `<div class="chips">${Object.entries(CATEGORIES).map(([k, n]) => `<button data-sound="${k}" aria-pressed="${k === soundCat}">${n}${setup(s, k).mute ? ' ' + tr('(off)') : ''}</button>`).join('')}</div>`
      + toggle('catOn', tr('{name} on', { name: CATEGORIES[soundCat] }), !c.mute)
      + `<label class="row"><span>${tr('Volume')}</span><input type="range" id="catVol" min="0.1" max="1" step="0.1" value="${c.vol}"></label>`
      + tiles('sound', tr('Pack for {name}', { name: CATEGORIES[soundCat].toLowerCase() }))
      + (s.sound ? '' : `<p class="small">${tr('All sound is switched off in Settings.')}</p>`);
  }
  if (cat === 'card') return tiles('title', tr('Title'), 'two') + tiles('cardbg') + tiles('overlay') + tiles('frame') + `<h2 class="group">${tr('Trophies on your card')}</h2>`
    + (Object.keys(s.awards).length ? `<p class="small">${tr('Pick up to three.')}</p><div class="pickcups">${R.ACHIEVEMENTS.filter(a => s.awards[a.id]).map(a =>
      `<button data-cup="${a.id}" aria-pressed="${s.showcase.includes(a.id)}" aria-label="${a.name}">${A.medal(a.id)}</button>`).join('')}</div>` : `<p class="small">${tr('Earn a trophy and you can show it here.')}</p>`);
  if (cat === 'shards') return shardList(s);
  if (cat === 'places') return tiles('backdrop', tr('Behind your coach on the home screen'), 'two') + tiles('statue', tr('Your queen and her statue'));
  return `<p class="lead">${tr('Trophies unlock these. Tap one to try it.')}</p>` + R.ACHIEVEMENTS.map(a => {
    const prizes = R.TROPHY_REWARDS.filter(r => r.trophy === a.id);
    if (!prizes.length) return '';
    const got = s.awards[a.id], n = got ? a.goal : Math.min(a.goal, a.value(s));
    return `<div class="prize${got ? ' got' : ''}"><span class="trophy r${A.RARITY[a.id]}${got ? ' got' : ''}">${A.medal(a.id)}</span>
      <div><strong>${a.name}</strong><small>${got ? tr('Earned') : `${a.text} (${tr('{n} of {total}', { n, total: a.goal })})`}</small>${got ? '' : `<span class="meter"><i style="width:${n / a.goal * 100}%"></i></span>`}
      ${prizes.map(r => `<button data-goto="${r.type}" data-key="${r.key}">${swatch(r.type, r.key, s)}<span>${r.name}</span></button>`).join('')}</div></div>`;
  }).join('');
}

/* ---------- shard collections ---------- */
function shardList(s) {
  const today = P.dayOf(), got = Shards.todays(s, today), wait = Shards.held(s, today);
  const color = id => Shards.COLLECTIONS.find(c => c.id === id).color;
  const card = c => {
    const n = Shards.count(s, c.id), open = Shards.openIn(s, c.group) === c, done = n >= Shards.FULL;
    const before = Shards.COLLECTIONS.filter(o => o.group === c.group && o !== c)[0];
    return `<article class="shardset${open || done ? '' : ' shut'}" style="--c:${c.color}">
      <header>${Shards.gem(c.color)}<div><strong>${c.name}</strong><small>${open || done ? Shards.GROUPS[c.group].name : tr('Opens after {name}', { name: before.name })}</small></div><b>${n} / ${Shards.FULL}</b></header>
      <div class="shardtrack" role="img" aria-label="${tr('{n} of {total}', { n, total: Shards.FULL })}">${Array.from({ length: Shards.FULL / Shards.PER_REWARD }, (_, g) => {
        const need = (g + 1) * Shards.PER_REWARD;
        return Array.from({ length: Shards.PER_REWARD }, (_, i) => `<i class="${need - Shards.PER_REWARD + i < n ? 'on' : ''}"></i>`).join('') + Shards.gem(c.color, n >= need ? 'shardbig' : 'shardbig dim');
      }).join('')}</div>
      ${done ? `<button class="btn ghost shardwear" data-wear="${c.id}">${tr('Wear the whole set')}</button>` : ''}
      ${n >= Shards.PER_REWARD ? `<p class="shardwon">${Shards.REWARDS.filter(r => n >= r.need).map(r => `<button data-goto="${r.type}" data-key="${Shards.keyOf(c.id)}">${r.name}</button>`).join('')}</p>` : ''}</article>`;
  };
  return `<p class="lead">${tr('A shard drops at each quarter of your daily goal. Which one depends on the puzzles you solved to earn it.')} ${tr('Every three shards open a surprise.')}</p>
    <div class="shardday"><span>${tr('Today')}</span>${Array.from({ length: Shards.DAILY }, (_, i) => Shards.gem(got[i] ? color(got[i]) : 'currentColor', got[i] ? '' : 'empty')).join('')}</div>
    ${wait ? `<p class="shardwait">${tr('A shard is waiting. No kind gives more than two a day, so solve a few of another kind.')}</p>` : ''}
    ${Shards.COLLECTIONS.map(card).join('')}`;
}

/* ---------- drawing the screen ---------- */
function paint({ keep = true } = {}) {
  Swap.cancel();
  const box = $('styleBody'), at = box.scrollTop, row = $('cats').scrollLeft;
  stop($('stage'));
  $('cats').innerHTML = CATS.map(([k, n]) => `<button data-cat="${k}" aria-pressed="${k === cat}">${n}${[...fresh].some(id => HOME[id.split(':')[0]] === k) ? '<i class="dot"></i>' : ''}</button>`).join('');
  $('cats').scrollLeft = row;
  $('stage').innerHTML = stage();
  perform($('tryCoach'));
  $('stage').hidden = cat === 'rewards' || cat === 'shards';
  $('styleItems').innerHTML = (cat === 'shards' || cat === 'rewards' ? '' : toggle('mine', tr('Only what I own'), mine)) + body();
  box.scrollTop = keep ? at : 0;
}
// Anything from this category now counts as seen.
function markSeen() {
  const s = app.store, mine = unseen(s).filter(id => HOME[id.split(':')[0]] === cat);
  if (mine.length) { s.seenItems.push(...mine); app.save(); }
}
export function show(open) {
  if (open) { cat = open; pick = null; }
  picker.load(app.store);
  fresh = new Set(unseen(app.store));
  markSeen();
  paint({ keep: false });
}
export function leave() { Swap.cancel(); pick = null; picker.load(app.store); if ($('stage')) stop($('stage')); }

function demo() {
  const s = app.store, choice = look(), box = $('stage').querySelector('.mini');
  if (cat === 'finisher' && pick?.type === 'swap') {
    const host = $('stage').querySelector('.swapshow');
    if (!host || choice.swap === 'none' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const grid = host.firstElementChild;
    return Swap.play(host, grid, choice.swap, () => { shown = 1 - shown; grid.innerHTML = squares(choice, START[shown]); }, voicer(s));
  }
  if (cat === 'sound') {
    const pack = pick?.type === 'sound' ? pick.key : setup(s, soundCat).pack;
    return sample(s, soundCat, pack);
  }
  if (!box) return;
  const at = i => box.querySelector(`[data-i="${i}"]`);
  if (cat === 'finisher') {
    const sq = at(2), host = box.querySelector('.grid');
    sq.querySelector('img').classList.remove('struck');
    finisherSound(s, choice.finisher, true);
    finisher(host, choice.finisher, { x: sq.offsetLeft, y: sq.offsetTop, size: sq.offsetWidth }, sq.querySelector('img'), { still: matchMedia('(prefers-reduced-motion: reduce)').matches, respawn: s.respawn });
  }
  if (cat === 'effects') {
    const from = at(8), to = at(1), img = from.querySelector('img'), size = from.offsetWidth;
    if (!img || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const mid = el => [el.offsetLeft + size / 2, el.offsetTop + size / 2];
    img.animate([{ translate: '0 0' }, { translate: `0 ${to.offsetTop - from.offsetTop}px` }, { translate: `${to.offsetLeft - from.offsetLeft}px ${to.offsetTop - from.offsetTop}px` }], { duration: { slow: 1300, normal: 650, fast: 330 }[s.slide], easing: 'ease-in-out' });
    trail(box.querySelector('.grid'), choice.trail, [mid(from), [mid(from)[0], mid(to)[1]], mid(to)], size, { speed: s.trailSpeed, img: img.src });
  }
}

export function bind() {
  const screen = $('style');
  screen.addEventListener('click', e => {
    if (e.target.closest('.swapshow')) return Swap.skip();
    const el = e.target.closest('button');
    if (!el) return;
    const d = el.dataset, s = app.store;
    if (picker.click(d)) { paint(); return; }
    if (d.wear) {
      const key = Shards.keyOf(d.wear);
      for (const r of Shards.REWARDS) if (r.type !== 'sound') app.equip(r.type, key);
      app.equip('sounds', Object.fromEntries(Object.keys(CATEGORIES).map(k => [k, { ...setup(s, k), pack: key, mute: false }])));
      paint();
      el.blur();
      return;
    }
    if (d.cat) { picker.load(s); cat = d.cat; pick = null; fresh = new Set(unseen(s)); markSeen(); return paint({ keep: false }); }
    if (d.goto) { cat = HOME[d.goto]; if (d.goto === 'sound') soundCat = 'move'; pick = { type: d.goto, key: d.key }; fresh = new Set(unseen(s)); markSeen(); paint({ keep: false }); return requestAnimationFrame(demo); }
    if (d.type) {
      pick = { type: d.type, key: d.key };
      paint({ keep: !(d.key === 'custom' && (d.type === 'board' && editing() || d.type === 'glow' && glowing())) });   // the picker is at the top
      return requestAnimationFrame(demo);
    }
    if (d.react) {
      const skin = look().mascot, svg = $('tryCoach').firstElementChild, bad = d.react === 'mistake';
      svg.dataset.mood = bad ? 'bad' : d.react === 'home' ? 'idle' : 'good';
      delete svg.dataset.act; void svg.getBoundingClientRect();
      if (d.react !== 'home') svg.dataset.act = bad ? 'lose' : 'win';
      $('tryLine').textContent = `“${say(skin, d.react)}”`;
      return;
    }
    if ('demo' in d) return demo();
    if (d.move) { app.equip('glowMove', d.move); return paint(); }
    if ('equip' in d && !pick) pick = { type: glowing() ? 'glow' : 'board', key: 'custom' };
    if ('equip' in d || 'unequip' in d) {
      const type = pick.type, key = 'unequip' in d ? CATALOG[type].base : pick.key;
      pick = { type, key };
      if (type === 'sound') app.equip('sounds', { ...s.sounds, [soundCat]: { ...setup(s, soundCat), pack: key, mute: false } });
      else app.equip(type, key);
      if (type === 'board' && key === 'custom') { const c = picker.colors(); app.equip('light', c.light); app.equip('dark', c.dark); }
      if (type === 'glow' && key === 'custom') app.equip('glowColors', picker.glow());
      paint();
      $('stage').querySelector('.show').classList.add('equipped');
      return;
    }
    if (d.arrow) {
      // two purposes never share a color: whoever had it takes the old one
      const other = ['arrowUser', 'arrowGood', 'arrowBad'].find(k => k !== d.arrow && s[k] === d.key);
      if (other) app.equip(other, s[d.arrow]);
      app.equip(d.arrow, d.key);
      return paint();
    }
    if (d.speed) { app.equip(d.speed, d.key); paint(); return requestAnimationFrame(demo); }
    if (d.sound) { soundCat = d.sound; pick = null; return paint(); }
    if (d.cup) {
      const list = s.showcase.filter(id => s.awards[id]);
      const next = list.includes(d.cup) ? list.filter(id => id !== d.cup) : [...list, d.cup].slice(-3);
      app.equip('showcase', next);
      return paint();
    }
  });
  // dragging a slider: update the preview without rebuilding the slider under the finger
  screen.addEventListener('input', e => {
    const edited = picker.input(e.target, screen);
    if (!edited) return;
    pick = { type: edited, key: 'custom' };
    $('stage').innerHTML = stage();
    perform($('tryCoach'));
  });
  screen.addEventListener('change', e => {
    const { id, checked, value } = e.target, s = app.store;
    const sounds = patch => app.equip('sounds', { ...s.sounds, [soundCat]: { ...setup(s, soundCat), ...patch } });
    if (id === 'chatter' || id === 'respawn') app.equip(id, checked);
    if (id === 'mine') mine = checked;
    if (id === 'catOn') sounds({ mute: !checked });
    if (id === 'catVol') sounds({ vol: +value });
    if (e.target.dataset.hsl) return;
    paint();
    if (id === 'catOn' && checked || id === 'catVol') sample(s, soundCat, setup(s, soundCat).pack);
  });
}
