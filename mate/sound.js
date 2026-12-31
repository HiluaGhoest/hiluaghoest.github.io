// Every sound is synthesized here: nothing to download, so it all works offline.
export const CATEGORIES = { move: 'Piece moves', capture: 'Captures', check: 'Check and mate', answer: 'Right and wrong',
  ui: 'Buttons and menus', trophy: 'Trophies', unlock: 'Reward unlocks' };
export const PACKS = { classic: 'Classic', wood: 'Wooden', retro: 'Retro arcade', metal: 'Heavy metal' };
// What a category uses until the player changes it. Buttons stay silent unless switched on.
export const setup = (store, cat) => ({ pack: 'classic', vol: 1, mute: cat === 'ui', ...store.sounds?.[cat] });

let ctx, out, hiss;
function open() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new AudioContext();
  out = ctx.createDynamicsCompressor();          // keeps overlapping sounds from clipping
  out.connect(ctx.destination);
  hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = hiss.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function env(node, gain, when, dur, source = node) {
  const g = ctx.createGain(), t = ctx.currentTime + when;
  g.gain.setValueAtTime(Math.max(gain, .0002), t);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  node.connect(g).connect(out);
  source.start(t); source.stop(t + dur + .02);
}
function tone(vol, f, dur, type = 'triangle', gain = .15, when = 0, slide = 0) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, ctx.currentTime + when);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + when + dur);
  env(o, gain * vol, when, dur);
}
function noise(vol, freq, dur, gain = .2, when = 0, kind = 'bandpass', q = 1, slide = 0) {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  src.buffer = hiss; src.loop = true; f.type = kind; f.Q.value = q;
  f.frequency.setValueAtTime(freq, ctx.currentTime + when);
  if (slide) f.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + when + dur);
  src.connect(f);
  env(f, gain * vol, when, dur, src);
}

const seq = (notes, fn) => notes.forEach((n, i) => fn(n, i));
const wood = (v, f, g, when = 0) => { noise(v, f * 3, .035, g * 1.6, when, 'bandpass', 4); tone(v, f, .08, 'sine', g, when, f * .7); };
const clang = (v, f, g, dur, when = 0) => { seq([1, 1.48, 2.21, 3.6], m => tone(v, f * m, dur / Math.sqrt(m), 'square', g / (2 + m), when)); noise(v, 4200, .05, g, when, 'highpass'); };
const blip = (v, f, dur, when = 0, g = .07, slide = 0) => tone(v, f, dur, 'square', g, when, slide);

