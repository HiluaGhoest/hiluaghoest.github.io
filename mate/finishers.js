// Finishers with a visible force: something arrives, does the deed and leaves.
// Each gets the drawing tools from effects.js and returns draw(time, fade, back). `hit` is when the board shakes.

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = v => Math.max(0, Math.min(1, v));
const ease = v => v * v * (3 - 2 * v);
const out = v => 1 - (1 - v) ** 3;
const TAU = Math.PI * 2;
const HORSE = 'M22 92c2-14 8-22 18-30-8 3-14 8-20 7-6 0-10-5-9-10l22-27c3-5 5-9 4-17 6 2 10 5 12 9 20 1 37 18 37 43 0 10-3 17-5 25z';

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

export const SCENES = {
  inferno: { dur: 2.1, tint: '#ff8a1f', hit: .74, make(e) {
    const { g, s, cx, cy, W, H } = e, dir = cx < W / 2 ? -1 : 1, up = cy < H / 2 ? 1 : -1;
    const ease = v => v * v * (3 - 2 * v), DARK = '#2a0a12', RED = '#a8232f', DEEP = '#7c1626', BELLY = '#ffb43a';
    // where the dragon hovers, and the angle from there to the king
    const hx = cx - dir * s * 1.45, hy = cy + up * s * 1.5, aim = Math.atan2(cy - hy, (cx - hx) * dir);
    const blob = (pts, fill, w = .06) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) pts[i].length > 2 ? g.quadraticCurveTo(...pts[i]) : g.lineTo(...pts[i]); g.closePath(); g.fillStyle = fill; g.fill(); if (w) { g.strokeStyle = DARK; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } };
    const wing = (flap, fill, ox) => { g.save(); g.translate(ox, -.15); g.rotate(flap);
      blob([[0, 0], [-.25, -.95, .15, -1.55], [-.45, -1.1, -.75, -1.35], [-.7, -.85, -1.25, -.9], [-.95, -.5, -1.4, -.25], [-.7, -.2, -.35, .1]], fill);
      g.strokeStyle = DARK; g.lineWidth = .05; for (const [x, y] of [[-.75, -1.35], [-1.25, -.9]]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-.15, -.9, .12, -1.45); g.quadraticCurveTo(-.3, -.8, x, y); g.stroke(); } g.restore(); };
    // drawn facing right, mouth at (0, 0); one unit is a square
    const dragon = (x, y, flap, jaw, glow) => {
      g.save(); g.translate(x, y); g.scale(s * dir * .95, s * .95); g.rotate(aim * .8); g.translate(-.12, 0);
      g.save(); g.translate(-1.25, .05);
      wing(flap - .15, DEEP, .25);
      blob([[-.5, .15], [-1.5, .75, -2.05, .15], [-2.15, -.05, -1.98, -.22], [-1.9, .05, -1.75, .1], [-1.35, .4, -.45, -.2]], RED);
      blob([[-2.05, .0], [-2.3, -.35], [-1.9, -.28]], BELLY);
      blob([[-.65, -.05], [-.45, -.55, .25, -.3], [.6, -.2, .65, -.42], [.75, -.55, 1.0, -.42], [1.05, .0, .8, -.08], [.65, .45, .1, .45], [-.55, .5, -.65, -.05]], RED);
      blob([[-.45, .18], [.1, .55, .55, .2], [.75, -.02, .92, -.12], [.6, .38, .15, .42], [-.25, .45, -.45, .18]], BELLY, .03);
      for (const [px, py] of [[-.55, -.32], [-.2, -.45], [.15, -.4]]) blob([[px - .16, py + .12], [px - .06, py - .2], [px + .14, py + .05]], BELLY, .04);
      blob([[-.2, .35], [-.15, .75], [.05, .72], [.05, .42]], DEEP); blob([[.3, .35], [.45, .72], [.65, .66], [.5, .3]], DEEP);
      wing(flap, RED, -.05);
      g.restore();
      // head: upper and lower jaw hinge apart
      g.save(); g.translate(-.42, -.16);
      blob([[-.2, -.18], [-.75, -.62], [-.38, -.08]], BELLY); blob([[-.02, -.27], [-.38, -.78], [.08, -.24]], BELLY);
      g.save(); g.rotate(jaw * .42); blob([[-.18, .05], [.2, .34, .62, .16], [.5, .06], [.05, .05]], DEEP); g.restore();
      g.save(); g.rotate(-jaw * .28); blob([[-.3, .05], [-.28, -.34, .12, -.3], [.42, -.26, .68, -.05], [.7, .08, .55, .1], [.05, .09]], RED);
      for (const t of [.22, .38]) blob([[t, .09], [t + .05, .21], [t + .1, .09]], '#fff', .025);
      blob([[-.02, -.17], [.16, -.2], [.18, -.07]], '#ffe66b', .03); blob([[-.08, -.22], [.24, -.17], [.22, -.23]], DARK, 0); g.restore();
      if (glow > 0) { g.globalAlpha = glow; e.oval(.28, .08, .2 * glow, .14 * glow, '#fff3b0', glow); g.globalAlpha = 1; }
      g.restore(); g.restore();
    };
    const mouth = () => [hx, hy];
    return (t, fade, back) => {
      const arrive = ease(clamp(t / .52)), leave = ease(clamp((t - 1.42) / .55)), dark = clamp(t / .25) * fade;
      e.fill('#14081e', .5 * dark);
      const bob = Math.sin(t * 11) * s * .07, x = hx - dir * s * 5 * (1 - arrive) + dir * s * 7 * leave, y = hy + up * s * 2.5 * (1 - arrive) - s * 3.5 * leave * up + bob;
      const breath = clamp((t - .72) / .14) * (1 - clamp((t - 1.28) / .14)), charred = clamp((t - .85) / .35), crumble = clamp((t - 1.3) / .55);
      // its shadow sweeps the board before it does
      e.oval(x - dir * s * .9, y + s * 1.15, s * 1.2, s * .34, '#000', .35 * dark * (1 - leave));
      // the king: heats, blackens, then falls to ash
      if (!crumble) {
        const shake = breath * Math.sin(t * 95) * s * .05;
        e.piece(1, shake, 0); e.piece(breath, shake, 0, '#ff8a1f'); e.piece(charred, shake, 0, '#1c1210');
      } else {
        const h = 1 - ease(clamp(crumble * 2));
        if (h > 0) { g.save(); g.beginPath(); g.rect(e.x - s, e.y + s * (1 - h), s * 3, s * h); g.clip(); e.piece(1, 0, 0, '#1c1210'); g.restore(); }
        e.oval(cx, e.y + s * .88, s * .38 * clamp(crumble * 2), s * .12 * clamp(crumble * 2), '#2b2230', fade);
        for (let i = 0; i < 38; i++) { const k = clamp(crumble * 1.5 - (i % 10) / 20); if (!k || k >= 1) continue;
          const px = cx + ((i * 37 % 19) / 19 - .5) * s * .8 + dir * s * 2.4 * k * k * (.5 + (i % 5) / 6), py = e.y + s * (.9 - (i * 13 % 17) / 24) - s * 1.1 * k * (i % 3) / 2;
          e.oval(px, py, s * .055 * (1 - k), s * .045 * (1 - k), i % 7 ? '#3a2f3f' : '#ff8a1f', fade); }
        e.piece(back);
      }
      // the breath: a roaring cone of flame
      if (breath > 0) {
        const [mx, my] = mouth(), dx = cx - mx, dy = cy - my + bob * 0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
        for (const [col, wide, n] of [['#d81f2a', 1, 24], ['#ff8a1f', .72, 22], ['#ffd23f', .46, 18], ['#fff6c8', .22, 14]]) for (let i = 0; i < n; i++) {
          const f = (i / n + t * 3.2) % 1, reach = f * len * (1 + .12 * f) * clamp((t - .72) / .14), sway = Math.sin(i * 7.3 + t * 40) * s * .34 * f * wide;
          e.oval(mx + ux * reach - uy * sway, my + uy * reach + ux * sway, s * (.08 + .3 * f) * wide, s * (.08 + .3 * f) * wide, col, breath * (1 - f * .35));
        }
        e.glow(s * 2.6, '#ff8a1f', .75 * breath);
        for (let i = 0; i < 14; i++) { const a = i * .45, r = s * (.35 + ((t * 2.6 + i / 14) % 1) * 1.1); e.oval(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .7, s * .06, s * .06, i % 2 ? '#ffd23f' : '#ff5a1f', breath * .8); }
      }
      if (leave < 1) dragon(x, y, Math.sin(t * 13) * .34 - .1, clamp((t - .58) / .14) * (1 - clamp((t - 1.3) / .1)), clamp((t - .5) / .2) * (1 - clamp((t - .74) / .1)));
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
  // a shadow swordsman crosses the board twice; the king only notices afterwards
  blade: { dur: 2.1, tint: '#fff', hit: .75, make(e) {
    const { g, s, x, y, cx, cy, W, H } = e, dir = cx > W / 2 ? 1 : -1;
    e.spark(22, '#fff', 5, .6, 4, .75); e.spark(22, '#d84232', 4, .7, 6, .75);
    const runs = [{ at: .22, a: [cx - dir * s * 4, cy - s * 2.2], b: [cx + dir * s * 2.2, cy + s * 1.2] }, { at: .48, a: [cx + dir * s * 2.2, cy - s * 1.4], b: [cx - dir * s * 4, cy + s * 2] }];
    const ninja = (px, py, face, alpha, slash) => {
      g.save(); g.translate(px, py); g.scale(face * s, s); g.globalAlpha = alpha;
      blob(g, [[-.35, -.35], [-1.5, -.75], [-.95, -.3], [-1.7, -.05], [-.3, .05]], '#d84232', '#3a0d10', .05);
      blob(g, [[-.4, .1], [-.95, .75], [-.65, .8], [-.1, .35], [.55, .85], [.8, .7], [.3, .05]], '#17132e', '#000', .05);
      blob(g, [[-.4, .25], [-.5, -.45, .05, -.55], [.55, -.4, .4, .2]], '#242149', '#000', .05);
      g.beginPath(); g.arc(.12, -.75, .34, 0, TAU); g.fillStyle = '#242149'; g.fill(); g.lineWidth = .05; g.strokeStyle = '#000'; g.stroke();
      pill(g, .08, -.85, .42, .16, .07, '#ffe0bd'); g.fillStyle = '#000'; g.fillRect(.27, -.82, .07, .09); g.fillRect(.4, -.82, .07, .09);
      g.translate(.35, -.15); g.rotate(slash);
      pill(g, -.05, -.07, .34, .14, .05, '#e2b23c', '#3a2008', .03);
      blob(g, [[.28, -.08], [1.2, -.17, 1.75, -.34], [1.45, .03, .28, .08]], '#f4f3ff', '#4a3f7a', .04);
      g.restore();
    };
    return (t, fade, back) => {
      e.fill('#120c28', .5 * clamp(t / .18) * fade);
      const a = t - .75;
      if (a < 0) e.piece(1, t > .5 ? Math.sin(t * 80) * s * .025 : 0);
      else {
        const k = a * a * s * 3 + a * s * .6;
        e.shard([[0, 0], [1, 0], [1, .25], [0, .75]], -k * .7, -a * s * .4 + a * a * s * 2, -a * 1.4, 1 - a * 1.1);
        e.shard([[1, .25], [1, 1], [0, 1], [0, .75]], k * .7, a * a * s * 3, a * 1.4, 1 - a * 1.1);
        e.piece(back);
      }
      for (const r of runs) {
        const k = (t - r.at) / .2, shine = 1 - clamp((t - .75) / .25);
        // the cut stays in the air until it all lands
        if (k > 0 && shine > 0) { const p = clamp(k), to = [r.a[0] + (r.b[0] - r.a[0]) * p, r.a[1] + (r.b[1] - r.a[1]) * p]; e.line([r.a, to], 'rgba(216,66,50,.6)', s * .18 * shine); e.line([r.a, to], '#fff', s * .06 * shine); }
        if (k > -.3 && k < 1.35) {
          const p = ease(clamp(k)), face = Math.sign(r.b[0] - r.a[0]) || 1;
          for (let i = 3; i >= 0; i--) { const q = clamp(p - i * .09); ninja(r.a[0] + (r.b[0] - r.a[0]) * q, r.a[1] + (r.b[1] - r.a[1]) * q, face, (i ? .18 : 1) * fade * (1 - clamp((k - 1.1) * 4)), -1.1 + clamp(k * 2 - .5) * 2); }
        }
      }
      // last, the slash across the whole board
      if (a >= 0 && a < .35) { const line = [[cx - s * 7, cy + s * 2.6], [cx + s * 7, cy - s * 2.6]]; e.line(line, 'rgba(216,66,50,.7)', s * .5 * (1 - a / .35)); e.line(line, '#fff', s * .16 * (1 - a / .35)); if (a < .06) e.fill('#fff', .6); }
    };
  } },
  // a burning rock falls out of the sky and leaves a crater
  meteor: { dur: 2.2, tint: '#ff8a1f', hit: .6, make(e) {
    const { g, s, cx, cy, W } = e, HIT = .6, dir = cx > W / 2 ? 1 : -1, cracks = cracksFrom(e);
    e.spark(40, '#ff8a1f', 7, 1, 8, HIT); e.spark(26, '#ffc21f', 5, .8, 6, HIT); e.spark(26, '#6b5446', 5, 1.2, 12, HIT, s / 7);
    const rock = [[0, -1], [.7, -.72], [1, -.05], [.72, .74], [-.05, 1], [-.78, .65], [-1, -.1], [-.62, -.76]];
    return (t, fade, back) => {
      const a = t - HIT;
      e.fill('#1a0b14', .45 * clamp(t / .25) * fade);
      cracks(clamp(a / .15), fade, '#ff7a1f');
      if (a < 0) {
        const drop = Math.max(s * 1.2, Math.min(cy, s * 6.5)), k = (t / HIT) ** 1.6, mx = cx - dir * s * 6.5 * (1 - k), my = cy - drop * (1 - k), r = s * (.6 + .75 * k);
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
  // a gorgon rises and looks at him
  petrify: { dur: 2.4, tint: '#b9b7c6', hit: 1.05, make(e) {
    const { g, x, y, s, cx, cy, W, H } = e, N = 6, stone = 'rgba(128,126,145,.94)';
    const dir = cx > W / 2 ? -1 : 1, up = cy < H / 2 ? 1 : -1, mx = cx + dir * s * 2.2, my = cy + up * s * 2.3;
    const tiles = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) tiles.push({ r, c, at: 1.08 + ((N - r) / N) * .25 + rnd(0, .1), vx: rnd(-.6, .6) * s, turn: rnd(-4, 4) });
    for (let i = 0; i < 46; i++) e.bit({ x: cx + rnd(-.5, .5) * s, y: y + s * .95, vx: rnd(-2, 2) * s, vy: -rnd(0, 1) * s, at: rnd(1.15, 1.6), life: rnd(.5, .9), r: rnd(.06, .16) * s, color: '#9a98a8' });
    const gorgon = (t, glare) => {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI + i * Math.PI / 8, w = Math.sin(t * 9 + i * 1.9) * .22, p0 = [Math.cos(a) * .7, Math.sin(a) * .7], p1 = [Math.cos(a + w) * 1.25, Math.sin(a + w) * 1.25], p2 = [Math.cos(a - w * .6) * 1.55, Math.sin(a - w * .6) * 1.55];
        g.lineCap = 'round'; for (const [lw, col] of [[.3, '#0f3b23'], [.2, i % 2 ? '#3fae5c' : '#2f9350']]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); g.stroke(); }
        g.beginPath(); g.arc(p2[0], p2[1], .16, 0, TAU); g.fillStyle = '#4cc46c'; g.fill(); g.lineWidth = .04; g.strokeStyle = '#0f3b23'; g.stroke(); g.fillStyle = '#ffd23f'; g.fillRect(p2[0] - .05, p2[1] - .05, .09, .07);
      }
      blob(g, [[-.75, -.35], [0, -1, .75, -.35], [.7, .55, 0, .95], [-.7, .55, -.75, -.35]], '#9fd6a0', '#14402a', .07);
      for (const side of [-1, 1]) {
        blob(g, [[side * .12, -.12], [side * .35, -.38, .58, -.18].map((v, i) => (i % 2 ? v : Math.abs(v) * side)), [side * .36, .08, side * .12, -.12]], glare > 0 ? '#fff6a0' : '#ffd23f', '#14402a', .05);
        pill(g, side * .33 - .025, -.25, .05, .24, .02, '#3a0d10');
        e.line([[side * .08, -.34], [side * .6, -.52]], '#14402a', .09);
      }
      blob(g, [[-.34, .36], [0, .52, .34, .36], [0, .82, -.34, .36]], '#3a0d10');
      for (const side of [-1, 1]) blob(g, [[side * .22, .42], [side * .15, .62], [side * .08, .45]], '#fff');
    };
    return (t, fade, back) => {
      const rise = out(clamp(t / .4)), leave = ease(clamp((t - 1.55) / .45)), glare = clamp((t - .42) / .12) * (1 - clamp((t - 1) / .15)), turned = ease(clamp((t - .5) / .35));
      e.fill('#0d1f16', .5 * clamp(t / .25) * fade);
      if (t < 1.1) {
        e.piece(1, glare * Math.sin(t * 60) * s * .03 * (1 - turned));
        g.save(); g.beginPath(); g.rect(x, y + s * (1 - turned), s, s * turned); g.clip(); e.piece(1, 0, 0, stone); g.restore();
        if (t > .82) e.line([[x + s * .5, y + s * .12], [x + s * .38, y + s * .42], [x + s * .6, y + s * .58], [x + s * .44, y + s * .92]], '#2f2b40', s * .045);
      } else {
        for (const q of tiles) {
          const a = Math.max(0, t - q.at), p = [[q.c / N, q.r / N], [(q.c + 1) / N, q.r / N], [(q.c + 1) / N, (q.r + 1) / N], [q.c / N, (q.r + 1) / N]];
          const fall = Math.min(a * a * s * 7, s * (1 - (q.r + 1) / N) + s * .05);
          e.shard(p, q.vx * Math.min(a, .45), fall, q.turn * Math.min(a, .3), fade, stone);
        }
        e.piece(back);
      }
      const hx = mx + dir * s * 2 * leave, hy = my + up * s * 5 * (1 - rise) + up * s * 5 * leave + Math.sin(t * 5) * s * .08;
      if (glare > 0) for (const side of [-1, 1]) {
        const ex = hx + side * s * .42, ey = hy - s * .2;
        g.save(); g.globalAlpha = glare * .55; blob(g, [[ex, ey], [cx - s * .55, cy - s * .1 * up], [cx + s * .55, cy + s * .1 * up]], '#f4ff8a'); g.restore();
        e.line([[ex, ey], [cx, cy]], `rgba(255,255,255,${glare})`, s * .07);
      }
      g.save(); g.globalAlpha = fade; g.translate(hx, hy); g.scale(s * 1.05, s * 1.05); gorgon(t, glare); g.restore();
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
  // a giant cursor picks him up and drops him in the bin
  deleted: { dur: 2.2, tint: '#1f9d57', hit: 1.2, make(e) {
    const { g, x, y, s, cx, cy, W, H } = e, dir = cx > W / 2 ? -1 : 1, up = cy < H / 2 ? 1 : -1;
    const bx = cx + dir * s * 2.8, by = cy + up * s * 2.6;
    e.spark(30, '#7dffb8', 4, .8, 6, 1.2); e.spark(20, '#fff', 3, .6, 3, 1.2);
    const cursor = (px, py, press) => { g.save(); g.translate(px, py); g.scale(s * (1 - press * .12), s * (1 - press * .12)); blob(g, [[0, 0], [0, 1.5], [.36, 1.16], [.62, 1.76], [.92, 1.63], [.66, 1.05], [1.16, 1.02]], '#fff', '#17132e', .11); g.restore(); };
    const bin = (open, squash) => {
      g.save(); g.translate(bx, by + s * .9); g.scale(s * (1 + squash * .18), s * (1 - squash * .18));
      blob(g, [[-.75, -1.3], [.75, -1.3], [.58, 0], [-.58, 0]], '#2fbf78', '#0b3d25', .09);
      for (const lx of [-.34, 0, .34]) e.line([[lx, -1.08], [lx * .82, -.22]], '#0b3d25', .11);
      g.translate(-.85, -1.32); g.rotate(-open * 1.1); pill(g, 0, -.22, 1.7, .26, .1, '#52d997', '#0b3d25', .09); pill(g, .6, -.42, .5, .22, .08, '#52d997', '#0b3d25', .08);
      g.restore();
    };
    return (t, fade, back) => {
      e.fill('#04140c', .55 * clamp(t / .2) * fade);
      const come = ease(clamp(t / .28)), drag = ease(clamp((t - .6) / .5)), fall = clamp((t - 1.1) / .16), squash = t > 1.22 ? Math.sin(clamp((t - 1.22) / .3) * Math.PI) : 0;
      g.save(); g.globalAlpha = fade * clamp(t / .2); bin(clamp((t - .7) / .2) * (1 - clamp((t - 1.22) / .08)), squash); g.restore();
      // where he is: on his square, then hanging from the cursor, then down the bin
      const kx = cx + (bx - cx) * drag, ky = cy + (by - s * 1.3 - cy) * drag - Math.sin(drag * Math.PI) * s * 1.2;
      if (fall < 1) {
        const y2 = ky + s * 1.4 * fall * fall, sc = (1 + .25 * clamp((t - .55) / .1)) * (1 - fall * .7);
        g.save(); g.translate(kx, y2); g.rotate(Math.sin(t * 14) * .18 * (drag > 0 && drag < 1 ? 1 : 0)); g.scale(sc, sc); g.translate(-cx, -cy); e.piece(1); g.restore();
        if (t > .3 && fall === 0) {
          const grow = ease(clamp((t - .3) / .16)), half = s * .72 * sc;
          g.save(); g.setLineDash([s * .18, s * .12]); g.lineDashOffset = -t * s * 2; g.lineWidth = s * .07; g.strokeStyle = '#7dffb8'; g.fillStyle = 'rgba(125,255,184,.22)';
          g.beginPath(); g.rect(kx - half, y2 - half, half * 2 * grow, half * 2 * grow); g.fill(); g.stroke(); g.restore();
        }
      }
      // the square he left breaks into glitches
      if (t > .6 && t < 1.7) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? 'rgba(125,255,184,.6)' : 'rgba(156,134,255,.6)'; g.fillRect(x + rnd(-.3, .3) * s, y + rnd(0, .9) * s, s * rnd(.3, 1), s * .08); }
      if (t > 1.15) e.piece(back);
      const leave = ease(clamp((t - 1.3) / .45));
      const px = t < .6 ? cx + dir * s * 5 * (1 - come) : kx + dir * s * 5 * leave, py = t < .6 ? cy + up * s * 5 * (1 - come) : ky + up * s * 5 * leave;
      g.save(); g.globalAlpha = fade; cursor(px, py, t > .3 && t < .42 || t > .55 && t < 1.1 ? 1 : 0); g.restore();
      impact(e, t - 1.22, '#7dffb8', .7);
    };
  } },
  // the board turns to graveyard, and two great hands take him down
  graveyard: { dur: 2.5, tint: '#6a4cf0', hit: 1, make(e) {
    const { g, x, y, s, cx, cy, W, H } = e, base = y + s * .86, side = cx > W / 2 ? 1 : -1, cracks = cracksFrom(e);
    const stones = [...Array(6)].map((_, i) => ({ x: W * (.08 + i * .17), y: H * (i % 2 ? .93 : .72), at: .1 + i * .06, lean: rnd(-.2, .2) }));
    const hand = (dx, up, tilt, mirror) => {
      g.save(); g.translate(cx + dx, base); g.scale(mirror, 1); g.rotate(tilt); g.translate(0, -up);
      const bone = '#cfc9ee', edge = '#3a2f66';
      pill(g, -s * .16, s * .15, s * .32, up + s * .05, s * .14, bone, edge, s * .06);
      pill(g, -s * .36, -s * .22, s * .72, s * .55, s * .22, bone, edge, s * .06);
      for (const [fx, len, a] of [[-.27, .55, -.25], [-.06, .68, .1], [.15, .64, .38], [.31, .46, .75]]) {
        g.save(); g.translate(fx * s, -s * .1); g.rotate(a); pill(g, -s * .085, -len * s, s * .17, len * s, s * .085, bone, edge, s * .05);
        g.translate(0, -len * s * .92); g.rotate(.7); pill(g, -s * .07, -s * .32, s * .14, s * .34, s * .07, bone, edge, s * .05); g.restore();
      }
      g.restore();
    };
    for (let i = 0; i < 34; i++) e.bit({ x: cx + rnd(-1.2, 1.2) * s, y: base, vx: rnd(-.3, .3) * s, vy: -rnd(.5, 1.8) * s, at: rnd(.2, 1.4), life: rnd(.6, 1.1), r: rnd(.04, .1) * s, color: i % 2 ? '#7dffb8' : '#9c86ff' });
    return (t, fade, back) => {
      e.fill('#0d0722', .6 * clamp(t / .3) * fade);
      e.glow(s * 1.6, '#f4f0c8', .9 * clamp(t / .3) * fade, side > 0 ? s : W - s, s); e.oval(side > 0 ? s : W - s, s, s * .55, s * .55, '#f4f0c8', clamp(t / .3) * fade);
      for (const q of stones) {
        const k = out(clamp((t - q.at) / .3));
        g.save(); g.globalAlpha = fade * k; g.translate(q.x, q.y); g.rotate(q.lean); pill(g, -s * .3, -s * .75 * k, s * .6, s * .75 * k, [s * .3, s * .3, 0, 0], '#6d649f', '#1c1440', s * .05);
        e.line([[0, -s * .55 * k], [0, -s * .22 * k]], '#1c1440', s * .07); e.line([[-s * .13, -s * .45 * k], [s * .13, -s * .45 * k]], '#1c1440', s * .07); g.restore();
      }
      const open = out(clamp(t / .35)) * clamp((2.2 - t) / .3), rise = out(clamp((t - .35) / .4)), sink = ease(clamp((t - 1) / .65));
      cracks(clamp(t / .3), fade, '#07040f');
      e.oval(cx, base, s * 1.15 * open, s * .38 * open, '#07040f'); e.oval(cx, base + s * .03, s * .8 * open, s * .22 * open, '#2a1160', .8);
      if (sink < 1) { g.save(); g.beginPath(); g.rect(x - s * 2, 0, s * 5, base); g.clip(); e.piece(1, Math.sin(t * 45) * s * .03 * rise, sink * s * .95); g.restore(); }
      const up = s * (1.15 * rise - 1.5 * sink);
      if (up > 0) { g.save(); g.globalAlpha = fade; hand(-s * .85, up, .35 * rise, 1); hand(s * .85, up * .92, .35 * rise, -1); g.restore(); }
      if (t > 1.7) {
        const k = out(clamp((t - 1.7) / .22));
        g.save(); g.globalAlpha = fade; pill(g, cx - s * .42, base - s * .95 * k, s * .84, s * .95 * k, [s * .4, s * .4, 0, 0], '#b3adde', '#242149', s * .06);
        g.fillStyle = '#242149'; g.font = `900 ${s * .28}px Nunito,sans-serif`; g.textAlign = 'center'; if (k > .6) g.fillText('RIP', cx, base - s * .42); g.restore();
        impact(e, t - 1.7, '#b3adde', .5);
      }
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
  // a whole herd of knights runs the board
  stampede: { dur: 2.2, tint: '#d84232', hit: .7, make(e) {
    const { g, s, x, y, cx, cy, W, H } = e, horse = new Path2D(HORSE), HIT = .7, dir = cx > W / 2 ? 1 : -1;
    const herd = [[0, 0, 1.25], [1.6, -1.7, .95], [1.9, 1.5, 1.05], [3.4, -.5, .9], [4.1, 2.4, .85], [4.6, -2.6, .8], [5.4, .6, 1], [6.6, -1.5, .9]];
    e.spark(30, '#ffe08a', 6, .7, 7, HIT); e.spark(20, '#242149', 4, 1, 10, HIT, s / 9);
    const runner = (px, py, k, t, phase, alpha) => {
      g.save(); g.globalAlpha = alpha; g.translate(px, py + Math.sin(t * 17 + phase) * s * .14); g.scale(dir * k * s, k * s); g.rotate(Math.sin(t * 17 + phase + 1) * .07);
      // legs, in pairs that stretch and gather
      for (const [hx, off] of [[-.65, 0], [-.4, 1.2], [.35, 3], [.6, 4.2]]) { const sw = Math.sin(t * 20 + phase + off); e.line([[hx, .25], [hx + sw * .35, .62], [hx + sw * .7, .98 - Math.abs(sw) * .22]], '#17132e', .17); }
      blob(g, [[-.85, -.05], [-1.55, -.55, -1.6, .25], [-1.15, .05, -.8, .25]], '#d84232');
      blob(g, [[-.9, .05], [-.8, -.4, -.1, -.28], [.55, -.35, .8, -.05], [.7, .5, 0, .45], [-.85, .5, -.9, .05]], '#242149', '#ffad1f', .06);
      g.translate(.62, -.62); g.scale(-.019, .019); g.translate(-50, -50);
      g.fillStyle = '#242149'; g.strokeStyle = '#ffad1f'; g.lineWidth = 3.5; g.fill(horse); g.stroke(horse);
      g.fillStyle = '#ff5a45'; g.beginPath(); g.arc(46, 32, 5, 0, TAU); g.fill();
      g.restore();
    };
    return (t, fade, back) => {
      e.fill('#241408', .45 * clamp(t / .2) * fade);
      const a = t - HIT, speed = (s * 5.5) / HIT, lead = cx - dir * s * 5.5 + dir * speed * t;
      if (a < 0) e.piece(1, Math.sin(t * 60) * s * .05 * clamp(t / HIT));
      else { g.save(); g.translate(dir * a * s * 7, -a * s * 8 + a * a * s * 13); g.translate(cx, cy); g.rotate(dir * a * 13); g.translate(-cx, -cy); e.piece(1 - a * 1.2); g.restore(); e.piece(back); }
      // dust behind the herd
      for (let i = 0; i < 26; i++) { const f = ((i / 26) + t * 1.3) % 1, px = lead - dir * s * (1 + f * 7), py = cy + s * (.75 + Math.sin(i * 2.7) * 1.9); e.oval(px, py, s * (.25 + f * .55), s * (.18 + f * .4), i % 2 ? '#c9b08a' : '#a8906c', (1 - f) * .7 * fade * clamp(t / .3)); }
      herd.map((h, i) => ({ h, i })).sort((p, q) => p.h[1] - q.h[1]).forEach(({ h: [behind, lane, k], i }) => runner(lead - dir * behind * s * .85, cy + lane * s * .72 - s * .2, k * .82, t, i * 1.7, fade));
      impact(e, a, '#ffe7c2', 1);
    };
  } },
};
