// The art of the eight shard collections: piece finish, move trail, arena statue and player card.
// Everything is drawn here as SVG text, so nothing is downloaded.
import PIECES from './pieces.js';
const uri = drawing => 'data:image/svg+xml,' + encodeURIComponent(drawing);
let seed = 7; const rs = s => (seed = s); const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const C = (x, y, rad, fill, o = 1) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" opacity="${o}"/>`;
const L = (d, w, col, o = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const P = (d, fill, o = 1) => `<path d="${d}" fill="${fill}" opacity="${o}"/>`;
const flower = (x, y, k, petal, heart) => many(5, i => { const a = i * 1.2566 - 1.57; return C(x + Math.cos(a) * k, y + Math.sin(a) * k, k * .75, petal); }) + C(x, y, k * .55, heart);
const gear = (x, y, k, fill, hole, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})">${many(8, i => `<rect x="${-k * .2}" y="${-k * 1.28}" width="${k * .4}" height="${k * .5}" rx="${k * .08}" fill="${fill}" transform="rotate(${i * 45})"/>`)}${C(0, 0, k, fill)}${C(0, 0, k * .42, hole)}</g>`;
const star = (x, y, k, fill) => P(`M${x} ${y - k}L${x + k * .28} ${y - k * .28}L${x + k} ${y}L${x + k * .28} ${y + k * .28}L${x} ${y + k}L${x - k * .28} ${y + k * .28}L${x - k} ${y}L${x - k * .28} ${y - k * .28}Z`, fill);
const zig = (x, y, dx, dy, n, j) => { let d = `M${x} ${y}`; for (let i = 1; i <= n; i++) d += `L${x + dx * i / n + (i < n ? (r() - .5) * j : 0)} ${y + dy * i / n + (i < n ? (r() - .5) * j : 0)}`; return d; };