// pack -> event -> how to play it
const BANK = {
  classic: {
    move: v => tone(v, 180, .09, 'triangle', .22), capture: v => tone(v, 120, .14, 'square', .1),
    check: v => seq([494, 392], (f, i) => tone(v, f, .14, 'triangle', .18, i * .08)),
    mate: v => seq([392, 523, 784], (f, i) => tone(v, f, .35, 'triangle', .17, i * .09)),
    good: v => seq([660, 880], (f, i) => tone(v, f, .18, 'sine', .18, i * .09)),
    win: v => seq([523, 659, 784, 1046], (f, i) => tone(v, f, .3, 'triangle', .16, i * .1)),
    bad: v => tone(v, 160, .22, 'sawtooth', .07),
    ui: v => tone(v, 520, .04, 'sine', .09),
    trophy: v => seq([784, 988, 1175, 1568], (f, i) => tone(v, f, .28, 'sine', .14, i * .08)),
    unlock: v => seq([523, 784, 1046], (f, i) => tone(v, f, .4, 'triangle', .13, i * .12)),
  },
  wood: {
    move: v => wood(v, 210, .28), capture: v => { wood(v, 150, .34); wood(v, 260, .2, .055); },
    check: v => { wood(v, 330, .3); wood(v, 330, .3, .11); },
    mate: v => { wood(v, 330, .3); wood(v, 260, .32, .12); wood(v, 130, .45, .26); },
    good: v => { wood(v, 440, .24); wood(v, 660, .24, .09); },
    win: v => seq([330, 440, 550, 660], (f, i) => { wood(v, f, .22, i * .1); tone(v, f * 2, .25, 'sine', .07, i * .1); }),
    bad: v => { wood(v, 110, .34); noise(v, 300, .14, .14, 0, 'lowpass'); },
    ui: v => wood(v, 520, .1),
    trophy: v => seq([523, 659, 784, 1046], (f, i) => { wood(v, f, .18, i * .09); tone(v, f, .3, 'sine', .1, i * .09); }),
    unlock: v => seq([262, 392, 523], (f, i) => wood(v, f, .3, i * .13)),
  },
  retro: {
    move: v => blip(v, 330, .05), capture: v => blip(v, 420, .14, 0, .08, 90),
    check: v => { blip(v, 880, .07); blip(v, 660, .07, .09); },
    mate: v => seq([880, 660, 440, 220], (f, i) => blip(v, f, .11, i * .1)),
    good: v => { blip(v, 988, .07); blip(v, 1319, .14, .07); },
    win: v => seq([523, 659, 784, 1046, 784, 1046], (f, i) => blip(v, f, .09, i * .08)),
    bad: v => { blip(v, 200, .12, 0, .08, 120); blip(v, 140, .18, .12, .08, 70); },
    ui: v => blip(v, 990, .025, 0, .035),
    trophy: v => seq([659, 784, 1319, 1047, 1175, 1568], (f, i) => blip(v, f, .09, i * .075)),
    unlock: v => seq([262, 330, 392, 523, 659, 784], (f, i) => blip(v, f, .07, i * .055)),
  },
  metal: {
    move: v => { clang(v, 190, .12, .12); tone(v, 75, .12, 'sine', .3); },
    capture: v => { clang(v, 140, .2, .3); tone(v, 55, .25, 'sine', .4); },
    check: v => { clang(v, 520, .14, .25); clang(v, 520, .14, .25, .13); },
    mate: v => { clang(v, 160, .24, .9); tone(v, 45, .8, 'sine', .45); },
    good: v => clang(v, 620, .12, .35),
    win: v => { seq([220, 277, 330], (f, i) => clang(v, f, .14, .5, i * .14)); tone(v, 55, .7, 'sine', .35, .28); },
    bad: v => { tone(v, 90, .35, 'sawtooth', .14, 0, 45); noise(v, 200, .2, .2, 0, 'lowpass'); },
    ui: v => clang(v, 1100, .04, .05),
    trophy: v => seq([330, 415, 494, 659], (f, i) => clang(v, f, .12, .6, i * .11)),
    unlock: v => { noise(v, 300, .5, .18, 0, 'bandpass', 2, 3000); clang(v, 440, .18, .8, .45); },
  },
};
// Which category each event belongs to.
const CAT = { move: 'move', capture: 'capture', check: 'check', mate: 'check', good: 'answer', win: 'answer', bad: 'answer', ui: 'ui', trophy: 'trophy', unlock: 'unlock' };

// The finishers have their own voices; they follow the "check and mate" volume.
const FINISH = {
  shatter: v => { noise(v, 3500, .5, .35, .28, 'highpass'); seq([2100, 2700, 3300, 1800, 2400], (f, i) => tone(v, f, .18, 'sine', .07, .29 + i * .045)); tone(v, 90, .3, 'sine', .3, .28); },
  inferno: v => { noise(v, 300, 1.4, .34, 0, 'bandpass', .7, 1800); noise(v, 120, 1.5, .3, .1, 'lowpass'); seq([.2, .45, .62, .8, 1.05], t => noise(v, 2500, .04, .22, t, 'highpass')); },
  lightning: v => { noise(v, 5000, .12, .5, .25, 'highpass'); tone(v, 1400, .14, 'sawtooth', .12, .25, 80); noise(v, 600, 1.3, .45, .3, 'lowpass', 1, 60); tone(v, 55, 1.1, 'sine', .4, .32, 30); },
};

const last = {};
function play(store, cat, run, pack) {
  const c = setup(store, cat);
  if (!store.sound || c.mute && !pack) return;
  const now = performance.now();
  if (!pack && now - (last[cat] || 0) < 70) return;   // no machine-gun repeats
  last[cat] = now;
  try { open(); run(BANK[pack || c.pack] || BANK.classic, store.volume * 1.4 * c.vol); } catch {}
}
export const sound = (store, event) => play(store, CAT[event], (bank, v) => bank[event](v));
// For previews: hear a pack on a category without choosing it.
export const sample = (store, cat, pack) => play(store, cat, (bank, v) => bank[{ check: 'mate', answer: 'win' }[cat] || cat](v), pack);
export const finisherSound = (store, kind, preview) => play(store, 'check', (b, v) => FINISH[kind]?.(v), preview ? 'classic' : null);
