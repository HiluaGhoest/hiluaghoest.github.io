// Home, practice tiles, skill path, trophy room and insights.
import * as P from './progress.js';
import * as R from './rewards.js';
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
  if (greeting.id !== id) greeting = { id, text: say(s.mascot, event) };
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

  $('hGoalText').textContent = `${s.today} of ${s.goal}`;
  $('hGoal').innerHTML = s.goal <= 10
    ? Array.from({ length: s.goal }, (_, i) => `<i class="${i < s.today ? 'on' : ''}"></i>`).join('')
    : meter(s.today / s.goal);
  $('hGoal').className = s.goal <= 10 ? 'pips' : '';
  $('week').innerHTML = P.days(s, 7).map((d, i) =>
    `<li class="${d.played ? 'on' : ''}${i === 6 ? ' today' : ''}"><span>${fmt(d.day, { weekday: 'narrow' })}</span><i>${d.played ? A.icon('flame') : ''}</i></li>`).join('');

  const quests = R.quests(s, P.dayOf()), done = quests.filter(q => q.done).length;
  $('quests').innerHTML = `<div class="cardhead"><h2>Daily quests</h2><span>${done} of ${quests.length}</span></div>` + quests.map(q =>
    `<div class="quest${q.done ? ' done' : ''}">${A.chest(q.done)}<div><p>${q.text}</p>${meter(q.n / q.goal)}</div>
     <b>${q.done ? A.icon('check') : `+${q.xp} XP`}</b></div>`).join('');

  $('mistakeCard').innerHTML = `<span class="art a-gold">${A.icon('retry')}</span><span><strong>Retry your mistakes</strong><small>${
    saved ? `${back} due today, ${saved} saved` : 'Puzzles you miss are saved here'}</small></span>${back ? `<em>${back}</em>` : ''}`;
  const next = R.nextUnlock(s), prev = [...R.PATH].reverse().find(p => p.xp <= s.xp)?.xp || 0;
  $('nextCard').innerHTML = next
    ? `<span class="art">${swatch(next.type, next.key, s)}</span><span><strong>Next reward: ${next.name}</strong><small>${next.xp - s.xp} XP to go</small>${meter((s.xp - prev) / (next.xp - prev))}</span>`
    : `<span class="art a-gold">${A.icon('crown')}</span><span><strong>Every look unlocked</strong><small>You finished the skill path</small></span>`;
  app.save();
}

/* ---------- practice ---------- */
const STARS = { 'Getting there': 1, Strong: 2, Mastered: 3 };
export function topicTiles() {
  const s = app.store;
  return modes().map(([k, name]) => {
    const x = s.stats[k], sum = x && P.summary(x), stars = sum ? STARS[sum.mastery] || 0 : 0;
    const info = k === 'shuffle' ? 'A bit of everything' : !sum ? 'Not tried yet' : `${x.right} of ${sum.tried} first try`;
    return `<button class="tile t-${k}${k === s.mode ? ' on' : ''}" data-k="${k}" aria-pressed="${k === s.mode}">
      <span class="art">${A.topic(k)}</span><strong>${name}</strong><small>${info}</small>
      ${k === 'shuffle' ? '' : `<span class="stars" aria-label="${stars} of 3 stars">${[1, 2, 3].map(n => A.icon('star', n <= stars ? 'got' : '')).join('')}</span>`}
      ${k === s.mode ? `<span class="tick">${A.icon('check')}</span>` : ''}</button>`;
  }).join('');
}
export function practice() {
  chips();
  $('practiceList').innerHTML = topicTiles();
}

/* ---------- detail pop-up ---------- */
export function detail(art, title, text, extra = '', action) {
  $('detailBody').innerHTML = `<div class="bigart">${art}</div><h3>${title}</h3><p>${text}</p>${extra}`;
  const button = $('detailAction');
  button.hidden = !action;
  if (action) { button.textContent = action[0]; button.onclick = () => { $('detail').close(); action[1](); }; }
  $('detail').showModal();
}

