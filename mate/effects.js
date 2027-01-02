// Checkmate finishers and move trails. Drawing only: nothing here knows or changes the game.
import * as Live from './trails.js';
import { SCENES } from './finishers.js';
import { tr } from './i18n.js';
import { PREFIX, named } from './shards.js';
import { trailArt } from './collections.js';
const running = new Map();                 // host element -> stop function
export function stop(host) { running.get(host)?.(); }

export const FINISHERS = { none: tr('No finisher'), shatter: tr('Shatter'), inferno: tr('Inferno'), lightning: tr('Lightning'), frozen: tr('Frozen'),
  blade: tr('Blade'), meteor: tr('Meteor'), petrify: tr('Petrify'), pixel: tr('Pixel burst'), deleted: tr('Deleted'), graveyard: tr('Graveyard'),
  dethroned: tr('Dethroned'), stampede: tr('Stampede'), blackhole: tr('Black hole') };

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = v => Math.max(0, Math.min(1, v));
const TAU = Math.PI * 2;

/* ---------- shared drawing tools ---------- */
function tools(g, box, king, W, H, bits) {
  const { x, y, size: s } = box, cx = x + s / 2, cy = y + s / 2, made = {};
  const t = { g, x, y, s, cx, cy, W, H };
  // the king on a canvas of its own, optionally dyed one color
  t.art = color => made[color || ''] ||= (() => {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(s * 2);
    const k = c.getContext('2d');
    if (king?.complete) k.drawImage(king, 0, 0, c.width, c.height);
    if (color) { k.globalCompositeOperation = 'source-atop'; k.fillStyle = color; k.fillRect(0, 0, c.width, c.height); }
    return c;
  })();
  t.piece = (alpha = 1, dx = 0, dy = 0, color) => {
    if (alpha <= 0) return;
    g.save(); g.globalAlpha *= clamp(alpha); g.drawImage(t.art(color), x + dx, y + dy, s, s); g.restore();
  };
  // a piece of the king: points in square units, moved and turned around its own middle
  t.shard = (pts, dx, dy, turn, alpha, color) => {
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    g.save(); g.globalAlpha *= clamp(alpha);
    g.translate(x + mx * s + dx, y + my * s + dy); g.rotate(turn); g.translate(-mx * s, -my * s);
    g.beginPath(); pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px * s, py * s)); g.closePath(); g.clip();
    g.drawImage(t.art(color), 0, 0, s, s); g.restore();
  };
  t.glow = (r, color, alpha, gx = cx, gy = cy) => {
    if (alpha <= 0) return;
    const grad = g.createRadialGradient(gx, gy, 0, gx, gy, r);
    grad.addColorStop(0, color); grad.addColorStop(1, 'transparent');
    g.save(); g.globalAlpha = clamp(alpha); g.fillStyle = grad; g.fillRect(gx - r, gy - r, r * 2, r * 2); g.restore();
  };
  t.fill = (color, alpha) => { if (alpha <= 0) return; g.save(); g.globalAlpha = clamp(alpha); g.fillStyle = color; g.fillRect(0, 0, W, H); g.restore(); };
  t.oval = (ox, oy, rx, ry, color, alpha = 1) => { g.save(); g.globalAlpha = clamp(alpha); g.fillStyle = color; g.beginPath(); g.ellipse(ox, oy, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU); g.fill(); g.restore(); };
  t.line = (pts, color, width) => { g.save(); g.strokeStyle = color; g.lineWidth = width; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px, py)); g.stroke(); g.restore(); };
  t.bit = p => bits.push({ x: cx, y: cy, vx: 0, vy: 0, grav: 0, at: 0, life: 1, r: s / 14, color: '#fff', ...p });
  t.spark = (n, color, speed, life, grav = 0, at = 0, r = s / 14) => {
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * speed * s; t.bit({ vx: Math.cos(a) * v, vy: Math.sin(a) * v, at, life: rnd(.5, 1) * life, color, r: rnd(.5, 1) * r, grav: grav * s }); }
  };
  return t;
}

/* ---------- the finishers ----------
   Each gets the tools and returns draw(time, fade, back): `back` rises from 0 to 1 when the king returns. */
