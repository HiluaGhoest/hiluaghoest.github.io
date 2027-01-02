// Finishers with a visible force: something arrives, does the deed and leaves.
// Each gets the drawing tools from effects.js and returns draw(time, fade, back). `hit` is when the board shakes.

import { mascot } from './art.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => v * v * (3 - 2 * v);
const out = v => 1 - (1 - v) ** 3;
const TAU = Math.PI * 2;

// a closed shape; a point of four numbers is a curve (control x, control y, x, y)
function blob(g, pts, fill, edge, w) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (edge && w) { g.strokeStyle = edge; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); }
}
const pill = (g, x, y, w, h, r, fill, edge, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = lw; g.stroke(); } };
// where something was dropped: a ring running out from the blow, and cracks in the board
function impact(e, a, color, size = 1) {
  const { g, cx, cy, s } = e;
  if (a < 0 || a > .6) return;
  const k = out(a / .6);
  g.save(); g.globalAlpha = 1 - a / .6; g.strokeStyle = color; g.lineWidth = s * .22 * (1 - k);
  g.beginPath(); g.ellipse(cx, cy + s * .2, s * 4.5 * k * size, s * 2.7 * k * size, 0, 0, TAU); g.stroke(); g.restore();
  if (a < .07) e.fill('#fff', .6);
}
const cracksFrom = e => {
  const { cx, cy, s } = e, list = [...Array(8)].map((_, i) => { let a = i * .8 + rnd(-.2, .2), x = cx, y = cy + s * .25; return [[x, y], ...[0, 1, 2].map(() => { a += rnd(-.5, .5); x += Math.cos(a) * s * .5; y += Math.sin(a) * s * .4; return [x, y]; })]; });
  return (grow, alpha, color = '#1c1433') => { if (grow > 0 && alpha > 0) { e.g.save(); e.g.globalAlpha = alpha; for (const c of list) e.line(c.slice(0, 1 + Math.ceil(grow * 3)), color, s * .05); e.g.restore(); } };
};


// The player's own coach as a picture a canvas can draw. Its colours come from the style sheets, so they are
// written onto each shape before it is taken off the page.
function portrait(smug) {
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-999px;top:0;width:120px';
  host.innerHTML = mascot(smug ? 'good' : 'idle', '', undefined, 'none');
  document.body.append(host);
  const svg = host.firstElementChild;
  if (smug) for (const brow of svg.querySelectorAll('.m-brow')) brow.style.display = 'block';
  for (const node of [...svg.querySelectorAll('*')]) {
    const st = getComputedStyle(node);
    if (st.display === 'none') { node.remove(); continue; }
    if (node.closest('defs')) continue;
    for (const p of ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'opacity']) node.style.setProperty(p, st.getPropertyValue(p));
  }
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', '240');
  svg.setAttribute('height', '256');
  const picture = new Image();
  picture.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  host.remove();
  return picture;
}

