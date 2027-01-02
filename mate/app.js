import { tr, trn, lang, san, translatePage } from './i18n.js';
import * as X from './explain.js';
import * as P from './progress.js';
import * as R from './rewards.js';
import * as M from './modes.js';
import * as E from './extras.js';
import { Engine } from './engine.js';
import * as speech from './speech.js';
import * as A from './art.js';
import * as V from './screens.js';
import * as haptics from './haptics.js';
import { buzz } from './haptics.js';
import { solveXP, setPlan, GOAL_XP } from './economy.js';
import * as board from './board.js';
import * as settings from './settings.js';
import { BOARDS, TEXTURES, CATALOG, ARROWS, bakeTexture } from './looks.js';
import * as Style from './style.js';
import { sound, setup, voicer, finisherSound, combo, CATEGORIES } from './sound.js';
import { finisher, stop as stopFinisher } from './effects.js';
import * as Swap from './swap.js';
import * as Perf from './perf.js';
import * as Shards from './shards.js';
import * as Intro from './intro.js';
import * as B from './blocks.js';
import { pieceImg } from './looks.js';
import { say as quipFor } from './persona.js';

const Chess = window.Chess;
translatePage();
X.setChess(Chess);
const $ = id => document.getElementById(id);
const engine = new Engine();
const MODES = [['shuffle', 'Shuffle'], ...Object.entries(P.THEMES)];
let store;
try { store = P.load(localStorage.getItem('mate2')); } catch { store = P.load(null); }
if (!MODES.some(m => m[0] === store.mode)) store.mode = 'shuffle';
const seen = new Set(store.seen);
// Anyone already using custom colors keeps them.
store.kept ||= store.board === 'custom' ? ['board:custom'] : [];
store.bestStreak = Math.max(store.bestStreak, store.streak);
R.award(store, P.dayOf());
M.seedRivals(store);
if (store.solved || store.xp) store.welcomed = true;
let frozen = false;                      // set while the save is being swapped, just before reloading
// Writing the whole save takes a while, so writes wait for a quiet moment and share one.
let unsaved = false;
function save() {
  if (frozen) return;
  const queued = unsaved;
  unsaved = true;
  if (document.hidden) return flush();     // there may be no later
  if (queued) return;
  if (window.requestIdleCallback) requestIdleCallback(flush, { timeout: 1000 });
  else setTimeout(flush, 200);
}
function flush() {
  if (!unsaved || frozen) return;
  unsaved = false;
  store.seen = [...seen].slice(-6000);
  try { localStorage.setItem('mate2', JSON.stringify(store)); } catch {}
}
// For callers about to read the save back, copy it or reload.
function saveNow() { settle(); save(); flush(); }

// The moved piece gets a frame on screen before the slow part of judging it. Anything that
// would change the puzzle or leave it calls settle() first, so that work is never lost.
let owed = null;
function afterPaint(work) {
  const job = () => { if (owed === job) { owed = null; work(); } };
  owed = job;
  if (document.hidden) return job();       // no frames while hidden
  requestAnimationFrame(() => setTimeout(job, 0));
  setTimeout(job, 200);
}
function settle() { owed?.(); }
function leaving() { settle(); flush(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) leaving(); });
addEventListener('pagehide', leaving);