let uid = 0;
const inside = (d, body) => { const id = 'cp' + (uid++); return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`; };
const E = (x, y, rx, ry, fill, o = 1, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${o}" transform="rotate(${turn} ${x} ${y})"/>`;
const bolt = (x, y, k, fill, edge) => `<path d="M${x + k * .15} ${y - k}L${x - k * .5} ${y + k * .12}H${x - k * .02}L${x - k * .22} ${y + k}L${x + k * .55} ${y - k * .2}H${x + k * .05}L${x + k * .5} ${y - k}Z" fill="${fill}" stroke="${edge}" stroke-width="${k * .11}" stroke-linejoin="round"/>`;
const puff = (x, y, k, a, b) => C(x - k * .8, y + k * .2, k * .65, a) + C(x + k * .85, y + k * .25, k * .6, a) + C(x, y - k * .15, k, a) + E(x, y + k * .5, k * 1.45, k * .42, a) + C(x - k * .25, y - k * .45, k * .5, b, .75);
const waves = (x0, y0, w, h, k, col, sw) => many(Math.ceil(h / (k * .55)) + 1, j => many(Math.ceil(w / (k * 2)) + 2, i => { const x = x0 + i * k * 2 + (j % 2) * k - k, y = y0 + j * k * .55; return [1, .68, .36].map(q => L(`M${x - k * q} ${y}a${k * q} ${k * q} 0 0 1 ${2 * k * q} 0`, sw, col)).join(''); }));
const asanoha = (x0, y0, w, h, k, col, sw) => many(Math.ceil(h / k) + 1, j => many(Math.ceil(w / k) + 1, i => { const x = x0 + i * k, y = y0 + j * k; return L(`M${x} ${y}l${k} ${k}M${x + k} ${y}l${-k} ${k}M${x + k / 2} ${y}v${k}M${x} ${y + k / 2}h${k}M${x} ${y}h${k}v${k}h${-k}z`, sw, col); }));
const dots = (x0, y0, w, h, k, col) => many(Math.ceil(h / k) + 1, j => many(Math.ceil(w / k) + 1, i => flower(x0 + i * k + (j % 2) * k / 2, y0 + j * k, k * .17, col, col)));
const seam = (d, w) => L(d, w * 1.9, '#6e4a0c') + L(d, w * 1.25, '#d99f24') + L(d, w * .5, '#fff0ac');

/* ---------- finishes: tones for each side, then a pattern kept inside the piece ---------- */
const FINISH = {
  venom: { w: [[.22, .08, .34], [.70, .90, .46], [.93, 1, .80]], b: [[.07, .01, .12], [.26, .08, .40], [.62, .95, .25]],
    over: white => { rs(3); const c = white ? '#5b2d8c' : '#9dff3c'; return P('M0 0H100V30Q92 30 90 40q-1 14-6 14t-5-16q-6-10-12-2q-1 24-7 24t-6-26q-7-10-14-1q-2 14-7 13t-4-15q-6-8-12 0q-1 20-7 19t-4-21Q2 28 0 34Z', c, .78) + many(14, i => { const x = r() * 100, y = 45 + r() * 55, k = 1.2 + r() * 2.6; return C(x, y, k, c, .7) + C(x - k * .3, y - k * .3, k * .3, '#fff', .9); }) + L('M30 12q8-6 18-5', 3, '#fff', .8); } },
  storm: { w: [[.10, .17, .34], [.62, .72, .88], [.93, .97, 1]], b: [[.01, .02, .08], [.08, .14, .30], [.36, .55, .88]],
    over: white => { rs(11); return puff(22, 24, 17, white ? '#6f86b8' : '#1d2c58', white ? '#b9c9ea' : '#4d6bb0') + puff(78, 38, 19, white ? '#5b6f9f' : '#17244a', white ? '#a9bbe2' : '#3f5a99') + puff(30, 58, 14, white ? '#7b91c0' : '#223366', white ? '#c6d4f0' : '#5676bd') + many(34, () => { const x = r() * 110, y = 30 + r() * 70; return L(`M${x} ${y}l-3.5 9`, 1.1, white ? '#2f62c8' : '#8fc4ff', .75); }) + [[14, 80], [84, 74], [68, 18]].map(([x, y]) => L(`M${x - 8} ${y}q4-7 8 0t8 0`, 1.8, '#37a7ff') + L(`M${x - 8} ${y}q4-7 8 0t8 0`, .6, '#fff')).join(''); } },
  forest: { w: [[.30, .17, .07], [.84, .66, .42], [.98, .88, .66]], b: [[.07, .03, .01], [.31, .18, .09], [.62, .43, .25]],
    over: white => { rs(5); const g = white ? '#8a5a2b' : '#c99761'; return many(11, i => L(`M${i * 10 - 6} -5C${i * 10 + 10} 25 ${i * 10 - 14} 60 ${i * 10 + 4} 105`, 1.4, g, .75)) + [[34, 46], [68, 70]].map(([x, y]) => many(3, k => `<ellipse cx="${x}" cy="${y}" rx="${2 + k * 2.6}" ry="${3.5 + k * 3.6}" fill="none" stroke="${g}" stroke-width="1.1" opacity=".8"/>`)).join('') + many(22, i => C(r() * 100, 82 + r() * 20 + (i % 3) * -2, 3 + r() * 4, i % 2 ? '#4f8f2f' : '#6fb53f')) + many(8, () => C(r() * 100, 80 + r() * 14, 1.4, '#b8e06a')); } },
  blossom: { w: [[.46, .16, .30], [.99, .90, .92], [1, .98, .97]], b: [[.08, .01, .07], [.27, .07, .22], [.72, .42, .60]],
    over: white => { rs(9); const petal = white ? '#f06292' : '#ff9ac1', twig = white ? '#6b3a2a' : '#d9a58f'; return L('M8 96C34 78 30 56 56 48S76 22 96 10M44 55q-10-10-9-22M62 44q14 6 24 0', 2.2, twig, .85) + [[36, 30, 6], [58, 47, 7], [84, 22, 5.5], [30, 72, 6.5], [74, 66, 5], [50, 14, 4.5], [68, 86, 6]].map(([x, y, k]) => flower(x, y, k, petal, '#ffd23f')).join('') + many(8, () => C(r() * 100, r() * 100, 2, petal, .8)); } },
  cosmos: { w: [[.22, .16, .50], [.88, .84, 1], [.99, .97, 1]], b: [[.02, .01, .09], [.13, .08, .34], [.55, .45, .92]],
    over: white => { rs(21); return [[30, 38, 24, '#ff5fc8'], [70, 62, 28, '#36d6ff'], [46, 82, 20, '#8a5bff'], [74, 22, 16, '#36d6ff']].map(([x, y, k, c]) => many(4, i => C(x, y, k * (1 - i * .22), c, white ? .14 : .17))).join('') + many(34, () => C(r() * 100, r() * 100, .5 + r() * 1.1, white ? '#4a31bd' : '#fff', .9)) + star(34, 58, 7, white ? '#6a4cf0' : '#fff') + star(66, 34, 5, white ? '#c2308f' : '#ffe9a8') + `<ellipse cx="54" cy="70" rx="17" ry="5" fill="none" stroke="${white ? '#6a4cf0' : '#ffe9a8'}" stroke-width="1.8" transform="rotate(-20 54 70)"/>` + C(54, 70, 7, white ? '#8a5bff' : '#ffc46b'); } },
  clockwork: { w: [[.34, .20, .05], [.93, .74, .34], [1, .93, .66]], b: [[.10, .04, .02], [.44, .22, .12], [.85, .55, .34]],
    over: white => { const m = white ? '#8a5a14' : '#e6a06a', h = white ? '#f2d38a' : '#3a1a0c'; return gear(40, 62, 15, m, h, 8) + gear(66, 44, 10, m, h, 20) + gear(58, 82, 8, m, h) + gear(34, 30, 6, m, h, 15) + L('M0 91H100', 6, m) + many(8, i => C(6 + i * 13, 91, 1.8, h)) + L('M26 14L74 14', 2, m) + L('M20 20L46 4', 3, '#fff', .6); } },
  kintsugi: { w: [[.34, .27, .18], [.95, .92, .83], [1, .99, .95]], b: [[.03, .02, .02], [.16, .14, .13], [.46, .42, .36]],
    over: white => { rs(13);
      const indigo = white ? '#274a86' : '#c9a24a', red = white ? '#b8452f' : '#8f2f24', paper = white ? '#dfe8f6' : '#16233f';
      const A = 'M0 0H58L46 26L55 44L24 52L0 40Z', B = 'M100 30L64 50L70 72L52 100H100Z', D = 'M0 66L22 60L40 76L34 100H0Z';
      return inside(A, P(A, paper) + waves(0, 4, 60, 52, 7, indigo, .9)) + inside(B, P(B, red) + asanoha(50, 28, 52, 74, 11, '#f3cf7a', .7)) + inside(D, P(D, white ? '#274a86' : '#0f1b33') + dots(0, 62, 42, 40, 9, white ? '#eef3ff' : '#d9b45a'))
        + many(46, () => C(r() * 100, r() * 100, .35 + r() * .7, white ? '#8a6a3a' : '#a58a55', .7))
        + many(7, () => L(zig(r() * 100, r() * 100, (r() - .5) * 26, (r() - .5) * 26, 4, 4), .45, white ? '#9c8a63' : '#6d6253', .8))
        + [zig(58, -2, -12, 28, 4, 5), zig(46, 26, 9, 18, 3, 4), zig(55, 44, -31, 8, 4, 5), zig(24, 52, -26, -12, 3, 4), zig(102, 29, -38, 21, 5, 5), zig(64, 50, 6, 22, 3, 4), zig(70, 72, -18, 29, 4, 5), zig(-2, 66, 24, -6, 3, 3), zig(22, 60, 18, 16, 3, 4), zig(40, 76, -6, 25, 3, 4)].map(d => seam(d, 1.9)).join('')
        + [zig(55, 44, 9, 6, 2, 3), zig(40, 76, 30, -4, 5, 6), zig(46, 26, 34, -8, 5, 7), zig(24, 52, -2, 10, 2, 3)].map(d => seam(d, .9)).join('')
        + [[46, 26], [55, 44], [24, 52], [64, 50], [70, 72], [40, 76], [22, 60]].map(([x, y]) => C(x, y, 2.6, '#d99f24') + C(x - .7, y - .7, 1, '#fff6c4')).join(''); } },
};
const W = { lo: [.13, .27, .45], mid: [.58, .76, .90], hi: [.88, .95, 1] }, B = { lo: [.03, .07, .15], mid: [.16, .32, .52], hi: [.52, .74, .92] };
function frostSVG(drawing, code) {
  const source = drawing.slice(drawing.indexOf('<svg'));
  let open = source.slice(0, source.indexOf('>') + 1);
  const rest = source.slice(open.length), size = k => open.match(new RegExp(`\\s${k}="([\\d.]+)`))?.[1];
  const box = open.includes('viewBox=') ? '' : ` viewBox="0 0 ${size('width')} ${size('height')}"`;
  open = open.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', `<svg width="100" height="100"${box}`);
  const c = code[0] === 'w' ? W : B, map = ['R', 'G', 'B'].map((n, i) => `<feFunc${n} type="table" tableValues="${c.lo[i]} ${c.mid[i]} ${c.hi[i]}"/>`).join('');
  const speck = Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 37.7) % 100}" cy="${(i * 61.3) % 100}" r="${.5 + (i % 3) * .35}" fill="#fff" opacity="${.35 + (i % 4) * .12}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256" viewBox="0 0 100 100"><defs><g id="pc">${open}${rest}</g>
    <filter id="fm" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${map}</feComponentTransfer></filter>
    <filter id="cap" x="-10%" y="-10%" width="120%" height="120%"><feOffset in="SourceAlpha" dy="4.5" result="down"/><feComposite in="SourceAlpha" in2="down" operator="out" result="top"/><feGaussianBlur in="top" stdDeviation=".35" result="soft"/><feFlood flood-color="#fff"/><feComposite in2="soft" operator="in" result="snow"/><feOffset in="snow" dy="1" result="low"/><feFlood flood-color="#9cc7e6"/><feComposite in2="low" operator="in" result="edge"/><feMerge><feMergeNode in="edge"/><feMergeNode in="snow"/></feMerge></filter>
    <mask id="mk" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><use href="#pc"/></mask></defs>
    <g filter="url(#fm)"><use href="#pc"/></g><g mask="url(#mk)">${speck}</g><use href="#pc" filter="url(#cap)"/></svg>`;
}
export function finishSVG(theme, drawing, code) {
  if (theme === 'frost') return frostSVG(drawing, code);
  const source = drawing.slice(drawing.indexOf('<svg')), white = code[0] === 'w', f = FINISH[theme], t = white ? f.w : f.b;
  let open = source.slice(0, source.indexOf('>') + 1);
  const rest = source.slice(open.length), size = k => open.match(new RegExp(`\\s${k}="([\\d.]+)`))?.[1];
  const box = open.includes('viewBox=') ? '' : ` viewBox="0 0 ${size('width')} ${size('height')}"`;
  open = open.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', `<svg width="100" height="100"${box}`);
  const map = ['R', 'G', 'B'].map((n, i) => `<feFunc${n} type="table" tableValues="${t[0][i]} ${t[1][i]} ${t[2][i]}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256" viewBox="0 0 100 100"><defs><g id="pc">${open}${rest}</g>
    <filter id="fm" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${map}</feComponentTransfer></filter>
    <filter id="edge" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="erode" radius="1.6" result="in"/><feComposite in="SourceAlpha" in2="in" operator="out" result="rim"/><feFlood flood-color="rgb(${t[0].map(v => v * 255 | 0)})"/><feComposite in2="rim" operator="in"/></filter>
    <mask id="mk" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><use href="#pc"/></mask></defs>
    <g filter="url(#fm)"><use href="#pc"/></g><g mask="url(#mk)">${f.over(white)}</g><use href="#pc" filter="url(#edge)"/></svg>`;
}