const F = {
  ...SCENES,
  petrify: { dur: 2.4, tint: '#b9b7c6', make(e) {
    const { g, x, y, s } = e, N = 6, stone = 'rgba(128,126,145,.92)';
    const tiles = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) tiles.push({ r, c, at: 1 + (r / N) * .35 + rnd(0, .1), vx: rnd(-.25, .25) * s, turn: rnd(-3, 3) });
    for (let i = 0; i < 30; i++) e.bit({ x: e.cx + rnd(-.4, .4) * s, y: y + s * .95, vx: rnd(-.8, .8) * s, vy: -rnd(0, .5) * s, at: rnd(1.1, 1.6), life: rnd(.4, .8), r: rnd(.04, .1) * s, color: 'rgba(160,156,175,.7)', grav: s * .4 });
    return (t, fade, back) => {
      const up = clamp(t / .75);
      if (t < 1) {
        e.piece(1);
        g.save(); g.beginPath(); g.rect(x, y + s * (1 - up), s, s * up); g.clip(); e.piece(1, 0, 0, stone); g.restore();
        if (up < 1) e.line([[x + s * .1, y + s * (1 - up)], [x + s * .9, y + s * (1 - up)]], '#e8e6f2', s * .03);
        if (t > .8) e.line([[x + s * .5, y + s * .2], [x + s * .42, y + s * .45], [x + s * .56, y + s * .6], [x + s * .46, y + s * .85]], '#2f2b40', s * .025);
      } else {
        for (const q of tiles) {
          const a = Math.max(0, t - q.at), p = [[q.c / N, q.r / N], [(q.c + 1) / N, q.r / N], [(q.c + 1) / N, (q.r + 1) / N], [q.c / N, (q.r + 1) / N]];
          const fall = Math.min(a * a * s * 6, s * (1 - (q.r + 1) / N) + s * .02);
          e.shard(p, q.vx * Math.min(a, .35), fall, q.turn * Math.min(a, .25), 1 - (a - .3) * 2.5, stone);
        }
        e.piece(back);
      }
    };
  } },
  lightning: { dur: 1.9, tint: '#fff6b0', make(e) {
    const { s, cx, cy } = e;
    const bolt = (x0, y0, x1, y1, n, sway) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n + (i && i < n ? rnd(-sway, sway) : 0), y0 + (y1 - y0) * i / n]);
    const bolts = [bolt(cx + rnd(-s, s), -s / 2, cx, cy, 11, s * .5)];
    bolts.push(bolt(...bolts[0][5], cx + rnd(1.2, 2) * s, cy - s * rnd(.2, 1), 5, s * .25), bolt(...bolts[0][7], cx - rnd(1.2, 2) * s, cy, 5, s * .25));
    e.spark(40, '#fff6b0', 6, .5, 6, .28); e.spark(20, '#9c86ff', 4, .8, 0, .28); e.spark(26, '#242149', 2.4, 1.2, 8, .38, s / 11);
    return (t, fade, back) => {
      const a = t - .28;
      e.fill('#16143c', .5 * fade * clamp(t / .2));
      e.piece(a < 0 ? 1 : Math.max(1 - a / .3, back));
      if (a >= 0 && (a < .14 || a > .2 && a < .27 || a > .34 && a < .39)) {
        bolts.forEach((b, i) => [[s * .3, 'rgba(156,134,255,.45)'], [s * .12, '#fff6b0'], [s * .045, '#fff']].forEach(([w, c]) => e.line(b, c, w * (i ? .55 : 1))));
        if (a < .08) e.fill('#fff', .55);
      }
      if (a >= 0) e.glow(s * 1.8, '#fff6b0', .8 - a);
    };
  } },
  blackhole: { dur: 2.4, tint: '#6a4cf0', make(e) {
    const { g, s, x, y, cx, cy } = e;
    const dust = Array.from({ length: 46 }, () => ({ a: rnd(0, TAU), r: rnd(.7, 2.6), at: rnd(0, .9), c: ['#fff', '#c7baff', '#9c86ff', '#ffad1f'][Math.floor(rnd(0, 4))] }));
    e.spark(28, '#c7baff', 4.5, .7, 0, 1.55);
    return (t, fade, back) => {
      e.fill('#090518', .5 * clamp(t / .4) * fade);
      const size = clamp(t / .4) * (1 - clamp((t - 1.35) / .2)), pull = clamp((t - .35) / .9);
      e.glow(s * 1.5, '#9c86ff', .9 * size);
      for (let i = 0; i < 3; i++) { g.save(); g.strokeStyle = i ? '#9c86ff' : '#ffad1f'; g.globalAlpha = size * (1 - i * .25); g.lineWidth = s * .04; g.beginPath(); g.ellipse(cx, cy, s * (.55 + i * .12) * size, s * (.22 + i * .08) * size, 0, t * 7 + i * 2, t * 7 + i * 2 + 4.2); g.stroke(); g.restore(); }
      e.oval(cx, cy, s * .34 * size, s * .34 * size, '#05020c');
      if (pull < 1) { g.save(); g.translate(cx, cy); g.rotate(pull * pull * 9); g.scale(1 - pull, 1 - pull); g.translate(-cx, -cy); e.piece(1 - pull * pull * .6); g.restore(); }
      for (const d of dust) { const k = clamp((t - d.at) / .6); if (k <= 0 || k >= 1) continue; const r = d.r * s * (1 - k), a = d.a + k * 4; e.oval(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .7, s * .03, s * .03, d.c, k); }
      e.glow(s * 2.2, '#fff', t > 1.52 ? 1 - (t - 1.52) * 4 : 0);
      if (t > 1.5) e.piece(back);
    };
  } },
};

