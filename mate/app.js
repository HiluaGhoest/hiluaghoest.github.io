import * as X from './explain.js';
import { Engine } from './engine.js';
import * as speech from './speech.js';

const Chess = window.Chess;
X.setChess(Chess);
const $ = id => document.getElementById(id);
const engine = new Engine();
const DAILY = 5;
const PIECE_SETS = { cburnett: 'Classic', staunty: 'Staunty', merida: 'Merida', chessnut: 'Chessnut', maestro: 'Maestro',
  california: 'California', fantasy: 'Fantasy', celtic: 'Celtic', spatial: 'Spatial', rhosgfx: 'RhosGFX', papercut: 'Papercut', pixel: 'Pixel' };
const MODES = [
  ['shuffle', 'Shuffle'], ['mateIn1', 'Mate in 1'], ['mateIn2', 'Mate in 2'], ['mateIn3', 'Mate in 3'],
  ['fork', 'Fork'], ['pin', 'Pin'], ['skewer', 'Skewer'], ['discoveredAttack', 'Discovered attack'],
  ['hangingPiece', 'Hanging piece'], ['deflection', 'Deflection'], ['attraction', 'Attraction'],
  ['sacrifice', 'Sacrifice'], ['quietMove', 'Quiet move'], ['endgame', 'Endgame'],
];

/* ---------- saved progress ---------- */
const store = { mode: 'shuffle', streak: 0, solved: 0, rating: 800, day: '', today: 0, sound: true, speak: false, theme: 'system', board: 'lavender', light: '#e9e8f8', dark: '#8f88c9', pieces: 'cburnett', voiceName: '', rate: 1, pitch: 1, seen: [] };
try { Object.assign(store, JSON.parse(localStorage.getItem('mate2') || '{}')); } catch {}
if (!MODES.some(m => m[0] === store.mode)) store.mode = 'shuffle';
const seen = new Set(store.seen);
function save() {
  store.seen = [...seen].slice(-6000);
  try { localStorage.setItem('mate2', JSON.stringify(store)); } catch {}
}
const today = () => new Date().toLocaleDateString('en-CA');
function rollDay() { if (store.day !== today()) { store.day = today(); store.today = 0; } }

/* ---------- state ---------- */
let pack = null, all = null;
let puzzle, game, step, line;            // line = the solution moves, solver first
let state = 'loading';                   // solve | busy | review | done
let selected = null, lastMove = null, hintLevel = 0, failed = false, arrows = [], arrowKind = '';
let scoredId = null, solvedOnce = false;   // Restart must not count a puzzle twice
let gen = 0;                             // bumps on every new/restarted puzzle so stale timers do nothing
const wait = ms => new Promise(r => setTimeout(r, ms));
const orientation = () => puzzle.solver;

