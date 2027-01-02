// Board textures drawn as shapes: quiet enough to sit under the pieces, each with its own kind of mark.
// A tile is four squares wide (80 units a square) and repeats without a seam. Felt stays a noise grain in looks.js.
let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const DARK = '#1c1438', o = v => v.toFixed(3);
const line = (d, w, col, op) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" opacity="${o(op)}"/>`;
const dot = (x, y, k, col, op) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k.toFixed(1)}" fill="${col}" opacity="${o(op)}"/>`;
// anything crossing an edge is drawn again on the far side
const wrap = body => [-320, 0, 320].map(dx => [-320, 0, 320].map(dy => `<g transform="translate(${dx} ${dy})">${body}</g>`).join('')).join('');
const scatter = (n, draw) => { const all = many(n, () => { const x = r() * 320, y = r() * 320, reach = 24;
  const art = draw(x, y); return [-320, 0, 320].flatMap(dx => [-320, 0, 320].filter(dy => x + dx > -reach && x + dx < 320 + reach && y + dy > -reach && y + dy < 320 + reach)
    .map(dy => (dx || dy ? `<g transform="translate(${dx} ${dy})">${art}</g>` : art))).join(''); }); return all; };
// a line that wanders across the whole tile and comes back to the height it left from
const across = (y, a, b) => { const p = r() * 6.283, q = r() * 6.283; return Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${i * 8} ${(y + a * Math.sin(i / 40 * 6.283 + p) + b * Math.sin(i / 40 * 25.13 + q)).toFixed(1)}`).join(''); };
const grid = (step, draw) => many(320 / step, j => many(320 / step, i => draw(i * step, j * step, i, j)));

const ART = {
  wood: () => {
    const k = .42;
    let out = '';
    for (let y = 3; y < 320; y += 5 + r() * 7) {
      const a = 1 + r() * 2.5, p = r() * 6.283, b = r() * 1.4, q = r() * 6.283, light = r() < .35;
      const d = Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${i * 8} ${(y + a * Math.sin(i / 40 * 6.283 + p) + b * Math.sin(i / 40 * 18.85 + q)).toFixed(1)}`).join('');
      out += line(d, .6 + r() * 1.5, light ? '#fff' : '#3a1c05', (light ? .6 : .35 + r() * .65) * k);
    }
    const knot = (x, y) => [9, 6, 3.4, 1.4].map((s, i) => `<ellipse cx="${x}" cy="${y}" rx="${s * 1.9}" ry="${s * .75}" fill="${i === 3 ? '#3a1c05' : 'none'}" stroke="#3a1c05" opacity="${o(k * (i === 3 ? 1.1 : .8))}"/>`).join('');
    return out + knot(118, 52) + knot(262, 214);
  },
  marble: () => wrap(['M-10 40C50 60 70 20 130 70S190 160 260 150S330 190 340 200', 'M60-10C80 50 40 100 90 150S130 250 110 330', 'M200-10C190 40 250 60 240 110S300 220 270 330', 'M130 70C160 90 170 80 200 96M90 150C60 170 40 165 10 190M240 110C270 105 280 120 310 112M120 250C160 245 180 270 215 262']
    .map((d, i) => line(d, 9, '#fff', .12) + line(d, 2.4, '#fff', .34) + line(d, 1, DARK, i === 3 ? .16 : .24)).join('')),
  paper: () => scatter(260, (x, y) => { const a = r() * 6.283, l = 4 + r() * 7; return line(`M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a + .6) * l / 2).toFixed(1)} ${(Math.sin(a + .6) * l / 2).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}`, .8, r() < .5 ? '#fff' : DARK, .26 + r() * .2); }),
  stripes: () => many(20, i => `<rect x="${i * 16}" width="8" height="320" fill="${DARK}" opacity=".07"/><rect x="${i * 16 + 8}" width="1" height="320" fill="#fff" opacity=".2"/>`),
  ripples: () => wrap([[70, 84], [236, 196], [150, 290]].map(([x, y]) => many(6, i => { const k = 10 + i * 13, fade = 1 - i * .13; return `<circle cx="${x}" cy="${y}" r="${k}" fill="none" stroke="#fff" stroke-width="1.8" opacity="${o(.34 * fade)}"/><circle cx="${x}" cy="${y}" r="${k + 2.2}" fill="none" stroke="${DARK}" stroke-width="1" opacity="${o(.13 * fade)}"/>`; })).join('')),
  metal: () => many(190, () => { const y = r() * 320, x = r() * 320, l = 20 + r() * 110, col = r() < .5 ? '#fff' : DARK, op = col === '#fff' ? .2 + r() * .22 : .07 + r() * .09;
    return line(`M${x} ${y}h${l}`, .8, col, op) + (x + l > 320 ? line(`M${x - 320} ${y}h${l}`, .8, col, op) : ''); }),
  starry: () => scatter(46, (x, y) => dot(x, y, .7 + r() * 1.1, '#fff', .45 + r() * .4)) + scatter(9, (x, y) => { const k = 3 + r() * 3.5; return `<path d="M${x} ${y - k}q${k * .15} ${k * .85} ${k} ${k}q${-k * .85} ${k * .15} ${-k} ${k}q${-k * .15} ${-k * .85} ${-k} ${-k}q${k * .85} ${-k * .15} ${k} ${-k}z" fill="#fff" opacity=".7"/>`; }) + scatter(12, (x, y) => { const k = 3 + r() * 2.5; return `<path d="M${x} ${y - k}q${k * .15} ${k * .85} ${k} ${k}q${-k * .85} ${k * .15} ${-k} ${k}q${-k * .15} ${-k * .85} ${-k} ${-k}q${k * .85} ${-k * .15} ${k} ${-k}z" fill="#3d2a8c" opacity=".28"/>`; }),
};

