// The puzzle board: squares and pieces, the slide from square to square, and arrows.
// It only draws what it is given; the rules of the puzzle stay in app.js.
import { tr } from './i18n.js';
import * as X from './explain.js';
import { pieceImg, queenImg } from './looks.js';
import { MOVES, ARRIVE, AFTER } from './queens.js';
import { trail } from './effects.js';
import { stir } from './motion.js';

const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const SLIDES = { slow: 440, normal: 220, fast: 110 };
let app;                                   // { store }
export const init = context => (app = context);
export const piece = (color, type) => pieceImg(app.store.pieces, color, type, app.store.finish);

// A finish is not quite still: every few seconds one piece on the board does its own small thing.
setInterval(() => {
  const finish = app?.store.finish;
  if (!finish || finish === 'none' || still.matches || document.hidden || held) return;
  const pieces = squares.map(el => el.querySelector(':scope > img:not(.struck):not([data-crown])')).filter(img => img && !img.getAnimations().length);
  const img = pieces[Math.random() * pieces.length | 0];
  if (img?.offsetWidth) stir(finish, img);
}, 3400);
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
export function draw({ game, flip, mine, selected, lastMove, marks, hint, badge, gone }) {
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
    const crown = p && p.type === 'q' && p.color === (mine || (flip ? 'b' : 'w')) && queenImg(app.store.statue, p.color);     // yours only
    const html = (p ? crown || piece(p.color, p.type) : '')
      + (badge && badge.sq === sq ? badgeHtml(badge.key) : '')
      + (dc === 0 ? `<span class="coord r">${8 - r}</span>` : '')
      + (dr === 7 ? `<span class="coord f">${'abcdefgh'[c]}</span>` : '');
    if (inside[i] !== html) el.innerHTML = inside[i] = html;
    el.querySelector('img')?.classList.toggle('struck', sq === gone);
  }
  slide(position, lastMove);
}

// Slides every piece that changed square since the last draw: moves, castling, take-backs.
let drawn = null, slides = [];
export function reset() { drop(); act?.stop(); drawn = null; slides = []; landing = ''; }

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
function slide(position, last) {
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
      // your crowned queen travels her own way, forwards only: a take-back just slides
      const crown = last && last.from === from && last.to === to && square(to)?.querySelector('img[data-crown]');
      if (crown && square(to).offsetWidth) { perform(crown.dataset.crown, from, to, drawn[to]); continue; }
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
// The queen's own move: she is drawn on her new square and carried there from the old one, with its effects
// below and above the pieces. The piece she takes stays standing until she reaches it.
let act = null;
export const settled = () => act?.done || Promise.resolve();
function perform(theme, from, to, taken) {
  act?.stop();
  const a = square(from), b = square(to), wrap = $('boardwrap'), size = b.offsetWidth, unit = 46;
  const corner = squares[0], point = el => [(el.offsetLeft - corner.offsetLeft) / size * unit + unit / 2, (el.offsetTop - corner.offsetTop) / size * unit + unit / 2], p = point(a), q = point(b);
  const layer = z => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${8 * unit} ${8 * unit}`);
    svg.style.cssText = `position:absolute;left:${corner.offsetLeft}px;top:${corner.offsetTop}px;width:${size * 8}px;height:${size * 8}px;z-index:${z};pointer-events:none;overflow:hidden`;
    return wrap.appendChild(svg);
  };
  const under = layer(2), over = layer(6);
  let victim = null;
  if (taken) {
    b.insertAdjacentHTML('beforeend', piece(taken[0], taken[1]));
    victim = b.lastElementChild;
    victim.style.cssText = `position:absolute;left:${b.offsetLeft + size * .03}px;top:${b.offsetTop + size * .03}px;width:${size * .94}px;height:${size * .94}px;z-index:2;pointer-events:none`;
    victim.removeAttribute('data-p');              // not a piece any more, only a picture of one
    wrap.appendChild(victim);
  }
  let done, frame, start, img = null;
  const put = style => { img = square(to)?.querySelector('img[data-crown]'); if (img) Object.assign(img.style, style); return img; };
  const stop = () => {
    cancelAnimationFrame(frame); under.remove(); over.remove(); victim?.remove(); wrap.style.translate = '';
    put({ transform: '', opacity: '', zIndex: '', transformOrigin: '' }); act = null; done();
  };
  const show = m => {
    const r = MOVES[theme](m, p, q), k = size / unit, shake = (r.shake || 0) * k;
    if (!put({ transformOrigin: '50% 88%', zIndex: 5, opacity: r.o,
      transform: `translate(${(r.pos[0] - q[0]) * k}px, ${(r.pos[1] - q[1]) * k}px) scale(${r.scale}, ${r.scale * (r.sy ?? 1)})` })) return false;
    under.innerHTML = r.under || ''; over.innerHTML = r.svg;
    if (victim && m >= .58) victim.style.display = 'none';
    wrap.style.translate = shake ? `${shake * Math.sin(m * 130)}px ${shake * Math.cos(m * 95)}px` : '';
    return true;
  };
  act = { stop, done: new Promise(ok => (done = ok)) };
  const tick = now => {
    const t = now - (start ??= now), time = SLIDES[app.store.slide] || SLIDES.normal, there = ARRIVE[theme];
    const m = Math.min(1, t < time ? there * t / time : there + (1 - there) * (t - time) / AFTER);
    if (m >= 1 || !show(m)) return stop();
    frame = requestAnimationFrame(tick);
  };
  show(0);
  frame = requestAnimationFrame(tick);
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
