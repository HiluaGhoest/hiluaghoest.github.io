// Home, practice tiles, skill path, trophy room and insights.
import { tr, trn, locale, san } from './i18n.js';
import * as P from './progress.js';
import * as R from './rewards.js';
import * as M from './modes.js';
import * as E from './extras.js';
import { PLANS, GOAL_XP } from './economy.js';
import * as board from './board.js';
import { buzz } from './haptics.js';
import * as A from './art.js';
import { KINDS, swatch } from './looks.js';
import { playerCard, placeFor } from './style.js';
import { statueImg } from './looks.js';
import * as Shards from './shards.js';
import * as B from './blocks.js';
import { linger } from './acts.js';
import { say } from './persona.js';
import { setup, sting, CATEGORIES } from './sound.js';

const $ = id => document.getElementById(id);
let app;                                  // { store, save, play, go, ready, chooseTopic, equip, openSettings }
export function init(context) {
  app = context;
  const s = app.store;
  // Don't celebrate things that were earned before this version.
  s.awardsSeen ||= s.solved ? Object.keys(s.awards) : [];
  s.pathSeen ??= s.xp;
}
const puzzles = n => trn(n, '{n} puzzle', '{n} puzzles');
const meter = (part, cls = '') => `<span class="meter ${cls}"><i style="width:${Math.max(0, Math.min(1, part)) * 100}%"></i></span>`;
const dateOf = day => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = (day, opts) => dateOf(day).toLocaleDateString(locale, opts);
const modes = () => [['shuffle', tr('Shuffle')], ...Object.entries(P.THEMES)];
export const modeName = () => (modes().find(m => m[0] === app.store.mode) || modes()[0])[1];

export function chips() {
  const s = app.store;
  let test = false;
  try { test = !!localStorage.getItem('mate2-real'); } catch {}
  for (const el of document.querySelectorAll('.stats')) {
    el.innerHTML = `${test ? `<span class="chip test" title="${tr('Test mode is on')}">${tr('Test')}</span>` : ''}<span class="chip" title="${tr('Day streak')}">${A.icon('flame', s.dayStreak ? '' : 'off')}<b>${s.dayStreak}</b></span>
      <span class="chip" title="${tr('Experience points')}">${A.icon('xp')}<b>${s.xp}</b></span>`;
  }
}

/* ---------- home ---------- */
export const SHOW = { quests: 10 };
let greeting = {};
export const newGreeting = () => (greeting = {});
// Today's goal, in the shape that suits the place: from nothing on the left to the goal on the right.
function goalArc(s, place) {
  const done = s.today >= s.goal, part = Math.min(1, s.today / s.goal) * 100, { d, ends, top } = A.goalShape(place);
  const label = ([x, y], n) => `<text x="${x}" y="${y}">${n}</text>`;
  return `<svg class="goalarc${done ? ' done' : ''}" viewBox="0 0 120 120" aria-hidden="true"><path class="track" d="${d}"/>${part ? `<path class="fill" d="${d}" pathLength="100" stroke-dasharray="${part} 100"/>` : ''}${label(ends[0], 0)}${label(ends[1], s.goal)}</svg>
    <button type="button" class="goalpill${done ? ' full' : ''}" style="top:${top / 1.2}%" aria-label="${tr('Daily goal')}: ${s.today} / ${s.goal}">${done ? A.icon('check') : ''}<b>${s.today}</b> / ${s.goal}</button>`;
}
// A gem at each quarter of the arc, lit in the color of the shard it gave today.
function markShards(s, arc) {
  const path = arc.querySelector('.track'), length = path.getTotalLength(), got = Shards.todays(s, P.dayOf());
  const done = s.block?.day === P.dayOf() ? s.block.done : 0, blocks = B.total(s.goal);
  for (let i = 0; !s.plain && i < blocks; i++) {
    const { x, y } = path.getPointAtLength(length * (i + .5) / blocks);
    arc.insertAdjacentHTML('beforeend', `<circle class="blockdot${i < done ? ' on' : ''}" cx="${x}" cy="${y}" r="2.8"/>`);
  }
  for (let i = 0; i < Shards.DAILY; i++) {
    const { x, y } = path.getPointAtLength(length * (i + 1) / Shards.DAILY), set = Shards.COLLECTIONS.find(c => c.id === got[i]);
    arc.insertAdjacentHTML('beforeend', `<path class="notch${set ? ' on' : ''}" d="M${x} ${y - 6}l4.5 6-4.5 6-4.5-6z"${set ? ` fill="${set.color}"` : ''}/>`);
  }
}
// The backdrop reaches down to just under the coach's feet, wherever the layout has put them.
let watching = null, lingering = false;
function standScene() {
  const coach = $('heroMascot');
  if (coach.offsetHeight) $('scene').style.height = `${coach.offsetTop + coach.offsetHeight + 12}px`;
}
export function home(message) {
  const s = app.store;
  P.rollDay(s);
  chips();
  const back = P.due(s).length, left = s.goal - s.today;
  // only something that cannot be seen elsewhere takes the coach's place: the arc counts the goal, and the Mistakes badge what is due
  const fact = message || (app.ready() ? '' : tr('Setting up the pieces…'));
  // the coach's greeting stays the same until something about it changes
  const event = left <= 0 ? 'homeDone' : back ? 'homeBack' : 'home', id = `${s.mascot}:${event}`;
  const remembered = s.chatter && M.greetingMemory(s);
  if (greeting.id !== id) {
    greeting = { id, text: remembered || say(s.mascot, event) };
    if (navigator.userActivation?.hasBeenActive) sting(s, s.mascot);
  }
  $('greet').textContent = fact;
  if (!fact) $('greet').innerHTML = `<b>${greeting.text}</b>`;
  const place = placeFor(s, s.backdrop);
  $('heroMascot').innerHTML = A.seated(place, A.mascot(left <= 0 ? 'good' : 'idle', 'bob'));
  if ($('scene').dataset.place !== place) { $('scene').dataset.place = place; $('scene').innerHTML = A.scenery(place, '0 0 360 270', 'meet'); }
  const hero = $('scene').closest('.hero');
  hero.querySelector('.trinkets')?.remove();
  hero.insertAdjacentHTML('beforeend', trinkets(Object.keys(s.awards).length));
  if (!watching && window.ResizeObserver) (watching = new ResizeObserver(standScene)).observe($('scene').closest('.hero'));
  requestAnimationFrame(standScene);
  if (!lingering) { lingering = true; linger($('heroMascot')); }
  $('playTopic').textContent = modeName();
  $('playArt').innerHTML = A.topic(s.mode);
  $('playBtn').disabled = !app.ready();
  $('playBtn').classList.toggle('loading', !app.ready());

  // a shade in the shape of the arc, behind the coach and what the coach sits on
  $('heroMascot').insertAdjacentHTML('afterbegin', `<svg class="goaldisc" viewBox="0 0 120 120" aria-hidden="true"><path d="${A.goalShape(place).d}Z"/></svg>`);
  // today's goal runs around the coach, from nothing on the left to the goal on the right
  $('heroMascot').insertAdjacentHTML('beforeend', goalArc(s, place));
  $('heroMascot').querySelector('.goalpill').onclick = goalSheet;
  markShards(s, $('heroMascot').querySelector('.goalarc'));
  $('heroMascot').insertAdjacentHTML('beforeend', statueImg(s.statue));
  $('homeCard').innerHTML = playerCard(s);
  $('homeCard').setAttribute('aria-label', tr('Your player card'));
  $('homeCard').onclick = () => app.go('you');

  // the events around the coach: each opens a sheet, so nothing needs scrolling to
  const tile = (id, art, cls, name, badge = '', label = '') => {
    $(id).innerHTML = `<span class="art ${cls}">${art}</span><strong>${name}</strong>${badge ? `<em class="${badge === '✓' ? 'ok' : ''}" aria-hidden="true">${badge}</em>` : ''}`;
    $(id).setAttribute('aria-label', label ? `${name}, ${label}` : name);
    $(id).disabled = !app.ready();
  };
  const quests = R.quests(s, P.dayOf()), left2 = quests.filter(q => !q.done).length;
  tile('quests', A.chest(!left2), '', tr('Quests'), left2 ? `${left2}` : '✓', tr('{n} left', { n: left2 }));
  $('quests').onclick = questSheet;
  // the events arrive as you play, so the first day is just the board
  $('quests').hidden = $('dailyCard').hidden = s.solved < SHOW.quests;
  $('mistakeCard').hidden = !Object.keys(s.mistakes).length;
  const foe = M.nemesis(s);
  $('nemesisCard').hidden = !foe;
  if (foe) {
    // a boss bar: its health is what is left of the nemesis
    const name = tr('Nemesis: {theme}', { theme: P.THEMES[foe.theme] });
    $('nemesisCard').innerHTML = `<span class="face t-${foe.theme}">${A.topic(foe.theme)}</span><strong>${name}</strong><span class="hp">${Array.from({ length: foe.max }, (_, i) => `<i${i < foe.hp ? ' class="on"' : ''}></i>`).join('')}</span>`;
    $('nemesisCard').setAttribute('aria-label', `${name}, ${tr('{n} of {total}', { n: foe.hp, total: foe.max })}`);
    $('nemesisCard').disabled = !app.ready();
    $('nemesisCard').onclick = () => nemesisSheet(foe);
  }
  const solved = s.daily[P.dayOf()];
  tile('dailyCard', A.icon('crown'), 'a-gold', tr('Daily'), solved ? '✓' : '!', tr(solved ? 'done' : 'not done yet'));
  $('dailyCard').onclick = dailySheet;
  tile('mistakeCard', A.icon('retry'), 'a-gold', tr('Mistakes'), back ? `${back}` : '', tr('{n} due', { n: back }));
  $('mistakeCard').onclick = mistakeSheet;
  app.save();
}