/* ---------- sound ---------- */
let audio;
function tone(f, d, type = 'triangle', gain = .15, when = 0) {
  if (!store.sound) return;
  try {
    audio ||= new AudioContext();
    const t = audio.currentTime + when, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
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
function render(pop) {
  const flip = orientation() === 'b', board = game.board();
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
    if (hintLevel >= 2 && state === 'solve' && sq === line[step].slice(0, 2)) cls.push('hinted');
    const target = legal.find(m => m.to === sq);
    if (target) cls.push(target.captured ? 'cap' : 'dot');
    if (sq === pop) cls.push('pop');
    html += `<button class="${cls.join(' ')}" data-sq="${sq}" aria-label="${sq}${p ? ' ' + (p.color === 'w' ? 'white ' : 'black ') + X.NAME[p.type] : ''}">`
      + (p ? PIECE(p.color, p.type) : '')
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
    const arrived = Object.keys(now).filter(s => drawn[s] !== now[s]);
    for (const to of arrived) {
      // same piece first; otherwise a pawn that promoted (or a promotion being undone)
      let i = left.findIndex(s => drawn[s] === now[to]);
      if (i < 0) i = left.findIndex(s => drawn[s][0] === now[to][0] && (drawn[s][1] === 'p' || now[to][1] === 'p'));
      if (i < 0) continue;
      const [from] = left.splice(i, 1);
      slides = slides.filter(x => x.to !== to);
      slides.push({ from, to, start: performance.now() });
    }
  }
  drawn = now;
  // the board is rebuilt often, so running slides resume where they were
  slides = slides.filter(x => performance.now() - x.start < SLIDE);
  for (const x of slides) {
    const a = $('board').querySelector(`[data-sq="${x.from}"]`), b = $('board').querySelector(`[data-sq="${x.to}"]`);
    const img = b?.querySelector('img');
    if (!img) continue;
    const dx = a.offsetLeft - b.offsetLeft, dy = a.offsetTop - b.offsetTop;
    b.style.zIndex = 2;
    img.animate([{ transform: `translate(${dx / img.offsetWidth * 100}%, ${dy / img.offsetHeight * 100}%)` }, { transform: 'none' }],
      { duration: SLIDE, easing: 'ease-in-out' }).currentTime = performance.now() - x.start;
  }
}
function drawArrows() {
  const flip = orientation() === 'b';
  const pt = s => {
    const c = 'abcdefgh'.indexOf(s[0]), r = 8 - +s[1];
    return [(flip ? 7 - c : c) + .5, (flip ? 7 - r : r) + .5];
  };
  $('arrows').setAttribute('class', arrowKind);
  $('arrows').innerHTML = arrows.map(([a, b]) => {
    const [x1, y1] = pt(a), [x2, y2] = pt(b), an = Math.atan2(y2 - y1, x2 - x1);
    const at = (d, side) => `${x2 - d * Math.cos(an) - side * Math.sin(an)},${y2 - d * Math.sin(an) + side * Math.cos(an)}`;
    return `<line x1="${x1}" y1="${y1}" x2="${x2 - .3 * Math.cos(an)}" y2="${y2 - .3 * Math.sin(an)}"/><polygon points="${at(.02, 0)} ${at(.42, .24)} ${at(.42, -.24)}"/>`;
  }).join('');
}

/* ---------- coach ---------- */
function say(title, sentences, { mood = 'idle', voice = false } = {}) {
  const facts = [].concat(sentences).join(' ');
  $('title').textContent = title;
  $('say').textContent = facts;
  $('after').hidden = true;
  $('mascot').dataset.mood = mood;
  $('bubble').className = 'bubble ' + (mood === 'good' || mood === 'bad' ? mood : '');
  for (const id of ['lineBtn', 'answerBtn']) $(id).hidden = true;
  $('readBtn').hidden = !speech.supported();
  speech.stop();
  note('');
  if (voice && store.speak) read(`${title}. ${facts}`);
}
function note(text) { $('note').textContent = text; $('note').hidden = !text; }
const read = text => speech.speak(text, { voice: store.voiceName, rate: store.rate, pitch: store.pitch, onProblem: speechProblem });
function speechProblem(text) {
  note(text);
  $('speechNote').textContent = text;
  $('speechNote').hidden = false;
}
// Reads whatever is in the bubble right now.
$('readBtn').onclick = () => read(
  [$('title').textContent, $('say').textContent, $('after').hidden ? '' : $('after').textContent].join('. '));
function after(text) { $('after').textContent = text; $('after').hidden = false; }

function setButtons() {
  $('hint').disabled = state !== 'solve';
  $('reset').disabled = state === 'loading';
  $('main').disabled = state === 'loading';
  $('main').textContent = state === 'review' ? 'Try again' : state === 'done' ? 'Next puzzle' : 'Skip puzzle';
}
function stats() {
  rollDay();
  $('streak').textContent = store.streak;
  const n = Math.min(store.today, DAILY);
  $('goalFill').style.width = (n / DAILY * 100) + '%';
  $('goalText').textContent = store.today >= DAILY ? `Daily goal done (${store.today})` : `${n} of ${DAILY} today`;
  $('goal').setAttribute('aria-label', $('goalText').textContent);
}

/* ---------- puzzles ---------- */
function pick() {
  const pool = store.mode === 'shuffle' ? (all ||= Object.values(pack).flat()) : pack[store.mode];
  for (const width of [100, 250, 600, 4000]) {
    const near = pool.filter(p => Math.abs(p[3] - store.rating) <= width && !seen.has(p[0]));
    if (near.length >= 5) return near[Math.floor(Math.random() * near.length)];
  }
  seen.clear();
  return pool[Math.floor(Math.random() * pool.length)];
}
async function start(raw) {
  const mine = ++gen;
  const [id, fen, moves, rating, themes] = raw;
  const [setup, ...solution] = moves.split(' ');
  game = new Chess(fen);
  puzzle = { raw, id, rating, themes: themes.split(' '), solution, solver: game.turn() === 'w' ? 'b' : 'w' };
  line = solution.slice();
  if (id !== scoredId) { scoredId = id; failed = false; solvedOnce = false; }
  step = 0; selected = null; lastMove = null; hintLevel = 0; arrows = []; state = 'busy';
  drawn = null; slides = [];
  $('promo').hidden = true;
  const side = puzzle.solver === 'w' ? 'White' : 'Black';
  const mate = puzzle.themes.includes('mate') ? Math.ceil(solution.length / 2) : 0;
  puzzle.mate = mate;
  $('turn').textContent = `${side} to move`;
  $('meta').textContent = `Rated ${rating}`;
  say(mate ? `Find mate in ${mate}` : 'Find the best move', `Watch what ${side === 'White' ? 'Black' : 'White'} just did, then answer it.`);
  setButtons(); stats(); render();
  await wait(550);
  if (mine !== gen) return;
  lastMove = game.move(X.toMove(setup));
  sfx.move(lastMove);
  say(mate ? `Find mate in ${mate}` : 'Find the best move', `They played ${lastMove.san}. You play ${side}.`);
  puzzle.startFen = game.fen();
  state = 'solve'; setButtons(); render(lastMove.to);
}
function next() {
  const p = pick();
  seen.add(p[0]); save();
  start(p);
}

function markFailed() {
  if (failed || solvedOnce) return;
  failed = true;
  store.streak = 0;
  rate(0);
  save(); stats();
}
function rate(result) {
  const expected = 1 / (1 + 10 ** ((puzzle.rating - store.rating) / 400));
  store.rating = Math.round(Math.max(400, Math.min(2800, store.rating + 32 * (result - expected))));
}

/* ---------- moving ---------- */
async function attempt(mv) {
  const mine = gen, fenBefore = game.fen(), previous = lastMove;
  const played = game.move(mv);
  const uci = X.uciOf(played);
  selected = null; lastMove = played; arrows = []; state = 'busy';
  setButtons(); render(played.to); sfx.move(played);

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
    verdict = { kind: 'miss', san: played.san, sentences: ['The engine could not start, so I cannot explain this one. Reload the app and try again.'], line: [], arrows: [] };
  }

  if (verdict.kind === 'also-mate') {      // a different mate of the same length counts
    line = [...line.slice(0, step), uci, ...verdict.line];
    return correct(fenBefore, line.slice(step), mine);
  }
  const penalty = verdict.kind !== 'good';
  if (penalty) { markFailed(); sfx.bad(); }
  state = 'review';
  puzzle.review = { fenBefore, previous, line: verdict.line, fen: game.fen(), arrows: verdict.arrows };
  arrows = verdict.arrows; arrowKind = 'bad';
  const title = verdict.kind === 'good' ? `${verdict.san} is good, but not the one`
    : verdict.kind === 'blunder' ? `${verdict.san} drops material` : `${verdict.san} is not it`;
  say(title, verdict.sentences, { mood: penalty ? 'bad' : 'idle', voice: true });
  $('lineBtn').hidden = !verdict.line.length;
  $('answerBtn').hidden = !penalty;
  setButtons(); render();
}