const ice = (d, w, c, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
// a crack running along the move, with side branches and a few splinters
function frostTrail(a, b, size = 62) {
  let seed = 7 + span.i * 13; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, n = Math.round(len / (size * .32));
  const pts = Array.from({ length: n + 1 }, (_, i) => { const j = i && i < n ? r() * size * .34 : 0; return [a[0] + dx * i / n - uy * j, a[1] + dy * i / n + ux * j]; });
  const main = 'M' + pts.map(p => p.join(' ')).join('L');
  const branches = pts.slice(1, -1).map((p, i) => { const s = (i + span.i) % 2 ? 1 : -1, m = [p[0] - uy * s * size * .22 + r() * 8, p[1] + ux * s * size * .22 + r() * 8]; return `M${p}L${m}l${-uy * s * size * .1 + ux * size * .14} ${ux * s * size * .1 + uy * size * .14}`; }).join('');
  const shards = pts.filter((_, i) => i % 2).map(p => { const x = p[0] + r() * size * .9, y = p[1] + r() * size * .9, k = size * (.08 + Math.abs(r()) * .1); return `<path d="M${x} ${y - k}l${k * .5} ${k}l${-k * .5} ${k * .6}l${-k * .5}-${k * .6}z" fill="#e8faff" stroke="#3d8fd1" stroke-width="1"/>`; }).join('');
  return ice(main, size * .3, '#7fd8ff', .35) + ice(main + branches, 5, '#2b79b8') + ice(main + branches, 2, '#fff') + shards;
}
/* ---------- trails, from a to b ---------- */
// Where the stretch being drawn sits along the whole move: shares t0 to t1, d0 units from the start.
let span = { t0: 0, t1: 1, d0: 0, i: 0 };
const K = k => span.t0 + (span.t1 - span.t0) * k, reach = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const along = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, i / n]);
const normal = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
const steps = (a, b, per, least = 1) => Math.max(least, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / per));
const wave = (a, b, amp, period) => { const [nx, ny] = normal(a, b); return along(a, b, 40).map(([x, y, k], i) => `${i ? 'L' : 'M'}${x + nx * Math.sin((span.d0 + k * reach(a, b)) / period * 6.28) * amp} ${y + ny * Math.sin((span.d0 + k * reach(a, b)) / period * 6.28) * amp}`).join(''); };
const TRAIL = {
  frost: (a, b) => frostTrail(a, b),
  venom: (a, b) => { rs(2 + span.i * 37); const d = wave(a, b, 5, 160); return L(d, 13, '#5b2d8c', .75) + L(d, 8, '#8fdc4a') + L(d, 2, '#eaffc4') + along(a, b, steps(a, b, 46)).slice(1).map(([x, y]) => { const h = 6 + r() * 14; return L(`M${x} ${y + 3}v${h}`, 3.5, '#8fdc4a') + C(x, y + 3 + h, 3.4, '#8fdc4a') + C(x + (r() - .5) * 30, y + (r() - .5) * 30, 2 + r() * 3, '#b6f26a', .8); }).join(''); },
  storm: (a, b, end) => { rs(4 + span.i * 37); const [nx, ny] = normal(a, b);
    const clouds = along(a, b, steps(a, b, 46)).slice(0, -1).map(([x, y, k], i) => puff(x + nx * (i % 2 ? 4 : -4), y + ny * (i % 2 ? 4 : -4), 6 + K(k) * 9, (i + span.i) % 2 ? '#3c4f80' : '#50679c', '#a9bbe2')).join('');
    const rain = many(steps(a, b, 10), () => { const [x, y] = along(a, b, 40)[r() * 34 | 0]; const px = x + (r() - .5) * 26, py = y + 8 + r() * 24; return L(`M${px} ${py}l-3 8`, 1.6, '#3f8cff', .85); });
    const coil = phase => along(a, b, 50).map(([x, y, k], i) => `${i ? 'L' : 'M'}${x + nx * Math.sin((span.d0 + k * reach(a, b)) * .068 + phase) * 15 * K(k)} ${y + ny * Math.sin((span.d0 + k * reach(a, b)) * .068 + phase) * 15 * K(k)}`).join('');
    return rain + clouds + [0, 3.14].map(q => L(coil(q), 3.4, '#37a7ff', .9) + L(coil(q), 1.1, '#fff')).join('') + (end ? C(b[0], b[1], 19, '#37a7ff', .35) + bolt(b[0], b[1], 21, '#eaf8ff', '#1d7fe8') : ''); },
  forest: (a, b) => { const d = wave(a, b, 7, 128), [nx, ny] = normal(a, b); return L(d, 5, '#2f6b2a') + L(d, 2, '#6fb53f') + along(a, b, steps(a, b, 29)).slice(1).map(([x, y], i) => { const s = (i + span.i) % 2 ? 1 : -1, px = x + nx * s * 10, py = y + ny * s * 10, turn = Math.atan2(ny * s, nx * s) * 57.3; return `<ellipse cx="${px}" cy="${py}" rx="8" ry="4.2" fill="${i % 3 ? '#4f9f3a' : '#8ccf4f'}" transform="rotate(${turn} ${px} ${py})"/>` + L(`M${px - nx * s * 6} ${py - ny * s * 6}L${px + nx * s * 5} ${py + ny * s * 5}`, .9, '#d9f5a8'); }).join(''); },
  blossom: (a, b) => { rs(6 + span.i * 37); return L(wave(a, b, 9, 215), 3, '#ffd1e1', .8) + along(a, b, steps(a, b, 36)).map(([x, y, k], i) => flower(x + (r() - .5) * 18, y + (r() - .5) * 18, 3 + K(k) * 3.4, (i + span.i) % 2 ? '#ff9ac1' : '#ffd1e1', '#ffd23f') + P(`M${x + (r() - .5) * 34} ${y + (r() - .5) * 34}q6-5 9 2q-5 6-9-2z`, '#ff9ac1', .9)).join(''); },
  cosmos: (a, b, end) => { rs(8 + span.i * 37); const [nx, ny] = normal(a, b); return P(`M${a[0] + nx * 13 * span.t0} ${a[1] + ny * 13 * span.t0}L${b[0] + nx * 13 * span.t1} ${b[1] + ny * 13 * span.t1}L${b[0] - nx * 13 * span.t1} ${b[1] - ny * 13 * span.t1}L${a[0] - nx * 13 * span.t0} ${a[1] - ny * 13 * span.t0}Z`, '#8a5bff', .35) + P(`M${a[0] + nx * 7 * span.t0} ${a[1] + ny * 7 * span.t0}L${b[0] + nx * 7 * span.t1} ${b[1] + ny * 7 * span.t1}L${b[0] - nx * 7 * span.t1} ${b[1] - ny * 7 * span.t1}L${a[0] - nx * 7 * span.t0} ${a[1] - ny * 7 * span.t0}Z`, '#36d6ff', .55) + (end ? C(b[0], b[1], 13, '#8a5bff', .5) + C(b[0], b[1], 8, '#fff') : '') + along(a, b, steps(a, b, 27)).map(([x, y], i) => i % 2 ? star(x + (r() - .5) * 34, y + (r() - .5) * 34, 3 + r() * 5, '#fff') : C(x + (r() - .5) * 28, y + (r() - .5) * 28, 1.6, '#ffe9a8')).join(''); },
  clockwork: (a, b) => L(`M${a}L${b}`, 2.5, '#8a5a14', .7) + along(a, b, steps(a, b, 46)).map(([x, y, k], i) => gear(x, y, 4 + K(k) * 7, span.i % 2 ? '#e0a531' : '#c9743a', '#3a1a0c', span.i * 17)).join(''),
  kintsugi: (a, b) => { rs(10 + span.i * 37); const [nx, ny] = normal(a, b);
    const tile = (x, y, k, i) => { const p = Array.from({ length: 5 }, (_, j) => { const t = j * 1.2566 + r(); return `${x + Math.cos(t) * k * (.7 + r() * .6)} ${y + Math.sin(t) * k * (.7 + r() * .6)}`; }), d = 'M' + p.join('L') + 'Z', x0 = x - k * 1.4, y0 = y - k * 1.4, s = k * 2.8;
      const skin = [['#e4ecfa', () => waves(x0, y0, s, s, 5, '#274a86', .8)], ['#b8452f', () => asanoha(x0, y0, s, s, 7, '#f3cf7a', .6)], ['#f6efdc', () => dots(x0, y0, s, s, 7, '#274a86')], ['#274a86', () => waves(x0, y0, s, s, 5, '#eef3ff', .7)]][i % 4];
      return inside(d, P(d, skin[0]) + skin[1]()) + seam(d, 1.3); };
    const path = zig(a[0], a[1], b[0] - a[0], b[1] - a[1], steps(a, b, 27), 12);
    return seam(path, 3) + along(a, b, steps(a, b, 46)).slice(1).map(([x, y, k], i) => { const s = span.i % 2 ? 1 : -1; return seam(zig(x, y, nx * s * 16, ny * s * 16, 3, 7), .9) + tile(x + nx * s * 17, y + ny * s * 17, 6 + K(k) * 8, span.i); }).join('') + many(steps(a, b, 15), () => { const [x, y] = along(a, b, 40)[r() * 40 | 0]; return C(x + (r() - .5) * 52, y + (r() - .5) * 52, .8 + r() * 1.6, '#d99f24'); }); },
};

