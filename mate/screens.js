// Home, practice tiles, skill path, trophy room and insights.
import * as P from './progress.js';
import * as R from './rewards.js';
import * as M from './modes.js';
import * as A from './art.js';
import { KINDS, swatch } from './looks.js';
import { playerCard, placeFor } from './style.js';
import { say } from './persona.js';
import { setup, CATEGORIES } from './sound.js';

const $ = id => document.getElementById(id);
let app;                                  // { store, save, play, go, ready, chooseTopic, equip, openSettings }
export function init(context) {
  app = context;
  const s = app.store;
  // Don't celebrate things that were earned before this version.
  s.awardsSeen ||= s.solved ? Object.keys(s.awards) : [];
  s.pathSeen ??= s.xp;
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const meter = (part, cls = '') => `<span class="meter ${cls}"><i style="width:${Math.max(0, Math.min(1, part)) * 100}%"></i></span>`;
const dateOf = day => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = (day, opts) => dateOf(day).toLocaleDateString('en', opts);
const modes = () => [['shuffle', 'Shuffle'], ...Object.entries(P.THEMES)];
export const modeName = () => (modes().find(m => m[0] === app.store.mode) || modes()[0])[1];

export function chips() {
  const s = app.store, lv = P.level(s.xp);
  let test = false;
  try { test = !!localStorage.getItem('mate2-real'); } catch {}
  for (const el of document.querySelectorAll('.stats')) {
    el.innerHTML = `${test ? '<span class="chip test" title="Test mode is on">Test</span>' : ''}<span class="chip" title="Day streak">${A.icon('flame', s.dayStreak ? '' : 'off')}<b>${s.dayStreak}</b></span>
      <span class="chip" title="Experience points">${A.icon('xp')}<b>${s.xp}</b></span>
      <span class="chip lvl" title="Level ${lv.level}, ${lv.into} of ${lv.need} XP" style="--p:${lv.into / lv.need * 100}"><b>${lv.level}</b></span>`;
  }
}

/* ---------- home ---------- */
let greeting = {};
export const newGreeting = () => (greeting = {});
export function home(message) {
  const s = app.store;
  P.rollDay(s);
  chips();
  const back = P.due(s).length, saved = Object.keys(s.mistakes).length, left = s.goal - s.today;
  const fact = message ? message : !app.ready() ? 'Setting up the pieces…'
    : back ? `${back} missed ${back === 1 ? 'puzzle is' : 'puzzles are'} back today. Give ${back === 1 ? 'it' : 'them'} another go.`
    : left > 0 ? `${plural(left, 'puzzle')} to go for today’s goal.` : 'Daily goal done! Anything extra is a bonus.';
  // the coach's greeting stays the same until something about it changes
  const event = left <= 0 ? 'homeDone' : back ? 'homeBack' : 'home', id = `${s.mascot}:${event}`;
  const remembered = s.chatter && M.greetingMemory(s);
  if (greeting.id !== id) greeting = { id, text: remembered || say(s.mascot, event) };
  $('greet').textContent = fact;
  if (!message && app.ready()) $('greet').insertAdjacentHTML('afterbegin', `<b>${greeting.text}</b>`);
  $('heroMascot').innerHTML = A.mascot(left <= 0 ? 'good' : 'idle', 'bob');
  const place = placeFor(s, s.backdrop);
  if ($('scene').dataset.place !== place) { $('scene').dataset.place = place; $('scene').innerHTML = A.scenery(place); }
  $('cardBtn').innerHTML = playerCard(s);
  $('playTopic').textContent = modeName();
  $('playArt').innerHTML = A.topic(s.mode);
  $('playBtn').disabled = !app.ready();
  $('playBtn').classList.toggle('loading', !app.ready());

  $('hGoalText').textContent = `${s.today} of ${s.goal}${s.freezes ? ` · ❄ ${s.freezes} streak ${s.freezes === 1 ? 'freeze' : 'freezes'}` : ''}`;
  $('hGoal').innerHTML = s.goal <= 10
    ? Array.from({ length: s.goal }, (_, i) => `<i class="${i < s.today ? 'on' : ''}"></i>`).join('')
    : meter(s.today / s.goal);
  $('hGoal').className = s.goal <= 10 ? 'pips' : '';
  $('week').innerHTML = P.days(s, 7).map((d, i) =>
    `<li class="${d.played ? 'on' : ''}${d.frozen ? ' frozen' : ''}${i === 6 ? ' today' : ''}"><span>${fmt(d.day, { weekday: 'narrow' })}</span><i>${d.played ? A.icon('flame') : d.frozen ? '❄' : ''}</i></li>`).join('');

  const quests = R.quests(s, P.dayOf()), done = quests.filter(q => q.done).length;
  $('quests').innerHTML = `<div class="cardhead"><h2>Daily quests</h2><span>${done} of ${quests.length}</span></div>` + quests.map(q =>
    `<div class="quest${q.done ? ' done' : ''}">${A.chest(q.done)}<div><p>${q.text}</p>${meter(q.n / q.goal)}</div>
     <b>${q.done ? A.icon('check') : `+${q.xp} XP`}</b></div>`).join('');

  $('mistakeCard').innerHTML = `<span class="art a-gold">${A.icon('retry')}</span><span><strong>Retry your mistakes</strong><small>${
    saved ? `${back} due today, ${saved} saved` : 'Puzzles you miss are saved here'}</small></span>${back ? `<em>${back}</em>` : ''}`;
  const today = P.dayOf(), solved = s.daily[today];
  const dots = P.days(s, 7).map(d => `<i class="${s.daily[d.day] ? 'on' : ''}"></i>`).join('');
  $('dailyCard').innerHTML = `<span class="art a-gold">${A.icon(solved ? 'check' : 'crown')}</span><span><strong>Daily puzzle</strong><small>${solved ? 'Done. Tap to copy your result' : 'One puzzle, the same for everyone'}</small><span class="dots" aria-hidden="true">${dots}</span></span>`;
  $('gauntletCard').innerHTML = `<span class="art a-gold">${A.icon('flame')}</span><span><strong>Gauntlet</strong><small>Three lives, harder each time. Best: ${s.best}</small></span>`;
  const foe = M.nemesis(s);
  $('nemesisCard').hidden = !foe;
  if (foe) $('nemesisCard').innerHTML = `<span class="art">${A.topic(foe.theme)}</span><span><strong>Nemesis: ${P.THEMES[foe.theme]}</strong><small>Solve it cleanly to wear it down</small>${meter(foe.hp / foe.max, 'hp')}</span>`;
  $('dailyCard').disabled = $('gauntletCard').disabled = !app.ready();
  $('dailyCard').onclick = () => {
    if (!solved) return app.startMode.daily();
    const text = M.shareText(today, solved);
    detail(A.icon('crown'), 'Today’s result', 'A new puzzle arrives tomorrow.', `<pre class="share">${text}</pre>`, ['Copy result', () => navigator.clipboard?.writeText(text).catch(() => {})]);
  };
  $('gauntletCard').onclick = () => app.startMode.gauntlet();
  $('nemesisCard').onclick = () => app.chooseTopic(foe.theme);
  const next = R.nextUnlock(s), prev = [...R.PATH].reverse().find(p => p.xp <= s.xp)?.xp || 0;
  $('nextCard').innerHTML = next
    ? `<span class="art">${swatch(next.type, next.key, s)}</span><span><strong>Next reward: ${next.name}</strong><small>${next.xp - s.xp} XP to go</small>${meter((s.xp - prev) / (next.xp - prev))}</span>`
    : `<span class="art a-gold">${A.icon('crown')}</span><span><strong>Every look unlocked</strong><small>You finished the skill path</small></span>`;
  app.save();
}

/* ---------- practice ---------- */
export function topicTiles() {
  const s = app.store;
  return modes().map(([k, name]) => {
    const x = s.stats[k], sum = x && P.summary(x), level = M.crown(s, k);
    const info = k === 'shuffle' ? 'A bit of everything' : !sum ? 'Not tried yet' : `${x.right} of ${sum.tried} first try`;
    return `<button class="tile t-${k}${k === s.mode ? ' on' : ''}" data-k="${k}" aria-pressed="${k === s.mode}">
      <span class="art">${A.topic(k)}</span><strong>${name}</strong><small>${info}</small>
      ${k === 'shuffle' ? '' : `<span class="stars" aria-label="${level ? M.CROWNS[level] + ' crown' : 'No crown yet'}">${[1, 2, 3].map(n => A.icon('crown', n <= level ? 'got' : '')).join('')}</span>`}
      ${k === s.mode ? `<span class="tick">${A.icon('check')}</span>` : ''}</button>`;
  }).join('');
}
export function practice() {
  chips();
  $('practiceList').innerHTML = topicTiles();
  $('lessonList').innerHTML = Object.entries(M.LESSONS).map(([k, [name]]) =>
    `<button class="opt${app.store.lessons[k] === true ? ' done' : ''}" data-lesson="${k}">${app.store.lessons[k] === true ? A.icon('check') : ''}${P.THEMES[k]}</button>`).join('');
}

/* ---------- detail pop-up ---------- */
export function detail(art, title, text, extra = '', action, other) {
  $('detailBody').innerHTML = `<div class="bigart">${art}</div><h3>${title}</h3><p>${text}</p>${extra}`;
  const button = $('detailAction');
  button.hidden = !action;
  if (action) { button.textContent = action[0]; button.onclick = () => { $('detail').close(); action[1](); }; }
  const second = $('detailOther');
  second.textContent = other ? other[0] : 'Close';
  second.onclick = other ? () => setTimeout(other[1]) : null;
  if (!$('detail').open) $('detail').showModal();
}
// A new coach gets a moment of its own: a shadow first, then the face.
export function reveal(key, line, use, later) {
  const box = $('reveal');
  box.innerHTML = `<p>A new coach joins you</p><div class="who">${A.mascot('good', '', key, 'none')}</div><h3>${COACH_NAMES[key]}</h3><p class="says">${line}</p>
    <button type="button" class="btn primary" data-use>Use this coach</button><button type="button" class="btn ghost" data-later>Later</button>`;
  box.onclick = e => {
    if (e.target.closest('[data-use]')) { box.close(); use(); } else if (e.target.closest('[data-later]')) { box.close(); later?.(); }
  };
  if (!box.open) box.showModal();
}
const COACH_NAMES = { warlord: 'The Warlord', engine: 'The Engine', revenant: 'The Revenant', onyx: 'Onyx', gilded: 'The Gilded knight', crystal: 'The Crystal knight', phoenix: 'The Phoenix', cosmic: 'The Cosmic knight' };

/* ---------- skill path ---------- */
const STAGES = { 0: 'The stables', 1500: 'The courtyard', 2800: 'The castle', 4000: 'The throne room' };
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
  for (const item of R.PATH) {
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
      html += `<li class="stage${open ? ' open' : ''}"><span>${A.icon(open ? 'crown' : 'lock')}</span><div><strong>${STAGES[p.xp]}</strong><small>Stage ${p.n + 1} of 4</small></div></li>`;
      return;
    }
    const k = place++, x = X[k % X.length], y = nodes[k + 1], stageNext = list[i + 1]?.type === 'stage';
    const nx = X[(k + 1) % X.length], drop = y ? ROW + (stageNext ? BANNER : 0) : 0;
    const road = y ? `<svg class="road ${s.xp >= y.xp ? 'walked' : ''}" style="height:${drop + 45}px" viewBox="0 0 100 ${drop + 45}" preserveAspectRatio="none" aria-hidden="true"><path d="M${x} 45H${nx}V${drop + 45}"/></svg>` : '';
    let art, name, sub, cls, isNext = false, pin = '';
    if (p.type === 'start') { art = A.icon('check'); name = 'The basics'; sub = 'Unlocked'; cls = 'open'; }
    else if (p.type === 'chest') {
      const got = p.items.filter(q => !locked(q)).length;
      isNext = p.items.includes(next);
      art = A.chest(got === p.items.length);
      name = got === p.items.length ? 'Opened chest' : 'Chest';
      sub = `${got} of ${p.items.length} unlocked`;
      cls = `n-chest ${got === p.items.length ? 'open' : isNext ? 'next' : got ? 'open' : 'locked'}${p.items.some(q => !locked(q) && q.xp > s.pathSeen) ? ' fresh' : ''}`;
    } else {
      const shut = locked(p.item), foe = p.type === 'coach' && M.rivalOf(p.item.key), ready = foe && shut && s.xp >= foe.xp;
      isNext = p.item === next || ready;
      art = swatch(p.item.type, p.item.key, s);
      name = p.item.name;
      sub = !shut ? (inUse(s, p.item) ? 'In use' : 'Unlocked') : foe ? (ready ? 'Challenge!' : `Rival · ${foe.xp} XP`) : `${p.item.xp} XP`;
      cls = `n-${p.type === 'coach' ? 'coach' : 'milestone'} ${shut ? (isNext ? 'next' : 'locked') : 'open'}${foe ? ' n-rival' : ''}`;
      if (shut && !ready) pin = `<span class="pin">${A.icon('lock')}</span>`;
    }
    html += `<li class="stop ${x > nx ? 'right' : 'left'}${p.type === 'coach' ? ' landmark' : ''}" style="--x:${x}%">${road}
      <button class="node ${cls}" data-i="${i}" aria-label="${name}, ${sub}"><span class="face">${art}</span>${pin}</button>
      <div class="stopname"><strong>${name}</strong><small>${sub}</small>${isNext && s.xp < p.xp ? meter(s.xp / p.xp) : ''}</div>
      ${isNext && next && s.xp < p.xp ? `<span class="here">${A.mascot('idle', 'bob')}<em>${next.xp - s.xp} XP to go</em></span>` : ''}</li>`;
  });
  $('pathBody').innerHTML = `<ol class="trail">${html}</ol>`;
  $('pathBody').onclick = e => {
    const b = e.target.closest('.node');
    if (!b) return;
    const p = list[b.dataset.i];
    if (p.type === 'start') return detail(A.mascot('good'), 'The basics', 'Every puzzle topic, plus the boards, textures and pieces you started with.', '', ['Practice now', () => app.play('puzzles')]);
    if (p.type === 'chest') return openChest(p.items);
    const item = p.item, shut = locked(item), foe = item.type === 'mascot' && M.rivalOf(item.key), art = swatch(item.type, item.key, s);
    if (foe && shut) {
      const ready = s.xp >= foe.xp;
      return detail(art, `Rival: ${foe.name}`, `“${foe.intro}” Solve ${foe.hp} puzzles before you lose 3 lives, and this coach joins you.`,
        ready ? '' : meter(s.xp / foe.xp) + `<p class="small">The match opens at ${foe.xp} XP.</p>`,
        ready ? ['Start match', () => app.startMode.rival(foe.key)] : ['Earn XP now', () => app.play('puzzles')]);
    }
    detail(art, item.name, `${KINDS[item.type]}. ${shut ? `Unlocks at ${item.xp} XP, ${item.xp - s.xp} to go.` : 'Unlocked.'}`,
      shut ? meter(s.xp / item.xp) : '',
      shut ? ['Earn XP now', () => app.play('puzzles')] : inUse(s, item) ? null : ['Use it', () => { use(item); path(); }]);
  };
  const changed = s.pathSeen !== s.xp;
  s.pathSeen = s.xp;
  if (changed) app.save();
  requestAnimationFrame(() => $('pathBody').querySelector('.node.next')?.scrollIntoView({ block: 'center' }));
}
function openChest(items) {
  const s = app.store;
  const rows = items.map((item, i) => {
    const shut = R.lockedAt(s, item.type, item.key);
    return `<li class="${shut ? 'shut' : ''}">${swatch(item.type, item.key, s)}<span><strong>${item.name}</strong><small>${shut ? `${item.xp} XP` : KINDS[item.type]}</small></span>
      ${shut ? A.icon('lock') : inUse(s, item) ? '<em>In use</em>' : `<button type="button" class="opt" data-use="${i}">Use</button>`}</li>`;
  }).join('');
  detail(A.chest(items.every(q => !R.lockedAt(s, q.type, q.key))), 'Chest', 'What is inside:', `<ul class="chestlist">${rows}</ul>`);
  $('detailBody').onclick = e => {
    const b = e.target.closest('[data-use]');
    if (!b) return;
    use(items[b.dataset.use]); path(); openChest(items);
  };
}

