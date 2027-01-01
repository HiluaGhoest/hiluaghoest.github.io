// The animations that take one puzzle off the board and bring in the next. The real pieces are hidden
// while copies of them act it out. Everything is painted on one canvas: hundreds of separate moving
// elements (every spark and ring) made phones stutter.
import { tr } from './i18n.js';
export const SWAPS = { none: tr('No animation'), sweep: tr('Table sweep'), vortex: tr('Vortex'), beam: tr('Warp beam'),
  regroup: tr('Regroup'), colossus: tr('Colossus'), puppet: tr('Puppet master') };

let wrap, board, canvas, ctx2, cell, dpr, now, voice, sound;
let run = 0, frame = 0, clock = 0, last = 0, hurry = false, wait = [], tweens = [];
let under = [], over = [], behind = 0, cast = [], camera;
const art = new Map();                      // piece pictures, drawn once and reused, by size and source
let spare;                                  // the one canvas, kept between swaps

/* ---------- a small animation engine: the same keyframes as CSS, painted by hand ---------- */
// cubic-bezier(x1,y1,x2,y2) solved for y at a given x
function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return x => { let lo = 0, hi = 1, t = x; for (let i = 0; i < 16; i++) { t = (lo + hi) / 2; if (f(x1, x2, t) < x) lo = t; else hi = t; } return x <= 0 ? 0 : x >= 1 ? 1 : f(y1, y2, t); };
}
const EASE = { linear: x => x, 'ease-in': bezier(.42, 0, 1, 1), 'ease-out': bezier(0, 0, .58, 1), 'ease-in-out': bezier(.42, 0, .58, 1) };
const easing = name => (EASE[name] ||= bezier(...name.slice(13, -1).split(',').map(Number)));
const FLAT = { x: 0, xp: 0, y: 0, yp: 0, r: 0, sx: 1, sy: 1, k: 0 };
// "translate(5%,3px) rotate(9deg) scale(2)" as numbers, so two of them can be mixed
function parse(text = 'none') {
  const t = { ...FLAT };
  for (const [, fn, args] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const a = args.split(',').map(v => v.trim()), n = a.map(parseFloat);
    const move = (axis, i) => (t[axis + (a[i]?.endsWith('%') ? 'p' : '')] += n[i] || 0);
    if (fn === 'translate') { move('x', 0); if (a.length > 1) move('y', 1); }
    else if (fn === 'translateX') move('x', 0);
    else if (fn === 'translateY') move('y', 0);
    else if (fn === 'rotate') t.r += n[0];
    else if (fn === 'skewX') t.k = n[0];
    else if (fn === 'scaleX') t.sx *= n[0];
    else if (fn === 'scaleY') t.sy *= n[0];
    else if (fn === 'scale') { t.sx *= n[0]; t.sy *= n[1] ?? n[0]; }
  }
  return t;
}
function anim(target, frames, o = {}) {
  const keys = frames.map((f, i) => ({ at: f.offset ?? (i ? (i === frames.length - 1 ? 1 : null) : 0), t: parse(f.transform), o: f.opacity }));
  keys.forEach((k, i) => { if (k.at === null) { let j = i; while (keys[j].at === null) j++; k.at = keys[i - 1].at + (keys[j].at - keys[i - 1].at) / (j - i + 1); } });
  const tween = { target, keys, start: clock + (o.delay || 0), length: o.duration || 300, ease: easing(o.easing || 'cubic-bezier(.4,0,.2,1)'), passing: o.fill === 'none', done: null };
  tweens.push(tween);
  return new Promise(ok => (tween.done = ok));
}
function at(tween, time) {
  const p = tween.ease(Math.min(1, Math.max(0, (time - tween.start) / tween.length))), keys = tween.keys;
  let i = 1; while (i < keys.length - 1 && keys[i].at < p) i++;
  const a = keys[i - 1], b = keys[i], m = b.at === a.at ? 1 : (p - a.at) / (b.at - a.at), t = {};
  for (const k in FLAT) t[k] = a.t[k] + (b.t[k] - a.t[k]) * m;
  const oa = a.o ?? b.o, ob = b.o ?? a.o;
  return { t, o: oa === undefined ? undefined : oa + (ob - oa) * m };
}
// Each sprite takes the newest lasting tween aimed at it, plus any passing jolt on top.
function pose(time) {
  for (const s of cast) { s.t = null; s.o = s.base; s.jolt = null; }
  for (const w of tweens) {
    const s = w.target;
    if (w.passing) { if (time >= w.start && time < w.start + w.length) s.jolt = at(w, time).t; }
    else { const now = at(w, time); s.t = now.t; if (now.o !== undefined) s.o = now.o; }
  }
}
function draw(s) {
  const t = s.t || FLAT, j = s.jolt;
  if (s.o <= .005) return;
  const { w, h } = s, ox = s.ox * w, oy = s.oy * h;
  ctx2.save();
  ctx2.globalAlpha = Math.min(1, s.o);
  ctx2.translate(s.x + ox + t.x + t.xp * w / 100 + (j ? j.x + j.xp * w / 100 : 0), s.y + oy + t.y + t.yp * h / 100 + (j ? j.y + j.yp * h / 100 : 0));
  if (t.r) ctx2.rotate(t.r * Math.PI / 180);
  if (t.sx !== 1 || t.sy !== 1) ctx2.scale(t.sx, t.sy);
  if (t.k) ctx2.transform(1, 0, Math.tan(t.k * Math.PI / 180), 1, 0, 0);
  ctx2.translate(-ox, -oy);
  s.paint(ctx2, w, h);
  ctx2.restore();
}
function tick(stamp) {
  const step = last ? Math.min(50, stamp - last) : 0;      // a hiccup slows the show instead of skipping it
  last = stamp;
  clock += hurry ? 1e5 : step;
  pose(clock);
  ctx2.clearRect(-cell, -3 * cell, 10 * cell, 14 * cell);
  [...under, ...over].sort((a, b) => a.z - b.z).forEach(draw);
  const shaking = camera.jolt;
  wrap.style.transform = shaking ? `translate(${shaking.x}px,${shaking.y}px) rotate(${shaking.r}deg)` : '';
  for (const w of tweens) if (w.done && clock >= w.start + w.length) { w.done(); w.done = null; }
  // sparks that have finished and faded are dropped
  const faded = s => s.once && s.o <= .005 && !tweens.some(w => w.target === s && w.done);
  if (over.some(faded)) { const gone = new Set(over.filter(faded)); over = over.filter(s => !gone.has(s)); cast = cast.filter(s => !gone.has(s)); tweens = tweens.filter(w => !gone.has(w.target)); }
  frame = requestAnimationFrame(tick);
}