const frostStand = `<ellipse cx="35" cy="82" rx="34" ry="6" fill="#0a1638" opacity=".35"/>
  <path d="M8 60h54l6 20H2z" fill="#6fb4e6"/><path d="M8 60h54l-6 7H14z" fill="#d9f2ff"/><path d="M14 67h18l-8 13H2z" fill="#a8dcf7"/><path d="M50 67l18 13H44z" fill="#4a8fc9"/>
  <path d="M6 58q8-6 14-2q8-7 17-1q10-6 18 0q8-3 11 3q-2 5-8 2l-3 8-4-8-14 1-3 12-4-12-15 1-3 7-2-9q-6 1-4-2z" fill="#fff"/>`;
const frostCard = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="80" viewBox="0 0 380 80" preserveAspectRatio="xMidYMid slice"><rect width="380" height="80" fill="#14305c"/>
  <path d="M0 80L46 22 86 80zM60 80l70-48 52 48z" fill="#1f4c84"/><path d="M46 22l14 58H28zM130 32l10 48h-34z" fill="#2c66a3"/><path d="M230 80l64-62 56 62zM310 80l44-38 26 20v18z" fill="#1f4c84"/><path d="M294 18l6 62h-30zM354 42l4 38h-22z" fill="#2c66a3"/>
  <path d="M0 0h380v7l-14 2-6 14-5-13-40 1-5 20-6-21-60 2-4 11-5-12-70 1-6 24-7-24-55 1-5 13-6-14-64-2-5 17-6-18-22-1z" fill="#dff4ff"/>
  ${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 97.3) % 380}" cy="${18 + (i * 31.7) % 60}" r="${.8 + (i % 3) * .5}" fill="#fff" opacity="${.3 + (i % 4) * .12}"/>`).join('')}</svg>`;