async function correct(fenBefore, rest, mine) {
  const info = X.explainCorrect(fenBefore, rest);
  arrows = info.arrows.slice(0, 5); arrowKind = 'good';
  step++;
  const solved = step >= line.length || game.in_checkmate();
  if (solved) {
    state = 'done';
    if (!solvedOnce) {
      solvedOnce = true;
      store.solved++; rollDay(); store.today++;
      if (!failed) { store.streak++; rate(1); }
      save(); stats();
    }
    sfx.win();
  } else sfx.good();
  say(solved ? `Solved with ${info.san}` : `${info.san} is right`, info.sentences, { mood: 'good', voice: true });
  setButtons(); render();
  if (solved) return;

  await wait(1100);
  if (mine !== gen) return;
  lastMove = game.move(X.toMove(line[step++]));
  arrows = []; hintLevel = 0; state = 'solve';
  sfx.move(lastMove);
  after(`They answered ${lastMove.san}. Your move.`);
  setButtons(); render(lastMove.to);
}

function retry() {
  const r = puzzle.review;
  gen++;
  game = new Chess(r.fenBefore);
  lastMove = r.previous; arrows = []; selected = null; state = 'solve';
  say('Your move', 'Have another go. Hint gives you a nudge.');
  setButtons(); render();
}

