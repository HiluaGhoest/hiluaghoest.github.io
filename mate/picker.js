// Color pickers for the Custom board and the board glow. They only hold a draft; style.js decides when to save it.
import { tr } from './i18n.js';
const SWATCHES = {
  light: ['#ffffff', '#eeeef2', '#e9e8f8', '#dee3e6', '#d6eef5', '#e3f5ea', '#ebecd0', '#fff0b8', '#f6e7c1', '#f0d9b5', '#ffe3b8', '#fde3d8', '#fdeef3', '#efdbe2'],
  dark: ['#8f88c9', '#6a4cf0', '#35346b', '#788fa8', '#2f7f9e', '#1f7a5c', '#739552', '#b58863', '#7a4a2b', '#d96a4c', '#8c3b3b', '#d880a0', '#8a3a5e', '#55525f'],
};
SWATCHES.glow = ['#ffffff', '#ff3b1f', '#ff8a1f', '#ffc21f', '#b6ff3a', '#35e08a', '#59d9ff', '#2f7bff', '#6a4cf0', '#b04cff', '#ff4fd8', '#ff6f8d', '#c98700', '#141033'];
const PRESETS = { Aurora: ['#35e08a', '#59d9ff', '#b04cff'], Inferno: ['#ff3b1f', '#ff8a1f', '#ffc21f'], Ocean: ['#2f7bff', '#59d9ff', '#ffffff'],
  Royal: ['#6a4cf0', '#ffc21f', '#b04cff'], Candy: ['#ff4fd8', '#ffc21f', '#59d9ff'] };
const MOVES = { flow: tr('Flow'), pulse: tr('Pulse'), still: tr('Still') };
const NAMES = { light: tr('Light squares'), dark: tr('Dark squares'), g0: tr('Color 1'), g1: tr('Color 2'), g2: tr('Color 3') };
const SLIDERS = [['h', tr('Color'), 360], ['s', tr('Strength'), 100], ['l', tr('Brightness'), 100]];
let side = 'dark', stop = 'g0';
const current = which => (which === 'glow' ? stop : side);
const hsl = {}, hex = {};

function toHsl(color) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: Math.round(h * 60), s: Math.round(d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0), l: Math.round(l * 100) };
}
function toHex({ h, s, l }) {
  const a = s / 100 * Math.min(l / 100, 1 - l / 100);
  const channel = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}
function set(which, color) { hex[which] = color.toLowerCase(); hsl[which] = toHsl(color); }
export const load = store => { set('light', store.light); set('dark', store.dark); store.glowColors.forEach((c, i) => set('g' + i, c)); };
export const glow = () => [hex.g0, hex.g1, hex.g2];
export const colors = () => ({ light: hex.light, dark: hex.dark });

// how different two colors look in brightness, 1 (identical) to 21
function contrast(a, b) {
  const lum = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + .05) / (y + .05);
}
const warning = () => (contrast(hex.light, hex.dark) < 1.5 ? tr('These two are very close, so the squares will be hard to tell apart.')
  : contrast(hex.dark, '#000000') < 2 ? tr('Black pieces may be hard to see on such a dark square.') : '');
const track = (key, which) => {
  const { h, s, l } = hsl[which];
  const stops = key === 'h' ? [0, 60, 120, 180, 240, 300, 360].map(x => `hsl(${x} 70% 55%)`)
    : key === 's' ? [`hsl(${h} 0% ${l}%)`, `hsl(${h} 100% ${l}%)`] : [`hsl(${h} ${s}% 8%)`, `hsl(${h} ${s}% 50%)`, `hsl(${h} ${s}% 96%)`];
  return `linear-gradient(90deg,${stops})`;
};

function editor(ed, sides) {
  const now = current(ed);
  return `<div class="sides" role="group" aria-label="${tr('Which color')}">${sides.map(k =>
    `<button data-side="${k}" data-ed="${ed}" aria-pressed="${k === now}"><i style="background:${hex[k]}"></i>${NAMES[k]}</button>`).join('')}</div>
    <div class="dabs">${SWATCHES[ed === 'glow' ? 'glow' : now].map(c => `<button data-dab="${c}" data-ed="${ed}" style="--c:${c}" aria-pressed="${c === hex[now]}" aria-label="${c}"></button>`).join('')}</div>
    ${SLIDERS.map(([k, n, max]) => `<label class="slide"><span>${n}</span><input type="range" data-hsl="${k}" data-ed="${ed}" min="0" max="${max}" value="${hsl[now][k]}" style="--track:${track(k, now)}"></label>`).join('')}`;
}
export const html = () => `<div class="picker" data-picker="board">${editor('board', ['light', 'dark'])}<p class="small warn">${warning()}</p></div>`;
export const glowHtml = move => `<div class="picker" data-picker="glow">
  <div class="presets">${Object.entries(PRESETS).map(([n, c]) => `<button data-preset="${n}" style="--c:linear-gradient(90deg,${c})">${n}</button>`).join('')}</div>
  ${editor('glow', ['g0', 'g1', 'g2'])}
  <div class="seg moves" role="group" aria-label="${tr('Glow movement')}">${Object.entries(MOVES).map(([k, n]) => `<button data-move="${k}" aria-pressed="${k === move}">${n}</button>`).join('')}</div></div>`;
export function click(d) {
  if (d.side) { if (d.ed === 'glow') stop = d.side; else side = d.side; }
  else if (d.dab) set(current(d.ed), d.dab);
  else if (d.preset) PRESETS[d.preset].forEach((c, i) => set('g' + i, c));
  else return false;
  return true;
}
// Returns which picker the slider belongs to ('board' or 'glow'), or nothing.
export function input(target, root) {
  const { hsl: key, ed } = target.dataset;
  if (!key) return;
  const now = current(ed), box = root.querySelector(`[data-picker="${ed}"]`);
  hsl[now][key] = +target.value;                 // keep hue and strength even when they cannot show
  hex[now] = toHex(hsl[now]);
  for (const el of box.querySelectorAll('[data-hsl]')) el.style.setProperty('--track', track(el.dataset.hsl, now));
  box.querySelector(`[data-side="${now}"] i`).style.background = hex[now];
  for (const el of box.querySelectorAll('[data-dab]')) el.setAttribute('aria-pressed', el.dataset.dab === hex[now]);
  if (ed === 'board') box.querySelector('.warn').textContent = warning();
  return ed;
}
