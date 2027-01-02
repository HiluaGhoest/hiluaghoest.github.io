// The small motion of each piece finish. One piece at a time, for about a second, then everything is taken away.
import { cog, CUTS } from './finishes.js';

const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const move = (name, seconds, delay = 0, extra = '') => `animation-name:${name};animation-duration:${seconds}s;animation-delay:${delay}s;${extra}`;
const line = (d, width, color, style = '') => `<path d="${d}" pathLength="100" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" style="${style}"/>`;
const sparkle = (x, y, k, fill, delay) => `<g transform="translate(${x} ${y})"><path class="pop" d="M0 ${-k}Q${k * .15} ${-k * .15} ${k} 0Q${k * .15} ${k * .15} 0 ${k}Q${-k * .15} ${k * .15} ${-k} 0Q${-k * .15} ${-k * .15} 0 ${-k}" fill="${fill}" style="transform:scale(0);${move('twinkle', .7, delay)}"/></g>`;
const falling = (x, y, dx, dy, delay, art, seconds = 1.5) => `<g transform="translate(${x} ${y})"><g style="--dx:${dx}px;--dy:${dy}px;opacity:0;${move('drift', seconds, delay)}">${art}</g></g>`;
const rising = (x, y, dx, dy, k, delay) => `<circle cx="${x}" cy="${y}" r="${k}" fill="#ffd23f" stroke="#ff5a14" stroke-width="${k * .5}" style="--dx:${dx}px;--dy:${dy}px;opacity:0;${move('rise', .9, delay)}"/>`;
const flame = (x, y, k, delay) => `<g transform="translate(${x} ${y}) scale(${k})"><g style="transform-origin:0px 8px;opacity:0;${move('flare', 1.2, delay)}"><path d="M0-30C4-18 15-13 12 0C10 9-10 9-12 0C-14-9-6-11-5-19C-1-14 1-13 2-9C5-17 0-22 0-30Z" fill="#ff5a14"/><path d="M0-16C3-9 8-5 6 1C4 7-5 7-6 1C-7-5-2-7 0-16Z" fill="#ffd23f"/></g></g>`;

