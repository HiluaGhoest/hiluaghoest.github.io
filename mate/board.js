// The puzzle board: squares and pieces, the slide from square to square, and arrows.
// It only draws what it is given; the rules of the puzzle stay in app.js.
import { tr } from './i18n.js';
import * as X from './explain.js';
import { pieceImg } from './looks.js';
import { trail } from './effects.js';

const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const SLIDES = { slow: 440, normal: 220, fast: 110 };
let app;                                   // { store }
export const init = context => (app = context);
export const piece = (color, type) => pieceImg(app.store.pieces, color, type, app.store.finish);

// Gold and Silver catches the light: every few seconds a shine crosses one piece on the board.
setInterval(() => {
  if (app?.store.finish !== 'gold' || still.matches || document.hidden || held) return;
  const pieces = squares.map(el => el.querySelector(':scope > img')).filter(img => img && !img.getAnimations().length);
  const img = pieces[Math.random() * pieces.length | 0];
  if (!img?.offsetWidth) return;
  const shine = document.createElement('i');
  shine.className = 'glint';
  Object.assign(shine.style, { left: `${img.offsetLeft}px`, top: `${img.offsetTop}px`, width: `${img.offsetWidth}px`, height: `${img.offsetHeight}px` });
  shine.style.setProperty('--shape', `url("${img.src}")`);
  shine.onanimationend = () => shine.remove();
  img.after(shine);
}, 3800);
export const badgeHtml = key => `<i class="badge b-${key}" title="${X.BADGES[key][1]}">${X.BADGES[key][0]}</i>`;
const square = name => $('board').querySelector(`[data-sq="${name}"]`);