/* ---------- sprites ---------- */
function sprite(x, y, w, h, paint, { under: low, z = 0, opacity = 1, ox = .5, oy = .5, once = false } = {}) {
  const s = { x, y, w, h, paint, z, base: opacity, o: opacity, ox, oy, once, t: null, jolt: null };
  if (low) under.splice(behind++, 0, s); else over.push(s);
  cast.push(s);
  return s;
}
const board8 = (paint, options) => sprite(0, 0, 8 * cell, 8 * cell, paint, options);
const fill = style => (c, w, h) => { c.fillStyle = style; c.fillRect(0, 0, w, h); };
const rounded = (style, radius) => (c, w, h) => { c.fillStyle = style; c.beginPath(); c.roundRect(0, 0, w, h, Math.min(radius, w / 2, h / 2)); c.fill(); };
const upright = (stops, radius = 0) => (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => g.addColorStop(o, col)); rounded(g, radius)(c, w, h); };
const picture = (image, inset = 0) => (c, w, h) => c.drawImage(image, w * inset, h * inset, w * (1 - 2 * inset), h * (1 - 2 * inset));
// soft round things are painted once and then only stretched
function stamp(size, paint) { const c = Object.assign(document.createElement('canvas'), { width: size, height: size }); paint(c.getContext('2d'), size); return c; }
const stamps = {};
const puff = (key, stops) => (stamps[key] ||= stamp(128, (c, n) => { const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(0, 0, n, n); }));