/* ---------- home sheets ---------- */
// a detail pop-up that sits at the bottom of the screen
function sheet(...args) {
  detail(...args);
  $('detail').classList.add('sheet');
}
const weekFlames = s => `<ul id="week">${P.days(s, 7).map((d, i) =>
  `<li class="${d.played ? 'on' : ''}${d.frozen ? ' frozen' : ''}${i === 6 ? ' today' : ''}"><span>${fmt(d.day, { weekday: 'narrow' })}</span><i>${d.played ? A.icon('flame') : d.frozen ? '❄' : ''}</i></li>`).join('')}</ul>`;

// How to get the next shard, and what each kind of puzzle is filling right now.
function shardHint(s) {
  const got = Shards.todays(s, P.dayOf()), quarter = Math.floor(Math.min(s.today, s.goal) * Shards.DAILY / s.goal);
  const left = Math.ceil((quarter + 1) * s.goal / Shards.DAILY) - s.today;
  const rows = Object.keys(Shards.GROUPS).map(g => [g, Shards.openIn(s, g)]).filter(([, c]) => c).map(([g, c]) => {
    const n = Shards.count(s, c.id), more = Shards.REWARDS.find(r => r.need > n).need - n;
    return `<li>${Shards.gem(c.color)}<span><strong>${Shards.GROUPS[g].name}</strong><small>${tr('{name} shard', { name: c.name })} · ${tr('prize in {n}', { n: more })}</small></span><b>${n} / ${Shards.FULL}</b></li>`;
  });
  if (!rows.length) return '';
  const next = Shards.held(s, P.dayOf()) ? tr('A shard is waiting. Solve a few of another kind to get it.')
    : quarter < Shards.DAILY ? trn(left, 'Next shard in {n} puzzle.', 'Next shard in {n} puzzles.') : tr('No more shards today.');
  return `<div class="shardhint"><p><b>${tr('Shards today: {n} of {total}', { n: got.length, total: Shards.DAILY })}</b><br>${next}</p>
    <p class="small">${tr('The kind of puzzle you solve decides which shard you get:')}</p><ul>${rows.join('')}</ul>
    <button type="button" class="change" data-shards>${tr('All collections')}</button></div>`;
}
const toShards = e => { if (!e.target.closest('[data-shards]')) return false; $('detail').close(); setTimeout(() => app.openStyle('shards')); return true; };
function goalSheet() {
  const s = app.store, inWeek = E.weekCount(s), weekly = E.weekGoal(s);
  sheet(A.icon('flame'), tr('Daily goal'), s.today < s.goal ? tr('{n} of {total} puzzles. Finish for <b>+{xp} XP</b>.', { n: s.today, total: s.goal, xp: GOAL_XP }) : tr('{n} puzzles today. Goal bonus earned, and extra puzzles still pay.', { n: s.today }),
    `${meter(s.today / s.goal)}${weekFlames(s)}<div class="weekgoal"><span>${tr('This week: <b>{n} of {total}</b>', { n: Math.min(inWeek, weekly), total: weekly })}${inWeek >= weekly ? ' · ' + tr('done') : ''}</span>${meter(inWeek / weekly)}</div>
     ${s.freezes ? `<p class="small">❄ ${trn(s.freezes, '{n} streak freeze saved', '{n} streak freezes saved')}</p>` : ''}${shardHint(s)}<button type="button" class="change" data-plan>${tr('Change plan')}</button>`,
    app.ready() ? [tr('Play'), () => app.play('puzzles')] : null);
  $('detailBody').onclick = e => { if (toShards(e)) return; if (e.target.closest('[data-plan]')) { $('detail').close(); setTimeout(() => askPlan()); } };
}
// First try over the last seven days against the seven before: a plain sign of getting better.
function weekLine(s) {
  const all = P.days(s, 14), part = list => { const n = list.reduce((t, d) => t + d.n, 0); return n >= 10 ? Math.round(list.reduce((t, d) => t + Math.min(d.clean, d.n), 0) / n * 100) : null; };
  const before = part(all.slice(0, 7)), now = part(all.slice(7));
  if (now === null) return '';
  return `<p class="weekline">${before === null ? tr('Right first time this week: {n}%', { n: now }) : tr('Right first time this week: {n}%, the week before: {b}%', { n: now, b: before })}</p>`;
}
// Everything with a goal and an end lives here: today's quests, the week, and the week's topic.
function questSheet() {
  const s = app.store, quests = R.quests(s, P.dayOf()), spot = E.event(s), name = P.THEMES[spot.theme];
  const inWeek = E.weekCount(s), weekly = E.weekGoal(s);
  const row = (done, art, text, part, right) => `<div class="quest${done ? ' done' : ''}">${art}<div><p>${text}</p>${meter(part)}</div><b>${done ? A.icon('check') : right}</b></div>`;
  sheet(A.chest(quests.every(q => q.done)), tr('Quests'), tr('{n} of {total} done. New ones tomorrow.', { n: quests.filter(q => q.done).length, total: quests.length }),
    quests.map(q => row(q.done, A.chest(q.done), q.text, q.n / q.goal, `+${q.xp} XP`)).join('')
    + row(inWeek >= weekly, A.icon('flame'), tr('This week: <b>{n} of {total}</b>', { n: Math.min(inWeek, weekly), total: weekly }), inWeek / weekly, `+${E.WEEK_XP} XP`)
    + row(spot.paid, `<span class="art t-${spot.theme}">${A.topic(spot.theme)}</span>`, tr('{theme} week', { theme: name }) + (spot.paid ? '' : ` · ${spot.n} / ${E.eventGoal(s)}`), spot.paid ? 1 : spot.n / E.eventGoal(s), `+${E.EVENT_XP} XP`)
    + weekLine(s) + shardHint(s) + `<button type="button" class="change" data-topic>${tr('Play {theme} puzzles', { theme: name.toLowerCase() })}</button>`,
    [tr('Play'), () => app.play('puzzles')]);
  $('detailBody').onclick = e => { if (toShards(e)) return; if (e.target.closest('[data-topic]')) { $('detail').close(); app.chooseTopic(spot.theme); } };
}
function nemesisSheet(foe) {
  sheet(`<span class="art t-${foe.theme}">${A.topic(foe.theme)}</span>`, tr('Nemesis: {theme}', { theme: P.THEMES[foe.theme] }), tr('Solve it cleanly to wear it down.'),
    meter(foe.hp / foe.max, 'hp'), [tr('Fight it'), () => app.chooseTopic(foe.theme)]);
}
function dailySheet() {
  const s = app.store, today = P.dayOf(), solved = s.daily[today];
  const dots = `<p class="dayrow" aria-label="${tr('Last seven days')}">${P.days(s, 7).map(d => `<i class="${s.daily[d.day] ? 'on' : ''}"></i>`).join('')}</p>`;
  if (!solved) return sheet(A.icon('crown'), tr('Daily puzzle'), tr('One puzzle, the same for everyone.'), dots, [tr('Play it'), () => app.startMode.daily()]);
  const text = M.shareText(today, solved);
  sheet(A.icon('crown'), tr('Today’s result'), tr('A new puzzle arrives tomorrow.'), `<pre class="share">${text}</pre>${dots}`, [tr('Copy result'), () => navigator.clipboard?.writeText(text).catch(() => {})]);
}
function mistakeSheet() {
  const s = app.store, back = P.due(s).length, saved = Object.keys(s.mistakes).length;
  sheet(A.icon('retry'), tr('Retry your mistakes'), saved ? tr('{due} due today, {saved} saved.', { due: back, saved }) : tr('Puzzles you miss are saved here.'), '',
    saved ? [tr('Retry'), () => app.play('mistakes')] : null);
}