// Plays the engine's line on the board, one move at a time.
async function showLine() {
  const r = puzzle.review, mine = ++gen;
  const g = new Chess(r.fen);
  $('lineBtn').disabled = true;
  const shown = game;
  game = g; arrows = []; render();
  for (const u of r.line) {
    await wait(850);
    if (mine !== gen) return ($('lineBtn').disabled = false);
    lastMove = g.move(X.toMove(u));
    sfx.move(lastMove);
    render(lastMove.to);
  }
  await wait(1400);
  $('lineBtn').disabled = false;
  if (mine !== gen) return;
  game = shown; lastMove = null; arrows = r.arrows; render();
}

function showAnswer() {
  retry();
  markFailed();
  hintLevel = 3;
  const m = new Chess(game.fen()).move(X.toMove(line[step]));
  arrows = [[m.from, m.to]]; arrowKind = '';
  say(`The move is ${m.san}`, 'Play it and I will explain why it works.');
  render();
}

function hint() {
  if (state !== 'solve') return;
  hintLevel = Math.min(3, hintLevel + 1);
  const u = line[step], piece = game.get(u.slice(0, 2));
  const idea = X.ideaFor(puzzle.themes);
  if (hintLevel === 1) say(`Think: ${idea.name}`, idea.tip);
  if (hintLevel === 2) say(`Use your ${X.NAME[piece.type]}`, `It is the one on ${u.slice(0, 2)}. Where does it want to go?`);
  if (hintLevel === 3) { arrows = [[u.slice(0, 2), u.slice(2, 4)]]; arrowKind = ''; say('Here it is', `Move your ${X.NAME[piece.type]} to ${u.slice(2, 4)}.`); }
  render();
}