/* ---------- a queen on a themed stand ---------- */
const BACK = {
  kintsugi: () => L('M64 30A29 29 0 1 1 52 11', 5, '#17152b', .45) + L('M64 30A29 29 0 1 1 52 11', 1.6, '#ffd257') + many(18, () => C(r() * 70, r() * 70, .6 + r(), '#ffd257')) + seam(zig(-2, 40, 12, 22, 3, 5), .8) + seam(zig(72, 44, -10, 20, 3, 5), .8),
  storm: () => puff(14, 22, 13, '#33446e', '#7f95c8') + puff(56, 12, 12, '#2a3960', '#6c82b6') + bolt(8, 46, 10, '#eaf8ff', '#1d7fe8') + bolt(64, 38, 9, '#eaf8ff', '#1d7fe8') + many(26, () => { const x = r() * 74, y = 30 + r() * 50; return L(`M${x} ${y}l-2.5 7`, .9, '#8fc4ff', .8); }),
  forest: () => P('M-2 88C6 62 0 40 6 20L13 22C9 44 15 66 13 88Z', '#4a2c18') + P('M72 88C64 62 70 40 64 20L57 22C61 44 55 66 57 88Z', '#5a371f') + L('M5 30q4 20 2 44M66 32q-3 18-1 40', 1, '#8a6240') + many(34, i => { const t = i / 33, x = 2 + t * 66, y = 22 - Math.sin(t * 3.14) * 24 + (r() - .5) * 10; return C(x, y, 5 + r() * 4, ['#1f5c37', '#2f7d46', '#4f9f3a', '#6fb53f'][i % 4]); }) + many(12, () => E(r() * 70, 4 + r() * 22, 3, 1.5, '#8ccf4f', 1, r() * 180)) + L('M12 12q-3 16 2 26M58 10q4 14-1 22', 1, '#6fb53f') + many(11, () => { const x = 4 + r() * 62, y = 22 + r() * 44; return C(x, y, 2.6, '#e8ff9a', .28) + C(x, y, .9, '#fbffd8'); }),
  blossom: () => C(36, 30, 27, '#ffe9f1', .45) + C(36, 30, 21, '#fff4d6', .5) + L('M4 88C8 60 2 40 14 24S38 8 54 10M12 34Q4 26 2 16M22 18Q24 8 32 2M40 10q10 6 24 2', 3.4, '#6b3a2a') + [[3, 15, 6], [12, 22, 7], [22, 12, 6], [31, 3, 5.5], [42, 9, 7], [55, 8, 6.5], [65, 13, 5], [16, 34, 5], [5, 30, 4.5], [50, 16, 4.5], [63, 26, 4], [34, 14, 4]].map(([x, y, k], i) => C(x, y, k * 1.25, i % 2 ? '#ff9ac1' : '#ffc2d8', .85) + flower(x, y, k * .55, i % 2 ? '#ffd1e1' : '#fff0f5', '#ffd23f')).join('') + many(16, () => E(r() * 74, 18 + r() * 60, 2.2, 1.2, '#ff9ac1', .95, r() * 180)),
};
const FRONT = {
  forest: () => [[5, 82, 6], [13, 86, 4], [63, 84, 5]].map(([x, y, k]) => `<rect x="${x - k * .25}" y="${y - k * .2}" width="${k * .5}" height="${k}" rx="1" fill="#f1e3c0"/><path d="M${x - k} ${y}q${k}-${k * 1.5} ${2 * k} 0z" fill="#d8455a"/>` + C(x - k * .35, y - k * .35, k * .14, '#fff') + C(x + k * .35, y - k * .3, k * .12, '#fff')).join('') + many(6, i => L(`M${48 + i * 2} 90q${(i - 2) * 2}-8 ${(i - 2) * 4}-12`, 1.4, '#6fb53f')) + E(51, 58, 5.5, 6.5, '#8a5a2b') + E(51, 61, 3.2, 3.8, '#d8a66a') + P('M46 55l1-6 4 3 4-3 1 6z', '#8a5a2b') + [49, 53].map(x => C(x, 55, 2, '#fff') + C(x, 55, 1, '#17152b')).join('') + P('M50 57h2l-1 2z', '#ffb300'),
  blossom: () => '<g transform="translate(59 62)">' + P('M-8 4L0-4L8 4Z', '#8d93a8') + `<rect x="-5" y="4" width="10" height="9" fill="#a9afc2"/><rect x="-2.5" y="6" width="5" height="5" fill="#ffd97a"/><rect x="-7" y="13" width="14" height="3" rx="1" fill="#8d93a8"/><rect x="-2" y="16" width="4" height="8" fill="#a9afc2"/><rect x="-6" y="24" width="12" height="3" rx="1" fill="#8d93a8"/>` + C(0, -5, 2, '#8d93a8') + '</g>' + E(20, 89, 17, 4.5, '#7fc4e8') + E(20, 89, 11, 2.6, '#a9dcf5') + E(14, 89, 3, 1.3, '#ff9ac1') + E(27, 88, 2.2, 1, '#ffd1e1') + many(12, () => E(r() * 72, 78 + r() * 14, 1.9, 1, '#ffb3cf', 1, r() * 180)),
};
/* ---- */
const STAND = {
  venom: P('M8 60q-8 24 27 24t27-24z', '#2b1740') + P('M5 58h60v7H5z', '#4a2a6b') + `<ellipse cx="35" cy="58" rx="28" ry="7" fill="#8fdc4a"/>` + C(16, 52, 5, '#8fdc4a') + C(55, 50, 4, '#b6f26a') + C(61, 40, 2.5, '#b6f26a') + P('M12 64q2 14 6 0zM50 65q3 16 7 0z', '#8fdc4a'),
  storm: P('M16 84l6-16h26l6 16z', '#2b3757') + P('M12 84h46v6H12z', '#1d2742') + puff(35, 64, 14, '#50679c', '#a9bbe2') + puff(15, 74, 8, '#3c4f80', '#8ea3d0') + puff(56, 74, 8, '#3c4f80', '#8ea3d0') + bolt(35, 80, 10, '#eaf8ff', '#1d7fe8'),
  forest: P('M15 60h40q1 16 9 24l8 7-14-3-6 6-7-6-10 5-9-5-8 6-6-6-12 2 9-7q6-9 6-23z', '#7a4a2b') + L('M22 64q2 14-6 24M31 66q-1 12 2 22M42 65q0 14 6 22M50 64q0 12 8 20', 1.6, '#4a2c18') + E(35, 60, 20, 6, '#d8a66a') + [15, 10, 5].map(k => `<ellipse cx="35" cy="60" rx="${k}" ry="${k * .3}" fill="none" stroke="#a9743a" stroke-width="1"/>`).join('') + P('M15 60q2 9 6 4t7 2q-6-6-13-6zM55 60q-1 12-6 6t-7 1q6-5 13-7z', '#4f8f2f') + many(12, i => C(3 + i * 6, 90 - (i % 2) * 2, 3.6, i % 2 ? '#3f7f2a' : '#6fb53f')),
  blossom: P('M0 92q6-16 36-16t36 16z', '#6fa552') + P('M13 60h44v6H13z', '#c9ced9') + P('M17 66h36l4 16H13z', '#aab0c2') + P('M10 82h50v6H10z', '#c9ced9') + L('M24 70h8M38 76h10', 1, '#868da3') + flower(35, 73, 4, '#ff9ac1', '#ffd23f') + [[14, 60], [19, 63], [55, 61]].map(([x, y]) => flower(x, y, 2.6, '#ffd1e1', '#ffd23f')).join(''),
  cosmos: P('M10 64l14-6h24l14 8-6 14-18 8-20-6z', '#4b3a7a') + C(22, 70, 4, '#33265a') + C(46, 76, 5, '#33265a') + `<ellipse cx="35" cy="70" rx="38" ry="9" fill="none" stroke="#36d6ff" stroke-width="2.5" transform="rotate(-8 35 70)"/>` + star(6, 50, 5, '#fff') + star(64, 38, 4, '#ffe9a8'),
  clockwork: gear(35, 76, 18, '#c98a2e', '#5a3310') + gear(11, 78, 9, '#c9743a', '#3a1a0c', 20) + gear(60, 80, 8, '#e0a531', '#5a3310') + P('M14 58h42v8H14z', '#e0a531') + many(5, i => C(19 + i * 8, 62, 1.4, '#5a3310')),
  kintsugi: (() => { const bowl = 'M9 61H61Q60 82 44 86H26Q10 82 9 61Z'; return E(35, 89, 27, 4, '#5a2a18') + P('M14 86h42l4 5H10z', '#7a3a22') + inside(bowl, P(bowl, '#f3ecda') + inside('M0 55H30L24 72L31 90H0Z', P('M0 55H40V95H0Z', '#e4ecfa') + waves(4, 64, 34, 28, 5, '#274a86', .7)) + inside('M72 55L46 66L52 76L40 90H72Z', P('M34 55H72V95H34Z', '#b8452f') + asanoha(38, 58, 30, 34, 7, '#f3cf7a', .55)) + seam(zig(30, 58, -6, 14, 3, 3), 1.3) + seam(zig(24, 72, 7, 17, 3, 3), 1.3) + seam(zig(62, 55, -16, 11, 3, 3), 1.3) + seam(zig(46, 66, 6, 10, 2, 2), 1.3) + seam(zig(52, 76, -12, 12, 3, 3), 1.3) + seam(zig(24, 72, 28, 4, 5, 5), .8)) + E(35, 61, 26, 5, '#fbf6e6') + `<ellipse cx="35" cy="61" rx="26" ry="5" fill="none" stroke="#d99f24" stroke-width="1.6"/>` + flower(35, 80, 2.6, '#274a86', '#d99f24'); })(),
};
const layer = body => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="312" height="400" viewBox="-4 -4 78 100">${body}</svg>`);
const spots = (n, draw) => many(n, () => draw(r() * 64 + 3, r() * 62 + 8, r()));
// What drifts around each queen, and what turns behind her.
const AIR = {
  frost: () => spots(16, (x, y, q) => C(x, y, .8 + q * 1.4, '#fff') + C(x, y, 1.6 + q * 2, '#bfe6ff', .35)),
  venom: () => spots(12, (x, y, q) => C(x, y, 1 + q * 2.4, '#8fdc4a', .85) + C(x - .6, y - .6, .5, '#fff')),
  storm: () => spots(22, x => L(`M${x} ${r() * 70 + 6}l-2.5 7`, 1.1, '#9fd0ff', .95)),
  forest: () => spots(9, (x, y) => C(x, y, 2.8, '#e8ff9a', .3) + C(x, y, 1, '#fbffd8')),
  blossom: () => spots(13, (x, y, q) => E(x, y, 2.4, 1.3, q > .5 ? '#ff9ac1' : '#ffd1e1', 1, q * 180)),
  cosmos: () => spots(11, (x, y, q) => star(x, y, 1.2 + q * 2.4, q > .6 ? '#ffe9a8' : '#fff')),
  clockwork: () => spots(10, (x, y, q) => star(x, y, 1 + q * 1.6, '#ffd97a')),
  kintsugi: () => spots(18, (x, y, q) => C(x, y, .5 + q * 1.1, '#ffd257')),
};
const SPIN = {
  clockwork: () => gear(35, 30, 26, '#8a5a1e', '#3a2110') + C(35, 30, 5, '#c98a2e'),
  kintsugi: () => L('M64 30A29 29 0 1 1 52 6', 5, '#17152b', .45) + L('M64 30A29 29 0 1 1 52 6', 1.8, '#ffd257'),
  cosmos: () => `<circle cx="35" cy="30" r="31" fill="none" stroke="#36d6ff" stroke-width="1.2" stroke-dasharray="14 9" opacity=".7"/>` + C(66, 30, 3.5, '#ffc46b') + C(4, 30, 2, '#ff5fc8'),
};
const statue = theme => {
  rs(17);
  const back = theme === 'frost' ? frostStand : `<ellipse cx="35" cy="88" rx="34" ry="6" fill="#0a0a20" opacity=".35"/>${theme === 'kintsugi' ? '' : BACK[theme]?.() || ''}${STAND[theme]}`;
  const queen = `<image href="${uri(finishSVG(theme, PIECES.cburnett.wQ, 'wQ'))}" x="3" y="-4" width="64" height="66"/>`;
  rs(29);
  return { back: layer(back), spin: SPIN[theme] && layer(SPIN[theme]()), queen: layer(queen), front: FRONT[theme] && layer(FRONT[theme]()), air: layer(AIR[theme]()) };
};

/* ---------- player card backgrounds ---------- */
const CARD = {
  venom: () => '<rect width="380" height="80" fill="#241038"/>' + P('M0 58q40-14 80 0t80 0t80 0t80 0t60 0v22H0z', '#3f8f2a') + P('M0 68q40-12 80 0t80 0t80 0t80 0t60 0v12H0z', '#8fdc4a') + many(16, () => { const x = r() * 380, k = 2 + r() * 6; return C(x, 20 + r() * 40, k, '#8fdc4a', .55); }) + many(9, i => P(`M${i * 44} 0h22v4q-2 ${8 + r() * 18}-6 ${8 + r() * 18}q-4 0-4-14q-6-6-12-2z`, '#8fdc4a', .9)),
  storm: () => '<rect width="380" height="80" fill="#0e1a3a"/><rect y="40" width="380" height="40" fill="#1a2d5c"/>' + many(12, i => puff(i * 36, 8 + (i % 3) * 5, 13 + r() * 6, i % 2 ? '#33477a' : '#263762', '#6c84bc')) + many(90, () => { const x = r() * 400, y = 22 + r() * 58; return L(`M${x} ${y}l-4 10`, 1, '#8fc4ff', .55); }) + C(300, 46, 40, '#37a7ff', .18) + C(300, 46, 26, '#7fd0ff', .22) + bolt(300, 46, 34, '#eaf8ff', '#1d7fe8') + bolt(352, 52, 18, '#eaf8ff', '#1d7fe8') + bolt(248, 54, 14, '#eaf8ff', '#1d7fe8') + P('M0 80q30-14 60-4t70-2t80 4t90-6t80 2v6z', '#0a1128'),
  forest: () => '<rect width="380" height="80" fill="#12372a"/>' + many(16, i => P(`M${i * 26 - 10} 80l18-${34 + r() * 30} 18 ${34 + r() * 30}z`, '#1e5b3a')) + many(12, i => P(`M${i * 34} 80l16-${20 + r() * 22} 16 ${20 + r() * 22}z`, '#2f7d46')) + many(26, () => C(r() * 380, 10 + r() * 56, 1.6, '#e8ff9a', .8)) + P('M0 0h380v6q-20 12-40 0t-50 2t-60-2t-70 3t-80-3t-80 2z', '#2f7d46'),
  blossom: () => '<rect width="380" height="80" fill="#5a2347"/>' + L('M380 6Q300 30 250 14T150 30M300 18q-6 24-30 34M0 74q50-22 110-8', 4, '#8a4a3a') + [[250, 14], [270, 52], [200, 24], [150, 30], [330, 20], [300, 40], [40, 62], [90, 66], [370, 10], [225, 44]].map(([x, y], i) => flower(x, y, 4 + (i % 3) * 1.6, i % 2 ? '#ff9ac1' : '#ffd1e1', '#ffd23f')).join('') + many(22, () => P(`M${r() * 380} ${r() * 80}q6-5 9 2q-5 6-9-2z`, '#ff9ac1', .7)),
  cosmos: () => '<rect width="380" height="80" fill="#0d0a2a"/>' + [[90, 60, 56, '#8a5bff'], [250, 14, 60, '#36d6ff'], [320, 70, 40, '#ff5fc8']].map(([x, y, k, c]) => many(5, i => C(x, y, k * (1 - i * .18), c, .1))).join('') + many(60, () => C(r() * 380, r() * 80, .5 + r(), '#fff', .9)) + star(150, 20, 6, '#fff') + C(340, 26, 13, '#ffc46b') + `<ellipse cx="340" cy="26" rx="24" ry="6" fill="none" stroke="#ffe9a8" stroke-width="2" transform="rotate(-18 340 26)"/>`,
  clockwork: () => '<rect width="380" height="80" fill="#3a2110"/>' + gear(30, 70, 30, '#6b4018', '#3a2110', 5) + gear(86, 20, 18, '#8a5a1e', '#3a2110') + gear(320, 20, 34, '#6b4018', '#3a2110', 20) + gear(366, 70, 20, '#8a5a1e', '#3a2110') + gear(270, 68, 14, '#a9702a', '#3a2110', 9) + gear(190, -4, 22, '#5a3514', '#3a2110') + L('M0 4H380M0 76H380', 5, '#c98a2e') + many(16, i => C(12 + i * 24, 4, 1.6, '#3a2110') + C(12 + i * 24, 76, 1.6, '#3a2110')),
  kintsugi: () => { const A = 'M0 0H96L70 34L88 52L0 66Z', B = 'M250 0H322L300 40L336 80H226L262 44Z', D = 'M322 0H380V80H336L300 40Z', F = 'M88 52L150 60L140 80H70Z';
    return '<rect width="380" height="80" fill="#1f1b19"/>' + inside(A, P(A, '#24406f') + waves(0, 6, 100, 70, 9, '#b9cbee', .8)) + inside(B, P(B, '#efe6cf') + dots(226, 0, 110, 84, 14, '#274a86')) + inside(D, P(D, '#a63c28') + asanoha(298, 0, 84, 82, 16, '#f3cf7a', .7)) + inside(F, P(F, '#efe6cf') + waves(68, 56, 86, 28, 6, '#274a86', .7))
      + many(80, () => C(r() * 380, r() * 80, .4 + r(), '#d99f24', .8)) + [zig(96, -2, -26, 36, 4, 6), zig(70, 34, 18, 18, 3, 4), zig(88, 52, -90, 14, 8, 6), zig(88, 52, 62, 8, 5, 5), zig(150, 60, -11, 22, 3, 4), zig(250, -2, 12, 46, 5, 6), zig(262, 44, -36, 38, 4, 6), zig(322, -2, -22, 42, 4, 5), zig(300, 40, 36, 42, 4, 6), zig(88, 52, -18, 30, 3, 4)].map(d => seam(d, 1.8)).join('') + [zig(150, 60, 78, 20, 8, 8), zig(150, 60, 112, -16, 9, 9), zig(70, 34, 46, -36, 5, 8)].map(d => seam(d, .8)).join('') + [[70, 34], [88, 52], [150, 60], [262, 44], [300, 40]].map(([x, y]) => C(x, y, 3.2, '#d99f24') + C(x - 1, y - 1, 1.2, '#fff6c4')).join('') + '<linearGradient id="fade"><stop offset="0" stop-color="#14110f" stop-opacity=".5"/><stop offset=".45" stop-color="#14110f" stop-opacity=".4"/><stop offset=".72" stop-color="#14110f" stop-opacity="0"/></linearGradient><rect width="380" height="80" fill="url(#fade)"/>'; },
};
const cardURL = theme => { if (theme === 'frost') return uri(frostCard); rs(15); return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="380" height="80" viewBox="0 0 380 80">${CARD[theme]()}</svg>`); };

const statues = {}, cards = {};
export const statueLayers = theme => (statues[theme] ||= statue(theme));
export const cardArt = theme => (cards[theme] ||= cardURL(theme));
// One stretch of a trail, in a space where a square is 62 wide. `end` is set on the last stretch.
export const trailArt = (theme, a, b, end, at) => { span = at || { t0: 0, t1: 1, d0: 0, i: 0 }; return TRAIL[theme](a, b, end); };