/* ---------- textures made square by square: each square is its own tile, brick wall, slab or patch ---------- */
const rect = (x, y, w, h, fill, op, rx = 1.5) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${rx}" fill="${fill}" opacity="${o(op)}"/>`;
const shade = (a = .03, b = .06) => rect(1, 1, 78, 78, r() < .5 ? '#fff' : DARK, a + r() * (b - a), 3);
// the raised edge of a slab: lit from the top left
const bevel = (inset = 3, w = 2.6) => line(`M${inset} ${80 - inset - 3}V${inset + 3}q0-3 3-3H${80 - inset - 3}`, w, '#fff', .45) + line(`M${80 - inset} ${inset + 4}V${80 - inset - 3}q0 3-3 3H${inset + 4}`, w, DARK, .28);
const chip = (x, y, k, fill, op) => `<path d="M${(x - k).toFixed(1)} ${y.toFixed(1)}l${k.toFixed(1)} ${(-k * .7).toFixed(1)} ${k.toFixed(1)} ${(k * .5).toFixed(1)} ${(-k * .7).toFixed(1)} ${(k * .8).toFixed(1)}z" fill="${fill}" opacity="${o(op)}"/>`;
const brick = (x, y, w, h) => rect(x, y, w, h, r() < .5 ? '#fff' : DARK, .02 + r() * .065) + line(`M${x + 1.5} ${y + 1}h${w - 3}`, 1.4, '#fff', .42) + line(`M${x + 1.5} ${y + h - .6}h${w - 3}`, 1.4, DARK, .26)
  + many(3, () => dot(x + 3 + r() * Math.max(1, w - 6), y + 4 + r() * (h - 7), .5 + r(), DARK, .2));

