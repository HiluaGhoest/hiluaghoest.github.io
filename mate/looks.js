// The boards, textures and piece sets a player can choose.
import PIECES from './pieces.js';
import { mascot, scenery, AURAS, PLACES, SKINS, icon } from './art.js';
import { TRAILS, FINISHERS } from './effects.js';
export { FINISHERS };
import { PACKS } from './sound.js';

export const PIECE_SETS = { cburnett: 'Classic', staunty: 'Staunty', merida: 'Merida', chessnut: 'Chessnut', maestro: 'Maestro',
  california: 'California', fantasy: 'Fantasy', celtic: 'Celtic', spatial: 'Spatial', rhosgfx: 'RhosGFX', papercut: 'Papercut', pixel: 'Pixel',
  totoy: 'Totoy', 'kiwen-suwi': 'Kiwen-Suwi', cardinal: 'Cardinal', gioco: 'Gioco', horsey: 'Horsey', shapes: 'Shapes' };
export const BOARDS = {
  custom: ['Custom'],
  lavender: ['Lavender', '#e9e8f8', '#8f88c9'], green: ['Green', '#ebecd0', '#739552'],
  brown: ['Brown', '#f0d9b5', '#b58863'], blue: ['Blue', '#dee3e6', '#788fa8'],
  grey: ['Grey', '#dcdcdc', '#8b8b8b'], midnight: ['Midnight', '#9aa7c7', '#3d4a73'], coral: ['Coral', '#fde3d8', '#d9806a'],
  mint: ['Mint', '#e3f5ea', '#5fae8a'], gilded: ['Gilded', '#fbeec1', '#b98a1e'], blaze: ['Flaming', '#ffd9a0', '#93342a'],
  royal: ['Royal', '#f3e9c6', '#5a3fd6'],
  walnut: ['Walnut', '#e6cfa8', '#7a4a2b'],
  rosewood: ['Rosewood', '#f0d5c4', '#8c3b3b'],
  ebony: ['Ebony', '#efe9dc', '#55525f'],
  ocean: ['Ocean', '#d6eef5', '#2f7f9e'],
  forest: ['Forest', '#dfe8cf', '#40693f'],
  emerald: ['Emerald', '#e2f3ea', '#1f7a5c'],
  sakura: ['Sakura', '#fdeef3', '#d880a0'],
  sunset: ['Sunset', '#ffe3b8', '#d96a4c'],
  desert: ['Desert', '#f6e7c1', '#c19453'],
  wine: ['Wine', '#efdbe2', '#8a3a5e'],
  arctic: ['Arctic', '#f4f9ff', '#8fb4d9'],
  obsidian: ['Obsidian', '#b3b0ca', '#57527d'],
  candy: ['Candy', '#fff0b8', '#8f79ff'],
};
// Textures are generated here and layered over whichever colors are chosen.
const noise = (freq, octaves, tint, strength, cut) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 ${tint} 0 0 0 0 ${tint} 0 0 0 0 ${tint} ${strength} 0 0 0 ${cut}"/></filter><rect width="320" height="320" filter="url(#f)"/></svg>`)}")`;
// Patterns are drawn on a tile four squares wide (80 units a square), like the grain textures.
const svg = body => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">${body}</svg>`)}")`;
const tiled = (w, h, shape, scale = 1) => svg(`<pattern id="p" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="scale(${scale})">${shape}</pattern><rect width="320" height="320" fill="url(#p)"/>`);
const stars = svg(`<g fill="white" fill-opacity=".8">${Array.from({ length: 90 }, (_, i) => `<circle cx="${(i * 137.5 + 11) % 320}" cy="${(i * 89.3 + i * i * 7.1) % 320}" r="${1 + (i % 4) * .6}"/>`).join('')}</g>`);
export const TEXTURES = {
  none: ['Flat', 'linear-gradient(transparent,transparent)'],
  wood: ['Wood', noise('0.008 0.2', 3, 0, .9, -.3)],
  marble: ['Marble', noise('0.018', 5, 1, 2.6, -1.2)],
  stone: ['Stone', noise('0.35', 3, 0, 1.3, -.5)],
  paper: ['Paper', noise('0.9', 2, 1, 1.1, -.35)],
  fabric: ['Fabric', 'repeating-linear-gradient(45deg,rgba(0,0,0,.1) 0 2px,transparent 2px 5px),repeating-linear-gradient(-45deg,rgba(255,255,255,.14) 0 2px,transparent 2px 5px)'],
  stripes: ['Stripes', 'repeating-linear-gradient(90deg,rgba(0,0,0,.12) 0 3px,transparent 3px 8px)'],
  checks: ['Checks', 'repeating-linear-gradient(0deg,rgba(0,0,0,.1) 0 6px,transparent 6px 12px),repeating-linear-gradient(90deg,rgba(255,255,255,.16) 0 6px,transparent 6px 12px)'],
  ripples: ['Ripples', 'repeating-radial-gradient(circle at 30% 30%,rgba(255,255,255,.18) 0 3px,transparent 3px 11px)'],
  felt: ['Felt', noise('1.4', 3, 0, .8, -.3)],
  leather: ['Leather', noise('0.09', 4, 0, 1, -.42)],
  metal: ['Brushed metal', noise('0.004 0.7', 2, 1, 1.6, -.55)],
  granite: ['Granite', noise('0.55', 2, 1, 4, -2.1)],
  slate: ['Slate', noise('0.02 0.09', 5, 0, .9, -.33)],
  carbon: ['Carbon', tiled(16, 16, '<path d="M0 0h8v8H0zM8 8h8v8H8z" fill-opacity=".2"/><path d="M8 0h8v8H8zM0 8h8v8H0z" fill="white" fill-opacity=".1"/>')],
  dots: ['Dots', tiled(20, 20, '<circle cx="10" cy="10" r="4" fill="#242149" fill-opacity=".28"/>')],
  diamonds: ['Diamonds', tiled(40, 40, '<path d="M20 2L38 20 20 38 2 20z" fill="white" fill-opacity=".2"/><path d="M0 0h12L0 12zM40 40H28l12-12z" fill-opacity=".12"/>')],
  hexagons: ['Hexagons', tiled(28, 48, '<path d="M14 0l14 8v16l-14 8L0 24V8zM14 32v16" fill="none" stroke="black" stroke-opacity=".24" stroke-width="1.5"/>', 1.5)],
  bricks: ['Bricks', tiled(40, 40, '<path d="M0 1H40M0 21H40M10 1V21M30 21V40" stroke="black" stroke-opacity=".24" stroke-width="2"/>')],
  starry: ['Starry', stars],
};

export const ARROWS = { orange: ['Orange', '#f08a14'], green: ['Green', '#1f9d57'], red: ['Red', '#d84232'], blue: ['Blue', '#1d7fe0'],
  violet: ['Violet', '#6a4cf0'], pink: ['Pink', '#e0368f'], yellow: ['Yellow', '#e8b400'], teal: ['Teal', '#0f9d9a'] };
export const TITLES = { newcomer: 'Newcomer', challenger: 'Challenger', strategist: 'Strategist', relentless: 'Relentless',
  unstoppable: 'Unstoppable', grandmaster: 'Grandmaster', eternal: 'Eternal Flame' };
export const FRAMES = { plain: 'Plain', bronze: 'Bronze', silver: 'Silver', gold: 'Gold', royal: 'Royal' };
export const BACKDROPS = { auto: 'Follow my stage', ...PLACES };
// Every kind of cosmetic, its choices, and what "nothing special" is.
export const CATALOG = {
  mascot: { kind: 'Coach', items: SKINS, base: 'classic' }, aura: { kind: 'Coach effect', items: AURAS, base: 'none' },
  board: { kind: 'Board', items: Object.fromEntries(Object.entries(BOARDS).map(([k, b]) => [k, b[0]])), base: 'lavender' },
  texture: { kind: 'Board texture', base: 'none' }, pieces: { kind: 'Piece set', items: PIECE_SETS, base: 'cburnett' },
  finisher: { kind: 'Checkmate finisher', items: FINISHERS, base: 'shatter' }, trail: { kind: 'Move trail', items: TRAILS, base: 'off' },
  sound: { kind: 'Sound pack', items: PACKS, base: 'classic' }, title: { kind: 'Player title', items: TITLES, base: 'newcomer' },
  frame: { kind: 'Card frame', items: FRAMES, base: 'plain' }, backdrop: { kind: 'Home backdrop', items: BACKDROPS, base: 'auto' },
};
export const KINDS = Object.fromEntries(Object.entries(CATALOG).map(([k, c]) => [k, c.kind]));
const FINISHER_ICON = { none: 'close', shatter: 'shards', inferno: 'flame', lightning: 'bolt', frozen: 'snow', blade: 'slash', meteor: 'meteor',
  petrify: 'stone', pixel: 'pixels', deleted: 'glitch', graveyard: 'grave', dethroned: 'crown', stampede: 'path', blackhole: 'hole' };
const urls = {};
// A drawing is turned into an image address the first time it is needed.
export function pieceImg(set, color, type) {
  const name = PIECES[set] ? set : 'cburnett', piece = color + type.toUpperCase();
  const src = (urls[name + piece] ||= URL.createObjectURL(new Blob([PIECES[name][piece]], { type: 'image/svg+xml' })));
  return `<img src="${src}" data-p="${piece}" alt="" draggable="false">`;
}
// A small picture of one unlockable look.
export function swatch(type, key, store) {
  if (type === 'mascot') return `<span class="sw sw-mascot">${mascot('idle', '', key, 'none')}</span>`;
  if (type === 'aura') return `<span class="sw sw-mascot">${mascot('idle', '', store.mascot, key)}</span>`;
  if (type === 'finisher') return `<span class="sw sw-fx f-${key}">${icon(FINISHER_ICON[key])}</span>`;
  if (type === 'trail') return `<span class="sw sw-trail t-${key}"><i></i><i></i><i></i></span>`;
  if (type === 'sound') return `<span class="sw sw-fx s-${key}">${icon('speaker')}</span>`;
  if (type === 'title') return `<span class="sw sw-title">${icon('crown')}</span>`;
  if (type === 'frame') return `<span class="sw sw-frame fr-${key}"><i></i></span>`;
  if (type === 'backdrop') return `<span class="sw sw-place">${scenery(key === 'auto' ? 'classic' : key, key === 'throne' ? '232 0 128 150' : undefined)}${key === 'auto' ? icon('path') : ''}</span>`;
  if (type === 'pieces') return `<span class="sw sw-pieces">${pieceImg(key, 'w', 'n')}</span>`;
  const [, light, dark] = type === 'board' ? BOARDS[key] : BOARDS[store.board] || BOARDS.lavender;
  const tex = type === 'texture' ? `;--t:${TEXTURES[key][1].replaceAll('"', '&quot;')}` : '';
  return `<span class="sw sw-board" style="--l:${light || store.light};--d:${dark || store.dark}${tex}"></span>`;
}