/* ---------- practice ---------- */
export function topicTiles() {
  const s = app.store;
  return modes().map(([k, name]) => {
    const x = s.stats[k], sum = x && P.summary(x), level = M.crown(s, k);
    const info = k === 'shuffle' ? tr('A bit of everything') : !sum ? tr('Not tried yet') : tr('{n} of {total} first try', { n: x.right, total: sum.tried });
    return `<button class="tile t-${k}${k === s.mode ? ' on' : ''}" data-k="${k}" aria-pressed="${k === s.mode}">
      <span class="art">${A.topic(k)}</span><strong>${name}</strong><small>${info}</small>
      ${k === 'shuffle' ? '' : `<span class="stars" aria-label="${level ? tr('{name} crown', { name: M.CROWNS[level] }) : tr('No crown yet')}">${[1, 2, 3].map(n => A.icon('crown', n <= level ? 'got' : '')).join('')}</span>`}
      ${k === s.mode ? `<span class="tick">${A.icon('check')}</span>` : ''}</button>`;
  }).join('');
}
export function practice() {
  chips();
  const sets = Object.values(app.store.sets);
  $('setCard').innerHTML = `<span class="art a-gold">${A.icon('retry')}</span><span><strong>${tr('Training sets')}</strong><small>${
    sets.length ? tr('{n} saved. Same puzzles, faster each time', { n: sets.length }) : tr('{n} puzzles you repeat until they are easy', { n: E.SET_SIZE })}</small></span>`;
  $('setCard').onclick = pickSet;
  $('setCard').disabled = !app.ready();
  $('practiceList').innerHTML = topicTiles();
  $('lessonList').innerHTML = Object.entries(M.LESSONS).map(([k, [name]]) =>
    `<button class="opt${app.store.lessons[k] === true ? ' done' : ''}" data-lesson="${k}">${app.store.lessons[k] === true ? A.icon('check') : ''}${P.THEMES[k]}</button>`).join('');
}

