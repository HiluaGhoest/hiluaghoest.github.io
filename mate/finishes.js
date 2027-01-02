// Piece finishes. Each one has its own material, something that sits on or around the piece, and its own outline,
// so no two read as the same piece in another color. Frost and Venom are drawn in collections.js.
let seed = 1; const rs = s => (seed = s); const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const C = (x, y, k, fill, o = 1) => `<circle cx="${x}" cy="${y}" r="${k}" fill="${fill}" opacity="${o}"/>`;
const L = (d, w, col, o = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const P = (d, fill, o = 1, line = 'none', w = 1) => `<path d="${d}" fill="${fill}" opacity="${o}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"/>`;
const E = (x, y, rx, ry, fill, o = 1, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${o}" transform="rotate(${turn} ${x} ${y})"/>`;
const rect = fill => `<rect width="100" height="100" fill="${fill}"/>`;
const grad = (id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([at, c, o = 1]) => `<stop offset="${at}" stop-color="${c}" stop-opacity="${o}"/>`).join('')}</linearGradient>`;
// filters that work from the outline of whatever piece set is in use
const ring = (id, width, color, blur = 0) => `<filter id="${id}" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="erode" radius="${width}" result="in"/><feComposite in="SourceAlpha" in2="in" operator="out" result="r"/>${blur ? `<feGaussianBlur in="r" stdDeviation="${blur}" result="r"/>` : ''}<feFlood flood-color="${color}"/><feComposite in2="r" operator="in"/></filter>`;
const halo = (id, grow, color, blur) => `<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%"><feMorphology in="SourceAlpha" operator="dilate" radius="${grow}" result="g"/><feGaussianBlur in="g" stdDeviation="${blur}" result="b"/><feFlood flood-color="${color}"/><feComposite in2="b" operator="in"/></filter>`;
// whatever settles on top of the piece: snow-like coating in any color
const cap = (id, depth, color, under) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feOffset in="SourceAlpha" dy="${depth}" result="d"/><feComposite in="SourceAlpha" in2="d" operator="out" result="t"/><feTurbulence type="fractalNoise" baseFrequency=".16" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="t" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" result="w"/><feFlood flood-color="${color}"/><feComposite in2="w" operator="in" result="top"/><feOffset in="top" dy="1.6" result="low"/><feFlood flood-color="${under}"/><feComposite in2="low" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="top"/></feMerge></filter>`;
const use = (filter = '') => `<use href="#pc"${filter ? ` filter="url(#${filter})"` : ''}/>`;

/* ---------- gold and silver: rounded metal, a beaded band, a set stone ---------- */
const gold = white => {
  const c = white ? { t: [[.28, .15, .01], [.89, .64, .09], [1, .91, .52]], line: '#4a2c00', band: '#8a5a06', lit: '#fff7cc', gem: ['#ff6b6b', '#d3143c', '#7a0620'] }
    : { t: [[.03, .04, .08], [.31, .37, .49], [.74, .81, .92]], line: '#070a12', band: '#1b2333', lit: '#eaf2ff', gem: ['#7fd4ff', '#1f7ae0', '#0a2f7a'] };
  return type => ({ tone: c.t,
    defs: grad('a', [[0, c.lit, .15], [.26, c.lit, .85], [.36, c.lit, 0], [.56, c.line, .45], [.7, c.line, 0], [.8, c.lit, .55], [1, c.line, .35]], 0, 0, 1, 1) + ring('rim', 1.9, c.line),
    inside: rect('url(#a)') + `<rect y="71" width="100" height="11" fill="${c.band}"/><rect y="70" width="100" height="1.8" fill="${c.lit}"/><rect y="81.4" width="100" height="1.8" fill="${c.lit}"/>`
      + many(11, i => C(10 + i * 8, 76.5, 2.1, c.lit) + C(10.6 + i * 8, 77.2, 1, c.band)),
    over: use('rim') + (type === 'P' ? '' : `<g transform="translate(50 60)"><circle r="8.6" fill="${c.lit}" stroke="${c.line}" stroke-width="1.6"/>${P('M0-6.6L6 0 0 6.6-6 0z', c.gem[1])}${P('M0-6.6L-6 0H0z', c.gem[0])}${P('M0 6.6L6 0H0z', c.gem[2])}${C(-2, -2.4, 1.4, '#fff')}</g>`)
      + ('KQ'.includes(type) ? P('M73 11q1.500 7.500 9 9-7.500 1.500-9 9-1.500-7.500-9-9 7.500-1.500 9-9z', '#fff', 1, c.line) : '') });
};
/* ---------- crystal: flat cut facets and a cluster growing at the foot ---------- */
const crystal = white => () => {
  rs(12);
  const line = white ? '#11518c' : '#04122b', a = white ? '#e6fbff' : '#2f78cc', b = white ? '#5cc4f2' : '#081f4d';
  const xs = [-8, 22, 50, 78, 108], ys = [-8, 20, 44, 68, 108];
  const pt = xs.map((x, i) => ys.map((y, j) => [x + (i % 4 ? (r() - .5) * 20 : 0), y + (j % 4 ? (r() - .5) * 16 : 0)]));
  const tri = (p, q, s) => { const k = r(); return P(`M${p}L${q}L${s}Z`, k < .34 ? '#fff' : k < .67 ? b : a, k < .34 ? (white ? .85 : .16) : .15 + r() * .55, '#fff', .45); };
  const facets = many(4, i => many(4, j => tri(pt[i][j], pt[i + 1][j], pt[i][j + 1]) + tri(pt[i + 1][j], pt[i + 1][j + 1], pt[i][j + 1])));
  const shard = (x, y, h, w, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">${P(`M0 ${-h}L${w} ${-h * .68}V0H${-w}V${-h * .68}Z`, a, 1, line, 1.4)}${P(`M0 ${-h}L${w} ${-h * .68}V0H0Z`, b)}${L(`M${-w * .45} ${-h * .62}V-3`, 1.1, '#fff')}</g>`;
  return { tone: white ? [[.07, .32, .55], [.55, .86, .98], [1, 1, 1]] : [[0, .02, .07], [.05, .16, .40], [.46, .72, 1]],
    defs: ring('rim', 1.9, line), inside: facets,
    over: use('rim') + shard(17, 95, 30, 6, -22) + shard(27, 97, 18, 4.5, 6) + shard(84, 96, 23, 5, 24) + P('M30 22l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', '#fff') };
};
/* ---------- neon: dark glass bent round with lit tube ---------- */
const neon = white => () => {
  const tube = white ? '#19e6ff' : '#ff3fc9', inner = white ? '#ffffff' : '#ffb3ec';
  return { tone: white ? [[.02, .16, .24], [.07, .36, .46], [.55, .95, 1]] : [[.07, .01, .10], [.17, .03, .22], [.62, .22, .62]],
    defs: halo('glow', 2.2, tube, 2.6) + ring('tube', 3.2, tube) + ring('core', 1.2, inner)
      + `<filter id="in" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="erode" radius="7" result="a"/><feMorphology in="a" operator="erode" radius="1.5" result="b"/><feComposite in="a" in2="b" operator="out" result="r"/><feFlood flood-color="${inner}"/><feComposite in2="r" operator="in"/></filter>`,
    behind: use('glow'),
    inside: many(12, i => `<rect y="${i * 8.5}" width="100" height="1.4" fill="${tube}" opacity=".3"/>`),
    over: use('tube') + use('core') + use('in') };
};
/* ---------- obsidian and ember: black glass split by lava, burning from the top ---------- */
const ember = white => () => {
  const flame = (x, y, k, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${P('M0-30C4-18 15-13 12 0C10 9-10 9-12 0C-14-9-6-11-5-19C-1-14 1-13 2-9C5-17 0-22 0-30Z', '#ff5a14')}${P('M0-16C3-9 8-5 6 1C4 7-5 7-6 1C-7-5-2-7 0-16Z', '#ffc21f')}${E(0, 1, 2.6, 4, '#fff3b0')}</g>`;
  const cracks = ['M50 14L45 30L55 42L46 56L54 70L48 96', 'M55 42L70 48L76 62', 'M46 56L31 60L26 76L14 84', 'M54 70L68 78L74 94', 'M45 30L32 34'];
  return { tone: white ? [[.22, .10, .07], [.78, .70, .64], [1, .96, .90]] : [[.01, 0, .01], [.09, .05, .08], [.42, .30, .34]],
    defs: grad('a', [[.45, '#ff5a14', 0], [1, '#ff5a14', white ? .85 : .7]]) + ring('rim', 1.9, white ? '#5a1608' : '#000') + halo('heat', 1, '#ff6a1a', 2.4),
    behind: use('heat') + flame(34, 40, .95, -24) + flame(68, 34, 1.1, 18) + flame(51, 22, .8, 0),
    inside: rect('url(#a)') + cracks.map(d => L(d, 5.5, '#c22a00', .75) + L(d, 3, '#ff7a14') + L(d, 1.1, '#fff0a0')).join(''),
    over: use('rim') + [[17, 40, 2], [83, 52, 1.6], [24, 20, 1.3], [79, 20, 2.2]].map(([x, y, k]) => C(x, y, k, '#ffb21f') + C(x, y, k * .45, '#fff3b0')).join('') };
};
/* ---------- storm: a squall sky inside, cloud round the foot, arcs jumping off ---------- */
const storm = white => type => {
  const line = white ? '#1c2c55' : '#02040e', c1 = white ? '#8fa3cf' : '#26376b', c2 = white ? '#eef3ff' : '#5b7ac4';
  const arc = d => L(d, 5, '#37b6ff', .45) + L(d, 2.4, '#8fe3ff') + L(d, 1, '#fff');
  const cloud = [[18, 92, 7.5], [32, 94, 9], [50, 95, 8], [68, 93, 10], [83, 93, 7]];
  return { tone: white ? [[.14, .22, .42], [.64, .74, .92], [.96, .98, 1]] : [[.01, .02, .07], [.09, .15, .33], [.46, .64, .95]],
    defs: ring('rim', 1.9, line),
    inside: many(7, i => L(`M${i * 20 - 30} 0L${i * 20 + 10} 100`, 2.2, '#fff', .16)) + arc('M58 8L47 30L57 38L42 58L50 66L40 86'),
    over: use('rim') + arc('M30 42L15 36L19 26L7 17') + (type === 'P' ? '' : arc('M69 56L85 52L82 41L94 35') + arc('M66 24L76 17L73 12L82 5'))
      + cloud.map(([x, y, k]) => C(x, y, k + 1.4, line)).join('') + cloud.map(([x, y, k]) => C(x, y, k, c1)).join('')
      + cloud.map(([x, y, k]) => C(x - k * .22, y - k * .34, k * .55, c2)).join('') };
};
/* ---------- forest: grained wood, a cushion of moss, a climbing vine and a toadstool ---------- */
const forest = white => type => {
  const line = white ? '#3a2008' : '#0c0602', grain = white ? '#8a5423' : '#a8743f', leaf = (x, y, turn, k = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${P('M0 0C4-7 12-7 16 0C12 7 4 7 0 0Z', '#5fbf3a', 1, '#17440f', 1.2)}${L('M1 0H13', .8, '#c9f29a')}</g>`;
  const vine = 'M28 96C66 90 74 76 58 70S34 66 36 58';
  return { tone: white ? [[.30, .17, .05], [.82, .60, .32], [.99, .88, .62]] : [[.04, .02, .01], [.23, .12, .05], [.62, .42, .22]],
    defs: ring('rim', 1.9, line) + cap('moss', 5.5, '#63b532', '#235c14'),
    inside: many(12, i => L(`M${i * 9 - 4} -4C${i * 9 + 9} 28 ${i * 9 - 12} 62 ${i * 9 + 3} 104`, 1.6, grain, .85)) + E(38, 44, 5, 8, 'none') + [[38, 46], [64, 76]].map(([x, y]) => L(`M${x} ${y - 7}q8 7 0 14q-8-7 0-14M${x} ${y - 3}q3 3 0 6q-3-3 0-6`, 1.2, grain)).join(''),
    over: use('rim') + use('moss') + L(vine, 3.8, '#17440f') + L(vine, 2, '#4cab2e') + leaf(56, 87, -20, .85) + leaf(58, 70, -42, .8) + leaf(36, 60, 225, .75)
      + (type === 'P' ? '' : P('M76 96q-2-8 1-12h6q3 4 1 12z', '#f3e3c2', 1, line, 1.2) + P('M68 85q1-14 12-14t12 14q-12 4-24 0z', '#d93a2b', 1, line, 1.4) + C(75, 79, 2.4, '#fff') + C(84, 77, 1.8, '#fff') + C(86, 83, 1.4, '#fff')) };
};
/* ---------- blossom: glazed porcelain with a flowering branch tied round it ---------- */
const blossom = white => () => {
  const line = white ? '#8c2b55' : '#1c0416', petal = white ? '#ff6fa3' : '#ff9ac8', wood = white ? '#6b3a2a' : '#c98f74';
  const flower = (x, y, k, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn})">${many(5, i => `<path d="M0 0C${-k * .9} ${-k * .5} ${-k * .75} ${-k * 1.5} ${-k * .18} ${-k * 1.25}L0 ${-k * 1.08}L${k * .18} ${-k * 1.25}C${k * .75} ${-k * 1.5} ${k * .9} ${-k * .5} 0 0Z" fill="${petal}" stroke="${line}" stroke-width=".9" transform="rotate(${i * 72})"/>`)}${C(0, 0, k * .42, '#ffd84a')}${many(5, i => C(Math.cos(i * 1.257) * k * .55, Math.sin(i * 1.257) * k * .55, k * .11, '#fff3b0'))}</g>`;
  const branch = 'M10 92C34 86 68 80 66 62S34 52 36 38S52 24 66 22';
  return { tone: white ? [[.55, .18, .36], [1, .86, .90], [1, .99, .98]] : [[.07, .01, .06], [.34, .07, .24], [.86, .45, .66]],
    defs: ring('rim', 1.9, line) + grad('a', [[0, '#fff', .7], [.3, '#fff', 0], [1, '#fff', 0]], 0, 0, 1, .6),
    inside: rect('url(#a)') + [[66, 40], [32, 72], [58, 92], [44, 14]].map(([x, y]) => flower(x, y, 3.4, x)).join(''),
    over: use('rim') + L(branch, 4.4, line) + L(branch, 2.4, wood) + L('M58 74q14 2 18-8M40 46q-12-2-16-12', 2.2, wood) + flower(65, 22, 10.5, 8) + flower(24, 34, 7, -20) + flower(70, 66, 8, 30) + flower(20, 91, 9, -8)
      + E(85, 40, 4.6, 2.6, petal, 1, 35) + E(79, 88, 4, 2.2, petal, 1, -40) };
};
/* ---------- cosmos: a window onto deep space with a ring of orbit passing round ---------- */
const cosmos = white => () => {
  rs(21);
  const line = white ? '#33207a' : '#05010f', band = white ? '#ffb43d' : '#53e0ff';
  const orbit = half => `<g transform="rotate(-18 50 60)">${L(`M6 60A44 13 0 0 ${half} 94 60`, 5.4, line)}${L(`M6 60A44 13 0 0 ${half} 94 60`, 3, band)}${L(`M6 60A44 13 0 0 ${half} 94 60`, .9, '#fff')}</g>`;
  const clouds = [[34, 30, 30, '#ff4fc0'], [72, 60, 32, '#27cfff'], [36, 84, 26, '#8a4bff']];
  return { tone: white ? [[.20, .12, .48], [.82, .76, 1], [1, .98, 1]] : [[.01, 0, .07], [.10, .05, .30], [.50, .38, .90]],
    defs: ring('rim', 1.9, line) + clouds.map(([, , , c], i) => `<radialGradient id="n${i}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join(''),
    behind: orbit(1),
    inside: clouds.map(([x, y, k], i) => C(x, y, k, `url(#n${i})`, white ? .6 : .9)).join('') + many(34, () => C(r() * 90 + 5, r() * 90 + 5, .5 + r() * .9, white ? '#3b2590' : '#fff'))
      + [[40, 40, 7], [62, 78, 5]].map(([x, y, k]) => P(`M${x} ${y - k}q${k * .15} ${k * .85} ${k} ${k}q${-k * .85} ${k * .15} ${-k} ${k}q${-k * .15} ${-k * .85} ${-k} ${-k}q${k * .85} ${-k * .15} ${k} ${-k}`, '#fff', 1, line, .6)).join(''),
    over: use('rim') + orbit(0) + C(87, 44, 6, band) + C(85, 42, 2.4, '#fff') };
};
export const cog = (k, fill, hole) => many(8, i => `<rect x="${-k * .22}" y="${-k * 1.35}" width="${k * .44}" height="${k * .6}" fill="${fill}" transform="rotate(${i * 45})"/>`) + C(0, 0, k, fill) + C(0, 0, k * .42, hole) + C(0, 0, k * .16, fill);
/* ---------- clockwork: riveted brass, an open port onto the gears, a winding key ---------- */
const clockwork = white => type => {
  const c = white ? { t: [[.34, .20, .04], [.90, .68, .28], [1, .93, .64]], line: '#3d2503', a: '#f6d273', b: '#a8741c', port: '#2a1a05' }
    : { t: [[.08, .03, .02], [.38, .18, .11], [.86, .55, .36]], line: '#120502', a: '#eea878', b: '#8a4427', port: '#0b0402' };
  const gear = (x, y, k, fill, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})">${cog(k, fill, c.port)}</g>`;
  const py = type === 'P' ? 67 : 62;
  return { tone: c.t, defs: ring('rim', 1.9, c.line) + `<clipPath id="port"><circle cx="50" cy="${py}" r="14"/></clipPath>`,
    behind: `<g transform="translate(76 ${py - 10}) rotate(16)">${P('M0-2.600H13V2.600H0Z', c.b, 1, c.line, 1.2)}${E(17, -6, 5.5, 7, 'none')}${[-6, 6].map(y => `<circle cx="17" cy="${y}" r="5" fill="none" stroke="${c.line}" stroke-width="5"/><circle cx="17" cy="${y}" r="5" fill="none" stroke="${c.a}" stroke-width="2.6"/>`).join('')}</g>`,
    inside: many(5, i => `<rect x="${i * 23}" width="7" height="100" fill="#fff" opacity=".22"/>`) + [31, 84].map(y => `<rect y="${y - 3.5}" width="100" height="7" fill="${c.b}"/>` + many(10, i => C(7 + i * 9.6, y, 1.8, c.a))).join(''),
    over: use('rim') + C(50, py, 17, c.line) + C(50, py, 15.6, c.a) + C(50, py, 14, c.port) + `<g clip-path="url(#port)">${gear(44, py + 3, 8, c.a, 10)}${gear(57.500, py - 6, 5.500, c.b, 24)}${gear(57, py + 9, 4, c.a, 0)}</g>` + L(`M39 ${py - 5}q4-7 12-8`, 1.6, '#fff', .7) };
};
export const CUTS = ['M62-4L44 30L56 47L66 52L58 74L63 104', 'M-4 38L26 55L56 47', 'M66 52L104 33', 'M58 74L-4 65'];
/* ---------- kintsugi: broken glaze, the parts set slightly apart and joined in gold ---------- */
const kintsugi = white => () => {
  const line = white ? '#4a3a22' : '#000';
  const parts = [['M-20-20H60L44 30L56 47L26 55L-20 40Z', -2, -1.6], ['M60-20H120V34L66 52L56 47L44 30Z', 2.4, -1.2], ['M-20 40L26 55L56 47L66 52L58 74L-20 66Z', -1.8, .8], ['M120 34L66 52L58 74L62 120H120Z', 2.2, .8], ['M-20 66L58 74L62 120H-20Z', -.6, 2.4]];
  const gold = CUTS.map(d => L(d, 7, '#7a520a') + L(d, 4.6, '#e8ab22') + L(d, 1.4, '#fff3b8')).join('');
  return { tone: white ? [[.34, .27, .17], [.93, .90, .80], [1, .99, .95]] : [[.01, .01, .01], [.09, .08, .09], [.44, .40, .38]],
    defs: ring('rim', 1.9, line) + parts.map(([d], i) => `<clipPath id="k${i}"><path d="${d}"/></clipPath>`).join('') + grad('a', [[0, '#fff', .55], [.35, '#fff', 0]], 0, 0, 1, .5),
    // the gold shows through the gaps, and stays within the piece
    body: tone => `<g mask="url(#mk)">${rect('#d99f24')}</g>` + parts.map(([, dx, dy], i) => `<g transform="translate(${dx} ${dy})"><g clip-path="url(#k${i})">${tone}<g mask="url(#mk)">${rect('url(#a)')}${
      i === 1 ? many(6, j => [1, .66, .33].map(s => `<circle cx="${52 + (j % 3) * 20 + (j > 2 ? 10 : 0)}" cy="${12 + (j > 2 ? 14 : 0)}" r="${11 * s}" fill="none" stroke="${white ? '#2c55a0' : '#c9a24a'}" stroke-width="1.5"/>`).join('')) : ''}</g>${use('rim')}</g></g>`).join(''),
    over: `<g mask="url(#mk)">${gold}</g>` + [[44, 30], [56, 47], [58, 74], [26, 55]].map(([x, y]) => C(x, y, 3.2, '#e8ab22') + C(x - .9, y - .9, 1.2, '#fff6c4')).join('') };
};

const MADE = { gold, crystal, neon, ember, storm, forest, blossom, cosmos, clockwork, kintsugi };
export const made = name => Object.hasOwn(MADE, name);
export function draw(name, drawing, code) {
  const source = drawing.slice(drawing.indexOf('<svg')), type = code[1];
  let open = source.slice(0, source.indexOf('>') + 1);
  const rest = source.slice(open.length), size = k => open.match(new RegExp(`\\s${k}="([\\d.]+)`))?.[1];
  const box = open.includes('viewBox=') ? '' : ` viewBox="0 0 ${size('width')} ${size('height')}"`;
  open = open.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', `<svg width="100" height="100"${box}`);
  const f = MADE[name](code[0] === 'w')(type);
  const map = ['R', 'G', 'B'].map((n, i) => `<feFunc${n} type="table" tableValues="${f.tone.map(t => t[i]).join(' ')}"/>`).join('');
  const tone = `<g filter="url(#fm)">${use()}</g>`, inside = f.inside ? `<g mask="url(#mk)">${f.inside}</g>` : '';
  // drawn a little smaller than its square, so that what sits round the piece is not cut off
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256" viewBox="-2 -3 104 104"><defs><g id="pc">${open}${rest}</g>
    <filter id="fm" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${map}</feComponentTransfer></filter>
    <mask id="mk" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">${use()}</mask>${f.defs || ''}</defs>
    ${f.behind || ''}${f.body ? f.body(tone) : tone}${inside}${f.over || ''}</svg>`;
}