/* ---------- state ---------- */
let pack = null, all = null, screen = 'home', session = 'puzzles';
let puzzle = null, game = null, step = 0, line = [];
let state = 'loading';                   // solve | busy | review | done
let selected = null, lastMove = null, hintLevel = 0, arrows = [], arrowKind = '', badge = null;
const marks = new Set();                 // squares the player painted red
let userArrows = [], drawToggle = false, drawHeld = false, drawUsed = false, drawFrom = null;
let run = null;                          // a placement, lesson, daily puzzle, gauntlet or rival match in progress
let gen = 0;                             // bumps on every new puzzle or screen change so stale timers do nothing
let sinceReturn = 1;                     // fresh puzzles served since the last returning mistake
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- thinking time: only runs while it is the player's turn ---------- */
let since = null;
function setState(next) {
  if (since !== null) { puzzle.think += performance.now() - since; since = null; }
  state = next;
  if (next === 'solve' && !document.hidden) since = performance.now();
  setButtons(); showTimer();
}
const thought = () => (puzzle.think + (since === null ? 0 : performance.now() - since)) / 1000;
const solverMoves = () => Math.ceil(puzzle.solution.length / 2);
// a beginner's first puzzles have no clock, no speed bonus and no rating on show
const gentle = () => store.gentle && store.solved < 20;
const bonusNow = () => (puzzle.failed || puzzle.hinted || puzzle.review || puzzle.calm || gentle() ? 1 : P.multiplier(thought(), solverMoves()));
// one try only: some runs, and some block cards
const oneShot = () => !!(run?.oneShot || puzzle?.oneShot);
const explainsWrong = () => store.autoExplain || !!puzzle.calm, explainsSolved = () => store.autoExplainSolved || !!puzzle.calm;
function showTimer() {
  if (!puzzle) return;
  const s = Math.floor(thought()), bonus = bonusNow();
  const text = gentle() || puzzle.calm ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${bonus > 1 ? `  ×${bonus}` : ''}`;
  if ($('timer').textContent !== text) $('timer').textContent = text;
}
setInterval(() => { if (screen === 'game' && state === 'solve') showTimer(); }, 250);
document.addEventListener('visibilitychange', () => {
  if (!puzzle || state !== 'solve') return;
  if (document.hidden && since !== null) { puzzle.think += performance.now() - since; since = null; }
  else if (!document.hidden && since === null) since = performance.now();
});

const still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- sound ---------- */
const sfx = {
  // checkmate has its own moment in correct(), so here it sounds like any other move
  move: m => { sound(store, m?.san.includes('+') ? 'check' : m?.captured ? 'capture' : 'move'); buzz(m?.san.includes('+') ? 'check' : m?.captured ? 'capture' : 'move'); },
  good: () => { sound(store, 'good'); buzz('good'); },
  win: () => { sound(store, 'win'); buzz('win'); },
  bad: () => { sound(store, 'bad'); buzz('wrong'); },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button:not(.sq), input.switch');
  if (!b) return;
  if (b.tagName === 'BUTTON') sound(store, 'ui');
  if (store.vibrateUi) buzz('tick');   // dropped by itself if the press caused something stronger
});

/* ---------- board ---------- */
let gone = null;                          // where a finished-off king stays hidden (respawn off)
let onBoard = false;                      // a puzzle is on screen, so the next one can swap in
// "Punish it" turns the board round so the player sits where the opponent does.
const facing = () => (puzzle.punished ? (puzzle.solver === 'w' ? 'b' : 'w') : puzzle.solver);
function render() {
  board.draw({ game, flip: facing() === 'b', selected, lastMove, marks, badge, gone: replay ? null : gone, hint: hintLevel >= 2 && state === 'solve' && !puzzle.punishing ? line[step].slice(0, 2) : null });
  drawArrows();
}
function drawArrows() {
  board.arrows(facing() === 'b', [...arrows.map(a => [a, arrowKind]), ...userArrows.map(a => [a, 'user'])]);
  $('clearBtn').disabled = !marks.size && !userArrows.length;
}
function clearDrawings() { marks.clear(); userArrows = []; }

/* ---------- coach ---------- */
let full = [];
const SPECIAL = ['start', 'returning', 'great', 'trophy', 'unlock', 'goal', 'mate'];
// A short remark in the coach's own voice. It sits above the explanation and never replaces it.
function quip(event, chance = 1) {
  const text = store.chatter && SPECIAL.includes(event) && Math.random() < chance ? quipFor(store.mascot, event) : '';
  $('quip').textContent = text;
  $('quip').hidden = !text;
}
// Special moments get a reaction of the coach's own, on top of the usual cheer.
function cheer(kind, streak) {
  const svg = $('mascot').firstElementChild;
  svg.querySelector('.rx')?.remove();
  delete svg.dataset.react;
  if (!kind) return;
  svg.insertAdjacentHTML('beforeend', A.reaction(kind, svg.dataset.skin, streak));
  void svg.getBoundingClientRect();
  svg.dataset.react = kind;
}
// A long think gets company.
let thinking = 0;
let memo = '';                             // shown at the foot of the Why? panel
function act(kind) {
  cheer('');
  clearTimeout(thinking);
  thinking = setTimeout(() => { if (screen === 'game' && state === 'solve') cheer('think'); }, 25000);
  const svg = $('mascot').firstElementChild;
  delete svg.dataset.act;
  if (kind) { void svg.getBoundingClientRect(); svg.dataset.act = kind; }
}
function say(title, sentences, { mood = 'idle', voice = false, label = null, event = null, chance = 1 } = {}) {
  stopReplay();
  const short = setText(sentences);
  $('title').innerHTML = (label ? board.badgeHtml(label) : '') + '<span></span>';
  $('title').lastChild.textContent = title;
  $('after').hidden = true;
  memo = '';
  $('mascot').firstElementChild.dataset.mood = mood;
  act(mood === 'good' ? 'win' : mood === 'bad' ? 'lose' : '');
  if (event !== 'keep') quip(event, chance);
  // the coach moves first, then the words arrive
  $('bubble').className = 'bubble';
  if (mood === 'good' || mood === 'bad') { void $('bubble').offsetWidth; $('bubble').className = `bubble ${mood} react`; }
  for (const id of ['lineBtn', 'answerBtn', 'punishBtn']) $(id).hidden = true;
  showWhy(short);
  $('sheet').hidden = true;
  speech.stop();
  note('');
  if (voice && store.speak) read(`${title}. ${full.join(' ')}`);
}
// the bubble shows only the key point; the rest is one tap away
function setText(sentences) {
  full = [].concat(sentences);
  const short = full[0].length < 30 && full[1] ? `${full[0]} ${full[1]}` : full[0];
  $('say').textContent = short;
  return short;
}
function showWhy(short) { $('whyBtn').hidden = !memo && short === full.join(' '); }
function note(text) { $('note').textContent = text; $('note').hidden = !text; }
function after(text) { $('after').textContent = text; $('after').hidden = false; }
const offerReplay = (on, label) => { $('lineBtn').hidden = !on; $('lineBtn').textContent = label; };
const read = text => speech.speak(text, { voice: store.voiceName, rate: store.rate, onProblem: speechProblem });
function speechProblem(text) {
  note(text);
  $('speechNote').textContent = text;
  $('speechNote').hidden = false;
}
$('readBtn').onclick = () => replay ? (replay.voice = store.replayVoice = !replay.voice, save(), replayButtons(), replay.voice ? read($('say').textContent) : speech.stop()) : read([$('title').lastChild.textContent + '.', ...full, $('after').hidden ? '' : $('after').textContent].join(' '));
$('whyBtn').onclick = () => {
  autoHeld = true;
  $('sheetTitle').textContent = $('title').lastChild.textContent;
  $('sheetList').replaceChildren(...full.map(t => Object.assign(document.createElement('li'), { textContent: t })),
    ...(memo ? [Object.assign(document.createElement('li'), { textContent: memo, className: 'memo' })] : []));
  $('sheet').hidden = false;
};
$('sheetClose').onclick = () => ($('sheet').hidden = true);

/* ---------- threats ---------- */
// What would they (or you) do with a free move? null if nothing serious, or the engine cannot say.
async function threatNow(fen, ms = 300) {
  const passed = X.passFen(fen);
  if (!passed) return null;
  try { return X.threat(passed, await engine.analyse(passed, ms)); } catch { return null; }
}
// Quiet moves are explained by what they threaten. It arrives a moment after the rest.
async function addThreat(info, fen, spoil) {
  const mine = gen, title = $('title').textContent, t = await threatNow(fen, 400);
  if (!t || mine !== gen || $('title').textContent !== title) return;
  X.withThreat(info, t, spoil);
  showWhy(setText(info.sentences));
  if (spoil) { arrows = [...arrows, [t.from, t.to]].slice(0, 5); drawArrows(); }
}

/* ---------- replay: the coach plays a line and talks it through ---------- */
let replay = null, replayTurn = 0;
function stopReplay() {
  if (!replay) return;
  [$('turn').textContent, $('meta').textContent] = replay.head;
  replay = null; replayTurn++;
  delete document.querySelector('#game footer').dataset.replay;
  $('eval').hidden = true;
  $('readBtn').removeAttribute('aria-pressed');
  note(''); speech.stop();
}
function startReplay() {
  if (!puzzle) return;
  settle(); gen++; autoHeld = true;
  const wrong = state === 'review', u = puzzle.undo;
  const beats = wrong
    ? X.replay({ fen: u.fen, ucis: u.line, me: puzzle.solver, before: u.fenBefore, uci: u.uci, sentences: u.sentences, cp: u.cp })
    : X.replay({ fen: puzzle.startFen, ucis: line, me: puzzle.solver, themes: puzzle.themes });
  if (!beats.length) return;
  stopFinisher($('boardwrap'));             // the replay shows every piece again, the finished-off king too
  replay = { beats, at: 0, playing: true, voice: store.replayVoice ?? store.speak, punish: wrong && u.punishable, head: [$('turn').textContent, $('meta').textContent] };
  document.querySelector('#game footer').dataset.replay = '';
  $('quip').hidden = true; $('after').hidden = true; $('whyBtn').hidden = true; $('sheet').hidden = true;
  clearDrawings(); selected = null; badge = null; hintLevel = 0;
  $('eval').hidden = false;
  showBeat();
}
function replayButtons() {
  const r = replay, end = r.at === r.beats.length - 1;
  $('rBack').disabled = !r.at;
  $('rPlay').textContent = r.playing ? tr('Pause') : end ? tr('Replay') : tr('Resume');
  $('rNext').textContent = end && r.punish ? tr('Punish it') : tr('Next');
  $('rNext').disabled = end && !r.punish;
  $('readBtn').setAttribute('aria-pressed', r.voice);
}
async function showBeat() {
  const r = replay, mine = ++replayTurn, b = r.beats[r.at], moved = b.fen !== game.fen();
  game = new Chess(b.fen);
  lastMove = b.move || null;
  arrows = []; render();
  board.arrows(facing() === 'b', [...b.arrows.map(([from, to, kind]) => [[from, to], kind]), ...b.rings.map(sq => [[sq], 'bad'])]);
  if (moved && r.at && lastMove) sfx.move(lastMove);
  $('say').textContent = b.say;
  $('turn').textContent = tr('Step {n} of {total}', { n: r.at + 1, total: r.beats.length });
  $('meta').textContent = '';
  note('');
  $('evalFill').style.width = `${b.bar}%`; $('evalWords').textContent = b.words;
  const last = r.at === r.beats.length - 1;
  if (last && !r.thenNext) r.playing = false;
  replayButtons();
  speech.stop();
  if (r.voice) read(b.say);
  if (!r.playing) return;
  // never move on while the sentence is still being read, or faster than it can be read
  await wait(r.voice ? 900 : 1200 + 55 * b.say.length);
  if (r.voice) {
    for (let i = 0; i < 60 && mine === replayTurn && speech.speaking(); i++) await wait(250);
    await wait(400);
  }
  if (mine !== replayTurn || screen !== 'game') return;
  if (!last) { r.at++; return showBeat(); }
  // with both auto settings on, the explanation finishes and then the next puzzle comes
  r.playing = false; replayButtons();
  await wait(1500);
  if (mine === replayTurn && screen === 'game' && !document.querySelector('dialog[open]')) onward();
}
function replayGo(step) {
  replay.thenNext = false;
  replay.at = Math.max(0, Math.min(replay.beats.length - 1, replay.at + step));
  replay.playing = false; showBeat();
}
function replayPlay() {
  const r = replay;
  r.thenNext = false;
  if (r.playing) { r.playing = false; replayTurn++; speech.stop(); return replayButtons(); }
  if (r.at === r.beats.length - 1) r.at = 0;
  r.playing = true; showBeat();
}

function setButtons() {
  document.querySelector('#game footer').dataset.state = state;
  const spent = oneShot() && puzzle?.failed, punishing = puzzle?.punishing;
  $('hint').disabled = state !== 'solve' || punishing || run?.hints === false || !!puzzle?.oneShot;
  $('reset').disabled = state === 'loading' || oneShot() || run?.kind === 'spot';
  $('main').disabled = state === 'loading' || (run?.kind === 'spot' && state === 'busy');
  const onwardText = run?.over() ? tr('See result') : session === 'mistakes' ? tr('Next mistake') : tr('Next puzzle');
  const judging = state === 'busy' && puzzle?.judging;
  if (judging && oneShot()) $('main').disabled = true;      // there is no second try, and nothing to skip yet
  $('main').textContent = judging && !oneShot() ? tr('Try again') : punishing ? tr('Back to puzzle') : state === 'review' ? (spent ? onwardText : tr('Try again')) : state === 'done' ? onwardText
    : run?.kind === 'spot' ? tr('Show me') : oneShot() ? (run?.kind === 'placement' ? tr('I do not know') : tr('Give up')) : run?.kind === 'daily' ? tr('Leave') : tr('Skip puzzle');
}
function stats() {
  P.rollDay(store);
  $('streak').textContent = store.streak;
  const n = Math.min(store.today, store.goal);
  $('goalFill').style.width = (n / store.goal * 100) + '%';
  $('goal').classList.toggle('full', store.today >= store.goal);
  $('goalText').textContent = store.today >= store.goal ? tr('Goal done ({n})', { n: store.today }) : tr('{n} of {total}', { n, total: store.goal });
  $('goal').setAttribute('aria-label', tr('Daily goal: {text}', { text: $('goalText').textContent }));
  $('goal').classList.toggle('run', !!run);
  let block = !run && session === 'puzzles' && B.active(store, P.dayOf());
  if (block?.card === 'plain') block = null;
  if (block) $('goalText').textContent = `${B.CARDS[block.card].name} ${Math.min(block.at + 1, block.length)}/${block.length}`
    + (block.card === 'hearts' ? ` ${'♥'.repeat(Math.max(0, block.lives))}` : block.card === 'combo' ? ` ${'●'.repeat(block.row % 3)}${'○'.repeat(3 - block.row % 3)}` : '');
  if (run) {
    $('goalFill').style.width = '0';
    $('goalText').textContent = run.hud();
    $('goal').setAttribute('aria-label', run.hud());
  }
}

/* ---------- screens ---------- */
const HUBS = ['home', 'practice', 'path', 'style', 'you'];
let today = P.dayOf();
function newDay() {
  if (document.hidden || today === P.dayOf()) return;
  today = P.dayOf();
  if (HUBS.includes(screen)) { draw(screen); save(); }     // the puzzle screen catches up when left
}
document.addEventListener('visibilitychange', newDay);
setInterval(newDay, 60000);
const draw = name => {
  if (name === 'style') Style.show(); else V[name]();
  if (name === 'you') settings.resetBackup();
  $('nav').querySelector('[data-go=style]').classList.toggle('has-new', Style.unseen(store).length > 0);
};
let toastTimer = 0;
// The banner always leaves the way it came in.
function hideToast() {
  const t = $('toast');
  if (t.hidden || t.classList.contains('out')) return;
  clearTimeout(toastTimer);
  t.classList.add('out');
  toastTimer = setTimeout(() => { t.hidden = true; t.classList.remove('out'); }, 260);
}
function show(name) {
  settle();
  screen = name;
  for (const id of [...HUBS, 'game']) $(id).hidden = id !== name;
  $('nav').hidden = name === 'game';
  for (const b of $('nav').children) b.toggleAttribute('aria-current', b.dataset.go === name);
  if (name !== 'game') {
    stopReplay(); gen++; speech.stop(); $('sheet').hidden = true; $('promo').hidden = true; hideToast();
    if (puzzle) setState(state === 'done' ? 'done' : 'busy');
    stopFinisher($('boardwrap'));
    Swap.cancel(); onBoard = false;
    if (name !== 'home') V.newGreeting();
    if (name !== 'style') Style.leave();
    draw(name);
  }
}
function go(name) { history.pushState({ name }, ''); show(name); }
addEventListener('popstate', e => show(HUBS.includes(e.state?.name) ? e.state.name : 'home'));
document.querySelectorAll('.back').forEach(b => (b.onclick = () => history.back()));
// Tabs replace each other, so the phone's back button always returns home.
$('nav').onclick = e => {
  const name = e.target.closest('button')?.dataset.go;
  if (!name || name === screen) return;
  if (name === 'home') return history.back();
  if (screen === 'home') return go(name);
  history.replaceState({ name }, ''); show(name);
};
/* ---------- puzzles ---------- */
// Each pool laid out by rating once, so a rating window is just a slice of it.
const byRating = new WeakMap();
function byRatingOf(pool) {
  let r = byRating.get(pool);
  if (!r) {
    const buckets = [], start = [];
    for (const p of pool) (buckets[p[3]] ||= []).push(p);
    const list = [];
    for (let i = 0; i < buckets.length; i++) { start[i] = list.length; if (buckets[i]) for (const p of buckets[i]) list.push(p); }
    byRating.set(pool, r = { list, at: n => (n <= 0 ? 0 : n < start.length ? start[n] : list.length) });
  }
  return r;
}
function pick(mode = store.mode, offset = 0) {
  const pool = mode === 'shuffle' ? (all ||= Object.values(pack).flat()) : pack[mode];
  const rating = store.rating + offset;
  const { list, at } = byRatingOf(pool);
  const short = gentle() && store.rating <= 650;   // one move at first
  const open = p => !seen.has(p[0]) && !store.mistakes[p[0]] && (!short || p[2].split(' ').length === 2);
  for (const width of [100, 250, 600, 4000]) {
    const from = at(Math.ceil(rating - width)), size = at(Math.floor(rating + width) + 1) - from;
    let found = 0;
    for (let i = 0; i < size && found < 5; i++) if (open(list[from + i])) found++;
    if (found < 5) continue;
    // random tries are almost always enough; either way every open puzzle is equally likely
    for (let i = 0; i < 40; i++) {
      const p = list[from + Math.floor(Math.random() * size)];
      if (open(p)) return p;
    }
    const near = list.slice(from, from + size).filter(open);
    return near[Math.floor(Math.random() * near.length)];
  }
  seen.clear();
  return pool[Math.floor(Math.random() * pool.length)];
}
const fresh = (raw, review, returning) => ({ raw, review, returning, session, failed: false, hinted: false, solvedOnce: false, think: 0 });

/* ---------- blocks ---------- */
const blocksOn = () => !store.plain && !(store.block?.day === P.dayOf() && store.block.off);
// one puzzle of the block is settled, cleanly or not
function tallyBlock(clean) {
  if (!puzzle?.block || puzzle.tallied || B.active(store, P.dayOf())?.id !== puzzle.block) return null;
  puzzle.tallied = true;
  const paid = B.tally(store, P.dayOf(), clean);
  save(); stats();
  return paid;
}
// Said once each, the first time the thing itself turns up.
function tellShards() {
  const got = Shards.todays(store, P.dayOf()), set = Shards.COLLECTIONS.find(c => c.id === got.at(-1)) || Shards.COLLECTIONS[0];
  store.shardNews = false; store.toldShards = true; save();
  V.detail(Shards.gem(set.color, 'shardhero'), tr('You won a {name} shard', { name: set.name }),
    tr('A shard drops at each quarter of your daily goal, up to four a day. The kind of puzzle you solve decides which one.'),
    `<p class="small">${tr('Every three shards of a set open a prize. To check your progress, tap the goal number on Home.')}</p>`,
    [tr('Got it'), next], [tr('See collections'), () => openStyle('shards')]);
}
function tellCards() {
  store.toldCards = true; save();
  V.detail(A.icon('star'), tr('Challenges'), tr('Before each block of puzzles you are offered a challenge.'),
    `<p class="small">${tr('Take it to play by its rule and earn extra XP. Say no and it is just puzzles, without the extra.')}</p>`, [tr('Got it'), next]);
  $('detailOther').hidden = true;
}
// What the last block gave, today so far, and the next challenge.
function offerCards() {
  const day = P.dayOf(), b = B.today(store, day), offer = B.deal(store, day, Object.keys(P.THEMES), Math.random, gentle()), last = b.last, blocks = B.total(store.goal);
  save();
  const result = last ? tr('{card}: {n} of {total} clean', { card: B.CARDS[last.card].name, n: last.clean, total: last.length })
    + (last.xp ? ` · +${last.xp} XP` : '') + (last.beaten ? ` · ${tr('Boss beaten')}` : '') : '';
  const card = B.CARDS[offer.card], free = store.today >= store.goal, xp = B.bonus(offer.card, store.goal);
  const prize = free ? tr('No extra XP past your daily goal.')
    : { combo: tr('+{n} XP for every 3 in a row', { n: xp }), hearts: tr('+{n} XP for each heart you keep', { n: xp }),
      oneshot: tr('+{n} XP for each clean solve', { n: xp }), revenge: tr('+{n} XP for each clean solve', { n: xp }) }[offer.card]
    || tr('+{n} XP if most are clean', { n: xp });
  const html = `<div class="bcard${offer.boss ? ' boss' : ''}">${A.icon(card.icon)}<strong>${card.name}</strong>
    <small>${offer.theme ? `${P.THEMES[offer.theme]}. ` : ''}${card.text}</small><em>${prize}${offer.boss && !free ? ` ${tr('Boss: +{n} XP more if you beat it.', { n: B.bossBonus(store.goal) })}` : ''}</em></div>
    ${free ? `<p class="small">${tr('Say no and you will not be asked again today.')}</p>` : ''}`;
  let taken = false;
  const take = accept => {
    if (taken || !b.offer) return;
    taken = true;
    if (!accept && free) { b.off = true; b.offer = null; } else B.start(store, day, accept);
    save();
    if ($('detail').open) $('detail').close();
    if (screen === 'game') next(); else stats();
  };
  V.detail(A.icon(offer.boss ? 'crown' : 'star'), offer.boss ? tr('Boss challenge') : free ? tr('One more challenge?') : tr('Block {n} of {total}', { n: Math.min(b.done + 1, blocks), total: blocks }),
    result, html, [tr('Accept'), () => take(true)], [tr('No thanks')]);
  // a close from the sheet this one replaced can arrive late, so wait for the one that leaves it shut
  const shut = () => { if ($('detail').open) return; $('detail').removeEventListener('close', shut); take(false); };
  $('detail').addEventListener('close', shut);
}
// The next puzzle of the block, by its card's rules.
function blockPuzzle(now) {
  const card = B.CARDS[now.card], lastId = puzzle?.id;
  let raw, review = false;
  if (now.card === 'revenge') {
    const m = Object.values(store.mistakes).filter(m => !now.used.includes(m.raw[0])).sort((a, b) => a.due.localeCompare(b.due))[0];
    if (m) { raw = m.raw; review = true; }
  }
  raw ||= pick(now.theme || store.mode, B.offset(now));
  now.used.push(raw[0]);
  if (!review) seen.add(raw[0]);
  save();
  return Object.assign(fresh(raw, review, false), { block: now.id, oneShot: !!card.oneShot, calm: now.card === 'calm', revenge: review, lastId });
}

function next() {
  if (run) return run.over() ? finishRun() : start(fresh(run.next(), false, false));
  if (store.shardNews) return tellShards();
  if (session === 'puzzles') {
    if (puzzle?.block && !puzzle.tallied) tallyBlock(false);       // skipped
    const day = P.dayOf(), now = B.active(store, day);
    if (now?.card === 'spot') return startRun(Object.assign(M.spot(store, pack), { block: now.id, count: now.at }));
    if (now) return start(blockPuzzle(now));
    if (blocksOn()) { stats(); return store.toldCards ? offerCards() : tellCards(); }
  }
  const lastId = puzzle?.id, waiting = P.due(store).filter(m => m.raw[0] !== lastId);
  let p;
  if (session === 'mistakes') {
    const saved = Object.values(store.mistakes).filter(m => m.raw[0] !== lastId).sort((a, b) => a.due.localeCompare(b.due));
    const m = waiting[0] || saved[0] || Object.values(store.mistakes)[0];
    if (!m) return history.back();
    p = fresh(m.raw, true, false);
  } else if (waiting.length && sinceReturn >= 1) {   // returning mistakes alternate with new puzzles
    sinceReturn = 0;
    p = fresh(waiting[0].raw, true, true);
  } else {
    sinceReturn++;
    const raw = pick();
    seen.add(raw[0]); save();
    p = fresh(raw, false, false);
  }
  start(p);
}
async function start(p) {
  if (run?.kind === 'spot') return startSpot(p);
  settle();
  if (since !== null) since = null;
  const mine = ++gen, again = p === puzzle;
  const [id, fen, moves, rating, themes] = p.raw;
  const [setup, ...solution] = moves.split(' ');
  game = new Chess(fen);
  puzzle = Object.assign(p, { judging: null, punishing: false, punished: false, id, rating, themes: themes.split(' '), solution, solver: game.turn() === 'w' ? 'b' : 'w' });
  line = solution.slice();
  step = 0; selected = null; lastMove = null; hintLevel = 0; arrows = []; badge = null; clearDrawings();
  Swap.cancel();
  board.reset(); autoHeld = false; gone = null;
  stopFinisher($('boardwrap'));
  $('fx').replaceChildren();               // a trophy notice stays for its own few seconds
  $('promo').hidden = true;
  const side = tr(puzzle.solver === 'w' ? 'White' : 'Black');
  puzzle.mate = puzzle.themes.includes('mate') ? solverMoves() : 0;
  const task = puzzle.mate ? tr('Find mate in {n}', { n: puzzle.mate }) : tr('Find the best move');
  $('turn').textContent = tr('{side} to move', { side });
  $('meta').textContent = gentle() ? '' : tr('Rated {n}', { n: rating });
  const intro = puzzle.returning ? tr('You missed this one before. Second chance!') + ' ' : puzzle.review ? tr('From your mistakes.') + ' ' : '';
  say(task, intro + tr('Watch their last move.'), { event: puzzle.returning || puzzle.review ? 'returning' : 'start', chance: .4 });
  setState('busy'); stats();
  const swap = onBoard && !again && !still.matches ? store.swap : 'none';
  onBoard = true;
  if (swap === 'none') { render(); Swap.prepare($('boardwrap'), $('board'), store.swap); }
  else await Swap.play($('boardwrap'), $('board'), swap, render, voicer(store));
  if (mine !== gen) return;
  await wait(swap === 'none' ? 300 : 150);   // a breath between the last landing and the move
  if (mine !== gen) return;
  lastMove = game.move(X.toMove(setup));
  puzzle.startFen = game.fen();
  sfx.move(lastMove);
  say(task, intro + tr('They played {move}. You play {side}.', { move: san(lastMove.san), side }), { event: 'keep' });
  const remembered = puzzle.review && store.chatter && M.againMemory(store, store.mistakes[puzzle.id]?.on);
  if (remembered) { $('quip').textContent = remembered; $('quip').hidden = false; }
  if (run?.kind === 'lesson') after(M.LESSONS[run.topic][1]);
  if (run?.kind === 'rival' && !run.count) { $('quip').textContent = run.foe.intro; $('quip').hidden = false; }
  setState('solve'); render();
  showSide(puzzle.solver);
}
// A short glow around your own pieces, in the color of the finish they wear.
const GLOW = { gold: '#ffc93c', crystal: '#5cc8ff', neon: { w: '#00e5ff', b: '#ff4fd8' }, ember: '#ff7a2f' };
function showSide(color) {
  const set = Shards.COLLECTIONS.find(c => Shards.keyOf(c.id) === store.finish), metal = GLOW[store.finish];
  const glow = set?.color || metal?.[color] || metal || '#ffb300';
  for (const old of $('board').querySelectorAll('.sideglow')) old.remove();
  for (const img of $('board').querySelectorAll(`.sq img[data-p^="${color}"]`)) {
    const halo = document.createElement('i');      // not an img, so nothing mistakes it for a piece
    halo.className = 'sideglow';
    halo.style.cssText = `--glow:${glow};background-image:url("${img.src}")`;
    halo.onanimationend = () => halo.remove();
    img.after(halo);
  }
}
function play(name) {
  if (!pack) return;
  settle();
  if (name === 'mistakes' && !Object.keys(store.mistakes).length)
    return V.home(tr('No mistakes saved yet. Any puzzle you miss from now on will appear here.'));
  run = null;
  session = name;
  $('topicsBtn').hidden = name !== 'puzzles';
  $('topicName').textContent = V.modeName();
  if (screen === 'home' || screen === 'game') go('game');
  else { history.replaceState({ name: 'game' }, ''); show('game'); }
  // an unfinished puzzle is picked up again instead of being thrown away
  if (puzzle && puzzle.session === name && !puzzle.solvedOnce) start(puzzle);
  else next();
}

// Only ordinary puzzles move the rating; lessons and the daily puzzle leave topic records alone too.
const ranked = () => !run && !puzzle.review;
const counted = () => (run ? !['lesson', 'daily', 'set'].includes(run.kind) : !puzzle.review);
function markFailed(kind) {
  if (puzzle.failed || puzzle.solvedOnce) return;
  puzzle.failed = true;
  if (ranked()) P.rate(store, puzzle.rating, false);
  if (counted()) {
    store.streak = 0;
    P.record(store, puzzle.themes, kind);
    M.outcome(store, puzzle.themes, false);
  }
  if (run?.oneShot) run.result(false);
  if (puzzle.oneShot) tallyBlock(false);
  if (run?.kind === 'daily') store.dailyMissed = run.day;   // leaving and coming back is not a first try
  if (run?.kind === 'set') run.lap = E.setAnswer(store, run.theme, false, thought());
  else if (!run || counted()) E.noteMonth(store, puzzle, false);
  if (['lesson', 'placement', 'set'].includes(run?.kind)) return save(), stats(), showTimer();
  P.addMistake(store, puzzle.raw);
  const today = P.entry(store);
  today.miss++; today.rating = store.rating;
  save(); stats(); showTimer();
}
// Returns a line about what the solve was worth.
let asked = false;
function keepStorage() {
  if (asked) return;
  asked = true;
  navigator.storage?.persisted?.().then(kept => kept || navigator.storage.persist()).catch(() => {});
}
function reward() {
  if (puzzle.solvedOnce) return { party() {} };
  puzzle.solvedOnce = true;
  const startXp = store.xp, startRank = P.rank(store.rating).step;
  P.countSolve(store);
  keepStorage();
  const bonus = bonusNow(), helped = puzzle.hinted && !puzzle.failed && !run?.free, clean = !puzzle.failed && !helped && !(run?.kind === 'daily' && store.dailyMissed === run.day);
  const paid = solveXP(store, { clean, bonus }, P.dayOf());
  const extra = run?.kind === 'daily' && !store.daily[run.day] ? (clean ? 60 : 30) : 0;   // the daily puzzle's own prize
  store.xp += extra;
  const xp = paid.xp + extra;
  // short labels shown under the coach, so the bubble can stay about the game
  const chips = [];
  const chip = (text, kind = '', onPath = false) => chips.push({ text, kind, onPath });
  if (xp) chip(paid.extra ? `+${xp} XP` : tr('+{n} XP goal boost', { n: xp }), 'xp');
  const shards = Shards.solved(store, puzzle.themes, P.dayOf());
  let news = null;
  if (helped) {
    // solved with a hint: no rating, the clean run is not extended, and it is asked again
    if (puzzle.review) P.postpone(store, puzzle.id);
    else P.addMistake(store, puzzle.raw);
    chip(tr('Comes back tomorrow.'), 'note');
  } else if (clean && counted()) {
    store.streak++;
    if (bonus > 1) chip(tr('Speed ×{n}', { n: bonus }));
    if (ranked()) chip(tr('Rating +{n}', { n: P.rate(store, puzzle.rating, true) }));
    P.record(store, puzzle.themes, null);
    news = M.outcome(store, puzzle.themes, true);
  } else if (puzzle.failed) { if (run?.kind !== 'lesson') chip(tr('Comes back tomorrow.'), 'note'); }
  else if (puzzle.review && (puzzle.revenge && store.mistakes[puzzle.id] || store.mistakes[puzzle.id]?.due <= P.dayOf())) {
    const result = P.passMistake(store, puzzle.id);
    if (result === 'learned') store.count.learned = (store.count.learned || 0) + 1;
    chip(result === 'learned' ? tr('Learned: it leaves your mistake list.') : tr('Next check on {date} (month/day).', { date: lang === 'pt' ? result.slice(5).split('-').reverse().join('/') : result.slice(5).replace('-', '/') }), 'note');
  }
  if (run?.kind === 'daily') store.daily[run.day] ||= { clean, seconds: Math.round(thought()) };
  if (run && !(run.oneShot && puzzle.failed)) run.result(clean);
  if (run?.kind === 'set' && !puzzle.failed) run.lap = E.setAnswer(store, run.theme, clean, thought());
  // banked at once, so leaving before the result screen loses nothing
  if (run?.kind === 'gauntlet') store.best = Math.max(store.best, run.score);
  if (run?.kind === 'rival' && run.won()) store.beaten[run.foe.key] = true;
  let memory = '';
  for (const [theme, level] of news?.crowns || []) { chip(tr('{name} crown: {theme}', { name: M.CROWNS[level], theme: P.THEMES[theme] }), 'news'); memory = M.crownMemory(store, theme); }
  if (news?.beaten) chip(tr('Nemesis beaten: {theme} +{n} XP', { theme: P.THEMES[news.beaten], n: news.xp }), 'news');
  if (paid.reached) chip(tr('Daily goal reached, {n} XP bonus included', { n: GOAL_XP }), 'big');
  store.bestStreak = Math.max(store.bestStreak, store.streak);
  const block = tallyBlock(clean);
  if (block?.bar) chip(tr('Combo! +{n} XP', { n: block.xp }), 'big');
  if (bonus === 1.5) store.count.fast = (store.count.fast || 0) + 1;
  for (const q of R.advance(store, P.dayOf(), { clean, bonus, themes: puzzle.themes, hinted: puzzle.hinted, review: puzzle.review, row: clean ? store.streak : 0 }))
    chip(tr('Quest done +{n} XP', { n: q.xp }), 'news');
  if (run?.kind !== 'lesson') {
    const spotlight = E.event(store).theme;
    if (clean && E.eventSolve(store, puzzle.themes)) chip(tr('{theme} week badge +{n} XP', { theme: P.THEMES[spotlight], n: E.EVENT_XP }), 'news');
  }
  if (E.payWeek(store)) chip(tr('Weekly goal +{n} XP', { n: E.WEEK_XP }), 'news');
  if (counted()) E.noteMonth(store, puzzle, clean);
  E.feats(store, { themes: puzzle.themes, fen: puzzle.startFen, line: puzzle.solution, clean: clean && (!run || counted()), review: puzzle.review, seconds: thought(), rating: puzzle.rating });
  const unlocked = R.crossed(startXp, store.xp).filter(u => !store.picked.includes(`${u.type}:${u.key}`)), won = R.award(store, P.dayOf());
  if (won.length) E.remember(store, won, puzzle.startFen, new Chess(puzzle.startFen).move(X.toMove(puzzle.solution[0])).san);
  if (E.CHOICE_STOPS.some(stop => startXp < stop && store.xp >= stop)) chip(tr('A reward to pick on the Path'), 'news', true);
  for (const u of unlocked) chip(tr('Unlocked: {name}', { name: u.name }), 'big');
  for (const foe of M.RIVALS) if (!store.beaten[foe.key] && startXp < foe.xp && store.xp >= foe.xp) chip(tr('{name} challenges you', { name: foe.name[0].toUpperCase() + foe.name.slice(1) }), 'news', true);
  for (const a of won) chip(tr('Trophy: {name}', { name: a.name }), 'big');
  const rank = P.rank(store.rating);
  if (rank.step > startRank) chip(tr('New rank: {name}', { name: rank.name }), 'big');
  if (store.solved === V.SHOW.quests) chip(tr('New on Home: Quests and the Daily puzzle'), 'big');
  const today = P.entry(store);
  if (clean) today.clean++;
  today.xp += store.xp - startXp; today.rating = store.rating;
  save(); stats();
  const gained = store.xp - startXp, goal = paid.reached;
  if (goal && !run) puzzle.recap = true;
  const note = chips.find(c => c.kind === 'note')?.text || '', also = chips.filter(c => c.kind === 'news').map(c => c.text);
  const toPath = chips.some(c => c.kind === 'news' && c.onPath);
  return { note, memory, won, unlocked, goal, party: () => { const shown = celebrate(gained, unlocked, won, also, toPath); flyShards(shards); return shown; } };
}

/* ---------- moving ---------- */
function punish() {
  settle(); stopReplay(); gen++;
  game = new Chess(puzzle.undo.fen);
  puzzle.punishing = puzzle.punished = true;
  puzzle.punishMisses = 0;
  selected = null; arrows = []; badge = null; clearDrawings();
  say(tr('Punish it'), tr('You are {side} now. Show why that move was bad.', { side: tr(game.turn() === 'w' ? 'White' : 'Black') }));
  setState('solve'); render();
  showSide(game.turn());
}
function answerPunish(mv) {
  const want = new Chess(puzzle.undo.fen).move(X.toMove(puzzle.undo.line[0]));
  const played = game.move(mv);
  const worth = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const same = X.uciOf(played) === puzzle.undo.line[0] || game.in_checkmate() ||
    (want.captured && played.captured && played.to === want.to && worth[played.captured] >= worth[want.captured]);
  selected = null; clearDrawings();
  if (!same) {
    game.undo(); sfx.bad();
    // after two misses the reply is shown, so nobody gets stuck here
    if (++puzzle.punishMisses < 2) say(tr('Not that one'), tr('Look again at what your move left open. There is a stronger reply.'), { mood: 'bad' });
    else {
      say(tr('Not that one'), tr('The strongest reply is {move}. Play it to see it land.', { move: san(want.san) }), { mood: 'bad' });
      arrows = [[want.from, want.to]]; arrowKind = '';
    }
    return render();
  }
  lastMove = played; arrows = []; sfx.move(played); sfx.good();
  puzzle.punishing = false;
  say(tr('{move}: that is the punishment', { move: san(played.san) }), [tr('That is what your move allowed.'), ...[].concat(puzzle.undo.sentences)], { mood: 'good' });
  setState('review'); render();
}
async function attempt(mv) {
  if (puzzle.punishing) return answerPunish(mv);
  const mine = gen, fenBefore = game.fen(), previous = lastMove;
  setState('busy');
  const played = game.move(mv);
  const uci = X.uciOf(played);
  selected = null; lastMove = played; arrows = []; badge = null; clearDrawings();
  render(); sfx.move(played);
  afterPaint(() => judgeMove({ mine, fenBefore, previous, played, uci }));
}
async function judgeMove({ mine, fenBefore, previous, played, uci }) {
  if (run?.kind === 'spot') return answerSpot(uci);
  if (uci === line[step] || game.in_checkmate()) {
    const rest = game.in_checkmate() ? [uci] : line.slice(step);
    return correct(fenBefore, rest, mine);
  }

  // the button offers Try again at once, not Skip until the engine has answered
  const job = puzzle.judging = { mine, fenBefore, previous, wantsRetry: false };
  setButtons();
  say(tr('Let me look…'), tr('Checking what your opponent can do now.'), { mood: 'think' });
  const mateIn = puzzle.mate ? Math.ceil((line.length - step) / 2) : 0;
  let verdict;
  try {
    const best = new Chess(fenBefore);
    best.move(X.toMove(line[step]));
    const reply = game.game_over() ? { cp: 0, pv: [] } : await engine.analyse(game.fen(), 700);
    const top = best.game_over() ? null : await engine.analyse(best.fen(), 700);
    if (mine !== gen) return;
    verdict = X.explainWrong({ fen: fenBefore, uci, reply, best: top, mateIn, solution: line.slice(step), themes: puzzle.themes });
    if (verdict.kind === 'miss' || verdict.kind === 'blunder') {
      const ignored = await threatNow(fenBefore, 250);
      const wanted = mateIn ? null : await threatNow(best.fen(), 250);
      const made = wanted ? await threatNow(game.fen(), 200) : null;
      if (mine !== gen) return;
      X.sharpen(verdict, { ignored, wanted, made });
    }
  } catch (e) {
    console.error(e);
    if (mine !== gen) return;
    verdict = { kind: 'miss', mistake: 'slow', san: played.san, sentences: [tr('The engine could not start, so I cannot explain this one. Close the app and open it again.')], line: [], arrows: [] };
  }

  if (verdict.kind === 'also-mate') {      // a different mate of the same length counts
    puzzle.judging = null;
    line = [...line.slice(0, step), uci, ...verdict.line];
    return correct(fenBefore, line.slice(step), mine);
  }
  const penalty = verdict.kind !== 'good';
  if (penalty) { markFailed(verdict.mistake); sfx.bad(); }
  const label = X.judgeWrong(verdict);
  badge = { sq: played.to, key: label };
  puzzle.undo = { fenBefore, previous, uci, cp: verdict.cp, line: verdict.line, fen: game.fen(), arrows: verdict.arrows };
  arrows = verdict.arrows; arrowKind = 'bad';
  // when the explanation is about to play by itself, nothing else speaks first
  const explaining = penalty && !!verdict.line.length && explainsWrong() && !job.wantsRetry;
  say(`${san(verdict.san)}: ${X.BADGES[label][1].toLowerCase()}`, X.keyFirst(verdict), { mood: penalty ? 'bad' : 'idle', voice: !explaining, label, event: explaining ? null : penalty ? 'mistake' : 'ok' });
  offerReplay(!!verdict.line.length, tr('Show me'));
  $('answerBtn').hidden = !penalty || oneShot();
  puzzle.undo.sentences = verdict.sentences;
  // only when there is one clear punishment to find
  puzzle.undo.punishable = !!(penalty && verdict.line.length && (verdict.mistake === 'material' || verdict.mistake === 'mated'));
  puzzle.judging = null;
  setState('review'); render();
  if (job.wantsRetry) return retry();
  if (!explaining) return;
  await wait(1200);                       // see your own move and its mark first
  if (mine === gen && state === 'review' && screen === 'game') startReplay();
}

let autoHeld = false;                    // set when the player is still reading
async function correct(fenBefore, rest, mine) {
  const solved = step + 1 >= line.length || game.in_checkmate();
  const info = X.explainCorrect(fenBefore, rest, { spoil: solved, themes: puzzle.themes });
  const label = X.judge(fenBefore, rest);
  arrows = info.arrows.slice(0, 5); arrowKind = 'good';
  badge = { sq: lastMove.to, key: label };
  if (!puzzle.solvedOnce && !puzzle.failed && !puzzle.hinted && (label === 'brilliant' || label === 'great'))
    store.count[label] = (store.count[label] || 0) + 1;
  step++;
  const more = !solved;
  const mated = solved && game.in_checkmate(), bonus = bonusNow();
  let worth = null, event = label === 'great' || label === 'brilliant' ? 'great' : 'good';
  const quiet = !game.in_check() && !lastMove.captured && !game.game_over(), played = game.fen();
  combo(store.streak);
  if (solved) {
    if (mated && !puzzle.solvedOnce) store.count.mate = (store.count.mate || 0) + 1;
    setState('done'); worth = reward();
    event = worth.won?.length ? 'trophy' : worth.unlocked?.length ? 'unlock' : worth.goal ? 'goal' : mated ? 'mate'
      : puzzle.failed || puzzle.hinted ? 'scrappy' : bonus === 1.5 ? 'fast' : event === 'great' ? 'great' : 'win';
    if (!mated) sfx.win();
  } else sfx.good();
  const explaining = solved && explainsSolved() && run?.kind !== 'placement';
  say(solved ? tr('{move}: solved', { move: san(info.san) }) : `${san(info.san)}: ${X.BADGES[label][1].toLowerCase()}`, info.sentences,
    { mood: 'good', voice: !explaining, label, event: explaining ? null : event, chance: solved || event === 'great' ? 1 : .4 });
  if (worth?.note) { memo = worth.note; $('whyBtn').hidden = false; }
  if (worth?.memory && store.chatter && !explaining) { $('quip').textContent = worth.memory; $('quip').hidden = false; }
  if (solved && !explaining) {
    const kind = worth.goal ? 'goal' : mated ? 'mate' : !puzzle.failed && store.streak && store.streak % 5 === 0 ? 'streak' : label === 'great' || label === 'brilliant' ? 'great' : '';
    if (kind) cheer(kind, store.streak);
  }
  // the daily goal and every fifth in a row get a flourish of their own
  if (solved && (worth.goal || (!puzzle.failed && store.streak && store.streak % 5 === 0))) buzz('reward');
  if (solved) offerReplay(true, tr('Replay'));
  if (quiet && !explaining) addThreat(info, played, solved);
  setButtons(); render();
  const party = mated ? endGame().then(() => screen === 'game' && worth.party()) : Promise.resolve(worth?.party());
  if (more) {
    await wait(1100);
    if (mine !== gen) return;
    lastMove = game.move(X.toMove(line[step++]));
    arrows = []; badge = null; hintLevel = 0; clearDrawings();
    sfx.move(lastMove);
    after(tr('They answered {move}. Your move.', { move: san(lastMove.san) }));
    setState('solve'); render();
  } else if (explaining) {
    // after the finisher, the rewards and the voice
    await Promise.all([party, wait(1500)]);
    await voiceDone();
    if (mine !== gen || autoHeld || screen !== 'game' || document.querySelector('dialog[open]')) return;
    startReplay();
    if (replay) replay.thenNext = store.autoNext;
  } else if (store.autoNext) {
    // time to read, and never before the finisher, the rewards and the voice are done
    await Promise.all([party, wait(3000)]);
    await voiceDone();
    if (mine === gen && !autoHeld && screen === 'game' && !document.querySelector('dialog[open]')) onward();
  }
}
async function voiceDone() {
  if (!speech.speaking()) return;
  for (let i = 0; i < 100 && speech.speaking(); i++) await wait(300);   // some phones never say they finished
  await wait(400);
}
// On to the next puzzle, stopping once to sum up the day when the goal has just been reached.
function onward() {
  if (run?.over()) return finishRun();
  if (!puzzle.recap) return next();
  puzzle.recap = false;
  const t = P.entry(store), back = Object.values(store.mistakes).filter(m => m.due === P.addDays(P.dayOf(), 1)).length;
  const rows = [[tr('Solved today'), store.today], [tr('First try, no help'), t.clean], [tr('XP today'), t.xp], [tr('Rating'), store.rating],
    [tr('Day streak'), store.dayStreak], [tr('Coming back tomorrow'), back]];
  V.detail(A.icon('flame'), tr('Daily goal reached'), tr('That is today done.'),
    `<dl class="recap">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`, [tr('Keep playing'), next]);
}

// The checkmate finisher: the losing king, on the square where it stands.
function endGame() {
  buzz('mate');
  const kind = store.finisher;
  const sq = game.board().flatMap((row, r) => row.map((p, c) => p && p.type === 'k' && p.color === game.turn() ? 'abcdefgh'[c] + (8 - r) : null)).find(Boolean);
  const cell = $('board').querySelector(`[data-sq="${sq}"]`);
  if (kind === 'none' || !cell) { sound(store, 'mate'); return Promise.resolve(); }
  finisherSound(store, kind);
  if (!store.respawn) gone = sq;
  return finisher($('boardwrap'), kind, { x: cell.offsetLeft, y: cell.offsetTop, size: cell.offsetWidth }, cell.querySelector('img'), { still: still.matches, respawn: store.respawn });
}

// Pressed before the verdict: the move comes straight back and counts as a miss. In a mate puzzle it might
// turn out to be another mate, so there the press is only noted and acted on when the engine answers.
function takeBack() {
  const job = puzzle.judging;
  if (puzzle.mate) { job.wantsRetry = true; return; }
  puzzle.judging = null;
  markFailed('slow');
  puzzle.undo = { fenBefore: job.fenBefore, previous: job.previous };
  retry();
}
let retriedAt = -1e9;                     // a second quick tap must not land on Skip
function retry() {
  retriedAt = performance.now();
  settle();
  const u = puzzle.undo;
  gen++;
  puzzle.punishing = puzzle.punished = false;
  game = new Chess(u.fenBefore);
  lastMove = u.previous; arrows = []; selected = null; badge = null; clearDrawings();
  say(tr('Your move'), tr('Have another go. Hint gives you a nudge.'));
  setState('solve'); render();
}
function showAnswer() {
  retry();
  markFailed('gaveUp');
  puzzle.hinted = true; hintLevel = 3;
  const m = new Chess(game.fen()).move(X.toMove(line[step]));
  arrows = [[m.from, m.to]]; arrowKind = '';
  say(tr('The move is {move}', { move: san(m.san) }), tr('Play it and I will explain why it works.'), { event: 'answer' });
  render();
}
function hint() {
  if (state !== 'solve') return;
  puzzle.hinted = true; showTimer(); buzz('hint');
  hintLevel = Math.min(3, hintLevel + 1);
  const u = line[step], piece = game.get(u.slice(0, 2)), idea = X.ideaFor(puzzle.themes);
  if (hintLevel === 1) say(tr('Think: {name}', { name: idea.name }), [idea.tip, tr('A solve with a hint earns less and no rating.')], { event: 'hint' });
  if (hintLevel === 2) say(X.words.useYour(piece.type), X.words.itIsOn(u.slice(0, 2)));
  if (hintLevel === 3) {
    markFailed('gaveUp');       // being shown the move is the same as asking for the answer
    arrows = [[u.slice(0, 2), u.slice(2, 4)]]; arrowKind = '';
    say(tr('Here it is'), X.words.moveTo(piece.type, u.slice(2, 4)));
  }
  render();
}

// The tap that opens this menu also ends on top of it, so only react to a press that started inside.
function choosePromotion(moves) {
  const box = $('promo');
  let pressed = false;
  box.innerHTML = moves.map((m, i) => `<button data-i="${i}" aria-label="${X.words.promoteTo(m.promotion)}">${board.piece(puzzle.solver, m.promotion)}</button>`).join('');
  box.hidden = false;
  box.onpointerdown = () => (pressed = true);
  box.onclick = e => {
    if (!pressed && e.detail !== 0) return;
    const b = e.target.closest('button');
    box.hidden = true;
    if (b) attempt(moves[b.dataset.i]);
    else { selected = null; render(); }
  };
}
function moveTo(sq) {
  const options = game.moves({ square: selected, verbose: true }).filter(m => m.to === sq);
  if (!options.length) return false;
  if (options.length > 1) choosePromotion(options);
  else attempt(options[0]);
  return true;
}

/* ---------- drawing on the board ---------- */
const drawing = () => drawHeld || drawToggle;
const showDraw = () => $('drawBtn').setAttribute('aria-pressed', drawing());
let pressedAt = 0;
$('drawBtn').addEventListener('pointerdown', e => {
  $('drawBtn').setPointerCapture(e.pointerId);
  drawHeld = true; drawUsed = false; pressedAt = performance.now(); showDraw();
});
for (const type of ['pointerup', 'pointercancel']) $('drawBtn').addEventListener(type, () => {
  drawHeld = false;
  // a quick tap switches draw mode on or off; holding it only lasts while held
  if (!drawUsed && performance.now() - pressedAt < 350) drawToggle = !drawToggle;
  showDraw();
});
$('drawBtn').addEventListener('click', e => { if (e.detail === 0) { drawToggle = !drawToggle; showDraw(); } });
$('drawBtn').addEventListener('contextmenu', e => e.preventDefault());
function annotate(from, to) {
  buzz('tick');
  if (from === to) marks.has(from) ? marks.delete(from) : marks.add(from);
  else {
    const i = userArrows.findIndex(a => a[0] === from && a[1] === to);
    i >= 0 ? userArrows.splice(i, 1) : userArrows.push([from, to]);
  }
  render();
}
$('clearBtn').onclick = () => { clearDrawings(); render(); };
$('board').addEventListener('contextmenu', e => e.preventDefault());

// Says how a piece moves when a beginner reaches for a square it cannot go to.
const HOW = {
  p: tr('A pawn walks forward, but captures diagonally.'), n: tr('The knight jumps in an L, even over other pieces.'),
  b: tr('The bishop moves diagonally.'), r: tr('The rook moves in straight lines.'),
  q: tr('The queen moves both ways. She is your strongest piece.'), k: tr('The king takes one step. Lose him and the game is over.'),
};
function teach(picked, held) {
  const stuck = picked && !game.moves({ square: picked }).length, missed = !picked && held;
  if (!stuck && !missed) return;
  $('quip').textContent = stuck ? tr('That piece cannot move right now.') : HOW[game.get(held).type];
  $('quip').hidden = false;
}
const introTools = { img: (color, type) => pieceImg(store.pieces, color, type, store.finish), sfx: () => sfx.move({ san: '' }), buzz };

// Tap a piece then a square, or drag from one to the other.
let downSq = null, drag = null;
const squareAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#board .sq')?.dataset.sq;
$('board').addEventListener('pointerdown', e => {
  const sq = e.target.closest('.sq')?.dataset.sq;
  if (!sq) return;
  if (replay && !drawing()) return replayPlay();
  if (drawing()) { drawFrom = { sq, id: e.pointerId }; drawUsed = true; return; }
  if (state !== 'solve' || (drag?.lifted && e.pointerId !== drag.id)) return;
  if (selected && moveTo(sq)) return;
  const p = game.get(sq), held = selected;
  selected = p && p.color === game.turn() ? sq : null;
  if (selected) buzz('select');
  else if (held) buzz('tick');   // not a square that piece can reach
  if (gentle()) teach(selected, held);
  downSq = selected;
  drag = selected ? { sq, id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', lifted: false } : null;
  render();
});
document.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (state !== 'solve' || selected !== drag.sq) { drag = null; return board.drop(); }
  if (!drag.lifted) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;   // still a tap
    board.lift(drag.sq, drag.touch);
    drag.lifted = true;
  }
  board.carry(e.clientX, e.clientY, squareAt(e));
});
document.addEventListener('pointercancel', e => {
  if (!drag || e.pointerId !== drag.id) return;
  drag = null; downSq = null;
  board.putBack();
});
document.addEventListener('pointerup', e => {
  if (drawFrom && e.pointerId === drawFrom.id) {
    const to = squareAt(e), from = drawFrom.sq;
    drawFrom = null;
    if (to) annotate(from, to);
    return;
  }
  const lifted = drag?.id === e.pointerId && drag.lifted;
  if (drag?.id === e.pointerId) drag = null;
  if (!downSq || state !== 'solve') { if (lifted) board.drop(); return; }
  const sq = squareAt(e), from = downSq;
  downSq = null;
  const options = sq && sq !== from && selected === from ? game.moves({ square: from, verbose: true }).filter(m => m.to === sq) : [];
  if (lifted && options.length === 1) board.landed(from, sq);
  if (options.length) { moveTo(sq); board.drop(); }
  else if (lifted) { board.putBack(); if (sq !== from) buzz('tick'); }
});
$('board').addEventListener('click', e => {   // keyboard
  if (e.detail !== 0 || state !== 'solve') return;
  const sq = e.target.closest('.sq')?.dataset.sq;
  if (!sq || (selected && moveTo(sq))) return;
  selected = game.get(sq)?.color === game.turn() ? sq : null;
  render();
  $('board').querySelector(`[data-sq="${sq}"]`)?.focus();
});

$('hint').onclick = hint;
$('reset').onclick = () => { settle(); start(puzzle); };
$('boardwrap').addEventListener('pointerdown', Swap.skip);
$('main').onclick = () => {
  if (!puzzle) return;
  settle();
  if (run?.kind === 'spot' && state === 'solve') return answerSpot(null);
  if (puzzle.punishing) return retry();
  if (state === 'busy' && puzzle.judging) return takeBack();
  if (state === 'review') return oneShot() && puzzle.failed ? onward() : retry();
  if (state === 'done') return onward();
  if (performance.now() - retriedAt < 800) return;
  if (oneShot()) return giveUp();
  if (run?.kind === 'daily') return history.back();
  next();
};
$('punishBtn').onclick = punish;
$('lineBtn').onclick = startReplay;
$('rBack').onclick = () => replayGo(-1);
$('rPlay').onclick = replayPlay;
$('rNext').onclick = () => (replay.at === replay.beats.length - 1 ? punish() : replayGo(1));
$('answerBtn').onclick = showAnswer;

/* ---------- runs ---------- */
function giveUp() {
  markFailed('gaveUp');
  const m = new Chess(game.fen()).move(X.toMove(line[step]));
  arrows = [[m.from, m.to]]; arrowKind = '';
  say(tr('The move was {move}', { move: san(m.san) }), run?.over() ? tr('That is the end of this one.') : tr('On to the next when you are ready.'), { event: 'answer' });
  setState('review'); render();
}
function startRun(next) {
  if (!pack) return;
  settle();
  run = next; run.before = store.best; session = next.kind; puzzle = null;
  $('topicsBtn').hidden = true;
  if (screen === 'home') go('game');
  else if (screen !== 'game') { history.replaceState({ name: 'game' }, ''); show('game'); }
  start(fresh(run.next(), false, false));
}
/* ---------- defend ---------- */
// A position from just before a real game went wrong: the other side has something ready, and a move
// has to stop it. The threat is not named until the move is made.
const score = r => (r.mate != null ? Math.sign(r.mate || -1) * 10000 : r.cp);
// Is there really something to defend here: a clear threat, a position that can still be held, and
// most other moves losing? Gives back what judging needs, or null.
async function asDefence(raw) {
  const g = new Chess(raw[1]);
  const t = await threatNow(g.fen(), 200);
  if (!t || !(t.mate === 1 || t.diff >= 3)) return null;
  const best = await engine.analyse(g.fen(), 400), cp = score(best);
  if (!best.pv[0] || cp < -150 || cp > 350) return null;
  const others = g.moves({ verbose: true }).map(X.uciOf).filter(u => u !== best.pv[0]).sort(() => Math.random() - .5).slice(0, 5);
  let fail = 0;
  for (const u of others) {
    const h = new Chess(raw[1]);
    h.move(X.toMove(u));
    if (!h.game_over() && score(await engine.analyse(h.fen(), 60)) >= 200 - cp) fail++;
  }
  return others.length && fail >= others.length * .6 ? { raw, t, best: best.pv[0], cp } : null;
}
async function findDefence(r) {
  for (let tries = 0; tries < 40 && run === r; tries++) {
    const found = await asDefence(r.next());
    if (found) return found;
  }
  return null;
}
let upcoming = null;                       // the next position is looked for while this answer is read
async function startSpot(p) {
  const mine = ++gen, mineRun = run;
  since = null;
  setState('busy'); stats();
  say(tr('Defend'), tr('Looking for a position…'), { mood: 'think' });
  let found = null;
  try {
    const ready = upcoming?.run === mineRun ? upcoming.job : null;
    upcoming = null;
    found = (ready && await ready) || await findDefence(mineRun);
  } catch (e) { console.error(e); }
  if (mine !== gen || run !== mineRun) return;
  if (!found) { say(tr('No luck'), tr('I could not find a position this time. Go back and try again.')); return; }
  game = new Chess(found.raw[1]);
  const side = game.turn(), [id, , , rating, themes] = found.raw;
  puzzle = Object.assign(p, { raw: found.raw, id, rating, themes: themes.split(' '), solver: side, punishing: false, punished: false, failed: false, solution: [], threat: found.t, defence: found });
  line = [found.best]; step = 0; selected = null; lastMove = null; hintLevel = 0; arrows = []; badge = null; gone = null; clearDrawings();
  board.reset(); stopFinisher($('boardwrap'));
  hideToast(); $('fx').replaceChildren(); $('promo').hidden = true;
  $('turn').textContent = tr('{side} to move', { side: tr(side === 'w' ? 'White' : 'Black') });
  $('meta').textContent = gentle() ? '' : tr('Rated {n}', { n: rating });
  say(tr('Defend'), tr(side === 'w' ? 'Black has a threat. Make a move that stops it.' : 'White has a threat. Make a move that stops it.'), { event: 'start', chance: .4 });
  setState('solve'); render();
}
// `played` is null when the player asks to be shown instead.
async function answerSpot(uci) {
  const { threat: t, defence: d } = puzzle, mine = gen, mineRun = run;
  const stale = () => mine !== gen || run !== mineRun;
  let ok = false, reply = null;
  setState('busy');
  if (uci && uci === d.best) ok = true;
  else if (uci) {
    say(tr('Let me look…'), tr('Checking what your opponent can do now.'), { mood: 'think' });
    if (game.in_checkmate()) ok = true;
    else if (game.game_over()) ok = d.cp < 50;
    else {
      try { reply = await engine.analyse(game.fen(), 700); } catch (e) { console.error(e); }
      if (stale()) return;
      // nearly as good as the best way out counts: there is often more than one
      ok = !!reply && (reply.mate != null ? reply.mate < 0 : -reply.cp >= d.cp - 120);
    }
  }
  run.result(ok);
  let gain = 4;
  if (ok && run.block) {           // inside a block a held position is worth a puzzle solved
    P.countSolve(store);
    gain = solveXP(store, { clean: true, bonus: 1 }, P.dayOf()).xp;
    flyShards(Shards.solved(store, puzzle.themes, P.dayOf()));
  } else if (ok) store.xp += 4;
  if (run.block) B.tally(store, P.dayOf(), ok);
  if (ok) { sfx.good(); store.count.spot = (store.count.spot || 0) + 1; R.award(store, P.dayOf()); } else if (uci) sfx.bad();
  save();
  if (ok) {
    arrows = [];
    say(tr('Held'), [X.threatWords(t), tr('Your move stops it.')], { mood: 'good' });
    celebrate(gain, [], []);
  } else if (uci) {
    say(tr('They get through'), reply?.pv[0] ? tr('Watch their answer.') : X.threatWords(t), { mood: 'bad' });
  } else {
    const m = new Chess(game.fen()).move(X.toMove(d.best));
    arrows = [[m.from, m.to]]; arrowKind = 'good';
    say(tr('The move was {move}', { move: san(m.san) }), X.threatWords(t), { event: 'answer' });
  }
  setState('done'); render(); stats();
  if (!run.over()) upcoming = { run: mineRun, job: findDefence(mineRun).catch(() => null) };
  if (ok || !uci || !reply?.pv[0]) return;
  await wait(900);                 // see your own move first, then what it allows
  if (stale()) return;
  const back = game.move(X.toMove(reply.pv[0]));
  if (!back) return;
  lastMove = back; arrows = [[back.from, back.to]]; arrowKind = 'bad'; sfx.move(back);
  after(tr('They play {move}.', { move: san(back.san) }));
  render();
}

const startMode = {
  spot: () => startRun(M.spot(store, pack)),
  set: theme => {
    // A set whose puzzles have all left the pack is rebuilt.
    const known = new Set((pack[theme] || []).map(p => p[0]));
    if (store.sets[theme] && !store.sets[theme].ids.some(id => known.has(id))) delete store.sets[theme];
    store.sets[theme] ||= E.newSet(pack, theme, store.rating);
    save();
    startRun(M.setRun(pack, store.sets[theme]));
  },
  placement: () => startRun(M.placement(store, pack)),
  lesson: topic => startRun(M.lesson(store, pack, topic)),
  daily: () => startRun(M.daily(store, pack, P.dayOf())),
  gauntlet: () => startRun(M.gauntlet(store, pack)),
  rival: key => startRun(M.rival(store, pack, key)),
};
const leave = () => { if (screen === 'game') history.back(); else draw(screen); };
function finishRun() {
  const r = run;
  run = null; session = 'puzzles'; $('topicsBtn').hidden = false; buzz('done'); $('topicName').textContent = V.modeName();
  stats(); setButtons();
  if (r.block) { puzzle = null; return next(); }
  if (r.kind === 'placement') {
    store.welcomed = true; save();
    V.detail(A.mascot('good'), tr('You are set'), tr('Your starting rating is {rating}. {n} of {total} solved. It will keep adjusting as you play.', { rating: store.rating, n: r.clean, total: r.count }), '', [tr('Continue'), () => onboard(next)]);
  } else if (r.kind === 'lesson') {
    const first = store.lessons[r.topic] !== true;
    store.lessons[r.topic] = true;
    if (first) store.xp += 60;
    R.award(store, P.dayOf()); save();
    V.detail(topicArt(r.topic), tr('{name}: done', { name: M.LESSONS[r.topic][0] }), (first ? '+60 XP. ' : '') + tr('Now try it without the guide.'), '', [tr('Practice this topic'), () => chooseTopic(r.topic)], [tr('Home'), leave]);
  } else if (r.kind === 'daily') {
    const entry = store.daily[r.day];
    V.detail(A.icon('crown'), tr('Daily puzzle done'), entry?.clean ? tr('Solved first try.') : tr('Solved.'),
      `<pre class="share">${M.shareText(r.day, entry)}</pre>`, [tr('Copy result'), () => { navigator.clipboard?.writeText(M.shareText(r.day, entry)).catch(() => {}); leave(); }], [tr('Home'), leave]);
  } else if (r.kind === 'spot') {
    V.detail(A.icon('star'), tr('Defence'), tr('You held {n} of {total}.', { n: r.clean, total: r.count }), '', [tr('Another round'), startMode.spot], [tr('Home'), leave]);
  } else if (r.kind === 'set') {
    const lap = r.lap, time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    R.award(store, P.dayOf()); save();
    V.detail(topicArt(r.theme), lap.record && lap.previous ? tr('A new best') : tr('Set complete'),
      tr('{n} of {total} first try in {time}.', { n: lap.clean, total: lap.of, time: time(lap.seconds) }) + ' ' + (lap.previous ? tr('Before: {n} in {time}.', { n: lap.previous.clean, time: time(lap.previous.seconds) }) : tr('Run it again and beat that.')) + (lap.xp ? ` +${lap.xp} XP.` : ''),
      '', [tr('Run it again'), () => startMode.set(r.theme)], [tr('Home'), leave]);
  } else if (r.kind === 'gauntlet') {
    const record = r.score > r.before;
    store.best = Math.max(store.best, r.score); R.award(store, P.dayOf()); save();
    V.detail(A.icon('flame'), record ? tr('A new best') : tr('Run over'), tr('You solved {n}. Your best is {best}.', { n: r.score, best: store.best }), '', [tr('Run again'), startMode.gauntlet], [tr('Home'), leave]);
  } else if (r.kind === 'rival') {
    if (r.won()) {
      store.beaten[r.foe.key] = true; store.xp += 200;
      R.award(store, P.dayOf()); save();
      sound(store, 'unlock'); buzz('reward');
      V.reveal(r.foe.key, r.foe.win, () => { equip('mascot', r.foe.key); leave(); }, leave);
    } else V.detail(A.mascot('idle', '', r.foe.key, 'none'), tr('Not this time'), r.foe.lose, '', [tr('Try again'), () => startMode.rival(r.foe.key)], [tr('Home'), leave]);
  }
}

/* ---------- welcome and lessons ---------- */
const topicArt = k => `<span class="art t-${k}">${A.topic(k)}</span>`;
function welcome() {
  V.detail(A.mascot('good', 'bob'), tr('Welcome to Knightwise'), tr('I will be your coach. Play a move and I will tell you why it works, or why it does not. How well do you know chess?'),
    `<div class="levels">${M.LEVELS.map(([k, label]) => `<button type="button" class="btn ghost" data-level="${k}">${label}</button>`).join('')}</div>`, null, [tr('Skip'), () => onboard()]);
  $('detailBody').onclick = e => {
    const level = M.LEVELS.find(l => l[0] === e.target.closest('[data-level]')?.dataset.level);
    if (!level) return;
    $('detailBody').onclick = null;
    $('detail').close();
    store.rating = level[2];
    // people who are new are taught, not tested
    store.gentle = level[0] === 'new' || level[0] === 'rules';
    save();
    const begin = () => onboard(() => play('puzzles'));
    if (level[0] === 'new') Intro.show(introTools, begin);
    else if (level[0] === 'rules') begin();
    else startMode.placement();
  };
  // done only once it has been answered or skipped: seeing it is not enough, or installing the app
  // from the browser with it still open would mean the app never shows it
  $('detail').addEventListener('close', () => { $('detailBody').onclick = null; store.welcomed = true; save(); }, { once: true });
}
// The first time a topic is picked, offer its short lesson.
function offerLesson(topic, otherwise) {
  if (!M.LESSONS[topic] || store.lessons[topic] || store.stats[topic]) return otherwise();
  store.lessons[topic] = 'offered'; save();
  V.detail(topicArt(topic), M.LESSONS[topic][0], tr('New here? Three guided puzzles show the idea first.'), '', [tr('Take the lesson'), () => startMode.lesson(topic)], [tr('Just practise'), otherwise]);
}

/* ---------- celebrating ---------- */
// Resolves once nothing here still needs the player to stay on this puzzle.
// a gem and its name rise over the board, after the XP
function flyShards(sets) {
  if (sets.length && !store.toldShards) store.shardNews = true, save();
  for (const set of sets) {
    const n = Shards.count(store, set.id), prizes = Shards.REWARDS.filter(r => r.need === n);
    const text = prizes.length ? tr('Unlocked: {name} {what}', { name: set.name, what: prizes.map(r => r.name.toLowerCase()).join(' + ') }) : tr('+1 {name} shard', { name: set.name });
    $('fx').insertAdjacentHTML('beforeend', `<b class="shardfly">${Shards.gem(set.color)}${text}</b>`);
  }
  if (sets.length) buzz('reward');
}
function celebrate(xp, unlocked, won, news = [], toPath = false) {
  if (xp) setTimeout(() => sound(store, 'xp'), 550);     // after the winning notes, as the number flies up
  const colors = ['#6a4cf0', '#ffad1f', '#1f9d57', '#8f88c9', '#ff6a5a'];
  $('fx').innerHTML = !xp ? '' : `<b class="xpfly">+${xp} XP</b>` + (still.matches ? '' : Array.from({ length: 28 }, (_, i) =>
    `<i style="--x:${Math.cos(i * 2.4) * (30 + i * 4)}px;--y:${-70 - (i % 7) * 22}px;--r:${i * 67}deg;background:${colors[i % 5]}"></i>`).join(''));
  const coach = unlocked.find(u => u.type === 'mascot');
  const shown = !coach ? wait(xp ? 1700 : 0) : wait(1300).then(() => {
    if (screen !== 'game') return;
    V.reveal(coach.key, quipFor(coach.key, 'home'), () => equip('mascot', coach.key));
    return new Promise(done => $('reveal').addEventListener('close', done, { once: true }));
  });
  const gifts = R.TROPHY_REWARDS.filter(r => won.some(a => a.id === r.trophy));
  const prize = won[0] ? [A.medal(won[0].id), tr('Trophy earned: {name}', { name: won[0].name }), gifts.length ? tr('New in Style: {names}', { names: gifts.map(g => g.name).join(', ') }) : won[0].text, gifts.length ? 'style' : 'you']
    : unlocked[0] ? [A.icon('xp'), tr('Unlocked on your path'), unlocked[0].name, 'path']
      : news[0] ? [A.icon('star'), news[0], news.length > 1 ? tr('Also: {names}', { names: news.slice(1).join(', ') }) : '', toPath ? 'path' : 'home'] : null;
  if (!prize) return shown;
  if (won[0] || unlocked[0]) { sound(store, 'trophy'); buzz('reward'); }
  if (gifts.length || unlocked.length) setTimeout(() => sound(store, 'unlock'), 550);
  const [art, head, name, to] = prize;
  $('toast').innerHTML = `${art}<span><strong>${head}</strong><small>${name}</small></span>`;
  clearTimeout(toastTimer);
  $('toast').classList.remove('out');
  $('toast').hidden = true; void $('toast').offsetWidth; $('toast').hidden = false;   // slide in again if one was up
  // The tap that solved the puzzle ends on top of this, so only react to a press that started here.
  let pressed = false;
  $('toast').onpointerdown = () => (pressed = true);
  $('toast').onclick = e => {
    if (!pressed && e.detail !== 0) return;
    if (to === 'you') V.openYou('trophies');
    hideToast();
    history.replaceState({ name: to }, ''); show(to);
  };
  toastTimer = setTimeout(hideToast, 4500);
  return shown;
}

/* ---------- topics ---------- */
function openTopics() {
  $('topicList').innerHTML = V.topicTiles();
  $('topics').showModal();
  paintBars();
}
function chooseTopic(k) {
  if (!pack) return;
  settle();
  store.mode = k; save();
  offerLesson(k, () => { puzzle = null; play('puzzles'); });
}
$('topicsBtn').onclick = openTopics;
$('topics').onclick = e => {
  const k = e.target.closest('[data-k]')?.dataset.k;
  if (k || e.target === $('topics') || e.target.closest('.shut')) $('topics').close();
  if (!k || !pack) return;
  settle();
  store.mode = k; save();
  $('topicName').textContent = V.modeName();
  offerLesson(k, next);
};
$('lessonList').onclick = e => {
  const k = e.target.closest('[data-lesson]')?.dataset.lesson;
  if (k) startMode.lesson(k);
};
$('practiceList').onclick = e => {
  const k = e.target.closest('[data-k]')?.dataset.k;
  if (k) chooseTopic(k);
};

/* ---------- appearance ---------- */
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function applyLook() {
  const dark = store.theme === 'dark' || (store.theme === 'system' && darkQuery.matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  const [, light, deep] = BOARDS[store.board] || BOARDS.lavender;
  root.style.setProperty('--sq-l', light || store.light);
  root.style.setProperty('--sq-d', deep || store.dark);
  root.style.setProperty('--tex', (TEXTURES[store.texture] || TEXTURES.none)[1]);
  bakeTexture(store.texture, applyLook);
  root.style.setProperty('--arrow-user', (ARROWS[store.arrowUser] || ARROWS.orange)[1]);
  root.style.setProperty('--arrow-good', (ARROWS[store.arrowGood] || ARROWS.green)[1]);
  root.style.setProperty('--arrow-bad', (ARROWS[store.arrowBad] || ARROWS.red)[1]);
  // have the pieces drawn before the board needs them
  for (const c of 'wb') for (const t of 'pnbrqk') board.piece(c, t);
  Object.assign($('boardwrap').dataset, { board: store.board, glow: store.glow, move: store.glowMove });
  store.glowColors.forEach((c, i) => root.style.setProperty(`--g${i + 1}`, c));
  const skin = A.setSkin(store.mascot), aura = A.setAura(store.aura), coach = $('mascot').firstElementChild;
  if (coach?.dataset.skin !== skin || coach.dataset.aura !== aura) { $('mascot').innerHTML = A.mascot(coach?.dataset.mood); A.layerAura($('mascot')); }
  paintBars();
}
function paintBars() {
  const root = document.documentElement, dark = root.dataset.theme === 'dark';
  const open = !!document.querySelector('dialog[open]');
  root.classList.toggle('modal', open);
  document.querySelector('meta[name=theme-color]').content = open ? (dark ? '#1e1c3d' : '#757490') : (dark ? '#16152a' : '#eef0fb');
}
darkQuery.onchange = applyLook;

/* ---------- choices ---------- */
function changed(key, value, then) {
  if (key === 'goal') { P.rollDay(store); setPlan(store, value, P.dayOf()); }
  else store[key] = value;
  save();
  // keep each row of choices scrolled where the player left it
  const rows = [...document.querySelectorAll('.opts')], at = rows.map(r => r.scrollLeft);
  applyLook(); settings.fill(); stats();
  rows.forEach((r, i) => (r.scrollLeft = at[i]));
  if (screen === 'game') { if (puzzle) render(); }
  else if (screen !== 'style') draw(screen);          // the Style screen repaints itself
  then?.();
}
const equip = (type, key) => changed(type, key);
// At the very start a plan counts from today, even with the placement puzzles already played.
function setGoal(n, atStart) {
  if (atStart && store.goalPaid !== P.dayOf()) { store.goal = n; store.nextGoal = 0; store.quests = null; changed('goal', n); }
  else changed('goal', n);
}
const setName = text => changed('name', text.replace(/[<>&"]/g, '').trim().slice(0, 16));
// The two questions that follow the welcome.
const onboard = (then = () => {}) => V.askPlan(() => V.askName(then));
const openSettings = () => { autoHeld = true; settings.open(); };
for (const id of ['topics', 'settings', 'detail', 'reveal']) $(id).addEventListener('close', paintBars);
// the close event arrives late, so leave alone a dialog that has already reopened
$('detail').addEventListener('close', () => { if (!$('detail').open) $('detailBody').onclick = null; });
$('detail').addEventListener('click', e => {
  const d = $('detail');
  if (e.target === d && d.classList.contains('sheet') && e.clientY < d.getBoundingClientRect().top) d.close();
});
$('howBtn').onclick = () => { $('settings').close(); Intro.show(introTools); };
document.querySelectorAll('.openSettings').forEach(b => (b.onclick = () => openSettings()));

$('playBtn').onclick = () => play('puzzles');
$('topicChange').onclick = () => go('practice');
function openStyle(category) {
  if ($('settings').open) $('settings').close();
  if (screen === 'home') go('style'); else { history.replaceState({ name: 'style' }, ''); show('style'); }
  if (category) Style.show(category);
}

/* ---------- boot ---------- */
for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', A.icon(el.dataset.icon));
// Anything equipped that the player has not earned goes back to the standard one.
for (const [type, c] of Object.entries(CATALOG)) if (type !== 'sound' && R.lockInfo(store, type, store[type])) store[type] = c.base;
for (const k of Object.keys(CATEGORIES)) if (R.lockInfo(store, 'sound', setup(store, k).pack)) store.sounds[k] = { ...setup(store, k), pack: 'classic' };
// Trophy rewards already earned show up as new; what was there before does not.
store.seenItems ||= R.earned(store).filter(id => !R.TROPHY_REWARDS.some(r => `${r.type}:${r.key}` === id));
V.init({ store, save, play, go, startMode, setGoal, setName, newSet: theme => { delete store.sets[theme]; startMode.set(theme); }, ready: () => !!pack, chooseTopic, equip, openSettings, openStyle: type => openStyle(type === 'sound' ? 'sound' : { mascot: 'coach', aura: 'coach', pieces: 'board', texture: 'board', finish: 'board', glow: 'board', backdrop: 'places', title: 'card', frame: 'card', trail: 'effects', finisher: 'finisher', board: 'board', statue: 'places', cardbg: 'card', shards: 'shards' }[type]) });
Style.init({ store, save, equip });
board.init({ store });
haptics.init(store);
Perf.watch(() => Object.fromEntries(['mascot', 'aura', 'board', 'texture', 'pieces', 'finish', 'glow', 'finisher', 'swap', 'trail', 'statue', 'cardbg', 'slide', 'sound', 'speak', 'autoNext', 'autoExplain', 'autoExplainSolved'].map(k => [k, store[k]])));
settings.init({ store, save: saveNow, changed, read, sfx, paintBars, freeze: () => (frozen = true) });
Style.bind();
// A new version installs behind the running one. Offer the restart once it has taken over.
function watchForUpdates() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  let had = !!sw.controller;   // the very first install is not an update
  sw.addEventListener('controllerchange', () => {
    if (had) $('updateBtn').hidden = false;
    had = true;
  });
  $('updateBtn').onclick = () => location.reload();
  sw.register('sw.js').then(reg => {
    // An installed app can stay open for days, so look again whenever it comes back into view.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg?.update().catch(() => {}); });
  }).catch(console.warn);
}
async function boot() {
  applyLook();
  window.caches?.keys().then(keys => keys.filter(k => k.startsWith('webllm')).forEach(k => caches.delete(k)));
  history.replaceState({ name: 'home' }, '');
  stats(); show('home');
  watchForUpdates();
  navigator.storage?.persist?.().catch(() => {});
  try {
    const res = await fetch('puzzles.json');
    if (!res.ok) throw new Error(res.status);
    pack = await res.json();
  } catch {
    V.home(tr('Puzzles did not load. Check that puzzles.json is next to index.html, then reload.'));
    return;
  }
  if (screen !== 'game') draw(screen);
  if (!store.welcomed) welcome();
  else if (store.planNote) {
    store.planNote = false; save();
    V.detail(A.icon('flame'), tr('Daily plans are here'), tr('Quests and rewards now follow the plan you pick. Your XP was converted along with the path, so nothing you unlocked is lost.'), '',
      [tr('Choose my plan'), () => V.askPlan()], [tr('Later')]);
  }
  engine.start().catch(console.error);
}
boot();