function pickSet() {
  const s = app.store;
  const rows = Object.entries(P.THEMES).map(([k, name]) => {
    const set = s.sets[k];
    const info = !set ? '' : set.at ? tr('{n} of {total} done', { n: set.at, total: set.ids.length }) : set.best ? tr('Best {n} of {total}', { n: set.best.clean, total: set.ids.length }) : tr('Not finished yet');
    return `<li><span class="art t-${k}">${A.topic(k)}</span><span><strong>${name}</strong><small>${info}</small></span>
      <button type="button" class="opt" data-set="${k}">${!set ? tr('Start') : set.at ? tr('Go on') : tr('Run')}</button>${set ? `<button type="button" class="opt" data-new="${k}" aria-label="${tr('New {theme} set', { theme: name })}">${tr('New')}</button>` : ''}</li>`;
  }).join('');
  detail(A.icon('retry'), tr('Training sets'), tr('{n} puzzles of one topic. Run them again and again and beat your own score.', { n: E.SET_SIZE }), `<ul class="chestlist sets">${rows}</ul>`);
  $('detailBody').onclick = e => {
    const b = e.target.closest('[data-set],[data-new]');
    if (!b) return;
    $('detail').close();
    if (b.dataset.set) app.startMode.set(b.dataset.set); else app.newSet(b.dataset.new);
  };
}
// Things that appear around the coach as trophies pile up.
function trinkets(n) {
  const things = [
    [1, 4, '<path d="M4 2v26M4 3h16l-4 6 4 6H4" fill="#ffad1f" stroke="#8a5a2b" stroke-width="2.5"/>'],
    [3, 89, '<path d="M10 14h8v14h-8z" fill="#f4efe0"/><path d="M14 2c4 5 3 9 0 10-3-1-4-5 0-10z" fill="#ff8a1f"/>'],
    [6, 13, '<path d="M4 6l10-3 10 3v9c0 6-4 10-10 13C8 25 4 21 4 15z" fill="#59b8ff"/><path d="M14 8v14M9 13h10" stroke="#fff" stroke-width="3"/>'],
    [9, 80, '<path d="M7 6h14c0 8-3 11-5 12v6h5v4H7v-4h5v-6C10 17 7 14 7 6z" fill="#ffd45e"/>'],
    [12, 22, '<path d="M3 14h22v14H3z" fill="#8a5a2b"/><path d="M3 14c0-10 22-10 22 0z" fill="#a86f36"/><rect x="12" y="13" width="4" height="7" fill="#ffd45e"/>'],
    [16, 71, '<path d="M3 10l6 5 5-11 5 11 6-5-3 17H6z" fill="#ffd45e"/><circle cx="14" cy="21" r="2.5" fill="#e0486a"/>'],
  ];
  return `<div class="trinkets" aria-hidden="true">${things.filter(t => n >= t[0]).map(([, x, art]) => `<svg style="left:${x}%" viewBox="0 0 28 30">${art}</svg>`).join('')}</div>`;
}

/* ---------- detail pop-up ---------- */
export function detail(art, title, text, extra = '', action, other) {
  $('detail').classList.remove('sheet');
  $('detailBody').innerHTML = `<div class="bigart">${art}</div><h3>${title}</h3><p>${text}</p>${extra}`;
  const button = $('detailAction');
  button.hidden = !action;
  if (action) { button.textContent = action[0]; button.onclick = () => { $('detail').close(); action[1](); }; }
  const second = $('detailOther');
  second.textContent = other ? other[0] : tr('Close');
  second.hidden = false;
  second.onclick = other ? () => setTimeout(other[1]) : null;
  if (!$('detail').open) $('detail').showModal();
}
// A new coach gets a moment of its own: a shadow first, then the face.
export function reveal(key, line, use, later) {
  const box = $('reveal');
  sting(app.store, key); buzz('reward');
  box.innerHTML = `<p>${tr('A new coach joins you')}</p><div class="who">${A.mascot('good', '', key, 'none')}</div><h3>${COACH_NAMES[key]}</h3><p class="says">${line}</p>
    <button type="button" class="btn primary" data-use>${tr('Use this coach')}</button><button type="button" class="btn ghost" data-later>${tr('Later')}</button>`;
  box.onclick = e => {
    if (e.target.closest('[data-use]')) { box.close(); use(); } else if (e.target.closest('[data-later]')) { box.close(); later?.(); }
  };
  if (!box.open) box.showModal();
}
const COACH_NAMES = { warlord: tr('The Warlord'), engine: tr('The Engine'), revenant: tr('The Revenant'), onyx: tr('Onyx'), gilded: tr('The Gilded knight'), crystal: tr('The Crystal knight'), phoenix: tr('The Phoenix'), cosmic: tr('The Cosmic knight') };