// Plays a finisher over `host`, on the square `box` = {x, y, size} in the host's own pixels.
// `king` is the image to destroy. With respawn off the king stays gone. Resolves when it is over.
export function finisher(host, kind, box, king, { still = false, respawn = true } = {}) {
  stop(host);
  const fx = F[kind];
  if (!fx) return Promise.resolve();
  const canvas = document.createElement('canvas'), W = host.clientWidth, H = host.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
  canvas.className = 'finish'; canvas.width = W * dpr; canvas.height = H * dpr;
  host.append(canvas);
  const g = canvas.getContext('2d'); g.scale(dpr, dpr);
  const bits = [], e = tools(g, box, king, W, H, bits), END = still ? .9 : fx.dur;
  // with reduced motion there is only a soft glow while the king fades out
  const draw = still ? (t, fade, back) => { e.glow(e.s * 1.3, fx.tint, .8 * fade); e.piece(1 - t / .4); e.piece(back); } : fx.make(e);
  e.art();                                                   // copy the king before hiding it
  if (!still) { host.style.setProperty('--quake', `${fx.hit ?? .28}s`); host.classList.add('quake'); }
  king?.classList.add('struck');

  return new Promise(resolve => {
    let start = null, frame = 0, done = false;
    const finish = () => {
      if (done) return;
      done = true; cancelAnimationFrame(frame); clearTimeout(timer);
      canvas.remove(); host.classList.remove('quake');
      if (respawn) king?.classList.remove('struck');
      if (running.get(host) === finish) running.delete(host);
      resolve();
    };
    const timer = setTimeout(finish, END * 1000 + 600);       // in case the tab is hidden
    running.set(host, finish);
    const tick = now => {
      start ??= now;
      const t = (now - start) / 1000, fade = clamp((END - t) / .35);
      g.clearRect(0, 0, W, H);
      draw(t, fade, respawn ? 1 - fade : 0);
      for (const p of bits) {
        const age = t - p.at;
        if (age < 0 || age > p.life) continue;
        g.save(); g.globalCompositeOperation = p.fire ? 'lighter' : 'source-over';
        g.globalAlpha = (1 - age / p.life) * (p.fire ? .75 : 1); g.fillStyle = p.color;
        const px = p.x + p.vx * age, py = p.y + p.vy * age + p.grav * age * age / 2, r = p.r * (p.fire ? 1 - age / p.life * .7 : 1);
        if (p.square) g.fillRect(px - r, py - r, r * 2, r * 2); else { g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill(); }
        g.restore();
      }
      if (t < END) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
  });
}

/* ---------- move trails ---------- */
export const TRAILS = { off: tr('No trail'), comet: tr('Comet'), ember: tr('Embers'), sparkle: tr('Stardust'), royal: tr('Royal'), frost: tr('Frost'), petals: tr('Petals'),
  bubbles: tr('Bubbles'), hoofprints: tr('Hoofprints'), arc: tr('Electric arc'), ink: tr('Ink brush'), pixels: tr('Pixels'), shadow: tr('Shadow'), notes: tr('Music notes'),
  constellation: tr('Constellation'), ...named(c => c.name) };
export const SPEEDS = { slow: tr('Slow'), normal: tr('Normal'), fast: tr('Fast') };
const LIFE = { slow: 1.3, normal: .65, fast: .35 };
// colors, how many marks, how big (share of a square), how far they stray
const STYLE = {
  comet: { colors: ['#6a4cf0', '#8f88c9'], size: (k, n) => .08 + .2 * k / n, spread: 0 },
  ember: { colors: ['#ff5a1f', '#ffad1f'], size: () => rnd(.1, .2) },
  sparkle: { colors: ['#fff', '#c7baff'], size: k => .1 + (k % 3) * .05 },
  royal: { colors: ['#ffad1f', '#ffe08a'], size: k => .1 + (k % 3) * .05 },
  frost: { colors: ['#fff', '#9fd8ff'], size: () => rnd(.17, .3), spread: .3 },
  petals: { colors: ['#ff8fb4', '#ffc2d6', '#e96a98'], size: () => rnd(.11, .19), spread: .3 },
  bubbles: { colors: ['#fff', '#bfe6ff'], size: () => rnd(.07, .2), spread: .34 },
  hoofprints: { colors: ['#242149'], size: () => .2, n: 7, spread: 0 },
  arc: { colors: ['#ffd23f'], size: () => .04, n: 6 },
  ink: { colors: ['#35346b'], size: k => .06 + .05 * (k % 2), n: 9 },
  pixels: { colors: ['#6a4cf0', '#ffad1f', '#c7baff', '#1f9d57'], size: () => rnd(.07, .13), n: 20, spread: .3 },
  shadow: { colors: ['transparent'], size: () => .47, n: 5, spread: 0 },
  notes: { colors: ['#6a4cf0', '#ffad1f', '#242149'], size: () => .22, n: 8, spread: .35 },
  constellation: { colors: ['#fff'], size: () => rnd(.06, .11), n: 7, spread: .5 },
};
// Leaves a short-lived trail along `points` (host pixels). Sits above the board and ignores taps.
export function trail(host, kind, points, size, { speed = 'normal', img } = {}) {
  const theme = kind?.startsWith(PREFIX) && kind.slice(PREFIX.length);
  if (theme && Live.living(theme)) { if (points.length > 1) Live.play(host, theme, points, size, LIFE[speed] || LIFE.normal); return; }
  if (kind?.startsWith(PREFIX)) return collectionTrail(host, kind.slice(PREFIX.length), points, size, LIFE[speed] || LIFE.normal);
  const style = STYLE[kind];
  if (!style || points.length < 2) return;
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0), n = style.n || 14, life = LIFE[speed] || LIFE.normal, spread = (style.spread ?? .14) * size;
  const marks = [];
  const add = (el, ms) => { el.style.animationDuration = `${life}s`; el.onanimationend = () => el.remove(); host.append(el); setTimeout(() => el.remove(), life * 1000 + ms + 400); };
  for (let k = 0; k < n; k++) {
    let d = total * (kind === 'hoofprints' ? (k + .5) / n : k / n), i = 0;
    while (d > lengths[i] && i < lengths.length - 1) d -= lengths[i++];
    const f = lengths[i] ? d / lengths[i] : 0, [a, b] = [points[i], points[i + 1]], angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const side = kind === 'hoofprints' ? (k % 2 ? 1 : -1) * size * .14 : 0;
    const px = a[0] + (b[0] - a[0]) * f + rnd(-.5, .5) * spread - Math.sin(angle) * side, py = a[1] + (b[1] - a[1]) * f + rnd(-.5, .5) * spread + Math.cos(angle) * side;
    const r = size * style.size(k, n), color = style.colors[k % style.colors.length], delay = k * life * 22;
    marks.push([px, py]);
    const dot = document.createElement('i');
    dot.className = `mtrail t-${kind}`;
    dot.style.cssText = `left:${px}px;top:${py}px;width:${r * 2}px;height:${r * 2}px;--c:${color};--turn:${angle + Math.PI / 2}rad;--drift:${rnd(-.4, .4) * size}px;animation-delay:${delay}ms;font-size:${r * 2.2}px`;
    if (kind === 'notes') dot.textContent = k % 2 ? '♪' : '♫';
    if (kind === 'shadow' && img) dot.style.backgroundImage = `url("${img}")`;
    add(dot, delay);
  }
  if (kind === 'arc' || kind === 'ink' || kind === 'constellation') {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', `mtrail-line t-${kind}`);
    let pts = points;
    if (kind === 'arc') pts = marks.flatMap((p, i) => (i ? [[(p[0] + marks[i - 1][0]) / 2 + rnd(-.22, .22) * size, (p[1] + marks[i - 1][1]) / 2 + rnd(-.22, .22) * size], p] : [p])).concat([points.at(-1)]);
    if (kind === 'constellation') pts = [...marks, points.at(-1)];
    const widths = { arc: [[.14, 'rgba(156,134,255,.6)'], [.05, '#fff6b0']], ink: [[.26, 'rgba(53,52,107,.55)'], [.1, '#242149']], constellation: [[.045, '#fff']] }[kind];
    for (const [w, c] of widths) {
      const line = document.createElementNS(NS, 'polyline');
      line.setAttribute('points', pts.map(p => p.join(',')).join(' '));
      line.style.cssText = `stroke:${c};stroke-width:${size * w}px`;
      svg.append(line);
    }
    add(svg, n * life * 22);
  }
}

