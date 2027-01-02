// The eight crown queens: your queen on the board once you own her collection. Own silhouette, idle and move each.
const lin = (id, c, x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${c.map((v, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${v}"/>`).join('')}</linearGradient>`;
const L = (d, c, w, o = 1, m = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" ${m}/>`;
const P = (d, f, m = '') => `<path d="${d}" fill="${f}" ${m}/>`;
const C = (x, y, r, f, m = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${m}/>`;
const at = (x, y, inner) => `<g transform="translate(${x} ${y})">${inner}</g>`;
const spin = (inner, s, cls = 'spin') => `<g class="${cls}" style="animation-duration:${s}s">${inner}</g>`;
const CSS2 = `
.sq7 *{transform-box:view-box}
.sq7 .spin{transform-origin:0 0;animation:c-spin linear infinite}.sq7 .rspin{transform-origin:0 0;animation:c-spin linear infinite reverse}@keyframes c-spin{to{transform:rotate(360deg)}}
.sq7 .tick{transform-origin:0 0;animation:c-spin steps(8) infinite}
.sq7 .sway{transform-origin:0 0;animation:c-sway 1.4s ease-in-out infinite alternate}@keyframes c-sway{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}
.sq7 .tw{animation:c-tw 1.2s ease-in-out infinite alternate}@keyframes c-tw{from{opacity:.15}to{opacity:1}}
.sq7 .bob{animation:c-bob 1.5s ease-in-out infinite alternate}@keyframes c-bob{from{transform:translateY(1.6px)}to{transform:translateY(-2.4px)}}
.sq7 .fall{animation:c-fall 2s linear infinite}@keyframes c-fall{from{transform:translateY(-8px);opacity:0}20%,75%{opacity:1}to{transform:translate(4px,16px);opacity:0}}
.sq7 .drip{animation:c-drip 1.3s cubic-bezier(.6,0,1,.6) infinite}@keyframes c-drip{from{transform:translateY(0);opacity:0}25%{opacity:1}to{transform:translateY(17px);opacity:0}}
.sq7 .rise{animation:c-rise 1.6s ease-out infinite}@keyframes c-rise{from{transform:translateY(5px);opacity:0}30%{opacity:.95}to{transform:translateY(-14px);opacity:0}}
.sq7 .glint{animation:c-glint 2.2s linear infinite}@keyframes c-glint{0%{transform:translateX(-45px)}55%,100%{transform:translateX(70px)}}`;
const later = (i, n, s) => `style="animation-delay:-${(i * s / n).toFixed(2)}s"`;

const TIPS = [[13, 27], [28, 18], [45, 13], [62, 18], [77, 27]];
const THEME = {
  frost: {
    w: ['#ffffff', '#cdeefa', '#7fb8da'], b: ['#5f93b8', '#26506f', '#0c2236'], metal: ['#ffffff', '#b9d8ec', '#6f97bd'], gem: ['#e8fdff', '#52c8f0', '#1567a8'], ink: '#14324c',
    crown: 'M22 62L9 38L13 25L20 35L30 48L23 28L28 14L34 26L40 45L39 22L45 7L51 22L50 45L56 26L62 14L67 28L60 48L70 35L77 25L81 38L68 62Q45 68 22 62Z',
    facets: k => L('M13 27L24 58M28 17L33 55M45 10V55M62 17L57 55M77 27L66 58', '#fff', 1.4, .8) + L('M20 38L28 52M34 28L37 46M56 28L53 46M70 38L62 52', k.ink, .8, .35),
    gemShape: k => P('M45 63L52 68V77L45 82L38 77V68Z', k.g, k.thin) + L('M45 66v13M39.500 69l11 7M50.500 69l-11 7', '#fff', 1.1),
    tip: (k, i) => at(...TIPS[i], spin(L('M0-6V6M-5.200-3L5.200 3M5.200-3L-5.200 3', k.ink, 3) + L('M0-6V6M-5.200-3L5.200 3M5.200-3L-5.200 3', '#e8fdff', 1.5), 5 + i)),
    extra: () => [[10, 8], [24, 2], [56, 3], [76, 6], [86, 40], [4, 50]].map(([x, y], i) => `<g class="fall" ${later(i, 6, 2)}>${C(x, y + 6, 1.7, '#e8fdff', 'stroke="#4aa6d6" stroke-width=".6"')}</g>`).join('') +
      [[17, 82], [72, 83]].map(([x, y], i) => `<g class="tw" ${later(i, 2, 1.2)}>${P(`M${x} ${y - 6}q0 6 6 6q-6 0-6 6q0-6-6-6q6 0 6-6z`, '#fff', 'stroke="#4aa6d6" stroke-width=".7"')}</g>`).join(''),
  },
  venom: {
    w: ['#fbfff2', '#d6ecb0', '#8fae5c'], b: ['#5a3d7a', '#2c1747', '#10061f'], metal: ['#b48ad8', '#6b3d99', '#2e1450'], gem: ['#f2ffb0', '#8ee01c', '#3a7d08'], ink: '#1d0f30',
    crown: 'M22 62C12 52 8 40 12 22C18 36 24 42 31 46C27 36 25 26 29 13C34 28 38 34 42 43C40 30 40 20 45 8C50 20 50 30 48 43C52 34 56 28 61 13C65 26 63 36 59 46C66 42 72 36 78 22C82 40 78 52 68 62Q45 68 22 62Z',
    facets: k => L('M13 28C13 42 18 52 25 58M29 19C28 34 32 46 36 54M45 14C43 30 44 44 45 56M61 19C62 34 58 46 54 54M77 28C77 42 72 52 65 58', '#fff', 1.6, .55) + L('M24 60q6-5 12 0q5-5 10 0q6-5 11 0q5-4 9 0', '#8ee01c', 2.2),
    gemShape: k => P('M33 72Q45 60 57 72Q45 84 33 72Z', k.g, k.thin) + `<ellipse cx="45" cy="72" rx="2.200" ry="7" fill="#14240a"/>` + C(41.5, 69.5, 1.6, '#fff'),
    tip: (k, i) => { const [x, y] = [[12, 22], [29, 13], [45, 8], [61, 13], [78, 22]][i]; return `<g class="drip" ${later(i * 2, 5, 1.3)}>${P(`M${x} ${y - 1}q5 7 0 9q-5-2 0-9z`, k.g, k.thin)}</g>` + C(x, y, 2.6, k.g, k.thin); },
    extra: () => [[7, 66], [84, 62], [15, 84], [76, 83], [87, 44], [4, 42]].map(([x, y], i) => `<g class="rise" ${later(i, 6, 1.6)}>${C(x, y, 1.6 + i % 3 * .6, '#b6f23a', 'stroke="#3a7d08" stroke-width=".7"')}</g>`).join(''),
  },
  forest: {
    w: ['#fff6e4', '#e6cfa0', '#a98452'], b: ['#7a5534', '#46301c', '#1f140a'], metal: ['#b98a52', '#7a5330', '#3f2a16'], gem: ['#fff0b0', '#f2a516', '#9a5200'], ink: '#2a1a0c',
    crown: 'M21 62C16 52 16 44 10 32L18 35L15 24C23 32 24 42 31 47C30 36 30 28 26 19L33 23L34 14C39 26 40 35 42 44C43 32 42 22 45 10C48 22 47 32 48 44C50 35 51 26 56 14L57 23L64 19C60 28 60 36 59 47C66 42 67 32 75 24L72 35L80 32C74 44 74 52 69 62Q45 68 21 62Z',
    facets: k => L('M14 34C22 44 22 54 28 59M30 24C34 36 35 46 37 56M45 16V56M60 24C56 36 55 46 53 56M76 34C68 44 68 54 62 59', '#fff', 1, .35) + L('M19 50q5 2 7 8M71 50q-5 2-7 8M39 40q3 8 1 16M52 40q-3 8-1 16', k.ink, .9, .6),
    gemShape: k => `<ellipse cx="45" cy="72" rx="7.500" ry="8.500" fill="${k.g}" ${k.thin}/>` + C(42.5, 68.5, 2, '#fff') + L('M37 70C28 66 25 74 31 76M53 70c9-4 12 4 6 6', '#5fbf3a', 2),
    tip: (k, i) => { const [x, y] = [[13, 26], [31, 16], [45, 10], [59, 16], [77, 26]][i], a = [-55, -28, 0, 28, 55][i]; return at(x, y, `<g transform="rotate(${a})"><g class="sway" ${later(i, 5, 2.8)}>${P('M0 2C-9-2-8-10 0-13C8-10 9-2 0 2Z', '#63c63e', k.thin)}${L('M0 1V-10', '#d9ffb0', .9)}</g></g>` + C(0, 2, 3, '#e8433a', k.thin) + C(-1, 1, .9, '#fff')); },
    extra: () => [[8, 14], [80, 10], [86, 54], [5, 60], [23, 84], [68, 85]].map(([x, y], i) => `<g class="bob" ${later(i, 6, 3)}><g class="tw" ${later(i, 6, 2.4)}>${C(x, y, 3.4, '#f5ff7a', 'opacity=".35"')}${C(x, y, 1.4, '#fdffd0', 'stroke="#8a9a10" stroke-width=".5"')}</g></g>`).join(''),
  },
  blossom: {
    w: ['#ffffff', '#ffd9e8', '#e290b4'], b: ['#a8486f', '#662445', '#2e0c1f'], metal: ['#ffe3d2', '#eaa487', '#a8604a'], gem: ['#fff4b8', '#ffc84a', '#d9791a'], ink: '#4a1430',
    crown: 'M22 62C8 52 6 34 13 24C24 26 30 38 31 48C22 38 20 20 29 13C40 18 43 32 41 45C35 30 36 14 45 7C54 14 55 30 49 45C47 32 50 18 61 13C70 20 68 38 59 48C60 38 66 26 77 24C84 34 82 52 68 62Q45 68 22 62Z',
    facets: k => L('M14 28C14 42 20 52 27 58M29 18C27 30 32 44 36 54M45 12V54M61 18C63 30 58 44 54 54M76 28C76 42 70 52 63 58', '#fff', 1.4, .7) + L('M19 40q4 8 10 16M71 40q-4 8-10 16', k.ink, .8, .3),
    gemShape: k => at(45, 72, [0, 72, 144, 216, 288].map(a => `<ellipse cy="-5.500" rx="4" ry="5.500" transform="rotate(${a})" fill="#ff8fbd" ${k.thin}/>`).join('') + C(0, 0, 3.6, k.g, k.thin)),
    tip: (k, i) => at(...[[14, 25], [29, 14], [45, 9], [61, 14], [76, 25]][i], spin([0, 72, 144, 216, 288].map(a => `<ellipse cy="-4" rx="3" ry="4.200" transform="rotate(${a})" fill="#ff9ec7" ${k.thin}/>`).join('') + C(0, 0, 2.4, '#ffe27a', k.thin), 7 + i)),
    extra: () => [[8, 6], [27, 0], [68, 2], [84, 16], [4, 46], [85, 52]].map(([x, y], i) => `<g class="fall" ${later(i, 6, 2)}>${P(`M${x} ${y}q6 0 5 7q-7 0-5-7z`, '#ffa9cd', 'stroke="#b34474" stroke-width=".6"')}</g>`).join(''),
  },
  cosmos: {
    w: ['#ffffff', '#e0d8ff', '#9c8ae0'], b: ['#4a2f9e', '#1e1260', '#080426'], metal: ['#fff0c0', '#e8b84a', '#8a5a10'], gem: ['#ffd9ff', '#c04ae8', '#5a128a'], ink: '#140c3a',
    crown: 'M22 62L10 27Q24 44 31 46L28 18Q38 40 40 43L45 11Q48 40 50 43Q52 40 62 18L59 46Q66 44 80 27L68 62Q45 68 22 62Z',
    facets: k => [[20, 45, 1], [25, 55, .7], [33, 36, .8], [38, 54, 1.2], [45, 28, 1], [47, 49, .7], [55, 37, 1.1], [58, 55, .7], [67, 48, 1], [72, 38, .6], [30, 24, .6], [61, 27, .6]].map(([x, y, r], i) => `<g class="tw" ${later(i, 12, 2.4)}>${C(x, y, r * 1.5, '#fff', 'stroke="#c9b8ff" stroke-width=".5"')}</g>`).join('') + L('M20 45L33 36L45 28L55 37L67 48', '#fff', .6, .5),
    gemShape: k => C(45, 72, 8, k.g, k.thin) + `<ellipse cx="45" cy="72" rx="13.500" ry="3.600" fill="none" stroke="#ffe9a8" stroke-width="1.800" transform="rotate(-18 45 72)"/>` + C(42, 69, 2, '#fff'),
    tip: (k, i) => at(...[[11, 26], [28, 17], [45, 11], [62, 17], [79, 26]][i], `<g class="tw" ${later(i, 5, 2.4)}>${C(0, 0, 8, '#fff3a8', 'opacity=".3"')}</g>` + spin(P('M0-8L2-2L8 0L2 2L0 8L-2 2L-8 0L-2-2Z', '#ffe27a', k.thin), 6 + i) + C(0, 0, 1.6, '#fff')),
    extra: () => at(45, 45, `<g transform="rotate(-14) scale(1 .3)">${C(0, 0, 41, 'none', 'stroke="#b79cff" stroke-width="1.600" stroke-dasharray="5 7" opacity=".8"')}${spin(C(41, 0, 5, '#6fe0ff', 'stroke="#140c3a" stroke-width="1"') + C(-41, 0, 3.400, '#ff9ecb', 'stroke="#140c3a" stroke-width="1"'), 4)}</g>`),
  },
  clockwork: {
    w: ['#ffffff', '#ecdfc4', '#ac9468'], b: ['#6a6f7c', '#353946', '#13151d'], metal: ['#ffe9ae', '#d69a34', '#7c4a0c'], gem: ['#e0fff8', '#2cc4ae', '#0b6a60'], ink: '#2a1c08',
    crown: 'M22 62L10 30L19 24L22 34L31 46L24 22L33 15L36 27L41 43L40 14L50 14L49 43L54 27L57 15L66 22L59 46L68 34L71 24L80 30L68 62Q45 68 22 62Z',
    facets: k => L('M17 31L28 58M29 20L35 55M45 18V55M61 20L55 55M73 31L62 58', '#fff', 1.3, .6) + [[25, 54], [36, 52], [54, 52], [65, 54], [45, 49]].map(([x, y]) => C(x, y, 1.6, '#d69a34', k.thin)).join('') + L('M27 42q18 8 36 0', '#d69a34', 1.4, .9),
    gemShape: k => at(45, 72, spin(P('M-2-11h4l1 3 3 1 3-2 3 3-2 3 1 3 3 1v4l-3 1-1 3 2 3-3 3-3-2-3 1-1 3h-4l-1-3-3-1-3 2-3-3 2-3-1-3-3-1v-4l3-1 1-3-2-3 3-3 3 2 3-1z', '#f2c25a', k.thin), 6)) + C(45, 72, 4.6, k.g, k.thin),
    tip: (k, i) => { const p = [[14, 26], [28, 17], [45, 12], [62, 17], [76, 26]][i]; return at(...p, spin([0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="-1.600" y="-8" width="3.200" height="4" transform="rotate(${a})" fill="#f2c25a" ${k.thin}/>`).join('') + C(0, 0, 5, '#f2c25a', k.thin) + C(0, 0, 2, k.ink), 3.2, i % 2 ? 'rspin' : 'spin')); },
    extra: () => at(12, 76, C(0, 0, 8, '#fff8e0', 'stroke="#7c4a0c" stroke-width="1.800"') + spin(L('M0 0V-6', '#2a1c08', 1.5), 2, 'tick') + spin(L('M0 0H4', '#2a1c08', 1.8), 8, 'tick')) +
      [[80, 74], [85, 66]].map(([x, y], i) => `<g class="rise" ${later(i, 2, 1.6)}>${C(x, y, 3.5 - i, '#fff', 'opacity=".7" stroke="#8a8f9c" stroke-width=".6"')}</g>`).join(''),
  },
  kintsugi: {
    w: ['#ffffff', '#f4eee6', '#c3b6a6'], b: ['#4a4650', '#242129', '#0b0a0f'], metal: ['#fff2bc', '#f0b92e', '#96660a'], gem: ['#ffd0c4', '#e8482e', '#8a1c0c'], ink: '#1c1418',
    crown: 'M22 62L11 27Q23 42 31 47L28 18Q36 30 41 44L44 32L49 35L52 30L49 43Q54 30 62 18L59 47Q67 42 79 27L68 62Q45 68 22 62Z',
    facets: k => [['M12 30L22 42L19 48L29 61', 2], ['M22 42L31 47', 1.3], ['M29 20L34 36L30 41L38 52L35 63', 2], ['M38 52L46 47L55 55L53 64', 1.7], ['M61 20L57 34L63 40L55 55', 2], ['M63 40L73 37', 1.3], ['M46 47L47 37', 1.3]].map(([d, w]) => L(d, '#f0b92e', w) + L(d, '#fff2bc', w * .4)).join('') +
      `<g clip-path="url(#W)"><g class="glint">${P('M20 0h7L12 90H5Z', '#fff', 'opacity=".45"')}</g></g>`,
    gemShape: k => C(45, 72, 7.6, k.g, k.thin) + C(42.5, 69.5, 2, '#fff') + C(45, 72, 9.6, 'none', 'stroke="#f0b92e" stroke-width="1.600"'),
    tip: (k, i) => i === 2 ? `<g class="bob">${P('M45 7L52 21L48 29L43 26L39 22Z', k.body, k.edge)}${L('M39 22L43 26L48 29L52 21', '#f0b92e', 2)}</g>` : at(...[[11, 26], [28, 17], [0, 0], [62, 17], [79, 26]][i], C(0, 0, 4.4, k.m, k.thin) + C(-1.4, -1.5, 1.3, '#fff')),
    extra: () => [[12, 10, 0], [75, 8, 1], [86, 50, 2], [5, 54, 3]].map(([x, y, i]) => `<g class="tw" ${later(i, 4, 2.4)}>${P(`M${x} ${y - 5}q0 5 5 5q-5 0-5 5q0-5-5-5q5 0 5-5z`, '#f0b92e', 'stroke="#6a4606" stroke-width=".5"')}</g>`).join(''),
  },
};
function crownQueen(theme, white, n) {
  const T = THEME[theme], id = x => `${x}-${theme}-${n}`, u = x => `url(#${id(x)})`;
  const k = { ink: T.ink, body: u('b'), m: u('m'), g: u('g'), edge: `stroke="${T.ink}" stroke-width="1.800" stroke-linejoin="round"`, thin: `stroke="${T.ink}" stroke-width="1" stroke-linejoin="round"` };
  return `<svg class="sq7" viewBox="0 0 90 90"><defs>${lin(id('b'), white ? T.w : T.b)}${lin(id('m'), T.metal)}${lin(id('g'), T.gem)}<clipPath id="${id('w')}"><path d="${T.crown}"/></clipPath></defs>
    ${theme === 'cosmos' || theme === 'clockwork' ? T.extra() : ''}
    ${P(T.crown, k.body, k.edge)}<g clip-path="${u('w')}">${P('M46 0L90 20L70 70L47 68Z', white ? T.w[2] : '#000', 'opacity=".28"')}</g>
    ${T.facets(k).replace('url(#W)', u('w'))}
    <path d="M22.500 61Q45 68 67.500 61L68.500 74Q45 83 21.500 74Z" fill="${k.m}" ${k.edge}/>${L('M24.500 64.500Q45 71.500 65.500 64.500', '#fff', 1.2, .7)}
    ${[29, 61].map(x => C(x, 71.5, 2.6, k.g, k.thin)).join('')}
    ${T.gemShape(k)}
    ${[0, 1, 2, 3, 4].map(i => T.tip(k, i)).join('')}
    ${theme === 'cosmos' || theme === 'clockwork' ? '' : T.extra()}
  </svg>`;
}