const SQUARE = {
  bricks: () => rect(0, 0, 80, 80, DARK, .1, 0) + [[39, 39], [19, 39, 19], [39, 39], [19, 39, 19]].map((widths, row) => { let x = .5; return widths.map(w => { const b = brick(x, row * 20 + .8, w, 18.4); x += w + 1; return b; }).join(''); }).join(''),
  stone: () => shade() + bevel() + many(26, () => chip(8 + r() * 62, 8 + r() * 62, .8 + r() * 2, DARK, .09 + r() * .11))
    + line(`M${10 + r() * 10} ${48 + r() * 8}l11 ${3 + r() * 4} 7 -2 9 ${6 + r() * 3}`, 1.1, DARK, .24),
  // polished: a crisp narrow edge, coarse grains and a gloss across one corner
  granite: () => shade() + bevel(2, 1.6) + many(64, () => { const t = r(); return dot(6 + r() * 68, 6 + r() * 68, .7 + r() * r() * 3, t < .45 ? DARK : t < .75 ? '#fff' : '#8a4a5a', t < .45 ? .26 : .36); })
    + line(`M9 ${30 + r() * 8}L${30 + r() * 8} 9`, 5, '#fff', .16),
  // split in layers: stepped ledges with a ragged lip
  slate: () => shade() + bevel(2.5, 1.8) + [18, 38, 58].map(y => { const j = () => (r() - .5) * 9, d = `M4 ${y + j()}L22 ${y + j()}L40 ${y + j()}L58 ${y + j()}L76 ${y + j()}`;
    return `<path d="${d}V${y + 13}H4Z" fill="${r() < .6 ? DARK : '#fff'}" opacity="${o(.05 + r() * .06)}"/>` + line(d, 1.3, DARK, .25) + `<g transform="translate(0 1.6)">${line(d, .9, '#fff', .3)}</g>`; }).join(''),
  // a pebbled hide with a line of stitches round it
  leather: () => shade() + many(6, j => many(6, i => { const x = 10 + i * 12 + (j % 2) * 5 + r() * 4 - 2, y = 10 + j * 12 + r() * 4 - 2, k = 3.6 + r() * 1.8;
    return x > 70 ? '' : `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${k.toFixed(1)}" ry="${(k * .8).toFixed(1)}" fill="none" stroke="${DARK}" opacity=".15"/>` + line(`M${x - k * .6} ${y - k * .5}q${k * .6} ${-k * .5} ${k * 1.2} 0`, 1, '#fff', .25); }))
    + `<rect x="4.500" y="4.500" width="71" height="71" rx="6" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="5 4" opacity=".55"/><rect x="5.500" y="5.500" width="71" height="71" rx="6" fill="none" stroke="${DARK}" stroke-width="1" stroke-dasharray="5 4" opacity=".3"/>`,
  // a patch of basket weave with a hem
  fabric: () => shade() + many(7, j => many(7, i => { const x = 5 + i * 10, y = 5 + j * 10; return [3, 7].map(v => ((i + j) % 2 ? line(`M${x + v} ${y + 1}v8`, 1.8, DARK, .13) + line(`M${x + v + 1.4} ${y + 1}v8`, .9, '#fff', .28) : line(`M${x + 1} ${y + v}h8`, 1.8, DARK, .13) + line(`M${x + 1} ${y + v + 1.4}h8`, .9, '#fff', .28))).join(''); })) + bevel(2, 1.8),
  // a carbon panel: the weave under a clear coat, framed
  carbon: () => shade() + many(4, j => many(4, i => { const x = 8 + i * 16, y = 8 + j * 16; return many(3, n => ((i + j) % 2 ? line(`M${x + 2} ${y + 3.5 + n * 4.5}h12`, 2.6, n === 1 ? '#fff' : DARK, n === 1 ? .2 : .15) : line(`M${x + 3.5 + n * 4.5} ${y + 2}v12`, 2.6, n === 1 ? '#fff' : DARK, n === 1 ? .14 : .18))); }))
    + bevel(3, 2.2) + line(`M10 ${34 + r() * 8}L${34 + r() * 8} 10`, 7, '#fff', .1),
  // four by four small checks inside a framed square
  checks: () => shade() + many(4, j => many(4, i => rect(8 + i * 16, 8 + j * 16, 16, 16, (i + j) % 2 ? '#fff' : DARK, (i + j) % 2 ? .1 + r() * .05 : .05 + r() * .04, 0))) + bevel(3, 2.2),
  // a studded plate: rows of domed studs, larger ones at the corners
  dots: () => shade() + bevel(2, 1.8) + many(3, j => many(3, i => { const x = 24 + i * 16, y = 24 + j * 16; return dot(x + .8, y + 1, 3.4, DARK, .2) + dot(x, y, 3.2, '#fff', .14) + dot(x - 1, y - 1.2, 1.2, '#fff', .45); }))
    + [[11, 11], [69, 11], [11, 69], [69, 69]].map(([x, y]) => dot(x + .8, y + 1, 4.6, DARK, .24) + dot(x, y, 4.2, '#fff', .18) + dot(x - 1.4, y - 1.6, 1.6, '#fff', .55)).join(''),
  // one large diamond inlaid in each square
  diamonds: () => shade() + bevel(2, 1.8) + `<path d="M40 9L71 40 40 71 9 40z" fill="${r() < .5 ? '#fff' : DARK}" opacity="${o(.07 + r() * .05)}"/>` + line('M9 40L40 9l31 31', 2, '#fff', .45) + line('M71 40L40 71 9 40', 2, DARK, .26)
    + `<path d="M40 30l10 10-10 10-10-10z" fill="${DARK}" opacity=".13"/>` + line('M30 40l10-10 10 10', 1.2, '#fff', .4),
  // a honeycomb of tiles filling the square
  hexagons: () => rect(0, 0, 80, 80, DARK, .08, 0) + [[14, 14], [40, 14], [66, 14], [27, 40], [53, 40], [14, 66], [40, 66], [66, 66]].map(([x, y]) =>
    `<path d="M${x} ${y - 13.500}l12 6.800v13.400l-12 6.800-12-6.800v-13.400z" fill="${r() < .5 ? '#fff' : DARK}" opacity="${o(.04 + r() * .07)}"/>` + line(`M${x - 12} ${y + 6}v-12.700l12-6.800 12 6.800`, 1.3, '#fff', .42) + line(`M${x + 12} ${y - 6}v12.700l-12 6.800-12-6.800`, 1.3, DARK, .24)).join(''),
};
// four different squares, dealt over the sixteen of a tile so that like ones are not neighbours
const dealt = name => `<defs>${many(4, i => `<g id="v${i}">${SQUARE[name]()}</g>`)}</defs>` + many(4, row => many(4, col => `<use href="#v${((col + (row >> 1)) % 2) + 2 * ((row + (col >> 1)) % 2)}" x="${col * 80}" y="${row * 80}"/>`));

export const drawn = name => {
  seed = 5;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">${Object.hasOwn(SQUARE, name) ? dealt(name) : ART[name]()}</svg>`)}")`;
};