// A collection's trail is drawn half a square at a time. Each stretch arrives after the one before it and moves
// in its own way (effects.css), so only finished pictures are moved about, never redrawn.
function collectionTrail(host, theme, points, size, life) {
  if (points.length < 2) return;
  const k = size / 62, pts = points.map(p => [p[0] / k, p[1] / k]).filter((p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1);
  const legs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, length: Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]) }));
  const total = legs.reduce((sum, l) => sum + l.length, 0), cuts = [];
  let d0 = 0;
  for (const leg of legs) {
    const n = Math.max(1, Math.round(leg.length / 31)), point = j => [0, 1].map(x => leg.a[x] + (leg.b[x] - leg.a[x]) * j / n);
    for (let j = 0; j < n; j++, d0 += leg.length / n) cuts.push({ a: point(j), b: point(j + 1), d0, t0: d0 / total, t1: (d0 + leg.length / n) / total });
  }
  const NS = 'http://www.w3.org/2000/svg', PAD = 44, ms = life * 1500;
  cuts.forEach((cut, i) => {
    const svg = document.createElementNS(NS, 'svg');
    const x = Math.min(cut.a[0], cut.b[0]) - PAD, y = Math.min(cut.a[1], cut.b[1]) - PAD;
    const w = Math.abs(cut.b[0] - cut.a[0]) + PAD * 2, h = Math.abs(cut.b[1] - cut.a[1]) + PAD * 2, delay = i / cuts.length * life * 420;
    svg.setAttribute('class', `mtrail-art t-${theme}`);
    svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    svg.style.cssText = `left:${x * k}px;top:${y * k}px;width:${w * k}px;height:${h * k}px;animation-duration:${ms}ms;animation-delay:${delay}ms;--u:${k}px`;
    svg.innerHTML = trailArt(theme, cut.a, cut.b, i === cuts.length - 1, { ...cut, i });
    svg.onanimationend = () => svg.remove();
    host.append(svg);
    setTimeout(() => svg.remove(), ms + delay + 400);
  });
}