// ---- moves: m runs 0..1, returns how the piece sits and what to draw around it (board units, Z = square) ----
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const cl = t => Math.max(0, Math.min(1, t));
const rnd = i => { const x = Math.sin(i * 91.7 + 4.1) * 43758.5; return x - Math.floor(x); };
const burst = (c, k, n, f, r = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + .3, d = 8 + r * k; return f(c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d * .85, i, a * 57.3, 1 - k); }).join('');
const ring = (c, k, col, r = 52) => C(c[0], c[1], 6 + r * k, 'none', `stroke="${col}" stroke-width="${6 * (1 - k)}" opacity="${1 - k}"`);
export const MOVES = {
  frost(m, a, b) { // freezes, skates along an ice trail, spikes erupt
    const s = cl((m - .18) / .42), land = cl((m - .6) / .4); let o = '';
    if (m > .18 && land < 1) { const p = lerp(a, b, s); o += L(`M${a[0]} ${a[1] + 14}L${p[0]} ${p[1] + 14}`, '#bfeeff', 13 * (1 - land), .8) + L(`M${a[0]} ${a[1] + 14}L${p[0]} ${p[1] + 14}`, '#fff', 4 * (1 - land), .95);
      for (let i = 1; i < 9; i++) { const t = i / 9; if (t < s) { const q = lerp(a, b, t), h = (9 + rnd(i) * 13) * (1 - land); o += P(`M${q[0] - 5} ${q[1] + 17}L${q[0] + (i % 2 ? 3 : -3)} ${q[1] + 17 - h}L${q[0] + 5} ${q[1] + 17}Z`, '#dff7ff', 'stroke="#3f9ac8" stroke-width="1"'); } } }
    if (m > .6) o += ring(b, land, '#8fe0ff') + burst(b, land, 10, (x, y, i, deg, f) => `<g transform="translate(${x} ${y}) rotate(${deg + 90})">${P('M0-11L4 4H-4Z', '#dff7ff', `stroke="#3f9ac8" stroke-width="1" opacity="${f}"`)}</g>`);
    else if (m < .18) o += ring(a, 1 - m / .18, '#dff7ff', 28);
    return { pos: m < .18 ? a : lerp(a, b, s), scale: 1, o: 1, svg: o };
  },
  venom(m, a, b) { // melts into a puddle that slithers over and reforms
    const down = cl(m / .25), s = cl((m - .25) / .35), up = cl((m - .6) / .22), end = cl((m - .6) / .4); const p = lerp(a, b, s); let o = '';
    if (m > 0 && up < 1) { const w = 20 * down * (1 - up); o += `<ellipse cx="${p[0]}" cy="${p[1] + 13}" rx="${w}" ry="${w * .42}" fill="#8ee01c" stroke="#2c5c04" stroke-width="1.500"/>` + `<ellipse cx="${p[0] - w * .3}" cy="${p[1] + 11}" rx="${w * .3}" ry="${w * .1}" fill="#eaffa8"/>`;
      if (s > 0 && s < 1) for (let i = 1; i < 8; i++) { const q = lerp(a, p, i / 8); o += C(q[0] + (rnd(i) - .5) * 12, q[1] + 13 + (rnd(i + 20) - .5) * 8, 2 + i * .6, '#8ee01c', 'stroke="#2c5c04" stroke-width=".8"'); } }
    if (m > .6) o += burst(b, end, 11, (x, y, i, deg, f) => C(x, y + 30 * end * end - 18 * end, 4.5 * f + .5, '#a6ee2a', `stroke="#2c5c04" stroke-width="1" opacity="${f}"`), 30);
    return { pos: m < .25 ? a : b, scale: 1, sy: m < .25 ? 1 - .85 * down : .15 + .85 * up, o: m < .25 ? 1 - cl((down - .7) / .3) : m < .6 ? 0 : 1, svg: o };
  },
  forest(m, a, b) { // a vine races ahead, she leaps along it, leaves burst
    const grow = cl(m / .4), s = cl((m - .3) / .35), end = cl((m - .65) / .35); let o = '', d = `M${a[0]} ${a[1] + 12}`; const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    const pt = t => { const w = Math.sin(t * 9.4) * 11 * Math.sin(t * 3.14); return [a[0] + dx * t - dy / n * w, a[1] + 12 + dy * t + dx / n * w]; };
    for (let i = 1; i <= 24; i++) if (i / 24 <= grow) { const q = pt(i / 24); d += `L${q[0]} ${q[1]}`; }
    if (m > 0 && end < 1) { o += L(d, '#2f6a1c', 6 * (1 - end)) + L(d, '#74cf45', 3 * (1 - end));
      for (let i = 1; i < 9; i++) if (i / 9 < grow) { const q = pt(i / 9); o += `<g transform="translate(${q[0]} ${q[1]}) rotate(${i % 2 ? 40 : -140}) scale(${1 - end})">${P('M0 0C6-6 13-3 14 0C13 4 6 6 0 0Z', '#63c63e', 'stroke="#2f6a1c" stroke-width="1"')}</g>`; } }
    if (m > .65) o += ring(b, end, '#b6f07a') + burst(b, end, 12, (x, y, i, deg, f) => `<g transform="translate(${x} ${y}) rotate(${deg + end * 300})">${P('M-6 0Q0-5 6 0Q0 5-6 0Z', i % 3 ? '#63c63e' : '#f2a516', `stroke="#2f6a1c" stroke-width=".8" opacity="${f}"`)}</g>`, 44);
    const hop = Math.sin(s * 3.14) * 22; const q = lerp(a, b, s); return { pos: [q[0], q[1] - hop], scale: 1, o: 1, svg: o };
  },
  blossom(m, a, b) { // bursts into a petal whirl that arcs over and blooms
    const out = cl(m / .22), s = cl((m - .18) / .46), back = cl((m - .62) / .18), end = cl((m - .62) / .38); let o = '';
    const dx = b[0] - a[0], dy = b[1] - a[1], c = [a[0] + dx * s - dy * .28 * Math.sin(s * 3.14), a[1] + dy * s + dx * .28 * Math.sin(s * 3.14)];
    if (m > 0 && m < .72) for (let i = 0; i < 22; i++) { const ang = i * 2.4 + m * 18, r = (6 + rnd(i) * 17) * (1 - back) * out; o += `<g transform="translate(${c[0] + Math.cos(ang) * r} ${c[1] + Math.sin(ang) * r}) rotate(${ang * 57})">${P('M0-5Q6-2 0 6Q-6-2 0-5Z', i % 3 ? '#ff9ec7' : '#fff0f6', 'stroke="#b34474" stroke-width=".8"')}</g>`; }
    if (m > .62) o += ring(b, end, '#ffb3d2') + burst(b, end, 8, (x, y, i, deg, f) => `<g transform="translate(${x} ${y}) rotate(${deg + 90}) scale(${f + .2})">${P('M0-9Q9-4 0 7Q-9-4 0-9Z', '#ff9ec7', `stroke="#b34474" stroke-width="1" opacity="${f}"`)}</g>`, 36);
    return { pos: m < .22 ? a : b, scale: m < .62 ? 1 - .7 * out : .3 + .7 * back, o: m < .22 ? 1 - out : m < .62 ? 0 : back, svg: o };
  },
  cosmos(m, a, b) { // folds into a singularity, jumps as a comet, supernova
    const inw = cl(m / .28), s = cl((m - .28) / .22), end = cl((m - .5) / .5); let o = '';
    if (m > 0 && m < .3) o += C(a[0], a[1], 24 * (1 - inw) + 5, '#12083a', `stroke="#c9a8ff" stroke-width="${2 + 3 * inw}" opacity="${.35 + .65 * inw}"`) + burst(a, 1 - inw, 12, (x, y) => C(x, y, 1.8, '#fff'), 36);
    if (m >= .28 && m < .56) { const p = lerp(a, b, s); for (let i = 7; i >= 0; i--) { const q = lerp(a, b, Math.max(0, s - i * .06)); o += C(q[0], q[1], 9 - i, ['#fff', '#ffd9ff', '#d79bff', '#b078f2', '#8a5ae0', '#6a44c8', '#4a2f9e', '#331f7a'][i], `opacity="${1 - i * .1}"`); } o += C(p[0], p[1], 14, '#fff', 'opacity=".25"'); }
    if (m >= .5) o += C(b[0], b[1], 34 * (1 - cl(end * 2.4)), '#fff', 'opacity=".9"') + ring(b, end, '#c9a8ff', 66) + ring(b, cl(end * 1.5 - .3), '#6fe0ff', 44) + burst(b, end, 12, (x, y, i, deg, f) => `<g transform="translate(${x} ${y}) scale(${f})">${P('M0-7L2-2L7 0L2 2L0 7L-2 2L-7 0L-2-2Z', i % 2 ? '#ffe27a' : '#fff', 'stroke="#6a44c8" stroke-width=".8"')}</g>`, 46);
    return { pos: m < .28 ? a : b, scale: m < .28 ? 1 - .9 * inw : m < .62 ? .1 : .1 + .9 * cl((m - .62) / .18), o: m < .28 ? 1 : m < .6 ? 0 : 1, svg: o };
  },
  clockwork(m, a, b) { // ticks forward in four hard steps on a clock dial, then stamps
    const t = cl(m / .64), step = Math.min(4, Math.floor(t * 4)), f = cl((t * 4 - step) * 2.2), s = Math.min(1, (step + (step < 4 ? f : 0)) / 4), end = cl((m - .64) / .36); let o = '';
    const p = lerp(a, b, s);
    if (m > 0 && m < .7) { for (let i = 0; i <= step && i < 5; i++) { const q = lerp(a, b, i / 4); o += C(q[0], q[1], 15, 'none', 'stroke="#d69a34" stroke-width="2" stroke-dasharray="3 4" opacity=".9"') + L(`M${q[0]} ${q[1]}l${Math.cos(i * 1.57 - 1.57) * 12} ${Math.sin(i * 1.57 - 1.57) * 12}`, '#7c4a0c', 2.2); } }
    if (m > .64) o += ring(b, end, '#f2c25a') + burst(b, end, 8, (x, y, i, deg, fd) => `<g transform="translate(${x} ${y}) rotate(${end * 400}) scale(${fd + .15})">${[0, 60, 120, 180, 240, 300].map(r => `<rect x="-2" y="-9" width="4" height="5" transform="rotate(${r})" fill="#f2c25a"/>`).join('')}${C(0, 0, 5.5, '#f2c25a', 'stroke="#7c4a0c" stroke-width="1"')}${C(0, 0, 2, '#7c4a0c')}</g>`, 40);
    return { pos: [p[0], p[1] - (step < 4 && m > 0 ? Math.sin(f * 3.14) * 7 : 0)], scale: 1, o: 1, svg: o };
  },
  kintsugi(m, a, b) { // shatters into porcelain shards that fly over and are mended in gold
    const br = cl(m / .22), s = cl((m - .2) / .46), join = cl((m - .66) / .34); let o = '';
    if (m > 0 && m < .7) for (let i = 0; i < 12; i++) { const t = cl(s * 1.35 - rnd(i) * .35), c = lerp(a, b, t), ang = i * .524, r = 16 * br * (1 - cl((t - .7) / .3)) + 3 * br; o += `<g transform="translate(${c[0] + Math.cos(ang) * r} ${c[1] + Math.sin(ang) * r - Math.sin(t * 3.14) * 16 * rnd(i + 9)}) rotate(${i * 47 + t * 420})">${P('M-6 5L0-8L7 3Z', '#f8f3ea', 'stroke="#d89a14" stroke-width="1.600"')}</g>`; }
    if (m > .66) { o += ring(b, join, '#f0b92e'); const fade = 1 - join; for (let i = 0; i < 7; i++) { const ang = i * .9 + .2, x = b[0] + Math.cos(ang) * (26 + 26 * join), y = b[1] + Math.sin(ang) * (26 + 26 * join); o += L(`M${b[0] + Math.cos(ang) * 14} ${b[1] + Math.sin(ang) * 14}L${(b[0] + x) / 2 + (rnd(i) - .5) * 14} ${(b[1] + y) / 2 + (rnd(i + 3) - .5) * 14}L${x} ${y}`, '#f0b92e', 3.4 * fade, fade); } }
    return { pos: m < .22 ? a : b, scale: 1, o: m < .06 ? 1 : m < .66 ? 0 : cl(join * 3), svg: o };
  },
};

