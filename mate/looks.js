// The boards, textures and piece sets a player can choose.
import { SWAPS } from './swap.js';
import { tr } from './i18n.js';
import PIECES from './pieces.js';
import * as Shards from './shards.js';
import { finishSVG, statueLayers, cardArt } from './collections.js';
import { mascot, scenery, AURAS, PLACES, SKINS, icon } from './art.js';
import { TRAILS, FINISHERS } from './effects.js';
export { FINISHERS };
import { PACKS } from './sound.js';

export const PIECE_SETS = { cburnett: tr('Classic'), staunty: 'Staunty', merida: 'Merida', chessnut: 'Chessnut', maestro: 'Maestro',
  california: 'California', fantasy: 'Fantasy', celtic: 'Celtic', spatial: 'Spatial', rhosgfx: 'RhosGFX', papercut: 'Papercut', pixel: 'Pixel',
  totoy: 'Totoy', 'kiwen-suwi': 'Kiwen-Suwi', cardinal: 'Cardinal', gioco: 'Gioco', horsey: 'Horsey', shapes: 'Shapes' };
// A finish is a shiny repaint laid over whichever piece set is in use: [outline, highlight, midtone, shade] for each side.
const METAL = {
  gold: { w: ['#4a2c00', '#ffe58a', '#e3a41c', 'rgba(120,70,0,.25)'], b: ['#10151f', '#dfe8f5', '#77859c', 'rgba(10,20,40,.25)'] },
  crystal: { w: ['#0d3b66', '#ffffff', '#a8ecff', 'rgba(30,110,200,.2)'], b: ['#04122b', '#8fc8ff', '#2f6fd0', 'rgba(0,10,60,.25)'] },
  neon: { w: ['#00e5ff', '#ffffff', '#e6fdff', 'rgba(0,200,255,.15)'], b: ['#ff4fd8', '#3a1650', '#1c0b2e', 'rgba(255,60,200,.15)'] },
  ember: { w: ['#7a1d1d', '#fff3d6', '#ffd9a0', 'rgba(200,60,20,.2)'], b: ['#ff7a2f', '#3a2a3a', '#14101c', 'rgba(255,90,20,.15)'] },
};
export const FINISHES = { none: tr('No finish'), gold: tr('Gold and Silver'), crystal: tr('Crystal'), neon: tr('Neon'), ember: tr('Obsidian and Ember'), ...Shards.named(c => c.name) };
export const GLOWS = { none: tr('No glow'), custom: tr('Your own glow') };
function finished(source, [dark, light, mid, shade]) {
  let piece = source.slice(source.indexOf('<svg'));
  let open = piece.slice(0, piece.indexOf('>') + 1);
  const rest = piece.slice(open.length), size = k => open.match(new RegExp(`\\s${k}="([\\d.]+)`))?.[1];
  const box = open.includes('viewBox=') ? '' : ` viewBox="0 0 ${size('width')} ${size('height')}"`;
  open = open.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', `<svg width="100" height="100"${box}`);
  const part = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  const map = ['R', 'G', 'B'].map((n, i) => `<feFunc${n} type="table" tableValues="${part(dark, i)} ${part(mid, i)} ${part(light, i)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100" height="100" viewBox="0 0 100 100"><defs>
    <g id="pc">${open}${rest}</g>
    <filter id="fm" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${map}</feComponentTransfer></filter>
    <mask id="mk" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><use href="#pc"/></mask>
    <linearGradient id="sh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="white" stop-opacity=".55"/><stop offset=".25" stop-color="white" stop-opacity="0"/><stop offset=".5" stop-color="${shade}"/><stop offset=".72" stop-color="white" stop-opacity=".4"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
    </defs><g filter="url(#fm)"><use href="#pc"/></g><rect width="100" height="100" fill="url(#sh)" mask="url(#mk)"/></svg>`;
}
export const BOARDS = {
  custom: [tr('Custom')],
  lavender: [tr('Lavender'), '#e9e8f8', '#8f88c9'], contrast: [tr('High contrast'), '#ffffff', '#4d79b8'], green: [tr('Green'), '#ebecd0', '#739552'],
  brown: [tr('Brown'), '#f0d9b5', '#b58863'], blue: [tr('Blue'), '#dee3e6', '#788fa8'],
  grey: [tr('Grey'), '#dcdcdc', '#8b8b8b'], midnight: [tr('Midnight'), '#9aa7c7', '#3d4a73'], coral: [tr('Coral'), '#fde3d8', '#d9806a'],
  mint: [tr('Mint'), '#e3f5ea', '#5fae8a'], gilded: [tr('Gilded'), '#fbeec1', '#b98a1e'], blaze: [tr('Flaming'), '#ffd9a0', '#93342a'],
  royal: [tr('Royal'), '#f3e9c6', '#5a3fd6'],
  walnut: [tr('Walnut'), '#e6cfa8', '#7a4a2b'],
  rosewood: [tr('Rosewood'), '#f0d5c4', '#8c3b3b'],
  ebony: [tr('Ebony'), '#efe9dc', '#55525f'],
  ocean: [tr('Ocean'), '#d6eef5', '#2f7f9e'],
  forest: [tr('Forest'), '#dfe8cf', '#40693f'],
  emerald: [tr('Emerald'), '#e2f3ea', '#1f7a5c'],
  sakura: [tr('Sakura'), '#fdeef3', '#d880a0'],
  sunset: [tr('Sunset'), '#ffe3b8', '#d96a4c'],
  desert: [tr('Desert'), '#f6e7c1', '#c19453'],
  wine: [tr('Wine'), '#efdbe2', '#8a3a5e'],
  arctic: [tr('Arctic'), '#f4f9ff', '#8fb4d9'],
  obsidian: [tr('Obsidian'), '#b3b0ca', '#57527d'],
  candy: [tr('Candy'), '#fff0b8', '#8f79ff'],
};
// Textures are generated here and layered over whichever colors are chosen.
const noise = (freq, octaves, tint, strength, cut) => `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 ${tint} 0 0 0 0 ${tint} 0 0 0 0 ${tint} ${strength} 0 0 0 ${cut}"/></filter><rect width="320" height="320" filter="url(#f)"/></svg>`)}")`;
// Patterns are drawn on a tile four squares wide (80 units a square), like the grain textures.
const svg = body => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">${body}</svg>`)}")`;
const tiled = (w, h, shape, scale = 1) => svg(`<pattern id="p" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="scale(${scale})">${shape}</pattern><rect width="320" height="320" fill="url(#p)"/>`);
const stars = svg(`<g fill="white" fill-opacity=".8">${Array.from({ length: 90 }, (_, i) => `<circle cx="${(i * 137.5 + 11) % 320}" cy="${(i * 89.3 + i * i * 7.1) % 320}" r="${1 + (i % 4) * .6}"/>`).join('')}</g>`);
export const TEXTURES = {
  none: [tr('Flat'), 'linear-gradient(transparent,transparent)'],
  wood: [tr('Wood'), noise('0.008 0.2', 3, 0, .9, -.3)],
  marble: [tr('Marble'), noise('0.018', 5, 1, 2.6, -1.2)],
  stone: [tr('Stone'), noise('0.35', 3, 0, 1.3, -.5)],
  paper: [tr('Paper'), noise('0.9', 2, 1, 1.1, -.35)],
  fabric: [tr('Fabric'), 'repeating-linear-gradient(45deg,rgba(0,0,0,.1) 0 2px,transparent 2px 5px),repeating-linear-gradient(-45deg,rgba(255,255,255,.14) 0 2px,transparent 2px 5px)'],
  stripes: [tr('Stripes'), 'repeating-linear-gradient(90deg,rgba(0,0,0,.12) 0 3px,transparent 3px 8px)'],
  checks: [tr('Checks'), 'repeating-linear-gradient(0deg,rgba(0,0,0,.1) 0 6px,transparent 6px 12px),repeating-linear-gradient(90deg,rgba(255,255,255,.16) 0 6px,transparent 6px 12px)'],
  ripples: [tr('Ripples'), 'repeating-radial-gradient(circle at 30% 30%,rgba(255,255,255,.18) 0 3px,transparent 3px 11px)'],
  felt: [tr('Felt'), noise('1.4', 3, 0, .8, -.3)],
  leather: [tr('Leather'), noise('0.09', 4, 0, 1, -.42)],
  metal: [tr('Brushed metal'), noise('0.004 0.7', 2, 1, 1.6, -.55)],
  granite: [tr('Granite'), noise('0.55', 2, 1, 4, -2.1)],
  slate: [tr('Slate'), noise('0.02 0.09', 5, 0, .9, -.33)],
  carbon: [tr('Carbon'), tiled(16, 16, '<path d="M0 0h8v8H0zM8 8h8v8H8z" fill-opacity=".2"/><path d="M8 0h8v8H8zM0 8h8v8H0z" fill="white" fill-opacity=".1"/>')],
  dots: [tr('Dots'), tiled(20, 20, '<circle cx="10" cy="10" r="4" fill="#242149" fill-opacity=".28"/>')],
  diamonds: [tr('Diamonds'), tiled(40, 40, '<path d="M20 2L38 20 20 38 2 20z" fill="white" fill-opacity=".2"/><path d="M0 0h12L0 12zM40 40H28l12-12z" fill-opacity=".12"/>')],
  hexagons: [tr('Hexagons'), tiled(28, 48, '<path d="M14 0l14 8v16l-14 8L0 24V8zM14 32v16" fill="none" stroke="black" stroke-opacity=".24" stroke-width="1.5"/>', 1.5)],
  bricks: [tr('Bricks'), tiled(40, 40, '<path d="M0 1H40M0 21H40M10 1V21M30 21V40" stroke="black" stroke-opacity=".24" stroke-width="2"/>')],
  starry: [tr('Starry'), stars],
};

// A noise texture is a live SVG filter, which a phone may work out again whenever a square is redrawn.
// This draws it once into a picture and puts that in its place.
const baking = new Set();
export function bakeTexture(key, ready) {
  const live = TEXTURES[key]?.[1];
  if (!live?.includes('feTurbulence') || baking.has(key)) return;
  baking.add(key);
  const image = new Image();
  image.onload = () => {
    const side = Math.round(Math.min(1200, Math.max(320, Math.min(innerWidth, 520) * Math.min(3, devicePixelRatio || 1) / 2)));
    const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side });
    canvas.getContext('2d').drawImage(image, 0, 0, side, side);
    canvas.toBlob(blob => { if (!blob) return; TEXTURES[key][1] = `url("${URL.createObjectURL(blob)}")`; ready(); });
  };
  image.src = live.slice(5, -2);
}

export const ARROWS = { orange: [tr('Orange'), '#f08a14'], green: [tr('Green'), '#1f9d57'], red: [tr('Red'), '#d84232'], blue: [tr('Blue'), '#1d7fe0'],
  violet: [tr('Violet'), '#6a4cf0'], pink: [tr('Pink'), '#e0368f'], yellow: [tr('Yellow'), '#e8b400'], teal: [tr('Teal'), '#0f9d9a'] };
export const TITLES = { newcomer: tr('Newcomer'), challenger: tr('Challenger'), strategist: tr('Strategist'), relentless: tr('Relentless'),
  unstoppable: tr('Unstoppable'), grandmaster: tr('Grandmaster'), eternal: tr('Eternal Flame') };
export const FRAMES = { plain: tr('Plain'), bronze: tr('Bronze'), silver: tr('Silver'), gold: tr('Gold'), royal: tr('Royal'), foil: tr('Gold foil'), holo: tr('Holographic'), galaxy: tr('Galaxy'), velvet: tr('Royal velvet') };
export const STATUES = { none: tr('No statue'), ...Shards.named(c => c.name) };
export const CARDBGS = { none: tr('No background'), ...Shards.named(c => c.name) };
const art = key => key.slice(Shards.PREFIX.length);
export const statueImg = key => {
  if (!STATUES[key] || key === 'none') return '';
  const theme = art(key), parts = statueLayers(theme), img = (name, cls = name) => (parts[name] ? `<img class="${cls}" src="${parts[name]}" alt="" draggable="false">` : '');
  return `<span class="statue st-${theme}" aria-hidden="true">${img('back')}${img('spin')}${img('queen')}${img('front')}${img('air', 'air')}${img('air', 'air late')}</span>`;
};
export const cardStyle = key => (CARDBGS[key] && key !== 'none' ? ` style="--art:url('${cardArt(art(key)).replaceAll("'", '%27')}');--c:${Shards.COLLECTIONS.find(c => c.id === art(key)).color}"` : '');
export const BACKDROPS = { auto: tr('Follow my stage'), ...PLACES };
// Every kind of cosmetic, its choices, and what "nothing special" is.
export const CATALOG = {
  mascot: { kind: tr('Coach'), items: SKINS, base: 'classic' }, aura: { kind: tr('Coach effect'), items: AURAS, base: 'none' },
  board: { kind: tr('Board'), items: Object.fromEntries(Object.entries(BOARDS).map(([k, b]) => [k, b[0]])), base: 'lavender' },
  texture: { kind: tr('Board texture'), base: 'none' }, pieces: { kind: tr('Piece set'), items: PIECE_SETS, base: 'cburnett' },
  finish: { kind: tr('Piece finish'), items: FINISHES, base: 'none' }, glow: { kind: tr('Board glow'), items: GLOWS, base: 'none' },
  finisher: { kind: tr('Checkmate finisher'), items: FINISHERS, base: 'shatter' }, swap: { kind: tr('Board swap'), items: SWAPS, base: 'none' }, trail: { kind: tr('Move trail'), items: TRAILS, base: 'off' },
  sound: { kind: tr('Sound pack'), items: PACKS, base: 'classic' }, title: { kind: tr('Player title'), items: TITLES, base: 'newcomer' },
  frame: { kind: tr('Card frame'), items: FRAMES, base: 'plain' }, cardbg: { kind: tr('Card background'), items: CARDBGS, base: 'none' },
  statue: { kind: tr('Arena statue'), items: STATUES, base: 'none' }, backdrop: { kind: tr('Home backdrop'), items: BACKDROPS, base: 'auto' },
};
export const KINDS = Object.fromEntries(Object.entries(CATALOG).map(([k, c]) => [k, c.kind]));
const FINISHER_ICON = { none: 'close', shatter: 'shards', inferno: 'flame', lightning: 'bolt', frozen: 'snow', blade: 'slash', meteor: 'meteor',
  petrify: 'stone', pixel: 'pixels', deleted: 'glitch', graveyard: 'grave', dethroned: 'crown', stampede: 'path', blackhole: 'hole' };
