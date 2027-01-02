// Every illustration in the app, drawn here as SVG. No DOM, no image files.
import { PLACE, ROUND } from './places.js';
import { tr } from './i18n.js';
const svg = (box, body, cls = '') => `<svg class="${cls}" viewBox="0 0 ${box} ${box}" aria-hidden="true">${body}</svg>`;

/* ---------- the knight, our coach ---------- */
const HEAD = 'M40 24l11 11c18-3 31 10 31 30 0 12-4 20-4 31H36c0-13 11-18 14-27-7 5-12 10-18 8-8-1-12-9-9-15l15-21c-2-6-2-12 2-17z';
const CUTE = `<ellipse class="m-shadow" cx="60" cy="121" rx="42" ry="6"/>
  <g class="m-body">
    <path class="m-mane" d="M66 26c22 6 33 30 24 70H64z"/>
    <path class="m-mane" d="M70 27l16-2-7 12 16 4-10 9 13 9-12 6z"/>
    <path class="m-head" d="${HEAD}"/>
    <path class="m-head" d="M54 34l1-19 15 21z"/><path class="m-inner" d="M57 31v-9l8 12z"/>
    <path class="m-shine" d="M57 45c13-4 22 4 23 15"/>
    <g class="m-open"><ellipse class="m-white" cx="52" cy="54" rx="8" ry="9"/><circle class="m-pupil" cx="50" cy="55" r="4.6"/><circle class="m-white" cx="48.4" cy="53" r="1.6"/></g>
    <path class="m-happy m-line" d="M45 56q7-10 14 0"/>
    <path class="m-brow m-line" d="M45 40l15 6"/>
    <ellipse class="m-blush" cx="56" cy="69" rx="6" ry="3.5"/>
    <circle class="m-nose" cx="29" cy="68" r="2.4"/>
    <path class="m-mouth m-line" d="M27 76q7 4 13 0"/>
    <path class="m-scarf" d="M37 92q23 9 41 0l2 9q-22 9-45 0z"/><path class="m-scarf" d="M70 99l9 15-10-3-3 8-6-18z"/>
    <path class="m-base" d="M28 104h60a5 5 0 015 5v8H23v-8a5 5 0 015-5z"/><path class="m-baselit" d="M28 108h60"/>
  </g>`;

// The first knight the app had, on the same canvas as the others.
const CLASSIC = `<ellipse class="m-shadow" cx="62" cy="121" rx="42" ry="5"/><g class="m-body"><g transform="translate(4 8) scale(1.75)">
  <path style="fill:var(--violet-d)" d="M40 8c13 5 19 19 16 48H38z"/>
  <path style="fill:var(--violet)" d="M20 6l8 8c14-2 22 8 22 22 0 9-3 15-3 22H18c0-9 8-13 10-19-5 3-9 7-13 6-6-1-9-6-7-11l11-15c-1-4-1-9 1-13z"/>
  <circle class="m-open" fill="#fff" cx="29" cy="26" r="3.6"/>
  <path class="m-happy" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M25 27q4-6 8 0"/>
  <path class="m-brow" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M25 19l9 3"/>
  <circle fill="#fff" cx="13" cy="38" r="1.8"/></g></g>`;