// ---- the Storm crown ----
const CSS = `
.stq *{transform-box:view-box}
.stq .drake{animation:stq-coil 1.8s ease-in-out infinite alternate}@keyframes stq-coil{from{transform:translate(0,.8px)}to{transform:translate(0,-1.4px)}}
.stq .head{transform-origin:58px 44px;animation:stq-head 2.1s ease-in-out infinite alternate}@keyframes stq-head{from{transform:rotate(-7deg)}to{transform:rotate(6deg) translate(0,-1px)}}
.stq .wing{transform-origin:28px 55px;animation:stq-wing .9s ease-in-out infinite alternate}@keyframes stq-wing{from{transform:rotate(-16deg)}to{transform:rotate(14deg) scale(1.08)}}
.stq .blink{transform-origin:67.500px 39px;animation:stq-blink 3.1s infinite}@keyframes stq-blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
.stq .arc{animation:stq-arc .7s steps(1) infinite}.stq .arc.b{animation-delay:-.23s}.stq .arc.c{animation-delay:-.47s}@keyframes stq-arc{0%{opacity:1}14%{opacity:0}28%{opacity:.9}42%,100%{opacity:0}}
.stq .rain{animation:stq-rain .7s linear infinite}.stq .rain.b{animation-delay:-.35s}@keyframes stq-rain{from{transform:translate(2px,-7px);opacity:0}30%{opacity:1}to{transform:translate(-3px,9px);opacity:0}}
.stq .drift{animation:stq-drift 2.4s ease-in-out infinite alternate}.stq .drift.b{animation-delay:-1.2s}@keyframes stq-drift{from{transform:translateX(-1.5px)}to{transform:translateX(1.5px)}}
.stq .pulse{animation:stq-pulse 1.1s ease-in-out infinite alternate}.stq .pulse.b{animation-delay:-.55s}@keyframes stq-pulse{from{opacity:.35}to{opacity:1}}
.stq .float{animation:stq-float 1.5s ease-in-out infinite alternate}.stq .float.b{animation-delay:-.75s}@keyframes stq-float{from{transform:translateY(1.5px)}to{transform:translateY(-2px)}}
.stq .inner{animation:stq-inner 2.6s steps(1) infinite}@keyframes stq-inner{0%,100%{opacity:0}8%{opacity:.9}12%{opacity:0}16%{opacity:.7}20%{opacity:0}}`;

