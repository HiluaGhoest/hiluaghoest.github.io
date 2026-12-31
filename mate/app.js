import * as X from './explain.js';
import * as P from './progress.js';
import * as R from './rewards.js';
import { Engine } from './engine.js';
import * as speech from './speech.js';
import * as A from './art.js';
import * as V from './screens.js';
import { pieceImg, BOARDS, TEXTURES, CATALOG, ARROWS } from './looks.js';
import * as Style from './style.js';
import { sound, setup, finisherSound, CATEGORIES } from './sound.js';
import { finisher, stop as stopFinisher, trail } from './effects.js';
import { say as quipFor } from './persona.js';

const Chess = window.Chess;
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
// Test mode keeps the real save aside under BACKUP until the player leaves it.
const BACKUP = 'mate2-real';
const testing = () => { try { return !!localStorage.getItem(BACKUP); } catch { return false; } };
let frozen = false;                      // set while the save is being swapped, just before reloading
function save() {
  if (frozen) return;
  store.seen = [...seen].slice(-6000);
  try { localStorage.setItem('mate2', JSON.stringify(store)); } catch {}
}

/* ---------- state ---------- */
let pack = null, all = null, screen = 'home', session = 'puzzles';
let puzzle = null, game = null, step = 0, line = [];
let state = 'loading';                   // solve | busy | review | done
let selected = null, lastMove = null, hintLevel = 0, arrows = [], arrowKind = '', badge = null;
const marks = new Set();                 // squares the player painted red
let userArrows = [], drawToggle = false, drawHeld = false, drawUsed = false, drawFrom = null;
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
const bonusNow = () => (puzzle.failed || puzzle.hinted || puzzle.review ? 1 : P.multiplier(thought(), solverMoves()));
function showTimer() {
  if (!puzzle) return;
  const s = Math.floor(thought()), bonus = bonusNow();
  $('timer').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}${bonus > 1 ? `  ×${bonus}` : ''}`;
}
setInterval(() => { if (screen === 'game' && state === 'solve') showTimer(); }, 250);
document.addEventListener('visibilitychange', () => {
  if (!puzzle || state !== 'solve') return;
  if (document.hidden && since !== null) { puzzle.think += performance.now() - since; since = null; }
  else if (!document.hidden && since === null) since = performance.now();
});

/* ---------- sound ---------- */
const sfx = {
  // checkmate has its own moment in correct(), so here it sounds like any other move
  move: m => sound(store, m?.san.includes('+') ? 'check' : m?.captured ? 'capture' : 'move'),
  good: () => sound(store, 'good'),
  win: () => sound(store, 'win'),
  bad: () => sound(store, 'bad'),
};
document.addEventListener('click', e => { if (e.target.closest('button:not(.sq)')) sound(store, 'ui'); });

/* ---------- board ---------- */
const PIECE = (c, t) => pieceImg(store.pieces, c, t, store.finish);
const badgeHtml = key => `<i class="badge b-${key}" title="${X.BADGES[key][1]}">${X.BADGES[key][0]}</i>`;
function render(pop) {
  const flip = puzzle.solver === 'b', board = game.board();
  const legal = selected ? game.moves({ square: selected, verbose: true }) : [];
  let html = '';
  for (let dr = 0; dr < 8; dr++) for (let dc = 0; dc < 8; dc++) {
    const r = flip ? 7 - dr : dr, c = flip ? 7 - dc : dc;
    const sq = 'abcdefgh'[c] + (8 - r), p = board[r][c];
    const cls = ['sq'];
    if ((r + c) % 2) cls.push('dark');
    if (lastMove && (sq === lastMove.from || sq === lastMove.to)) cls.push('last');
    if (sq === selected) cls.push('sel');
    if (p && p.type === 'k' && p.color === game.turn() && game.in_check()) cls.push('check');
    if (marks.has(sq)) cls.push('marked');
    if (hintLevel >= 2 && state === 'solve' && sq === line[step].slice(0, 2)) cls.push('hinted');
    const target = legal.find(m => m.to === sq);
    if (target) cls.push(target.captured ? 'cap' : 'dot');
    // each square shows a different patch of the texture
    html += `<button class="${cls.join(' ')}" style="--pos:${(dc % 4) * 33.3}% ${(dr % 4) * 33.3}%" data-sq="${sq}" aria-label="${sq}${p ? ' ' + (p.color === 'w' ? 'white ' : 'black ') + X.NAME[p.type] : ''}">`
      + (p ? PIECE(p.color, p.type) : '')
      + (badge && badge.sq === sq ? badgeHtml(badge.key) : '')
      + (dc === 0 ? `<span class="coord r">${8 - r}</span>` : '')
      + (dr === 7 ? `<span class="coord f">${'abcdefgh'[c]}</span>` : '') + '</button>';
  }
  $('board').innerHTML = html;
  if (gone) $('board').querySelector(`[data-sq="${gone}"] img`)?.classList.add('struck');
  animate(board);
  drawArrows();
}
// Slides every piece that changed square since the last draw: moves, castling, take-backs.
let drawn = null, slides = [];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const SLIDES = { slow: 440, normal: 220, fast: 110 };
const slideTime = () => SLIDES[store.slide] || SLIDES.normal;
let gone = null;                          // where a finished-off king stays hidden (respawn off)
function animate(board) {
  const now = {};
  board.forEach((row, r) => row.forEach((p, c) => { if (p) now['abcdefgh'[c] + (8 - r)] = p.color + p.type; }));
  if (drawn && !still.matches) {
    const left = Object.keys(drawn).filter(s => drawn[s] !== now[s]);
    for (const to of Object.keys(now).filter(s => drawn[s] !== now[s])) {
      let i = left.findIndex(s => drawn[s] === now[to]);
      if (i < 0) i = left.findIndex(s => drawn[s][0] === now[to][0] && (drawn[s][1] === 'p' || now[to][1] === 'p'));
      if (i < 0) continue;
      const [from] = left.splice(i, 1);
      slides = slides.filter(x => x.to !== to);
      slides.push({ from, to, start: performance.now() });
      trailFrom(from, to);
    }
  }
  drawn = now;
  slides = slides.filter(x => performance.now() - x.start < slideTime());
  for (const x of slides) {
    const a = $('board').querySelector(`[data-sq="${x.from}"]`), b = $('board').querySelector(`[data-sq="${x.to}"]`);
    const img = b?.querySelector('img');
    if (!img || !img.offsetWidth) continue;
    b.style.zIndex = 2;
    img.animate([{ transform: `translate(${(a.offsetLeft - b.offsetLeft) / img.offsetWidth * 100}%, ${(a.offsetTop - b.offsetTop) / img.offsetHeight * 100}%)` }, { transform: 'none' }],
      { duration: slideTime(), easing: 'ease-in-out' }).currentTime = performance.now() - x.start;
  }
}
function trailFrom(from, to) {
  const a = $('board').querySelector(`[data-sq="${from}"]`), b = $('board').querySelector(`[data-sq="${to}"]`);
  if (!a?.offsetWidth) return;
  const size = a.offsetWidth, mid = el => [el.offsetLeft + size / 2, el.offsetTop + size / 2];
  const [x1, y1] = mid(a), [x2, y2] = mid(b), dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
  const knight = Math.abs(dx - 2 * dy) < 2 || Math.abs(dy - 2 * dx) < 2;
  trail($('boardwrap'), store.trail, [[x1, y1], ...(knight ? [dx > dy ? [x2, y1] : [x1, y2]] : []), [x2, y2]], size,
    { speed: store.trailSpeed, img: b.querySelector('img')?.src });
}
function drawArrows() {
  const flip = puzzle.solver === 'b';
  const pt = s => {
    const c = 'abcdefgh'.indexOf(s[0]), r = 8 - +s[1];
    return [(flip ? 7 - c : c) + .5, (flip ? 7 - r : r) + .5];
  };
  const svg = ([a, b], kind) => {
    const [x1, y1] = pt(a), [x2, y2] = pt(b), dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
    // knight moves bend: the long leg first, then the short one
    const corner = dx * dy === 2 ? (dx > dy ? [x2, y1] : [x1, y2]) : null;
    const [fx, fy] = corner || [x1, y1], an = Math.atan2(y2 - fy, x2 - fx);
    const at = (d, side) => `${x2 - d * Math.cos(an) - side * Math.sin(an)},${y2 - d * Math.sin(an) + side * Math.cos(an)}`;
    return `<g class="${kind}"><polyline points="${x1},${y1} ${corner ? corner + ' ' : ''}${x2 - .3 * Math.cos(an)},${y2 - .3 * Math.sin(an)}"/><polygon points="${at(.02, 0)} ${at(.42, .24)} ${at(.42, -.24)}"/></g>`;
  };
  $('arrows').innerHTML = arrows.map(a => svg(a, arrowKind)).join('') + userArrows.map(a => svg(a, 'user')).join('');
  $('clearBtn').disabled = !marks.size && !userArrows.length;
}
function clearDrawings() { marks.clear(); userArrows = []; }

/* ---------- coach ---------- */
let full = [];
// A short remark in the coach's own voice. It sits above the explanation and never replaces it.
function quip(event, chance = 1) {
  const text = store.chatter && event && Math.random() < chance ? quipFor(store.mascot, event) : '';
  $('quip').textContent = text;
  $('quip').hidden = !text;
}
function act(kind) {
  const svg = $('mascot').firstElementChild;
  delete svg.dataset.act;
  if (kind) { void svg.getBoundingClientRect(); svg.dataset.act = kind; }
}
function say(title, sentences, { mood = 'idle', voice = false, label = null, event = null, chance = 1 } = {}) {
  full = [].concat(sentences);
  // the bubble shows only the key point; the rest is one tap away
  const short = full[0].length < 30 && full[1] ? `${full[0]} ${full[1]}` : full[0];
  $('title').innerHTML = (label ? badgeHtml(label) : '') + '<span></span>';
  $('title').lastChild.textContent = title;
  $('say').textContent = short;
  $('after').hidden = true;
  $('mascot').firstElementChild.dataset.mood = mood;
  act(mood === 'good' ? 'win' : mood === 'bad' ? 'lose' : '');
  if (event !== 'keep') quip(event, chance);
  $('bubble').className = 'bubble ' + (mood === 'good' || mood === 'bad' ? mood : '');
  for (const id of ['lineBtn', 'answerBtn']) $(id).hidden = true;
  $('whyBtn').hidden = short === full.join(' ') && short.length < 110;
  $('sheet').hidden = true;
  speech.stop();
  note('');
  if (voice && store.speak) read(`${title}. ${full.join(' ')}`);
}
function note(text) { $('note').textContent = text; $('note').hidden = !text; }
function after(text) { $('after').textContent = text; $('after').hidden = false; }
const read = text => speech.speak(text, { voice: store.voiceName, rate: store.rate, onProblem: speechProblem });
function speechProblem(text) {
  note(text);
  $('speechNote').textContent = text;
  $('speechNote').hidden = false;
}
$('readBtn').onclick = () => read([$('title').lastChild.textContent + '.', ...full, $('after').hidden ? '' : $('after').textContent].join(' '));
$('whyBtn').onclick = () => {
  autoHeld = true;
  $('sheetTitle').textContent = $('title').lastChild.textContent;
  $('sheetList').replaceChildren(...full.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  $('sheet').hidden = false;
};
$('sheetClose').onclick = () => ($('sheet').hidden = true);

function setButtons() {
  $('hint').disabled = state !== 'solve';
  $('reset').disabled = state === 'loading';
  $('main').disabled = state === 'loading';
  $('main').textContent = state === 'review' ? 'Try again' : state === 'done' ? (session === 'mistakes' ? 'Next mistake' : 'Next puzzle') : 'Skip puzzle';
}
function stats() {
  P.rollDay(store);
  $('streak').textContent = store.streak;
  const n = Math.min(store.today, store.goal);
  $('goalFill').style.width = (n / store.goal * 100) + '%';
  $('goal').classList.toggle('full', store.today >= store.goal);
  $('goalText').textContent = store.today >= store.goal ? `Goal done (${store.today})` : `${n} of ${store.goal}`;
  $('goal').setAttribute('aria-label', `Daily goal: ${$('goalText').textContent}`);
}

/* ---------- screens ---------- */
const HUBS = ['home', 'practice', 'path', 'style', 'awards', 'insights'];
const draw = name => {
  if (name === 'style') Style.show(); else V[name]();
  $('nav').querySelector('[data-go=style]').classList.toggle('has-new', Style.unseen(store).length > 0);
};
function show(name) {
  screen = name;
  for (const id of [...HUBS, 'game']) $(id).hidden = id !== name;
  $('nav').hidden = name === 'game';
  for (const b of $('nav').children) b.toggleAttribute('aria-current', b.dataset.go === name);
  if (name !== 'game') {
    gen++; speech.stop(); $('sheet').hidden = true; $('promo').hidden = true; $('toast').hidden = true;
    if (puzzle) setState(state === 'done' ? 'done' : 'busy');
    stopFinisher($('boardwrap'));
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
function pick() {
  const pool = store.mode === 'shuffle' ? (all ||= Object.values(pack).flat()) : pack[store.mode];
  for (const width of [100, 250, 600, 4000]) {
    const near = pool.filter(p => Math.abs(p[3] - store.rating) <= width && !seen.has(p[0]) && !store.mistakes[p[0]]);
    if (near.length >= 5) return near[Math.floor(Math.random() * near.length)];
  }
  seen.clear();
  return pool[Math.floor(Math.random() * pool.length)];
}
const fresh = (raw, review, returning) => ({ raw, review, returning, session, failed: false, hinted: false, solvedOnce: false, think: 0 });
function next() {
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
  if (since !== null) since = null;
  const mine = ++gen;
  const [id, fen, moves, rating, themes] = p.raw;
  const [setup, ...solution] = moves.split(' ');
  game = new Chess(fen);
  puzzle = Object.assign(p, { id, rating, themes: themes.split(' '), solution, solver: game.turn() === 'w' ? 'b' : 'w' });
  line = solution.slice();
  step = 0; selected = null; lastMove = null; hintLevel = 0; arrows = []; badge = null; clearDrawings();
  drawn = null; slides = []; autoHeld = false; gone = null;
  stopFinisher($('boardwrap'));
  $('toast').hidden = true; $('fx').replaceChildren();
  $('promo').hidden = true;
  const side = puzzle.solver === 'w' ? 'White' : 'Black';
  puzzle.mate = puzzle.themes.includes('mate') ? solverMoves() : 0;
  const task = puzzle.mate ? `Find mate in ${puzzle.mate}` : 'Find the best move';
  $('turn').textContent = `${side} to move`;
  $('meta').textContent = `Rated ${rating}`;
  const intro = puzzle.returning ? 'You missed this one before. Second chance! ' : puzzle.review ? 'From your mistakes. ' : '';
  say(task, `${intro}Watch their last move.`, { event: puzzle.returning || puzzle.review ? 'returning' : 'start', chance: .4 });
  setState('busy'); stats(); render();
  await wait(550);
  if (mine !== gen) return;
  lastMove = game.move(X.toMove(setup));
  sfx.move(lastMove);
  say(task, `${intro}They played ${lastMove.san}. You play ${side}.`, { event: 'keep' });
  setState('solve'); render(lastMove.to);
}
function play(name) {
  if (!pack) return;
  if (name === 'mistakes' && !Object.keys(store.mistakes).length)
    return V.home('No mistakes saved yet. Any puzzle you miss from now on will appear here.');
  session = name;
  $('topicsBtn').hidden = name !== 'puzzles';
  $('topicName').textContent = V.modeName();
  if (screen === 'home' || screen === 'game') go('game');
  else { history.replaceState({ name: 'game' }, ''); show('game'); }
  // an unfinished puzzle is picked up again instead of being thrown away
  if (puzzle && puzzle.session === name && !puzzle.solvedOnce) start(puzzle);
  else next();
}

function markFailed(kind) {
  if (puzzle.failed || puzzle.solvedOnce) return;
  puzzle.failed = true;
  if (!puzzle.review) {
    store.streak = 0;
    P.rate(store, puzzle.rating, false);
    P.record(store, puzzle.themes, kind);
  }
  P.addMistake(store, puzzle.raw);
  const today = P.entry(store);
  today.miss++; today.rating = store.rating;
  save(); stats(); showTimer();
}
// Returns a line about what the solve was worth.
function reward() {
  if (puzzle.solvedOnce) return { text: '', party() {} };
  puzzle.solvedOnce = true;
  const startXp = store.xp;
  P.countSolve(store);
  const bonus = bonusNow(), clean = !puzzle.failed;
  const xp = Math.round((clean ? 10 : 5) * bonus);
  store.xp += xp;
  let text = `+${xp} XP`;
  if (clean && !puzzle.review) {
    store.streak++;
    const delta = P.rate(store, puzzle.rating, true, bonus);
    P.record(store, puzzle.themes, null);
    text += `, rating +${delta}${bonus > 1 ? ` (speed ×${bonus})` : ''}`;
  } else if (puzzle.failed) text += '. It comes back tomorrow.';
  else if (store.mistakes[puzzle.id]?.due <= P.dayOf()) {
    const result = P.passMistake(store, puzzle.id);
    if (result === 'learned') store.count.learned = (store.count.learned || 0) + 1;
    text += result === 'learned' ? '. Learned: it leaves your mistake list.' : `. Next check on ${result.slice(5).replace('-', '/')} (month/day).`;
  }
  if (store.today === store.goal) text += ' Daily goal reached!';
  store.bestStreak = Math.max(store.bestStreak, store.streak);
  if (bonus === 1.5) store.count.fast = (store.count.fast || 0) + 1;
  for (const q of R.advance(store, P.dayOf(), { clean, bonus, themes: puzzle.themes, hinted: puzzle.hinted, review: puzzle.review }))
    text += ` Quest done: ${q.text.toLowerCase()} (+${q.xp} XP).`;
  const unlocked = R.crossed(startXp, store.xp), won = R.award(store, P.dayOf());
  for (const u of unlocked) text += ` Unlocked: ${u.name}!`;
  for (const a of won) text += ` Achievement: ${a.name}!`;
  const today = P.entry(store);
  if (clean) today.clean++;
  today.xp += store.xp - startXp; today.rating = store.rating;
  save(); stats();
  const gained = store.xp - startXp, goal = store.today === store.goal;
  return { text, won, unlocked, goal, party: () => celebrate(gained, unlocked, won) };
}

/* ---------- moving ---------- */
async function attempt(mv) {
  const mine = gen, fenBefore = game.fen(), previous = lastMove;
  setState('busy');
  const played = game.move(mv);
  const uci = X.uciOf(played);
  selected = null; lastMove = played; arrows = []; badge = null; clearDrawings();
  render(played.to); sfx.move(played);

  if (uci === line[step] || game.in_checkmate()) {
    const rest = game.in_checkmate() ? [uci] : line.slice(step);
    return correct(fenBefore, rest, mine);
  }

  say('Let me look…', 'Checking what your opponent can do now.', { mood: 'think' });
  const mateIn = puzzle.mate ? Math.ceil((line.length - step) / 2) : 0;
  let verdict;
  try {
    const best = new Chess(fenBefore);
    best.move(X.toMove(line[step]));
    const reply = game.game_over() ? { cp: 0, pv: [] } : await engine.analyse(game.fen(), 700);
    const top = best.game_over() ? null : await engine.analyse(best.fen(), 700);
    if (mine !== gen) return;
    verdict = X.explainWrong({ fen: fenBefore, uci, reply, best: top, mateIn });
  } catch (e) {
    console.error(e);
    if (mine !== gen) return;
    verdict = { kind: 'miss', mistake: 'slow', san: played.san, sentences: ['The engine could not start, so I cannot explain this one. Close the app and open it again.'], line: [], arrows: [] };
  }

  if (verdict.kind === 'also-mate') {      // a different mate of the same length counts
    line = [...line.slice(0, step), uci, ...verdict.line];
    return correct(fenBefore, line.slice(step), mine);
  }
  const penalty = verdict.kind !== 'good';
  if (penalty) { markFailed(verdict.mistake); sfx.bad(); }
  const label = X.judgeWrong(verdict);
  badge = { sq: played.to, key: label };
  puzzle.undo = { fenBefore, previous, line: verdict.line, fen: game.fen(), arrows: verdict.arrows };
  arrows = verdict.arrows; arrowKind = 'bad';
  say(`${verdict.san}: ${X.BADGES[label][1].toLowerCase()}`, verdict.sentences, { mood: penalty ? 'bad' : 'idle', voice: true, label, event: penalty ? 'mistake' : 'ok' });
  $('lineBtn').hidden = !verdict.line.length;
  $('answerBtn').hidden = !penalty;
  setState('review'); render();
}

let autoHeld = false;                    // set when the player is still reading
async function correct(fenBefore, rest, mine) {
  const solved = step + 1 >= line.length || game.in_checkmate();
  const info = X.explainCorrect(fenBefore, rest, { spoil: solved });
  const label = X.judge(fenBefore, rest);
  arrows = info.arrows.slice(0, 5); arrowKind = 'good';
  badge = { sq: lastMove.to, key: label };
  if (!puzzle.solvedOnce && !puzzle.failed && (label === 'brilliant' || label === 'great'))
    store.count[label] = (store.count[label] || 0) + 1;
  step++;
  const more = !solved;
  const mated = solved && game.in_checkmate(), bonus = bonusNow();
  let worth = null, event = label === 'great' || label === 'brilliant' ? 'great' : 'good';
  if (solved) {
    if (mated && !puzzle.solvedOnce) store.count.mate = (store.count.mate || 0) + 1;
    setState('done'); worth = reward();
    event = worth.won?.length ? 'trophy' : worth.unlocked?.length ? 'unlock' : worth.goal ? 'goal' : mated ? 'mate'
      : puzzle.failed || puzzle.hinted ? 'scrappy' : bonus === 1.5 ? 'fast' : event === 'great' ? 'great' : 'win';
    if (!mated) sfx.win();
  } else sfx.good();
  say(solved ? `${info.san}: solved` : `${info.san}: ${X.BADGES[label][1].toLowerCase()}`, info.sentences,
    { mood: 'good', voice: true, label, event, chance: solved || event === 'great' ? 1 : .4 });
  if (worth?.text) after(worth.text);
  setButtons(); render();
  if (mated) endGame().then(() => screen === 'game' && worth.party());
  else worth?.party();
  if (more) {
    await wait(1100);
    if (mine !== gen) return;
    lastMove = game.move(X.toMove(line[step++]));
    arrows = []; badge = null; hintLevel = 0; clearDrawings();
    sfx.move(lastMove);
    after(`They answered ${lastMove.san}. Your move.`);
    setState('solve'); render(lastMove.to);
  } else if (store.autoNext) {
    await wait(3000);
    if (mine === gen && !autoHeld && screen === 'game' && !document.querySelector('dialog[open]')) next();
  }
}

// The checkmate finisher: the losing king, on the square where it stands.
function endGame() {
  const kind = store.finisher;
  const sq = game.board().flatMap((row, r) => row.map((p, c) => p && p.type === 'k' && p.color === game.turn() ? 'abcdefgh'[c] + (8 - r) : null)).find(Boolean);
  const cell = $('board').querySelector(`[data-sq="${sq}"]`);
  if (kind === 'none' || !cell) { sound(store, 'mate'); return Promise.resolve(); }
  finisherSound(store, kind);
  if (!store.respawn) gone = sq;
  return finisher($('boardwrap'), kind, { x: cell.offsetLeft, y: cell.offsetTop, size: cell.offsetWidth }, cell.querySelector('img'), { still: still.matches, respawn: store.respawn });
}

function retry() {
  const u = puzzle.undo;
  gen++;
  game = new Chess(u.fenBefore);
  lastMove = u.previous; arrows = []; selected = null; badge = null; clearDrawings();
  say('Your move', 'Have another go. Hint gives you a nudge.');
  setState('solve'); render();
}
// Plays the engine's line on the board, one move at a time.
async function showLine() {
  const u = puzzle.undo, mine = ++gen, shown = game, g = new Chess(u.fen);
  $('lineBtn').disabled = true;
  game = g; arrows = []; badge = null; clearDrawings(); render();
  for (const m of u.line) {
    await wait(850);
    if (mine !== gen) break;
    lastMove = g.move(X.toMove(m));
    sfx.move(lastMove);
    render(lastMove.to);
  }
  if (mine === gen) await wait(1400);
  $('lineBtn').disabled = false;
  if (mine !== gen) return;
  game = shown; lastMove = null; arrows = u.arrows; render();
}
function showAnswer() {
  retry();
  markFailed('gaveUp');
  puzzle.hinted = true; hintLevel = 3;
  const m = new Chess(game.fen()).move(X.toMove(line[step]));
  arrows = [[m.from, m.to]]; arrowKind = '';
  say(`The move is ${m.san}`, 'Play it and I will explain why it works.', { event: 'answer' });
  render();
}
function hint() {
  if (state !== 'solve') return;
  puzzle.hinted = true; showTimer();
  hintLevel = Math.min(3, hintLevel + 1);
  const u = line[step], piece = game.get(u.slice(0, 2)), idea = X.ideaFor(puzzle.themes);
  if (hintLevel === 1) say(`Think: ${idea.name}`, idea.tip, { event: 'hint' });
  if (hintLevel === 2) say(`Use your ${X.NAME[piece.type]}`, `It is the one on ${u.slice(0, 2)}. Where does it want to go?`);
  if (hintLevel === 3) { arrows = [[u.slice(0, 2), u.slice(2, 4)]]; arrowKind = ''; say('Here it is', `Move your ${X.NAME[piece.type]} to ${u.slice(2, 4)}.`); }
  render();
}

// The tap that opens this menu also ends on top of it, so only react to a press that started inside.
function choosePromotion(moves) {
  const box = $('promo');
  let pressed = false;
  box.innerHTML = moves.map((m, i) => `<button data-i="${i}" aria-label="Promote to ${X.NAME[m.promotion]}">${PIECE(puzzle.solver, m.promotion)}</button>`).join('');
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
  if (from === to) marks.has(from) ? marks.delete(from) : marks.add(from);
  else {
    const i = userArrows.findIndex(a => a[0] === from && a[1] === to);
    i >= 0 ? userArrows.splice(i, 1) : userArrows.push([from, to]);
  }
  render();
}
$('clearBtn').onclick = () => { clearDrawings(); render(); };
$('board').addEventListener('contextmenu', e => e.preventDefault());

// Tap a piece then a square, or drag from one to the other.
let downSq = null;
const squareAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('#board .sq')?.dataset.sq;
$('board').addEventListener('pointerdown', e => {
  const sq = e.target.closest('.sq')?.dataset.sq;
  if (!sq) return;
  if (drawing()) { drawFrom = { sq, id: e.pointerId }; drawUsed = true; return; }
  if (state !== 'solve') return;
  if (selected && moveTo(sq)) return;
  const p = game.get(sq);
  selected = p && p.color === game.turn() ? sq : null;
  downSq = selected;
  render();
});
document.addEventListener('pointerup', e => {
  if (drawFrom && e.pointerId === drawFrom.id) {
    const to = squareAt(e), from = drawFrom.sq;
    drawFrom = null;
    if (to) annotate(from, to);
    return;
  }
  if (!downSq || state !== 'solve') return;
  const sq = squareAt(e);
  if (sq && sq !== downSq && selected === downSq) moveTo(sq);
  downSq = null;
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
$('reset').onclick = () => start(puzzle);
$('main').onclick = () => (state === 'review' ? retry() : next());
$('lineBtn').onclick = showLine;
$('answerBtn').onclick = showAnswer;
$('goalCard').onclick = () => openSettings();

/* ---------- celebrating ---------- */
let toastTimer = 0;
function celebrate(xp, unlocked, won) {
  const colors = ['#6a4cf0', '#ffad1f', '#1f9d57', '#8f88c9', '#ff6a5a'];
  $('fx').innerHTML = `<b class="xpfly">+${xp} XP</b>` + (still.matches ? '' : Array.from({ length: 28 }, (_, i) =>
    `<i style="--x:${Math.cos(i * 2.4) * (30 + i * 4)}px;--y:${-70 - (i % 7) * 22}px;--r:${i * 67}deg;background:${colors[i % 5]}"></i>`).join(''));
  const gifts = R.TROPHY_REWARDS.filter(r => won.some(a => a.id === r.trophy));
  const prize = won[0] ? [A.medal(won[0].id), `Trophy earned: ${won[0].name}`, gifts.length ? `New in Style: ${gifts.map(g => g.name).join(', ')}` : won[0].text, gifts.length ? 'style' : 'awards']
    : unlocked[0] ? [A.icon('xp'), 'Unlocked on your path', unlocked[0].name, 'path'] : null;
  if (!prize) return;
  sound(store, 'trophy');
  if (gifts.length || unlocked.length) setTimeout(() => sound(store, 'unlock'), 550);
  const [art, head, name, to] = prize;
  $('toast').innerHTML = `${art}<span><strong>${head}</strong><small>${name}</small></span>`;
  $('toast').hidden = false;
  // The tap that solved the puzzle ends on top of this, so only react to a press that started here.
  let pressed = false;
  $('toast').onpointerdown = () => (pressed = true);
  $('toast').onclick = e => {
    if (!pressed && e.detail !== 0) return;
    history.replaceState({ name: to }, ''); show(to);
  };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($('toast').hidden = true), 4500);
}

/* ---------- topics ---------- */
function openTopics() {
  $('topicList').innerHTML = V.topicTiles();
  $('topics').showModal();
  paintBars();
}
function chooseTopic(k) {
  if (!pack) return;
  store.mode = k; save();
  puzzle = null; play('puzzles');
}
$('topicsBtn').onclick = openTopics;
$('topics').onclick = e => {
  const k = e.target.closest('[data-k]')?.dataset.k;
  if (k || e.target === $('topics') || e.target.closest('.shut')) $('topics').close();
  if (!k || !pack) return;
  store.mode = k; save();
  $('topicName').textContent = V.modeName();
  next();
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
  root.style.setProperty('--arrow-user', (ARROWS[store.arrowUser] || ARROWS.orange)[1]);
  root.style.setProperty('--arrow-good', (ARROWS[store.arrowGood] || ARROWS.green)[1]);
  root.style.setProperty('--arrow-bad', (ARROWS[store.arrowBad] || ARROWS.red)[1]);
  Object.assign($('boardwrap').dataset, { board: store.board, glow: store.glow, move: store.glowMove });
  store.glowColors.forEach((c, i) => root.style.setProperty(`--g${i + 1}`, c));
  const skin = A.setSkin(store.mascot), aura = A.setAura(store.aura), coach = $('mascot').firstElementChild;
  if (coach?.dataset.skin !== skin || coach.dataset.aura !== aura) $('mascot').innerHTML = A.mascot(coach?.dataset.mood);
  paintBars();
}
function paintBars() {
  const root = document.documentElement, dark = root.dataset.theme === 'dark';
  const open = !!document.querySelector('dialog[open]');
  root.classList.toggle('modal', open);
  document.querySelector('meta[name=theme-color]').content = open ? (dark ? '#1e1c3d' : '#757490') : (dark ? '#16152a' : '#eef0fb');
}
darkQuery.onchange = applyLook;

/* ---------- settings ---------- */
function fillSettings() {
  V.settingChoices(speech.voices().map(v => [speech.keyOf(v), `${v.name} (${v.lang})`]));
  $('autoNext').checked = store.autoNext;
  $('sound').checked = store.sound;
  $('volume').value = store.volume;
  $('speak').checked = store.speak;
  $('speak').disabled = !speech.supported();
  $('rate').value = store.rate;
}
if (speech.supported()) speechSynthesis.addEventListener?.('voiceschanged', fillSettings);
function changed(key, value, then) {
  store[key] = value; save();
  // keep each row of choices scrolled where the player left it
  const rows = [...document.querySelectorAll('.opts')], at = rows.map(r => r.scrollLeft);
  applyLook(); fillSettings(); stats();
  rows.forEach((r, i) => (r.scrollLeft = at[i]));
  if (screen === 'game') { if (puzzle) render(); }
  else if (screen !== 'style') draw(screen);          // the Style screen repaints itself
  then?.();
}
function setting(id, key, value, then) { $(id).onchange = e => changed(key, value(e), then); }
const checked = e => e.target.checked, number = e => +e.target.value;
setting('autoNext', 'autoNext', checked);
setting('sound', 'sound', checked, () => sfx.good());
setting('volume', 'volume', number, () => sfx.good());
setting('speak', 'speak', checked, () => (store.speak ? read('I will read my explanations out loud.') : speech.stop()));
setting('rate', 'rate', number);
function testVoice() {
  $('speechNote').textContent = `Playing: ${$('voice').querySelector('[aria-checked=true]').textContent.trim()}`;
  $('speechNote').hidden = false;
  read('Knight takes f3, check. This is how I sound.');
}
$('testVoice').onclick = testVoice;
const PICKERS = { dailyGoal: 'goal', theme: 'theme', voice: 'voiceName' };
$('settings').addEventListener('click', e => {
  const b = e.target.closest('.opt'), row = b?.parentElement.id;
  if (!b || !PICKERS[row]) return;
  changed(PICKERS[row], row === 'dailyGoal' ? +b.dataset.v : b.dataset.v, row === 'voice' ? testVoice : null);
});
const equip = (type, key) => changed(type, key);
for (const id of ['topics', 'settings', 'detail']) $(id).addEventListener('close', paintBars);
function showTestMode(message) {
  const on = testing();
  $('testEntry').hidden = on;
  $('testLeave').hidden = !on;
  $('testNote').textContent = message || (on ? 'Test mode is on: everything is unlocked. Your real progress is kept aside, and anything you do now is thrown away when you leave.' : '');
}
function swapSave(write) {
  try { write(); } catch { return showTestMode('This browser would not store the copy, so nothing changed.'); }
  frozen = true;
  location.reload();
}
function applyCode() {
  const code = $('testCode').value.trim().toLowerCase();
  if (code !== 'unlockall') return showTestMode(code ? 'That code does nothing.' : '');
  save();
  swapSave(() => {
    localStorage.setItem(BACKUP, JSON.stringify(store));
    localStorage.setItem('mate2', JSON.stringify(R.maxed(store, P.dayOf())));
  });
}
$('testApply').onclick = applyCode;
$('testCode').onkeydown = e => { if (e.key === 'Enter') applyCode(); };
$('testLeave').onclick = () => swapSave(() => {
  localStorage.setItem('mate2', localStorage.getItem(BACKUP));
  localStorage.removeItem(BACKUP);
});
function openSettings(section) {
  autoHeld = true;
  fillSettings();
  $('testCode').value = '';
  showTestMode();
  $('offline').textContent = navigator.serviceWorker?.controller
    ? 'Saved on this device. You can use it without internet.'
    : 'Not saved yet. Open the app once over https while online.';
  $('settings').showModal();
  if (typeof section === 'string') $(section).scrollIntoView();
  paintBars();
}
document.querySelectorAll('.openSettings').forEach(b => (b.onclick = () => openSettings()));

$('playBtn').onclick = () => play('puzzles');
$('topicChange').onclick = () => go('practice');
$('mistakeCard').onclick = () => play('mistakes');
$('nextCard').onclick = () => go('path');
function openStyle(category) {
  if ($('settings').open) $('settings').close();
  if (screen === 'home') go('style'); else { history.replaceState({ name: 'style' }, ''); show('style'); }
  if (category) Style.show(category);
}
$('styleLink').onclick = () => openStyle('coach');
$('cardBtn').onclick = () => openStyle('card');
$('goalCard').onclick = () => openSettings('goalHead');

/* ---------- boot ---------- */
for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', A.icon(el.dataset.icon));
// Anything equipped that the player has not earned goes back to the standard one.
for (const [type, c] of Object.entries(CATALOG)) if (type !== 'sound' && R.lockInfo(store, type, store[type])) store[type] = c.base;
for (const k of Object.keys(CATEGORIES)) if (R.lockInfo(store, 'sound', setup(store, k).pack)) store.sounds[k] = { ...setup(store, k), pack: 'classic' };
// Trophy rewards already earned show up as new; what was there before does not.
store.seenItems ||= R.earned(store).filter(id => !R.TROPHY_REWARDS.some(r => `${r.type}:${r.key}` === id));
V.init({ store, save, play, go, ready: () => !!pack, chooseTopic, equip, openSettings, openStyle: type => openStyle(type === 'sound' ? 'sound' : { mascot: 'coach', aura: 'coach', pieces: 'board', texture: 'board', finish: 'board', glow: 'board', backdrop: 'places', title: 'card', frame: 'card', trail: 'effects', finisher: 'finisher', board: 'board' }[type]) });
Style.init({ store, save, equip });
Style.bind();
async function boot() {
  applyLook();
  window.caches?.keys().then(keys => keys.filter(k => k.startsWith('webllm')).forEach(k => caches.delete(k)));
  history.replaceState({ name: 'home' }, '');
  stats(); show('home');
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.warn);
  try {
    const res = await fetch('puzzles.json');
    if (!res.ok) throw new Error(res.status);
    pack = await res.json();
  } catch {
    V.home('Puzzles did not load. Check that puzzles.json is next to index.html, then reload.');
    return;
  }
  if (screen !== 'game') draw(screen);
  engine.start().catch(console.error);
}
boot();