const all = list => Promise.all(list);
const T = (x = 0, y = 0, s = 1, r = 0) => `translate(${x}%,${y}%) rotate(${r}deg) scale(${s})`;
const late = p => (p.type[1] === 'K' ? 220 : 0);   // kings leave last and arrive last
const px = () => cell;
const rnd = (a, b) => a + Math.random() * (b - a);
const shake = (amp, delay, dur = 300) => anim(camera, [...Array(9)].map((_, i) => ({ transform: i && i < 8 ? `translate(${rnd(-amp, amp)}px,${rnd(-amp, amp)}px) rotate(${rnd(-amp, amp) / 9}deg)` : 'none' })), { delay, duration: dur, fill: 'none', easing: 'linear' });
const flash = (color, delay, dur = 260, top = .95) => anim(board8(rounded(color, 14), { z: 4, opacity: 0 }), [{ opacity: 0 }, { opacity: top, offset: .15 }, { opacity: 0 }], { delay, duration: dur, easing: 'linear' });
const dim = (delay, dur, depth = .62) => anim(board8(rounded('#0b0820', 14), { under: true, opacity: 0 }), [{ opacity: 0 }, { opacity: depth, offset: .18 }, { opacity: depth, offset: .8 }, { opacity: 0 }], { delay, duration: dur, easing: 'linear' });
const hoop = color => (c, w) => { c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 1.5, 0, 7); c.stroke(); };
const ring = (r, c, delay, to = 5, color = '#fff', dur = 420) => anim(sprite(c * cell, r * cell, cell, cell, hoop(color), { opacity: 0, once: true }),
  [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(.35)', opacity: 1, offset: .05 }, { transform: `scale(${to})`, opacity: 0 }], { delay, duration: dur, easing: 'ease-out' });
function burst(r, c, delay, n, colors, reach = 2, dur = 450) {
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), d = rnd(.4, reach) * px(), size = rnd(4, 9);
    anim(sprite((c + .5) * cell - size / 2, (r + .5) * cell - size / 2, size, size, fill(colors[i % colors.length]), { z: 3, opacity: 0, once: true }),
      [{ transform: 'translate(0px,0px) rotate(0deg)', opacity: 0 }, { transform: 'translate(0px,0px) rotate(0deg)', opacity: 1, offset: .02 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + px() * .7}px) rotate(${rnd(90, 500)}deg)`, opacity: 0 }], { delay, duration: dur * rnd(.7, 1.2), easing: 'cubic-bezier(.15,.7,.5,1)' }); }
}
const tremble = (ps, dur) => ps.forEach(p => anim(p, [...Array(9)].map((_, i) => ({ transform: i && i < 8 ? `translate(${rnd(-6, 6)}%,${rnd(-5, 3)}%)` : 'none' })), { duration: dur, fill: 'none', easing: 'linear' }));
const boom = (when, g = .5) => { voice('sine', 130, 30, when, 500, g); voice('noise', 1800, 80, when, 420, g * .6); };
const whoosh = (when, dur = 450, up = false) => voice('noise', up ? 200 : 3500, up ? 4000 : 200, when, dur, .22);
const chime = (when, notes) => notes.forEach((f, i) => voice('triangle', f, f, when + i * 70, 260, .12));

function dust(r, c, delay, n, size = 1) {
  const cloud = puff('dust', [[0, 'rgba(232,228,250,.9)'], [1, 'rgba(232,228,250,0)']]);
  for (let i = 0; i < n; i++) { const w = rnd(1.1, 2.3) * px() * size, dx = (i % 2 ? 1 : -1) * rnd(.4, 3.6) * px() * size;
  anim(sprite((c + .5) * cell - w / 2, (r + .5) * cell - w / 2, w, w, picture(cloud), { z: 4, opacity: 0, once: true }),
    [{ transform: 'translate(0px,0px) scale(.3)', opacity: 0 }, { transform: `translate(${dx * .6}px,${-rnd(0, .4) * px()}px) scale(1)`, opacity: .8, offset: .25 }, { transform: `translate(${dx}px,${-rnd(.2, 1) * px()}px) scale(1.6)`, opacity: 0 }], { delay, duration: rnd(450, 800) * (size < 1 ? .6 : 1), easing: 'cubic-bezier(.1,.7,.4,1)' }); } }
function beam(p, d, gold) { const w = gold ? 1.7 : 1, col = gold ? '#ffd27a' : '#a98bff';
  anim(sprite(p.c * cell, 0, cell, (p.r + 1) * cell, upright([[0, gold ? 'rgba(255,210,122,0)' : 'rgba(169,139,255,0)'], [.3, col], [1, '#fff']], 8), { oy: 1, opacity: 0, once: true }),
    [{ transform: 'scaleX(0)', opacity: 0 }, { transform: `scaleX(${.25 * w})`, opacity: .7, offset: .2 }, { transform: `scaleX(${w})`, opacity: 1, offset: .45 }, { transform: 'scaleX(0)', opacity: 0 }], { delay: d, duration: gold ? 620 : 440 }); }
// three discs of light turning against each other
function disc(key, paint, mask = true) {
  return (stamps[key] ||= stamp(384, (c, n) => {
    const m = n / 2;
    paint(c, m, m * Math.SQRT2);
    c.fillRect(0, 0, n, n);
    c.globalCompositeOperation = 'destination-in';
    const fade = c.createRadialGradient(m, m, 0, m, m, m * Math.SQRT2);
    fade.addColorStop(.35, '#000'); fade.addColorStop(mask ? .7 : .99, 'rgba(0,0,0,0)');
    c.fillStyle = fade; c.fillRect(0, 0, n, n);
  }));
}
const sweepOf = stops => (c, m) => { const g = c.createConicGradient(-Math.PI / 2, m, m); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; };
function portalDiscs() {
  const violet = 'rgba(169,139,255,0)', pink = 'rgba(255,154,213,0)', blue = 'rgba(127,216,255,0)';
  return [
    [disc('hole', (c, m, far) => { const g = c.createRadialGradient(m, m, 0, m, m, far); g.addColorStop(.3, '#000'); g.addColorStop(.46, '#4a2bd0'); g.addColorStop(.68, 'rgba(74,43,208,0)'); c.fillStyle = g; }), 1.25, 540],
    [disc('arms', sweepOf([[0, violet], [.17, '#a98bff'], [.3, violet], [.5, '#fff'], [.65, violet], [.82, '#6a4cf0'], [1, 'rgba(106,76,240,0)']])), 1, 900],
    [disc('tint', sweepOf([[0, '#ff9ad5'], [.25, pink], [.5, blue], [.62, '#7fd8ff'], [.75, blue], [1, blue]])), .7, -720],
  ];
}
function portal(delay, dur) {
  portalDiscs().forEach(([image, size, turn]) => anim(sprite(.8 * cell, .8 * cell, 6.4 * cell, 6.4 * cell, picture(image), { under: true, opacity: 0 }),
    [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: `scale(${size}) rotate(${turn * .35}deg)`, opacity: 1, offset: .3 }, { transform: `scale(${size * 1.25}) rotate(${turn * .8}deg)`, opacity: 1, offset: .82 }, { transform: `scale(0) rotate(${turn}deg)`, opacity: 0 }], { delay, duration: dur, easing: 'linear' }));
}
function spiral(delay, n) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), R = rnd(3, 5.5) * px(), path = k => `translate(${Math.cos(a + k * 3.4) * R * (1 - k)}px,${Math.sin(a + k * 3.4) * R * (1 - k)}px)`;
  anim(sprite(3.96 * cell, 3.96 * cell, 5, 5, rounded('#e2d6ff', 3), { z: 3, opacity: 0, once: true }), [{ transform: path(0), opacity: 0 }, { transform: path(.33), opacity: 1, offset: .33 }, { transform: path(.66), opacity: 1, offset: .66 }, { transform: path(1), opacity: 0 }], { delay: delay + rnd(0, 500), duration: 650, easing: 'ease-in' }); } }
function cracks(delay, dur) {
  ['M50 50L44 38 52 27 46 15 50 0', 'M50 50L62 55 70 46 84 54 100 49', 'M50 50L56 63 47 74 55 86 50 100', 'M50 50L37 45 27 55 13 47 0 51'].forEach((d, i) => {
    const path = new Path2D(d);
    const e = board8((c, w) => { c.scale(w / 100, w / 100); c.strokeStyle = '#1d1a3d'; c.lineWidth = 2.4; c.stroke(path); c.strokeStyle = '#ffd27a'; c.lineWidth = .9; c.stroke(path); }, { z: 2, opacity: 0 });
    anim(e, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: .45 }, { transform: 'scale(1)', opacity: 1, offset: .75 }, { transform: 'scale(1.05)', opacity: 0 }], { delay: delay + i * 70, duration: dur }); });
}
function string(p, d, way) {
  const line = sprite((p.c + .5) * cell - 1, -cell, 2, (p.r + 1.35) * cell, upright([[0, 'rgba(255,255,255,0)'], [.25, '#fff']]), { oy: 0, once: true });
  anim(line, way === 'out' ? [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: .3 }, { transform: 'scaleY(1)', opacity: 1, offset: .65 }, { transform: 'scaleY(0)', opacity: 0 }]
    : [{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'scaleY(1)', opacity: 1, offset: .5 }, { transform: 'scaleY(1)', opacity: 1, offset: .82 }, { transform: 'scaleY(0)', opacity: 0 }], { delay: d, duration: way === 'out' ? 950 : 1000 });
}
const pixels = () => Math.min(2, devicePixelRatio || 1);
const stampSize = (width, scale) => Math.min(320, Math.round(width / 8 * scale * 2));
const picture_of = (src, size = stampSize(cell * 8, dpr)) => {
  const key = `${size}:${src}`;
  if (!art.has(key)) {
    const image = new Image(); image.src = src;
    art.set(key, image.decode().then(() => stamp(size, (c, n) => c.drawImage(image, 0, 0, n, n))).catch(() => image));
  }
  return art.get(key);
};
// The canvas reaches a little past the board so pieces can fly off it. Resizing allocates, so only when needed.
function sheet(width, scale) {
  spare ||= Object.assign(document.createElement('canvas'), { className: 'swapcanvas' });
  const w = Math.round(width * 1.25 * scale), h = Math.round(width * 1.75 * scale);
  if (spare.width !== w || spare.height !== h) { spare.width = w; spare.height = h; }
  const c = spare.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);
  return spare;
}
const idle = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 1500 }) : fn => setTimeout(fn, 200);
// Builds, in quiet moments, what the next swap will need, so that its first frame is not late.
export function prepare(host, squares, kind) {
  const width = host.offsetWidth;
  if (!STYLES[kind] || !width) return;
  const scale = pixels(), size = stampSize(width, scale);
  const jobs = [...new Set([...squares.querySelectorAll('img[data-p]')].map(i => i.getAttribute('src')))].map(src => () => picture_of(src, size).then(warm));
  if (kind === 'vortex') for (let i = 0; i < 3; i++) jobs.push(() => warm(portalDiscs()[i][0]));
  // drawing a stamp once uploads it now instead of during the show
  function warm(image) {
    if (canvas) return;
    const c = sheet(width, scale).getContext('2d');
    c.drawImage(image, 0, 0, 1, 1); c.clearRect(0, 0, 1, 1);
  }
  const step = () => { if (canvas || !jobs.length) return; jobs.shift()(); idle(step); };
  idle(step);
}
// Pieces go above everything that was put behind them.
function make(p) {
  const s = { x: p.c * cell, y: p.r * cell, w: cell, h: cell, paint: picture(p.image, .03), z: 0, base: 1, o: 1, ox: .5, oy: .5, once: false, jolt: null, r: p.r, c: p.c };
  s.type = p.t; s.src = p.src; s.t = null;
  under.push(s); cast.push(s);
  return s;
}
async function regroup(next) {
  const mine = run, free = [...now], moves = [], fresh = [];
  for (const p of next) {
    const near = free.filter(o => o.type === p.t).sort((a, b) => Math.hypot(a.r - p.r, a.c - p.c) - Math.hypot(b.r - p.r, b.c - p.c))[0];
    if (near) { free.splice(free.indexOf(near), 1); moves.push([near, p]); } else fresh.push(p);
  }
  dim(0, 1900, .5);
  [0, 240, 480, 640, 800].forEach(d => { voice('sine', 110, 45, d, 220, .45); shake(3, d, 110); });
  await all(free.map((o, i) => { const side = o.c < 4 ? -1 : 1, d = i * 60; burst(o.r, o.c, d + 90, 6, ['#fff', '#ff8a7a'], 2); ring(o.r, o.c, d + 80, 2.2, '#ff6a5a');
    return anim(o, [{ transform: T(), opacity: 1 }, { transform: T(0, -35, 1.4, side * -25), opacity: 1, offset: .2 }, { transform: T(side * 250, -220, 1.2, side * 420), opacity: 1, offset: .6 }, { transform: T(side * 520, 250, .6, side * 900), opacity: 0 }], { delay: d, duration: 560, easing: 'cubic-bezier(.3,.3,.6,1)' }); }));
  if (mine !== run) return;
  under = under.filter(s => !free.includes(s)); cast = cast.filter(s => !free.includes(s)); tweens = tweens.filter(w => !free.includes(w.target));
  const walked = all(moves.map(([o, p], i) => { const x = (o.c - p.c) * 100, y = (o.r - p.r) * 100, d = i * 30, still = !x && !y; Object.assign(o, { x: p.c * cell, y: p.r * cell, r: p.r, c: p.c, z: 2 });
    if (!still) { burst(p.r, p.c, d + 520, 4, ['#c9c6e8', '#fff'], 1.1, 300); ring(p.r, p.c, d + 520, 2); }
    return anim(o, [{ transform: T(x, y) }, { transform: `${T(x, y)} scale(1.15,.75)`, offset: .14 }, { transform: T(x / 2, y / 2 - (still ? 35 : 150), 1.55, x > 0 ? -18 : 18), offset: .55 }, { transform: 'scale(1.3,.68)', offset: .87 }, { transform: 'none' }], { delay: d, duration: 600 }); }));
  const made = fresh.map(make), start = 380 + moves.length * 30;
  await all([walked, ...made.map((p, i) => { const d = start + i * 90, k = p.type[1] === 'K'; ring(p.r, p.c, d + 230, k ? 7 : 2.8, '#ffd27a'); burst(p.r, p.c, d + 230, 6, ['#ffd27a', '#fff'], 1.6); shake(6, d + 230, 160); voice('sine', 170, 50, d + 230, 180, .3);
    return anim(p, [{ transform: T(0, -450, 2.4), opacity: 0 }, { transform: 'scale(1.35,.65)', opacity: 1, offset: .7 }, { transform: 'translateY(-14%)', opacity: 1, offset: .86 }, { transform: 'none', opacity: 1 }], { delay: d, duration: 340, easing: 'ease-in' }); })]);
  chime(0, [523, 659, 784]);
  now = [...moves.map(m => m[0]), ...made];
}
const STYLES = {
  sweep: {
  out: ps => { dim(0, 900, .4); tremble(ps, 260); whoosh(0, 300, true); whoosh(260, 420);
    const bar = sprite(0, -.48 * cell, 1.76 * cell, 8.96 * cell, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); [[0, 'rgba(169,139,255,0)'], [.45, '#a98bff'], [.85, '#fff'], [1, '#ffd27a']].forEach(([o, col]) => g.addColorStop(o, col)); rounded(g, w * .4)(c, w, h); });
    anim(bar, [{ transform: 'translateX(-150%) skewX(-10deg)', opacity: 0 }, { transform: 'translateX(-70%) skewX(-10deg)', opacity: 1, offset: .4 }, { transform: 'translateX(520%) skewX(-10deg)', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.7,0,.8,.6)' });
    shake(5, 330, 380);
    return all(ps.map(p => { const d = 300 + p.c * 30 + late(p); burst(p.r, p.c, d, 4, ['#fff', '#ffd27a', '#a98bff'], 2.6);
      return anim(p, [{ transform: T(), opacity: 1 }, { transform: T(-18, 0, 1.05, -12), opacity: 1, offset: .15 }, { transform: T(750 + p.r * 60, (p.r - 3.5) * 130 + rnd(-90, 90), rnd(1, 2), rnd(500, 900)), opacity: 0 }], { delay: d, duration: 460, easing: 'cubic-bezier(.3,0,.8,1)' }); })); },
  in: ps => all(ps.map(p => { const d = p.r * 55 + late(p) * 1.6, land = d + 260; ring(p.r, p.c, land, p.type[1] === 'K' ? 7 : 2.2); burst(p.r, p.c, land, 3, ['#c9c6e8', '#fff'], 1.2, 320);
    if (p.type[1] === 'K') { boom(land); shake(9, land, 320); flash('#fff', land, 260, .6); } else if (p.c % 3 === 0) voice('sine', 190, 60, land, 130, .18);
    return anim(p, [{ transform: T(0, -260, 2.6), opacity: 0 }, { transform: T(0, -60, 1.8), opacity: 1, offset: .45 }, { transform: 'scale(1.28,.7)', opacity: 1, offset: .74 }, { transform: 'translateY(-12%) scale(.94,1.08)', opacity: 1, offset: .87 }, { transform: T(), opacity: 1 }], { delay: d, duration: 380, easing: 'ease-in' }); })) },
  vortex: {
  out: ps => { dim(0, 1250, .8); portal(0, 1250); tremble(ps, 260); whoosh(0, 1000, true); voice('sawtooth', 50, 320, 0, 1100, .1); shake(3, 400, 600); spiral(100, 40); boom(1080);
    flash('#d9ccff', 1090, 300); ring(3.5, 3.5, 1100, 12, '#c7b2ff', 500);
    return all(ps.map(p => { const x = (3.5 - p.c) * 100, y = (3.5 - p.r) * 100; return anim(p, [{ transform: T(), opacity: 1 }, { transform: T(-x * .1, -y * .1, 1.15, -25), opacity: 1, offset: .16 }, { transform: T(x * .35 - y * .55, y * .35 + x * .55, .9, 200), opacity: 1, offset: .52 }, { transform: T(x * .85 - y * .25, y * .85 + x * .25, .45, 480), opacity: 1, offset: .8 }, { transform: T(x, y, .02, 900), opacity: 0 }], { delay: 150 + Math.hypot(p.r - 3.5, p.c - 3.5) * 40 + late(p), duration: 640, easing: 'ease-in' }); })); },
  in: ps => { shake(10, 60, 360); flash('#fff', 0, 300, .8); ring(3.5, 3.5, 0, 14, '#a98bff', 600); burst(3.5, 3.5, 0, 36, ['#fff', '#a98bff', '#6a4cf0'], 4.5, 650); chime(450, [392, 523, 784]);
    return all(ps.map(p => { const x = (3.5 - p.c) * 100, y = (3.5 - p.r) * 100; return anim(p, [{ transform: T(x, y, .05, -600), opacity: 0 }, { transform: T(-x * .12, -y * .12, 1.35, -40), opacity: 1, offset: .7 }, { transform: T(), opacity: 1 }], { delay: late(p), duration: 560, easing: 'cubic-bezier(.1,.8,.3,1)' }); })); } },
  beam: {
  out: ps => { dim(0, 1150, .72); voice('sawtooth', 110, 880, 0, 500, .08); whoosh(450, 500, true); shake(4, 480, 420); flash('#e6dcff', 760, 300, .7);
    return all(ps.map(p => { const d = 330 + (7 - p.r) * 45 + late(p); ring(p.r, p.c, d - 320, .9, '#c7b2ff', 300); ring(p.r, p.c, d - 180, .7, '#fff', 260); beam(p, d); burst(p.r, p.c, d + 90, 4, ['#fff', '#b9a8ff'], 1.4);
      return anim(p, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-14%) scale(1.12)', opacity: 1, offset: .25 }, { transform: 'translateY(4%) scale(1.35,.65)', opacity: 1, offset: .45 }, { transform: 'translateY(-420%) scale(.04,3.6)', opacity: 0 }], { delay: d, duration: 420, easing: 'ease-in' }); })); },
  in: ps => { dim(0, 1100, .6); return all(ps.map(p => { const k = p.type[1] === 'K', d = p.r * 50 + (k ? 520 : 0); beam(p, d, k); ring(p.r, p.c, d + 200, k ? 8 : 2, k ? '#ffd27a' : '#c7b2ff'); burst(p.r, p.c, d + 200, k ? 16 : 3, k ? ['#ffd27a', '#fff'] : ['#fff', '#b9a8ff'], k ? 3 : 1);
    if (k) { boom(d + 200); shake(9, d + 200, 300); flash('#ffe6b0', d + 200, 300, .6); chime(d + 200, [523, 659, 1046]); }
    return anim(p, [{ transform: 'translateY(-420%) scale(.04,3.6)', opacity: 0 }, { transform: 'translateY(2%) scale(1.3,.7)', opacity: 1, offset: .65 }, { transform: 'scale(1)', opacity: 1 }], { delay: d, duration: 360, easing: 'ease-out' }); })); } },
  colossus: {
  out: ps => { const dark = puff('shadow', [[0, 'rgba(0,0,0,.85)'], [1, 'rgba(0,0,0,0)']]);
    const shadow = sprite(.96 * cell, 4.48 * cell, 6.08 * cell, 2.08 * cell, picture(dark), { under: true });
    const aura = board8(picture(puff('aura', [[0, 'rgba(255,186,70,.75)'], [.72, 'rgba(255,186,70,0)']])), { z: 3 });
    const giant = sprite(.8 * cell, -.16 * cell, 6.4 * cell, 6.4 * cell, () => {}, { z: 3, oy: .92 });
    picture_of((ps.find(p => p.type === 'bK') || ps[0]).src).then(image => (giant.paint = picture(image)));
    dim(0, 1900, .66);
    anim(shadow, [{ transform: 'scale(.08)', opacity: 0 }, { transform: 'scale(.5)', opacity: .8, offset: .22 }, { transform: 'scale(1.25)', opacity: 1, offset: .33 }, { transform: 'scale(1.15)', opacity: 1, offset: .72 }, { transform: 'scale(.2)', opacity: 0, offset: .92 }, { transform: 'scale(.2)', opacity: 0 }], { duration: 1900, easing: 'linear' });
    tremble(ps, 520); voice('sine', 60, 90, 0, 520, .2); voice('sine', 1200, 90, 300, 330, .12);
    // fall, squash, hold, rise, crouch, leap
    anim(giant, [{ transform: 'translateY(-240%) scale(.72,1.4)', offset: 0 }, { transform: 'translateY(-240%) scale(.72,1.4)', offset: .17 }, { transform: 'translateY(0) scale(.78,1.32)', offset: .33 }, { transform: 'translateY(0) scale(1.38,.62)', offset: .37 }, { transform: 'translateY(0) scale(1.34,.65)', offset: .42 }, { transform: 'translateY(-5%) scale(.9,1.12)', offset: .5 }, { transform: 'translateY(0) scale(1.03,.97)', offset: .57 }, { transform: 'translateY(0) scale(1)', offset: .68 }, { transform: 'translateY(0) scale(1.2,.76)', offset: .77 }, { transform: 'translateY(-260%) scale(.74,1.36)', offset: .93 }, { transform: 'translateY(-260%) scale(.74,1.36)', offset: 1 }], { duration: 1900, easing: 'ease-in-out' });
    anim(aura, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(0)', opacity: 0, offset: .33 }, { transform: 'scale(1.5)', opacity: 1, offset: .38 }, { transform: 'scale(1)', opacity: .35, offset: .65 }, { transform: 'scale(1.1)', opacity: 0 }], { duration: 1900 });
    const hit = 630; boom(hit, .8); voice('noise', 900, 60, hit + 40, 900, .35); flash('#fff4d6', hit, 240); shake(18, hit + 70, 480); cracks(hit, 1150); ring(5, 3.5, hit + 220, 16, '#8f88c9', 600);
    ring(5, 3.5, hit, 12, '#fff', 420); ring(5, 3.5, hit + 110, 14, '#ffd27a', 560); dust(5.4, 3.5, hit + 30, 18); burst(5, 3.5, hit, 24, ['#8f88c9', '#e9e8f8', '#5a5494'], 5, 750);
    return all(ps.map(p => { const dx = p.c - 3.5, dy = p.r - 5, a = Math.atan2(dy, dx), far = rnd(420, 700), ux = Math.cos(a) * far, side = dx < 0 ? -1 : 1; p.z = p.r > 4 ? 4 : 0;
      return anim(p, [{ transform: T(), opacity: 1 }, { transform: T(ux * .22, -190 - rnd(0, 90), 1.75, side * rnd(40, 120)), opacity: 1, offset: .34 }, { transform: T(ux * .55, -230, 1.9, side * rnd(180, 300)), opacity: 1, offset: .55 }, { transform: T(ux, 650, .9, side * rnd(450, 700)), opacity: 0 }], { delay: hit + 60 + Math.hypot(dx, dy) * 34, duration: 820, easing: 'cubic-bezier(.25,.5,.6,1)' }); })); },
  in: ps => { dim(0, 900, .4); return all(ps.map(p => { const d = p.r * 48 + Math.abs(p.c - 3.5) * 26 + late(p), land = d + 310, k = p.type[1] === 'K'; const sh = sprite(p.c * cell, p.r * cell, cell, cell, picture(puff('under', [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']])), { under: true, opacity: 0 });
    anim(sh, [{ transform: 'translateY(34%) scale(.2)', opacity: 0 }, { transform: 'translateY(34%) scale(1)', opacity: 1, offset: .8 }, { transform: 'translateY(34%) scale(.8)', opacity: 0 }], { delay: d, duration: 420 });
    dust(p.r + .35, p.c, land, 3, .5); if (k) { boom(land, .45); shake(8, land, 260); ring(p.r, p.c, land, 6, '#ffd27a'); } else if (p.c % 2 === 0) voice('sine', 210, 65, land, 110, .16);
    return anim(p, [{ transform: T(0, -620, 1.5), opacity: 0 }, { transform: 'translateY(-200%) scale(.88,1.2)', opacity: 1, offset: .45 }, { transform: 'scale(1.3,.68)', opacity: 1, offset: .74 }, { transform: 'translateY(-20%) scale(.93,1.08)', opacity: 1, offset: .87 }, { transform: 'none', opacity: 1 }], { delay: d, duration: 420, easing: 'ease-in' }); })); } },
  puppet: {
  out: ps => { dim(0, 1250, .75); [0, 110, 220].forEach(d => voice('triangle', 140, 120, d, 90, .25)); whoosh(620, 420, true); voice('sine', 330, 990, 640, 300, .12);
    return all(ps.map(p => { const d = p.c * 22 + late(p); string(p, d, 'out'); burst(p.r, p.c, 640 + d, 2, ['#c9c6e8'], .8, 300);
      return anim(p, [{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .32 }, { transform: 'translateY(-22%) rotate(14deg)', opacity: 1, offset: .44 }, { transform: 'translateY(4%) rotate(-9deg)', opacity: 1, offset: .56 }, { transform: 'translateY(12%) scale(1.08,.9)', opacity: 1, offset: .66 }, { transform: `translateY(-${(p.r + 3) * 100}%) rotate(${rnd(-40, 40)}deg)`, opacity: 1 }], { delay: d, duration: 950, easing: 'cubic-bezier(.5,0,.7,.4)' }); })); },
  in: ps => { dim(0, 1250, .6); shake(4, 640, 200); chime(850, [659, 523, 784]);
    return all(ps.map(p => { const d = (7 - p.c) * 30 + late(p); string(p, d, 'in'); voice('triangle', 260 + p.c * 30, 250 + p.c * 30, d + 520, 70, .08); burst(p.r, p.c, d + 540, 2, ['#fff'], .7, 260);
      return anim(p, [{ transform: `translateY(-${(p.r + 3) * 100}%) rotate(-28deg)`, opacity: 1 }, { transform: 'translateY(10%) rotate(20deg)', opacity: 1, offset: .58 }, { transform: 'translateY(-14%) rotate(-13deg)', opacity: 1, offset: .74 }, { transform: 'translateY(3%) rotate(7deg)', opacity: 1, offset: .88 }, { transform: 'none', opacity: 1 }], { delay: d, duration: 900, easing: 'ease-out' }); })); } },
  regroup: {},
};


// Which pieces the board shows right now, by their place on screen.
const read = () => [...board.children].flatMap((sq, i) => {
  const img = sq.querySelector('img[data-p]:not(.struck)');
  return img ? [{ t: img.dataset.p, src: img.getAttribute('src'), r: Math.floor(i / 8), c: i % 8 }] : [];
});
const ready = list => Promise.all(list.map(async p => Object.assign(p, { image: await picture_of(p.src) })));
// Resolves once everything started so far has played out: sparks, rings and flashes outlast the last piece.
const rest = () => anim({}, [{}, {}], { duration: Math.max(0, ...tweens.map(w => w.start + w.length - clock)) });
// Takes the old pieces away and lets the effects around them finish.
function sweepUp() {
  const gone = new Set(now);
  under = under.filter(s => !gone.has(s)); cast = cast.filter(s => !gone.has(s)); tweens = tweens.filter(w => !gone.has(w.target));
}
const clear = () => { under = []; over = []; cast = []; tweens = []; behind = 0; cast.push(camera); };
// Stops whatever is playing and gives the real pieces back.
export function cancel() {
  run++;
  if (!canvas) return;
  cancelAnimationFrame(frame);
  for (const w of tweens) w.done?.();       // let whoever is waiting see it is over
  sound?.stop?.();
  teardown();
}
function teardown() {
  cancelAnimationFrame(frame);
  canvas.remove(); canvas = null;
  wrap.classList.remove('swapping'); wrap.style.transform = '';
  clear();
}
// Tapping skips to the end, and silences what was still to come.
export function skip() {
  if (!canvas) return;
  hurry = true;
  sound?.stop?.(); voice = () => {};
}
// `change` redraws `board` (a grid of .sq inside `host`) with the next position.
export async function play(host, squares, kind, change, notes) {
  cancel();
  if (!STYLES[kind]) return change();
  wrap = host; board = squares; sound = notes; voice = notes || (() => {});
  const mine = run, style = STYLES[kind];
  cell = wrap.offsetWidth / 8; dpr = pixels();
  const old = read();
  await ready(old);                          // the pictures are already on screen, so this is instant
  if (mine !== run) return;
  change();
  const next = read(), coming = ready(next);
  canvas = sheet(cell * 8, dpr);
  ctx2 = canvas.getContext('2d');
  ctx2.setTransform(dpr, 0, 0, dpr, cell * dpr, 3 * cell * dpr);
  camera = { w: 0, h: 0 };
  clear(); clock = 0; last = 0; hurry = false;
  wrap.append(canvas);
  wrap.classList.add('swapping');
  try {
    now = old.map(make);
    pose(0); under.forEach(draw);            // no blank frame between hiding the pieces and the first tick
    frame = requestAnimationFrame(tick);
    if (kind === 'regroup') { await coming; if (mine === run) await regroup(next); }
    else {
      await style.out(now);
      await coming;
      if (mine !== run) return;
      sweepUp(); now = next.map(make);
      await style.in(now);
    }
    if (mine === run) await rest();
  } finally {
    // the next show is built later, out of the way of the opening move
    if (mine === run) { teardown(); setTimeout(() => prepare(host, squares, kind), 1200); }
  }
}