/* ---------- trophy room ---------- */
const GROUPS = [['Solving', ['first', 'ten', 'hundred', 'fivehundred']], ['Streaks', ['days3', 'days7', 'days14', 'days30', 'row5', 'row15', 'row25']],
  ['Skill', ['brilliant', 'great', 'fast', 'learned', 'mate25', 'mate100']], ['Journey', ['level5', 'quests30', 'collector']]];
export function awards() {
  const s = app.store;
  chips();
  const earned = R.ACHIEVEMENTS.filter(a => s.awards[a.id]);
  const info = a => ({ got: s.awards[a.id], n: s.awards[a.id] ? a.goal : Math.min(a.goal, a.value(s)) });
  $('awardsBody').innerHTML = `<div class="shelf"><div><strong>${earned.length} of ${R.ACHIEVEMENTS.length}</strong><small>trophies collected</small>${meter(earned.length / R.ACHIEVEMENTS.length)}</div>${A.mascot(earned.length ? 'good' : 'idle')}</div>`
    + GROUPS.map(([group, ids]) => `<h2 class="group">${group}</h2><div class="medals">` + ids.map(id => {
      const a = R.ACHIEVEMENTS.find(x => x.id === id), { got, n } = info(a), fresh = got && !s.awardsSeen.includes(id);
      return `<button class="trophy r${A.RARITY[id]}${got ? ' got' : ''}${fresh ? ' fresh' : ''}" data-id="${id}">
        ${fresh ? '<span class="new">New</span>' : ''}<span class="pic">${A.medal(id)}</span><strong>${a.name}</strong>
        ${got ? `<small>${A.RARITY_NAME[A.RARITY[id]]}</small>` : `${meter(n / a.goal)}<small>${n} / ${a.goal}</small>`}</button>`;
    }).join('') + '</div>').join('');
  $('awardsBody').onclick = e => {
    const b = e.target.closest('.trophy');
    if (!b) return;
    const a = R.ACHIEVEMENTS.find(x => x.id === b.dataset.id), { got, n } = info(a);
    const gifts = R.TROPHY_REWARDS.filter(r => r.trophy === a.id);
    const list = gifts.length ? `<div class="gifts">${gifts.map(g => `<span>${swatch(g.type, g.key, s)}<small>${g.name}</small></span>`).join('')}</div>` : '';
    detail(`<span class="trophy r${A.RARITY[a.id]}${got ? ' got' : ''}">${A.medal(a.id)}</span>`, a.name, a.text,
      list + `<p class="rarity r${A.RARITY[a.id]}">${A.RARITY_NAME[A.RARITY[a.id]]}</p>` + (got ? `<p class="small">Earned ${fmt(got, { day: 'numeric', month: 'long', year: 'numeric' })}</p>` : `${meter(n / a.goal)}<p class="small">${n} of ${a.goal}</p>`),
      gifts.length && got ? ['Try them in Style', () => app.openStyle(gifts[0].type)] : null);
  };
  s.awardsSeen = Object.keys(s.awards);
  app.save();
}