// Flat skins share one head, one base and the same way of showing a mood.
const P = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const SKULL = 'M46 8L60 22C80 26 88 46 84 68L78 90H34C34 76 46 72 52 62L26 70L13 61L16 50L40 28Z';
const BASE = fill => P('M32 90H80L84 98H28ZM22 98H90V108H22Z', fill);
const line = (cls, d, color) => `<path class="${cls}" d="${d}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
const flat = (art, eye, [x, y], color) => `<ellipse class="m-shadow" cx="62" cy="123" rx="42" ry="5"/><g class="m-body"><g transform="translate(0 6) scale(1.1)">${art}
  <g class="m-open">${eye}</g>${line('m-happy', `M${x - 8} ${y + 2}q8 -10 16 0`, color)}${line('m-brow', `M${x - 11} ${y - 11}L${x + 11} ${y - 2}M${x - 6} ${y + 3}h11`, color)}</g></g>`;
const SKIN = {
  classic: CLASSIC,
  cute: CUTE,
  onyx: flat(P('M58 14C92 24 94 60 82 90H70C84 62 80 38 60 24Z', '#ffad1f') + P(SKULL, '#242149') + BASE('#242149'),
    P('M32 39H52Q48 47 40 46Q34 45 32 39Z', '#fff') + '<circle cx="40" cy="42" r="2.6" fill="#242149"/>', [42, 42], '#fff'),
};
// Shiny coaches. "~" in an id is replaced for every drawing, so two on one screen never share a gradient.
const grad = (id, colors, x2 = 1) => `<linearGradient id="${id}~" x1="0" y1="0" x2="${x2}" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const GLINT = (x, y, k, fill = '#fff') => `<g transform="translate(${x} ${y}) scale(${k})"><path class="m-glint" d="M0-10Q1.5-1.5 10 0 1.5 1.5 0 10-1.5 1.5-10 0-1.5-1.5 0-10Z" fill="${fill}"/></g>`;
const SWEEP = `<clipPath id="cut~"><path d="${SKULL}"/></clipPath><g clip-path="url(#cut~)"><g transform="rotate(20 60 60)"><rect class="m-sweep" x="-30" y="-20" width="16" height="160" fill="#fff" opacity=".55"/></g></g>`;
const shiny = (defs, art, glints, eye, color) => flat(`<defs>${defs}</defs>` + art, eye, [42, 40], color) + `<g class="m-glints">${glints}</g>`;
const EYE = fill => P('M32 39H52Q48 47 40 46Q34 45 32 39Z', fill);
// A gradient across the drawing's own coordinates, and a soft line: these three are shaded rather than outlined.
const shade = (id, stops, x1, y1, x2, y2) => `<linearGradient id="${id}~" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const soft = (d, color, width, alpha) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${alpha}"/>`;
const SMOOTH = 'M46 8C50 13 55 18 61 22C78 27 87 43 86 60C85 74 78 80 78 90H34C34 78 43 72 51 63C43 63 35 67 27 71C19 73 11 67 13 60C14 55 16 51 20 47L40 29C42 22 43 15 46 8Z';
const within = art => `<g clip-path="url(#sm~)">${art}</g>`;
const HOLD = `<clipPath id="sm~"><path d="${SMOOTH}"/></clipPath>`;
Object.assign(SKIN, {
  // war horse: one horn, a flowing red mane and a face plate
  warlord: shiny(HOLD + shade('wb', [[0, '#5a4fb8'], [.45, '#322d6b'], [1, '#17132f']], 20, 20, 90, 90) + shade('wm', [[0, '#ff7a4d'], [.5, '#d83a34'], [1, '#7d1c24']], 66, 4, 104, 80)
      + shade('wp', [[0, '#f4f2ff'], [.45, '#a9a3d8'], [1, '#5b54a0']], 18, 30, 56, 70) + shade('wh', [[0, '#fff3c4'], [.4, '#ffbe3d'], [1, '#a86400']], 10, 4, 48, 30),
    P('M56 16C70 2 90 0 108 6C98 8 94 12 93 17C102 18 110 25 114 35C104 30 97 31 93 35C101 42 104 52 103 64C97 54 90 51 85 52C91 61 91 73 84 84C84 72 80 66 74 64L62 30Z', 'url(#wm~)')
    + P(SMOOTH, 'url(#wb~)') + within(soft('M54 39Q72 39 90 54', '#8f86e0', 5, .45) + soft('M50 58Q70 57 92 74', '#8f86e0', 5, .45))
    + P('M44 16C50 21 59 24 61 31C55 40 45 50 34 62C30 68 22 72 16 69C12 66 13 58 18 50L40 30C42 26 43 21 44 16Z', 'url(#wp~)')
    + P('M45 27C30 26 15 17 8 2C22 12 36 14 52 17C54 22 51 27 45 27Z', 'url(#wh~)') + BASE('#4a31bd'), '', P('M33 40L52 38L47 44L37 45Z', '#ff5a45'), '#ff5a45'),
  // bone horse: a pale skull in a dark cloak, with a ghost mane
  revenant: shiny(HOLD + shade('rc', [[0, '#3a3270'], [1, '#17132f']], 50, 10, 100, 88) + shade('rm', [[0, '#c7baff'], [.45, '#8a6cf8'], [1, '#4a31bd']], 62, 8, 104, 76)
      + shade('rb', [[0, '#fff8e2'], [.55, '#e8d6a4'], [1, '#a8905c']], 20, 16, 72, 74) + shade('rn', [[0, '#322d6b'], [1, '#17132f']], 50, 30, 80, 90),
    P('M52 8C92 4 100 36 98 54C98 70 104 80 112 88C100 84 94 86 90 90C86 82 80 82 74 86L62 30Z', 'url(#rc~)')
    + P('M58 16C70 2 84 4 92 0C86 12 92 18 104 20C92 24 88 30 92 40C96 46 100 48 106 50C94 52 88 58 90 70C84 62 78 62 72 72L64 36Z', 'url(#rm~)')
    + P(SMOOTH, 'url(#rn~)') + within(soft('M48 52Q66 44 86 56', '#e8d6a4', 6, .9) + soft('M40 68Q62 58 88 72', '#d9c48d', 6.5, .8) + soft('M34 84Q58 74 84 88', '#c9b27c', 7, .7))
    + P('M46 8C50 14 56 18 60 22C70 26 74 36 70 45C66 52 58 52 50 51C42 56 34 60 27 62C20 63 14 60 14 55C15 52 17 50 20 47L40 29C42 22 43 15 46 8Z', 'url(#rb~)')
    + P('M19 61C30 63 42 58 51 54C55 56 55 60 51 63C43 63 35 67 27 71C21 72 17 68 19 61Z', 'url(#rb~)') + P('M22 62L25 66 29 61 33 65 37 58 41 62 46 55C38 59 30 62 22 62Z', '#fff8e2') + BASE('#453a8a'),
    '', '<ellipse cx="43" cy="40" rx="10" ry="8" fill="#242149"/><circle cx="43" cy="40" r="4.6" fill="#9c86ff"/><circle cx="43" cy="40" r="1.8" fill="#fff"/>', '#9c86ff'),
  // machine horse: rounded pipes for a mane, a visor and a glowing core
  engine: shiny(HOLD + shade('eb', [[0, '#cfcaf2'], [.4, '#8f88c9'], [1, '#3c3580']], 18, 24, 84, 86) + shade('ep', [[0, '#a58cff'], [1, '#4a31bd']], 0, 18, 0, 60)
      + shade('ej', [[0, '#8a6cf8'], [1, '#3b2a96']], 14, 52, 36, 72) + `<radialGradient id="ec~"><stop offset="0" stop-color="#fff6d6"/><stop offset=".45" stop-color="#ffb21f"/><stop offset="1" stop-color="#d46a00"/></radialGradient>`,
    '<g fill="none" stroke="url(#ep~)" stroke-width="10" stroke-linecap="round"><path d="M60 24H97"/><path d="M72 39H108"/><path d="M76 54H101"/></g><g fill="#242149"><rect x="95" y="17" width="9" height="14" rx="4"/><rect x="106" y="32" width="9" height="14" rx="4"/><rect x="99" y="47" width="9" height="14" rx="4"/></g>'
    + P(SMOOTH, 'url(#eb~)') + within(P('M13 50C24 50 32 54 36 64L30 76H8Z', 'url(#ej~)') + soft('M60 24C76 42 74 66 62 92', '#3c3580', 8, .5))
    + '<path d="M46 9V0" stroke="#3c3580" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="-2" r="4" fill="#ff5a45"/>'
    + P('M31 33H52C58 33 59 36 57 40L54 44C53 46 51 46 49 46H32C28 46 27 44 27 40C27 35 28 33 31 33Z', '#242149') + '<circle cx="65" cy="58" r="10" fill="#242149"/><circle cx="65" cy="58" r="7" fill="url(#ec~)"/>'
    + BASE('#453a8a'), '', P('M32 37H53L51 42H31Z', '#ff5a45'), '#ff5a45'),
});
Object.assign(SKIN, {
  gilded: shiny(grad('g', ['#fff6b0', '#ffc53d', '#b97700', '#ffe27a', '#c98700']),
    P('M58 14C92 20 96 60 82 90H68C84 62 80 38 58 26Z', '#7a4a00') + `<path d="${SKULL}" fill="url(#g~)" stroke="#7a4a00" stroke-width="2.5"/>` + SWEEP + BASE('url(#g~)'),
    GLINT(80, 40, 1) + GLINT(20, 66, .6) + GLINT(108, 84, .7, '#ffc53d') + GLINT(18, 24, .9, '#ffc53d'), EYE('#3a2500'), '#3a2500'),
  crystal: shiny(grad('c', ['#ffffff', '#a8ecff', '#5bb8f0', '#c9d4ff']),
    P('M60 20L90 6 80 30 98 40 82 50 94 70 80 74Z', '#7fd4ff') + `<path d="${SKULL}" fill="url(#c~)" stroke="#1f5f9e" stroke-width="2.5" stroke-linejoin="round"/>`
    + '<path d="M46 8L60 22 52 40ZM60 22L84 68 58 46ZM58 46L78 90 52 62ZM16 50L40 28 36 52Z" fill="#fff" opacity=".45"/>' + SWEEP + BASE('url(#c~)'),
    GLINT(74, 36, .9) + GLINT(110, 24, .8, '#59b7ff') + GLINT(16, 32, .7, '#59b7ff'), EYE('#123a6b'), '#123a6b'),
  cosmic: shiny(grad('n', ['#141033', '#35206e', '#8a3fb0', '#1b1650']),
    '<ellipse cx="60" cy="56" rx="56" ry="18" fill="none" stroke="#ffc53d" stroke-width="3" transform="rotate(-22 60 56)" opacity=".7"/>'
    + P('M58 14C92 24 94 60 82 90H70C84 62 80 38 60 24Z', '#59d9ff') + P(SKULL, 'url(#n~)')
    + [[52, 28, 2], [68, 40, 1.4], [62, 66, 1.8], [74, 58, 1], [46, 78, 1.3], [66, 82, 1], [24, 56, 1], [72, 76, 1.6]].map(([x, y, r]) => `<circle class="m-glint" cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('') + SWEEP + BASE('url(#n~)'),
    GLINT(58, 58, .7) + GLINT(110, 26, .9, '#ffc53d') + GLINT(16, 92, .6, '#59d9ff'), EYE('#7ff4ff'), '#7ff4ff'),
  phoenix: shiny(grad('f', ['#ffe36b', '#ff8a1f', '#d8323f'], 0),
    '<g class="m-flame">' + P('M54 14Q80-2 78 20Q104 8 90 36Q114 40 88 56Q108 72 84 74Q96 92 74 90Z', 'url(#f~)') + P('M62 26Q76 20 72 34Q92 34 78 50Q94 60 78 68L70 80Z', '#ffe36b') + '</g>'
    + P(SKULL, '#5a1830') + P('M46 8L56 18 58 34 30 66 26 70 13 61 16 50 40 28Z', '#b02a45') + SWEEP + BASE('url(#f~)'),
    GLINT(108, 22, .8, '#ffc53d') + GLINT(16, 28, .6, '#ff8a1f') + GLINT(110, 92, .6, '#ff8a1f'), EYE('#ffe36b'), '#ffe36b'),
});
export const SKINS = { classic: tr('Classic'), cute: tr('Cute'), warlord: tr('Warlord'), revenant: tr('Revenant'), engine: tr('Engine'), onyx: tr('Onyx'), gilded: tr('Gilded'), crystal: tr('Crystal'), cosmic: tr('Cosmic'), phoenix: tr('Phoenix') };
export const AURAS = { none: tr('No aura'), crown: tr('Crown'), embers: tr('Embers'), storm: tr('Storm'), petals: tr('Falling petals'), frost: tr('Frost'), fireflies: tr('Fireflies'),
  shadow: tr('Shadow smoke'), halo: tr('Halo'), cosmic: tr('Cosmic orbit'), sigil: tr('Board sigil'), orbit: tr('Piece orbit') };
const STAR = (x, y, r, fill) => `<path transform="translate(${x} ${y}) scale(${r / 10})" d="M0-10L2.6-3 10-3 4 1.8 6.5 9 0 4.6-6.5 9-4 1.8-10-3-2.6-3Z" fill="${fill}"/>`;
const FLAME = (x, y, k, fill) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-16C2-8 9-5 9 3A9 9 0 01-9 3C-9-2-6-4-4-6-4-2-2-1-1 0-3-7-2-11 0-16Z" fill="${fill}"/>`;
const HEART = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 8C-14-2-7-12 0-4 7-12 14-2 0 8Z" fill="#ff6f8d"/>`;
const BOLT = (x, y, k, fill) => `<path transform="translate(${x} ${y}) scale(${k})" d="M2-12L-7 2H-1L-3 12 8-3H1L5-12Z" fill="${fill}"/>`;
const WORD = (t, x, y, fill) => `<text x="${x}" y="${y}" font-family="Nunito,sans-serif" font-weight="900" font-size="15" text-anchor="middle" fill="${fill}">${t}</text>`;
// What appears around each coach when something goes well or badly.
const FX = {
  classic: [STAR(104, 22, 10, '#ffad1f') + STAR(16, 32, 6, '#ffad1f'), WORD('?', 104, 30, '#d84232')],
  cute: [HEART(104, 24, 1) + HEART(16, 40, .7) + STAR(100, 60, 6, '#ffad1f'), '<path d="M100 40q9 13 0 17-9-4 0-17z" fill="#59b7ff"/>'],
  warlord: [FLAME(104, 30, 1, '#ff5a45') + FLAME(18, 34, .7, '#ffad1f') + STAR(100, 70, 6, '#ffad1f'), '<path d="M14 70q-12-2-8-12M18 80q-14 2-14 14" fill="none" stroke="#d84232" stroke-width="4" stroke-linecap="round"/>' + WORD('!!', 102, 28, '#d84232')],
  revenant: [FLAME(102, 34, 1, '#9c86ff') + FLAME(18, 50, .8, '#6a4cf0') + FLAME(108, 78, .6, '#c7baff'), WORD('R.I.P.', 96, 24, '#8f88c9')],
  engine: [WORD('+1.0', 99, 22, '#1f9d57') + '<path d="M10 40h14M6 50h14" stroke="#1f9d57" stroke-width="4" stroke-linecap="round"/>', WORD('ERR', 99, 22, '#ff5a45') + '<path d="M8 38h16M14 48h16M6 58h12" stroke="#ff5a45" stroke-width="4"/>'],
  onyx: [STAR(102, 24, 8, '#ffad1f'), WORD('…', 100, 26, '#8f88c9')],
  gilded: [STAR(102, 22, 11, '#ffc53d') + STAR(16, 40, 8, '#ffc53d') + STAR(108, 60, 6, '#ffc53d'), WORD('tsk', 102, 26, '#b97700')],
  crystal: [STAR(102, 22, 10, '#59b7ff') + STAR(16, 36, 7, '#a8ecff'), '<path d="M96 14l8 14-6 6 10 14" fill="none" stroke="#1f5f9e" stroke-width="3"/>'],
  cosmic: [STAR(104, 22, 9, '#ffc53d') + STAR(16, 30, 6, '#59d9ff') + STAR(106, 76, 5, '#c7baff'), WORD('. . .', 100, 24, '#8a3fb0')],
  phoenix: [FLAME(104, 32, 1.1, '#ff8a1f') + FLAME(16, 40, .8, '#ffc53d') + FLAME(108, 74, .6, '#d8323f'), WORD('fsss', 100, 22, '#9a8f99')],
};
// a set of small things, each moving on its own beat
const ring = (kind, spots, draw) => `<g class="aura aura-${kind}">${spots.map(draw).join('')}</g>`;
const AURA = {
  none: ['', ''],
  crown: ['', '<path d="M42 16l8 8 9-16 9 16 8-8-3 18H45z" fill="#ffad1f" stroke="#c97c00" stroke-width="2" stroke-linejoin="round"/>'],
  embers: ['<g class="aura aura-embers">' + [[14, 100, .8], [30, 60, .5], [102, 96, .9], [112, 60, .55], [92, 30, .45]].map(([x, y, k]) => FLAME(x, y, k, '#ff8a1f')).join('') + '</g>', ''],
  storm: ['<g class="aura aura-storm">' + BOLT(14, 40, 1.3, '#ffd23f') + BOLT(108, 34, 1, '#9c86ff') + BOLT(108, 90, 1.2, '#ffd23f') + BOLT(12, 92, .8, '#9c86ff') + '</g>', ''],
  petals: ['', ring('petals', [[14, 24], [104, 16], [110, 70], [20, 78], [96, 104], [30, 40]], ([x, y], i) =>
    `<path d="M${x} ${y}q7-6 11 0-3 9-11 0z" fill="${['#ff8fb4', '#ffc2d6', '#e96a98'][i % 3]}"/>`)],
  frost: ['<circle cx="60" cy="68" r="56" fill="#9fd8ff" opacity=".18"/>', ring('frost', [[16, 26], [104, 22], [108, 72], [14, 74], [98, 106], [24, 108], [60, 8]], ([x, y], i) =>
    `<path transform="translate(${x} ${y}) scale(${i % 2 ? .7 : 1})" d="M0-8V8M-7-4L7 4M-7 4L7-4" stroke="#59b7ff" stroke-width="2.5" stroke-linecap="round"/>`)],
  fireflies: ['', ring('fireflies', [[14, 46], [106, 34], [20, 96], [102, 92], [34, 14], [112, 62]], ([x, y]) =>
    `<g><circle cx="${x}" cy="${y}" r="6" fill="#ffe36b" opacity=".35"/><circle cx="${x}" cy="${y}" r="2.6" fill="#ffc21f"/></g>`)],
  shadow: [ring('shadow', [[22, 104, 14], [98, 100, 16], [12, 76, 10], [108, 68, 11], [34, 112, 12], [84, 112, 13]], ([x, y, r]) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#2a2350" opacity=".5"/>`), ''],
  halo: [`<g class="aura aura-rays">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path transform="rotate(${a} 60 64)" d="M57 8L60-2l3 10z" fill="#ffd23f" opacity=".8"/>`).join('')}</g>`,
    '<ellipse class="aura-ring" cx="60" cy="10" rx="24" ry="6" fill="none" stroke="#ffc53d" stroke-width="4"/>'],
  cosmic: ['', `<g class="aura aura-orbit">${[[60, 8, '#ffc53d'], [112, 66, '#59d9ff'], [60, 122, '#c7baff'], [8, 66, '#ff8fb4']].map(([x, y, c]) => STAR(x, y, 7, c)).join('')}<circle cx="100" cy="24" r="2.5" fill="#fff"/><circle cx="20" cy="108" r="2.5" fill="#c7baff"/></g>`],
  sigil: [`<g class="aura aura-sigil"><ellipse cx="60" cy="112" rx="58" ry="15" fill="#6a4cf0" opacity=".28"/><ellipse cx="60" cy="112" rx="56" ry="14" fill="none" stroke="#ffc53d" stroke-width="2.5"/>${[[10, 112], [22, 106], [22, 118], [98, 106], [98, 118], [110, 112], [36, 122], [84, 122]].map(([x, y], i) => `<path d="M${x} ${y - 4}l8 4-8 4-8-4z" fill="${i % 2 ? '#242149' : '#ffc53d'}"/>`).join('')}</g>`, ''],
  orbit: ['', ring('pieces', [[6, 22], [96, 14], [4, 82], [100, 88]], ([x, y], i) => `<g transform="translate(${x} ${y})" fill="#6a4cf0" stroke="#242149" stroke-width="1.8">${[
    '<circle cx="9" cy="5" r="4"/><path d="M5 18l2-9h4l2 9z"/>', '<path d="M3 2h3v3h2V2h3v3h2V2h3v6l-2 2v7H5v-7L3 8z"/>',
    '<path d="M9 1q8 7 3 12l1 5H5l1-5Q1 8 9 1z"/>', '<path d="M4 18l1-6 6-4-6-1 4-6q9 2 7 17z"/>'][i]}</g>`)],
};
/* ---------- special-moment reactions ---------- */
// The choreography is shared; every coach throws its own shape in its own colors.
const BITS = {
  classic: ['star', '#ffad1f', '#6a4cf0'], cute: ['heart', '#ff6f8d', '#ffc2d6'], warlord: ['flame', '#ff5a45', '#ffad1f'],
  revenant: ['wisp', '#9c86ff', '#c7baff'], engine: ['square', '#1f9d57', '#9ff0bd'], onyx: ['gem', '#242149', '#ffad1f'],
  gilded: ['coin', '#ffc53d', '#b97700'], crystal: ['gem', '#59b7ff', '#a8ecff'], cosmic: ['star', '#c7baff', '#59d9ff'], phoenix: ['flame', '#ff8a1f', '#d8323f'],
};
const bit = (shape, c) => ({
  star: STAR(0, 0, 7, c), heart: HEART(0, 0, .8), flame: FLAME(0, 0, .65, c), wisp: `<path d="M0-9q8 5 2 11t-5 7q-1-7-3-10T0-9z" fill="${c}"/>`,
  square: `<rect x="-4" y="-4" width="8" height="8" fill="${c}"/>`, gem: `<path d="M0-8l6 8-6 8-6-8z" fill="${c}"/>`,
  coin: `<circle r="6" fill="${c}" stroke="#8a5a00" stroke-width="1.5"/><path d="M0-3v6" stroke="#8a5a00" stroke-width="1.5"/>`,
})[shape];
export function reaction(kind, skin, streak = 0) {
  const [shape, a, b] = BITS[skin] || BITS.classic;
  if (kind === 'think') return `<g class="rx">${[[88, 26, 3], [98, 18, 4.5], [110, 8, 6]].map(([x, y, r], i) => `<circle class="rx-dot" style="animation-delay:${i * .25}s" cx="${x}" cy="${y}" r="${r}" fill="${a}"/>`).join('')}</g>`;
  const many = { great: 10, mate: 18, streak: 12, goal: 16 }[kind];
  const bits = Array.from({ length: many }, (_, i) => {
    const turn = i / many * Math.PI * 2, far = 46 + (i % 3) * 9;
    const [x, y, dx, dy] = kind === 'mate' ? [8 + (i * 37) % 104, -10 - (i % 4) * 9, 0, 118]
      : kind === 'streak' ? [i % 2 ? 12 + (i % 4) * 4 : 108 - (i % 4) * 4, 118, 0, -100 - (i % 3) * 8]
        : [60, 60, Math.round(Math.cos(turn) * far), Math.round(Math.sin(turn) * far)];
    return `<g transform="translate(${x} ${y})"><g class="rx-bit" style="--x:${dx}px;--y:${dy}px;animation-delay:${kind === 'mate' || kind === 'streak' ? (i % 6) * .12 : (i % 2) * .08}s">${bit(shape, i % 2 ? b : a)}</g></g>`;
  }).join('');
  const sign = kind === 'mate' ? '<path class="rx-sign" d="M40 14l10 10 10-18 10 18 10-10-4 22H44z" fill="#ffad1f" stroke="#c97c00" stroke-width="2" stroke-linejoin="round"/>'
    : `<g class="rx-sign">${WORD({ great: '!!', streak: `×${streak}`, goal: tr('GOAL!') }[kind], kind === 'goal' ? 60 : 98, 18, kind === 'goal' ? '#1f9d57' : a)}</g>`;
  return `<g class="rx">${bits}${sign}</g>`;
}
let chosen = 'classic', worn = 'none';
let drawn = 0;
export const setSkin = key => (chosen = SKIN[key] ? key : 'classic');
export const setAura = key => (worn = AURA[key] ? key : 'none');
export const mascot = (mood = 'idle', cls = '', key = chosen, aura = worn) => {
  const skin = SKIN[key] ? key : 'classic', [behind, above] = AURA[aura] || AURA.none;
  const art = SKIN[skin].includes('~') ? SKIN[skin].replaceAll('~', `-${++drawn}`) : SKIN[skin];
  return `<svg class="mascot ${cls}" data-skin="${skin}" data-aura="${aura}" data-mood="${mood}" viewBox="0 0 120 128" aria-hidden="true">${behind}${art}${above}
  <g class="fx fx-win">${FX[skin][0]}</g><g class="fx fx-lose">${FX[skin][1]}</g></svg>`;
};

/* ---------- home-screen places ---------- */
export const PLACES = { classic: tr('The arena'), stables: tr('The stables'), courtyard: tr('The courtyard'), castle: tr('The castle'), throne: tr('The throne room') };
// A backdrop stands on its bottom edge. `view` crops it for small pictures.
export const scenery = (key, view = '0 0 360 270', fit = 'slice') => `<svg class="scenery" viewBox="${view}" preserveAspectRatio="xMidYMax ${fit}" aria-hidden="true">${PLACE[key]?.back || ''}</svg>`;
// what the coach stands or sits on, in two layers: behind and in front of them
export const furniture = (key, side) => (PLACE[key]?.[side] ? `<svg class="prop ${side}" viewBox="0 0 120 120" aria-hidden="true">${PLACE[key][side]}</svg>` : '');
export const seated = (key, coach) => furniture(key, 'under') + coach + furniture(key, 'over');
export const goalShape = key => PLACE[key]?.arc || ROUND;

/* ---------- small icons ---------- */
const I = {
  home: '<path d="M4 21V5h3v2h3V5h4v2h3V5h3v16z" fill="currentColor"/><path d="M10 21v-5a2 2 0 014 0v5z" fill="var(--card)"/>',
  practice: '<circle cx="11" cy="13" r="9" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="11" cy="13" r="4" fill="currentColor"/><path d="M11 13l9-9M16 3h5v5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  path: '<path d="M5 20h9v-8H5V4h9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 4"/><path d="M15 2h7l-2 3 2 3h-7z" fill="currentColor"/><circle cx="5" cy="20" r="3" fill="currentColor"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 01-10 0zM10 14h4v4h3v3H7v-3h3z" fill="currentColor"/><path d="M7 5H3.5c0 4 2 6 4 6M17 5h3.5c0 4-2 6-4 6" fill="none" stroke="currentColor" stroke-width="2"/>',
  chart: '<rect x="3" y="12" width="5" height="9" rx="1.5" fill="currentColor"/><rect x="10" y="3" width="5" height="18" rx="1.5" fill="currentColor"/><rect x="17" y="8" width="5" height="13" rx="1.5" fill="currentColor"/>',
  xp: '<circle cx="12" cy="12" r="11" fill="#6a4cf0"/><circle cx="12" cy="12" r="8.6" fill="none" stroke="#c7baff" stroke-width="1.2"/><path d="M12 5.6l1.8 3.9 4.2.5-3.1 2.9.8 4.2-3.7-2.1-3.7 2.1.8-4.2L6 10l4.2-.5z" fill="#fff"/>',
  style: '<path d="M12 2a10 10 0 100 20c2 0 2.500-1.500 1.800-2.800-.8-1.600.2-3.200 2-3.200H18a4 4 0 004-4c0-5.500-4.500-10-10-10z" fill="currentColor"/><g fill="var(--card)"><circle cx="7" cy="11" r="1.800"/><circle cx="10" cy="6.800" r="1.800"/><circle cx="15" cy="6.800" r="1.800"/><circle cx="17.500" cy="11" r="1.800"/></g>',
  shards: '<path d="M4 4l7 2-3 6zM14 3l6 5-7 3zM3 15l7-1-2 7zM13 14l8 1-5 6z" fill="currentColor"/>',
  bolt: '<path d="M14 1L4 14h6l-2 9 12-14h-7z" fill="currentColor"/>',
  snow: '<path d="M12 2v20M3.5 7l17 10M3.5 17l17-10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  slash: '<path d="M4 20L20 4M5 8l7 7M13 17l6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  meteor: '<circle cx="9" cy="15" r="6" fill="currentColor"/><path d="M13 9l7-7M16 12l6-5M11 6l4-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  stone: '<path d="M5 21l-2-7 4-8 8-3 6 8-2 10z" fill="currentColor"/>',
  pixels: '<path d="M3 3h6v6H3zM12 6h5v5h-5zM6 12h6v6H6zM15 15h6v6h-6zM18 2h4v4h-4z" fill="currentColor"/>',
  glitch: '<path d="M4 5h12M8 9h13M3 13h9M15 13h5M6 17h12M10 21h6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  grave: '<path d="M6 21V10a6 6 0 0112 0v11z" fill="currentColor"/><path d="M2 21h20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  hole: '<circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 3a9 9 0 019 9M12 21a9 9 0 01-9-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="12" cy="12" rx="11" ry="4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" transform="rotate(-20 12 12)"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
  gear: '<path d="M10 2h4l.6 3 2.6 1.5 2.9-1 2 3.4-2.3 2v3l2.3 2-2 3.5-2.9-1L14.6 20l-.6 3h-4l-.6-3-2.6-1.5-2.9 1-2-3.5 2.3-2v-3l-2.3-2 2-3.4 2.9 1L9.4 5z" transform="translate(0 -.5)" fill="currentColor"/><circle cx="12" cy="12" r="3.6" fill="var(--card)"/>',
  back: '<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
  flame: '<path d="M12 1.500c1 4 7.500 7 7.500 13.500a7.500 7.500 0 01-15 0c0-3 1.500-5 3-6 .2 2 1 3 2 3.500C9 8 10 4 12 1.500z" fill="#ff8a1f"/><path d="M12 11c.5 2.500 4 4 4 6.500a4 4 0 01-8 0c0-2 1.500-3 2-4 .3 1 .8 1.500 1.500 1.700-.3-1.700 0-3 .5-4.200z" fill="#ffd23f"/>',
  lock: '<path d="M7 11V8a5 5 0 0110 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10" width="16" height="12" rx="3" fill="currentColor"/><circle cx="12" cy="15.500" r="2" fill="var(--card)"/>',
  check: '<path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>',
  star: '<path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.500 5.800 21.100l1.400-7L2 9.300l7-.8z" fill="currentColor"/>',
  crown: '<path d="M3 8l5 4 4-8 4 8 5-4-2 11H5z" fill="currentColor"/><rect x="5" y="20" width="14" height="2.500" rx="1" fill="currentColor"/>',
  speaker: '<path d="M3 9h4l6-5v16l-6-5H3z" fill="currentColor"/><path d="M16 8q3 4 0 8M19 5q5 7 0 14" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  pencil: '<path d="M3 21l1.500-5.500L16 4l4 4L8.500 19.500z" fill="currentColor"/><path d="M14 6l4 4" stroke="var(--card)" stroke-width="1.600"/>',
  bulb: '<path d="M12 2a7 7 0 00-4 12.700V17h8v-2.300A7 7 0 0012 2z" fill="#ffc53d"/><path d="M9 19h6M10 21.500h4" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  restart: '<path d="M5 12a7 7 0 107-7H8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M10 1L5.500 5 10 9z" fill="currentColor"/>',
  retry: '<path d="M19 9a7.500 7.500 0 00-13-2M5 15a7.500 7.500 0 0013 2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M3 3v7h7zM21 21v-7h-7z" fill="currentColor"/>',
};
export const icon = (name, cls = '') => svg(24, I[name], 'ic ' + cls);

export const chest = open => svg(48, `<path d="M6 22h36v19H6z" fill="#8a5a2b"/><path d="M6 22h36v5H6z" fill="#6e4520"/>
  ${open ? '<path d="M8 22c-3-14 35-14 32 0z" fill="#ffe28a"/><path d="M5 12q19-16 38 0l-3 5q-16-11-32 0z" fill="#a86f36"/><circle cx="16" cy="19" r="4" fill="#ffad1f"/><circle cx="27" cy="17" r="5" fill="#ffc53d"/><circle cx="35" cy="20" r="3.500" fill="#ffad1f"/>'
    : '<path d="M6 22c0-18 36-18 36 0z" fill="#a86f36"/><path d="M14 10v31M34 10v31" stroke="#ffad1f" stroke-width="3.500"/><rect x="20" y="19" width="8" height="10" rx="2" fill="#ffc53d"/><circle cx="24" cy="24" r="1.800" fill="#6e4520"/>'}`, 'chest');

/* ---------- topic pictures ---------- */
const W = 'fill="#fff"', S = 'fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
const G = 'fill="#ffc53d"';
const mate = n => `<g transform="rotate(-18 24 24)"><path d="M10 14l7 6 7-12 7 12 7-6-3 17H13z" ${W}/><rect x="13" y="33" width="22" height="4" rx="1.500" ${W}/></g>`
  + Array.from({ length: n }, (_, i) => `<circle cx="${24 + (i - (n - 1) / 2) * 10}" cy="43" r="3.500" ${G}/>`).join('');
const TOPIC = {
  shuffle: `<rect x="7" y="13" width="24" height="24" rx="6" ${W} transform="rotate(-10 19 25)"/><g fill="#4a31bd"><circle cx="13" cy="21" r="2.600"/><circle cx="19" cy="25" r="2.600"/><circle cx="25" cy="29" r="2.600"/></g><rect x="27" y="7" width="15" height="15" rx="4" ${G} transform="rotate(14 34 14)"/><circle cx="34.500" cy="14.500" r="2.600" fill="#4a31bd"/>`,
  mateIn1: mate(1), mateIn2: mate(2), mateIn3: mate(3),
  fork: `<path d="M12 6v12q0 8 12 8t12-8V6M24 6v36" ${S}/><circle cx="12" cy="6" r="4" ${G}/><circle cx="36" cy="6" r="4" ${G}/>`,
  pin: `<path d="M17 6h14l-2 12 7 8H12l7-8z" ${W}/><path d="M24 26v17" ${S}/><circle cx="24" cy="10" r="3" ${G}/>`,
  skewer: `<path d="M6 42L42 6" ${S}/><circle cx="17" cy="31" r="8" ${W}/><circle cx="31" cy="17" r="6" ${G}/><path d="M32 5h11v11" ${S}/>`,
  discoveredAttack: `<path d="M5 24q19-22 38 0-19 22-38 0z" ${W}/><circle cx="24" cy="24" r="8" fill="#4a31bd"/><circle cx="27" cy="21" r="3" ${G}/>`,
  hangingPiece: `<path d="M24 3v14" ${S}/><circle cx="24" cy="22" r="7" ${W}/><path d="M18 28h12l4 12H14z" ${W}/><rect x="11" y="40" width="26" height="5" rx="2" ${G}/>`,
  deflection: `<path d="M6 38L24 24 42 38" ${S}/><path d="M32 39h11V28" ${S}/><rect x="14" y="10" width="20" height="8" rx="3" ${G}/>`,
  attraction: `<path d="M10 7v17a14 14 0 0028 0V7h-9v17a5 5 0 01-10 0V7z" ${W}/><path d="M10 7h9v8h-9zM29 7h9v8h-9z" ${G}/>`,
  sacrifice: `<path d="M24 43C2 29 4 9 15 9q6 0 9 7 3-7 9-7c11 0 13 20-9 34z" ${W}/><path d="M24 17l-6 10h5l-2 9 9-12h-5l3-7z" ${G}/>`,
  quietMove: `<path d="M30 6a18 18 0 1012 28A15 15 0 0130 6z" ${W}/><path d="M31 9h9l-9 9h9" fill="none" stroke="#ffc53d" stroke-width="3" stroke-linejoin="round"/>`,
  endgame: `<path d="M12 6h24M12 42h24" ${S}/><path d="M14 8c0 9 8 12 8 16s-8 7-8 16h20c0-9-8-12-8-16s8-7 8-16z" ${W}/><path d="M19 38q5-10 10 0zM20 15h8l-4 6z" ${G}/>`,
};
export const topic = key => svg(48, TOPIC[key] || TOPIC.shuffle, 'topicart');

/* ---------- achievement medals ---------- */
const knight = `<g transform="translate(12 10) scale(.52)"><path d="${HEAD}" transform="translate(-10 -12)" fill="#fff"/></g>`;
const flame = '<path d="M33 14c1 7 11 11 11 22a12 12 0 01-24 0c0-5 2-8 5-10 0 3 1 5 3 6-2-7 1-13 5-18z" fill="#fff"/><path d="M32 30c1 4 6 6 6 10a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 2 2 3-1-3 0-5 1-7z" fill="#ffc53d"/>';
const txt = (t, y = 52, size = 13) => `<text x="32" y="${y}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="${size}" fill="#fff">${t}</text>`;
const bolt = (x, y, k = 1, f = '#fff') => `<path transform="translate(${x} ${y}) scale(${k})" d="M10 0L0 18h8l-3 14 15-20h-9l5-12z" fill="${f}"/>`;
const star = (x, y, k, f) => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.500 5.800 21.100l1.400-7L2 9.300l7-.8z" fill="${f}"/>`;
const EMBLEM = {
  first: '<circle cx="32" cy="22" r="7" fill="#fff"/><path d="M26 30h12l4 14H22z" fill="#fff"/><rect x="19" y="44" width="26" height="5" rx="2" fill="#ffc53d"/>',
  ten: '<path d="M19 26h22v14a9 9 0 01-9 9h-4a9 9 0 01-9-9z" fill="#fff"/><path d="M41 30h3a6 6 0 010 12h-4" fill="none" stroke="#fff" stroke-width="3.500"/><path d="M25 21q-4-4 0-8M34 21q-4-4 0-8" fill="none" stroke="#ffc53d" stroke-width="3" stroke-linecap="round"/>',
  hundred: knight + txt('100', 53),
  fivehundred: '<path d="M16 22l9 8 7-15 7 15 9-8-4 21H20z" fill="#fff"/>' + txt('500', 54),
  days3: flame + txt('3', 57, 11), days7: flame + txt('7', 57, 11), days30: flame + txt('30', 57, 11),
  row5: '<path d="M13 41h38" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' + [0, 1, 2, 3, 4].map(i => `<circle cx="${16 + i * 8}" cy="${32 - Math.sin(i / 4 * Math.PI) * 10}" r="3.800" fill="${i === 4 ? '#ffc53d' : '#fff'}"/>`).join(''),
  row15: '<path d="M12 46l14-24 7 11 5-7 14 20z" fill="#fff"/><path d="M26 22l-5 9 5-2 4 4z" fill="#ffc53d"/><path d="M26 22V11h9l-3 4 3 3h-9" fill="#ffc53d"/>',
  brilliant: `<path d="M21 17h22l8 11-19 22-19-22z" fill="#fff"/>` + txt('!!', 35, 17).replace('#fff', '#0f9d9a'),
  great: '<path d="M37 13a20 20 0 1013 29 16 16 0 01-13-29z" fill="#fff"/>' + star(36, 12, .7, '#ffc53d'),
  fast: bolt(22, 16),
  learned: '<path d="M32 22q-8-6-18-3v26q10-3 18 3 8-6 18-3V19q-10-3-18 3z" fill="#fff"/><path d="M32 22v26" stroke="#4a31bd" stroke-width="2"/>' + star(36, 26, .45, '#ffc53d'),
  level5: '<path d="M13 49h12V39h12V29h14v20z" fill="#fff"/><path d="M15 31l14-14M20 15h11v11" fill="none" stroke="#ffc53d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  mate25: '<path d="M22 49h20l-4-16 6-5-7-1-5-12-5 12-7 1 6 5z" fill="#fff"/><path d="M16 16l32 32" stroke="#ffc53d" stroke-width="4" stroke-linecap="round"/>',
  mate100: '<path d="M16 24l9 8 7-15 7 15 9-8-4 21H20z" fill="#fff"/><path d="M12 14l40 36" stroke="#ffc53d" stroke-width="4" stroke-linecap="round"/>' + txt('100', 55, 11),
  days14: flame + txt('14', 57, 11),
  row25: '<circle cx="32" cy="32" r="17" fill="none" stroke="#fff" stroke-width="4"/>' + txt('25', 38, 16),
  quests30: '<path d="M18 14h28v36H18z" fill="#fff"/><path d="M23 24l3 3 5-6M23 36l3 3 5-6" fill="none" stroke="#ffc53d" stroke-width="3.500" stroke-linecap="round"/><path d="M35 25h7M35 37h7" stroke="#4a31bd" stroke-width="3" stroke-linecap="round"/>',
  knightfork: knight + '<path d="M22 52l10-8 10 8" fill="none" stroke="#ffc53d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
  backrank: '<path d="M14 46h36v5H14z" fill="#ffc53d"/><path d="M20 24h6v5h4v-5h4v5h4v-5h6v11l-3 3v8H23v-8l-3-3z" fill="#fff"/>',
  redeemed: '<path d="M45 26a15 15 0 10 1 11" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M50 16v14H36z" fill="#ffc53d"/>',
  underpromote: knight + '<path d="M22 12l4 5 6-8 6 8 4-5-2 10H24z" fill="#ffc53d"/>',
  slow: '<path d="M20 13h24v4c0 8-8 10-8 15s8 7 8 15v4H20v-4c0-8 8-10 8-15s-8-7-8-15z" fill="#fff"/><path d="M26 47c2-6 10-6 12 0z" fill="#ffc53d"/>',
  giant: '<path d="M32 10l18 40H14z" fill="#fff"/><path d="M25 26l14 14" stroke="#ffc53d" stroke-width="5" stroke-linecap="round"/>',
  collector: '<path d="M14 30h36v19H14z" fill="#fff"/><path d="M14 30c0-18 36-18 36 0z" fill="#ffc53d"/><rect x="28" y="27" width="8" height="10" rx="2" fill="#4a31bd"/>',
};
Object.assign(EMBLEM, {
  rival1: '<path d="M18 16l28 32M46 16L18 48" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M15 40l10 10M49 40L39 50" stroke="#ffc53d" stroke-width="5" stroke-linecap="round"/>',
  rival4: '<path d="M16 24l9 8 7-15 7 15 9-8-4 20H20z" fill="#fff"/><path d="M19 48h26" stroke="#ffc53d" stroke-width="5" stroke-linecap="round"/>' + [18, 27, 36, 45].map(x => `<circle cx="${x + 1}" cy="55" r="3" fill="#ffc53d"/>`).join(''),
  gauntlet15: flame + txt('3', 57, 11),
  daily7: '<rect x="14" y="17" width="36" height="32" rx="5" fill="#fff"/><path d="M14 27h36" stroke="#ffc53d" stroke-width="5"/>' + txt('7', 45, 17).replace('#fff', '#4a31bd'),
  crowned: '<path d="M14 26l10 9 8-17 8 17 10-9-4 24H18z" fill="#ffc53d"/>' + txt('5', 45, 14).replace('#fff', '#4a31bd'),
  lessons: '<path d="M32 16l24 10-24 10L8 26z" fill="#fff"/><path d="M19 33v11q13 10 26 0V33l-13 5z" fill="#fff"/><path d="M52 28v16" stroke="#ffc53d" stroke-width="4" stroke-linecap="round"/>',
  drilled: '<circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="5"/><circle cx="32" cy="32" r="8" fill="#ffc53d"/>',
  lookout: '<path d="M8 32q24-28 48 0-24 28-48 0z" fill="#fff"/><circle cx="32" cy="32" r="9" fill="#ffc53d"/><circle cx="32" cy="32" r="4" fill="#4a31bd"/>',
  nemesis: '<path d="M32 12l18 7v13c0 11-8 17-18 21-10-4-18-10-18-21V19z" fill="#fff"/><path d="M23 32l7 7 12-14" fill="none" stroke="#ffc53d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
});
export const RARITY = {
  rival1: 1, rival4: 3, gauntlet15: 2, daily7: 2, crowned: 3, lessons: 2, drilled: 1, lookout: 1, nemesis: 2,
  knightfork: 1, backrank: 1, redeemed: 2, underpromote: 3, slow: 2, giant: 3,
  first: 1, ten: 1, days3: 1, row5: 1, hundred: 2, days7: 2, fast: 2, learned: 2, level5: 2, brilliant: 2,
  fivehundred: 3, days30: 3, row15: 3, great: 3, collector: 3, mate25: 2, days14: 2, quests30: 2, mate100: 3, row25: 3,
};
export const RARITY_NAME = ['', tr('Common'), tr('Rare'), tr('Legendary')];
const SHAPE = [null,
  'M32 3a29 29 0 110 58 29 29 0 010-58z',
  'M32 2l27 9v22c0 15-12 24-27 29C17 57 5 48 5 33V11z',
  'M32 1l9 7 12-1 2 12 8 9-6 10 2 12-12 4-7 9-8-5-8 5-7-9-12-4 2-12-6-10 8-9 2-12 12 1z'];
const TONE = [null, ['#4a31bd', '#6a4cf0'], ['#242149', '#8f88c9'], ['#c97c00', '#ffad1f']];
export function medal(id) {
  const r = RARITY[id] || 1, [dark, main] = TONE[r];
  return svg(64, `<path d="${SHAPE[r]}" fill="${dark}"/><path d="${SHAPE[r]}" fill="${main}" transform="translate(32 30) scale(.86) translate(-32 -32)"/>
    <path d="M14 20Q22 9 35 9" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3.500" stroke-linecap="round"/><g transform="translate(32 31) scale(.82) translate(-32 -32)">${EMBLEM[id] || ''}</g>`, 'medal');
}

/* On the puzzle screen each moving part of an aura gets a layer of its own. Inside one drawing every frame
   would be painted again; as separate layers the phone only has to move them, so they can loop for free. */
export function layerAura(host) {
  const coach = host.firstElementChild;
  for (const group of coach?.querySelectorAll(':scope > .aura, :scope > .aura-ring, :scope > .aura-sigil') || []) {
    const kind = group.getAttribute('class').match(/aura-(\w+)/)[1];
    const whole = ['rays', 'orbit', 'sigil', 'ring'].includes(kind);
    const behind = !!(group.compareDocumentPosition(coach.querySelector('.m-body')) & Node.DOCUMENT_POSITION_FOLLOWING);
    (whole ? [group] : [...group.children]).forEach((part, i) => {
      const layer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      layer.setAttribute('viewBox', coach.getAttribute('viewBox'));
      layer.setAttribute('aria-hidden', 'true');
      layer.setAttribute('class', `al al-${kind}${behind ? ' behind' : ''}`);
      layer.style.animationDelay = `${(i + 1) % 3 === 0 ? -1.7 : (i + 1) % 2 === 0 ? -.9 : 0}s`;
      if (kind === 'shadow') {                    // soft edges drawn in, instead of a blur filter
        const x = part.getAttribute('cx'), y = part.getAttribute('cy'), r = +part.getAttribute('r') + 3;
        layer.style.transformOrigin = `${x / 1.2}% ${y / 1.28}%`;
        layer.innerHTML = `<radialGradient id="al-smoke"><stop offset=".4" stop-color="#2a2350" stop-opacity=".55"/><stop offset="1" stop-color="#2a2350" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#al-smoke)"/>`;
        part.remove();
      } else {
        part.removeAttribute('class');
        layer.append(part);
      }
      host.append(layer);
    });
    if (group.isConnected && !group.children.length) group.remove();
  }
}
