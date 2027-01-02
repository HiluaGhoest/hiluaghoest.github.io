// Every sound is synthesized here: nothing to download, so it all works offline.
import { tr } from './i18n.js';
import { named } from './shards.js';
export const CATEGORIES = { move: tr('Piece moves'), capture: tr('Captures'), check: tr('Check and mate'), answer: tr('Right and wrong'),
  ui: tr('Buttons and menus'), trophy: tr('Trophies'), unlock: tr('Reward unlocks') };
export const PACKS = { classic: tr('Classic'), wood: tr('Wooden'), retro: tr('Retro arcade'), metal: tr('Heavy metal'), marble: tr('Marble'), glass: tr('Glass'),
  water: tr('Water'), space: tr('Space'), drums: tr('War drums'), crypt: tr('Crypt'), kalimba: tr('Kalimba'), whisper: tr('Whisper'), ...named(c => c.name) };
// What a category uses until the player changes it. Buttons stay silent unless switched on.
export const setup = (store, cat) => ({ pack: 'classic', vol: 1, mute: cat === 'ui', ...store.sounds?.[cat] });

let ctx, out, hiss, into;                        // `into` lets a show be cut off on its own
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
  node.connect(g).connect(into || out);
  source.start(t); source.stop(t + dur + .02);
}
let lift = 1;                                   // right answers climb in pitch as a clean run grows
let pitch = 1;
export const combo = streak => (lift = 2 ** (Math.min(streak || 0, 12) / 24));
function tone(vol, f, dur, type = 'triangle', gain = .15, when = 0, slide = 0) {
  f *= pitch; slide *= pitch;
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
    bad: v => seq([294, 247], (f, i) => tone(v, f, .28, 'sine', .14, i * .11)),
    ui: v => tone(v, 520, .04, 'sine', .09),
    trophy: v => seq([784, 988, 1175, 1568], (f, i) => tone(v, f, .28, 'sine', .14, i * .08)),
    unlock: v => seq([523, 784, 1046], (f, i) => tone(v, f, .4, 'triangle', .13, i * .12)),
    xp: v => seq([1319, 1760, 2349], (f, i) => tone(v, f, .14, 'sine', .11, i * .055)),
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
    xp: v => seq([660, 880, 1175], (f, i) => wood(v, f, .18, i * .06)),
  },
  retro: {
    move: v => blip(v, 330, .05), capture: v => blip(v, 420, .14, 0, .08, 90),
    check: v => { blip(v, 880, .07); blip(v, 660, .07, .09); },
    mate: v => seq([880, 660, 440, 220], (f, i) => blip(v, f, .11, i * .1)),
    good: v => { blip(v, 988, .07); blip(v, 1319, .14, .07); },
    win: v => seq([523, 659, 784, 1046, 784, 1046], (f, i) => blip(v, f, .09, i * .08)),
    bad: v => seq([262, 220], (f, i) => tone(v, f, .2, 'triangle', .13, i * .1)),
    ui: v => blip(v, 990, .025, 0, .035),
    trophy: v => seq([659, 784, 1319, 1047, 1175, 1568], (f, i) => blip(v, f, .09, i * .075)),
    unlock: v => seq([262, 330, 392, 523, 659, 784], (f, i) => blip(v, f, .07, i * .055)),
    xp: v => { blip(v, 1319, .05); blip(v, 2093, .11, .055); },
  },
  metal: {
    move: v => { clang(v, 190, .12, .12); tone(v, 75, .12, 'sine', .3); },
    capture: v => { clang(v, 140, .2, .3); tone(v, 55, .25, 'sine', .4); },
    check: v => { clang(v, 520, .14, .25); clang(v, 520, .14, .25, .13); },
    mate: v => { clang(v, 160, .24, .9); tone(v, 45, .8, 'sine', .45); },
    good: v => clang(v, 620, .12, .35),
    win: v => { seq([220, 277, 330], (f, i) => clang(v, f, .14, .5, i * .14)); tone(v, 55, .7, 'sine', .35, .28); },
    bad: v => { tone(v, 147, .35, 'sine', .2); tone(v, 110, .4, 'sine', .18, .12); },
    ui: v => clang(v, 1100, .04, .05),
    trophy: v => seq([330, 415, 494, 659], (f, i) => clang(v, f, .12, .6, i * .11)),
    unlock: v => { noise(v, 300, .5, .18, 0, 'bandpass', 2, 3000); clang(v, 440, .18, .8, .45); },
    xp: v => seq([1175, 1568], (f, i) => clang(v, f, .07, .2, i * .07)),
  },
};
// The other packs share one set of patterns and differ in the instrument.
// voice(volume, pitch, weight, delay) plays one note; `notes` are the pack's home pitches.
const marble = (v, f, k, at) => { noise(v, f * 6, .02, .3 * k, at, 'highpass'); tone(v, f * 2.6, .06 * k, 'sine', .16 * k, at); tone(v, f, .05, 'triangle', .12 * k, at); };
const glass = (v, f, k, at) => seq([1, 2.76, 5.4], (m, i) => tone(v, f * m, (.5 - i * .14) * k, 'sine', (.11 - i * .03) * k, at));
const water = (v, f, k, at) => { tone(v, f, .11 * k, 'sine', .2 * k, at, f * 2.6); tone(v, f * 1.5, .07, 'sine', .08 * k, at + .05, f * 3); };
const space = (v, f, k, at) => { tone(v, f, .4 * k, 'sine', .11 * k, at, f * 1.5); tone(v, f * 1.01, .4 * k, 'triangle', .06 * k, at, f * 1.52); noise(v, f * 2, .3 * k, .05 * k, at, 'bandpass', 8, f * 8); };
const drums = (v, f, k, at) => { tone(v, f * .5, .22 * k, 'sine', .45 * k, at, f * .25); noise(v, f * 2.5, .09 * k, .24 * k, at, 'lowpass'); };
const crypt = (v, f, k, at) => seq([0, .17, .34], (d, i) => { tone(v, f, .7 * k, 'sine', .15 * k / (i * 1.8 + 1), at + d); tone(v, f * 2.4, .45 * k, 'sine', .05 * k / (i * 2 + 1), at + d); });
const kalimba = (v, f, k, at) => { tone(v, f, .4 * k, 'sine', .22 * k, at); tone(v, f * 4, .08, 'sine', .08 * k, at); noise(v, 2500, .012, .08 * k, at, 'highpass'); };
const whisper = (v, f, k, at) => { noise(v, f * 2, .07 * k, .3 * k, at, 'bandpass', 2); tone(v, f, .06 * k, 'sine', .04 * k, at); };
function pack(voice, [low, mid, high]) {
  const play = (v, notes, gap, k = 1) => seq(notes, (f, i) => voice(v, f, k, i * gap));
  return {
    move: v => voice(v, mid, .9, 0), capture: v => play(v, [low, mid * .8], .06, 1.15),
    check: v => play(v, [high, mid * 1.2], .1), mate: v => play(v, [mid, low * 1.25, low], .15, 1.35),
    good: v => play(v, [mid * 1.25, high], .09), win: v => play(v, [mid, mid * 1.25, mid * 1.5, high * 1.33], .1),
    bad: v => play(v, [low, low * .72], .13, 1.1), ui: v => voice(v, high, .35, 0),
    trophy: v => play(v, [mid * 1.5, high, high * 1.25, high * 1.5], .085), unlock: v => play(v, [low, mid, high, high * 1.5], .12, 1.1),
    xp: v => play(v, [high, high * 1.25, high * 1.5], .055, .6),
  };
}
Object.assign(BANK, {
  marble: pack(marble, [240, 420, 640]), glass: pack(glass, [523, 784, 1175]), water: pack(water, [220, 370, 560]),
  space: pack(space, [165, 330, 494]), drums: pack(drums, [120, 200, 310]), crypt: pack(crypt, [147, 220, 330]),
  kalimba: pack(kalimba, [262, 392, 587]), whisper: pack(whisper, [400, 750, 1300]),
});
// The shard collections' packs. Each has its own instrument, and its own way to move and to capture.
const collection = (voice, notes, own) => ({ ...pack(voice, notes), ...own });
const crunch = (v, k = 1) => seq([0, .022, .048], (d, i) => noise(v, 1700 - i * 350, .035, .22 * k, d, 'bandpass', .8));
const plop = (v, f, k, at) => { tone(v, f, .09 * k, 'sine', .26 * k, at, f * 3.2); noise(v, f * 3, .03, .07 * k, at + .06, 'bandpass', 6); };
const crack = (v, k, at = 0) => { noise(v, 4000, .05, .42 * k, at, 'highpass'); noise(v, 900, .5 * k, .3 * k, at + .02, 'lowpass', 1, 70); };
const bird = (v, at) => seq([0, .09, .18], (d, i) => tone(v, 2200 + i * 250, .06, 'sine', .07, at + d, 3100 + i * 200));
const gong = (v, f, g, dur, at = 0) => seq([1, 1.19, 2.04, 2.71, 3.9], (m, i) => tone(v, f * m, dur / (1 + i * .35), 'sine', g / (1 + i), at));
const chime = (v, f, k, at) => { tone(v, f, .7 * k, 'sine', .14 * k, at); tone(v, f * 3.01, .3 * k, 'sine', .04 * k, at); };
const bloom = (v, f, k, at) => { tone(v, f, .5 * k, 'sine', .15 * k, at); tone(v, f * 2, .35 * k, 'triangle', .04 * k, at + .03); };
const shimmer = (v, f, k, at) => seq([1, 1.005, 1.5, 2.01], (m, i) => tone(v, f * m, .45 * k, i % 2 ? 'triangle' : 'sine', .07 * k, at + i * .02, f * m * 1.04));
const tick = (v, f, k, at) => { noise(v, f * 8, .012, .3 * k, at, 'bandpass', 9); tone(v, f, .05 * k, 'square', .07 * k, at); };
const tink = (v, f, k, at) => { seq([1, 2.32, 4.25], (m, i) => tone(v, f * m, (.28 - i * .08) * k, 'sine', (.13 - i * .035) * k, at)); noise(v, 6000, .008, .1 * k, at, 'highpass'); };
Object.assign(BANK, {
  's-frost': collection(chime, [523, 880, 1319], { move: v => crunch(v), capture: v => { noise(v, 5000, .06, .4, 0, 'highpass'); crunch(v, 1.3); seq([2600, 3400, 4100], (f, i) => tone(v, f, .14, 'sine', .06, .03 + i * .035)); } }),
  's-venom': collection(plop, [130, 220, 340], { capture: v => { plop(v, 110, 1.4, 0); plop(v, 240, .9, .09); noise(v, 1800, .3, .1, .05, 'bandpass', 5, 400); } }),
  's-storm': collection((v, f, k, at) => { tone(v, f, .22 * k, 'sawtooth', .07 * k, at, f * .6); noise(v, f * 5, .09 * k, .12 * k, at, 'bandpass', 3); }, [110, 196, 294],
    { move: v => { noise(v, 3500, .03, .25, 0, 'highpass'); tone(v, 140, .09, 'sine', .22, 0, 60); }, capture: v => crack(v, 1), mate: v => { crack(v, 1.2); crack(v, .8, .2); tone(v, 55, 1, 'sine', .4, .05, 30); } }),
  's-forest': collection((v, f, k, at) => wood(v, f, .26 * k, at), [165, 262, 392],
    { good: v => bird(v, 0), win: v => { seq([262, 330, 392, 523], (f, i) => wood(v, f, .22, i * .1)); bird(v, .35); } }),
  's-blossom': collection(bloom, [440, 659, 988], {}),
  's-cosmos': collection(shimmer, [196, 330, 494], { capture: v => { tone(v, 900, .35, 'sine', .14, 0, 90); shimmer(v, 165, 1, .05); } }),
  's-clockwork': collection(tick, [220, 330, 440], { move: v => { tick(v, 330, 1, 0); tick(v, 260, .6, .06); }, capture: v => { clang(v, 300, .12, .2); tick(v, 180, 1.3, .08); tick(v, 150, 1, .16); } }),
  's-kintsugi': collection(tink, [587, 880, 1175], { mate: v => { gong(v, 98, .32, 1.6); tink(v, 1175, 1, .25); }, win: v => { seq([587, 740, 880], (f, i) => tink(v, f, 1, i * .1)); gong(v, 131, .22, 1.2, .3); } }),
});

