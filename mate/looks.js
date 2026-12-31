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
  lavender: ['Lavender', '#e9e8f8', '#8f88c9'], green: ['Green', '#ebecd0', '#739552'],
  brown: ['Brown', '#f0d9b5', '#b58863'], blue: ['Blue', '#dee3e6', '#788fa8'],
  grey: ['Grey', '#dcdcdc', '#8b8b8b'], midnight: ['Midnight', '#9aa7c7', '#3d4a73'], coral: ['Coral', '#fde3d8', '#d9806a'],
  mint: ['Mint', '#e3f5ea', '#5fae8a'], gilded: ['Gilded', '#fbeec1', '#b98a1e'], blaze: ['Flaming', '#ffd9a0', '#93342a'], custom: ['Custom'],
};
// Textures are generated here and layered over whichever colors are chosen.
const noise = (freq, octaves, tint, strength, cut) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 ${tint} 0 0 0 0 ${tint} 0 0 0 0 ${tint} ${strength} 0 0 0 ${cut}"/></filter><rect width="320" height="320" filter="url(#f)"/></svg>`)}")`;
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
  if (type === 'backdrop') return `<span class="sw sw-place">${scenery(key === 'auto' ? 'classic' : key)}${key === 'auto' ? icon('path') : ''}</span>`;
  if (type === 'pieces') return `<span class="sw sw-pieces">${pieceImg(key, 'w', 'n')}</span>`;
  const [, light, dark] = type === 'board' ? BOARDS[key] : BOARDS[store.board] || BOARDS.lavender;
  const tex = type === 'texture' ? `;--t:${TEXTURES[key][1].replaceAll('"', '&quot;')}` : '';
  return `<span class="sw sw-board" style="--l:${light || store.light};--d:${dark || store.dark}${tex}"></span>`;
}