/* ---------- insights ---------- */
let range = 'week', picked = null;
const total = list => list.reduce((t, d) => t + d.n, 0);
function weekChart(list) {
  const top = Math.max(app.store.goal, ...list.map(d => d.n), 1);
  return `<div class="bars" style="--goal:${app.store.goal / top}"><span class="goalline"><em>goal</em></span>` + list.map(d => {
    const slip = d.n - Math.min(d.clean, d.n);
    return `<button data-day="${d.day}" class="${d.day === picked ? 'on' : ''}" aria-label="${fmt(d.day, { weekday: 'long' })}: ${plural(d.n, 'puzzle')}">
      <span class="col"><b>${d.n || ''}</b>${slip ? `<i class="slip" style="height:${slip / top * 100}%"></i>` : ''}${d.clean ? `<i class="clean" style="height:${Math.min(d.clean, d.n) / top * 100}%"></i>` : ''}</span>
      <span>${fmt(d.day, { weekday: 'narrow' })}</span></button>`;
  }).join('') + '</div><p class="legend"><span><i class="clean"></i>First try</span><span><i class="slip"></i>After a slip</span></p>';
}
function monthChart(list) {
  const goal = app.store.goal, heat = d => (!d.n ? (d.played ? 1 : 0) : d.n >= goal ? 3 : d.n >= goal / 2 ? 2 : 1);
  const pad = (dateOf(list[0].day).getDay() + 6) % 7;      // weeks start on Monday
  return `<div class="cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<span>${d}</span>`).join('')}${'<span></span>'.repeat(pad)}` + list.map(d =>
    `<button data-day="${d.day}" class="h${heat(d)}${d.day === picked ? ' on' : ''}" aria-label="${fmt(d.day, { month: 'long', day: 'numeric' })}: ${plural(d.n, 'puzzle')}">${dateOf(d.day).getDate()}</button>`).join('')
    + '</div><p class="legend"><span><i class="h1"></i>Played</span><span><i class="h2"></i>Half the goal</span><span><i class="h3"></i>Goal reached</span></p>';
}
function ratingChart(list) {
  const points = list.map((d, i) => [i, d.rating, d.day]).filter(p => p[1]);
  if (points.length < 2) return `<p class="empty">Play on two different days and your rating line appears here. It is ${app.store.rating} now.</p>`;
  const lo = Math.min(...points.map(p => p[1])) - 20, hi = Math.max(...points.map(p => p[1])) + 20;
  const at = p => [4 + p[0] / (list.length - 1) * 92, 36 - (p[1] - lo) / (hi - lo) * 32];
  return `<div class="line"><svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Rating from ${points[0][1]} to ${points.at(-1)[1]}">
      <path class="area" d="M${at(points[0])[0]} 40L${points.map(p => at(p)).join('L')}L${at(points.at(-1))[0]} 40z"/><path class="stroke" d="M${points.map(p => at(p)).join('L')}"/></svg>
    ${points.map(p => { const [x, y] = at(p); return `<i style="left:${x}%;top:${y / 40 * 100}%" title="${fmt(p[2], { month: 'short', day: 'numeric' })}: ${p[1]}"></i>`; }).join('')}
  </div><p class="ends"><span>${fmt(points[0][2], { month: 'short', day: 'numeric' })}: <b>${points[0][1]}</b></span><span>${fmt(points.at(-1)[2], { month: 'short', day: 'numeric' })}: <b>${points.at(-1)[1]}</b></span></p>`;
}
export function insights() {
  const s = app.store;
  P.rollDay(s);
  chips();
  const size = range === 'week' ? 7 : 30, both = P.days(s, size * 2), list = both.slice(size), now = total(list), before = total(both.slice(0, size));
  if (!list.some(d => d.day === picked)) picked = list.at(-1).day;
  const d = list.find(x => x.day === picked), active = list.filter(x => x.played).length;
  const clean = list.reduce((t, x) => t + Math.min(x.clean, x.n), 0);
  const themes = Object.entries(s.stats).map(([k, x]) => ({ k, name: P.THEMES[k], ...P.summary(x), x })).sort((a, b) => b.accuracy - a.accuracy || b.tried - a.tried);
  const weak = [...themes].reverse().find(t => t.tried >= 3 && t.accuracy < 0.8) || null;
  const story = !now ? `Nothing solved this ${range} yet. One puzzle starts the chart.`
    : before ? `${now >= before ? `${now - before ? `${now - before} more` : 'As many'} than` : `${before - now} fewer than`} the ${range} before.`
    : `You played on ${plural(active, 'day')}.`;
  $('insightsBody').innerHTML = `
    <div class="seg" role="group" aria-label="Time range">${['week', 'month'].map(r => `<button data-range="${r}" aria-pressed="${r === range}">${r === 'week' ? '7 days' : '30 days'}</button>`).join('')}</div>
    <section class="panel hero-stat">${A.mascot(now ? (now >= before ? 'good' : 'idle') : 'think')}<div><strong>${plural(now, 'puzzle')}</strong><p>${story}</p></div></section>
    <section class="panel"><h2>Activity</h2>${range === 'week' ? weekChart(list) : monthChart(list)}
      <p class="pick" role="status">${fmt(d.day, { weekday: 'long', month: 'short', day: 'numeric' })}: <b>${plural(d.n, 'puzzle')}</b>${d.n ? `, ${Math.min(d.clean, d.n)} first try, ${d.xp} XP` : ''}</p></section>
    <section class="panel split"><div class="donut" style="--p:${now ? clean / now * 100 : 0}"><b>${now ? Math.round(clean / now * 100) + '%' : '–'}</b></div>
      <div><h2>First try</h2><p>${now ? `${clean} of ${now} solved without a mistake.` : 'Solve a puzzle to fill the ring.'}</p></div></section>
    <section class="panel"><h2>Rating</h2>${ratingChart(list)}</section>
    <div class="facts">
      <div><b>${s.rating}</b><span>puzzle rating (estimate)</span></div>
      <label><input id="realRating" type="number" inputmode="numeric" min="0" max="3500" placeholder="—"><span>your real rating (tap to set)</span></label>
      <div><b>${s.solved}</b><span>puzzles solved</span></div><div><b>${s.streak}</b><span>puzzle streak</span></div>
      <div><b>${s.dayStreak}</b><span>day streak</span></div><div><b>${s.bestDayStreak}</b><span>best day streak</span></div>
    </div>
    <section class="panel"><h2>Your topics</h2>${themes.length ? themes.map(t => `<button class="skill t-${t.k}" data-topic="${t.k}">
        <span class="art">${A.topic(t.k)}</span><span><strong>${t.name}</strong><em>${t.mastery}</em>${meter(t.accuracy)}<small>${t.x.right} right first time, ${t.x.wrong} wrong</small></span></button>`).join('')
      : '<p class="empty">Your strengths and weak spots show up here after a few puzzles.</p>'}</section>
    ${weak ? `<button class="card nudge" data-practice="${weak.k}"><span class="art t-${weak.k}">${A.topic(weak.k)}</span><span><strong>Train your weak spot</strong><small>${weak.name}: ${Math.round(weak.accuracy * 100)}% first try</small></span></button>` : ''}`;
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
        `${t.mastery}: ${t.x.right} of ${t.tried} right first time (${Math.round(t.accuracy * 100)}%).`,
        `<p class="small">${t.common ? 'Most common mistake: ' + t.common : 'No mistakes yet'}</p>`, ['Practice this', () => app.chooseTopic(topic)]);
    }
    if (r) { range = r; picked = null; } else picked = day;
    const at = $('insightsBody').scrollTop;
    insights();
    $('insightsBody').scrollTop = at;
  };
}

/* ---------- settings choices ---------- */
export function settingChoices(voices) {
  const s = app.store;
  const choices = (id, entries, value) => {
    $(id).innerHTML = entries.map(([k, inner, label]) => `<button type="button" role="radio" class="opt" data-v="${String(k).replaceAll('"', '&quot;')}" aria-checked="${String(k) === String(value)}"
      ${label ? `aria-label="${label}"` : ''}>${inner}</button>`).join('');
  };
  choices('dailyGoal', [...new Set([1, 3, 5, 10, 15, 20, 30, 50])].map(n => [n, `<b>${n}</b>`, plural(n, 'puzzle')]), s.goal);
  choices('theme', [['system', 'Same as phone'], ['light', 'Light'], ['dark', 'Dark']].map(([k, n]) => [k, `<span class="themeico ${k}"></span>${n}`]), s.theme);
  const esc = t => t.replaceAll('<', '&lt;');
  choices('voice', [['', '<span>Phone default</span>'], ...voices.map(([k, n]) => [k, `<span>${esc(n)}</span>`])], voices.some(v => v[0] === s.voiceName) ? s.voiceName : '');
}