/* ---------- skill path ---------- */
const STAGES = { 0: tr('The stables'), 9060: tr('The courtyard'), 19940: tr('The castle'), 29980: tr('The throne room') };
const X = [28, 66, 40, 74];              // where each stop sits, in percent
const ROW = 150, BANNER = 82;            // must match .stop and .stage in app.css
// a sound pack is "in use" when every category plays it
const inUse = (s, p) => (p.type === 'sound' ? Object.keys(CATEGORIES).every(k => setup(s, k).pack === p.key) : s[p.type] === p.key);
const use = p => (p.type === 'sound' ? app.equip('sounds', Object.fromEntries(Object.keys(CATEGORIES).map(k => [k, { ...setup(app.store, k), pack: p.key }]))) : app.equip(p.type, p.key));
const CHEST = 4;
// [{type:'start'}, {type:'stage'}, {type:'coach', item}, {type:'chest', items}]
function stops() {
  const list = [], edges = Object.keys(STAGES).map(Number);
  let chest = null, stage = 0;
  const open = n => { list.push({ type: 'stage', xp: edges[n], n }); chest = null; };
  open(0);
  list.push({ type: 'start', xp: 0 });
  const choices = [...E.CHOICE_STOPS];
  for (const item of R.PATH) {
    while (choices.length && item.xp > choices[0]) { list.push({ type: 'choice', xp: choices.shift() }); chest = null; }
    while (stage + 1 < edges.length && item.xp >= edges[stage + 1]) open(++stage);
    if (item.type === 'mascot' || item.key === 'custom') { list.push({ type: item.type === 'mascot' ? 'coach' : 'milestone', xp: item.xp, item }); chest = null; continue; }
    if (!chest || chest.items.length >= CHEST) list.push(chest = { type: 'chest', items: [], xp: item.xp });
    chest.items.push(item);
    chest.xp = item.xp;
  }
  return list;
}
export function path() {
  const s = app.store, next = R.nextUnlock(s), list = stops();
  chips();
  const locked = p => R.lockedAt(s, p.type, p.key);
  let html = '', place = 0;
  const nodes = list.filter(p => p.type !== 'stage');
  list.forEach((p, i) => {
    if (p.type === 'stage') {
      const open = s.xp >= p.xp;
      html += `<li class="stage${open ? ' open' : ''}"><span>${A.icon(open ? 'crown' : 'lock')}</span><div><strong>${STAGES[p.xp]}</strong><small>${tr('Stage {n} of {total}', { n: p.n + 1, total: 4 })}</small></div></li>`;
      return;
    }
    const k = place++, x = X[k % X.length], y = nodes[k + 1], stageNext = list[i + 1]?.type === 'stage';
    const nx = X[(k + 1) % X.length], drop = y ? ROW + (stageNext ? BANNER : 0) : 0;
    const road = y ? `<svg class="road ${s.xp >= y.xp ? 'walked' : ''}" style="height:${drop + 45}px" viewBox="0 0 100 ${drop + 45}" preserveAspectRatio="none" aria-hidden="true"><path d="M${x} 45H${nx}V${drop + 45}"/></svg>` : '';
    let art, name, sub, cls, isNext = false, pin = '';
    if (p.type === 'start') { art = A.icon('check'); name = tr('The basics'); sub = tr('Unlocked'); cls = 'open'; }
    else if (p.type === 'choice') {
      const taken = s.chosen[p.xp], ready = s.xp >= p.xp && !taken && E.options(s, p.xp).length;
      const [type, key] = (taken || '').split(':');
      art = taken ? swatch(type, key, s) : A.icon('star');
      name = taken ? tr('Your pick') : tr('Pick 1 of 3');
      sub = taken ? tr('Chosen') : ready ? tr('Choose now!') : s.xp >= p.xp ? tr('All yours already') : `${p.xp} XP`;
      isNext = !!ready;
      cls = `n-choice ${ready ? 'next' : taken || s.xp >= p.xp ? 'open' : 'locked'}`;
    }
    else if (p.type === 'chest') {
      const got = p.items.filter(q => !locked(q)).length;
      isNext = p.items.includes(next);
      art = A.chest(got === p.items.length);
      name = got === p.items.length ? tr('Opened chest') : tr('Chest');
      sub = tr('{n} of {total} unlocked', { n: got, total: p.items.length });
      cls = `n-chest ${got === p.items.length ? 'open' : isNext ? 'next' : got ? 'open' : 'locked'}${p.items.some(q => !locked(q) && q.xp > s.pathSeen) ? ' fresh' : ''}`;
    } else {
      const shut = locked(p.item), foe = p.type === 'coach' && M.rivalOf(p.item.key), ready = foe && shut && s.xp >= foe.xp;
      isNext = p.item === next || ready;
      art = swatch(p.item.type, p.item.key, s);
      name = p.item.name;
      sub = !shut ? (inUse(s, p.item) ? tr('In use') : tr('Unlocked')) : foe ? (ready ? tr('Challenge!') : tr('Rival · {n} XP', { n: foe.xp })) : `${p.item.xp} XP`;
      cls = `n-${p.type === 'coach' ? 'coach' : 'milestone'} ${shut ? (isNext ? 'next' : 'locked') : 'open'}${foe ? ' n-rival' : ''}`;
      if (shut && !ready) pin = `<span class="pin">${A.icon('lock')}</span>`;
    }
    html += `<li class="stop ${x > nx ? 'right' : 'left'}${p.type === 'coach' ? ' landmark' : ''}" style="--x:${x}%">${road}
      <button class="node ${cls}" data-i="${i}" aria-label="${name}, ${sub}"><span class="face">${art}</span>${pin}</button>
      <div class="stopname"><strong>${name}</strong><small>${sub}</small>${isNext && s.xp < p.xp ? meter(s.xp / p.xp) : ''}</div>
      ${isNext && next && s.xp < p.xp ? `<span class="here">${A.mascot('idle', 'bob')}<em>${tr('{n} XP to go', { n: next.xp - s.xp })}</em></span>` : ''}</li>`;
  });
  $('pathBody').innerHTML = `<ol class="trail">${html}</ol>`;
  const prev = [...R.PATH].reverse().find(p => p.xp <= s.xp)?.xp || 0;
  $('nextCard').innerHTML = next
    ? `<span class="art">${swatch(next.type, next.key, s)}</span><span><strong>${tr('Next reward: {name}', { name: next.name })}</strong><small>${tr('{n} XP to go', { n: next.xp - s.xp })}</small>${meter((s.xp - prev) / (next.xp - prev))}</span>`
    : `<span class="art a-gold">${A.icon('crown')}</span><span><strong>${tr('Every look unlocked')}</strong><small>${tr('You finished the skill path')}</small></span>`;
  $('pathBody').onclick = e => {
    const b = e.target.closest('.node');
    if (!b) return;
    const p = list[b.dataset.i];
    if (p.type === 'start') return detail(A.mascot('good'), tr('The basics'), tr('Every puzzle topic, plus the boards, textures and pieces you started with.'), '', [tr('Practice now'), () => app.play('puzzles')]);
    if (p.type === 'chest') return openChest(p.items);
    if (p.type === 'choice') return openChoice(p.xp);
    const item = p.item, shut = locked(item), foe = item.type === 'mascot' && M.rivalOf(item.key), art = swatch(item.type, item.key, s);
    if (foe && shut) {
      const ready = s.xp >= foe.xp;
      return detail(art, tr('Rival: {name}', { name: foe.name }), `“${foe.intro}” ` + tr('Solve {n} puzzles before you lose 3 lives, and this coach joins you.', { n: foe.hp }),
        ready ? '' : meter(s.xp / foe.xp) + `<p class="small">${tr('The match opens at {n} XP.', { n: foe.xp })}</p>`,
        ready ? [tr('Start match'), () => app.startMode.rival(foe.key)] : [tr('Earn XP now'), () => app.play('puzzles')]);
    }
    detail(art, item.name, `${KINDS[item.type]}. ${shut ? tr('Unlocks at {n} XP, {left} to go.', { n: item.xp, left: item.xp - s.xp }) : tr('Unlocked.')}`,
      shut ? meter(s.xp / item.xp) : '',
      shut ? [tr('Earn XP now'), () => app.play('puzzles')] : inUse(s, item) ? null : [tr('Use it'), () => { use(item); path(); }]);
  };
  const changed = s.pathSeen !== s.xp;
  s.pathSeen = s.xp;
  if (changed) app.save();
  requestAnimationFrame(() => $('pathBody').querySelector('.node.next')?.scrollIntoView({ block: 'center' }));
}
function openChoice(stop) {
  const s = app.store;
  if (s.chosen[stop]) return detail(A.icon('star'), tr('Your pick'), tr('You already chose here. The other looks unlock further along the path.'));
  const three = E.options(s, stop), ready = s.xp >= stop;
  if (!three.length) return detail(A.icon('star'), tr('Pick 1 of 3'), tr('You have everything this stop could offer.'));
  const rows = three.map((item, i) => `<li>${swatch(item.type, item.key, s)}<span><strong>${item.name}</strong><small>${KINDS[item.type]}</small></span>
    ${ready ? `<button type="button" class="opt" data-take="${i}">${tr('Take')}</button>` : A.icon('lock')}</li>`).join('');
  detail(A.icon('star'), tr('Pick 1 of 3'), ready ? tr('Take one now. The others still unlock further along.') : tr('At {n} XP you take one of these early.', { n: stop }), `<ul class="chestlist">${rows}</ul>`);
  $('detailBody').onclick = e => {
    const b = e.target.closest('[data-take]');
    if (!b || !E.choose(s, stop, three[b.dataset.take])) return;
    const item = three[b.dataset.take];
    app.save(); $('detail').close(); path(); buzz('reward');
    detail(swatch(item.type, item.key, s), item.name, tr('It is yours.'), '', [tr('Use it'), () => { use(item); path(); }]);
  };
}
function openChest(items) {
  const s = app.store;
  const rows = items.map((item, i) => {
    const shut = R.lockedAt(s, item.type, item.key);
    return `<li class="${shut ? 'shut' : ''}">${swatch(item.type, item.key, s)}<span><strong>${item.name}</strong><small>${shut ? `${item.xp} XP` : KINDS[item.type]}</small></span>
      ${shut ? A.icon('lock') : inUse(s, item) ? `<em>${tr('In use')}</em>` : `<button type="button" class="opt" data-use="${i}">${tr('Use')}</button>`}</li>`;
  }).join('');
  detail(A.chest(items.every(q => !R.lockedAt(s, q.type, q.key))), tr('Chest'), tr('What is inside:'), `<ul class="chestlist">${rows}</ul>`);
  $('detailBody').onclick = e => {
    const b = e.target.closest('[data-use]');
    if (!b) return;
    use(items[b.dataset.use]); path(); openChest(items);
  };
}

