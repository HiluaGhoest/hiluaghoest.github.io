import * as X from './explain.js';
import * as P from './progress.js';
import * as R from './rewards.js';
import { Engine } from './engine.js';
import * as speech from './speech.js';

const Chess = window.Chess;
X.setChess(Chess);
const $ = id => document.getElementById(id);
const engine = new Engine();
const MODES = [['shuffle', 'Shuffle'], ...Object.entries(P.THEMES)];
const PIECE_SETS = { cburnett: 'Classic', staunty: 'Staunty', merida: 'Merida', chessnut: 'Chessnut', maestro: 'Maestro',
  california: 'California', fantasy: 'Fantasy', celtic: 'Celtic', spatial: 'Spatial', rhosgfx: 'RhosGFX', papercut: 'Papercut', pixel: 'Pixel',
  totoy: 'Totoy', 'kiwen-suwi': 'Kiwen-Suwi', cardinal: 'Cardinal', gioco: 'Gioco', horsey: 'Horsey', shapes: 'Shapes' };

let store;
try { store = P.load(localStorage.getItem('mate2')); } catch { store = P.load(null); }
if (!MODES.some(m => m[0] === store.mode)) store.mode = 'shuffle';
const seen = new Set(store.seen);
// Anyone already using custom colors keeps them.
store.kept ||= store.board === 'custom' ? ['board:custom'] : [];
store.bestStreak = Math.max(store.bestStreak, store.streak);
R.award(store, P.dayOf());
function save() {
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
let audio;
function tone(f, d, type = 'triangle', gain = .15, when = 0) {
  if (!store.sound) return;
  try {
    audio ||= new AudioContext();
    const t = audio.currentTime + when, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(gain * store.volume * 1.4, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d);
  } catch {}
}
const sfx = {
  move: m => m?.captured ? tone(120, .14, 'square', .1) : tone(180, .09, 'triangle', .22),
  good: () => [660, 880].forEach((f, i) => tone(f, .18, 'sine', .18, i * .09)),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .3, 'triangle', .16, i * .1)),
  bad: () => tone(160, .22, 'sawtooth', .07),
};

/* ---------- board ---------- */
const PIECE = (c, t) => `<img src="vendor/pieces/${PIECE_SETS[store.pieces] ? store.pieces : 'cburnett'}/${c}${t.toUpperCase()}.svg" alt="" draggable="false">`;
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
  animate(board);
  drawArrows();
}
// Slides every piece that changed square since the last draw: moves, castling, take-backs.
let drawn = null, slides = [];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const SLIDE = 220;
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
    }
  }
  drawn = now;
  slides = slides.filter(x => performance.now() - x.start < SLIDE);
  for (const x of slides) {
    const a = $('board').querySelector(`[data-sq="${x.from}"]`), b = $('board').querySelector(`[data-sq="${x.to}"]`);
    const img = b?.querySelector('img');
    if (!img || !img.offsetWidth) continue;
    b.style.zIndex = 2;
    img.animate([{ transform: `translate(${(a.offsetLeft - b.offsetLeft) / img.offsetWidth * 100}%, ${(a.offsetTop - b.offsetTop) / img.offsetHeight * 100}%)` }, { transform: 'none' }],
      { duration: SLIDE, easing: 'ease-in-out' }).currentTime = performance.now() - x.start;
  }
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
function say(title, sentences, { mood = 'idle', voice = false, label = null } = {}) {
  full = [].concat(sentences);
  // the bubble shows only the key point; the rest is one tap away
  const short = full[0].length < 30 && full[1] ? `${full[0]} ${full[1]}` : full[0];
  $('title').innerHTML = (label ? badgeHtml(label) : '') + '<span></span>';
  $('title').lastChild.textContent = title;
  $('say').textContent = short;
  $('after').hidden = true;
  $('mascot').dataset.mood = mood;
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
  $('goalText').textContent = store.today >= store.goal ? `Goal done (${store.today})` : `${n} of ${store.goal}`;
  $('goal').setAttribute('aria-label', `Daily goal: ${$('goalText').textContent}`);
}