// Which category each event belongs to.
const CAT = { move: 'move', capture: 'capture', check: 'check', mate: 'check', good: 'answer', win: 'answer', bad: 'answer', ui: 'ui', trophy: 'trophy', unlock: 'unlock', xp: 'answer' };

// The finishers have their own voices; they follow the "check and mate" volume.
const FINISH = {
  shatter: v => { noise(v, 250, .4, .12, .05, 'bandpass', 2, 900); noise(v, 3500, .5, .35, .55, 'highpass'); seq([2100, 2700, 3300, 1800, 2400], (f, i) => tone(v, f, .18, 'sine', .07, .56 + i * .045)); tone(v, 90, .45, 'sine', .45, .55, 35); },
  inferno: v => { noise(v, 250, .3, .22, .06, 'lowpass'); noise(v, 400, .16, .18, .38, 'bandpass', 3, 1400); noise(v, 300, .65, .38, .56, 'bandpass', .7, 1800); noise(v, 120, .75, .3, .56, 'lowpass'); seq([.75, .9, 1.1, 1.25, 1.45], t => noise(v, 2500, .04, .22, t, 'highpass')); },
  frozen: v => { noise(v, 7000, .7, .14, 0, 'highpass'); seq([.7, .8, .9], (t, i) => noise(v, 3000 + i * 900, .03, .25, t, 'highpass')); noise(v, 2500, .5, .35, 1.05, 'highpass'); seq([1500, 2200, 2900, 3600], (f, i) => tone(v, f, .25, 'sine', .07, 1.06 + i * .04)); },
  blade: v => { seq([.24, .36], t => { noise(v, 1500, .12, .36, t, 'bandpass', 3, 9000); tone(v, 2400, .3, 'sine', .09, t + .03); }); noise(v, 3000, .12, .3, .74, 'highpass'); tone(v, 100, .35, 'sine', .42, .74, 35); },
  meteor: v => { tone(v, 1600, .2, 'sawtooth', .07, .08, 120); noise(v, 900, .9, .52, .3, 'lowpass', 1, 60); tone(v, 70, .9, 'sine', .5, .3, 28); },
  petrify: v => { noise(v, 300, .8, .2, 0, 'bandpass', 6, 900); noise(v, 2000, .04, .3, .82, 'highpass'); seq([1.02, 1.1, 1.17, 1.26, 1.34, 1.45], (t, i) => { noise(v, 500 - i * 40, .12, .3, t, 'lowpass'); tone(v, 160 - i * 14, .08, 'triangle', .15, t); }); },
  pixel: v => { tone(v, 220, .3, 'square', .05, 0, 880); seq([880, 660, 990, 440, 740, 330, 550, 220], (f, i) => tone(v, f, .08, 'square', .06, .36 + i * .06)); },
  deleted: v => { tone(v, 1200, .04, 'square', .07, .16); for (let i = 0; i < 10; i++) tone(v, 200 + Math.random() * 1600, .035, 'square', .05, .2 + i * .035); noise(v, 3000, .35, .08, .25, 'bandpass', 12, 300); tone(v, 120, .15, 'sine', .3, .65, 60); tone(v, 880, .12, 'square', .07, .72); },
  graveyard: v => { noise(v, 600, .22, .2, .1, 'bandpass', 2, 2400); noise(v, 2000, .14, .4, .34, 'bandpass', 3, 9000); tone(v, 2000, .35, 'sine', .08, .37); tone(v, 90, .4, 'sine', .4, .34, 35); tone(v, 440, .8, 'sine', .09, .65, 880); tone(v, 523, .7, 'sine', .06, .8, 988); noise(v, 1500, .5, .1, .75, 'highpass'); },
  dethroned: v => { tone(v, 1568, .35, 'sine', .12, .55); tone(v, 2349, .3, 'sine', .08, .6); seq([1.0, 1.12], t => tone(v, 1900, .08, 'triangle', .06, t)); noise(v, 250, .35, .45, 1.3, 'lowpass'); tone(v, 80, .4, 'sine', .4, 1.3, 40); seq([392, 330, 262], (f, i) => tone(v, f, .28, 'triangle', .09, 1.45 + i * .16)); },
  stampede: v => { tone(v, 300, .18, 'sine', .14, .02, 600); tone(v, 500, .14, 'triangle', .08, .25, 260); noise(v, 1800, .06, .45, .46, 'bandpass', 2); tone(v, 220, .2, 'sine', .4, .46, 80); tone(v, 900, .45, 'sine', .08, .5, 2600); tone(v, 1319, .18, 'triangle', .09, .72); },
  blackhole: v => { tone(v, 60, 1.5, 'sawtooth', .1, 0, 420); tone(v, 63, 1.5, 'sine', .25, 0, 440); noise(v, 200, 1.45, .22, 0, 'bandpass', 4, 2400); noise(v, 3000, .2, .3, 1.52, 'highpass'); tone(v, 120, .7, 'sine', .4, 1.54, 30); },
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
export const sound = (store, event) => play(store, CAT[event], (bank, v) => {
  pitch = event === 'good' || event === 'win' ? lift : 1;
  try { bank[event](v); } finally { pitch = 1; }
});
// A few notes that belong to one coach, on greeting and on arrival.
const STINGS = {
  classic: [[523, 784], 'triangle'], cute: [[880, 1175, 1568], 'sine'], warlord: [[147, 220, 294], 'square'], revenant: [[330, 311, 220], 'sine'],
  engine: [[988, 988, 1319], 'square'], onyx: [[196, 262, 392], 'triangle'], gilded: [[659, 831, 988], 'sine'], crystal: [[1319, 1760, 2093], 'sine'],
  phoenix: [[392, 587, 880], 'sawtooth'], cosmic: [[440, 660, 1320], 'sine'],
};
export const sting = (store, coach) => play(store, 'ui', (b, v) => {
  const [notes, type] = STINGS[coach] || STINGS.classic, loud = type === 'sine' || type === 'triangle' ? .12 : .04;
  notes.forEach((f, i) => tone(v, f, .22, type, loud, i * .09));
}, 'classic');
// For previews: hear a pack on a category without choosing it.
export const sample = (store, cat, pack) => play(store, cat, (bank, v) => bank[{ check: 'mate', answer: 'win' }[cat] || cat](v), pack);
// Board swaps write their own notes: this hands them a voice that follows the piece-move settings.
export function voicer(store) {
  const c = setup(store, 'move'), v = store.volume * 1.4 * c.vol;
  if (!store.sound || c.mute) return null;
  let gain;
  try { open(); gain = ctx.createGain(); gain.connect(out); } catch { return null; }
  const voice = (type, from, to, when, dur, level) => {
    into = gain;
    if (type === 'noise') noise(v, from, dur / 1000, level, when / 1000, 'lowpass', 1, to);
    else tone(v, from, dur / 1000, type, level, when / 1000, to);
    into = null;
  };
  voice.stop = () => gain.disconnect();
  return voice;
}
export const finisherSound = (store, kind, preview) => play(store, 'check', (b, v) => FINISH[kind]?.(v), preview ? 'classic' : null);