/* ---------- trophy room ---------- */
const GROUPS = [[tr('Solving'), ['first', 'ten', 'hundred', 'fivehundred']], [tr('Streaks'), ['days3', 'days7', 'days14', 'days30', 'row5', 'row15', 'row25']],
  [tr('Skill'), ['brilliant', 'great', 'knightfork', 'backrank', 'fast', 'learned', 'redeemed', 'mate25', 'mate100']], [tr('Journey'), ['level5', 'quests30', 'collector']],
  [tr('Challenges'), ['rival1', 'rival4', 'gauntlet15', 'daily7']], [tr('Training'), ['crowned', 'lessons', 'drilled', 'lookout', 'nemesis']],
  [tr('Hidden'), ['underpromote', 'slow', 'giant']]];
let youTab = 'trophies';
export const openYou = tab => (youTab = tab);
export function you() {
  chips();
  profile();
  // a test save is thrown away, so there is nothing there worth backing up
  try { $('backup').hidden = !!localStorage.getItem('mate2-real'); } catch {}
  $('youSeg').innerHTML = [['trophies', tr('Trophies')], ['insights', tr('Insights')]].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === youTab}">${n}</button>`).join('');
  $('youSeg').onclick = e => {
    const tab = e.target.closest('[data-tab]')?.dataset.tab;
    if (!tab || tab === youTab) return;
    youTab = tab; you(); $('youBody').scrollTop = 0;
  };
  $('awardsBody').hidden = youTab !== 'trophies';
  $('insightsBody').hidden = youTab !== 'insights';
  if (youTab === 'trophies') awards(); else insights();
}
// Who you are: name, plan and how the week is going.
function profile() {
  const s = app.store, inWeek = E.weekCount(s), weekly = E.weekGoal(s), plan = PLANS[s.goal];
  $('profile').innerHTML = `<button type="button" id="cardBtn" data-edit="card" aria-label="${tr('Your player card')}">${playerCard(s)}</button><button type="button" class="pline" data-edit="name">${A.mascot('idle')}<span><strong>${s.name || tr('Add your name')}</strong><small>${tr('Your name')}</small></span><em>${tr('Edit')}</em></button>
    <button type="button" class="pline" data-edit="plan">${A.icon('flame')}<span><strong>${tr('{name}: {n} a day', { name: plan.name, n: s.goal })}</strong><small>${s.nextGoal ? tr('{name} starts tomorrow', { name: PLANS[s.nextGoal].name }) : tr('Your daily plan')}</small></span><em>${tr('Change')}</em></button>
    <div class="weekgoal"><span>${tr('This week: <b>{n} of {total}</b>', { n: Math.min(inWeek, weekly), total: weekly })}</span>${meter(inWeek / weekly)}</div>`;
  $('profile').onclick = e => {
    const edit = e.target.closest('[data-edit]')?.dataset.edit;
    if (edit === 'name') askName(); else if (edit === 'plan') askPlan(); else if (edit === 'card') app.openStyle('title');
  };
}
// Used both from the You tab and at the start. `then` runs when the player moves on.
export function askPlan(then) {
  const s = app.store, chosen = then ? s.goal : s.nextGoal || s.goal;
  const note = then ? tr('You can change it any time on the You tab.')
    : s.nextGoal ? tr('{name} starts tomorrow. Today stays at {n}.', { name: PLANS[s.nextGoal].name, n: s.goal })
      : tr('Quests and the weekly goal follow it. A change after your first puzzle of the day starts tomorrow.');
  detail(A.icon('flame'), tr('How much do you want to train?'), note,
    `<div class="opts plans" role="radiogroup" aria-label="${tr('Daily plan')}">${Object.entries(PLANS).map(([n, p]) =>
      `<button type="button" role="radio" class="opt" data-plan="${n}" aria-checked="${+n === chosen}"><b>${p.name}</b><small>${tr('{n} puzzles · about {min} min', { n, min: p.minutes })}</small></button>`).join('')}</div>`,
    then ? [tr('Continue'), then] : null);
  $('detailOther').hidden = !!then;
  $('detailBody').onclick = e => {
    const b = e.target.closest('[data-plan]');
    if (!b) return;
    app.setGoal(+b.dataset.plan, !!then);
    askPlan(then);
  };
}
export function askName(then) {
  const s = app.store;
  detail(A.mascot('good'), tr('What is your name?'), tr('It shows on your player card.'),
    `<input type="text" id="nameInput" maxlength="16" autocomplete="nickname" placeholder="${tr('Your name')}" aria-label="${tr('Your name')}">`,
    [tr('Save'), () => { app.setName($('nameInput').value); then?.(); }], then ? [tr('Skip'), then] : null);
  $('detailBody').onclick = null;
  $('nameInput').value = s.name;
  $('nameInput').onkeydown = e => { if (e.key === 'Enter') $('detailAction').click(); };
}
// The position that earned a trophy.
function moment(m) {
  if (!m) return '';
  const [placement, turn] = m.fen.split(' '), cells = [];
  placement.split('/').forEach(row => [...row].forEach(c => (/\d/.test(c) ? cells.push(...Array(+c).fill('')) : cells.push(board.piece(c === c.toUpperCase() ? 'w' : 'b', c.toLowerCase())))));
  if (turn === 'b') cells.reverse();
  return `<div class="moment" role="img" aria-label="${tr('The position that earned it')}">${cells.map((c, i) => `<i class="${(i + Math.floor(i / 8)) % 2 ? 'd' : ''}">${c}</i>`).join('')}</div>
    <p class="small">${tr('The move was {move}.', { move: san(m.san) })}</p>`;
}
function awards() {
  const s = app.store;
  const earned = R.ACHIEVEMENTS.filter(a => s.awards[a.id]);
  const info = a => ({ got: s.awards[a.id], n: s.awards[a.id] ? a.goal : Math.min(a.goal, a.value(s)) });
  $('awardsBody').innerHTML = `<div class="shelf"><div><strong>${tr('{n} of {total}', { n: earned.length, total: R.ACHIEVEMENTS.length })}</strong><small>${tr('trophies collected')}</small>${meter(earned.length / R.ACHIEVEMENTS.length)}</div>${A.mascot(earned.length ? 'good' : 'idle')}</div>`
    + GROUPS.map(([group, ids]) => `<h2 class="group">${group}</h2><div class="medals">` + ids.map(id => {
      const a = R.ACHIEVEMENTS.find(x => x.id === id), { got, n } = info(a), fresh = got && !s.awardsSeen.includes(id);
      if (a.hidden && !got) return `<button class="trophy secret" data-id="${id}"><span class="pic">?</span><strong>${tr('Hidden')}</strong><small>${tr('Keep playing')}</small></button>`;
      return `<button class="trophy r${A.RARITY[id]}${got ? ' got' : ''}${fresh ? ' fresh' : ''}" data-id="${id}">
        ${fresh ? `<span class="new">${tr('New')}</span>` : ''}<span class="pic">${A.medal(id)}</span><strong>${a.name}</strong>
        ${got ? `<small>${A.RARITY_NAME[A.RARITY[id]]}</small>` : `${meter(n / a.goal)}<small>${n} / ${a.goal}</small>`}</button>`;
    }).join('') + '</div>').join('')
    + (s.badges.length ? `<h2 class="group">${tr('Week badges')}</h2><div class="weekbadges">${s.badges.map(b => `<span class="art t-${b.theme}" title="${tr('{theme}, week of {date}', { theme: P.THEMES[b.theme], date: fmt(b.week, { month: 'short', day: 'numeric' }) })}">${A.topic(b.theme)}</span>`).join('')}</div>` : '');
  $('awardsBody').onclick = e => {
    const b = e.target.closest('.trophy');
    if (!b) return;
    const a = R.ACHIEVEMENTS.find(x => x.id === b.dataset.id), { got, n } = info(a);
    if (a.hidden && !got) return detail(A.icon('lock'), tr('Hidden trophy'), tr('It shows itself when you earn it.'));
    const gifts = R.TROPHY_REWARDS.filter(r => r.trophy === a.id);
    const list = gifts.length ? `<div class="gifts">${gifts.map(g => `<span>${swatch(g.type, g.key, s)}<small>${g.name}</small></span>`).join('')}</div>` : '';
    detail(`<span class="trophy r${A.RARITY[a.id]}${got ? ' got' : ''}">${A.medal(a.id)}</span>`, a.name, a.text,
      moment(got && s.moments[a.id]) + list + `<p class="rarity r${A.RARITY[a.id]}">${A.RARITY_NAME[A.RARITY[a.id]]}</p>` + (got ? `<p class="small">${tr('Earned {date}', { date: fmt(got, { day: 'numeric', month: 'long', year: 'numeric' }) })}</p>` : `${meter(n / a.goal)}<p class="small">${tr('{n} of {total}', { n, total: a.goal })}</p>`),
      gifts.length && got ? [tr('Try them in Style'), () => app.openStyle(gifts[0].type)] : null);
  };
  s.awardsSeen = Object.keys(s.awards);
  app.save();
}

