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
const repeat = (w, body) => `<pattern id="p" width="${w}" height="${w}" patternUnits="userSpaceOnUse">${body}</pattern><rect width="320" height="320" fill="url(#p)"/>`;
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
  stone: () => scatter(60, (x, y) => { const k = 1.5 + r() * 4; return `<path d="M${x - k} ${y}l${k} ${-k * .6} ${k} ${k * .5} ${-k * .7} ${k * .7}z" fill="${DARK}" opacity="${o(.15 + r() * .14)}"/>` + line(`M${x - k} ${y + .8}l${k * 1.3} ${k * .6}`, 1, '#fff', .3); })
    + scatter(9, (x, y) => line(`M${x} ${y}l${6 + r() * 8} ${r() * 8 - 4} ${5 + r() * 8} ${r() * 10 - 3}`, 1, DARK, .28)),
  paper: () => scatter(260, (x, y) => { const a = r() * 6.283, l = 4 + r() * 7; return line(`M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a + .6) * l / 2).toFixed(1)} ${(Math.sin(a + .6) * l / 2).toFixed(1)} ${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)}`, .8, r() < .5 ? '#fff' : DARK, .26 + r() * .2); }),
  fabric: () => repeat(20, [[0, 0], [10, 10]].map(([x, y]) => [3, 7].map(v => line(`M${x + 1} ${y + v}h8`, 1.6, DARK, .11) + line(`M${x + 1} ${y + v + 1.4}h8`, .8, '#fff', .24)).join('')).join('')
    + [[10, 0], [0, 10]].map(([x, y]) => [3, 7].map(v => line(`M${x + v} ${y + 1}v8`, 1.6, DARK, .11) + line(`M${x + v + 1.4} ${y + 1}v8`, .8, '#fff', .24)).join('')).join('')),
  stripes: () => many(20, i => `<rect x="${i * 16}" width="8" height="320" fill="${DARK}" opacity=".07"/><rect x="${i * 16 + 8}" width="1" height="320" fill="#fff" opacity=".2"/>`),
  checks: () => many(20, i => `<rect x="${i * 16}" width="8" height="320" fill="${DARK}" opacity=".055"/><rect y="${i * 16}" width="320" height="8" fill="${DARK}" opacity=".055"/><rect x="${i * 16 + 11}" width="1" height="320" fill="#fff" opacity=".18"/><rect y="${i * 16 + 11}" width="320" height="1" fill="#fff" opacity=".18"/>`),
  ripples: () => wrap([[70, 84], [236, 196], [150, 290]].map(([x, y]) => many(6, i => { const k = 10 + i * 13, fade = 1 - i * .13; return `<circle cx="${x}" cy="${y}" r="${k}" fill="none" stroke="#fff" stroke-width="1.8" opacity="${o(.34 * fade)}"/><circle cx="${x}" cy="${y}" r="${k + 2.2}" fill="none" stroke="${DARK}" stroke-width="1" opacity="${o(.13 * fade)}"/>`; })).join('')),
  leather: () => grid(16, (x, y, i, j) => { const cx = x + 8 + r() * 6 - 3 + (j % 2) * 8, cy = y + 8 + r() * 6 - 3, k = 5.5 + r() * 2;
    const one = px => `<path d="M${(px - k).toFixed(1)} ${cy.toFixed(1)}q1 ${-k} ${k} ${-k * .9}t${k} ${k * .8}q-1 ${k} ${-k * .9} ${k}t${-k * 1.1} ${-k * .9}z" fill="none" stroke="${DARK}" stroke-width="1" opacity=".15"/>` + line(`M${(px - k * .5).toFixed(1)} ${(cy - k * .5).toFixed(1)}q${k * .5} ${-k * .4} ${k} 0`, 1, '#fff', .28);
    return one(cx) + (cx > 300 ? one(cx - 320) : ''); }),
  metal: () => many(190, () => { const y = r() * 320, x = r() * 320, l = 20 + r() * 110, col = r() < .5 ? '#fff' : DARK, op = col === '#fff' ? .2 + r() * .22 : .07 + r() * .09;
    return line(`M${x} ${y}h${l}`, .8, col, op) + (x + l > 320 ? line(`M${x - 320} ${y}h${l}`, .8, col, op) : ''); }),
  granite: () => scatter(230, (x, y) => { const t = r(), k = .8 + r() * r() * 3.4; return dot(x, y, k, t < .45 ? DARK : t < .75 ? '#fff' : '#8a4a5a', t < .45 ? .22 : .3); }),
  slate: () => scatter(46, (x, y) => { const w = 16 + r() * 30, h = 3 + r() * 6; return `<path d="M${x} ${y}l${w * .6} ${-h} ${w * .4} ${h * .5} ${-w * .5} ${h}z" fill="${r() < .6 ? DARK : '#fff'}" opacity="${o(.06 + r() * .07)}"/>` + line(`M${x} ${y}l${w * .6} ${-h} ${w * .4} ${h * .5}`, .8, '#fff', .22); }),
  carbon: () => repeat(32, [[0, 0], [16, 16]].map(([x, y]) => many(3, n => line(`M${x + 2} ${y + 3.5 + n * 4.5}h12`, 2.4, n === 1 ? '#fff' : DARK, n === 1 ? .16 : .12))).join('')
    + [[16, 0], [0, 16]].map(([x, y]) => many(3, n => line(`M${x + 3.5 + n * 4.5} ${y + 2}v12`, 2.4, n === 1 ? '#fff' : DARK, n === 1 ? .1 : .14))).join('')),
  dots: () => grid(20, (x, y) => dot(x + 10, y + 10, 2.4, DARK, .15) + dot(x + 9.4, y + 9.4, .9, '#fff', .3)),
  diamonds: () => many(17, i => { const v = i * 40 - 320; return line(`M${v} 0l320 320M${v + 320} 0l-320 320M${v + 640} 0l-320 320M${v + 320} 0l320 320`, 1, '#fff', .24); }) + grid(40, (x, y) => `<path d="M${x + 20} ${y - 4}l4 4-4 4-4-4z" fill="${DARK}" opacity=".16"/>`),
  hexagons: () => `<pattern id="p" width="28" height="48" patternUnits="userSpaceOnUse" patternTransform="scale(1.428571 1.333333)">${line('M14 0l14 8v16l-14 8L0 24V8zM14 32v16', 1, DARK, .15)}${line('M1 9l13-7.600 13 7.600', .8, '#fff', .3)}</pattern><rect width="320" height="320" fill="url(#p)"/>`,
  bricks: () => many(8, j => line(`M0 ${j * 40 + 1}H320M0 ${j * 40 + 21}H320`, 1.4, DARK, .14) + line(`M0 ${j * 40 + 3}H320M0 ${j * 40 + 23}H320`, .8, '#fff', .24)
    + many(8, i => line(`M${i * 40 + 10} ${j * 40 + 1}v20M${i * 40 + 30} ${j * 40 + 21}v20`, 1.4, DARK, .14))),
  starry: () => scatter(46, (x, y) => dot(x, y, .7 + r() * 1.1, '#fff', .45 + r() * .4)) + scatter(9, (x, y) => { const k = 3 + r() * 3.5; return `<path d="M${x} ${y - k}q${k * .15} ${k * .85} ${k} ${k}q${-k * .85} ${k * .15} ${-k} ${k}q${-k * .15} ${-k * .85} ${-k} ${-k}q${k * .85} ${-k * .15} ${k} ${-k}z" fill="#fff" opacity=".7"/>`; }) + scatter(12, (x, y) => { const k = 3 + r() * 2.5; return `<path d="M${x} ${y - k}q${k * .15} ${k * .85} ${k} ${k}q${-k * .85} ${k * .15} ${-k} ${k}q${-k * .15} ${-k * .85} ${-k} ${-k}q${k * .85} ${-k * .15} ${k} ${-k}z" fill="#3d2a8c" opacity=".28"/>`; }),
};

export const drawn = name => {
  seed = 5;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">${ART[name]()}</svg>`)}")`;
};
