// The player card in three parts that mix freely: a background scene, an overlay drifting over it, and a border
// with ornaments that reach past the card's edge. Everything is drawn here, and everything that moves is CSS.
import { cog } from './finishes.js';

let seed = 5; const rs = s => (seed = s); const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const C = (x, y, k, fill, o = 1, extra = '') => `<circle cx="${x}" cy="${y}" r="${k}" fill="${fill}" opacity="${o}" ${extra}/>`;
const L = (d, w, col, o = 1, extra = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" ${extra}/>`;
const P = (d, fill, o = 1, line = 'none', w = 1) => `<path d="${d}" fill="${fill}" opacity="${o}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"/>`;
const twice = (d, w, col, edge) => L(d, w + 2.6, edge) + L(d, w, col);
const svg = (w, h, body, cls = '', extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="0 0 ${w} ${h}" ${extra}>${body}</svg>`;
const tile = (w, h, body) => `url("data:image/svg+xml,${encodeURIComponent(svg(w, h, body, '', `width="${w}" height="${h}"`))}")`;
const star = (x, y, k, fill, o = 1) => P(`M${x} ${y - k}Q${x + k * .18} ${y - k * .18} ${x + k} ${y}Q${x + k * .18} ${y + k * .18} ${x} ${y + k}Q${x - k * .18} ${y + k * .18} ${x - k} ${y}Q${x - k * .18} ${y - k * .18} ${x} ${y - k}Z`, fill, o);
const flower = (x, y, k, petal, heart, line) => many(5, i => { const a = i * 1.2566 - 1.57; return C(x + Math.cos(a) * k * .8, y + Math.sin(a) * k * .8, k * .68, petal, 1, `stroke="${line}" stroke-width=".9"`); }) + C(x, y, k * .5, heart);
const leaf = (x, y, turn, k, fill = '#5fbf3a', line = '#17440f') => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${P('M0 0C4-7 12-7 16 0C12 7 4 7 0 0Z', fill, 1, line, 1.2)}${L('M1 0H13', .8, '#e4ffb8')}</g>`;
const flake = (x, y, k) => many(3, i => `<g transform="rotate(${i * 60} ${x} ${y})">${L(`M${x - k} ${y}H${x + k}`, 3.6, '#2a6f9f')}</g>`) + many(3, i => `<g transform="rotate(${i * 60} ${x} ${y})">${L(`M${x - k} ${y}H${x + k}`, 1.8, '#f2fcff')}</g>`) + C(x, y, k * .22, '#f2fcff');
const gem = (x, y, k, mid, lit, line) => P(`M${x} ${y - k}L${x + k * .8} ${y}L${x} ${y + k}L${x - k * .8} ${y}Z`, mid, 1, line, 1.4) + P(`M${x} ${y - k}L${x - k * .8} ${y}H${x}Z`, lit);
const spin = (x, y, k, fill, hole, seconds, back) => `<g transform="translate(${x} ${y})"><g class="spin${back ? ' back' : ''}" style="--t:${seconds}s">${cog(k, fill, hole)}</g></g>`;
const skyline = stops => `linear-gradient(${stops})`;

/* ---------- backgrounds: a sky, then layers that only slide, turn or fade ---------- */
// a hanging storm ceiling, lit along its lower rim, that repeats without a seam
const ceiling = (w, base, k, top, body, rim) => {
  const puffs = Array.from({ length: 13 }, (_, i) => [i * w / 13 + r() * 10, base + r() * 9 - 4, k * (.55 + r() * .75)]);
  const all = (fill, dy, h) => puffs.map(([x, y, s]) => [x - w, x, x + w].map(px => C(px, y + dy, s, fill)).join('')).join('') + `<rect x="-2" y="-40" width="${w + 4}" height="${40 + h}" fill="${fill}"/>`;
  return tile(w, 80, `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${base + k}"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${body}"/></linearGradient></defs>${all(rim, 1.8, base - 3)}${all('url(#g)', 0, base)}`);
};
// hills or waves that repeat: w wide, their crests at y
const swell = (w, y, depth, fill, line) => tile(w, 80, P(`M0 ${y}Q${w / 4} ${y - depth} ${w / 2} ${y}T${w} ${y}V80H0Z`, fill) + L(`M0 ${y}Q${w / 4} ${y - depth} ${w / 2} ${y}T${w} ${y}`, 1.6, line));
const bubbles = (n, fill, line) => tile(90, 80, many(n, () => { const x = 8 + r() * 74, y = 8 + r() * 64, k = 1.5 + r() * 4; return C(x, y, k, fill, .55, `stroke="${line}" stroke-width=".8"`) + C(x - k * .3, y - k * .3, k * .25, '#fff', .9); }));
const dust = (n, w, h, col, big) => tile(w, h, many(n, () => C(4 + r() * (w - 8), 4 + r() * (h - 8), .4 + r() * big, col, .4 + r() * .6)));
const bolt = (d, fork) => tile(80, 80, [[9, '#1d7fe8', .35], [4.5, '#6cc4ff', .9], [1.8, '#fff', 1]].map(([w, c, o]) => L(d, w, c, o) + L(fork, w * .55, c, o)).join(''));

const layer = (cls, image = '', style = '') => ({ cls, image, style });
const SCENES = {
  storm: () => ({ sky: skyline('#0a1230,#1c3366 60%,#2c4a84'), layers: [
    layer('roll', ceiling(380, 34, 15, '#1b2a55', '#3a5290', '#8fb0ea'), '--w:380px;--t:38s'),
    layer('bolt a', bolt('M46 2L34 26L46 32L28 54L40 58L24 80', 'M34 26L18 38L20 48')), layer('bolt b', bolt('M36 2L48 22L38 30L52 50L46 56L54 80', 'M38 30L26 44')),
    layer('roll', ceiling(320, 12, 13, '#070d22', '#17244a', '#5873b4'), '--w:320px;--t:19s'), layer('sheet')] }),
  frost: () => ({ sky: skyline('#041027,#0d2f52 65%,#2a6488'), layers: [
    layer('roll', dust(26, 190, 44, '#fff', 1), '--w:190px;--t:90s'), layer('aurora one'), layer('aurora two'),
    layer('still', tile(380, 80, P('M0 80L40 44L66 62L108 30L150 66L190 46L232 68L284 28L326 60L352 44L380 62V80Z', '#16486e') + P('M108 30l14 12-9-2-5 7-6-8-8 3ZM284 28l16 13-10-2-6 8-5-9-9 3ZM40 44l10 8-7-1-3 5-4-6-6 2Z', '#e8f8ff') + P('M0 80V68q60-10 120-2t130-4t130 4v14Z', '#cfeaff')))] }),
  venom: () => ({ sky: skyline('#180a2b,#2f1550 55%,#3d2a52'), layers: [
    layer('rise', bubbles(6, '#6fbf3a', '#c9ff8a'), '--h:80px;--t:9s'), layer('roll', swell(190, 60, 12, '#2f7a24', '#6fcf3f'), '--w:190px;--t:11s'),
    layer('rise', bubbles(4, '#b6f26a', '#2f7a24'), '--h:80px;--t:5s'), layer('roll rev', swell(130, 70, 10, '#7fd43a', '#e2ffb0'), '--w:130px;--t:6s'),
    layer('drips', tile(120, 80, [[14, 22], [52, 10], [86, 30], [106, 14]].map(([x, h]) => P(`M${x - 5} 0h10q-2 6-2 ${h - 8}a3 3.500 0 1 1-6 0q0-${h - 14}-2-${h - 8}Z`, '#8fdc4a')).join('') + P('M0 0H120V4Q90 9 60 4T0 4Z', '#8fdc4a')))] }),
  forest: () => ({ sky: skyline('#0b2a24,#1c5a40 60%,#3d8c56'), layers: [
    layer('rays'), layer('still', tile(380, 80, many(17, i => P(`M${i * 24 - 12} 80l18-${32 + r() * 30} 18 ${32 + r() * 30}z`, '#134a33')))),
    layer('sway', tile(380, 80, many(12, i => P(`M${i * 34} 80l17-${20 + r() * 24} 17 ${20 + r() * 24}z`, '#0d3324') ) + P('M0 80V72q90-8 190-1t190-3v12Z', '#08261b'))),
    layer('still', tile(380, 80, P('M0 0H380V8q-18 14-36 2t-44 4t-52-6t-64 6t-70-4t-64 5t-50-6Z', '#0a2c1e') + many(22, () => leaf(r() * 370, 4 + r() * 8, r() * 180, .55, '#1e5b3a', '#0a2c1e'))))] }),
  blossom: () => ({ sky: skyline('#3c1c55,#8c3a70 55%,#ff9a8a'), layers: [
    layer('moon'), layer('still', tile(380, 80, P('M0 80V62q50-26 110-4t130-10t140 6v26Z', '#5a2355') + P('M0 80V72q70-14 150-2t230-6v16Z', '#3a1440'))),
    layer('shimmer', tile(76, 80, L('M6 70h16M40 75h22M60 66h10', 1.4, '#ffd1e1', .8))),
    layer('branch', tile(380, 80, L('M390 6Q320 22 276 14T190 22M318 17q-8 18-34 22', 4, '#3a1a2a') + [[196, 22, 5], [226, 18, 4], [276, 14, 6], [286, 38, 4.5], [320, 16, 5], [350, 12, 6.5], [255, 26, 3.5]].map(([x, y, k]) => flower(x, y, k, '#ffb3d0', '#ffd23f', '#8c2b55')).join('')))] }),
  cosmos: () => ({ sky: skyline('#07041c,#160c40 60%,#2a1458'), layers: [
    layer('nebula'), layer('roll', dust(30, 200, 80, '#fff', 1.1), '--w:200px;--t:70s'), layer('roll', dust(9, 150, 80, '#9fe8ff', 1.8), '--w:150px;--t:26s'),
    layer('planet', tile(60, 50, `<g transform="rotate(-16 30 25)">${L('M4 25A26 7 0 0 1 56 25', 2.4, '#ffe9a8', .7)}${C(30, 25, 14, '#ff9f5a')}${P('M17 21q13 7 27 1v5q-14 6-27 0Z', '#ffc98a', .8)}${L('M4 25A26 7 0 0 0 56 25', 2.4, '#ffe9a8')}</g>`)),
    layer('comet')] }),
  clockwork: () => ({ sky: skyline('#2a160a,#4a2a10 60%,#6b3f18'), layers: [
    { cls: 'works', html: svg(380, 80, `<g opacity=".55">${spin(236, 8, 30, '#8a5a1e', '#2a160a', 26)}${spin(282, 44, 17, '#a8741c', '#2a160a', 13, true)}${spin(150, 78, 26, '#7a4a1a', '#2a160a', 22, true)}${spin(352, 70, 34, '#8a5a1e', '#2a160a', 30)}${spin(318, 12, 10, '#c98a2e', '#2a160a', 7)}</g>`, '', 'preserveAspectRatio="xMidYMid slice"') },
    layer('pendulum', tile(30, 80, L('M15 0V58', 3, '#d9a64a') + C(15, 66, 11, '#f2c25a', 1, 'stroke="#5a3310" stroke-width="2"') + C(11, 62, 3, '#fff0c0')))] }),
  kintsugi: () => ({ sky: skyline('#0f1730,#1d2c52 60%,#31436e'), layers: [
    layer('sun'), layer('roll', swell(96, 58, 16, '#233c70', '#7f9bd0'), '--w:96px;--t:13s'), layer('roll rev', swell(72, 70, 14, '#16294f', '#a8bfe8'), '--w:72px;--t:8s'),
    { cls: 'seams', html: svg(380, 80, ['M240 0L228 22L252 38L232 58L246 80', 'M228 22L190 30L160 16', 'M252 38L300 46L322 30L380 40', 'M232 58L196 70'].map((d, i) => L(d, 3.4, '#8a6410') + L(d, 1.8, '#e8ab22') + `<path class="glint" style="--d:${i * .35}s" pathLength="100" d="${d}" fill="none" stroke="#fff6c4" stroke-width="2.6" stroke-linecap="round"/>`).join(''), '', 'preserveAspectRatio="xMidYMid slice"') }] }),
};

/* ---------- overlays: what drifts across the card ---------- */
const scatter = (w, h, n, draw) => tile(w, h, many(n, i => draw(9 + r() * (w - 18), 9 + r() * (h - 18), i)));
const OVERLAYS = {
  frost: () => [layer('fall sway', scatter(90, 90, 9, (x, y) => C(x, y, 1.6 + r() * 1.6, '#fff', .9, 'stroke="#7fa8d8" stroke-width=".5"')), '--h:90px;--t:6s'), layer('fall', scatter(70, 70, 10, (x, y) => C(x, y, .7 + r(), '#fff', .75)), '--h:70px;--t:9s')],
  storm: () => [layer('pour', scatter(60, 60, 9, (x, y) => L(`M${x} ${y}l-4 11`, 1.3, '#b8dcff', .4 + r() * .5)))],
  venom: () => [layer('rise', scatter(100, 90, 6, (x, y) => { const k = 2 + r() * 4; return C(x, y, k, '#9dff3c', .35, 'stroke="#d6ff9a" stroke-width="1.2"') + C(x - k * .3, y - k * .3, k * .25, '#fff'); }), '--h:90px;--t:4.5s')],
  forest: () => [layer('wander one', scatter(130, 80, 5, (x, y) => C(x, y, 5, '#e8ff7a', .25) + C(x, y, 1.8, '#f6ffc0'))), layer('wander two', scatter(170, 80, 5, (x, y) => C(x, y, 4, '#ffe97a', .25) + C(x, y, 1.4, '#fff7c0')))],
  blossom: () => [layer('fall sway', scatter(110, 90, 6, (x, y) => `<g transform="translate(${x} ${y}) rotate(${r() * 360})">${P('M0-6C5-5 6 3 0 6C-6 3-5-5 0-6Z', r() < .5 ? '#ff9ac8' : '#ffd1e1', .95, '#8c2b55', .7)}</g>`), '--h:90px;--t:5s')],
  cosmos: () => [layer('shoot one', tile(60, 30, L('M2 28L50 6', 2.2, '#bfe8ff', .55) + L('M30 15L50 6', 2, '#fff') + star(51, 6, 5, '#fff'))), layer('shoot two', tile(60, 30, L('M12 24L50 6', 1.6, '#ffd9f4', .6) + star(51, 6, 3.6, '#fff'))), layer('twinkle', scatter(120, 80, 5, (x, y) => star(x, y, 2 + r() * 3, '#fff')))],
  clockwork: () => [layer('fall sway', scatter(130, 90, 5, (x, y) => `<g transform="translate(${x} ${y}) rotate(${r() * 45})">${cog(3.5 + r() * 3, r() < .5 ? '#f2c25a' : '#d98a4a', '#3a2110')}</g>`), '--h:90px;--t:7s')],
  kintsugi: () => [layer('rise', scatter(90, 90, 7, (x, y) => `<g transform="translate(${x} ${y}) rotate(${r() * 90})">${P('M0-3.500L2.600-.5L1 3L-3 1Z', '#ffd45a', 1, '#8a6410', .6)}</g>`), '--h:90px;--t:8s'), layer('twinkle', scatter(100, 80, 4, (x, y) => star(x, y, 3 + r() * 2.5, '#fff3b0')))],
};

/* ---------- borders: a rim, then ornaments on the corners and edges ---------- */
const art = (cls, w, h, body, extra = '') => svg(w, h, body, cls, extra);
const corners = (body, spots = ['tl', 'tr', 'bl', 'br'], size = 40) => spots.map(s => art(`c ${s}`, size, size, body)).join('');
const along = (cls, w, h, body) => art(`run ${cls}`, w, h, body, 'preserveAspectRatio="none"');
// something hanging the whole way along an edge: a strip that repeats
const strip = (cls, w, h, body) => `<i class="strip ${cls}" style="background-image:${tile(w, h, body).replaceAll('"', "'")}"></i>`;

const gold = (lit, mid, dark) => `linear-gradient(135deg,${lit},${mid} 22%,${dark} 42%,${lit} 62%,${mid} 80%,${lit})`;
const scroll = (dark, mid, lit) => twice('M4 38V16C4 8 10 4 18 4H38', 4.2, mid, dark) + twice('M11 30C8 18 16 10 27 11C34 12 33 22 26 22C21 22 20 16 25 16', 2.4, lit, dark) + C(8, 8, 5, mid, 1, `stroke="${dark}" stroke-width="1.6"`) + C(6.6, 6.6, 1.6, '#fff');
const BORDERS = {
  bronze: () => ({ rim: gold('#f0b27a', '#b9773f', '#5a2f12'), width: 5, html: corners(P('M3 30V8q0-5 5-5h22l-6 8H14q-3 0-3 3v10Z', '#c98a52', 1, '#4a240c', 1.8) + [[8, 8], [22, 6.5], [6.5, 22]].map(([x, y]) => C(x, y, 2.6, '#f7c99a', 1, 'stroke="#4a240c" stroke-width="1.2"')).join('')) }),
  silver: () => ({ rim: gold('#fff', '#aeb6c9', '#59617a'), width: 4, html: corners(twice('M4 36V14Q4 4 14 4H36', 3, '#dfe5f2', '#3d455c') + twice('M9 24Q10 10 24 9M9 24q8-1 7-8M24 9q-1 8-8 7', 2, '#eef2fa', '#3d455c') + gem(9, 9, 6, '#3f8fe0', '#a8dcff', '#1d2a4a')) + art('crest', 60, 24, twice('M6 13H22M38 13H54', 2.4, '#dfe5f2', '#3d455c') + gem(30, 13, 9, '#3f8fe0', '#a8dcff', '#1d2a4a')) }),
  gold: () => ({ rim: gold('#fff3b8', '#d99f24', '#6e4a0c'), width: 5, sheen: true, html: corners(scroll('#5a3a00', '#f2bd33', '#ffd96a'), undefined, 44) + art('crest', 64, 26, P('M4 14Q20 14 26 4L32 10L38 4Q44 14 60 14Q46 16 40 22H24Q18 16 4 14Z', '#f2bd33', 1, '#5a3a00', 1.8) + gem(32, 15, 8, '#d3143c', '#ff6b6b', '#5a3a00')) }),
  royal: () => ({ rim: gold('#c9b8ff', '#6a4cf0', '#2a1870'), width: 6, sheen: true, html: corners(P('M4 4H30Q26 12 18 14Q12 18 12 30Q6 26 4 16Z', '#ffc53d', 1, '#5a3a00', 1.8) + gem(12, 12, 6.500, '#8a5bff', '#d6c4ff', '#2a1870')) + art('crest high', 64, 34, P('M8 28L4 8L19 17L32 3L45 17L60 8L56 28Z', '#ffc53d', 1, '#5a3a00', 2) + P('M9 24H55V30H9Z', '#d99f24', 1, '#5a3a00', 1.4) + [[4, 8], [32, 4], [60, 8]].map(([x, y]) => C(x, y, 3.2, '#fff0b0', 1, 'stroke="#5a3a00" stroke-width="1.2"')).join('') + gem(32, 20, 6, '#d3143c', '#ff7a7a', '#5a1020')) }),
  foil: () => ({ rim: 'repeating-linear-gradient(115deg,#a06c08 0 7px,#ffe27a 7px 12px,#d39a20 12px 19px,#fff6c4 19px 22px)', width: 6, sheen: true, html: corners(many(12, i => `<g transform="rotate(${i * 30} 14 14)">${P(`M14 ${i % 2 ? 4 : 0}L16.400 14H11.600Z`, '#ffd75e', 1, '#6e4a0c', .8)}</g>`) + C(14, 14, 5, '#fff3b0', 1, 'stroke="#6e4a0c" stroke-width="1.4"'), undefined, 28) + '<i class="glimmer a"></i><i class="glimmer b"></i>' }),
  holo: () => ({ rim: 'linear-gradient(115deg,#ff9ad5,#ffd98a 16%,#9affc4 32%,#8ad8ff 48%,#c4a0ff 66%,#ff9ad5 82%,#ffd98a)', width: 6, cls: 'shift', html: corners(gem(15, 15, 13, '#b98cff', '#e8ffff', '#4a2f8a') + gem(15, 15, 6, '#7ff0d0', '#fff', '#4a2f8a'), undefined, 30) + '<i class="glimmer a"></i><i class="glimmer b"></i><i class="glimmer c"></i>' }),
  galaxy: () => ({ rim: 'radial-gradient(#fff 1px,transparent 1.6px) 0 0/13px 11px,linear-gradient(135deg,#59d9ff,#2a1458 30%,#8a2fb8 55%,#160c40 75%,#59d9ff)', width: 7, html: art('c tl', 40, 40, P('M26 6A16 16 0 1 0 34 30A13 13 0 1 1 26 6Z', '#ffe9a8', 1, '#5a4a10', 1.6)) + art('c br', 40, 40, `<g transform="rotate(-20 20 20)">${C(20, 20, 10, '#ff8a5a', 1, 'stroke="#3a1a40" stroke-width="1.6"')}${L('M2 20A18 5 0 0 0 38 20', 2.6, '#9fe8ff')}</g>`) + art('c tr', 40, 40, star(22, 18, 13, '#fff') + star(8, 30, 5, '#9fe8ff')) + art('c bl', 40, 40, star(18, 22, 10, '#ffd9f4') + star(32, 8, 4, '#fff')) }),
  velvet: () => ({ rim: 'repeating-linear-gradient(45deg,#ffc53d 0 2px,transparent 2px 9px),linear-gradient(140deg,#b0305f,#6a1436 45%,#a02a55 70%,#4a0f2c)', width: 7, html: corners(C(14, 14, 9, '#ffc53d', 1, 'stroke="#6a4300" stroke-width="1.8"') + C(14, 14, 4, '#a02a55') + C(11, 11, 2, '#fff3b0'), ['tl', 'tr'], 28) + ['bl', 'br'].map(s => art(`tassel ${s}`, 24, 38, C(12, 7, 6.500, '#ffc53d', 1, 'stroke="#6a4300" stroke-width="1.6"') + P('M8 13h8l5 22q-9 5-18 0Z', '#e8a320', 1, '#6a4300', 1.4) + L('M10 16L7 33M12 17v18M14 16l3 17', 1, '#ffe9a8') + L('M7.500 15h9', 2.6, '#a02a55'))).join('') }),

  frost: () => ({ rim: gold('#fff', '#8fdcff', '#2a6f9f'), width: 5, sheen: true, html: strip('icicles', 74, 22, [[8, 20], [21, 11], [33, 16], [48, 8], [62, 18]].map(([x, h]) => P(`M${x - 6} 0H${x + 6}L${x} ${h}Z`, '#d9f6ff', 1, '#3f8fc0', 1)).join('') + P('M0 0H74V4Q55 8 37 4T0 4Z', '#fff')) + corners(flake(19, 19, 15), ['tl', 'br'], 38) + corners(flake(19, 19, 10), ['tr', 'bl'], 38) }),
  venom: () => ({ rim: gold('#d6ff9a', '#6fbf3a', '#2b1048'), width: 5, html: strip('slime', 96, 26, [[12, 20], [40, 9], [66, 25], [84, 12]].map(([x, h]) => P(`M${x - 6} 2q4 3 3 ${h - 7}a3.500 3.800 0 1 0 6.400 0q-1-${h - 12} 3.600-${h - 7}Z`, '#8fdc4a', 1, '#2f6a1a', 1)).join('') + P('M0 0H96V5Q72 10 48 5T0 5Z', '#8fdc4a', 1, '#2f6a1a', 1)) + corners(C(15, 16, 11, '#7fd43a', 1, 'stroke="#1c3a06" stroke-width="1.8"') + C(26, 24, 6, '#9dff3c', 1, 'stroke="#1c3a06" stroke-width="1.6"') + C(8, 28, 4, '#9dff3c', 1, 'stroke="#1c3a06" stroke-width="1.4"') + C(11, 12, 3.500, '#eaffc4'), ['tl', 'br']) + '<i class="plop a"></i><i class="plop b"></i>' }),
  storm: () => ({ rim: gold('#dce8ff', '#4a64a6', '#101c3e'), width: 4, html: along('arcs top', 300, 18, [[5, '#37b6ff'], [2.4, '#9be6ff'], [1, '#fff']].map(([w, c]) => `<path class="zap" d="M0 10L22 5L38 13L60 6L78 14L104 7L124 12L150 4L170 13L196 8L220 14L246 6L268 12L300 8" pathLength="100" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`).join('')) + corners(cloud(), ['tl', 'br'], 48) + corners(fork(), ['tr', 'bl']) }),
  forest: () => ({ rim: 'repeating-linear-gradient(100deg,#6b4220 0 9px,#8a5a2b 9px 14px,#4a2a10 14px 17px)', width: 6, html: corners(twice('M4 38C6 20 12 8 38 4', 3, '#4cab2e', '#17440f') + leaf(4, 28, -115, .9) + leaf(9, 17, -160, 1) + leaf(13, 11, 20, .9) + leaf(24, 6, -30, 1) + leaf(30, 5, 35, .7, '#a5d63c'), ['tl', 'tr']) + corners(leaf(16, 20, 190, 1) + leaf(20, 24, -15, 1.1, '#a5d63c') + P('M17 36q-2-8 1-12h7q3 5 1 12Z', '#f3e3c2', 1, '#3a2008', 1.2) + P('M9 25q1-15 12.500-15T34 25q-12 5-25 0Z', '#d93a2b', 1, '#3a2008', 1.6) + C(17, 19, 2.6, '#fff') + C(27, 17, 2, '#fff'), ['bl', 'br']) }),
  blossom: () => ({ rim: gold('#ffd1e1', '#a8546f', '#4a1c2c'), width: 4, html: corners(twice('M4 38C4 18 14 6 38 5', 2.4, '#8a4a3a', '#3a1a10') + flower(11, 13, 9, '#ff9ac8', '#ffd23f', '#8c2b55') + flower(27, 7, 5.500, '#ffd1e1', '#ffd23f', '#8c2b55') + flower(6, 30, 4.500, '#ff6fa3', '#ffd23f', '#8c2b55'), ['tl', 'br']) + corners(flower(26, 13, 6, '#ffd1e1', '#ffd23f', '#8c2b55') + flower(15, 7, 3.5, '#ff6fa3', '#ffd23f', '#8c2b55'), ['tr', 'bl']) + '<i class="petal a"></i><i class="petal b"></i>' }),
  cosmos: () => ({ rim: gold('#e0d4ff', '#6a4cf0', '#0d0a2a'), width: 4, html: corners(`<g transform="rotate(-22 20 20)">${L('M2 20A18 6 0 0 1 38 20', 2.4, '#ffe9a8')}${C(20, 20, 10, '#a98bff', 1, 'stroke="#160c40" stroke-width="1.8"')}${C(16, 16, 3, '#e8deff')}${L('M2 20A18 6 0 0 0 38 20', 2.4, '#ffe9a8')}</g>`, ['tl']) + corners(star(20, 20, 14, '#fff') + star(33, 33, 5, '#9fe8ff'), ['br']) + corners(star(22, 16, 8, '#ffd9f4'), ['tr', 'bl']) + '<i class="orbiter"></i><i class="orbiter late"></i>' }),
  clockwork: () => ({ rim: 'radial-gradient(circle,#fff3c4 1.4px,#7a4a10 2.2px,transparent 2.8px) 0 0/15px 15px,linear-gradient(135deg,#f6d273,#a8741c 30%,#5a3310 50%,#f2c25a 75%,#8a5a1e)', width: 7, html: corners(spin(18, 18, 12, '#f2c25a', '#3a2110', 9) + spin(31, 31, 6, '#d98a4a', '#3a2110', 4.500, true), ['tl', 'br']) + corners(spin(22, 16, 8, '#d98a4a', '#3a2110', 6, true), ['tr', 'bl']) }),
  kintsugi: () => ({ rim: 'linear-gradient(115deg,#f6f1e2 0 17%,#e8ab22 17% 18.500%,#f6f1e2 18.500% 44%,#e8ab22 44% 45.500%,#274a86 45.500% 68%,#e8ab22 68% 69.500%,#f6f1e2 69.500% 87%,#e8ab22 87% 88.500%,#b8452f 88.500%)', width: 6, sheen: true, html: corners(P('M3 3H30L24 9L17 11L11 17L9 24L3 30Z', '#f6f1e2', 1, '#8a6410', 2) + twice('M30 3L24 9L17 11L11 17L9 24L3 30', 1.6, '#ffd45a', '#8a6410'), ['tl', 'br']) + corners(flower(14, 14, 9, '#ffd45a', '#b8452f', '#8a6410'), ['tr', 'bl'], 28) }),
};
function cloud() {
  const puffs = [[13, 24, 9], [24, 16, 12], [37, 20, 9], [41, 28, 6], [20, 28, 9], [32, 28, 8], [12, 33, 6]];
  const all = (grow, fill) => puffs.map(([x, y, k]) => C(x, y, k + grow, fill)).join('');
  return `<defs><linearGradient id="thunder" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="38"><stop offset="0" stop-color="#c3d4fa"/><stop offset=".45" stop-color="#5c76b8"/><stop offset="1" stop-color="#1d2c58"/></linearGradient></defs>${all(1.8, '#0a1230')}${all(0, 'url(#thunder)')}${L('M15 20q4-9 14-9M35 17q6 0 8 6', 1.8, '#eef4ff')}`;
}
function fork() { return [[4.5, '#1d7fe8'], [2.4, '#8fe3ff'], [1, '#fff']].map(([w, c]) => L('M6 34L17 25L15 18L27 13L26 6L36 2M17 25L27 27L33 22', w, c)).join(''); }

/* ---------- putting a card together ---------- */
// Pictures go into a stylesheet once, so a card is only a few empty elements.
const built = {};
let sheet = null, count = 0;
function once(key, build) {
  if (!built[key]) {
    sheet ||= document.head.appendChild(document.createElement('style'));
    seed = [...key].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;
    built[key] = build();
  }
  return built[key];
}
const layers = list => list.map(l => {
  if (l.html) return `<i class="${l.cls}">${l.html}</i>`;
  const name = `cl${count++}`;
  if (l.image) sheet.append(`.${name}{background-image:${l.image}}`);
  return `<i class="${l.cls} ${name}"${l.style ? ` style="${l.style}"` : ''}></i>`;
}).join('');

const has = (table, id) => Object.hasOwn(table, id);
const bare = key => String(key || '').replace(/^s-/, '');
export const backdrop = key => { const id = bare(key); return has(SCENES, id) ? once(`bg-${id}`, () => { const s = SCENES[id](); return `<span class="scene sc-${id}" style="background:${s.sky}">${layers(s.layers)}<i class="shade"></i></span>`; }) : ''; };
export const drift = key => { const id = bare(key); return has(OVERLAYS, id) ? once(`ov-${id}`, () => `<span class="drift ov-${id}">${layers(OVERLAYS[id]())}</span>`) : ''; };
export const edge = key => {
  // a collection's border and an older frame can share a name, as gold does not: collection keys start "s-"
  const id = bare(key);
  return has(BORDERS, id) ? once(`ed-${id}`, () => {
    const b = BORDERS[id]();
    return `<span class="edge ed-${id}" aria-hidden="true" style="--w:${b.width}px"><i class="rim ${b.cls || ''}" style="background:${b.rim.replaceAll('"', "'")}"></i>${b.sheen ? '<i class="rim sheen"></i>' : ''}${b.html}</span>`;
  }) : '';
};