/* ---------- insights ---------- */
let range = 'week', picked = null;
const total = list => list.reduce((t, d) => t + d.n, 0);
function weekChart(list) {
  const top = Math.max(app.store.goal, ...list.map(d => d.n), 1);
  return `<div class="bars" style="--goal:${app.store.goal / top}"><span class="goalline"><em>${tr('goal')}</em></span>` + list.map(d => {
    const slip = d.n - Math.min(d.clean, d.n);
    return `<button data-day="${d.day}" class="${d.day === picked ? 'on' : ''}" aria-label="${fmt(d.day, { weekday: 'long' })}: ${puzzles(d.n)}">
      <span class="col"><b>${d.n || ''}</b>${slip ? `<i class="slip" style="height:${slip / top * 100}%"></i>` : ''}${d.clean ? `<i class="clean" style="height:${Math.min(d.clean, d.n) / top * 100}%"></i>` : ''}</span>
      <span>${fmt(d.day, { weekday: 'narrow' })}</span></button>`;
  }).join('') + `</div><p class="legend"><span><i class="clean"></i>${tr('First try')}</span><span><i class="slip"></i>${tr('After a slip')}</span></p>`;
}
function monthChart(list) {
  const goal = app.store.goal, heat = d => (!d.n ? (d.played ? 1 : 0) : d.n >= goal ? 3 : d.n >= goal / 2 ? 2 : 1);
  const pad = (dateOf(list[0].day).getDay() + 6) % 7;      // weeks start on Monday
  return `<div class="cal">${tr('M T W T F S S').split(' ').map(d => `<span>${d}</span>`).join('')}${'<span></span>'.repeat(pad)}` + list.map(d =>
    `<button data-day="${d.day}" class="h${heat(d)}${d.day === picked ? ' on' : ''}" aria-label="${fmt(d.day, { month: 'long', day: 'numeric' })}: ${puzzles(d.n)}">${dateOf(d.day).getDate()}</button>`).join('')
    + `</div><p class="legend"><span><i class="h1"></i>${tr('Played')}</span><span><i class="h2"></i>${tr('Half the goal')}</span><span><i class="h3"></i>${tr('Goal reached')}</span></p>`;
}
function ratingChart(list) {
  const points = list.map((d, i) => [i, d.rating, d.day]).filter(p => p[1]);
  if (points.length < 2) return `<p class="empty">${tr('Play on two different days and your rating line appears here. It is {n} now.', { n: app.store.rating })}</p>`;
  const lo = Math.min(...points.map(p => p[1])) - 20, hi = Math.max(...points.map(p => p[1])) + 20;
  const at = p => [4 + p[0] / (list.length - 1) * 92, 36 - (p[1] - lo) / (hi - lo) * 32];
  return `<div class="line"><svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="${tr('Rating from {a} to {b}', { a: points[0][1], b: points.at(-1)[1] })}">
      <path class="area" d="M${at(points[0])[0]} 40L${points.map(p => at(p)).join('L')}L${at(points.at(-1))[0]} 40z"/><path class="stroke" d="M${points.map(p => at(p)).join('L')}"/></svg>
    ${points.map(p => { const [x, y] = at(p); return `<i style="left:${x}%;top:${y / 40 * 100}%" title="${fmt(p[2], { month: 'short', day: 'numeric' })}: ${p[1]}"></i>`; }).join('')}
  </div><p class="ends"><span>${fmt(points[0][2], { month: 'short', day: 'numeric' })}: <b>${points[0][1]}</b></span><span>${fmt(points.at(-1)[2], { month: 'short', day: 'numeric' })}: <b>${points.at(-1)[1]}</b></span></p>`;
}
function recapPanel(s) {
  const now = P.dayOf().slice(0, 7), last = P.addDays(`${now}-01`, -1).slice(0, 7);
  const rows = [now, last].map(m => E.recap(s, m)).filter(r => r.puzzles).map(r => `<div class="month"><h3>${fmt(`${r.month}-01`, { month: 'long' })}${r.month === now ? ' ' + tr('so far') : ''}</h3><dl class="recap">${
    [[tr('Puzzles'), r.puzzles], [tr('Days played'), r.days], [tr('Best topic'), r.best ? `${P.THEMES[r.best.theme]} (${tr('{n} of {total}', { n: r.best.right, total: r.best.tried })})` : '–'], [tr('Hardest solve'), r.hardest || '–']]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`).join('');
  return rows ? `<section class="panel"><h2>${tr('Monthly recap')}</h2>${rows}</section>` : '';
}
// The four ratings behind the average, the lowest one marked and a tap away from practice.
function kindRows(s) {
  const list = Object.entries(P.kinds(s)), low = Math.min(...list.map(([, x]) => x.r)), high = Math.max(...list.map(([, x]) => x.r));
  return `<ul class="kinds">${list.map(([k, x]) => `<li${x.r === low && high > low ? ' class="low"' : ''}><span>${P.KINDS[k]}</span>${x.r === low && high > low ? `<small>${tr('weakest')}</small>` : ''}<b>${x.r}</b></li>`).join('')}</ul>`;
}
function insights() {
  const s = app.store;
  P.rollDay(s);
  const size = range === 'week' ? 7 : 30, both = P.days(s, size * 2), list = both.slice(size), now = total(list), before = total(both.slice(0, size));
  if (!list.some(d => d.day === picked)) picked = list.at(-1).day;
  const d = list.find(x => x.day === picked), active = list.filter(x => x.played).length;
  const clean = list.reduce((t, x) => t + Math.min(x.clean, x.n), 0);
  const themes = Object.entries(s.stats).map(([k, x]) => ({ k, name: P.THEMES[k], ...P.summary(x), x })).sort((a, b) => b.accuracy - a.accuracy || b.tried - a.tried);
  const weak = [...themes].reverse().find(t => t.tried >= 3 && t.accuracy < 0.8) || null;
  const week = range === 'week';
  const story = !now ? tr(week ? 'Nothing solved this week yet. One puzzle starts the chart.' : 'Nothing solved this month yet. One puzzle starts the chart.')
    : !before ? trn(active, 'You played on {n} day.', 'You played on {n} days.')
    : now === before ? tr(week ? 'As many as the week before.' : 'As many as the month before.')
    : tr(now > before ? (week ? '{n} more than the week before.' : '{n} more than the month before.') : (week ? '{n} fewer than the week before.' : '{n} fewer than the month before.'), { n: Math.abs(now - before) });
  $('insightsBody').innerHTML = `
    <div class="seg" role="group" aria-label="${tr('Time range')}">${['week', 'month'].map(r => `<button data-range="${r}" aria-pressed="${r === range}">${tr(r === 'week' ? '7 days' : '30 days')}</button>`).join('')}</div>
    <section class="panel hero-stat">${A.mascot(now ? (now >= before ? 'good' : 'idle') : 'think')}<div><strong>${puzzles(now)}</strong><p>${story}</p></div></section>
    <section class="panel"><h2>${tr('Activity')}</h2>${range === 'week' ? weekChart(list) : monthChart(list)}
      <p class="pick" role="status">${fmt(d.day, { weekday: 'long', month: 'short', day: 'numeric' })}: <b>${puzzles(d.n)}</b>${d.n ? tr(', {n} first try, {xp} XP', { n: Math.min(d.clean, d.n), xp: d.xp }) : ''}</p></section>
    <section class="panel split"><div class="donut" style="--p:${now ? clean / now * 100 : 0}"><b>${now ? Math.round(clean / now * 100) + '%' : '–'}</b></div>
      <div><h2>${tr('First try')}</h2><p>${now ? tr('{n} of {total} solved without a mistake.', { n: clean, total: now }) : tr('Solve a puzzle to fill the ring.')}</p></div></section>
    <section class="panel"><h2>${tr('Rating')}</h2>${ratingChart(list)}${kindRows(s)}</section>
    ${recapPanel(s)}
    <div class="facts">
      <div><b>${s.rating}</b><span>${tr('average puzzle rating')}</span></div>
      <label><input id="realRating" type="number" inputmode="numeric" min="0" max="3500" placeholder="—"><span>${tr('your real rating (tap to set)')}</span></label>
      <div><b>${s.solved}</b><span>${tr('puzzles solved')}</span></div><div><b>${s.streak}</b><span>${tr('puzzle streak')}</span></div>
      <div><b>${s.dayStreak}</b><span>${tr('day streak')}</span></div><div><b>${s.bestDayStreak}</b><span>${tr('best day streak')}</span></div>
    </div>
    <section class="panel"><h2>${tr('Your topics')}</h2>${themes.length ? themes.map(t => `<button class="skill t-${t.k}" data-topic="${t.k}">
        <span class="art">${A.topic(t.k)}</span><span><strong>${t.name}</strong><em>${t.mastery}</em>${meter(t.accuracy)}<small>${tr('{n} right first time, {wrong} wrong', { n: t.x.right, wrong: t.x.wrong })}</small></span></button>`).join('')
      : `<p class="empty">${tr('Your strengths and weak spots show up here after a few puzzles.')}</p>`}</section>
    ${weak ? `<button class="card nudge" data-practice="${weak.k}"><span class="art t-${weak.k}">${A.topic(weak.k)}</span><span><strong>${tr('Train your weak spot')}</strong><small>${tr('{name}: {n}% first try', { name: weak.name, n: Math.round(weak.accuracy * 100) })}</small></span></button>` : ''}`;
  $('realRating').value = s.realRating;
  $('realRating').onchange = e => {
    const v = Math.round(+e.target.value);
    s.realRating = v > 0 && v <= 3500 ? v : '';
    e.target.value = s.realRating; app.save();
  };
  $('insightsBody').onclick = e => {
    const el = e.target.closest('[data-range],[data-day],[data-topic],[data-practice]');
    if (!el) return;
    const { range: r, day, topic, practice: p } = el.dataset;
    if (p) return app.chooseTopic(p);
    if (topic) {
      const t = themes.find(x => x.k === topic);
      return detail(`<span class="art t-${topic}">${A.topic(topic)}</span>`, t.name,
        tr('{mastery}: {n} of {total} right first time ({pct}%).', { mastery: t.mastery, n: t.x.right, total: t.tried, pct: Math.round(t.accuracy * 100) }),
        `<p class="small">${t.common ? tr('Most common mistake: {name}', { name: t.common }) : tr('No mistakes yet')}</p>`, [tr('Practice this'), () => app.chooseTopic(topic)]);
    }
    if (r) { range = r; picked = null; } else picked = day;
    const at = $('youBody').scrollTop;
    insights();
    $('youBody').scrollTop = at;
  };
}

/* ---------- settings choices ---------- */
export function settingChoices(voices) {
  const s = app.store;
  const choices = (id, entries, value) => {
    $(id).innerHTML = entries.map(([k, inner, label]) => `<button type="button" role="radio" class="opt" data-v="${String(k).replaceAll('"', '&quot;')}" aria-checked="${String(k) === String(value)}"
      ${label ? `aria-label="${label}"` : ''}>${inner}</button>`).join('');
  };
  choices('theme', [['system', tr('Same as phone')], ['light', tr('Light')], ['dark', tr('Dark')]].map(([k, n]) => [k, `<span class="themeico ${k}"></span>${n}`]), s.theme);
  choices('lang', [['', tr('Same as phone')], ['en', 'English'], ['pt', 'Português']], s.lang);
  const esc = t => t.replaceAll('<', '&lt;');
  choices('voice', [['', `<span>${tr('Phone default')}</span>`], ...voices.map(([k, n]) => [k, `<span>${esc(n)}</span>`])], voices.some(v => v[0] === s.voiceName) ? s.voiceName : '');
}
