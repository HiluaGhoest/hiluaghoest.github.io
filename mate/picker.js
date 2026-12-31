// The Custom board's color picker. It only holds a draft; style.js decides when to save it.
const SWATCHES = {
  light: ['#ffffff', '#eeeef2', '#e9e8f8', '#dee3e6', '#d6eef5', '#e3f5ea', '#ebecd0', '#fff0b8', '#f6e7c1', '#f0d9b5', '#ffe3b8', '#fde3d8', '#fdeef3', '#efdbe2'],
  dark: ['#8f88c9', '#6a4cf0', '#35346b', '#788fa8', '#2f7f9e', '#1f7a5c', '#739552', '#b58863', '#7a4a2b', '#d96a4c', '#8c3b3b', '#d880a0', '#8a3a5e', '#55525f'],
};
const SLIDERS = [['h', 'Color', 360], ['s', 'Strength', 100], ['l', 'Brightness', 100]];
let side = 'dark';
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
export const load = store => { set('light', store.light); set('dark', store.dark); };
export const colors = () => ({ ...hex });

// how different two colors look in brightness, 1 (identical) to 21
function contrast(a, b) {
  const lum = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [.2126, .7152, .0722][i], 0);
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + .05) / (y + .05);
}
const warning = () => (contrast(hex.light, hex.dark) < 1.5 ? 'These two are very close, so the squares will be hard to tell apart.'
  : contrast(hex.dark, '#000000') < 2 ? 'Black pieces may be hard to see on such a dark square.' : '');
const track = key => {
  const { h, s, l } = hsl[side];
  const stops = key === 'h' ? [0, 60, 120, 180, 240, 300, 360].map(x => `hsl(${x} 70% 55%)`)
    : key === 's' ? [`hsl(${h} 0% ${l}%)`, `hsl(${h} 100% ${l}%)`] : [`hsl(${h} ${s}% 8%)`, `hsl(${h} ${s}% 50%)`, `hsl(${h} ${s}% 96%)`];
  return `linear-gradient(90deg,${stops})`;
};

export function html() {
  return `<div class="picker">
    <div class="sides" role="group" aria-label="Which squares">${[['light', 'Light squares'], ['dark', 'Dark squares']].map(([k, n]) =>
    `<button data-side="${k}" aria-pressed="${k === side}"><i style="background:${hex[k]}"></i>${n}</button>`).join('')}</div>
    <div class="dabs">${SWATCHES[side].map(c => `<button data-dab="${c}" style="--c:${c}" aria-pressed="${c === hex[side]}" aria-label="${c}"></button>`).join('')}</div>
    ${SLIDERS.map(([k, n, max]) => `<label class="slide"><span>${n}</span><input type="range" data-hsl="${k}" min="0" max="${max}" value="${hsl[side][k]}" style="--track:${track(k)}"></label>`).join('')}
    <p class="small warn">${warning()}</p></div>`;
}
export function click(d) {
  if (d.side) side = d.side;
  else if (d.dab) set(side, d.dab);
  else return false;
  return true;
}
export function input(target, root) {
  const key = target.dataset.hsl;
  if (!key) return false;
  hsl[side][key] = +target.value;                 // keep hue and strength even when they cannot show
  hex[side] = toHex(hsl[side]);
  for (const el of root.querySelectorAll('[data-hsl]')) el.style.setProperty('--track', track(el.dataset.hsl));
  root.querySelector(`.sides [data-side="${side}"] i`).style.background = hex[side];
  for (const el of root.querySelectorAll('[data-dab]')) el.setAttribute('aria-pressed', el.dataset.dab === hex[side]);
  root.querySelector('.warn').textContent = warning();
  return true;
}