/* ---------- screens ---------- */
function show(name) {
  screen = name;
  for (const id of ['home', 'game', 'insights', 'path', 'awards']) $(id).hidden = id !== name;
  if (name !== 'game') {
    gen++; speech.stop(); $('sheet').hidden = true; $('promo').hidden = true;
    if (puzzle) setState(state === 'done' ? 'done' : 'busy');
  }
  if (name === 'home') home();
  if (name === 'insights') insights();
  if (name === 'path') pathScreen();
  if (name === 'awards') awardsScreen();
}
function go(name) { history.pushState({ name }, ''); show(name); }
addEventListener('popstate', e => show(['insights', 'path', 'awards'].includes(e.state?.name) ? e.state.name : 'home'));
document.querySelectorAll('.back').forEach(b => (b.onclick = () => history.back()));

// New game modes are added here.
const GAMES = [
  { main: true, title: 'Puzzles', text: () => `Practicing: ${modeName()}. Tap to play.`, open: () => play('puzzles') },
  { title: 'Change topic', text: () => 'Mates, forks, pins, endgames and more', open: () => openTopics() },
  { title: 'Retry your mistakes', open: () => play('mistakes'),
    text: () => { const n = Object.keys(store.mistakes).length, d = P.due(store).length; return n ? `${d} due today, ${n} saved` : 'Puzzles you miss are saved here'; } },
  { title: 'Skill path', open: () => go('path'),
    text: () => { const n = R.nextUnlock(store); return n ? `Next: ${n.name}, ${n.xp - store.xp} XP to go` : 'Everything unlocked'; } },
  { title: 'Achievements', open: () => go('awards'), text: () => `${Object.keys(store.awards).length} of ${R.ACHIEVEMENTS.length} earned` },
  { title: 'Insights', text: () => 'Ratings, streaks and your weak spots', open: () => go('insights') },
];
function home() {
  P.rollDay(store);
  const back = P.due(store).length, left = store.goal - store.today, lv = P.level(store.xp);
  $('greet').textContent = !pack ? 'Loading puzzles…'
    : back ? `${back} missed ${back === 1 ? 'puzzle is' : 'puzzles are'} back today. Give ${back === 1 ? 'it' : 'them'} another go.`
    : left > 0 ? `${left} more ${left === 1 ? 'puzzle' : 'puzzles'} to reach today’s goal.` : 'Daily goal done. Anything extra is a bonus.';
  $('hDay').textContent = store.dayStreak;
  $('hStreak').textContent = store.streak;
  $('hLevel').textContent = lv.level;
  $('hXp').textContent = `level, ${lv.into}/${lv.need} XP`;
  $('hGoalText').textContent = `Today: ${store.today} of ${store.goal}`;
  $('hGoalFill').style.width = Math.min(100, store.today / store.goal * 100) + '%';
  $('quests').innerHTML = '<strong>Today’s quests</strong>' + R.quests(store, P.dayOf()).map(q =>
    `<div class="quest${q.done ? ' done' : ''}"><div><span>${q.done ? '✓ ' : ''}${q.text}</span><b>${q.done ? 'Done' : `${q.n}/${q.goal}`}</b></div>
     <span class="meter"><i style="width:${q.n / q.goal * 100}%"></i></span><small>+${q.xp} XP</small></div>`).join('');
  save();
  const cards = GAMES.map(g => {
    const b = document.createElement('button');
    b.className = 'card' + (g.main ? ' main' : '');
    b.append(Object.assign(document.createElement('strong'), { textContent: g.title }),
      Object.assign(document.createElement('small'), { textContent: g.text() }));
    b.onclick = g.open;
    return b;
  });
  $('play').replaceChildren(cards[0]);
  $('games').replaceChildren(...cards.slice(1));
}
function pathScreen() {
  const next = R.nextUnlock(store);
  const stop = (name, detail, cls) => `<li class="${cls}"><i></i><div><strong>${name}</strong><small>${detail}</small></div></li>`;
  $('pathBody').innerHTML = `<p class="greet">You have ${store.xp} XP. Solve puzzles and finish quests to move down the path.</p><ol class="path">`
    + stop('The basics', 'Every puzzle topic, plus the boards, textures and pieces you already had', 'open')
    + R.PATH.map(p => {
      const locked = R.lockedAt(store, p.type, p.key);
      const kind = p.type === 'board' ? 'Board' : p.type === 'texture' ? 'Board texture' : 'Piece set';
      return stop(p.name, locked ? `${kind}, at ${p.xp} XP` : `${kind}, unlocked`, locked ? (p === next ? 'next' : 'locked') : 'open');
    }).join('') + '</ol>';
}
function awardsScreen() {
  $('awardsBody').innerHTML = R.ACHIEVEMENTS.map(a => {
    const got = store.awards[a.id], n = got ? a.goal : Math.min(a.goal, a.value(store));
    return `<div class="theme${got ? ' got' : ''}"><div><strong>${got ? '🏅 ' : ''}${a.name}</strong><span>${n}/${a.goal}</span></div>
      <small>${a.text}</small><span class="meter"><i style="width:${n / a.goal * 100}%"></i></span></div>`;
  }).join('');
}
function insights() {
  P.rollDay(store);
  const tile = (value, name) => `<div class="tile"><b>${value}</b><span>${name}</span></div>`;
  const themes = Object.entries(store.stats).map(([k, x]) => ({ name: P.THEMES[k], ...P.summary(x), x }))
    .sort((a, b) => b.tried - a.tried);
  $('insightsBody').innerHTML = `<div class="tiles">${tile(store.rating, 'puzzle rating (estimate)')}
    <div class="tile"><input id="realRating" type="number" inputmode="numeric" min="0" max="3500" placeholder="—"><span>your real rating (tap to set)</span></div>
    ${tile(store.solved, 'puzzles solved')}${tile(store.dayStreak, 'day streak')}${tile(store.bestDayStreak, 'best day streak')}${tile(store.streak, 'puzzle streak')}</div>`
    + (themes.length ? themes.map(t => `<div class="theme"><div><strong>${t.name}</strong><span>${t.mastery}</span></div>
      <span class="meter"><i style="width:${t.accuracy * 100}%"></i></span>
      <small>${t.tried} tried: ${t.x.right} right first time, ${t.x.wrong} wrong (${Math.round(t.accuracy * 100)}%)</small>
      <small>${t.common ? 'Most common mistake: ' + t.common : 'No mistakes yet'}</small></div>`).join('')
      : '<p class="greet">Solve a few puzzles and your strengths and weak spots will show up here.</p>');
  $('realRating').value = store.realRating;
  $('realRating').onchange = e => {
    const v = Math.round(+e.target.value);
    store.realRating = v > 0 && v <= 3500 ? v : '';
    e.target.value = store.realRating; save();
  };
}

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
  drawn = null; slides = []; autoHeld = false;
  $('promo').hidden = true;
  const side = puzzle.solver === 'w' ? 'White' : 'Black';
  puzzle.mate = puzzle.themes.includes('mate') ? solverMoves() : 0;
  const task = puzzle.mate ? `Find mate in ${puzzle.mate}` : 'Find the best move';
  $('turn').textContent = `${side} to move`;
  $('meta').textContent = `Rated ${rating}`;
  const intro = puzzle.returning ? 'You missed this one before. Second chance! ' : puzzle.review ? 'From your mistakes. ' : '';
  say(task, `${intro}Watch their last move.`);
  setState('busy'); stats(); render();
  await wait(550);
  if (mine !== gen) return;
  lastMove = game.move(X.toMove(setup));
  sfx.move(lastMove);
  say(task, `${intro}They played ${lastMove.san}. You play ${side}.`);
  setState('solve'); render(lastMove.to);
}
function play(name) {
  if (!pack) return;
  if (name === 'mistakes' && !Object.keys(store.mistakes).length) {
    $('greet').textContent = 'No mistakes saved yet. Any puzzle you miss from now on will appear here.';
    return;
  }
  session = name;
  $('topicsBtn').hidden = name !== 'puzzles';
  $('topicName').textContent = modeName();
  go('game');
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
  save(); stats(); showTimer();
}
// Returns a line about what the solve was worth.
function reward() {
  if (puzzle.solvedOnce) return '';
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
  for (const u of R.crossed(startXp, store.xp)) text += ` Unlocked: ${u.name}!`;
  for (const a of R.award(store, P.dayOf())) text += ` Achievement: ${a.name}!`;
  save(); stats();
  return text;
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
  say(`${verdict.san}: ${X.BADGES[label][1].toLowerCase()}`, verdict.sentences, { mood: penalty ? 'bad' : 'idle', voice: true, label });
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
  let worth = '';
  if (solved) { setState('done'); worth = reward(); sfx.win(); } else sfx.good();
  say(solved ? `${info.san}: solved` : `${info.san}: ${X.BADGES[label][1].toLowerCase()}`, info.sentences, { mood: 'good', voice: true, label });
  if (worth) after(worth);
  setButtons(); render();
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
  say(`The move is ${m.san}`, 'Play it and I will explain why it works.');
  render();
}
function hint() {
  if (state !== 'solve') return;
  puzzle.hinted = true; showTimer();
  hintLevel = Math.min(3, hintLevel + 1);
  const u = line[step], piece = game.get(u.slice(0, 2)), idea = X.ideaFor(puzzle.themes);
  if (hintLevel === 1) say(`Think: ${idea.name}`, idea.tip);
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

/* ---------- topics ---------- */
const modeName = () => MODES.find(m => m[0] === store.mode)[1];
function openTopics() {
  $('topicList').innerHTML = MODES.map(([k, n]) => `<button class="btn ghost ${k === store.mode ? 'on' : ''}" data-k="${k}">${n}</button>`).join('');
  $('topics').showModal();
  paintBars();
}
$('topicsBtn').onclick = openTopics;
$('topics').onclick = e => {
  const k = e.target.dataset.k;
  if (k || e.target === $('topics')) $('topics').close();
  if (!k || !pack) return;
  store.mode = k; save();
  $('topicName').textContent = modeName();
  if (screen === 'game') next();
  else { puzzle = null; play('puzzles'); }
};

/* ---------- appearance ---------- */
const BOARDS = {
  lavender: ['Lavender', '#e9e8f8', '#8f88c9'], green: ['Green', '#ebecd0', '#739552'],
  brown: ['Brown', '#f0d9b5', '#b58863'], blue: ['Blue', '#dee3e6', '#788fa8'],
  grey: ['Grey', '#dcdcdc', '#8b8b8b'], midnight: ['Midnight', '#9aa7c7', '#3d4a73'], coral: ['Coral', '#fde3d8', '#d9806a'],
  mint: ['Mint', '#e3f5ea', '#5fae8a'], custom: ['Custom'],
};
// Textures are generated here and layered over whichever colors are chosen.
const noise = (freq, octaves, tint, strength, cut) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 ${tint} 0 0 0 0 ${tint} 0 0 0 0 ${tint} ${strength} 0 0 0 ${cut}"/></filter><rect width="320" height="320" filter="url(#f)"/></svg>`)}")`;
const TEXTURES = {
  none: ['Flat', 'linear-gradient(transparent,transparent)'],
  wood: ['Wood', noise('0.008 0.2', 3, 0, .9, -.3)],
  marble: ['Marble', noise('0.018', 5, 1, 2.6, -1.2)],
  stone: ['Stone', noise('0.35', 3, 0, 1.3, -.5)],
  paper: ['Paper', noise('0.9', 2, 1, 1.1, -.35)],
  fabric: ['Fabric', 'repeating-linear-gradient(45deg,rgba(0,0,0,.1) 0 2px,transparent 2px 5px),repeating-linear-gradient(-45deg,rgba(255,255,255,.14) 0 2px,transparent 2px 5px)'],
  stripes: ['Stripes', 'repeating-linear-gradient(90deg,rgba(0,0,0,.12) 0 3px,transparent 3px 8px)'],
  checks: ['Checks', 'repeating-linear-gradient(0deg,rgba(0,0,0,.1) 0 6px,transparent 6px 12px),repeating-linear-gradient(90deg,rgba(255,255,255,.16) 0 6px,transparent 6px 12px)'],
  ripples: ['Ripples', 'repeating-radial-gradient(circle at 30% 30%,rgba(255,255,255,.18) 0 3px,transparent 3px 11px)'],
};
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function applyLook() {
  const dark = store.theme === 'dark' || (store.theme === 'system' && darkQuery.matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  const [, light, deep] = BOARDS[store.board] || BOARDS.lavender;
  root.style.setProperty('--sq-l', light || store.light);
  root.style.setProperty('--sq-d', deep || store.dark);
  root.style.setProperty('--tex', (TEXTURES[store.texture] || TEXTURES.none)[1]);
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
const options = (id, entries, value) => {
  $(id).replaceChildren(...entries.map(([k, n, at]) => {
    const o = new Option(at ? `🔒 ${n} (${at} XP)` : n, k);
    o.disabled = !!at;
    return o;
  }));
  $(id).value = value;
};
function fillSettings() {
  options('dailyGoal', [...new Set([1, 3, 5, 10, 15, 20, 30, 50])].map(n => [n, `${n} ${n === 1 ? 'puzzle' : 'puzzles'}`]), store.goal);
  $('autoNext').checked = store.autoNext;
  $('sound').checked = store.sound;
  $('volume').value = store.volume;
  $('speak').checked = store.speak;
  $('speak').disabled = !speech.supported();
  $('theme').value = store.theme;
  options('boardStyle', Object.entries(BOARDS).map(([k, b]) => [k, b[0], R.lockedAt(store, 'board', k)]), store.board);
  options('texture', Object.entries(TEXTURES).map(([k, t]) => [k, t[0], R.lockedAt(store, 'texture', k)]), store.texture);
  options('pieceSet', Object.entries(PIECE_SETS).map(([k, n]) => [k, n, R.lockedAt(store, 'pieces', k)]), store.pieces);
  $('custom').hidden = store.board !== 'custom';
  $('light').value = store.light;
  $('dark').value = store.dark;
  $('preview').innerHTML = [['b', 'n'], ['w', 'q'], ['b', 'k'], ['w', 'n']]
    .map(([c, t], i) => `<span class="sq ${i % 2 ? 'dark' : ''}" style="--pos:${i * 33.3}% 0">${PIECE(c, t)}</span>`).join('');
  fillVoices();
}
function fillVoices() {
  const list = speech.voices();
  options('voice', [['', 'Phone default'], ...list.map(v => [speech.keyOf(v), `${v.name} (${v.lang})`])],
    list.some(v => speech.keyOf(v) === store.voiceName) ? store.voiceName : '');
  $('rate').value = store.rate;
}
if (speech.supported()) speechSynthesis.addEventListener?.('voiceschanged', fillVoices);
function setting(id, key, value = e => e.target.value, then) {
  $(id).onchange = e => {
    store[key] = value(e); save();
    applyLook(); fillSettings(); stats();
    if (screen === 'home') home();
    if (puzzle && screen === 'game') render();
    then?.();
  };
}
const checked = e => e.target.checked, number = e => +e.target.value;
setting('dailyGoal', 'goal', number);
setting('autoNext', 'autoNext', checked);
setting('sound', 'sound', checked, () => sfx.good());
setting('volume', 'volume', number, () => sfx.good());
setting('speak', 'speak', checked, () => (store.speak ? read('I will read my explanations out loud.') : speech.stop()));
function testVoice() {
  $('speechNote').textContent = `Playing: ${$('voice').selectedOptions[0].textContent}`;
  $('speechNote').hidden = false;
  read('Knight takes f3, check. This is how I sound.');
}
setting('voice', 'voiceName', undefined, testVoice);
setting('rate', 'rate', number);
$('testVoice').onclick = testVoice;
setting('theme', 'theme');
setting('boardStyle', 'board');
setting('texture', 'texture');
setting('pieceSet', 'pieces');
setting('light', 'light');
setting('dark', 'dark');
for (const id of ['topics', 'settings']) $(id).addEventListener('close', paintBars);
function openSettings() {
  autoHeld = true;
  fillSettings();
  $('offline').textContent = navigator.serviceWorker?.controller
    ? 'Saved on this device. You can use it without internet.'
    : 'Not saved yet. Open the app once over https while online.';
  $('settings').showModal();
  paintBars();
}
document.querySelectorAll('.openSettings').forEach(b => (b.onclick = openSettings));

/* ---------- boot ---------- */
async function boot() {
  applyLook();
  window.caches?.keys().then(keys => keys.filter(k => k.startsWith('webllm')).forEach(k => caches.delete(k)));
  history.replaceState({ name: 'home' }, '');
  stats(); home();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.warn);
  try {
    const res = await fetch('puzzles.json');
    if (!res.ok) throw new Error(res.status);
    pack = await res.json();
  } catch {
    $('greet').textContent = 'Puzzles did not load. Check that puzzles.json is next to index.html, then reload.';
    return;
  }
  if (screen === 'home') home();
  engine.start().catch(console.error);
}
boot();