// Squares are built once and then only the ones that changed are touched.
let squares = [], inside = [];
function build() {
  $('board').replaceChildren();
  squares = Array.from({ length: 64 }, (_, i) => {
    const el = $('board').appendChild(document.createElement('button'));
    // each square shows a different patch of the texture
    el.style.setProperty('--pos', `${(i % 8 % 4) * 33.3}% ${((i / 8 | 0) % 4) * 33.3}%`);
    return el;
  });
  inside = [];
}
export function draw({ game, flip, selected, lastMove, marks, hint, badge, gone }) {
  if (squares[0]?.parentElement !== $('board')) build();
  const position = game.board();
  const legal = selected ? game.moves({ square: selected, verbose: true }) : [];
  for (let dr = 0; dr < 8; dr++) for (let dc = 0; dc < 8; dc++) {
    const r = flip ? 7 - dr : dr, c = flip ? 7 - dc : dc, i = dr * 8 + dc;
    const sq = 'abcdefgh'[c] + (8 - r), p = position[r][c];
    const cls = ['sq'];
    if ((r + c) % 2) cls.push('dark');
    if (lastMove && (sq === lastMove.from || sq === lastMove.to)) cls.push('last');
    if (sq === selected) cls.push('sel');
    if (p && p.type === 'k' && p.color === game.turn() && game.in_check()) cls.push('check');
    if (marks.has(sq)) cls.push('marked');
    if (sq === hint) cls.push('hinted');
    const target = legal.find(m => m.to === sq);
    if (target) cls.push(target.captured ? 'cap' : 'dot');
    // writing only what changed matters: rewriting a textured square makes the phone redraw it
    const el = squares[i], name = cls.join(' '), label = sq + (p ? ` ${tr(`${p.color === 'w' ? 'white' : 'black'} ${({ p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' })[p.type]}`)}` : '');
    if (el.className !== name) el.className = name;
    if (el.dataset.sq !== sq) el.dataset.sq = sq;
    if (el.getAttribute('aria-label') !== label) el.setAttribute('aria-label', label);
    const html = (p ? piece(p.color, p.type) : '')
      + (badge && badge.sq === sq ? badgeHtml(badge.key) : '')
      + (dc === 0 ? `<span class="coord r">${8 - r}</span>` : '')
      + (dr === 7 ? `<span class="coord f">${'abcdefgh'[c]}</span>` : '');
    if (inside[i] !== html) el.innerHTML = inside[i] = html;
    el.querySelector('img')?.classList.toggle('struck', sq === gone);
  }
  slide(position);
}

// Slides every piece that changed square since the last draw: moves, castling, take-backs.
let drawn = null, slides = [];
export function reset() { drop(); drawn = null; slides = []; landing = ''; }

// A dragged piece is lifted off the board: a bigger copy follows the finger and the square under it lights up.
let held = null, landing = '';
export function lift(from, touch) {
  drop();
  const home = square(from), img = home?.querySelector('img');
  if (!img) return;
  const size = home.offsetWidth, ghost = document.createElement('div'), ring = document.createElement('i');
  ghost.append(img.cloneNode());
  ghost.className = 'lifted'; ring.className = 'dropzone';
  ghost.style.width = ghost.style.height = `${size * .94}px`;
  ring.style.width = ring.style.height = `${size}px`;
  $('boardwrap').append(ring, ghost);
  img.style.opacity = '0';
  // a finger hides what is under it, so on touch screens the piece rides above
  held = { from, img, ghost, ring, size, raise: touch ? size * .75 : 0, at: '', box: $('boardwrap').getBoundingClientRect(), over: null };
}
export function carry(x, y, over) {
  if (!held) return;
  const { box, ghost, ring, size, raise } = held;
  ghost.style.transform = held.at = `translate(${x - box.left - size * .47}px, ${y - box.top - size * .47 - raise}px) scale(1.6)`;
  if (over === held.over) return;
  held.over = over;
  const el = over && square(over);
  ring.hidden = !el;
  if (el) ring.style.transform = `translate(${el.offsetLeft}px, ${el.offsetTop}px)`;
}
export function drop() {
  if (!held) return;
  held.ghost.remove(); held.ring.remove(); held.img.style.opacity = '';
  held = null;
}
// Let go somewhere it cannot move to: it flies home.
export function putBack() {
  const h = held, home = h && square(h.from);
  if (!h || !home || still.matches) return drop();
  held = null; h.ring.remove();
  const done = () => { h.ghost.remove(); h.img.style.opacity = ''; };
  h.ghost.animate([{ transform: h.at }, { transform: `translate(${home.offsetLeft + h.size * .03}px, ${home.offsetTop + h.size * .03}px) scale(1)` }],
    { duration: 140, easing: 'ease-out' }).finished.then(done, done);
}
// The player carried this piece there, so it settles instead of sliding from where it was.
export const landed = (from, to) => (landing = from + to);
function slide(position) {
  const time = SLIDES[app.store.slide] || SLIDES.normal, now = {};
  position.forEach((row, r) => row.forEach((p, c) => { if (p) now['abcdefgh'[c] + (8 - r)] = p.color + p.type; }));
  if (drawn && !still.matches) {
    const left = Object.keys(drawn).filter(s => drawn[s] !== now[s]);
    for (const to of Object.keys(now).filter(s => drawn[s] !== now[s])) {
      let i = left.findIndex(s => drawn[s] === now[to]);
      if (i < 0) i = left.findIndex(s => drawn[s][0] === now[to][0] && (drawn[s][1] === 'p' || now[to][1] === 'p'));
      if (i < 0) continue;
      const [from] = left.splice(i, 1);
      slides = slides.filter(x => x.to !== to);
      if (from + to === landing) square(to)?.querySelector('img')?.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
      else slides.push({ from, to, start: performance.now() });
      trailFrom(from, to);
    }
  }
  drawn = now;
  landing = '';
  slides = slides.filter(x => performance.now() - x.start < time);
  for (const x of slides) {
    const a = square(x.from), b = square(x.to), img = b?.querySelector('img');
    if (!img || !img.offsetWidth) continue;
    img.getAnimations().forEach(old => old.cancel());
    // raise the piece itself while it slides: raising its square would trap it under the trail
    img.animate([{ transform: `translate(${(a.offsetLeft - b.offsetLeft) / img.offsetWidth * 100}%, ${(a.offsetTop - b.offsetTop) / img.offsetHeight * 100}%)`, zIndex: 4 }, { transform: 'none', zIndex: 4 }],
      { duration: time, easing: 'ease-in-out' }).currentTime = performance.now() - x.start;
  }
}
function trailFrom(from, to) {
  const a = square(from), b = square(to);
  if (!a?.offsetWidth) return;
  const size = a.offsetWidth, mid = el => [el.offsetLeft + size / 2, el.offsetTop + size / 2];
  const [x1, y1] = mid(a), [x2, y2] = mid(b), dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
  const knight = Math.abs(dx - 2 * dy) < 2 || Math.abs(dy - 2 * dx) < 2;
  trail($('boardwrap'), app.store.trail, [[x1, y1], ...(knight ? [dx > dy ? [x2, y1] : [x1, y2]] : []), [x2, y2]], size,
    { speed: app.store.trailSpeed, img: b.querySelector('img')?.src });
}

export function arrows(flip, list) {
  const pt = s => {
    const c = 'abcdefgh'.indexOf(s[0]), r = 8 - +s[1];
    return [(flip ? 7 - c : c) + .5, (flip ? 7 - r : r) + .5];
  };
  $('arrows').innerHTML = list.map(([[a, b], kind]) => {
    if (!b) { const [x, y] = pt(a); return `<g class="${kind}"><circle cx="${x}" cy="${y}" r=".45"/></g>`; }
    const [x1, y1] = pt(a), [x2, y2] = pt(b), dx = Math.abs(x2 - x1), dy = Math.abs(y2 - y1);
    // knight moves bend: the long leg first, then the short one
    const corner = dx * dy === 2 ? (dx > dy ? [x2, y1] : [x1, y2]) : null;
    const [fx, fy] = corner || [x1, y1], an = Math.atan2(y2 - fy, x2 - fx);
    const at = (d, side) => `${x2 - d * Math.cos(an) - side * Math.sin(an)},${y2 - d * Math.sin(an) + side * Math.cos(an)}`;
    return `<g class="${kind}"><polyline points="${x1},${y1} ${corner ? corner + ' ' : ''}${x2 - .3 * Math.cos(an)},${y2 - .3 * Math.sin(an)}"/><polygon points="${at(.02, 0)} ${at(.42, .24)} ${at(.42, -.24)}"/></g>`;
  }).join('');
}