/* ---------- skill path ---------- */
const STAGES = { 0: 'The stables', 1500: 'The courtyard', 2800: 'The castle', 4000: 'The throne room' };
const X = [28, 66, 40, 74];              // where each stop sits, in percent
const ROW = 150, BANNER = 82;            // must match .stop and .stage in app.css
// a sound pack is "in use" when every category plays it
const inUse = (s, p) => (p.type === 'sound' ? Object.keys(CATEGORIES).every(k => setup(s, k).pack === p.key) : s[p.type] === p.key);
const use = p => (p.type === 'sound' ? app.equip('sounds', Object.fromEntries(Object.keys(CATEGORIES).map(k => [k, { ...setup(app.store, k), pack: p.key }]))) : app.equip(p.type, p.key));
export function path() {
  const s = app.store, next = R.nextUnlock(s);
  chips();
  const stops = [{ xp: 0, name: 'The basics', type: 'start' }, ...R.PATH];
  let html = '', stage = 0;
  stops.forEach((p, i) => {
    if (p.xp in STAGES) {
      const open = s.xp >= p.xp;
      html += `<li class="stage${open ? ' open' : ''}"><span>${A.icon(open ? 'crown' : 'lock')}</span><div><strong>${STAGES[p.xp]}</strong><small>Stage ${++stage} of 4</small></div></li>`;
    }
    const locked = p.type !== 'start' && R.lockedAt(s, p.type, p.key);
    const isNext = p === next, x = X[i % X.length], y = stops[i + 1];
    const fresh = !locked && p.xp > s.pathSeen;
    const art = p.type === 'start' ? A.icon('check') : swatch(p.type, p.key, s);
    const kind = p.key === 'custom' ? 'milestone' : p.type;
    // the road to the next stop bends like a knight move; a stage banner in between makes it longer
    const nx = X[(i + 1) % X.length], drop = y ? ROW + (y.xp in STAGES ? BANNER : 0) : 0;
    const road = y ? `<svg class="road ${s.xp >= y.xp ? 'walked' : ''}" style="height:${drop + 45}px" viewBox="0 0 100 ${drop + 45}" preserveAspectRatio="none" aria-hidden="true"><path d="M${x} 45H${nx}V${drop + 45}"/></svg>` : '';
    html += `<li class="stop ${x > nx ? 'right' : 'left'}" style="--x:${x}%">${road}
      <button class="node n-${kind} ${locked ? (isNext ? 'next' : 'locked') : 'open'}${fresh ? ' fresh' : ''}" data-i="${i}" aria-label="${p.name}, ${locked ? `locked until ${p.xp} XP` : 'unlocked'}">
        <span class="face">${art}</span>${locked ? `<span class="pin">${A.icon('lock')}</span>` : ''}</button>
      <div class="stopname"><strong>${p.name}</strong><small>${locked ? `${p.xp} XP` : p.type !== 'start' && inUse(s, p) ? 'In use' : 'Unlocked'}</small>
        ${isNext ? meter(s.xp / p.xp) : ''}</div>
      ${isNext ? `<span class="here">${A.mascot('idle', 'bob')}<em>${p.xp - s.xp} XP to go</em></span>` : ''}</li>`;
  });
  $('pathBody').innerHTML = `<ol class="trail">${html}</ol>`;
  $('pathBody').onclick = e => {
    const b = e.target.closest('.node');
    if (!b) return;
    const p = stops[b.dataset.i];
    if (p.type === 'start') return detail(A.mascot('good'), 'The basics', 'Every puzzle topic, plus the boards, textures and pieces you started with.', '', ['Practice now', () => app.play('puzzles')]);
    const locked = R.lockedAt(s, p.type, p.key);
    detail(swatch(p.type, p.key, s), p.name, `${KINDS[p.type]}. ${locked ? `Unlocks at ${p.xp} XP, ${p.xp - s.xp} to go.` : 'Unlocked.'}`,
      locked ? meter(s.xp / p.xp) : '',
      locked ? ['Earn XP now', () => app.play('puzzles')] : inUse(s, p) ? null : ['Use it', () => { use(p); path(); }]);
  };
  const changed = s.pathSeen !== s.xp;
  s.pathSeen = s.xp;
  if (changed) app.save();
  requestAnimationFrame(() => $('pathBody').querySelector('.node.next')?.scrollIntoView({ block: 'center' }));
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