// each finish returns its layers: what is drawn, whether it is cut to the piece's shape or sits behind it
const MOVES = {
  gold: () => [{ shine: true, cut: true }],
  crystal: () => [{ art: sparkle(33, 30, 15, '#fff', 0) + sparkle(66, 55, 11, '#fff', .25) + sparkle(22, 78, 9, '#d6f6ff', .45) }],
  neon: (white, type, img) => {
    // the tube stutters, goes dark and comes back
    img.animate([1, .35, 1.25, .3, .3, 1.5, 1].map(b => ({ filter: `brightness(${b})` })), { duration: 900 });
    return [];
  },
  ember: () => [{ behind: true, art: flame(34, 38, 1.2, 0) + flame(68, 32, 1.4, .1) + flame(50, 20, 1.1, .2) },
    { art: rising(30, 40, -8, -34, 2.6, .1) + rising(62, 30, 10, -36, 2, .25) + rising(72, 52, 12, -30, 2.4, .4) + rising(44, 24, -4, -30, 1.8, .55) }],
  storm: () => {
    const bolt = 'M62-6L48 24L60 32L42 56L54 64L40 92';
    return [{ cut: true, art: `<rect width="104" height="104" x="-2" y="-3" fill="#dff4ff" style="opacity:0;${move('flash', .8, .2)}"/>` },
      { art: [[9, '#37b6ff'], [4.5, '#9be6ff'], [1.8, '#fff']].map(([w, c]) => line(bolt, w, c, `stroke-dasharray:100 100;stroke-dashoffset:100;${move('strike', .9)}`)).join('') }];
  },
  forest: () => {
    const leaf = fill => `<path d="M-7 0C-3-7 5-6 8 0C4 6-3 7-7 0Z" fill="${fill}" stroke="#17440f" stroke-width="1.2"/><path d="M-6 0H6" stroke="#c9f29a" stroke-width=".8"/>`;
    return [{ art: falling(34, 12, -20, 76, 0, leaf('#5fbf3a'), 1.8) + falling(68, 22, 16, 66, .35, leaf('#a5d63c'), 1.6) }];
  },
  blossom: white => {
    const petal = `<path d="M0-6C5-5 6 3 0 6C-6 3-5-5 0-6Z" fill="${white ? '#ff6fa3' : '#ff9ac8'}" stroke="${white ? '#8c2b55' : '#1c0416'}" stroke-width=".9"/>`;
    return [{ art: [[62, 20, 40, 30, 0], [26, 34, 70, 34, .15], [66, 62, 42, 22, .3], [40, 16, 52, 58, .45]].map(([x, y, dx, dy, d]) => falling(x, y, dx, dy, d, petal, 1.3)).join('') }];
  },
  cosmos: white => {
    // a comet running round the orbit ring, behind the piece on the far side and in front on the near one
    const c = white ? '#ffb43d' : '#53e0ff';
    const half = (d, from, to, delay) => [[34, 9, c, .45], [22, 5.5, c, 1], [8, 4, '#fff', 1]].map(([dash, w, col, o]) =>
      `<g opacity="${o}">${line(d, w, col, `stroke-dasharray:${dash} 200;--from:${from + dash};--to:${to};opacity:0;${move('run', .6, delay)}`)}</g>`).join('');
    const tilt = art => `<g transform="rotate(-18 50 60)">${art}</g>`;
    return [{ behind: true, art: tilt(half('M6 60A44 13 0 0 1 94 60', 0, -100, 0) + half('M6 60A44 13 0 0 1 94 60', 0, -100, 1.2)) },
      { art: tilt(half('M94 60A44 13 0 0 1 6 60', 0, -100, .6)) }];
  },
  clockwork: (white, type) => {
    const [a, b, dark, edge] = white ? ['#f6d273', '#a8741c', '#2a1a05', '#3d2503'] : ['#eea878', '#8a4427', '#0b0402', '#120502'];
    const py = type === 'P' ? 67 : 62;
    const wheel = (x, y, k, fill, by) => `<g transform="translate(${x} ${y})"><g style="--by:${by}deg;${move('turn', 1.4, 0, 'animation-timing-function:steps(10);')}">${cog(k, fill, dark)}</g></g>`;
    return [{ art: `<clipPath id="port-${type}"><circle cx="50" cy="${py}" r="14"/></clipPath><circle cx="50" cy="${py}" r="14" fill="${dark}"/><g clip-path="url(#port-${type})">${wheel(44, py + 3, 8, a, 180)}${wheel(57.5, py - 6, 5.5, b, -270)}${wheel(57, py + 9, 4, a, -360)}</g>
      <circle cx="50" cy="${py}" r="14.6" fill="none" stroke="${edge}" stroke-width="1.4"/><path d="M39 ${py - 5}q4-7 12-8" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>` }];
  },
  kintsugi: () => [{ cut: true, art: CUTS.map((d, i) => [[9, '#ffd75a'], [3.5, '#fff']].map(([w, c]) => line(d, w, c, `stroke-dasharray:24 200;--from:24;--to:-100;opacity:0;${move('run', .8, i * .18)}`)).join('')).join('') }],
  's-frost': () => {
    const flake = `<g stroke="#5fa8d8" stroke-width="3.4" stroke-linecap="round">${many(3, i => `<path d="M-7 0H7" transform="rotate(${i * 60})"/>`)}</g><g stroke="#fff" stroke-width="1.6" stroke-linecap="round">${many(3, i => `<path d="M-7 0H7" transform="rotate(${i * 60})"/>`)}</g>`;
    return [{ square: true, art: falling(28, 2, 12, 74, 0, flake, 1.8) + falling(68, 14, -10, 66, .35, flake, 1.6) + sparkle(50, 22, 9, '#fff', .5) }];
  },
  's-venom': white => {
    const fill = white ? '#5b2d8c' : '#9dff3c', edge = white ? '#d9c2ff' : '#1c3a06';
    const drop = (x, y, dy, delay) => `<g transform="translate(${x} ${y})"><path class="pop" d="M0-7C2-3 5 0 5 3A5 5 0 0 1-5 3C-5 0-2-3 0-7Z" fill="${fill}" stroke="${edge}" stroke-width="1" style="--dy:${dy}px;transform-origin:50% 0%;opacity:0;${move('drip', 1.2, delay, 'animation-timing-function:ease-in;animation-fill-mode:forwards;')}"/></g>`;
    return [{ square: true, art: drop(40, 40, 52, 0).replace('opacity:0;', '') + drop(64, 48, 44, .45) }];
  },
};

export function stir(finish, img) {
  const name = Object.hasOwn(MOVES, finish) ? finish : finish.replace(/^s-/, '');
  if (!Object.hasOwn(MOVES, name)) return;
  const code = img.dataset.p, layers = MOVES[name](code[0] === 'w', code[1], img);
  for (const layer of layers) {
    const el = document.createElement('i');
    el.className = `stir${layer.behind ? ' behind' : ''}${layer.cut ? ' cut' : ''}${layer.shine ? ' shine' : ''}`;
    if (layer.cut) el.style.setProperty('--shape', `url("${img.src}")`);
    // the same frame as the drawing of the finish, so both line up
    if (layer.art) el.innerHTML = `<svg viewBox="${layer.square ? '0 0 100 100' : '-2 -3 104 104'}">${layer.art}</svg>`;
    img.after(el);
    setTimeout(() => el.remove(), layer.shine ? 750 : 2400);
  }
}