export const SCENES = {
  inferno: { dur: 2, tint: '#ff8a1f', hit: .58, make(e) {
    const { g, s, cx, cy, W, H } = e, DARK = '#2a0a12', RED = '#a8232f', DEEP = '#7c1626', BELLY = '#ffb43a';
    // it looks in from the nearer side, unless the king stands too close to that edge
    const near = cx < W / 2 ? -1 : 1, side = Math.min(cx, W - cx) >= s * 3 ? near : -near;
    const edge = side > 0 ? W : 0, dir = -side, up = cy < H / 2 ? 1 : -1;
    const mx = edge + dir * s * 2.25, my = cy + up * s * .9, aim = Math.atan2(cy - my, (cx - mx) * dir);
    // drawn facing right, mouth at (.7, .1); one unit is about a square and a half
    const head = (x, y, jaw, glow) => {
      g.save(); g.translate(x, y); g.scale(dir * s * 1.75, s * 1.75); g.rotate(aim * .8); g.translate(-.7, -.1);
      blob(g, [[-4, -.3], [-1.6, -.42, -.15, -.24], [-.05, .12], [-1.5, .55, -4, .55]], RED, DARK, .05);
      blob(g, [[-4, .3], [-1.5, .3, -.1, .06], [-.05, .14], [-1.5, .57, -4, .56]], BELLY, DARK, .03);
      for (const px of [-1.5, -1.05, -.6]) blob(g, [[px - .18, -.3], [px - .1, -.6], [px + .16, -.32]], BELLY, DARK, .04);
      blob(g, [[-.2, -.18], [-.75, -.62], [-.38, -.08]], BELLY, DARK, .05); blob(g, [[-.02, -.27], [-.38, -.78], [.08, -.24]], BELLY, DARK, .05);
      g.save(); g.rotate(jaw * .5); blob(g, [[-.18, .05], [.2, .34, .66, .16], [.5, .06], [.05, .05]], DEEP, DARK, .05); g.restore();
      g.save(); g.rotate(-jaw * .3); blob(g, [[-.3, .05], [-.28, -.34, .12, -.3], [.46, -.26, .74, -.05], [.76, .08, .6, .1], [.05, .09]], RED, DARK, .05);
      for (const t of [.22, .4]) blob(g, [[t, .09], [t + .05, .22], [t + .1, .09]], '#fff', DARK, .025);
      blob(g, [[-.02, -.17], [.16, -.2], [.18, -.07]], '#ffe66b', DARK, .03); blob(g, [[-.08, -.23], [.26, -.17], [.24, -.24]], DARK); g.restore();
      if (glow > 0) e.oval(.32, .08, .22 * glow, .15 * glow, '#fff3b0', glow * .9);
      g.restore();
    };
    return (t, fade, back) => {
      const peek = out(clamp((t - .04) / .32)), retreat = clamp((t - 1.2) / .32) ** 2;
      const breath = clamp((t - .56) / .08) * (1 - clamp((t - 1.08) / .12)), charred = clamp((t - .68) / .3), crumble = clamp((t - 1.12) / .55);
      e.fill('#14081e', .5 * clamp(t / .2) * fade);
      if (!crumble) {
        const shake = breath * Math.sin(t * 95) * s * .05;
        e.piece(1, shake, 0); e.piece(breath, shake, 0, '#ff8a1f'); e.piece(charred, shake, 0, '#1c1210');
      } else {
        const h = 1 - ease(clamp(crumble * 2));
        if (h > 0) { g.save(); g.beginPath(); g.rect(e.x - s, e.y + s * (1 - h), s * 3, s * h); g.clip(); e.piece(1, 0, 0, '#1c1210'); g.restore(); }
        e.oval(cx, e.y + s * .88, s * .38 * clamp(crumble * 2), s * .12 * clamp(crumble * 2), '#2b2230', fade);
        for (let i = 0; i < 38; i++) { const k = clamp(crumble * 1.5 - (i % 10) / 20); if (!k || k >= 1) continue;
          e.oval(cx + ((i * 37 % 19) / 19 - .5) * s * .8 + dir * s * 2.4 * k * k * (.5 + (i % 5) / 6), e.y + s * (.9 - (i * 13 % 17) / 24) - s * 1.1 * k * (i % 3) / 2, s * .055 * (1 - k), s * .045 * (1 - k), i % 7 ? '#3a2f3f' : '#ff8a1f', fade); }
        e.piece(back);
      }
      // in from the edge, a lean back to breathe in, then gone the way it came
      const inhale = Math.sin(clamp((t - .36) / .22) * Math.PI) * s * .35;
      const hx = mx - dir * (s * 5 * (1 - peek) + inhale + s * 5 * retreat), hy = my + Math.sin(t * 9) * s * .05;
      if (breath > 0) {
        const dx = cx - hx, dy = cy - hy, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
        for (const [col, wide, n] of [['#d81f2a', 1, 28], ['#ff8a1f', .72, 24], ['#ffd23f', .46, 20], ['#fff6c8', .22, 16]]) for (let i = 0; i < n; i++) {
          const f = (i / n + t * 3.4) % 1, reach = f * len * (1 + .14 * f) * clamp((t - .56) / .1), sway = Math.sin(i * 7.3 + t * 40) * s * .36 * f * wide;
          e.oval(hx + ux * reach - uy * sway, hy + uy * reach + ux * sway, s * (.09 + .34 * f) * wide, s * (.09 + .34 * f) * wide, col, breath * (1 - f * .35));
        }
        e.glow(s * 2.8, '#ff8a1f', .8 * breath);
      }
      if (retreat < 1) head(hx, hy, clamp((t - .46) / .1) * (1 - clamp((t - 1.1) / .1)), clamp((t - .38) / .16) * (1 - clamp((t - .58) / .08)));
    };
  } },

  // a war hammer comes down and the king flies apart
  shatter: { dur: 2.1, tint: '#c7baff', hit: .55, make(e) {
    const { g, s, cx, cy, W } = e, HIT = .55, dir = cx > W / 2 ? 1 : -1, cracks = cracksFrom(e);
    const rim = [[0, 0], [.34, 0], [.7, 0], [1, 0], [1, .5], [1, 1], [.62, 1], [.3, 1], [0, 1], [0, .55]];
    const shards = rim.map((p, i) => { const q = rim[(i + 1) % rim.length], mx = (p[0] + q[0]) / 2 - .5, my = (p[1] + q[1]) / 2 - .5; return { pts: [p, q, [.48, .52]], vx: mx * s * rnd(6, 11), vy: my * s * 5 - s * rnd(2, 5), spin: rnd(-12, 12) }; });
    e.spark(30, '#c7baff', 6, .8, 9, HIT); e.spark(24, '#fff', 4, .6, 4, HIT); e.spark(18, '#6b6488', 5, 1, 14, HIT, s / 9);
    return (t, fade, back) => {
      const a = t - HIT;
      e.fill('#120c28', .4 * clamp(t / .2) * fade);
      cracks(clamp(a / .12), fade);
      if (a < 0) e.piece(1, Math.sin(t * 90) * s * .05 * clamp((t - .25) / .3));
      else { for (const h of shards) e.shard(h.pts, h.vx * a, h.vy * a + s * 9 * a * a, h.spin * a, fade); e.piece(back); }
      // raised high, held a beat, then down
      const raise = ease(clamp(t / .36)), drop = clamp((t - .42) / .13) ** 3, lift = ease(clamp((t - .95) / .5));
      const swing = (.45 + raise * .85) * (1 - drop) + lift * 1.3;
      g.save(); g.globalAlpha = fade * clamp(t / .12) * (1 - clamp((t - 1.3) / .25));
      g.translate(cx + dir * s * 2.5, cy + s * .2); g.scale(dir, 1); g.rotate(swing);
      pill(g, -s * 2.5, -s * .13, s * 2.6, s * .26, s * .12, '#8a5a2b', '#3a2008', s * .05);
      for (const bx of [-.5, -.3]) pill(g, bx * s, -s * .15, s * .1, s * .3, s * .03, '#e2b23c');
      pill(g, -s * 3.15, -s * .8, s * 1.05, s * 1.6, s * .16, '#8f88c9', '#242149', s * .08);
      pill(g, -s * 3.15, -s * .8, s * 1.05, s * .32, s * .16, '#c7c2ee'); pill(g, -s * 3.15, -s * .22, s * 1.05, s * .44, 0, '#e2b23c', '#242149', s * .04);
      g.restore();
      impact(e, a, '#fff', 1.1);
    };
  } },
  // frost creeps over the whole board, and an ice fist breaks what it froze
  frozen: { dur: 2.3, tint: '#bfe6ff', hit: 1.05, make(e) {
    const { g, x, y, s, cx, cy, W, H } = e, HIT = 1.05, cracks = cracksFrom(e);
    const edge = [...Array(44)].map((_, i) => { const side = i % 4, f = rnd(0, 1); return { x: side === 0 ? f * W : side === 1 ? W : side === 2 ? f * W : 0, y: side === 0 ? 0 : side === 1 ? f * H : side === 2 ? H : f * H, len: rnd(.5, 1.5) * s, at: rnd(0, .35) }; });
    const tri = [[[0, 0], [.5, 0], [.45, .55]], [[.5, 0], [1, 0], [.45, .55]], [[1, 0], [1, .6], [.45, .55]], [[1, .6], [1, 1], [.45, .55]], [[1, 1], [.4, 1], [.45, .55]], [[.4, 1], [0, 1], [.45, .55]], [[0, 1], [0, .5], [.45, .55]], [[0, .5], [0, 0], [.45, .55]]];
    for (let i = 0; i < 60; i++) e.bit({ x: rnd(0, W), y: rnd(-H * .3, H), vx: rnd(-.6, .2) * s, vy: rnd(.6, 1.6) * s, at: rnd(0, .9), life: rnd(.8, 1.4), r: rnd(.02, .06) * s, color: '#fff' });
    e.spark(36, '#e6f6ff', 5, .9, 7, HIT);
    return (t, fade, back) => {
      const a = t - HIT, freeze = ease(clamp((t - .15) / .55));
      e.fill('#1d5c9a', .38 * clamp(t / .5) * fade);
      for (const f of edge) {
        const k = ease(clamp((t - f.at) / .45)), dx = cx - f.x, dy = cy - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, l = f.len * k;
        g.save(); g.globalAlpha = .55 * fade; blob(g, [[f.x - uy * s * .25, f.y + ux * s * .25], [f.x + ux * l, f.y + uy * l], [f.x + uy * s * .3, f.y - ux * s * .25]], '#dff4ff'); g.restore();
      }
      cracks(clamp((t - .7) / .35), a < 0 ? 1 : fade, '#e6f6ff');
      if (a < 0) {
        e.piece(1); e.piece(freeze, 0, 0, 'rgba(150,210,255,.75)');
        const h = s * 1.5 * freeze;
        blob(g, [[x - s * .12, y + s], [x - s * .18, y + s - h * .7], [x + s * .3, y + s - h], [x + s * .75, y + s - h * .85], [x + s * 1.18, y + s - h * .6], [x + s * 1.12, y + s]], 'rgba(190,235,255,.55)', '#fff', s * .06);
      } else {
        tri.forEach((p, i) => { const mx = (p[0][0] + p[1][0]) / 2 - .5, my = (p[0][1] + p[1][1]) / 2 - .5; e.shard(p, mx * a * s * 7, my * a * s * 5 + s * 7 * a * a, (i % 2 ? 6 : -6) * a, fade, 'rgba(190,230,255,.9)'); });
        e.piece(back);
      }
      // the fist drops out of the sky
      const down = clamp((t - .78) / .27) ** 2, up = ease(clamp((t - 1.4) / .45));
      if (t > .78 && up < 1) {
        const fy = cy - s * 6 * (1 - down) - s * 6 * up - s * .25;
        g.save(); g.translate(cx, fy); g.globalAlpha = fade;
        pill(g, -s * .62, -s * 5, s * 1.24, s * 4.2, s * .3, '#8fd0f5', '#1f4f8c', s * .08);
        pill(g, -s * .95, -s * 1.25, s * 1.9, s * 1.4, s * .36, '#bfe8ff', '#1f4f8c', s * .09);
        for (let i = 0; i < 4; i++) pill(g, -s * .93 + i * s * .47, -s * .25, s * .44, s * .66, s * .2, '#dff4ff', '#1f4f8c', s * .06);
        blob(g, [[-s * .5, -s * 1.2], [-s * .25, -s * .7], [-s * .6, -s * .45]], '#fff');
        g.restore();
      }
      impact(e, a, '#dff4ff', 1.2);
    };
  } },
  // two cuts, held like a frame from an anime, and only then does he fall apart
  blade: { dur: 1.6, tint: '#fff', hit: .74, make(e) {
    const { g, s, x, y, cx, cy, W, H } = e, CUT1 = .24, CUT2 = .36, SPLIT = .74, L = s * 7;
    const rays = [...Array(34)].map((_, i) => ({ a: i * TAU / 34 + rnd(-.07, .07), r: rnd(1.6, 3), w: rnd(.02, .055) }));
    e.spark(26, '#fff', 7, .45, 3, SPLIT); e.spark(20, '#d84232', 5, .6, 8, SPLIT);
    // a cut: thin at both ends, thick in the middle, drawn across the whole board
    const cut = (angle, k, thick, color, edge) => {
      if (k <= 0 || thick <= 0) return;
      g.save(); g.translate(cx, cy); g.rotate(angle);
      const end = -L + 2 * L * k, mid = (end - L) / 2, half = s * thick;
      if (edge) blob(g, [[-L, 0], [mid, -half * 1.8, end, 0], [mid, half * 1.8, -L, 0]], edge);
      blob(g, [[-L, 0], [mid, -half, end, 0], [mid, half, -L, 0]], color);
      g.restore();
    };
    const speed = (color, alpha) => { for (const r of rays) { g.save(); g.globalAlpha = alpha; g.translate(cx, cy); g.rotate(r.a); blob(g, [[s * r.r, 0], [s * 8, -s * r.w * 4], [s * 8, s * r.w * 4]], color); g.restore(); } };
    const A = .62, B = -.62;
    return (t, fade, back) => {
      const first = t >= CUT1 && t < CUT2, second = t >= CUT2 && t < CUT2 + .13;
      if (first) { e.fill('#fff', 1); speed('#17132e', 1); e.piece(1, 0, 0, '#17132e'); cut(A, clamp((t - CUT1) / .05), .42, '#17132e', '#d84232'); return; }
      if (second) { e.fill('#0d0818', 1); speed('#fff', .9); e.piece(1, 0, 0, '#fff'); cut(A, 1, .14, '#fff'); cut(B, clamp((t - CUT2) / .05), .42, '#fff', '#d84232'); return; }
      e.fill('#120c28', .55 * clamp(t / .15) * fade);
      const a = t - SPLIT;
      if (a < 0) {
        e.piece(1, t > CUT2 ? 0 : Math.sin(t * 90) * s * .03);
        // the held breath: both cuts stay, closing to hairlines
        if (t > CUT2) { const thin = Math.max(.035, .16 * (1 - clamp((t - .49) / .18))); cut(A, 1, thin, '#fff', '#d84232'); cut(B, 1, thin, '#fff', '#d84232'); }
        return;
      }
      const k = (a * 2.4 + a * a * 5) * s;
      for (const [pts, dx, dy, turn] of [[[[0, 0], [1, 0], [.5, .5]], 0, -1, -2], [[[1, 0], [1, 1], [.5, .5]], 1, 0, 3], [[[1, 1], [0, 1], [.5, .5]], 0, 1, 2], [[[0, 1], [0, 0], [.5, .5]], -1, 0, -3]])
        e.shard(pts, dx * k, dy * k + a * a * s * 3, turn * a, 1 - a * 1.5);
      e.piece(back);
      cut(A, 1, .5 * (1 - a / .2), '#fff', '#d84232'); cut(B, 1, .5 * (1 - a / .2), '#fff', '#d84232');
      if (a < .06) e.fill('#fff', .35);
    };
  } },
  // a burning rock falls out of the sky and leaves a crater
  meteor: { dur: 1.7, tint: '#ff8a1f', hit: .3, make(e) {
    const { g, s, cx, cy, W } = e, HIT = .3, dir = cx > W / 2 ? 1 : -1, cracks = cracksFrom(e);
    e.spark(40, '#ff8a1f', 7, 1, 8, HIT); e.spark(26, '#ffc21f', 5, .8, 6, HIT); e.spark(26, '#6b5446', 5, 1.2, 12, HIT, s / 7);
    const rock = [[0, -1], [.7, -.72], [1, -.05], [.72, .74], [-.05, 1], [-.78, .65], [-1, -.1], [-.62, -.76]];
    return (t, fade, back) => {
      const a = t - HIT;
      e.fill('#1a0b14', .45 * clamp(t / .25) * fade);
      cracks(clamp(a / .15), fade, '#ff7a1f');
      if (a < 0) {
        const drop = Math.max(s * 1.2, Math.min(cy, s * 6.5)), k = clamp((t - .1) / (HIT - .1)) ** 2, mx = cx - dir * s * 6.5 * (1 - k), my = cy - drop * (1 - k), r = s * (.6 + .75 * k);
        g.save(); g.strokeStyle = '#ff3b1f'; g.lineWidth = s * .07; g.globalAlpha = .5 + .5 * Math.sin(t * 30); g.beginPath(); g.ellipse(cx, cy + s * .2, s * (1.5 - k), s * (.9 - k * .6), 0, 0, TAU); g.stroke(); g.restore();
        e.oval(cx, cy + s * .25, s * .9 * k, s * .4 * k, '#000', .45);
        e.piece(1, Math.sin(t * 70) * s * .04 * k);
        for (let i = 9; i > 0; i--) e.oval(mx - dir * i * s * .36, my - i * s * .36 * drop / (s * 6.5), r * (1 - i * .075), r * (1 - i * .075), i > 5 ? '#d8261f' : i > 2 ? '#ff8a1f' : '#ffd23f', 1 - i * .09);
        g.save(); g.translate(mx, my); g.rotate(t * 5); blob(g, rock.map(([px, py]) => [px * r, py * r]), '#4a2f2a', '#ffb43a', s * .09);
        for (const [px, py, cr] of [[-.35, -.3, .24], [.3, .15, .3], [-.2, .45, .15]]) e.oval(px * r, py * r, cr * r, cr * r, '#2c1a18'); g.restore();
      } else {
        e.oval(cx, cy + s * .2, s * 1.05, s * .55, '#2a1a20', .9 * fade); e.oval(cx, cy + s * .22, s * .72, s * .34, '#ff5a1f', clamp(1.4 - a) * .85 * fade); e.oval(cx, cy + s * .22, s * .4, s * .18, '#ffd23f', clamp(1 - a) * fade);
        // a mushroom of smoke
        for (let i = 0; i < 9; i++) { const k = clamp(a / .9), px = cx + Math.cos(i * 2.4) * s * .8 * out(k), py = cy - s * (2.2 * out(k) + Math.sin(i * 1.7) * .35); e.oval(px, py, s * (.3 + .35 * k), s * (.26 + .3 * k), i % 2 ? '#4a3a48' : '#2f2434', (1 - k) * .9); }
        e.glow(s * 4, '#ffd27a', 1 - a * 2);
        e.piece(back);
        impact(e, a, '#ffe7c2', 1.4);
      }
    };
  } },
  // an eight-bit ship drops in and blasts him into blocks
  pixel: { dur: 2.1, tint: '#9c86ff', hit: .55, make(e) {
    const { g, x, y, s, cx, cy, H } = e, N = 7, HIT = .55, up = cy < H / 2 ? 1 : -1;
    const cells = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) cells.push({ r, c, at: HIT + Math.hypot(c - 3, r - 3) * .025, vx: (c - 3 + rnd(-.8, .8)) * s * 1.1, vy: (r - 4 + rnd(-1, .5)) * s * .9 });
    const ship = ['....11....', '...1221...', '..122221..', '.12233221.', '1222222221', '1421421421', '1.1....1.1'], colors = { 1: '#242149', 2: '#9c86ff', 3: '#7dffe0', 4: '#ffad1f' };
    const block = (px, py, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(px), Math.round(py), Math.ceil(w), Math.ceil(h)); };
    for (let i = 0; i < 44; i++) e.bit({ x: cx, y: cy, vx: rnd(-5, 5) * s, vy: rnd(-5, 5) * s, at: HIT, life: rnd(.4, .9), r: s * rnd(.05, .11), color: ['#6a4cf0', '#ffad1f', '#c7baff', '#7dffe0'][i % 4], square: true });
    return (t, fade, back) => {
      e.fill('#0c0826', .55 * clamp(t / .2) * fade);
      // scanning lines over the whole board
      g.save(); g.globalAlpha = .18 * fade; for (let i = 0; i < 26; i++) block(0, (i * s * .33 + t * s * 2) % H, e.W, 2, '#7dffe0'); g.restore();
      const src = e.art(), w = src.width / N, d = s / N, a = t - HIT;
      if (a < 0) e.piece(1, t > .36 ? Math.round(Math.sin(t * 90)) * s * .06 : 0);
      else for (const q of cells) {
        const b = Math.max(0, t - q.at), px = x + q.c * d + q.vx * b, py = y + q.r * d + q.vy * b + s * 4 * b * b;
        g.save(); g.globalAlpha = clamp(1.2 - b) * fade;
        g.drawImage(src, q.c * w, q.r * w, w, w, px, py, d * 1.4, d * 1.4);
        if (b > .04 && (q.r + q.c) % 2 === 0) block(px, py, d * 1.4, d * 1.4, ['#6a4cf0', '#ffad1f', '#c7baff'][q.c % 3]);
        g.restore();
      }
      if (t > HIT) e.piece(back);
      const come = ease(clamp(t / .3)), go = ease(clamp((t - 1.05) / .45)), p = s * .3;
      const sx = cx - p * 5 + Math.round(Math.sin(t * 6) * 2) * p * .5 + s * 6 * go, sy = cy + up * s * 2.2 - p * 3.5 + up * s * 5 * (1 - come);
      g.save(); g.globalAlpha = fade;
      ship.forEach((row, r) => [...row].forEach((ch, c) => { if (colors[ch]) block(sx + c * p, sy + r * p, p, p, colors[ch]); }));
      g.restore();
      // three shots
      for (let i = 0; i < 3; i++) {
        const k = (t - .3 - i * .09) / .1;
        if (k > 0 && k < 1) { const from = sy + (up > 0 ? 0 : p * 7), ly = from + (cy - from) * k; block(cx - p * .6, ly - p, p * 1.2, p * 2.4, '#ffd23f'); block(cx - p * .25, ly - p, p * .5, p * 2.4, '#fff'); }
      }
      if (a >= 0 && a < .45) for (let i = 0; i < 16; i++) { const ang = i * TAU / 16, r = s * 3.2 * out(a / .45); block(cx + Math.cos(ang) * r - p / 2, cy + Math.sin(ang) * r - p / 2, p * (1 - a * 2), p * (1 - a * 2), i % 2 ? '#fff' : '#ffad1f'); }
      if (a >= 0 && a < .06) e.fill('#fff', .6);
    };
  } },
  // a cursor grabs him and flings him into the bin, breaking up as he goes
  deleted: { dur: 1.35, tint: '#1f9d57', hit: .66, make(e) {
    const { g, x, y, s, cx, cy, W, H } = e, dir = cx > W / 2 ? -1 : 1, up = cy < H / 2 ? 1 : -1;
    const bx = cx + dir * s * 1.9, by = cy + up * s * 1.5;
    e.spark(18, '#7dffb8', 3, .4, 6, .64);
    const cursor = (px, py, press) => { g.save(); g.translate(px, py); g.scale(s * (.62 - press * .08), s * (.62 - press * .08)); blob(g, [[0, 0], [0, 1.5], [.36, 1.16], [.62, 1.76], [.92, 1.63], [.66, 1.05], [1.16, 1.02]], '#fff', '#17132e', .13); g.restore(); };
    const bin = (open, squash) => {
      g.save(); g.translate(bx, by + s * .5); g.scale(s * .62 * (1 + squash * .3), s * .62 * (1 - squash * .3));
      blob(g, [[-.75, -1.3], [.75, -1.3], [.58, 0], [-.58, 0]], '#2fbf78', '#0b3d25', .11);
      for (const lx of [-.34, 0, .34]) e.line([[lx, -1.08], [lx * .82, -.22]], '#0b3d25', .13);
      g.translate(-.85, -1.32); g.rotate(-open * 1.1); pill(g, 0, -.22, 1.7, .26, .1, '#52d997', '#0b3d25', .11);
      g.restore();
    };
    // him, torn into slices with a green and a violet ghost, wherever he is
    const glitched = (px, py, scale, amount, t) => {
      const N = 8, h = s / N, seed = Math.floor(t * 30);
      g.save(); g.translate(px, py); g.scale(scale, scale);
      for (const [color, off, alpha] of [['#2fe08a', -.13, .7], ['#9c86ff', .13, .7], ['', 0, 1]]) {
        const src = e.art(color || undefined), sh = src.height / N;
        g.globalAlpha = color ? alpha * amount : 1;
        for (let i = 0; i < N; i++) {
          const jolt = ((i * 7 + seed * 5) % 9 < 3 ? ((i + seed) % 2 ? .22 : -.22) : 0) * amount;
          g.drawImage(src, 0, i * sh, src.width, sh, -s / 2 + (off * amount + jolt) * s, -s / 2 + i * h, s, h + .5);
        }
      }
      g.restore();
    };
    return (t, fade, back) => {
      e.fill('#04140c', .45 * clamp(t / .1) * fade);
      const come = out(clamp(t / .14)), drag = ease(clamp((t - .24) / .3)), fall = clamp((t - .54) / .1), squash = Math.sin(clamp((t - .64) / .16) * Math.PI);
      g.save(); g.globalAlpha = fade * clamp(t / .08); bin(clamp((t - .28) / .12) * (1 - clamp((t - .63) / .05)), squash); g.restore();
      const kx = cx + (bx - cx) * drag, ky = cy + (by - s * .75 - cy) * drag - Math.sin(drag * Math.PI) * s * .7;
      if (fall < 1) {
        const y2 = ky + s * .7 * fall * fall, sc = 1 - fall * .75, amount = clamp((t - .15) / .06);
        // afterimages trail behind the drag
        if (drag > 0 && drag < 1) for (let i = 3; i > 0; i--) { const d = ease(clamp((t - .24 - i * .025) / .3)); e.piece(.22 * (4 - i) / 3, (bx - cx) * d, (by - s * .75 - cy) * d - Math.sin(d * Math.PI) * s * .7, '#2fe08a'); }
        glitched(kx, y2, sc, amount, t);
        if (t > .16) { const half = s * .6 * sc; g.save(); g.setLineDash([s * .14, s * .09]); g.lineDashOffset = -t * s * 3; g.lineWidth = s * .05; g.strokeStyle = '#7dffb8'; g.strokeRect(kx - half, y2 - half, half * 2, half * 2); g.restore(); }
      }
      if (t > .64) e.piece(back);
      const leave = clamp((t - .58) / .2) ** 2;
      const px = t < .24 ? cx + dir * s * 3 * (1 - come) : kx + dir * s * 5 * leave, py = t < .24 ? cy + up * s * 3 * (1 - come) : ky + up * s * 5 * leave;
      if (leave < 1) { g.save(); g.globalAlpha = fade; cursor(px + s * .06, py + s * .06, t > .16 && t < .56 ? 1 : 0); g.restore(); }
      impact(e, t - .66, '#7dffb8', .45);
    };
  } },
  // one sweep of the reaper's scythe: his ghost drifts off and the rest is dust
  graveyard: { dur: 1.9, tint: '#6a4cf0', hit: .34, make(e) {
    const { g, x, y, s, cx, cy, W, H } = e, HIT = .34, dir = cx > W / 2 ? 1 : -1;
    const scythe = (turn, alpha) => {
      if (alpha <= 0) return;
      g.save(); g.globalAlpha = alpha; g.translate(cx + dir * s * 2.1, Math.max(cy + s * .9, s * 3.1)); g.scale(dir * s * .85, s * .85); g.rotate(turn);
      pill(g, -.11, -3.2, .22, 3.9, .1, '#4a3428', '#160d08', .07);
      for (const ry of [-.5, .1]) pill(g, -.14, ry, .28, .16, .04, '#8f79ff');
      blob(g, [[.12, -3.3], [-1.6, -3.9, -2.9, -1.9], [-1.7, -3.0, .1, -2.65]], '#d9d6f5', '#242149', .09);
      e.line([[-.2, -3.35], [-1.35, -3.35], [-2.35, -2.65]], '#fff', .09);
      pill(g, -.2, -3.45, .45, .42, .14, '#6a4cf0', '#242149', .07);
      g.restore();
    };
    // the crescent it leaves in the air, around the king
    const arc = (k, thick, color, alpha) => {
      if (alpha <= 0 || k <= 0) return;
      g.save(); g.globalAlpha = alpha; g.translate(cx, cy); g.scale(dir * s, s); g.rotate(-.25);
      const from = -.5, to = from - 4.1 * k, N = 22;
      const at = (i, r) => { const q = from + (to - from) * i / N; return [Math.cos(q) * r, Math.sin(q) * r * .62]; };
      blob(g, [...Array(N + 1)].map((_, i) => at(i, 2.4 + thick * Math.sin(Math.PI * i / N))).concat([...Array(N + 1)].map((_, i) => at(N - i, 2.4 - thick * .25 * Math.sin(Math.PI * (N - i) / N)))), color);
      g.restore();
    };
    for (let i = 0; i < 44; i++) e.bit({ x: cx + rnd(-.45, .45) * s, y: y + s * rnd(.1, .95), vx: dir * -rnd(.2, 1.8) * s, vy: rnd(-.4, .7) * s, grav: s, at: rnd(.72, 1.15), life: rnd(.4, .8), r: rnd(.03, .09) * s, color: i % 5 ? '#6d6788' : '#c7baff', square: i % 2 === 0 });
    return (t, fade, back) => {
      const a = t - HIT;
      // the held frame: everything black but him and the blade
      if (a >= 0 && a < .13) {
        e.fill('#07040f', 1);
        arc(1, .75, '#6a4cf0', 1); arc(1, .42, '#fff', 1);
        e.piece(1, 0, 0, '#fff');
        e.line([[cx - s * 1.5, cy - dir * s * .5], [cx + s * 1.5, cy + dir * s * .5]], '#d84232', s * .09);
        return;
      }
      e.fill('#0d0722', .6 * clamp(t / .18) * fade);
      e.glow(s * 2, '#6a4cf0', .6 * clamp(t / .18) * fade * (1 - clamp(a / 1)));
      if (a < 0) {
        e.piece(1, t > .12 ? Math.sin(t * 80) * s * .025 : 0);
        scythe(.3 + ease(clamp(t / .24)) * .8 - clamp((t - .27) / .07) ** 2 * 1.4, clamp(t / .1));
        return;
      }
      // the body greys, then breaks down from the top
      const dust = ease(clamp((t - .72) / .5));
      if (dust < 1) { g.save(); g.beginPath(); g.rect(x - s, y + s * dust, s * 3, s * (1 - dust)); g.clip(); e.piece(1); e.piece(clamp((a - .13) / .25), 0, 0, '#6d6788'); g.restore(); }
      e.oval(cx, y + s * .9, s * .4 * dust, s * .12 * dust, '#4a4560', fade);
      // the ghost rises out of it, swaying
      const rise = clamp((t - .62) / 1);
      if (rise > 0 && rise < 1) {
        const lift = Math.max(s * .7, Math.min(s * 2.8, cy - s * .5)), gx = Math.sin(rise * 9) * s * .35 * rise, gy = -out(rise) * lift, alpha = Math.min(1, rise * 5) * (1 - clamp((rise - .6) / .4)) * fade;
        e.glow(s * 1.3, '#9fffe0', .7 * alpha, cx + gx, cy + gy);
        for (let i = 3; i > 0; i--) { const q = Math.max(0, rise - i * .045); e.piece(alpha * .18, Math.sin(q * 9) * s * .35 * q, -out(q) * lift, '#7dffd0'); }
        g.save(); g.translate(cx + gx, cy + gy); g.scale(1 + rise * .25, 1 + rise * .25); g.translate(-cx, -cy); e.piece(alpha * .85, 0, 0, '#d9fff2'); g.restore();
      }
      arc(1, .42 * (1 - clamp((a - .13) / .25)), '#fff', 1 - clamp((a - .13) / .25));
      scythe(-1.1 - ease(clamp((a - .13) / .3)) * .5, fade * (1 - clamp((a - .25) / .3)));
      e.piece(back);
    };
  } },
  // his subjects rise up: pawns storm in, pull him down and crown their own
  dethroned: { dur: 2.4, tint: '#ffad1f', hit: 1.3, make(e) {
    const { g, x, y, s, cx, cy, W, H } = e, floor = y + s * .92;
    const mob = [...Array(8)].map((_, i) => { const left = i % 2 === 0; return { from: left ? -s : W + s, to: cx + (left ? -1 : 1) * s * (.75 + (i >> 1) * .52), y: floor + s * ((i >> 1) % 2 ? .3 : -.05), at: (i >> 1) * .06 }; });
    const pawn = (px, py, k, cheer) => {
      g.save(); g.translate(px, py); g.scale(s * k, s * k);
      blob(g, [[-.4, 0], [-.38, -.18], [-.16, -.24, -.14, -.6], [.14, -.6], [.16, -.24, .38, -.18], [.4, 0]], '#ffcf8a', '#4a2208', .07);
      pill(g, -.24, -.68, .48, .13, .06, '#ffcf8a', '#4a2208', .06);
      g.beginPath(); g.arc(0, -.9, .27, 0, TAU); g.fillStyle = '#ffcf8a'; g.fill(); g.lineWidth = .07; g.strokeStyle = '#4a2208'; g.stroke();
      g.fillStyle = '#4a2208'; g.fillRect(-.14, -.93, .08, .09); g.fillRect(.06, -.93, .08, .09);
      e.line([[-.2, -1.04], [-.06, -.97]], '#4a2208', .05); e.line([[.2, -1.04], [.06, -.97]], '#4a2208', .05);
      if (cheer) e.line([[.25, -.35], [.62, -.85]], '#8a5a2b', .09), blob(g, [[.52, -.9], [.62, -1.16], [.76, -.86]], '#c7c2ee', '#4a2208', .05);
      g.restore();
    };
    const crown = (dx, dy, turn, k) => { g.save(); g.translate(dx, dy); g.rotate(turn); g.scale(s * k, s * k); blob(g, [[-.34, .14], [-.42, -.26], [-.17, -.06], [0, -.36], [.17, -.06], [.42, -.26], [.34, .14]], '#ffc21f', '#8a5600', .06); g.restore(); };
    e.spark(24, '#ffe08a', 4, .7, 5, .6, s / 14);
    for (let i = 0; i < 34; i++) e.bit({ x: cx + rnd(-.2, 1.2) * s, y: floor, vx: rnd(-1.5, 2.5) * s, vy: -rnd(.1, 1.2) * s, at: 1.3, life: rnd(.5, .9), r: rnd(.08, .17) * s, color: '#d9c9a8' });
    return (t, fade, back) => {
      e.fill('#1c0f10', .45 * clamp(t / .2) * fade);
      // torchlight from below
      e.glow(W * .7, '#ff8a1f', .35 * fade * (1 + Math.sin(t * 25) * .15), cx, H);
      const fell = clamp((t - .95) / .35), turn = fell * fell * Math.PI / 2;
      if (t < 1.8) { g.save(); g.translate(x + s * .75, floor); g.rotate(turn); g.translate(-(x + s * .75), -floor); e.piece(1 - clamp((t - 1.55) / .25), t > .45 && t < .95 ? Math.sin(t * 60) * s * .04 : 0); g.restore(); }
      // ropes pull him over
      if (t > .6 && t < 1.35) for (const dx of [1.4, 2]) e.line([[cx, cy - s * .15], [cx + s * dx, floor - s * .55]], '#8a5a2b', s * .07);
      e.piece(back);
      for (const p of mob) {
        const k = out(clamp((t - p.at) / .48)), hop = k < 1 ? Math.abs(Math.sin(k * 12)) * s * .3 : t > 1.35 ? Math.abs(Math.sin(t * 13 + p.to)) * s * .35 : 0;
        g.save(); g.globalAlpha = fade; pawn(p.from + (p.to - p.from) * k, p.y - hop, .75, true); g.restore();
      }
      const a = t - .6;
      g.save(); g.globalAlpha = fade;
      if (a < 0) crown(cx, y - s * .05, Math.sin(t * 30) * .12 * clamp((t - .35) / .2), clamp(t / .2));
      else if (t < 1.45) { const k = clamp(a / .85); crown(cx - s * 1.27 * k, y - s * .05 - Math.sin(k * Math.PI) * s * 2.6 + (floor - s * 1.2 - y) * k, -k * TAU * 2, 1); }
      else { const hop = Math.abs(Math.sin(t * 13 + cx - s * .75)) * s * .35, k = out(clamp((t - 1.45) / .2)); crown(cx - s * 1.27, floor - s * 1.2 - hop, 0, 1 + .25 * Math.sin(k * Math.PI));
        for (let i = 0; i < 6; i++) { const a2 = i * 1.05 + t * 3; e.oval(cx - s * 1.27 + Math.cos(a2) * s * .6 * k, floor - s * 1.25 - hop + Math.sin(a2) * s * .35 * k, s * .06, s * .06, '#fff6b0', 1 - clamp((t - 1.8) / .3)); } }
      g.restore();
      impact(e, t - 1.3, '#ffe7c2', .8);
    };
  } },
  // the coach leans in, flicks him off the board and looks pleased about it (kept under its first name, stampede)
  stampede: { dur: 1.35, tint: '#6a4cf0', hit: .46, make(e) {
    const { g, s, cx, cy, W } = e, HIT = .46, side = cx < W / 2 ? -1 : 1;
    const calm = portrait(false), smug = portrait(true), wide = s * 2.5, tall = wide * 128 / 120;
    e.spark(16, '#ffe08a', 5, .45, 5, HIT, s / 12);
    return (t, fade, back) => {
      const a = t - HIT;
      e.fill('#120c28', .35 * clamp(t / .15) * fade);
      // the king, then the king leaving
      if (a < 0) e.piece(1, t > .28 ? Math.sin(t * 90) * s * .02 : 0);
      else {
        const dx = -side * a * s * 13, dy = -a * s * 9 + a * a * s * 12;
        for (let i = 3; i > 0; i--) { const b = Math.max(0, a - i * .025); e.piece(.18 * (4 - i) * (a < .35 ? 1 : 0), -side * b * s * 13, -b * s * 9 + b * b * s * 12); }
        g.save(); g.translate(cx + dx, cy + dy); g.rotate(-side * a * 22); g.translate(-cx, -cy); e.piece(1 - clamp((a - .35) / .15)); g.restore();
        e.piece(back);
      }
      // coach: slides in, draws back, snaps forward, holds the look, slides out
      const come = out(clamp(t / .22)), wind = ease(clamp((t - .24) / .14)), snap = clamp((t - .39) / .07), settle = ease(clamp((t - .58) / .18)), leave = clamp((t - 1.08) / .24) ** 2;
      const away = s * 5 * (1 - come) + s * .55 * wind * (1 - snap) - s * .25 * snap * (1 - settle) + s * 5 * leave;
      const tilt = .38 * wind * (1 - snap) - .3 * snap * (1 - settle) + .12 * settle;
      const face = a > .14 ? smug : calm;
      if (face.complete && face.naturalWidth) {
        g.save(); g.globalAlpha = fade;
        g.translate(cx + side * (s * 1.5 + away), cy + s * .75); g.scale(side, 1); g.rotate(tilt);
        g.drawImage(face, -wide * .48, -tall * .86, wide, tall);
        g.restore();
      }
      // the flick itself
      if (a >= 0 && a < .18) {
        const k = out(a / .18), px = cx + side * s * .35, py = cy - s * .05;
        g.save(); g.globalAlpha = 1 - a / .18; g.translate(px, py); g.rotate(a * 6);
        blob(g, [...Array(16)].map((_, i) => { const r = s * (i % 2 ? .25 : 1.15) * (.4 + k), q = i * TAU / 16; return [Math.cos(q) * r, Math.sin(q) * r]; }), '#fff6b0', '#ffad1f', s * .07);
        g.restore();
        if (a < .05) e.fill('#fff', .3);
      }
    };
  } },
};