const SWAP_ICON = { none: 'close', sweep: 'slash', vortex: 'hole', beam: 'bolt', regroup: 'path', colossus: 'crown', puppet: 'stone' };
const urls = {};
// Piece drawings are full of gradients, and finishes add live filters, which a phone reworks when it repaints them.
// So each piece is drawn once into an ordinary picture, which then takes the drawing's place.
function bake(key, filtered) {
  const art = new Image();
  art.src = filtered;
  art.decode().then(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
    canvas.getContext('2d').drawImage(art, 0, 0, 256, 256);
    canvas.toBlob(picture => {
      if (!picture) return;
      urls[key] = URL.createObjectURL(picture);
      for (const img of document.querySelectorAll(`img[src="${filtered}"]`)) img.src = urls[key];
    });
  }).catch(() => {});                       // the drawing stays in use
}
// A drawing is turned into an image address the first time it is needed.
export function pieceImg(set, color, type, finish) {
  const name = PIECES[set] ? set : 'cburnett', piece = color + type.toUpperCase();
  const metal = METAL[finish]?.[color];
  const theme = finish?.startsWith(Shards.PREFIX) ? finish.slice(Shards.PREFIX.length) : null;
  const key = name + piece + (metal || theme ? finish : '');
  if (!urls[key]) {
    urls[key] = URL.createObjectURL(new Blob([theme ? finishSVG(theme, PIECES[name][piece], piece) : metal ? finished(PIECES[name][piece], metal) : PIECES[name][piece]], { type: 'image/svg+xml' }));
    bake(key, urls[key]);
  }
  const src = urls[key];
  return `<img src="${src}" data-p="${piece}" alt="" draggable="false">`;
}
// A small picture of one unlockable look.
export function swatch(type, key, store) {
  if (type === 'mascot') return `<span class="sw sw-mascot">${mascot('idle', '', key, 'none')}</span>`;
  if (type === 'aura') return `<span class="sw sw-mascot">${mascot('idle', '', store.mascot, key)}</span>`;
  if (type === 'finisher') return `<span class="sw sw-fx f-${key}">${icon(FINISHER_ICON[key])}</span>`;
  if (type === 'swap') return `<span class="sw sw-fx">${icon(SWAP_ICON[key])}</span>`;
  const set = Shards.rewardOf(type, key)?.set;
  if (set && (type === 'trail' || type === 'sound')) return `<span class="sw sw-fx" style="color:${set.color}">${type === 'sound' ? icon('speaker') : Shards.gem(set.color)}</span>`;
  if (type === 'trail') return `<span class="sw sw-trail t-${key}"><i></i><i></i><i></i></span>`;
  if (type === 'sound') return `<span class="sw sw-fx s-${key}">${icon('speaker')}</span>`;
  if (type === 'title') return `<span class="sw sw-title">${icon('crown')}</span>`;
  if (type === 'frame') return `<span class="sw sw-frame fr-${key}"><i></i></span>`;
  if (type === 'backdrop') return `<span class="sw sw-place">${scenery(key === 'auto' ? 'classic' : key, '50 10 260 260')}${key === 'auto' ? icon('path') : ''}</span>`;
  if (type === 'statue') return `<span class="sw sw-statue">${statueImg(key) || icon('close')}</span>`;
  if (type === 'cardbg') return key === 'none' ? `<span class="sw sw-fx">${icon('close')}</span>` : `<span class="sw sw-cardbg"${cardStyle(key)}></span>`;
  if (type === 'finish') return `<span class="sw sw-pieces">${pieceImg(store.pieces, 'w', 'n', key)}</span>`;
  if (type === 'glow') return `<span class="sw sw-glow ${key}" style="--g1:${store.glowColors[0]};--g2:${store.glowColors[1]};--g3:${store.glowColors[2]}"><i></i></span>`;
  if (type === 'pieces') return `<span class="sw sw-pieces">${pieceImg(key, 'w', 'n')}</span>`;
  const [, light, dark] = type === 'board' ? BOARDS[key] : BOARDS[store.board] || BOARDS.lavender;
  const tex = type === 'texture' ? `;--t:${TEXTURES[key][1].replaceAll('"', '&quot;')}` : '';
  return `<span class="sw sw-board" style="--l:${light || store.light};--d:${dark || store.dark}${tex}"></span>`;
}