function stormQueen(white, n) {
  const k = white
    ? { body: ['#ffffff', '#d3defa', '#8598d0'], fold: '#7d90cc', lite: '#ffffff', cloud: ['#ffffff', '#c9d6f4', '#8a9ccc'], stone: ['#c9d2ee', '#6a7ab4'], drake: ['#8fe6ff', '#2f8fe8', '#1c4496'], belly: '#d6f6ff', ink: '#1c2752', rune: '#2a7fe0' }
    : { body: ['#6478bc', '#2d3c70', '#0e1734'], fold: '#070d24', lite: '#b4c6fa', cloud: ['#53669e', '#2a3762', '#101838'], stone: ['#3b4a7c', '#121a38'], drake: ['#e4fdff', '#5ed4ff', '#1d78c8'], belly: '#ffffff', ink: '#060b1c', rune: '#6fe0ff' };
  const id = x => `${x}-${n}`, u = x => `url(#${id(x)})`;
  const e = `stroke="${k.ink}" stroke-width="1" stroke-linejoin="round"`, thin = `stroke="${k.ink}" stroke-width=".6" stroke-linejoin="round"`;
  const orb = (x, y, r, cls = '') => `<g class="float ${cls}"><circle cx="${x}" cy="${y}" r="${r * 1.9}" fill="#ffe27a" opacity=".22"/><circle cx="${x}" cy="${y}" r="${r}" fill="${u('g')}" ${thin}/><circle cx="${x - r * .35}" cy="${y - r * .38}" r="${r * .32}" fill="#fff"/></g>`;
  const puffs = (list, fill) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${e}/>`).join('');
  const crown = 'M23 62L12 28L31 45L28 18L40 43L45 13L50 43L62 18L59 45L78 28L67 62Q45 68 23 62Z';
  return `<svg class="stq" viewBox="0 0 90 90"><defs>${lin(id('b'), k.body)}${lin(id('d'), k.drake)}${lin(id('g'), ['#fff9cc', '#ffc21f', '#d96f00'])}<clipPath id="${id('w')}"><path d="${crown}"/></clipPath></defs>
    ${[['M12 34L9 40', ''], ['M80 30L77 36', 'b'], ['M19 44L16 50', 'b'], ['M76 48L73 54', ''], ['M8 56L5 62', ''], ['M85 55L82 61', 'b']].map(([d, c]) => L(d, white ? '#4f8fe8' : '#55d0ff', 1.6, 1, `class="rain ${c}"`)).join('')}
    <path d="${crown}" fill="${u('b')}" ${e}/>
    <g clip-path="${u('w')}">${P('M46 10L84 24L68 68L47 66Z', k.fold, 'opacity=".38"')}${L('M18 35L29 58M31 28L36 55M44 22L43 55', k.lite, 1.6, .75)}${L('M55 28L52 57M70 34L61 58', k.fold, 1.2, .7)}</g>
    <path d="M22.500 61Q45 68 67.500 61L68.500 74Q45 83 21.500 74Z" fill="${u('g')}" ${e}/>${L('M24.500 64.500Q45 71.500 65.500 64.500', '#fff6b0', 1.2)}
    ${[31, 59].map(x => `<circle cx="${x}" cy="71.500" r="2.600" fill="${u('d')}" ${thin}/>`).join('')}
    <path d="M45 64L51.500 72L45 80L38.500 72Z" fill="${u('d')}" ${thin}/>${P('M45 66.500L48.500 72H41.500Z', '#fff', 'opacity=".85"')}
    ${L('M31 52l6-3-1.500 6 7-1.500', '#fff3a0', 1.4, 1, 'class="arc"')}${L('M59 52l-6-3 1.500 6-7-1.500', '#fff3a0', 1.4, 1, 'class="arc b"')}
    ${L('M12 28l8-7 1 7 7-10', '#e8fbff', 1.5, 1, 'class="arc c"')}${L('M78 28l-8-7-1 7-7-10', '#e8fbff', 1.5, 1, 'class="arc"')}${L('M28 18l8 2 2-7 9 0', '#e8fbff', 1.4, 1, 'class="arc b"')}
    ${orb(12, 27, 4.600)}${orb(28, 18, 4.600, 'b')}${orb(45, 13.500, 5.200)}${orb(62, 18, 4.600, 'b')}${orb(78, 27, 4.600)}
    ${[[9, 27, 2, ''], [82, 22, 1.600, 'b'], [86, 68, 1.800, ''], [4, 70, 1.400, 'b']].map(([x, y, r, c]) => P(`M${x} ${y - r * 1.8}Q${x} ${y} ${x + r * 1.8} ${y}Q${x} ${y} ${x} ${y + r * 1.8}Q${x} ${y} ${x - r * 1.8} ${y}Q${x} ${y} ${x} ${y - r * 1.8}Z`, '#ffe27a', `class="pulse ${c}"`)).join('')}
  </svg>`;
}

// Storm: charge, leap into a gathering cloud, forked strike, scorch and crawling sparks.
MOVES.storm = function (m, a, b) {
  const jag = (p, q, seed, n = 7, amp = 16) => { let d = `M${p[0]} ${p[1]}`; for (let i = 1; i < n; i++) { const t = i / n; d += `L${p[0] + (q[0] - p[0]) * t + (rnd(seed + i) - .5) * amp} ${p[1] + (q[1] - p[1]) * t + (rnd(seed + i + 40) - .5) * amp}`; } return d + `L${q[0]} ${q[1]}`; };
  const zap = (d, w, o = 1) => L(d, '#2f6fe0', w * 3.2, .35 * o) + L(d, '#7fe0ff', w * 1.7, .9 * o) + L(d, '#fff', w * .7, o);
  const flick = Math.floor(m * 60); let under = '', o = '', pos = a, op = 1, sc = 1, shake = 0, flash = 0;
  const cloud = (c, k, fade) => [[-24, 3, 12], [-9, -4, 16], [9, -3, 15], [24, 4, 11], [0, 7, 15]].map(([x, y, r]) => C(c[0] + x * k, c[1] + y, r * k, '#2b3360', `opacity="${.95 * fade}"`) + C(c[0] + x * k - 2, c[1] + y - 3, r * k * .62, '#4a5694', `opacity="${.8 * fade}"`)).join('');
  if (m < .28) { // charge
    const k = m / .28; pos = [a[0], a[1] - 5 * k]; sc = 1 - .08 * k;
    o += `<ellipse cx="${a[0]}" cy="${a[1] + 18}" rx="${8 + 16 * k}" ry="${3 + 5 * k}" fill="#7fe0ff" opacity="${.5 * k}"/>` + C(a[0], a[1], 34 - 12 * k, 'none', `stroke="#7fe0ff" stroke-width="${1 + 2 * k}" stroke-dasharray="5 8" stroke-dashoffset="${-m * 300}" opacity="${k}"`);
    for (let i = 0; i < 2 + Math.floor(k * 5); i++) { const ang = rnd(flick + i) * 6.283, r = 30 + 8 * rnd(i); o += zap(jag([a[0] + Math.cos(ang) * r, a[1] + Math.sin(ang) * r], [pos[0] + Math.cos(ang) * 10, pos[1] + Math.sin(ang) * 8], flick * 7 + i, 4, 9), 1 + k); }
  } else if (m < .38) { // leap into the sky
    const k = (m - .28) / .1; op = 0; flash = .35 * (1 - k);
    o += zap(jag([a[0], a[1] + 10], [a[0], a[1] - 150 * k - 20], flick, 7, 14), 5 * (1 - k * .5)) + C(a[0], a[1] + 8, 8 + 34 * k, 'none', `stroke="#bff0ff" stroke-width="${5 * (1 - k)}" opacity="${1 - k}"`);
  } else if (m < .56) { // the cloud gathers over the target and feels for it
    const k = (m - .38) / .18, c = [b[0] + 8, Math.max(14, b[1] - 50)]; op = 0;
    o += `<rect x="-20" y="-20" width="600" height="600" fill="#0b1030" opacity="${.42 * Math.min(1, k * 2)}"/>` + C(b[0], b[1] + 2, 26 - 12 * k, 'none', `stroke="#7fe0ff" stroke-width="2" stroke-dasharray="4 5" opacity="${k}"`) + cloud(c, .35 + .65 * Math.min(1, k * 1.5), 1);
    if (flick % 2) o += zap(jag([c[0] - 16, c[1]], [c[0] + 18, c[1] + 4], flick, 5, 14), 1.2);
    if (k > .45 && flick % 3) o += zap(jag([c[0], c[1] + 8], [b[0] + (rnd(flick) - .5) * 30, c[1] + 10 + 18 * k], flick + 3, 5, 12), 1, .8);
  } else { // strike and aftermath
    const k = (m - .56) / .44, e = Math.min(1, k * 2.2), c = [b[0] + 8, Math.max(14, b[1] - 50)]; pos = b; op = k < .16 ? 0 : 1; sc = k < .3 ? .82 + .18 * cl((k - .16) / .14) : 1;
    flash = Math.max(0, .95 - k * 5); shake = 6 * Math.max(0, 1 - k * 2.4);
    o += `<rect x="-20" y="-20" width="600" height="600" fill="#0b1030" opacity="${.42 * (1 - cl(k * 1.6))}"/>`;
    for (let i = 0; i < 7; i++) { const ang = i * .9 + .35, r = 22 + 18 * rnd(i + 2); under += L(jag([b[0], b[1] + 10], [b[0] + Math.cos(ang) * r, b[1] + 10 + Math.sin(ang) * r * .55], i * 13, 4, 7), '#1a1440', 2.6 * (1 - cl((k - .55) / .45)), 1 - cl((k - .55) / .45)); }
    if (k < .34) { const w = 9 * (1 - k / .34); o += cloud(c, 1, 1 - k / .34) + zap(jag([c[0] + 10, -20], b, flick, 9, 24), w) + zap(jag([c[0] - 14, c[1] + 6], [b[0] - 34, b[1] + 22], flick + 9, 5, 16), w * .45) + zap(jag([c[0] + 14, c[1] + 6], [b[0] + 36, b[1] + 16], flick + 17, 5, 16), w * .45); }
    o += C(b[0], b[1], 24 * (1 - e), '#eafaff', `opacity="${1 - e}"`) + ring(b, e, '#bff0ff', 74) + ring(b, cl(k * 1.6 - .2), '#4f9fff', 56);
    o += burst(b, cl(k * 1.7), 14, (x, y, i, deg, f) => { const yy = y + 34 * (1 - f) * (1 - f) - 16 * (1 - f); return i % 2 ? L(`M${x} ${yy}l${Math.cos(deg / 57.3) * 9 * f} ${Math.sin(deg / 57.3) * 9 * f}`, '#fff3a0', 3, f) : C(x, yy, 3.4 * f, '#7fe0ff'); }, 48);
    if (k > .3 && k < .92 && flick % 2) for (let i = 0; i < 2; i++) { const x = b[0] + (rnd(flick + i) - .5) * 34, y = b[1] + (rnd(flick + i + 5) - .5) * 30; o += zap(jag([x, y], [x + (rnd(flick + i + 8) - .5) * 24, y + (rnd(flick + i + 11) - .5) * 24], flick + i * 5, 4, 8), 1.1, 1 - k * .6); }
  }
  if (flash > 0) o += `<rect x="-20" y="-20" width="600" height="600" fill="#eaf7ff" opacity="${flash}"/>`;
  return { pos, scale: sc, o: op, svg: o, under, shake };
};

// A queen as one self-contained picture, so the board treats her like any other piece and she still moves.
const made = {};
export function queenSvg(theme, white) {
  const key = theme + (white ? 'w' : 'b');
  if (!made[key]) {
    const art = theme === 'storm' ? stormQueen(white, 'q') : crownQueen(theme, white, 'q');
    const css = (theme === 'storm' ? CSS : CSS2) + '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';
    made[key] = art.replace(/^<svg([^>]*)>/, `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"$1><style>${css}</style>`);
  }
  return made[key];
}
// The point of each move at which she stands on her new square. She gets there as fast as any other piece slides;
// what is left of the effect plays out around her afterwards.
export const ARRIVE = { storm: .7, frost: .6, venom: .78, forest: .65, blossom: .76, cosmos: .72, clockwork: .64, kintsugi: .78 };
export const AFTER = 420;