function choosePromotion(moves) {
  const box = $('promo');
  box.innerHTML = moves.map((m, i) => `<button data-i="${i}" aria-label="Promote to ${X.NAME[m.promotion]}">${PIECE(puzzle.solver, m.promotion)}</button>`).join('');
  box.hidden = false;
  box.onclick = e => {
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
// Tap a piece then a square, or drag from one to the other.
let downSq = null;
$('board').addEventListener('pointerdown', e => {
  const sq = e.target.closest('.sq')?.dataset.sq;
  if (!sq || state !== 'solve') return;
  if (selected && moveTo(sq)) return;
  const p = game.get(sq);
  selected = p && p.color === game.turn() ? sq : null;
  downSq = selected;
  render();
});
document.addEventListener('pointerup', e => {
  if (!downSq || state !== 'solve') return;
  const sq = document.elementFromPoint(e.clientX, e.clientY)?.closest('.sq')?.dataset.sq;
  if (sq && sq !== downSq && selected === downSq) moveTo(sq);
  downSq = null;
});
// Keyboard activation (pointer input is handled above).
$('board').addEventListener('click', e => {
  if (e.detail !== 0 || state !== 'solve') return;
  const sq = e.target.closest('.sq')?.dataset.sq;
  if (!sq || (selected && moveTo(sq))) return;
  selected = game.get(sq)?.color === game.turn() ? sq : null;
  render();
  $('board').querySelector(`[data-sq="${sq}"]`)?.focus();
});

$('hint').onclick = hint;
$('reset').onclick = () => start(puzzle.raw);
$('main').onclick = () => (state === 'review' ? retry() : next());
$('lineBtn').onclick = showLine;
$('answerBtn').onclick = showAnswer;

/* ---------- topics and settings ---------- */
const modeName = () => MODES.find(m => m[0] === store.mode)[1];
$('topicsBtn').onclick = () => {
  $('topicList').innerHTML = MODES.map(([k, n]) => `<button class="btn ghost ${k === store.mode ? 'on' : ''}" data-k="${k}">${n}</button>`).join('');
  $('topics').showModal();
  paintBars();
};
$('topics').onclick = e => {
  const k = e.target.dataset.k;
  if (k || e.target === $('topics')) $('topics').close();
  if (k && pack) { store.mode = k; $('topicName').textContent = modeName(); save(); next(); }
};

/* ---------- appearance ---------- */
const BOARDS = {
  lavender: ['Lavender', '#e9e8f8', '#8f88c9'], green: ['Green', '#ebecd0', '#739552'],
  brown: ['Brown', '#f0d9b5', '#b58863'], blue: ['Blue', '#dee3e6', '#788fa8'],
  grey: ['Grey', '#dcdcdc', '#8b8b8b'], custom: ['Custom'],
};
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function applyLook() {
  const dark = store.theme === 'dark' || (store.theme === 'system' && darkQuery.matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  const [, light, deep] = BOARDS[store.board] || BOARDS.lavender;
  root.style.setProperty('--sq-l', light || store.light);
  root.style.setProperty('--sq-d', deep || store.dark);
  paintBars();
}
// Status and navigation bars are outside the page, so the dialog backdrop cannot dim them.
function paintBars() {
  const root = document.documentElement, dark = root.dataset.theme === 'dark';
  const open = !!document.querySelector('dialog[open]');
  root.classList.toggle('modal', open);
  document.querySelector('meta[name=theme-color]').content = open ? (dark ? '#1e1c3d' : '#757490') : (dark ? '#16152a' : '#eef0fb');
}
darkQuery.onchange = applyLook;
for (const id of ['topics', 'settings']) $(id).addEventListener('close', paintBars);
function fillSettings() {
  $('theme').value = store.theme;
  $('boardStyle').innerHTML = Object.entries(BOARDS).map(([k, b]) => `<option value="${k}">${b[0]}</option>`).join('');
  $('boardStyle').value = store.board;
  $('pieceSet').innerHTML = Object.entries(PIECE_SETS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  $('pieceSet').value = store.pieces;
  $('custom').hidden = store.board !== 'custom';
  $('light').value = store.light;
  $('dark').value = store.dark;
  $('preview').innerHTML = [['b', 'n'], ['w', 'q'], ['b', 'k'], ['w', 'n']]
    .map(([c, t], i) => `<span class="sq ${i % 2 ? 'dark' : ''}">${PIECE(c, t)}</span>`).join('');
  fillVoices();
}
function fillVoices() {
  const list = speech.voices();
  $('voice').innerHTML = '<option value="">Phone default</option>';
  list.forEach(v => $('voice').add(new Option(`${v.name} (${v.lang})`, speech.keyOf(v))));
  $('voice').value = list.some(v => speech.keyOf(v) === store.voiceName) ? store.voiceName : '';
  $('rate').value = store.rate;
  $('pitch').value = store.pitch;
}
if (speech.supported()) speechSynthesis.addEventListener?.('voiceschanged', fillVoices);
function setting(id, key, value = e => e.target.value) {
  $(id).onchange = e => {
    store[key] = value(e); save();
    applyLook(); fillSettings();
    if (puzzle) render();
  };
}
setting('theme', 'theme');
setting('boardStyle', 'board');
setting('pieceSet', 'pieces');
setting('light', 'light');
setting('dark', 'dark');
setting('voice', 'voiceName');
setting('rate', 'rate', e => +e.target.value);
setting('pitch', 'pitch', e => +e.target.value);
function testVoice() {
  const picked = $('voice').selectedOptions[0].textContent;
  $('speechNote').textContent = `Playing: ${picked}`;
  $('speechNote').hidden = false;
  read('Knight takes f3, check. This is how I sound.');
}
$('testVoice').onclick = testVoice;
// play a sample as soon as a voice is picked
$('voice').addEventListener('change', testVoice);

$('settingsBtn').onclick = () => {
  $('sound').checked = store.sound;
  $('speak').checked = store.speak;
  $('speak').disabled = !speech.supported();
  fillSettings();
  $('offline').textContent = navigator.serviceWorker?.controller
    ? 'Saved on this device. You can use it without internet.'
    : 'Not saved yet. Open the app once over https while online.';
  $('settings').showModal();
  paintBars();
};
$('sound').onchange = e => { store.sound = e.target.checked; save(); };
$('speak').onchange = e => {
  store.speak = e.target.checked; save();
  $('speechNote').hidden = true;
  if (store.speak) read('I will read my explanations out loud.');
  else speech.stop();
};

/* ---------- boot ---------- */
async function boot() {
  applyLook();
  // The AI model was removed: give back the space it took.
  window.caches?.keys().then(keys => keys.filter(k => k.startsWith('webllm')).forEach(k => caches.delete(k)));
  $('topicName').textContent = modeName();
  stats(); setButtons();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.warn);
  try {
    const res = await fetch('puzzles.json');
    if (!res.ok) throw new Error(res.status);
    pack = await res.json();
  } catch {
    say('Puzzles did not load', 'Check that puzzles.json is next to index.html, then reload.', { mood: 'bad' });
    return;
  }
  next();
  engine.start().catch(console.error);
}
boot();
